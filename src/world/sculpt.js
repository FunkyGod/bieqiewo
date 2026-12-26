import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const mat = (color, roughness=.68, metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
export const v = (x,y,z) => new T.Vector3(x,y,z);
export function place(parent, child, x=0,y=0,z=0) {
  parent.add(child);
  child.position.set(x,y,z);
  return child;
}
export const bone=(p,...xyz)=>place(p,new T.Group(),...xyz);
export function mesh(p,geo,m,...xyz) {
  const item=place(p,new T.Mesh(geo,m),...xyz);
  item.castShadow=item.receiveShadow=true;
  return item;
}
export function oval(p,m,x,y,z,w,h=w,d=w,n=16) {
  const o=mesh(p,new T.SphereGeometry(1,n,Math.floor(n*.68)),m,x,y,z);
  o.scale.set(w,h,d);
  return o;
}
export const rounded=(p,m,x,y,z,w,h,d,r)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);
export const ring=(p,m,y,r,t)=>mesh(p,new T.TorusGeometry(r,t,8,32),m,0,y,0);
export const cyl=(p,m,y,rt,rb,h)=>mesh(p,new T.CylinderGeometry(rt,rb,h,28),m,0,y,0);

// Vary cross section along a smooth spine for cloth piping, brows, moustache and leaves.
export function stroke(p,m,points,radii,segments=18) {
  const curve=new T.CatmullRomCurve3(points.map(q=>v(...q)));
  const tube=new T.TubeGeometry(curve,segments,1,8,false);
  const pos=tube.attributes.position;
  for(let i=0;i<=segments;i++) {
    const t=i/segments, c=curve.getPointAt(t), u=t*(radii.length-1);
    const j=Math.min(Math.floor(u),radii.length-2);
    const r=T.MathUtils.lerp(radii[j],radii[j+1],u-j);
    for(let k=i*9;k<i*9+9;k++){
      pos.setXYZ(k,c.x+pos.getX(k)*r,c.y+pos.getY(k)*r,c.z+pos.getZ(k)*r);
    }
  }
  tube.computeVertexNormals();
  return mesh(p,tube,m);
}

// Merge only fixed siblings. Animated children keep independent transforms.
export function bake(parent) {
  const batches=new Map();
  for(const o of parent.children) {
    if(!o.isMesh || o.isSkinnedMesh) continue;
    if(!batches.has(o.material))batches.set(o.material,[]);
    batches.get(o.material).push(o);
  }
  for(const [material,items] of batches) {
    if(items.length<2)continue;
    const parts=items.map(o=>{
      o.updateMatrix();
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
      return g.applyMatrix4(o.matrix);
    });
    const joined=mergeGeometries(parts);
    parts.forEach(g=>g.dispose());
    if(!joined) continue;
    for(const o of items){parent.remove(o);o.geometry.dispose()}
    mesh(parent,joined,material);
  }
}
