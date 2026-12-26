import * as T from 'three';
import { mat, v, bone, mesh, oval, rounded, stroke, cyl, ring, bake } from './sculpt.js';
import { canvasTex, loadOverride } from '../core/textures.js';

function makeFace(head,m) {
  const {skin,hair,coat,nose,teeth}=m;
  const fixed=bone(head);
  oval(fixed,skin,0,.006,0,.251,.254,.226,32);
  oval(fixed,skin,0,-.085,.014,.251,.18,.226,28);
  oval(fixed,hair,0,.06,-.062,.26,.216,.192,22);
  // 卷发（鬓角与后脑，对齐设定图）
  const curls=[[-.245,.13,-.03,.062,.085,.075],[.245,.13,-.03,.062,.085,.075],[-.21,.05,-.13,.075,.075,.07],[.21,.05,-.13,.075,.075,.07],[-.1,.04,-.2,.085,.075,.065],[.1,.04,-.2,.085,.075,.065],[0,.05,-.215,.09,.08,.065]];
  for(const c of curls) oval(fixed,hair,c[0],c[1],c[2],c[3],c[4],c[5],14);
  const eyes=[],brows=[],whiskers=[];
  for(const s of [-1,1]){
    oval(fixed,skin,s*.248,-.018,-.025,.052,.07,.041);
    oval(fixed,nose,s*.264,-.014,.005,.021,.041,.014);
    oval(fixed,skin,s*.152,-.063,.157,.095,.087,.063);
    stroke(fixed,hair,[[s*.164,.205,.065],[s*.238,.113,.051],[s*.26,.075,.018],[s*.29,.09,0]],[.028,.035,.023,.001]);
    const eye=bone(head,s*.089,.027,.205);
    oval(eye,m.white,0,0,0,.062,.057,.039);
    oval(eye,hair,-s*.017,-.006,.032,.025,.029,.014);
    oval(eye,teeth,-s*.023,.004,.045,.007);
    eyes.push(eye);
    const brow=bone(head,s*.092,.091,.222);
    stroke(brow,hair,[[-s*.084,0,0],[-s*.056,0,.015],[s*.026,.007,.003],[s*.084,-.021,-.039]],[.004,.028,.024,.001]);
    brows.push(brow);
    const w=bone(head,0,-.071,.259);
    stroke(w,hair,[[0,.003,0],[s*.051,.01,0],[s*.133,-.022,-.005],[s*.196,-.02,-.024],[s*.221,.028,-.03]],[.024,.042,.034,.02,.0008],26);
    whiskers.push(w);
  }
  oval(fixed,nose,0,-.027,.244,.071,.061,.067,24);
  const mouth=bone(head,0,-.144,.213);
  oval(mouth,m.lip,0,0,0,.093,.058,.026,24);
  oval(mouth,m.tongue,0,-.026,.019,.062,.021,.009);
  oval(mouth,teeth,0,.032,.019,.069,.013,.009);
  const hat=bone(head,0,.246,0);
  cyl(hat,coat,.056,.245,.247,.105);
  ring(hat,coat,.012,.242,.007).rotation.x=Math.PI/2;
  ring(hat,coat,.103,.241,.007).rotation.x=Math.PI/2;
  const pleats=new T.CylinderGeometry(.274,.231,.283,112,6);
  const pos=pleats.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    const a=Math.atan2(z,x),t=pos.getY(i)/.283+.5;
    const amp=1+(.011+.027*t)*Math.cos(16*a);
    pos.setXYZ(i,x*amp,pos.getY(i),z*amp);
  }
  pleats.computeVertexNormals();
  mesh(hat,pleats,coat,0,.244,0);
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5;
    oval(hat,coat,.165*Math.sin(a),.431+.009*Math.cos(a),.165*Math.cos(a),.179,.154,.176,22);
  }
  oval(hat,coat,0,.472,0,.231,.127,.224,22);
  bake(hat);bake(fixed);
  return (time,raise,impact,target)=>{
    const blink=Math.pow(Math.max(0,Math.sin(time*2.55)),125);
    head.rotation.y=target*.43;
    head.rotation.x=.14+.032*raise-.05*impact;
    hat.rotation.z=-.056+.032*Math.sin(time*2)+impact*.105;
    hat.rotation.x=-.028-.068*impact;
    mouth.scale.y=.72+raise*.36+.08*Math.sin(time*3.8);
    for(let i=0;i<2;i++) {
      const s=i*2-1;
      eyes[i].scale.y=1-.93*blink;
      brows[i].rotation.z=s*(.44+.17*raise);
      brows[i].position.y=.093-.011*raise+.007*impact;
      whiskers[i].rotation.z=s*(.034*Math.sin(time*3.8)+impact*.16);
    }
  };
}

function makeBody(group,torso,m) {
  const {skin,coat,apron,gold,hair}=m;
  const suit=bone(torso);
  for(const s of [-1,1]){
    rounded(group,apron,s*.174,-.584,0,.28,.492,.3,.086);
    rounded(group,hair,s*.174,-.827,.035,.29,.146,.39,.07);
  }
  rounded(suit,coat,0,-.073,0,.76,.70,.48,.13);
  oval(suit,coat,0,-.16,0,.404,.35,.281);
  cyl(suit,skin,.186,.168,.161,.15);
  rounded(suit,apron,0,-.179,.248,.55,.377,.079,.039);
  rounded(suit,apron,0,-.357,.09,.875,.112,.439,.052);
  const skirt=cyl(suit,apron,-.57,.412,.44,.466);
  skirt.scale.z=.70;
  skirt.position.z=.031;
  for(const s of [-1,1]){
    stroke(suit,apron,[[s*.227,-.046,.284],[s*.264,.137,.239],[s*.28,.244,.13],[s*.279,.267,-.026],[s*.24,.22,-.19],[-s*.23,-.36,-.234]],[.029,.027,.028,.027,.03,.028]);
    oval(suit,gold,s*.226,-.025,.29,.031,.031,.012);
    oval(suit,hair,s*.126,.062,.244,.02,.02,.012);
    stroke(suit,coat,[[0,.103,.236],[s*.135,.159,.224],[s*.202,.206,.173]],[.022,.034,.012]);
  }
  stroke(suit,m.seam,[[-.242,-.038,.289],[0,-.044,.29],[.242,-.038,.289]],[.002,.002,.002]);
  for(const s of [-1,1])oval(suit,apron,s*.079,-.36,-.255,.125,.055,.056).rotation.z=s*.46;
  // 腰间围裙蝴蝶结（画面左侧）
  const bow=bone(suit,-.4,-.28,.04);
  oval(bow,apron,-.085,0,.03,.105,.06,.045,14).rotation.z=.45;
  oval(bow,apron,.06,.01,.03,.1,.055,.042,14).rotation.z=-.5;
  oval(bow,apron,0,0,.06,.05,.05,.04,12);
  stroke(bow,apron,[[-.02,-.03,.03],[-.06,-.16,.02],[-.1,-.27,.01]],[.03,.04,.028]);
  stroke(bow,apron,[[.02,-.03,.03],[.05,-.17,.02],[.07,-.25,.02]],[.028,.038,.026]);
  bake(bow);
  bake(suit);
}

function makeKnife(hand,m) {
  const knife=bone(hand);
  const handle=cyl(knife,m.wood,0,.0365,.0365,.31);
  for(const y of [-.142,.142])cyl(knife,m.gold,y,.04,.04,.026);
  const blade=new T.Shape();
  blade.moveTo(-.03,-.155);
  blade.lineTo(.18,-.155);
  blade.quadraticCurveTo(.188,-.41,.168,-.636);
  blade.quadraticCurveTo(.06,-.65,-.03,-.641);
  blade.closePath();
  const hole=new T.Path();
  hole.absarc(.003,-.606,.012,0,Math.PI*2,true);
  blade.holes.push(hole);
  const geo=new T.ExtrudeGeometry(blade,{depth:.018,bevelThickness:.003,bevelSize:.003,bevelSegments:2,curveSegments:14});
  const bladeMat=mat(0xadb6c4,.26,.82),edgeMat=mat(0xf2f8ff,.16,.65);
  bladeMat.envMapIntensity=1.1;
  edgeMat.envMapIntensity=1.45;
  mesh(knife,geo,bladeMat,0,0,-.009);
  stroke(knife,edgeMat,[[.180,-.155,0],[.182,-.38,0],[.17,-.635,0]],[.007,.007,.006]);
  return {knife,bladeMat,edgeMat};
}

// Solve the elbow from the shoulder and hand, keeping both bone lengths fixed.
function makeArm(group,s,m) {
  const upper=bone(group), fore=bone(group), hand=bone(group);
  oval(upper,m.coat,0,-.176,0,.137,.275,.143,20);
  cyl(upper,m.coat,-.323,.137,.13,.092);
  for(const y of [-.28,-.35])ring(upper,m.coat,y,.124,.016).rotation.x=Math.PI/2;
  oval(fore,m.skin,0,-.152,0,.096,.236,.096,20);
  oval(hand,m.skin,0,0,0,.09,.092,.077);
  if(s<0) {
    for(let i=0;i<4;i++)oval(hand,m.skin,.028,(i-1.5)*.04,-.043,.068,.027,.045);
    oval(hand,m.skin,-.062,-.033,-.04,.04,.058,.039);
  } else {
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.043;
      oval(hand,m.skin,x*1.36,-.025,.067,.028,.031,.077-.011*Math.abs(i-1.5)).rotation.y=x*4.5;
    }
    oval(hand,m.skin,-.085,-.018,.015,.041,.036,.066).rotation.y=-.7;
  }
  bake(upper);bake(hand);
  const down=v(0,-1,0),axis=v(),pole=v(),end=v(),start=v(),joint=v(),dir=v();
  function reach(torso,x,y,z){
    start.set(s*.383,.143,0).applyMatrix4(torso.matrix);
    end.set(x,y,z);
    axis.subVectors(end,start);
    const dist=T.MathUtils.clamp(axis.length(),.08,.739);
    axis.normalize();
    end.copy(start).addScaledVector(axis,dist);
    const along=(.39**2-.35**2+dist*dist)/(2*dist);
    pole.set(s*.83,-1,.12);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    joint.copy(start).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,.39**2-along**2)));
    upper.position.copy(start);
    upper.quaternion.setFromUnitVectors(down,dir.subVectors(joint,start).normalize());
    fore.position.copy(joint);
    fore.quaternion.setFromUnitVectors(down,dir.subVectors(end,joint).normalize());
    hand.position.copy(end);
  }
  return {hand,reach};
}
const ease=t=>T.MathUtils.smoothstep(t,0,1);
export function createChef() {
  const group=new T.Group(),torso=bone(group,0,.24,0),head=bone(torso,0,.38,.026);
  const coatMap=canvasTex(32,32,ctx=>{ctx.fillStyle='#f5f4ef';ctx.fillRect(0,0,32,32)},{repeat:[2,2]});
  loadOverride('assets/tex_chef_coat.png',coatMap);
  const m={
    hair:mat(0x321c17,.76),skin:mat(0xe4a274),nose:mat(0xd77f61),apron:mat(0x263a50,.84),
    gold:mat(0xca8a45,.34,.65),wood:mat(0x522c1c,.53),coat:mat(0xffffff,.86),
    teeth:mat(0xfff9ea),lip:mat(0x4b1816),tongue:mat(0xde695d),white:mat(0xfff8ed,.27),seam:mat(0x688099)
  };
  m.coat.map=coatMap;
  makeBody(group,torso,m);
  const face=makeFace(head,m);
  const right=makeArm(group,-1,m),left=makeArm(group,1,m);
  const {bladeMat,edgeMat}=makeKnife(right.hand,m);
  let time=0;
  function update(dt,target,attack,worldT) {
    time+=dt;
    const breathe=Math.sin(time*2.9);
    let raise=0,impact=0,aim=0,sweep=0,heavy=0,glow=0;
    if(attack){
      const {move,zones,t0}=attack,t=worldT-t0;
      heavy=Number(move.id==='heavy');
      sweep=Number(move.id==='sweep');
      const first=zones[0],last=zones[zones.length-1];
      const second=move.id==='double' && t>first.tEnd;
      const z=second?last:first;
      const lead=second?.09:(heavy?.21:.145);
      const begin=second?first.tEnd:0;
      const p=ease((t-begin)/Math.max(.05,z.tStart-lead-begin));
      const descend=ease((t-z.tStart+lead)/lead);
      const recover=ease((t-z.tEnd)/(second||zones.length===1||sweep?move.recover:.09));
      raise=p*(1-recover);
      impact=descend*(1-recover);
      if(second){
        impact+=1-p;
        raise=1-recover;
      }
      aim=second?T.MathUtils.lerp(first.x,last.x,p):first.x;
      if(sweep)aim=T.MathUtils.lerp(-.38,.38,ease((t-z.tStart)/move.active));
      glow=raise*.19+impact*.45;
      edgeMat.emissive.setHex(heavy?0xff6333:0x85daff);
      bladeMat.emissive.copy(edgeMat.emissive);
    }
    const wind=raise*(1-impact);
    torso.position.set((.21+aim*.51)*impact,.24+.006*breathe-.032*impact,.30*impact-.035*wind);
    torso.rotation.set(.035-.085*wind+.28*impact, -.10+.16*wind+(.30+aim*.42)*impact, .045*wind-.075*impact);
    torso.updateMatrix();
    face(time,raise,impact,target);
    left.reach(torso,.50-.19*wind+.08*impact,.18+.048*breathe+.22*wind,.55+.05*Math.sin(2*time)+.22*impact);
    left.hand.rotation.set(.42-.33*wind,-.3,-.22);
    right.reach(torso,
      T.MathUtils.lerp(-.586+wind*(.084-.22*sweep),aim*.73-.105,impact),
      T.MathUtils.lerp(.83+breathe*.018+(.135+.074*heavy-.26*sweep)*wind,.267+.06*sweep,impact),
      T.MathUtils.lerp(.37-.133*wind,1.19,impact));
    // Vertical wide face while posing, then turn the edge down into the board.
    right.hand.rotation.set(
      -2.94-.16*wind+impact*1.73,
      -.22+.11*wind+impact*(.42+aim*.45),
      -.36+.09*Math.sin(time*1.7)+wind*(.07+.8*sweep)+impact*(.41-1.55*sweep),'YXZ');
    edgeMat.emissiveIntensity=glow*2.4;
    bladeMat.emissiveIntensity=glow*.32;
  }
  update(0,0,null,0);
  return {group,update};
}
