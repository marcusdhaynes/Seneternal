package com.somniel.sur.seneternal;
// Thin SUR container derived from CI-green Pheme; ADDED file chooser + media
// permission grant (Pheme had neither). blob: downloads NOT bridged - see README gate.
import android.app.Activity; import android.app.AlertDialog; import android.content.Intent; import android.content.res.Configuration; import android.content.pm.PackageManager; import android.Manifest;
import android.net.Uri; import android.os.*; import android.webkit.*;
import java.io.*; import java.util.*;
public class MainActivity extends Activity {
  private WebView web; private SurUpdater sur; private final Handler h=new Handler(Looper.getMainLooper());
  // Keep the prior Tauri Android HTTP origin so an in-place upgrade can access its WebView storage.
  private static final String ORIGIN="http://tauri.localhost";
  private static final int MIC_PERMISSION=43;
  private ValueCallback<Uri[]> picker;
  private PermissionRequest pendingMic;
  private AlertDialog micDialog;
  static boolean trusted(Uri u){ return u!=null && "http".equals(u.getScheme()) && "tauri.localhost".equals(u.getHost()) && u.getUserInfo()==null && (u.getPort()==-1||u.getPort()==80); }
  boolean trustedPage(){return web!=null&&web.getUrl()!=null&&trusted(Uri.parse(web.getUrl()));}
  void finishMic(PermissionRequest r,boolean allow){if(pendingMic!=r)return;pendingMic=null;if(micDialog!=null){micDialog.dismiss();micDialog=null;}if(allow&&!isFinishing()&&trustedPage()&&trusted(r.getOrigin())&&checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});else r.deny();}

  @Override protected void onCreate(Bundle b){ super.onCreate(b);
    sur=new SurUpdater(this); sur.onBoot();
    web=new WebView(this); setContentView(web);
    WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setMediaPlaybackRequiresUserGesture(false);
    web.setWebChromeClient(new WebChromeClient(){
      @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
        if(!trustedPage()){cb.onReceiveValue(null);return true;}
        if(picker!=null)picker.onReceiveValue(null); picker=cb;
        try{ startActivityForResult(p.createIntent(),42); return true; }
        catch(Exception e){ picker=null; return false; } }
      @Override public void onPermissionRequest(final PermissionRequest r){runOnUiThread(()->{
        if(!trustedPage()||!trusted(r.getOrigin())||pendingMic!=null||r.getResources().length!=1||!PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r.getResources()[0])){r.deny();return;}
        pendingMic=r;
        micDialog=new AlertDialog.Builder(MainActivity.this).setTitle("Microphone access").setMessage("Allow Seneternal to use your microphone for this voice request?")
          .setPositiveButton("Allow",(d,w)->{if(pendingMic!=r)return;if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)finishMic(r,true);else requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},MIC_PERMISSION);})
          .setNegativeButton("Deny",(d,w)->finishMic(r,false)).setOnCancelListener(d->finishMic(r,false)).show();
      }); }
      @Override public void onPermissionRequestCanceled(PermissionRequest r){runOnUiThread(()->{if(pendingMic==r){pendingMic=null;if(micDialog!=null){micDialog.dismiss();micDialog=null;}}});} });
    web.setWebViewClient(new WebViewClient(){
      @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
        if(!trusted(r.getUrl())) return null; // APIs = real network
        String path=r.getUrl().getPath(); if(path==null||path.equals("/")) path="/index.html";
        if(path.endsWith("/sw.js")) return resp("text/javascript",new ByteArrayInputStream(new byte[0]));
        File slot=sur.activeSlot();
        try{ if(slot!=null){ File f=new File(slot,path.substring(1));
            if(f.getCanonicalPath().startsWith(slot.getCanonicalPath()+File.separator)&&f.isFile())
              return resp(mime(path),new FileInputStream(f));
            return notFound(); } // never fill a downloaded slot with factory resources
          return resp(mime(path),getAssets().open("www"+path));
        }catch(Exception e){ return notFound(); } }
      @Override public void onPageFinished(WebView v,String u){ if(trusted(Uri.parse(u))&&sur.provisional()) scheduleHealth(); }
    });
    boolean tv=(getResources().getConfiguration().uiMode&Configuration.UI_MODE_TYPE_MASK)==Configuration.UI_MODE_TYPE_TELEVISION;
    web.loadUrl(ORIGIN+"/index.html"+(tv?"?sur-tv=1":""));
    sur.checkAsync(); }
  @Override protected void onActivityResult(int q,int c,Intent d){ super.onActivityResult(q,c,d);
    if(q==42&&picker!=null){ picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(c,d)); picker=null; } }
  @Override public void onRequestPermissionsResult(int q,String[] permissions,int[] results){super.onRequestPermissionsResult(q,permissions,results);if(q==MIC_PERMISSION&&pendingMic!=null)finishMic(pendingMic,results.length==1&&results[0]==PackageManager.PERMISSION_GRANTED);}
  @Override protected void onDestroy(){h.removeCallbacksAndMessages(null);if(pendingMic!=null)finishMic(pendingMic,false);if(picker!=null){picker.onReceiveValue(null);picker=null;}if(web!=null){web.stopLoading();web.destroy();web=null;}super.onDestroy();}
  void scheduleHealth(){ h.postDelayed(()->{if(web==null||!sur.provisional()||isDestroyed())return;web.evaluateJavascript(
      "(document.readyState!=='loading'&&!!document.getElementById('root')&&document.getElementById('root').children.length>0)",ok->{
        if(web==null||isDestroyed()||!sur.provisional())return;
        if("true".equals(ok)) sur.healthOk(); else { sur.rollback(); web.stopLoading(); recreate(); } });},Math.min(sur.healthTimeoutMs(),8000)); }
  @Override protected void onResume(){ super.onResume(); if(sur!=null) sur.checkAsync(); }
  static WebResourceResponse notFound(){return new WebResourceResponse("text/plain","utf-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
  static WebResourceResponse resp(String m,InputStream in){ return new WebResourceResponse(m,"utf-8",in); }
  static String mime(String p){ String x=p.toLowerCase();
    if(x.endsWith(".html"))return"text/html"; if(x.endsWith(".js")||x.endsWith(".mjs"))return"text/javascript";
    if(x.endsWith(".css"))return"text/css"; if(x.endsWith(".json")||x.endsWith(".webmanifest"))return"application/json";
    if(x.endsWith(".wasm"))return"application/wasm"; if(x.endsWith(".svg"))return"image/svg+xml";
    if(x.endsWith(".png"))return"image/png"; if(x.endsWith(".jpg")||x.endsWith(".jpeg"))return"image/jpeg";
    if(x.endsWith(".webp"))return"image/webp"; if(x.endsWith(".ico"))return"image/x-icon";
    if(x.endsWith(".woff2"))return"font/woff2"; if(x.endsWith(".txt"))return"text/plain";
    return"application/octet-stream"; }
}
