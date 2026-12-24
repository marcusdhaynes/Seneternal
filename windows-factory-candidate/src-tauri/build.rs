use std::{fs,path::{Path,PathBuf}};
fn visit(root:&Path,dir:&Path,out:&Path,items:&mut Vec<(String,PathBuf)>){
 for e in fs::read_dir(dir).unwrap(){
  let e=e.unwrap();let p=e.path();let t=e.file_type().unwrap();
  assert!(!t.is_symlink(),"symlink refused");
  if t.is_dir(){visit(root,&p,out,items);continue}
  let rel=p.strip_prefix(root).unwrap().to_str().unwrap().replace('\\',"/");
  if rel=="sw.js" || rel.starts_with('.') || rel.ends_with(".map"){continue}
  assert!(["html","css","js","mjs","json","webmanifest","svg","png","jpg","jpeg","webp","gif","ico","woff2","woff","wasm","mp3","ogg","wav","txt"].contains(&p.extension().and_then(|x|x.to_str()).unwrap_or("")),"unexpected build asset {rel}");
  assert!(!rel.contains(['\\',':','%','\0']) && rel.len()<=512);
  let dest=out.join(&rel);fs::create_dir_all(dest.parent().unwrap()).unwrap();fs::copy(&p,&dest).unwrap();
  println!("cargo:rerun-if-changed={}",p.display());items.push((rel,dest));
 }
}
fn main(){
 let root=PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../apps/web/dist").canonicalize().unwrap();
 let out=PathBuf::from(std::env::var_os("OUT_DIR").unwrap());
 let mut items=Vec::new();visit(&root,&root,&out.join("seneternal-embedded"),&mut items);items.sort();
 for required in ["index.html","favicon.svg","manifest.webmanifest"]{assert!(items.iter().any(|(p,_)|p==required),"missing {required}");}
 let mut code=String::from("fn asset(p:&str)->Option<&'static [u8]>{match p{");
 for (name,path) in items {code+=&format!("{name:?}=>Some(include_bytes!({:?})),",path.to_str().unwrap());}
 code+="_=>None,}}";fs::write(out.join("embedded.rs"),code).unwrap();tauri_build::build();
}
