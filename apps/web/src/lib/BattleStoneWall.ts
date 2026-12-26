import * as THREE from 'three';
import {DUEL_WALL_DEPTH,DUEL_WALL_HEIGHT} from './scoreOrbDimensions';
/** A real low masonry divider in the existing native scene. Instancing
 * keeps this decorative, varied stonework cheap even on software GPUs. */
export function createBattleStoneWall(scene:THREE.Scene,depthOnly=false){
 const group=new THREE.Group();group.name='seneternal-battle-stone-wall';group.visible=false;scene.add(group);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 let seed=7193;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 if(ctx){
  const img=ctx.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const i=(y*128+x)*4,grain=rand()*42,vein=Math.sin(x*.15+Math.sin(y*.09)*3)*8,base=150+grain+vein;
   img.data[i]=base;img.data[i+1]=base*.96;img.data[i+2]=base*.88;img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);
  for(let i=0;i<120;i++){const x=rand()*128,y=rand()*128;ctx.fillStyle='rgba(37,33,25,'+(rand()*.22)+')';ctx.fillRect(x,y,1+rand()*3,1+rand()*2);}
 }
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const bump=new THREE.CanvasTexture(canvas);
 const stone=new THREE.MeshStandardMaterial({map:tex,bumpMap:bump,bumpScale:.48,roughness:.94,metalness:0,colorWrite:!depthOnly});
 const shape=new THREE.Shape();shape.moveTo(-.44,-.44);shape.lineTo(.44,-.44);shape.lineTo(.44,.44);shape.lineTo(-.44,.44);shape.closePath();
 const brick=new THREE.ExtrudeGeometry(shape,{depth:.88,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:2,steps:1,curveSegments:1});brick.translate(0,0,-.44);
 const mesh=new THREE.InstancedMesh(brick,stone,512);mesh.frustumCulled=false;group.add(mesh);
 const mortarGeometry=new THREE.BoxGeometry(1,1,1),mortarMaterial=new THREE.MeshStandardMaterial({color:0x48443a,roughness:1,colorWrite:!depthOnly});
 const mortar=new THREE.Mesh(mortarGeometry,mortarMaterial);group.add(mortar);
 const dummy=new THREE.Object3D(),color=new THREE.Color();let lastWidth=0,lastDuel=false;
 function sync(w:number,h:number,y:number,visible:boolean,duel=false,zoom=1,x=w/2){
  group.visible=visible;if(!visible)return;
  group.position.set(x,h-y,0);group.scale.setScalar(duel?zoom:1);
  if(lastWidth===w&&lastDuel===duel)return;lastWidth=w;lastDuel=duel;seed=7193;
  const length=w*1.4,unit=Math.max(18,w/46),depth=duel?DUEL_WALL_DEPTH:7;
  const courses=duel?3:2,height=duel?DUEL_WALL_HEIGHT/courses:5;
  mortar.position.set(0,0,courses*height*.45);mortar.scale.set(length,depth-1,courses*height*.9);
  let count=0;
  for(let row=0;row<courses;row++){
   let x=-length/2-(row?unit*.43:0);
   while(x<length/2&&count<512){
    const size=unit*(.72+rand()*.55),z=height*(.86+rand()*.24);
    dummy.position.set(x+size/2,(rand()-.5)*.7,row*height+z/2);
    dummy.scale.set(size-.85,depth*(.82+rand()*.16),z-.55);
    dummy.rotation.set((rand()-.5)*.035,(rand()-.5)*.025,(rand()-.5)*.04);dummy.updateMatrix();
    mesh.setMatrixAt(count,dummy.matrix);
    color.setHSL(.095+rand()*.045,.06+rand()*.13,.34+rand()*.22);mesh.setColorAt(count,color);
    count++;x+=size;
   }
  }
  mesh.count=count;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 return {sync,frame(w:number,h:number,camera:THREE.Camera){
  if(!group.visible)return null;
  // Read the actual drawn mesh transform, not the requested DOM position.
  const p=group.position.clone().project(camera);
  return {planeX:group.position.x,planeY:h-group.position.y,zoom:group.scale.x,x:(p.x+1)*w/2,y:(1-p.y)*h/2};
 },destroy(){scene.remove(group);brick.dispose();mortarGeometry.dispose();stone.dispose();mortarMaterial.dispose();tex.dispose();bump.dispose();mesh.dispose();}};
}
