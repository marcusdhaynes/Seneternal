package com.somniel.sur.seneternal;
import java.util.*;
public final class SeneternalAssetPolicyFixture{
 static void req(boolean x){if(!x)throw new AssertionError("asset policy failed");}
 public static void main(String[] a){
  req(SurAssetPolicy.inventory(Arrays.asList("index.html","assets/main-Xy_z.js","assets/worker.js","assets/wasmoon.wasm","assets/theme.css","favicon.svg","manifest.webmanifest","pwa-192.png")));
  req(!SurAssetPolicy.inventory(Arrays.asList("index.html","assets/A.js","assets/a.js")));
  req(!SurAssetPolicy.inventory(Arrays.asList("index.html","assets/entry.js","assets/entry.js/nested.json")));
  for(String p:Arrays.asList("../index.html","/assets/a.js","assets/../evil.js","assets/.env","assets/a.js/","assets/a%2fsecret.js","sw.js","backend/keys.json","assets/native.apk","assets/extra.html","private-data.json"))req(!SurAssetPolicy.path(p));
  req(SurAssetPolicy.add(0,140*1024*1024L)==140*1024*1024L);
  try{SurAssetPolicy.add(SurAssetPolicy.MAX_SAFE_INT,1);throw new AssertionError("overflow accepted");}catch(IllegalArgumentException ok){}
  System.out.println("PASS asset inventory, WASM/worker allowlist, duplicate/parent/path traversal rejection and no content-size policy cap");
 }
}
