package com.somniel.sur.seneternal;
import java.util.*;
/** Static web-only Seneternal release inventory; no user data, native code,
 * arbitrary remote origin, service worker replacement, paths outside assets. */
public final class SurAssetPolicy {
  static final long MAX_SAFE_INT=9007199254740991L;
  static final Set<String> ROOT=Collections.unmodifiableSet(new HashSet<>(Arrays.asList("index.html","favicon.svg","manifest.webmanifest","pwa-192.png","pwa-512.png")));
  static final Set<String> EXT=Collections.unmodifiableSet(new HashSet<>(Arrays.asList("js","mjs","css","json","wasm","svg","png","jpg","jpeg","webp","ico","gif","woff","woff2","ttf","otf","glb","gltf","bin","txt","mp3","ogg","wav","mp4","webm")));
  static boolean path(String p){
    if(p==null||p.length()>512||!p.matches("[A-Za-z0-9_./-]+")||p.startsWith("/")||p.contains("//"))return false;
    for(String x:p.split("/",-1))if(x.isEmpty()||x.startsWith(".")||x.equals(".."))return false;
    if(ROOT.contains(p))return true;
    if(!p.startsWith("assets/")||p.endsWith("/"))return false;
    int dot=p.lastIndexOf('.');return dot>p.lastIndexOf('/')&&EXT.contains(p.substring(dot+1).toLowerCase(Locale.ROOT));
  }
  static boolean inventory(Collection<String> paths){
    if(paths==null||paths.isEmpty()||paths.size()>8192||!paths.contains("index.html"))return false;
    Set<String> folded=new HashSet<>();
    for(String p:paths)if(!path(p)||!folded.add(p.toLowerCase(Locale.ROOT)))return false;
    for(String p:folded){int i=p.lastIndexOf('/');while(i>0){if(folded.contains(p.substring(0,i)))return false;i=p.lastIndexOf('/',i-1);}}
    return true;
  }
  static long add(long a,long n){if(a<0||n<0||a>MAX_SAFE_INT||n>MAX_SAFE_INT-a)throw new IllegalArgumentException("invalid signed size");return a+n;}
}
