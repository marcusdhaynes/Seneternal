#!/usr/bin/env python3
"""No real account, no production traffic, no APK updates outside a disposable CI emulator."""
from pathlib import Path
import base64, csv, io, json, os, re, subprocess, time, xml.etree.ElementTree as ET, tempfile, shutil
import numpy as np
from PIL import Image
from numpy.lib.stride_tricks import sliding_window_view
pkg="app.seneternal.tabletop"
assert os.environ.get("RUNNER_ENVIRONMENT")=="github-hosted","disposable hosted runner only"
out=Path("qualification")
def adb(*args, check=True):
    p=subprocess.run(["adb",*map(str,args)],capture_output=True,timeout=120)
    if check and p.returncode: raise RuntimeError(f"adb {args}: {p.stdout.decode(errors='replace')} {p.stderr.decode(errors='replace')}")
    return p.stdout.decode(errors="replace").strip()
def command(s):
    return adb("shell",s)
# Settings slider glyph cropped from exact synthetic API34 fresh-candidate artifact
# 17659050104; validated against independent prior signed APK artifact 17658720817.
SETTINGS_TEMPLATE="iVBORw0KGgoAAAANSUhEUgAAAB8AAAAcCAIAAAAWWPPAAAACKUlEQVR4nL2Vz2sTURDHZ7KziXhQ6l0PghdbD00pmLUxkFQhFapIDQpiqaggoiL+CeIfYKk/robgpXpQJLEtqLvpQdv+FXrwZpooQs17bzy83XSTbdYGd53D8GH2++b9mjeLl/IjUikEYAAEZOBIGBNwYP9eElIBMyMCMANExoK/b/4iZgBwI65FxEIqYladAPo+RsLUNTFEzKT86aO2RGeqODwpxfFNQDGeCwAxMzMgQhzerZl+fnp60rLGhJC2/Xl5uR6i3NGTYtaP1zUfnzt7qlQ6Y9trZNLs7Hmp1MrKao8mnPXadYfwwh5bVtq2154+ewEASZMuzBStTLrnZBuN5qP558GxmonZf8/gZyklkaEFRNRui8Zmsyd7q/XTy9A1VjPp7gPozenj9x8+XZ2bMZMmEY2OHl14XHHq69BfH2Rd7wzcObZtrtZspXhiYkwKOb9QdpyNoCaccTJ9mIER3M4cLeuaYdZtGWE3nMuOFwoZMoz66kbtnROiT+jdsLenv3IuO373zpWtrd/N1o/r10pTxVyInhQrZkDkoE+lUrdvXe7ck7aR4SNfvn578PAJM9y/N5fPZ95WP/bLEPZW96SSQ0P7sDu9mTQRUGvaQpBhhGTA7LFDMIhNFU/evHHRrq+Ltizkj5crrxdfLfUT03aZeoXU8TvGqzUHMXG6kCEyypU3iy+XQvR4YvjgQGsfyP5Xf9/lyQwU76qZ4O/rH+O+/h6D/wMVd1sIJVl8rAAAAABJRU5ErkJggg=="
def screenshot(name):
    dst=out/(name+".png")
    with dst.open("wb") as f: subprocess.run(["adb","exec-out","screencap","-p"],stdout=f,check=True)
    return dst
def foreground():
    # An ephemeral ADB restart may be recoverable; never retry mutation taps.
    activity=None
    for _ in range(3):
        try: activity=command("dumpsys activity activities");break
        except RuntimeError:
            try: subprocess.run(["adb","wait-for-device"],timeout=12,check=True)
            except (subprocess.TimeoutExpired,subprocess.CalledProcessError): raise AssertionError("BLOCKED: disposable emulator disconnected and did not recover")
    assert activity is not None,"BLOCKED: disposable emulator activity read unavailable"
    assert any(pkg in line and ("mResumedActivity" in line or "topResumedActivity" in line) for line in activity.splitlines()),"Test app is not the foreground Activity"
def ocr(path):
    result=subprocess.run(["tesseract",str(path),"stdout","--psm","11","tsv"],capture_output=True,text=True,check=True,timeout=35)
    (path.with_suffix(".tsv.txt")).write_text(result.stdout)
    groups={}
    for row in csv.DictReader(io.StringIO(result.stdout),delimiter="\t"):
        word=(row.get("text") or "").strip()
        if word and float(row["conf"])>=55:
            key=tuple(row[k] for k in ("block_num","par_num","line_num"))
            box=tuple(int(row[k]) for k in ("left","top","width","height"))
            groups.setdefault(key,[]).append((word,box))
    return list(groups.values())
def slider(path,scale=1.0):
    i=Image.open(path).convert("L");w,h=i.size
    assert (w,h)==(1280,800),f"Unexpected viewport for visual fixture: {(w,h)}"
    top=int(h*.72);a=np.array(i.crop((0,top,int(w*.25),int(h*.94))),dtype=np.float32)
    source=Image.open(io.BytesIO(base64.b64decode(SETTINGS_TEMPLATE))).convert("L")
    if scale!=1.0:source=source.resize((max(8,round(source.width*scale)),max(8,round(source.height*scale))))
    t=np.array(source,dtype=np.float32)
    th,tw=t.shape;t=t-t.mean()
    v=sliding_window_view(a,t.shape);num=np.einsum("ijkl,kl->ij",v,t)
    sumv=v.sum(axis=(-2,-1));sq=np.einsum("ijkl,ijkl->ij",v,v)
    corr=num/np.sqrt(np.maximum(1,sq-sumv*sumv/(tw*th))*np.sum(t*t))
    y,x=np.unravel_index(np.argmax(corr),corr.shape);score=float(corr[y,x])
    print("settings-template match",score,x+tw//2,y+th//2+top,flush=True)
    corr[max(0,y-th):y+th+1,max(0,x-tw):x+tw+1]=-1
    if score>=.92 and float(corr.max())<score-.08:return (int(x+tw//2),int(y+th//2+top))
def norm(t):return re.sub(r"[^a-z0-9]","",t.casefold())
def locate(lines,label):
    desired=[norm(w) for w in label.split()]
    matches=[]; exact=[]
    for line in lines:
        words=[norm(w) for w,_ in line]
        for offset in range(len(words)-len(desired)+1):
            if words[offset:offset+len(desired)]!=desired:continue
            boxes=[b for _,b in line[offset:offset+len(desired)]]
            x0=min(b[0] for b in boxes);y0=min(b[1] for b in boxes)
            x1=max(b[0]+b[2] for b in boxes);y1=max(b[1]+b[3] for b in boxes)
            point=((x0+x1)//2,(y0+y1)//2);matches.append(point)
            if words==desired:exact.append(point)
    if len(set(exact))==1:return exact[0]
    if len(set(matches))==1:return matches[0]
def accessible_point(label,name):
    # Fresh disposable WebView accessibility only. No real account or data.
    location="/sdcard/seneternal-synthetic-ui.xml"
    adb("shell","rm","-f",location,check=False)
    a=adb("shell","uiautomator","dump",location,check=False)
    if "dumped to" not in a.lower():return None
    raw=adb("shell","cat",location,check=False)
    try: tree=ET.fromstring(raw)
    except ET.ParseError:return None
    points=[]
    for n in tree.iter("node"):
        if norm(n.get("text",""))!=norm(label) and norm(n.get("content-desc",""))!=norm(label):continue
        box=list(map(int,re.findall(r"\d+",n.get("bounds",""))))
        if len(box)==4 and box[2]>box[0] and box[3]>box[1]:
            points.append(((box[0]+box[2])//2,(box[1]+box[3])//2))
    return points[0] if len(set(points))==1 else None
def games_tab_from_anchors(lines):
    # Exact .1680/.1682 source tab order is Seneternal, Games, Settings.
    # Only use the midpoint when both independently OCR-confirmed neighboring
    # labels are on the same visible tab row, in correct order.
    for line in lines:
        names={norm(w):b for w,b in line}
        if "seneternal" in names and "settings" in names:
            a,b=names["seneternal"],names["settings"]
            x1=a[0]+a[2]//2;x2=b[0]+b[2]//2
            y1=a[1]+a[3]//2;y2=b[1]+b[3]//2
            if x2-x1>120 and abs(y1-y2)<25:return ((x1+x2)//2,(y1+y2)//2)
    return None
def find(label,name,tap=True):
    for _ in range(8):
        foreground();path=screenshot(name);lines=ocr(path)
        text=" ".join(w for line in lines for w,_ in line).lower()
        if "pixel launcher" in text and "responding" in text:
            close=locate(lines,"Close app")
            assert close,"Disposable launcher ANR close control not uniquely visible"
            adb("shell","input","tap",*close)
            adb("shell","am","force-stop","com.google.android.apps.nexuslauncher")
            time.sleep(3);continue
        pos=slider(path) if label=="Settings" else locate(lines,label)
        if not pos and label=="Games":pos=games_tab_from_anchors(lines)
        if not pos and label!="Settings":pos=accessible_point(label,name)
        if pos:
            if tap:adb("shell","input","tap",*pos);time.sleep(3)
            return
        # The legacy game picker opens All Games by default; actual visible
        # Board Games means this is already the expected selection.
        if label=="All Games" and locate(lines,"Board Games"):return
        time.sleep(3)
    print("Synthetic offline fixture visible text at blocked control:",[" ".join(w for w,_ in line) for line in ocr(screenshot(name+"-blocked"))],flush=True)
    raise AssertionError(f"Could not establish unique visible UI control {label!r}; qualification incomplete")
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
def launch(name, require_settings=True):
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
    home=command("cmd package resolve-activity --brief -a android.intent.action.MAIN -c android.intent.category.HOME").splitlines()[-1]
    if home.startswith("com.google.android.apps.nexuslauncher/"):
        adb("shell","am","force-stop","com.google.android.apps.nexuslauncher")
    adb("shell","am","force-stop",pkg)
    response=adb("shell","am","start","-W","-n",pkg+"/"+activity)
    assert "Error" not in response and "Exception" not in response,response
    (out/(name+"-start.txt")).write_text(response)
    time.sleep(10)
    if require_settings:find("Settings",name,tap=False)
    else:foreground()
    screenshot(name)
def state(name):
    find("Settings",name+"-settings")
    find("Current Table",name+"-session")
    for _ in range(8):
        foreground(); lines=ocr(screenshot(name))
        for line in lines:
            t=" ".join(word for word,_ in line)
            m=re.search(r"(Board Games|Sandbox|Trading Card Games)\s*[·•.]?\s*(\d+)\s+objects?",t)
            if m:
                print("Observed actual current table:",t,flush=True)
                return [m.group(1),int(m.group(2))]
        time.sleep(2)
    raise AssertionError("Current table kind/object count not readable; retention not established")
def copied_gold_preference():
    # Fresh disposable emulator only. Copy the app-private WebView Local
    # Storage database after stopping the app, never mutate it. Extract only
    # the exact synthetic guest preference, no account/session/token data.
    import plyvel
    locations=[x for x in command("find /data/user/0/"+pkg+"/app_webview -type d -name leveldb").splitlines() if x.endswith("/Local Storage/leveldb")]
    assert len(locations)==1,"Expected unique synthetic default WebView localStorage"
    with tempfile.TemporaryDirectory(prefix="seneternal-pref-") as tmp:
        target=Path(tmp)/"leveldb"
        adb("pull",locations[0],str(target))
        assert (target/"CURRENT").is_file(),"Copied guest LevelDB marker missing"
        db=plyvel.DB(str(target),create_if_missing=False)
        try:
            wanted=b"seneternal.gold-control-size.v1"
            keys=[k for k in db.iterator(include_value=False) if k.startswith(b"_http://tauri.localhost") and k.endswith(wanted)]
            assert len(keys)==1,"Expected exact guest gold-control preference at preserved origin"
            val=db.get(keys[0]); assert val and val[0] in (0,1),"Unexpected localStorage encoding"
            value=int(val[1:].decode("utf-16-le" if val[0]==0 else "latin1"))
            assert 22<=value<=46
            return value
        finally:db.close()
def grip_point(name,expected_size=34):
    point=accessible_point("Resize or move gold controls",name)
    if point:return point
    # Exact old source uses 18px grip + 34px default brass control segments
    # before the visibly matched Settings end-cap. Verify the actual gold
    # glyph at the source-derived grip area rather than blindly tapping.
    image=screenshot(name);anchor=slider(image,expected_size/34) or slider(image)
    assert anchor,"Known visible Settings anchor is missing"
    x,y=anchor[0]-3*expected_size-(expected_size+18)//2,anchor[1]
    im=Image.open(image).convert("RGB")
    patch=im.crop((max(0,x-10),max(0,y-15),x+11,y+16))
    a=np.array(patch,dtype=np.int16)
    golden=np.max(abs(a-np.array([181,155,112],dtype=np.int16)),axis=2)<=45
    assert int(golden.sum())>=4,"Visible source-derived grip glyph unconfirmed"
    return x,y
def gold_size_label(name):
    location="/sdcard/seneternal-synthetic-size.xml"
    adb("shell","rm","-f",location,check=False)
    result=adb("shell","uiautomator","dump",location,check=False)
    if "dumped to" in result.lower():
        try:
            tree=ET.fromstring(adb("shell","cat",location,check=False))
            for n in tree.iter("node"):
                m=re.fullmatch(r"(2[2-9]|3[0-9]|4[0-6])\s*px",n.get("text",""),re.I)
                box=list(map(int,re.findall(r"\d+",n.get("bounds",""))))
                if m and len(box)==4:return int(m[1]),(box[0],box[1],box[2]-box[0],box[3]-box[1])
        except ET.ParseError:pass
    lines=ocr(screenshot(name))
    for line in lines:
        for w,box in line:
            m=re.fullmatch(r"(2[2-9]|3[0-9]|4[0-6])\s*px",w,re.I)
            if m:return int(m[1]),box
        for j in range(len(line)-1):
            a,ab=line[j];b,bb=line[j+1]
            m=re.fullmatch(r"(2[2-9]|3[0-9]|4[0-6])px",a+b,re.I)
            if m:return int(m[1]),(ab[0],min(ab[1],bb[1]),bb[0]+bb[2]-ab[0],max(ab[1]+ab[3],bb[1]+bb[3])-min(ab[1],bb[1]))
    return None
def open_gold_size(name,expected_size=34):
    adb("shell","input","tap",*grip_point(name+"-grip",expected_size));time.sleep(2)
    for _ in range(4):
        result=gold_size_label(name)
        if result:return result
        time.sleep(1)
    raise AssertionError("Gold-control size slider value not visually established")
def visible_range_bounds():
    location="/sdcard/seneternal-synthetic-range.xml"
    adb("shell","rm","-f",location,check=False)
    result=adb("shell","uiautomator","dump",location,check=False)
    if "dumped to" not in result.lower():return None
    try:
        tree=ET.fromstring(adb("shell","cat",location,check=False))
    except ET.ParseError:return None
    for n in tree.iter("node"):
        cls=n.get("class","")
        if cls.endswith("SeekBar") or "Gold controls size" in n.get("content-desc",""):
            bounds=list(map(int,re.findall(r"\d+",n.get("bounds",""))))
            if len(bounds)==4 and bounds[2]>bounds[0] and bounds[3]>bounds[1]:
                print("Actual accessible gold slider bounds:",bounds,flush=True)
                return bounds
    return None
def change_gold_size():
    old,box=open_gold_size("prior-gold-slider")
    assert old==34,"Unexpected synthetic guest default gold size"
    bounds=visible_range_bounds()
    # Prefer the real accessibility range, not inferred label-relative pixels.
    # Exact CSS can produce rotated visual bounds, so try both axis directions.
    if bounds:
        l,t,r,b=bounds;x=(l+r)//2;y=(t+b)//2
        offsets=[(x,t+max(2,(b-t)//8)),(x,b-max(2,(b-t)//8)),(l+max(2,(r-l)//8),y),(r-max(2,(r-l)//8),y)]
    else:
        x=box[0]+box[2]//2
        offsets=[(x,box[1]-i) for i in (20,40,60,80,110,130)]
    print("Actual current label:",old,"bounds:",box,flush=True)
    for i,(x,y) in enumerate(offsets):
        adb("shell","input","tap",x,y);time.sleep(1)
        result=gold_size_label("prior-gold-attempt-"+str(i))
        if result is None:
            result=open_gold_size("prior-gold-reopen-"+str(i),old)
        print("Actual slider result:",result,flush=True)
        if result[0]!=old:return result[0]
    # Android exposes WebView HTML ranges as focusable controls; send real keyboard
    # input only with a visibly opened range and require a visible value change.
    if bounds:
        l,t,r,b=bounds
        adb("shell","input","tap",(l+r)//2,(t+b)//2)
        adb("shell","input","keyevent","KEYCODE_DPAD_RIGHT");time.sleep(1)
        result=gold_size_label("prior-gold-keyboard")
        if result and result[0]!=old:return result[0]
    raise AssertionError("Actual UI did not modify gold-control size")
def first_install():
    m=re.search(r"firstInstallTime=([^\r\n]+)",command(f"dumpsys package {pkg}"))
    assert m
    return m[1].strip()
def verify_no_runtime_permission():
    p=command(f"dumpsys package {pkg}")
    for name in ("RECORD_AUDIO","CAMERA"):
        assert not re.search(r"android\.permission\."+name+r": granted=true",p),f"Unexpected {name} grant"
try:
    assert command("getprop ro.kernel.qemu")=="1","disposable emulator required"
    assert "arm64-v8a" in command("getprop ro.product.cpu.abilist").split(","),"BLOCKED: hosted emulator lacks ARM64 ABI"
    assert "package:"+pkg not in command("pm list packages "+pkg),"preexisting install forbidden"
    # Turn off device connectivity as a second layer; do not use user data or sign in.
    adb("shell","svc","wifi","disable"); adb("shell","svc","data","disable")
    adb("shell","wm","size","1280x800"); adb("shell","wm","density","160")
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
    if phase=="preference":
        install(out/"prior.apk");block()
        installed=first_install()
        launch("prior-launch")
        value=change_gold_size()
        adb("shell","am","force-stop",pkg)
        assert copied_gold_preference()==value,"Actual old UI change not durably persisted"
        install(out/"candidate.apk",upgrade=True);block()
        assert first_install()==installed,"Original installation not preserved"
        assert copied_gold_preference()==value,"App-private existing preference changed during APK upgrade"
        launch("candidate-launch",require_settings=False)
        assert open_gold_size("candidate-visible",value)[0]==value,"Upgraded app visible gold size not retained"
        adb("shell","am","force-stop",pkg)
        launch("candidate-restart",require_settings=False)
        assert open_gold_size("candidate-restart-visible",value)[0]==value,"Reopened app visible gold size not retained"
        adb("shell","am","force-stop",pkg)
        assert copied_gold_preference()==value,"Actual upgraded app did not retain preference through reopen"
        verify_no_runtime_permission()
        print("PASS exact old/current official APK same-signer app preference migration; actual synthetic UI gold-control size persisted through upgrade and force-stop/restart:",value,"px. Table/deck-state and SUR migration are separate unqualified gates.",flush=True)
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
