#!/usr/bin/env python3
"""No real account, no production traffic, no APK updates outside a disposable CI emulator."""
from pathlib import Path
import base64, gzip, json, os, re, subprocess, time, xml.etree.ElementTree as ET
pkg="app.seneternal.tabletop"
out=Path("qualification")
def adb(*args, check=True):
    p=subprocess.run(["adb",*map(str,args)],capture_output=True,timeout=120)
    if check and p.returncode: raise RuntimeError(f"adb {args}: {p.stdout.decode(errors='replace')} {p.stderr.decode(errors='replace')}")
    return p.stdout.decode(errors="replace").strip()
def command(s):
    return adb("shell",s)
def dump(name):
    # UiAutomation reads the live accessibility root directly, without shell
    # uiautomator's global idle wait, which fails with active game rendering.
    for attempt in range(4):
        result=adb("shell","am","instrument","-w","-r","com.somniel.qa/.DumpInstrumentation",check=False)
        m=re.search(r"INSTRUMENTATION_RESULT: qa_xml_gzip=([A-Za-z0-9+/=]+)",result)
        if m:
            try:
                xml=gzip.decompress(base64.b64decode(m[1])).decode("utf-8")
                tree=ET.fromstring(xml)
            except (ValueError,ET.ParseError,OSError):
                pass
            else:
                (out/(name+".xml")).write_text(xml)
                return tree
        else:
            with (out/(name+"-uia-dump.txt")).open("a") as f:f.write(result+"\n")
        time.sleep(3)
    screenshot(name)
    raise AssertionError("No fresh accessible UI root; actual app/game state not verified")
def screenshot(name):
    with (out/(name+".png")).open("wb") as f: subprocess.run(["adb","exec-out","screencap","-p"],stdout=f,check=True)
def labels(root):
    return [(n,n.get("text",""),n.get("content-desc","")) for n in root.iter("node")]
def find(label, name, tap=True):
    for _ in range(12):
        tree=dump(name); matches=[n for n,t,d in labels(tree) if label.casefold() in (t.casefold(),d.casefold()) and n.get("enabled","true")=="true" and n.get("visible")=="true" and n.get("package")==pkg]
        if matches:
            if tap:
                b=list(map(int,re.findall(r"\d+",matches[-1].get("bounds",""))))
                if len(b)==4 and b[2]>b[0] and b[3]>b[1]: adb("shell","input","tap",(b[0]+b[2])//2,(b[1]+b[3])//2); time.sleep(2); return
            else: return
        time.sleep(2)
    screenshot(name); raise AssertionError(f"Could not locate visible UI label {label!r}; offline/game qualification incomplete")
def install(path, upgrade=False):
    a=adb("install",*(["-r"] if upgrade else []),path)
    assert "Success" in a,a
def block():
    # Require root on disposable google_apis emulator. Fail before launching if unavailable.
    adb("root"); adb("wait-for-device")
    assert command("id -u")=="0","Cannot establish isolated root emulator firewall"
    # Deny non-loopback egress for the whole disposable emulator as well, including isolated WebView renderer UIDs.
    for table in ('iptables','ip6tables'):
        rule=f'{table} -w -C OUTPUT ! -o lo -j REJECT'
        if not adb('shell',rule+' && echo isolated',check=False).endswith('isolated'):
            command(f'{table} -w -I OUTPUT 1 ! -o lo -j REJECT')
        command(rule)
    uid=re.search(r"uid:(\d+)",command(f"cmd package list packages -U {pkg}"))
    assert uid,"Cannot determine app uid"
    for table in ("iptables","ip6tables"):
        # Exact app UID only, with no effect on runner or connected user devices.
        command(f"{table} -w -I OUTPUT 1 -m owner --uid-owner {uid[1]} -j REJECT")
        command(f"{table} -w -C OUTPUT -m owner --uid-owner {uid[1]} -j REJECT")
def launch(name):
    apk="prior" if name.startswith("prior") else "candidate"
    badging=(out/(apk+".apk.badging.txt")).read_text()
    match=re.search(r"launchable-activity: name='([^']+)'",badging)
    assert match, f"{apk} APK has no launcher activity in AAPT"
    activity=match[1]
    assert re.fullmatch(r"[A-Za-z_$][A-Za-z0-9_$.]*",activity),f"Invalid launcher activity: {activity}"
    # Package manager can be briefly unavailable after restarting adbd as root.
    for i in range(16):
        if adb("shell",f"pm path {pkg}",check=False).startswith("package:"):
            break
        time.sleep(2)
    else:
        raise AssertionError("Installed package not visible to package manager")
    adb("shell","input","keyevent","KEYCODE_WAKEUP")
    adb("shell","wm","dismiss-keyguard",check=False)
    adb("shell","am","force-stop",pkg)
    response=adb("shell","am","start","-W","-n",pkg+"/"+activity)
    assert "Error" not in response and "Exception" not in response,response
    (out/(name+"-start.txt")).write_text(response)
    time.sleep(10)
    find("Settings",name,tap=False)
    screenshot(name)
def state(name):
    find("Settings",name+"-settings")
    find("Current Table",name+"-session")
    for _ in range(8):
        tree=dump(name)
        for n,t,d in labels(tree):
            if n.get("package")!=pkg or n.get("visible")!="true":continue
            for item in (t,d):
                m=re.search(r"(Board Games|Sandbox|Trading Card Games)\s*[·•]\s*(\d+)\s+objects?",item)
                if m:
                    screenshot(name)
                    find("Close book",name+"-close")
                    return [m.group(1),int(m.group(2))]
        time.sleep(2)
    screenshot(name)
    raise AssertionError("Current table summary was not exposed; game-state retention not verified")
def first_install():
    m=re.search(r"firstInstallTime=([^\r\n]+)",command(f"dumpsys package {pkg}"))
    assert m
    return m[1].strip()
def verify_no_runtime_permission():
    p=command(f"dumpsys package {pkg}")
    for name in ("RECORD_AUDIO","CAMERA"):
        assert not re.search(r"android\.permission\."+name+r": granted=true",p),f"Unexpected {name} grant"
try:
    # Turn off device connectivity as a second layer; do not use user data or sign in.
    adb("shell","svc","wifi","disable"); adb("shell","svc","data","disable")
    adb("shell","wm","size","1280x800"); adb("shell","wm","density","160")
    install(out/"qa-helper.apk")
    phase=os.environ.get("SUR_QA_PHASE","upgrade")
    if phase=="fresh":
        install(out/"candidate.apk"); block()
        launch("fresh-candidate");verify_no_runtime_permission()
        find("Settings","fresh-settings");find("Games","fresh-games");find("All Games","fresh-all");find("Board Games","fresh-create")
        fresh=state("fresh-board")
        assert fresh[0]=="Board Games" and fresh[1]>0,fresh
        result={"api":command("getprop ro.build.version.sdk"),"abi":command("getprop ro.product.cpu.abilist"),"fresh":fresh,"network":"device non-loopback and app UID IPv4+IPv6 blocked; wifi/data disabled","install_method":"ADB laboratory fresh install"}
        (out/"result.json").write_text(json.dumps(result,indent=2));print(result)
        raise SystemExit(0)
    assert phase=="upgrade",phase
    install(out/"prior.apk"); block()
    start=first_install()
    launch("prior-launch")
    find("Settings","prior-open-settings"); find("Games","prior-open-games")
    find("All Games","prior-all-games"); find("Board Games","prior-create-board")
    time.sleep(4)
    before=state("prior-board")
    assert before[0]=="Board Games" and before[1]>0,before
    adb("shell","am","force-stop",pkg)
    install(out/"candidate.apk",upgrade=True); block()
    assert first_install()==start,"Update did not retain original installation"
    launch("upgrade-launch")
    after=state("upgrade-board")
    assert after==before,(before,after)
    verify_no_runtime_permission()
    result={"api":command("getprop ro.build.version.sdk"),"abi":command("getprop ro.product.cpu.abilist"),"prior":before,"after_upgrade":after,"first_install_time_preserved":True,"network":"device non-loopback and app UID IPv4+IPv6 blocked; wifi/data disabled","install_method":"ADB laboratory replacement; not silent updater proof"}
    (out/"result.json").write_text(json.dumps(result,indent=2));print(result)
except Exception:
    try:screenshot("qualification-failure")
    except Exception:pass
    for name,args in (("qualification-logcat",("shell","logcat","-d","-t","800")),("qualification-package",("shell","dumpsys","package",pkg)),("qualification-activities",("shell","dumpsys","activity","activities"))):
        try:(out/(name+".txt")).write_text(adb(*args,check=False))
        except Exception:pass
    raise
