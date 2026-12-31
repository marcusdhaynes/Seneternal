package com.somniel.sur.seneternal;
// SUR schema-2 updater (fresh, 2026-12-21). Five reconciled edits applied:
// stable.json URL; files[]+blobBaseUrl; NO manual Accept-Encoding (HttpURLConnection
// auto-gzip only when header left alone); persisted buildNumber+installId;
// health timeout from manifest. Plus persisted backoff + bundled releaseId stamp.
// Signature-before-trust, ECDSA P-256 DER, delta objects, provisional boot,
// rollback+quarantine. No service/timer/wakelock: launch/resume only. UNCOMPILED here.
import android.content.*;
import android.net.*;
import android.util.Base64;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.text.SimpleDateFormat;
import java.util.*;

public final class SurUpdater {
  // Held test-only: release builds cannot activate a disposable pin.
  static final SurChannel CHANNEL=SurChannel.select(BuildConfig.DEBUG&&BuildConfig.SUR_V2_ENABLED,BuildConfig.SUR_V2_PUBLIC_KEY_B64,BuildConfig.SUR_V2_OTHER_PINS_B64);
  static final String MANIFEST_URL=CHANNEL.manifestUrl,KEY_ID=CHANNEL.keyId,PUBLIC_KEY_B64=CHANNEL.pin;
  static final long THROTTLE=60_000L,BACKOFF_MAX=6L*3600_000,STORAGE_RESERVE=16L<<20;
  private final Context ctx; private final SharedPreferences p; private final File root;
  private static final java.util.concurrent.atomic.AtomicBoolean CHECKING=new java.util.concurrent.atomic.AtomicBoolean();
  private volatile File bootSlot;
  private volatile String bootProvisional;
  private volatile long bootHealthTimeout=8000;
  private volatile boolean bootInitialized;
  public SurUpdater(Context c){ ctx=c.getApplicationContext(); p=c.getSharedPreferences(CHANNEL.stateName,0);
    root=new File(c.getFilesDir(),CHANNEL.storageName); new File(root,"objects").mkdirs(); new File(root,"slots").mkdirs();
    if(!p.contains("installId")) p.edit().putString("installId",UUID.randomUUID().toString())
      .putString("current",BuildConfig.BUNDLED_RELEASE_ID).putInt("buildNumber",BuildConfig.BUNDLED_BUILD).apply(); }

  private File completeSlot(String id){
    if(!CHANNEL.enabled||!safeId(id)) return null;
    File f=new File(new File(root,"slots"),id);
    return new File(f,".complete").isFile()?f:null;
  }
  static boolean safeId(String x){return x!=null&&x.matches("[A-Za-z0-9][A-Za-z0-9._-]{0,127}")&&!x.contains("..");}
  public File activeSlot(){if(!bootInitialized)throw new IllegalStateException("SUR boot not initialized");return bootSlot;}
  public long healthTimeoutMs(){return bootHealthTimeout;}
  public boolean provisional(){return bootProvisional!=null;}
  /** Select one immutable content slot per WebView lifetime. Stage is next boot only. */
  public synchronized void onBoot(){
    if(bootInitialized)return;
    String next=p.getString("provisional",null);
    if(next!=null){
      File candidate=completeSlot(next);
      if(p.getBoolean("provisionalBooted",false)||candidate==null){
        clearProvisional(next);
      }else{
        bootSlot=candidate;bootProvisional=next;
        bootHealthTimeout=p.getLong("healthTimeoutMs",8000);
        if(!p.edit().putBoolean("provisionalBooted",true).commit())throw new IllegalStateException("Cannot persist provisional boot");
      }
    }
    if(bootProvisional==null)bootSlot=completeSlot(p.getString("current",""));
    bootInitialized=true;
  }
  private synchronized void clearProvisional(String bad){
    if(!Objects.equals(bad,p.getString("provisional",null)))return;
    Set<String> q=new HashSet<>(p.getStringSet("quarantine",Collections.emptySet()));if(bad!=null&&!bad.isEmpty())q.add(bad);
    if(!p.edit().putStringSet("quarantine",q).remove("provisional").remove("provisionalBooted").remove("pendingBuild").remove("etag").commit())throw new IllegalStateException("Cannot persist rollback");
  }
  public synchronized void healthOk(){
    String tested=bootProvisional;
    if(tested==null||!tested.equals(p.getString("provisional",null)))return;
    if(!p.edit().putString("current",tested).putInt("buildNumber",p.getInt("pendingBuild",0)).remove("pendingBuild")
      .remove("provisional").remove("provisionalBooted").commit())throw new IllegalStateException("Cannot persist healthy boot");
    bootProvisional=null; // bootSlot remains the same, no cross-slot resource fallback
  }
  public synchronized void rollback(){String tested=bootProvisional;if(tested!=null)clearProvisional(tested); /* next Activity boot selects previous whole slot */ }

  public void checkAsync(){
    if(!CHANNEL.enabled||!CHECKING.compareAndSet(false,true))return;
    new Thread(()->{try{check();}catch(Exception e){fail();}finally{CHECKING.set(false);}},"sur").start();
  }
  void fail(){ int n=p.getInt("failures",0)+1;
    p.edit().putInt("failures",n).putLong("backoffUntil",
      System.currentTimeMillis()+Math.min(BACKOFF_MAX,60_000L<<(Math.min(n-1,10)))).apply(); }

  public String check() throws Exception {
    if(!CHANNEL.enabled)return "disabled";
    if(p.contains("provisional"))return "pending"; // never overwrite a staged or currently tested release
    long now=System.currentTimeMillis();
    if(now-p.getLong("lastCheck",0)<THROTTLE) return "throttled";
    if(now<p.getLong("backoffUntil",0)) return "backoff";
    ConnectivityManager cm=(ConnectivityManager)ctx.getSystemService(Context.CONNECTIVITY_SERVICE);
    if(cm!=null&&cm.getActiveNetwork()==null)return "offline";
    HttpURLConnection c=(HttpURLConnection)new URL(MANIFEST_URL).openConnection();
    c.setInstanceFollowRedirects(false);c.setConnectTimeout(10000);c.setReadTimeout(15000);
    try{
    String etag=p.getString("etag",null); if(etag!=null) c.setRequestProperty("If-None-Match",etag);
    // deliberately NO Accept-Encoding header
    if(c.getResponseCode()==304){ p.edit().putLong("lastCheck",now).putInt("failures",0).apply(); return "304"; }
    if(c.getResponseCode()!=200){ fail(); return "http"; }
    byte[] raw;try(InputStream in=c.getInputStream()){raw=readAll(in,2*1024*1024);}
    JSONObject m=new JSONObject(new String(raw,StandardCharsets.UTF_8));
    if(!verify(m) || !valid(m)){ fail(); return "untrusted"; }
    String gate=gates(m,now); if(gate!=null){ p.edit().putLong("lastCheck",now).apply(); return "gated:"+gate; }
    String id=m.getString("releaseId");
    if(id.equals(p.getString("current",""))){ store(c,now); return "current"; }
    if(p.getStringSet("quarantine",Collections.emptySet()).contains(id)) return "quarantined";
    File slot=new File(new File(root,"slots"),id);
    JSONArray files=m.getJSONArray("files");
    if(slot.exists()){
      // Crash after atomic slot publication but before journal commit can be
      // recovered using the same verified manifest; never adopt mixed bytes.
      if(!matchingSlot(slot,files)){fail();return "existing-slot-corrupt";}
    }else{
      long delta=0;List<JSONObject> missing=new ArrayList<>();Set<String> queued=new HashSet<>();
      File objects=new File(root,"objects");
      for(int i=0;i<files.length();i++){
        JSONObject f=files.getJSONObject(i);String hash=f.getString("sha256");
        if(!matchingObject(f)&&queued.add(hash)){
          long size=f.getLong("sizeBytes");File partial=new File(objects,hash+".partial");
          long reusable=partial.isFile()&&partial.length()<size?partial.length():0;
          missing.add(f);delta=SurAssetPolicy.add(delta,size-reusable);
        }
      }
      long need=Math.addExact(delta,m.getLong("totalSizeBytes"));
      if(!SurObjectIO.hasSpace(root.getUsableSpace(),need,STORAGE_RESERVE))return "deferred-storage";
      for(JSONObject f:missing){
        String hash=f.getString("sha256");File object=new File(objects,hash),partial=new File(objects,hash+".partial");
        long size=f.getLong("sizeBytes");
        if(partial.length()>size)Files.deleteIfExists(partial.toPath());
        if(partial.isFile()&&partial.length()==size){
          if(SurObjectIO.digest(partial).equals(hash)){SurObjectIO.promote(partial,object);continue;}
          Files.deleteIfExists(partial.toPath());
        }
        long start=partial.isFile()?partial.length():0;
        HttpURLConnection b=(HttpURLConnection)new URL(m.getString("blobBaseUrl")+hash).openConnection();
        try{
          b.setInstanceFollowRedirects(false);b.setConnectTimeout(10000);b.setReadTimeout(30000);
          b.setRequestProperty("Accept-Encoding","identity");if(start>0)b.setRequestProperty("Range","bytes="+start+"-");
          int code=b.getResponseCode();
          if(code==200)start=0;
          else if(code!=206||!SurObjectIO.validRange(b.getHeaderField("Content-Range"),start,size)){fail();return "blob-http";}
          String encoding=b.getHeaderField("Content-Encoding");
          if(encoding!=null&&!"identity".equalsIgnoreCase(encoding)){fail();return "blob-encoding";}
          try(InputStream in=b.getInputStream()){SurObjectIO.appendExact(in,partial,start,size);}
          if(partial.length()!=size||!SurObjectIO.digest(partial).equals(hash)){Files.deleteIfExists(partial.toPath());fail();return "corrupt";}
          SurObjectIO.promote(partial,object);
        }finally{b.disconnect();}
      }
      File pending=new File(slot.getParentFile(),".stage-"+UUID.randomUUID());
      if(!pending.mkdir())throw new IOException("Could not create stage");
      try{
        for(int i=0;i<files.length();i++){
          JSONObject f=files.getJSONObject(i);if(!matchingObject(f)){fail();return "corrupt-cached";}
          File dst=new File(pending,f.getString("path"));
          if(!dst.getCanonicalPath().startsWith(pending.getCanonicalPath()+File.separator)){fail();return "escape";}
          dst.getParentFile().mkdirs();
          Files.copy(new File(objects,f.getString("sha256")).toPath(),dst.toPath());
        }
        Files.write(new File(pending,".complete").toPath(),new byte[0]);
        Files.move(pending.toPath(),slot.toPath(),StandardCopyOption.ATOMIC_MOVE);
      }finally{if(pending.exists())deleteStage(pending);}
    }
    if(!p.edit().putString("provisional",id).putBoolean("provisionalBooted",false).putInt("pendingBuild",m.getInt("buildNumber"))
      .putLong("healthTimeoutMs",m.getJSONObject("health").getLong("timeoutMs"))
      .putString("etag",c.getHeaderField("ETag")).putLong("lastCheck",now).putInt("failures",0).commit())throw new IOException("Could not persist staged state");
    return "staged"; }finally{c.disconnect();} }
  boolean matchingObject(JSONObject f)throws Exception{
    File object=new File(new File(root,"objects"),f.getString("sha256"));
    return object.isFile()&&object.length()==f.getLong("sizeBytes")&&SurObjectIO.digest(object).equals(f.getString("sha256"));
  }
  static void deleteStage(File stage)throws IOException{
    try(java.util.stream.Stream<Path> items=Files.walk(stage.toPath())){
      Path[] paths=items.sorted(Comparator.reverseOrder()).toArray(Path[]::new);
      for(Path p:paths)Files.deleteIfExists(p);
    }
  }
  boolean matchingSlot(File slot,JSONArray files)throws Exception{
    if(!new File(slot,".complete").isFile())return false;
    Set<String> expected=new HashSet<>();expected.add(".complete");
    for(int i=0;i<files.length();i++){
      JSONObject f=files.getJSONObject(i);String p=f.getString("path");expected.add(p);
      File v=new File(slot,p);
      if(!v.getCanonicalPath().startsWith(slot.getCanonicalPath()+File.separator)||!v.isFile()||v.length()!=f.getLong("sizeBytes")||!SurObjectIO.digest(v).equals(f.getString("sha256")))return false;
    }
    try(java.util.stream.Stream<Path> items=Files.walk(slot.toPath())){
      return items.allMatch(v->!Files.isSymbolicLink(v)&&(Files.isDirectory(v)||expected.contains(slot.toPath().relativize(v).toString().replace(File.separatorChar,'/'))));
    }
  }
  void store(HttpURLConnection c,long now){ p.edit().putString("etag",c.getHeaderField("ETag"))
      .putLong("lastCheck",now).putInt("failures",0).apply(); }

  static boolean verify(JSONObject m){
    if(!CHANNEL.enabled)return false;
    try{ JSONObject s=m.getJSONObject("signature");
      if(!"ecdsa-p256-sha256".equals(s.getString("algorithm"))||!KEY_ID.equals(s.getString("keyId"))) return false;
      byte[] sig=Base64.decode(s.getString("value"),Base64.DEFAULT); if(!isDer(sig)) return false;
      JSONObject copy=new JSONObject(m.toString()); copy.remove("signature");
      PublicKey k=KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(
        Base64.decode(PUBLIC_KEY_B64,Base64.DEFAULT)));
      Signature v=Signature.getInstance("SHA256withECDSA"); v.initVerify(k);
      v.update(canonical(copy).getBytes(StandardCharsets.UTF_8)); return v.verify(sig);
    }catch(Exception e){ return false; } }
  static boolean isDer(byte[] b){ if(b.length<8||b.length>72||b[0]!=0x30||b[1]!=b.length-2) return false;
    int p=2; for(int n=0;n<2;n++){ if(p+2>b.length||b[p]!=2) return false; int l=b[p+1];
      if(l<=0||l>33||p+2+l>b.length||(b[p+2]&0x80)!=0) return false; p+=2+l; } return p==b.length; }
  static final Set<String> TOP=new HashSet<>(Arrays.asList("schemaVersion appId channel releaseId version buildNumber createdAt expiresAt minNativeVersion minSurVersion bridge entrypoint blobBaseUrl files totalSizeBytes rollout health signature".split(" ")));
  static long integer(JSONObject o,String key)throws Exception{Object n=o.get(key);if(!(n instanceof Integer||n instanceof Long))throw new IllegalArgumentException("noninteger "+key);return ((Number)n).longValue();}
  static boolean valid(JSONObject m){
    if(!CHANNEL.enabled)return false;
    try{
      for(Iterator<String> i=m.keys();i.hasNext();)if(!TOP.contains(i.next()))return false;
      if(integer(m,"schemaVersion")!=2||!"seneternal".equals(m.getString("appId"))||!safeId(m.getString("releaseId"))||!"index.html".equals(m.getString("entrypoint")))return false;
      if(!new URL(new URL(MANIFEST_URL),"objects/").toString().equals(m.getString("blobBaseUrl")))return false;
      for(String key:new String[]{"version","minNativeVersion","minSurVersion"})if(!m.getString(key).matches("[0-9]{1,9}\\.[0-9]{1,9}\\.[0-9]{1,9}"))return false;
      long build=integer(m,"buildNumber");if(build<0||build>Integer.MAX_VALUE)return false;
      JSONObject roll=m.getJSONObject("rollout"),health=m.getJSONObject("health"),bridge=m.getJSONObject("bridge");
      long pct=integer(roll,"percent"),timeout=integer(health,"timeoutMs"),min=integer(bridge,"min"),max=integer(bridge,"max");
      if(pct<0||pct>100||timeout<1||timeout>120000||health.getJSONArray("requiredChecks").length()<1||min<0||min>max||max>Integer.MAX_VALUE)return false;
      JSONArray f=m.getJSONArray("files");if(f.length()<1||f.length()>8192)return false;
      List<String> names=new ArrayList<>();Map<String,Long> hashes=new HashMap<>();long total=0;
      for(int i=0;i<f.length();i++){
        JSONObject x=f.getJSONObject(i);String path=x.getString("path"),hash=x.getString("sha256"),kind=x.getString("kind");
        for(Iterator<String> keys=x.keys();keys.hasNext();)if(!Arrays.asList("path","sha256","sizeBytes","kind").contains(keys.next()))return false;
        if(!Arrays.asList("interface","logic","assets","content").contains(kind)||!hash.matches("[0-9a-f]{64}"))return false;
        long size=integer(x,"sizeBytes");Long existing=hashes.putIfAbsent(hash,size);if(existing!=null&&existing.longValue()!=size)return false;
        total=SurAssetPolicy.add(total,size);names.add(path);
      }
      return SurAssetPolicy.inventory(names)&&total==integer(m,"totalSizeBytes");
    }catch(Exception e){return false;}
  }
  static int cmpVersion(String a,String b){String[] x=a.split("\\."),y=b.split("\\.");for(int i=0;i<3;i++){int c=Integer.compare(Integer.parseInt(x[i]),Integer.parseInt(y[i]));if(c!=0)return c;}return 0;}
  String gates(JSONObject m,long now) throws Exception {
    if(!"stable".equals(m.getString("channel"))) return "channel";
    if(cmpVersion("1.0.0",m.getString("minNativeVersion"))<0||cmpVersion("0.1.0",m.getString("minSurVersion"))<0)return "native-too-old";
    if(m.getInt("buildNumber")<p.getInt("buildNumber",0)) return "downgrade";
    JSONObject br=m.getJSONObject("bridge"); if(1<br.getInt("min")||1>br.getInt("max")) return "bridge";
    if(!m.isNull("expiresAt")){ SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'",Locale.US);
      f.setTimeZone(TimeZone.getTimeZone("UTC")); f.setLenient(false);
      if(f.parse(m.getString("expiresAt")).getTime()<=now) return "expired"; }
    byte[] h=MessageDigest.getInstance("SHA-256").digest(
      (p.getString("installId","")+":"+m.getString("releaseId")).getBytes(StandardCharsets.UTF_8));
    long bucket=((h[0]&0xffL)<<24)|((h[1]&0xffL)<<16)|((h[2]&0xffL)<<8)|(h[3]&0xffL);
    if(bucket%100>=m.getJSONObject("rollout").getInt("percent")) return "rollout";
    return null; }
  static String sha256(byte[] d) throws Exception { StringBuilder s=new StringBuilder();
    for(byte b:MessageDigest.getInstance("SHA-256").digest(d)) s.append(String.format("%02x",b)); return s.toString(); }
  static byte[] readAll(InputStream in,int max) throws Exception { ByteArrayOutputStream o=new ByteArrayOutputStream();
    byte[] b=new byte[8192]; int n; while((n=in.read(b))>0){ o.write(b,0,n); if(o.size()>max) throw new IOException("too large"); } return o.toByteArray(); }
  // Canonical JSON: sorted keys (UTF-16), safe ints only — must match shared/sur.mjs
  static String canonical(Object v) throws Exception {
    if(v==null||v==JSONObject.NULL) return "null";
    if(v instanceof Boolean) return v.toString();
    if(v instanceof Integer||v instanceof Long) return v.toString();
    if(v instanceof Number) throw new IllegalArgumentException("non-integer in signed manifest");
    if(v instanceof String){ String s=(String)v; StringBuilder o=new StringBuilder("\"");
      for(int i=0;i<s.length();i++){ char c=s.charAt(i);
        if(c=='"')o.append("\\\""); else if(c=='\\')o.append("\\\\");
        else if(c=='\b')o.append("\\b"); else if(c=='\f')o.append("\\f");
        else if(c=='\n')o.append("\\n"); else if(c=='\r')o.append("\\r");
        else if(c=='\t')o.append("\\t"); else if(c<0x20)o.append(String.format("\\u%04x",(int)c));
        else o.append(c); } return o.append('"').toString(); }
    if(v instanceof JSONArray){ JSONArray a=(JSONArray)v; List<String> x=new ArrayList<>();
      for(int i=0;i<a.length();i++) x.add(canonical(a.get(i))); return "["+String.join(",",x)+"]"; }
    JSONObject o=(JSONObject)v; List<String> ks=new ArrayList<>();
    for(Iterator<String> i=o.keys();i.hasNext();) ks.add(i.next()); Collections.sort(ks);
    List<String> x=new ArrayList<>(); for(String k:ks) x.add(canonical(k)+":"+canonical(o.get(k)));
    return "{"+String.join(",",x)+"}"; }
}
