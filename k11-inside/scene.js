// Modelo 3D: circuito de refrigeración, jeringa K11 2en1 y corte de la microfuga.
import * as T from 'three';
import {pov} from './pov.js';
const V=(x,y,z)=>new T.Vector3(x,y,z), cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,t)=>a+(b-a)*t, sm=t=>{t=cl(t);return t*t*(3-2*t)};
const GREEN=0x4cf08a;

export function create(canvas,plates){
  const R=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  const S=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.5,120);
  /* estudio: cajas de luz que se reflejan en el cobre y el bronce */
  {const e=new T.Scene();e.background=new T.Color(0x8b9296);const b=(x,y,z,w,h,d,i)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(i,i,i)}));m.position.set(x,y,z);e.add(m)};
   b(0,9,0,12,.2,8,5);b(-9,3,3,.2,8,7,3.2);b(9,2,2,.2,7,3,2.2);b(0,2,10,9,2.2,.2,1.6);b(0,-6,0,30,.2,30,.55);b(4,3,-10,3,7,.2,.1);b(-5,1,9,2,6,.2,.08);
   const p=new T.PMREMGenerator(R);S.environment=p.fromScene(e,.03).texture;p.dispose()}
  const key=new T.DirectionalLight(0xffffff,2.1);key.position.set(-5,11,8);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=5;key.shadow.bias=-.0004;key.shadow.normalBias=.03;
  Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:32});S.add(key,key.target);
  const uvL=new T.SpotLight(0x5a2cff,0,14,.42,.7,1.2);uvL.position.set(2.2,3.9,3.6);S.add(uvL,uvL.target);
  const uvA=new T.HemisphereLight(0x3a22c8,0x0a0630,0);S.add(uvA);

  /* cada pieza tiene su material; "dim" la funde con el fondo cuando se señala otra */
  const paper={value:new T.Color(0xe9e2d6)},parts={},mats=[];
  const mat=(part,o,C=T.MeshStandardMaterial)=>{const m=new C(Object.assign({metalness:0,roughness:.5},o)),d={value:0};m.userData={part,dim:d,op:o.opacity??1};
    m.onBeforeCompile=s=>{s.uniforms.uDim=d;s.uniforms.uPaper=paper;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uDim;uniform vec3 uPaper;').replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uPaper,uDim);')};mats.push(m);return m};
  const copper=p=>mat(p,{color:0xd07a4a,metalness:1,roughness:.24}),brass=p=>mat(p,{color:0xd9b05a,metalness:1,roughness:.26}),alu=p=>mat(p,{color:0xc9d0d4,metalness:.9,roughness:.36}),steel=p=>mat(p,{color:0xb9c0c5,metalness:1,roughness:.3}),black=p=>mat(p,{color:0x15181b,metalness:.25,roughness:.34}),paint=(p,c,r=.42)=>mat(p,{color:c,roughness:r,metalness:.05});
  const mesh=(g,m,p,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p&&p.add(o);return o};
  const cyl=(r,h,m,p,x,y,z,ax='y',r2=r,n=40)=>{const o=mesh(new T.CylinderGeometry(r2,r,h,n),m,p,x,y,z);if(ax==='x')o.rotation.z=-Math.PI/2;if(ax==='z')o.rotation.x=Math.PI/2;return o};
  const lathe=(pts,m,p,x,y,z,n=56)=>mesh(new T.LatheGeometry(pts.map(a=>new T.Vector2(a[0],a[1])),n),m,p,x,y,z);
  const rbox=(w,h,d,r)=>{const s=new T.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,Math.PI*1.5);s.absarc(a,-b,r,Math.PI*1.5,Math.PI*2);const g=new T.ExtrudeGeometry(s,{depth:d-.06,bevelSize:.03,bevelThickness:.03,bevelSegments:3,curveSegments:10});g.translate(0,0,-d/2+.03);return g};
  /* caño con codos redondeados */
  const route=(pts,r=.28)=>{const c=new T.CurvePath();let a=pts[0];for(let i=1;i<pts.length;i++){const p=pts[i];if(i===pts.length-1){c.add(new T.LineCurve3(a,p));break}const u=p.clone().sub(pts[i-1]).normalize(),v=pts[i+1].clone().sub(p).normalize(),s=p.clone().addScaledVector(u,-r),e=p.clone().addScaledVector(v,r);c.add(new T.LineCurve3(a,s));c.add(new T.QuadraticBezierCurve3(s,p.clone(),e));a=e}return c};
  const pipe=(c,r,m,p)=>{for(const k of c.curves){const g=new T.TubeGeometry(k,k.isLineCurve3?1:14,r,20);mesh(g,m,p)}};

  const sys=new T.Group(),kit=new T.Group(),mic=new T.Group();S.add(sys,kit,mic);
  const part=(k,off,parent=sys)=>{const g=new T.Group();g.userData.off=V(...off);parent.add(g);parts[k]=g;return g};

  /* ---------- base ---------- */
  const Z=-1.2,base=part('base',[0,-1.5,0]);
  mesh(rbox(10.4,6,.26,.35),paint('base',0xf3f5f5,.6),base,0,-.13,0).rotation.x=-Math.PI/2;
  {const m=paint('base',0x2a3137,.6);for(const x of[-4.6,4.6])for(const z of[-2.4,2.4])cyl(.24,.2,m,base,x,-.35,z)}
  const catcher=new T.Mesh(new T.PlaneGeometry(40,40),new T.ShadowMaterial({opacity:.16}));catcher.rotation.x=-Math.PI/2;catcher.position.y=-.46;catcher.receiveShadow=true;sys.add(catcher);

  /* ---------- serpentinas ---------- */
  const N=8,DY=.27,fans=[];
  function coil(k,g,cx,y0,w,side){const al=alu(k),cu=copper(k),top=y0+(N-1)*DY,xs=cx-w/2,xe=cx+w/2,n=Math.round(w/.062),h=(N-1)*DY+.36,cy=(y0+top)/2;
    const f=new T.InstancedMesh(new T.BoxGeometry(.014,h,.66),al,n),q=new T.Matrix4();for(let i=0;i<n;i++)f.setMatrixAt(i,q.makeTranslation(xs+.05+i*(w-.1)/(n-1),cy,Z));f.castShadow=f.receiveShadow=true;g.add(f);
    const st=steel(k);for(const x of[xs,xe])mesh(new T.BoxGeometry(.05,h+.16,.8),st,g,x,cy,Z);for(const y of[cy-h/2-.05,cy+h/2+.05])mesh(new T.BoxGeometry(w+.05,.06,.8),st,g,cx,y,Z);
    const ys=i=>top-i*DY,c=new T.CurvePath(),A=side>0?xe:xs,B=side>0?xs:xe,o=.1;
    for(let i=0;i<N;i++){const a=i%2?B:A,b=i%2?A:B,da=Math.sign(a-cx)*o,db=Math.sign(b-cx)*o;c.add(new T.LineCurve3(V(a+da,ys(i),Z),V(b+db,ys(i),Z)));cyl(.075,.34,cu,g,a,ys(i),Z,'x');cyl(.075,.34,cu,g,b,ys(i),Z,'x');
      if(i<N-1){const s=Math.sign(b-cx),x=b+db,ref=DY*.66;const u=new T.CubicBezierCurve3(V(x,ys(i),Z),V(x+s*ref,ys(i),Z),V(x+s*ref,ys(i+1),Z),V(x,ys(i+1),Z));c.add(u);mesh(new T.TubeGeometry(u,18,.075,16),cu,g)}}
    return{c,ys,A}}
  function fan(k,g,x,y,r){const m=black(k),z=Z+.62,gr=new T.Group();gr.position.set(x,y,z);g.add(gr);
    mesh(new T.TorusGeometry(r,.07,14,64),m,gr);for(const q of[.35,.6,.82])mesh(new T.TorusGeometry(r*q,.014,6,56),m,gr,0,0,.1);for(let i=0;i<8;i++){const b=mesh(new T.BoxGeometry(r*2,.022,.022),m,gr,0,0,.1);b.rotation.z=i*Math.PI/8;if(i>3)b.visible=false}
    const sh=new T.Shape();sh.absarc(0,0,r*1.02,0,Math.PI*2);
    const ro=new T.Group();gr.add(ro);const bm=paint(k,0x39434a,.4);for(let i=0;i<5;i++){const s=new T.Shape();s.moveTo(.1,-.07);s.quadraticCurveTo(r*.5,-r*.32,r*.88,-r*.18);s.quadraticCurveTo(r*.97,r*.12,r*.8,r*.3);s.quadraticCurveTo(r*.45,r*.14,.1,.08);const b=mesh(new T.ExtrudeGeometry(s,{depth:.02,bevelEnabled:false}),bm,ro);b.rotation.set(0,0,i*Math.PI*.4);b.rotateX(.42)}
    cyl(.17,.2,m,ro,0,0,.02,'z');fans.push(ro)}
  /* evaporador (izquierda) y condensador (derecha) */
  const ev=part('evap',[-1,.6,-.7]);const E=coil('evap',ev,-2.95,1.75,3.3,1);fan('evap',ev,-2.95,2.7,.92);
  {const m=steel('evap');for(const x of[-4.45,-1.45])mesh(new T.BoxGeometry(.12,1.42,.5),m,ev,x,.72,Z);mesh(new T.BoxGeometry(3.4,.1,1.1),paint('evap',0xe2e8ea),ev,-2.95,1.42,Z)}
  const co=part('cond',[.9,.7,-1.5]);const C=coil('cond',co,3,.5,3.3,-1);fan('cond',co,3,1.45,.92);
  {const m=steel('cond');for(const x of[1.5,4.5])mesh(new T.BoxGeometry(.12,.3,.7),m,co,x,.15,Z)}
  const evIn=V(E.A+.1,E.ys(0),Z),evOut=V(E.A+.1,E.ys(N-1),Z),coIn=V(C.A-.1,C.ys(0),Z),coOut=V(C.A-.1,C.ys(N-1),Z);

  /* ---------- compresor ---------- */
  const cp=part('comp',[1.1,-.2,1.7]),cx=2.9,cz=1.35;
  const shell=mat('comp',{color:0x15181b,metalness:.3,roughness:.3,transparent:true,opacity:1});
  lathe([[0,.2],[.75,.22],[.98,.36],[1.05,.6],[1.05,.98],[1.1,1],[1.1,1.09],[1.05,1.11],[1.03,1.5],[.92,1.86],[.66,2.06],[.3,2.13],[0,2.14]],shell,cp,cx,0,cz,72);
  {const m=steel('comp'),k=black('comp');for(const a of[.7,2.44,3.84,5.58]){const x=cx+Math.cos(a)*1.02,z=cz+Math.sin(a)*1.02;mesh(new T.BoxGeometry(.42,.06,.42),m,cp,x,.2,z);cyl(.13,.2,k,cp,x,.09,z)}
   mesh(rbox(.62,.7,.26,.08),k,cp,cx+.55,1.35,cz+.93).rotation.y=.5}
  const inner=new T.Group();inner.position.set(cx,0,cz);cp.add(inner);inner.visible=false;
  cyl(.8,.6,steel('comp'),inner,0,1.05,0);cyl(.62,.86,copper('comp'),inner,0,1.05,0);cyl(.1,1.5,steel('comp'),inner,0,1.05,0);mesh(rbox(1.1,.34,.8,.08),paint('comp',0x59636a),inner,.05,1.62,0);cyl(.24,.5,steel('comp'),inner,.42,1.62,0,'x');
  const oilM=mat('oil',{color:0xc9e63c,roughness:.12,transparent:true,opacity:.82,emissive:0x6f8f10,emissiveIntensity:.35});parts.oil=inner;
  lathe([[0,.24],[.74,.26],[.95,.38],[1.01,.6],[1.01,.68],[0,.68]],oilM,inner,0,0,0,64);

  /* ---------- caños ---------- */
  const cu={dis:copper('dis'),liq:copper('liq'),suc:copper('suc')};for(const k in cu){cu[k].transparent=true}
  const dis=part('dis',[.5,1.7,.2]),liq=part('liq',[0,.1,0]),suc=part('suc',[-.6,-.5,2.3]);
  const LX=.15,SX=-.75,VX=.55,SY=1.0;
  const rD=route([V(cx-.55,1.95,cz),V(cx-.55,3.05,cz),V(.95,3.05,cz),V(.95,3.05,Z),V(.95,C.ys(0),Z),coIn],.26);pipe(rD,.085,cu.dis,dis);
  const rL=route([coOut,V(LX,C.ys(N-1),Z),V(LX,1.05,Z)]);pipe(rL,.07,cu.liq,liq);
  const s1=route([V(LX,1.05,Z),V(LX,2.02,Z)]),s2=route([V(LX,2.02,Z),V(LX,2.24,Z)]),s3=route([V(LX,2.24,Z),V(LX,2.62,Z)]),s4=route([V(LX,2.62,Z),V(LX,2.86,Z)]),s5=route([V(LX,2.86,Z),V(LX,E.ys(0),Z)],.1),s6=route([V(LX,E.ys(0),Z),evIn]);
  pipe(s2,.07,cu.liq,liq);pipe(s4,.07,cu.liq,liq);pipe(route([V(LX,2.62,Z),V(LX,E.ys(0)-.3,Z)]),.07,cu.liq,liq);pipe(route([V(LX-.3,E.ys(0),Z),evIn]),.07,cu.liq,liq);
  const rS=route([evOut,V(SX,evOut.y,Z),V(SX,evOut.y,cz),V(SX,SY,cz),V(cx-1,SY,cz)],.3);pipe(rS,.11,cu.suc,suc);
  /* filtro, visor, válvula de expansión */
  const dr=part('drier',[.5,-.5,2.5]);lathe([[.09,0],[.13,.02],[.14,.1],[.31,.2],[.33,.26],[.33,.72],[.31,.78],[.14,.88],[.13,.96],[.09,.98]],paint('drier',0x2f8f4e,.3),dr,LX,1.04,Z);cyl(.336,.2,paint('drier',0xf4f6f6,.5),dr,LX,1.55,Z);
  const vi=part('sight',[.6,-.05,2.6]);cyl(.2,.36,brass('sight'),vi,LX,2.43,Z,'y',.2,6);cyl(.19,.3,brass('sight'),vi,LX,2.43,Z+.14,'z');cyl(.14,.04,mat('sight',{color:0x1c7f5a,roughness:.05,metalness:.1}),vi,LX,2.43,Z+.3,'z');
  const tx=part('txv',[.5,.8,1.7]);{const b=brass('txv'),s=steel('txv'),y=E.ys(0);cyl(.17,.5,b,tx,LX,y-.12,Z,'y',.17,6);cyl(.12,.4,b,tx,LX-.22,y,Z,'x',.12,6);cyl(.17,.18,b,tx,LX-.4,y,Z,'x',.17,6);lathe([[.12,0],[.3,.05],[.42,.12],[.42,.17],[.28,.27],[0,.31]],s,tx,LX,y+.16,Z);
    const bulb=route([V(LX,y+.46,Z),V(LX,y+.72,Z),V(LX-.55,y+.72,Z+.1),V(SX+.13,y+.4,Z+.6),V(SX+.13,evOut.y+.13,Z+.8)],.16);pipe(bulb,.022,copper('txv'),tx);cyl(.075,.5,copper('txv'),tx,SX+.03,evOut.y+.17,Z+1.02,'z')}
  /* válvula de servicio de baja */
  const sv=part('valve',[.3,.9,2.9]);{const b=brass('valve');cyl(.15,.4,b,sv,VX,SY,cz,'x',.15,6);cyl(.1,.36,b,sv,VX,SY+.26,cz);cyl(.13,.1,b,sv,VX,SY+.3,cz,'y',.13,6);for(let i=0;i<5;i++)mesh(new T.TorusGeometry(.1,.012,6,28),b,sv,VX,SY+.37+i*.026,cz).rotation.x=Math.PI/2}

  /* ---------- jeringa y conector ---------- */
  const label=(()=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.translate(0,512);g.rotate(-Math.PI/2);g.font='700 150px "Barlow Semi Condensed",Arial,sans-serif';g.textBaseline='middle';
    g.fillStyle='#0b4f9e';g.fillText('TAPA FUGAS',18,430,290);g.fillStyle='#2f9fe0';g.fillText('K11',322,430,92);g.fillStyle='#35b31a';g.fillText('2en1',426,430,82);
    g.strokeStyle='#4b565e';g.lineWidth=5;g.fillStyle='#4b565e';g.font='600 30px Arial';for(let i=0;i<=10;i++){const x=30+i*45;g.beginPath();g.moveTo(x,585);g.lineTo(x,i%5?620:648);g.stroke();if(i%5===0)g.fillText(String(10-i),x-(i?8:0),678)}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();
  /* eje y; la punta de la rosca está en y=0 */
  const L0=1.62;
  function syringe(par){const g=new T.Group();par.add(g);const pl=mat('jer',{color:0xf4f8fa,roughness:.18,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide}),wh=mat('jer',{color:0xf2f5f6,roughness:.35});
    const liqM=mat('jer',{color:0xc8f03a,roughness:.15,emissive:0x7fae10,emissiveIntensity:.3});
    const fl=cyl(.196,1,liqM,g,0,0,0);
    lathe([[.05,0],[.06,.0],[.06,.24],[.21,.3],[.225,.34],[.225,L0+.3],[.23,L0+.32]],pl,g,0,0,0).renderOrder=3;
    lathe([[.13,.03],[.14,.03],[.14,.24],[.1,.26]],wh,g,0,0,0);
    const lb=new T.Mesh(new T.CylinderGeometry(.228,.228,L0-.16,48,1,true),mat('jer',{map:label,transparent:true,roughness:.4,depthWrite:false}));lb.position.y=.34+(L0-.1)/2;lb.rotation.y=-2.95;lb.renderOrder=5;g.add(lb);
    {const s=new T.Shape();s.absellipse(0,0,.5,.27,0,Math.PI*2);const h=new T.Path();h.absarc(0,0,.17,0,Math.PI*2,true);s.holes.push(h);const m=mesh(new T.ExtrudeGeometry(s,{depth:.05,bevelSize:.015,bevelThickness:.015,bevelSegments:2,curveSegments:28}),wh,g,0,L0+.3,0);m.rotation.x=-Math.PI/2}
    const pg=new T.Group();g.add(pg);const rb=mat('jer',{color:0x22282c,roughness:.6});cyl(.2,.17,rb,pg,0,.085,0);mesh(new T.BoxGeometry(.28,1.72,.045),wh,pg,0,1.02,0);mesh(new T.BoxGeometry(.045,1.72,.28),wh,pg,0,1.02,0);cyl(.3,.06,wh,pg,0,1.9,0);
    g.set=q=>{const h=Math.max(.001,(1-q)*(L0-.12));fl.scale.y=h;fl.position.y=.33+h/2;fl.visible=q<.995;pg.position.y=.33+h};g.set(0);return g}
  /* conector CO K11: cuerpo de bronce cortado para ver la válvula antirretorno */
  function conn(par,cut){const g=new T.Group();par.add(g);const b=brass('conn');b.side=T.DoubleSide;
    const o=[[.13,0],[.2,0],[.2,.06],[.2,.34],[.17,.38],[.12,.4],[.12,.62],[.15,.64],[.15,.7],[.1,.72],[.1,.88]],i=[[.04,.88],[.04,.72],[.085,.66],[.085,.42],[.045,.38],[.045,.3],[.13,.3],[.13,0]],pr=[...o,...i];
    const a0=0,ph=cut?Math.PI*1.5:Math.PI*2;mesh(new T.LatheGeometry(pr.map(p=>new T.Vector2(...p)),64,a0,ph),b,g);
    if(cut){const s=new T.Shape(pr.map(p=>new T.Vector2(...p)));const f=mat('conn',{color:0xe9cf8c,metalness:.7,roughness:.5,side:T.DoubleSide});for(const a of[a0,a0+ph]){const m=mesh(new T.ShapeGeometry(s),f,g);m.rotation.y=a-Math.PI/2}}
    const kn=new T.InstancedMesh(new T.BoxGeometry(.018,.24,.018),brass('conn'),48),q=new T.Object3D();for(let k=0;k<48;k++){const a=k/48*Math.PI*2;const hid=cut&&a>Math.PI*1.5;q.position.set(Math.sin(a)*.2,.2,Math.cos(a)*.2);q.rotation.y=a+.78;q.scale.setScalar(hid?.001:1);q.updateMatrix();kn.setMatrixAt(k,q.matrix)}kn.castShadow=true;g.add(kn);
    const ball=mesh(new T.SphereGeometry(.058,28,20),steel('conn'),g,0,.625,0);const sp=new T.Group();g.add(sp);{const pts=[];for(let k=0;k<=90;k++){const a=k/90*Math.PI*10;pts.push(V(Math.cos(a)*.052,k/90*.15,Math.sin(a)*.052))}mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),160,.0085,8),steel('conn'),sp,0,.42,0)}
    g.ball=ball;g.sp=sp;return g}
  const jS=syringe(sys),cS=conn(sys,false),jK=syringe(kit),cK=conn(kit,true);cS.rotation.y=.4;
  parts.jer=jK;parts.conn=cK;cK.rotation.y=.72;
  kit.position.set(0,0,0);
  const kitSh=new T.Mesh(new T.PlaneGeometry(14,14),new T.ShadowMaterial({opacity:.13}));kitSh.position.z=-1.1;kitSh.receiveShadow=true;kit.add(kitSh);

  /* ---------- linterna UV, puntos que brillan ---------- */
  const lamp=new T.Group();sys.add(lamp);{const k=black('lamp'),s=steel('lamp');cyl(.17,1.3,k,lamp,0,0,.95,'z');lathe([[.17,0],[.26,.18],[.28,.42],[.24,.42],[.22,.22]],k,lamp,0,0,.42).rotation.x=-Math.PI/2;cyl(.23,.02,mat('lamp',{color:0x9b7bff,emissive:0x7a4bff,emissiveIntensity:3}),lamp,0,0,.04,'z');cyl(.175,.08,s,lamp,0,0,1.2,'z')}
  const lkA=V(E.A+.26,E.ys(3)-.02,Z+.05),lkB=V(LX-.5,E.ys(0)-.02,Z);
  uvL.position.set(1.7,3.3,2.3);uvL.target.position.set(E.A+.35,2.95,Z);lamp.position.copy(uvL.position);lamp.lookAt(uvL.target.position.clone().multiplyScalar(-1).add(uvL.position.clone().multiplyScalar(2)));
  const gt=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(90,255,160,.75)');r.addColorStop(.22,'rgba(30,220,110,.32)');r.addColorStop(1,'rgba(20,200,110,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
  const glow=(p,k,drip)=>{const g=new T.Group();g.position.copy(p);sys.add(g);const m=new T.MeshBasicMaterial({color:0x35ff86,transparent:true,toneMapped:false});for(const a of drip){const b=new T.Mesh(new T.SphereGeometry(a[3],18,12),m);b.position.set(a[0],a[1],a[2]);b.scale.set(1,a[4]||1,1);g.add(b)}
    const s=new T.Sprite(new T.SpriteMaterial({map:gt,blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));s.scale.setScalar(k);g.add(s);return{g,m,s,k}};
  const gA=glow(lkA,.8,[[-.02,.02,.05,.055],[.02,-.05,.06,.04,1.6],[.01,-.17,.05,.026,2.6],[-.06,-.02,.06,.035]]),gB=glow(lkB,1.15,[[.02,-.1,.14,.07],[-.05,-.16,.12,.055,1.5],[.03,-.32,.09,.04,3],[.09,-.04,.15,.05],[-.02,-.55,.07,.03,2.4]]);

  /* ---------- recorrido del fluido ---------- */
  const loop=[],MK={};let total=0;const add=(c,z,k)=>{if(k)MK[k]=total;for(const k of c.curves){const l=k.getLength();loop.push({k,z,a:total,l});total+=l}};
  const upS=[V(cx-1,SY,cz),V(cx-.55,1.4,cz),V(cx-.55,1.95,cz)];
  add(rD,'hot','dis');add(C.c,'hot','cond');add(rL,'liq','liq');[s1,s2,s3,s4,s5].forEach(s=>add(s,'liq'));MK.txv=total;add(s6,'cold');add(E.c,'cold','evap');add(rS,'cold','suc');add(route(upS,.2),'cold','comp');
  const inj0=(()=>{let b=0,d=9;for(const s of loop)for(let i=0;i<=30;i++){const p=s.k.getPointAt(i/30),q=p.distanceTo(V(VX,SY,cz));if(q<d){d=q;b=s.a+s.l*i/30}}return b})();
  const pt=(d,out)=>{d=((d%total)+total)%total;let s=loop[0];for(const q of loop)if(d>=q.a)s=q;s.k.getPointAt(cl((d-s.a)/s.l),out);return s.z};
  const NP=330,NG=110,pm=new T.MeshBasicMaterial({vertexColors:false}),P=new T.InstancedMesh(new T.SphereGeometry(.046,10,8),pm,NP),gm=new T.MeshBasicMaterial({color:0x39d11f}),G=new T.InstancedMesh(new T.SphereGeometry(.075,12,10),gm,NG);
  P.frustumCulled=G.frustumCulled=false;P.renderOrder=G.renderOrder=1;sys.add(P,G);const COL={hot:new T.Color(0xe0482e),liq:new T.Color(0xf0a020),cold:new T.Color(0x1f86e0)},rnd=Array.from({length:NP},(_,i)=>[Math.sin(i*12.9)*.5+.5,Math.sin(i*78.2)*.03,Math.cos(i*37.7)*.03]);
  for(let i=0;i<NP;i++)P.setColorAt(i,COL.hot);
  const qo=new T.Object3D(),tv=V(0,0,0);
  function flow(t,show,spread){P.visible=G.visible=show;if(!show)return;for(let i=0;i<NP;i++){const z=pt((i+rnd[i][0]*.8)/NP*total+t,tv);qo.position.set(tv.x,tv.y+rnd[i][1],tv.z+rnd[i][2]);qo.updateMatrix();P.setMatrixAt(i,qo.matrix);P.setColorAt(i,COL[z])}
    for(let i=0;i<NG;i++){pt(inj0+spread*(i/NG)*total+M.gt,tv);qo.position.copy(tv);qo.updateMatrix();G.setMatrixAt(i,qo.matrix)}
    P.instanceMatrix.needsUpdate=G.instanceMatrix.needsUpdate=true;P.instanceColor.needsUpdate=true}

  /* ---------- corte de la pared del caño ---------- */
  const W=5.2,TH=1.5,D=2.6,cw=copper('wall');cw.roughness=.34;const face=mat('wall',{color:0xe0996c,metalness:.55,roughness:.55});
  const gl=[[-.34,0],[-.2,.3],[-.3,.62],[-.1,.95],[-.16,1.25],[-.05,TH]],gr=[[.36,0],[.16,.34],[.2,.66],[.26,.98],[.08,1.22],[.14,TH]];
  const ex=(pts,m,x=0,y=0,d=D)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));return mesh(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),m,mic,x,y,-d)};
  ex([[-W,0],...gl,[-W,TH]],[face,cw]);ex([...gr,[W,TH],[W,0]].reverse(),[face,cw]);ex([[-W,-3.4],[W,-3.4],[W,-2.6],[-W,-2.6]],[face,cw]);
  mesh(new T.BoxGeometry(W*2,2.6,.1),paint('in',0xd9e8f2,.7),mic,0,-1.3,-D-.05);
  ex([[-W,-.1],[-.34,-.1],[-.34,0],[-W,0]],mat('oil2',{color:0xd6e860,roughness:.1,transparent:true,opacity:.75}),0,0,D-.02);ex([[.36,-.1],[W,-.1],[W,0],[.36,0]],mat('oil2',{color:0xd6e860,roughness:.1,transparent:true,opacity:.75}),0,0,D-.02);
  const plugM=mat('plug',{color:0x58d820,roughness:.22,emissive:0x2c7a08,emissiveIntensity:.35});let plug=null,plq=-1;
  function seal(q){if(Math.abs(q-plq)<.004)return;plq=q;if(plug){plug.geometry.dispose();mic.remove(plug);plug=null}if(q<.02)return;const at=(a,y)=>{for(let i=1;i<a.length;i++)if(y<=a[i][1]){const f=(y-a[i-1][1])/(a[i][1]-a[i-1][1]);return mix(a[i-1][0],a[i][0],f)}return a[a.length-1][0]};
    const top=TH*mix(.25,.9,q),n=14,g=[];const mk=(s)=>{const e=[],f=[];for(let i=0;i<=n;i++){const y=-.05+(top+.05)*i/n,l=at(gl,Math.max(0,y)),r=at(gr,Math.max(0,y)),h=(r-l)/2,k=cl(q*1.18*(1+.12*Math.sin(i*2.1)));if(s<0){e.push([l-.01,y]);f.push([l+h*k+.004,y])}else{e.push([r+.01,y]);f.push([r-h*k-.004,y])}}return new T.Shape([...e,...f.reverse()].map(p=>new T.Vector2(...p)))};
    plug=mesh(new T.ExtrudeGeometry([mk(-1),mk(1)],{depth:D-.03,bevelEnabled:false}),plugM,mic,0,0,-D+.025)}
  const NM=150,MP=new T.InstancedMesh(new T.SphereGeometry(.055,12,10),mat('gas',{color:0x2f8fe0,roughness:.3}),NM),MG=new T.InstancedMesh(new T.SphereGeometry(.085,14,12),mat('plug',{color:0x58d820,roughness:.25,emissive:0x2c7a08,emissiveIntensity:.4}),46);MP.frustumCulled=MG.frustumCulled=false;mic.add(MP,MG);
  const h1=i=>{const s=Math.sin(i*127.1)*43758.5453;return s-Math.floor(s)};
  function micro(t,q){seal(q);const put=(m,i,x,y,z,s=1)=>{qo.position.set(x,y,z);qo.scale.setScalar(s);qo.updateMatrix();m.setMatrixAt(i,qo.matrix)};
    for(let i=0;i<NM;i++){const a=h1(i),b=h1(i+500),c=h1(i+900);if(i<38){const f=(t*(.35+.2*a)+b)%1,open=a>q*1.05;const y=-1.1+f*4.4,x=y<0?mix((b-.5)*2.6,.02,sm((y+1.1)/1.1)):y<TH?.02+(c-.5)*.1:.04+(b-.5)*(y-TH)*1.1;put(MP,i,x,y,-.35-c*1.2,open?(y>TH?1-sm((y-TH-.7)/1.1):.85):.001)}else put(MP,i,((a*W*2+t*1.5)%(W*2))-W,-.35-b*2.1,-.2-c*2.1)}
    for(let i=0;i<46;i++){const a=h1(i+40),b=h1(i+70),c=h1(i+99);if(i<20){const f=(t*.28+a)%1;put(MG,i,mix(-3.2+b,(c-.5)*.3,sm(f)),mix(-.32-.8*c,.12,sm(f)),-.12-b*1.3,(1-sm((f-.86)/.14))*(1-q*.75))}else put(MG,i,((a*W*2+t*1.3)%(W*2))-W,-.18-b*.5,-.15-c*1.9)}
    qo.scale.setScalar(1);MP.instanceMatrix.needsUpdate=MG.instanceMatrix.needsUpdate=true}

  /* ---------- viaje por dentro ---------- */
  const PV=pov(mat);S.add(PV.g);const MD=(()=>{const dl=(()=>{let b=0,m=9;for(let i=0;i<=400;i++){const d=MK.evap+(MK.suc-MK.evap)*i/400;pt(d,tv);const q=tv.distanceTo(lkA);if(q<m){m=q;b=d}}return b})(),u=PV.U,k=[[0,inj0],[u.comp,MK.comp+.3],[u.dis,total],[u.cond,total+MK.cond],[u.liq,total+MK.liq],[u.drier,total+MK.liq+rL.getLength()+.5],[u.sight,total+MK.txv-1.4],[u.txv,total+MK.txv],[u.evap,total+MK.evap],[u.leak,total+dl],[u.suc,total+MK.suc],[1,total+inj0]];return x=>{let i=0;while(i<k.length-2&&x>k[i+1][0])i++;return mix(k[i][1],k[i+1][1],cl((x-k[i][0])/(k[i+1][0]-k[i][0])))}})();
  const dot=new T.Mesh(new T.SphereGeometry(.34,24,16),new T.MeshBasicMaterial({color:0x39d11f,depthTest:false,transparent:true,toneMapped:false}));dot.renderOrder=20;const dotR=new T.Mesh(new T.SphereGeometry(.5,24,16),new T.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true,toneMapped:false}));dotR.renderOrder=19;sys.add(dot,dotR);dot.visible=dotR.visible=false;
  for(const G of[sys,kit,mic])G.traverse(o=>{if(o.material)o.material.fog=false});S.fog=PV.fog;let mapN=0;
  function map2(cv2){const g=cv2.getContext('2d'),w=cv2.width,h=cv2.height,pr=R.getPixelRatio(),q=Math.min(1,canvas.width/w,canvas.height/h);pt(MD(M.ride),dot.position);dotR.position.copy(dot.position);
    sys.visible=dot.visible=dotR.visible=true;PV.g.visible=false;const c=mc;c.aspect=w/h;c.updateProjectionMatrix();R.setViewport(0,0,w*q/pr,h*q/pr);R.render(S,c);g.clearRect(0,0,w,h);g.drawImage(canvas,0,canvas.height-h*q,w*q,h*q,0,0,w,h);R.setViewport(0,0,W0,H0);sys.visible=dot.visible=dotR.visible=false;PV.g.visible=true}
  const mc=new T.PerspectiveCamera(17.4,1,1,80);mc.position.set(-7.6,9.4,16.8);mc.lookAt(.05,1.75,0);

  /* ---------- cámaras: blanco, giro, altura, ancho visible ---------- */
  const y0=E.ys(3);
  const VW={sistema:['sys',.1,1.35,0,-.42,.42,10.9],despiece:['sys',.3,1.0,.6,-.5,.44,14.4],jeringa:['kit',0,2.15,0,.0,.06,5.0],conector:['kit',0,.42,0,.0,.16,1.75],conexion:['sys',VX+.1,2.95,cz,-.4,.18,6.6],inyeccion:['sys',VX+.1,2.45,cz,-.32,.15,5.2],recorrido:['sys',.05,1.75,0,-.3,.32,10],viaje:['pov',0,0,0,0,0,1],aceite:['sys',cx-.1,1.15,cz,-.45,.2,3.9],expansion:['sys',LX-.35,2.65,Z,.42,.14,3.5],microfuga:['mic',0,-.75,-.8,-.3,.16,8.2],uv:['sys',-.75,2.75,Z+.2,.5,.12,4.2],verificar:['sys',-.7,2.8,Z+.2,.42,.1,2.7],cierre:['sys',.1,1.35,0,.38,.36,11.6]};
  const vw=plates.map(p=>VW[p]),sets={sys,kit,mic,pov:PV.g};
  const M={sp:0,ex:0,inj:0,seal:.0,uv:1,clean:0,ride:0,go:true,t:0,gt:0,spread:0,rate:1,run:true},st={yaw:0,pit:0,zoom:1,tyaw:0,tpit:0,tzoom:1};
  let W0=1,H0=1,hot=null,want=0,uvk=0,fade=1,ip=0;
  const a3=V(0,0,0),tgt=V(0,0,0),white=new T.Color(0xe9e2d6),night=new T.Color(0x0b0b14);
  function pose(){const i=Math.floor(M.sp),j=Math.min(vw.length-1,i+1),f=M.sp-i,A=vw[i],B=vw[j],same=A[0]===B[0];let k,set;if(same){k=sm(f);set=A[0];fade=1}else{k=f<.5?0:1;set=f<.5?A[0]:B[0];fade=cl(Math.abs(f-.5)*5-.12)}
    const g=n=>mix(A[n],B[n],k);tgt.set(g(1),g(2),g(3));const yaw=g(4)+st.yaw,pit=cl(g(5)+st.pit,-.35,1.35);let w=g(6)*(same?1:mix(1,1.12,1-Math.abs(f-.5)*2))/st.zoom;const as=W0/H0;const h=Math.max(w/Math.min(as,1.12),w*.9),d=h/2/Math.tan(cam.fov*Math.PI/360);
    cam.position.set(tgt.x+Math.sin(yaw)*Math.cos(pit)*d,tgt.y+Math.sin(pit)*d,tgt.z+Math.cos(yaw)*Math.cos(pit)*d);cam.lookAt(tgt);cam.near=Math.max(.1,d*.15);cam.far=d+40;cam.updateProjectionMatrix();for(const n in sets)sets[n].visible=n===set;canvas.style.opacity=fade}
  const near=n=>{const i=plates.indexOf(n);return cl(1-Math.abs(M.sp-i)*1.6)},after=n=>M.sp>plates.indexOf(n)-.5;
  const off=V(0,0,0);
  function draw(dt){dt=Math.min(dt,.05);const e=1-Math.exp(-dt*7);
    M.sp+=(want-M.sp)*(1-Math.exp(-dt*10));if(Math.abs(want-M.sp)<.0004)M.sp=want;
    st.yaw+=(st.tyaw-st.yaw)*e;st.pit+=(st.tpit-st.pit)*e;st.zoom+=(st.tzoom-st.zoom)*e;
    const v=M.run?dt*M.rate:0;M.t+=v;ip+=dt*(M.press?1:0);
    /* despiece */const x=sm(M.ex)*sm(near('despiece')*1.6);for(const k of['base','evap','cond','comp','dis','liq','suc','drier','sight','txv','valve'])parts[k].position.copy(parts[k].userData.off).multiplyScalar(x);catcher.position.y=-.46-1.5*x;
    /* jeringa montada */const inC=M.sp>plates.indexOf('conexion')-.6&&M.sp<plates.indexOf('inyeccion')+.75,ap=sm((M.sp-plates.indexOf('conexion')+.35)/.35),lv=sm((M.sp-plates.indexOf('inyeccion')-.3)/.4),up=(1-ap)*1.3+lv*2.4;
    cS.visible=jS.visible=inC;cS.position.set(VX,SY+.4+up*.5,cz);jS.position.set(VX,SY+1.24+up,cz);jS.set(M.inj);
    const flowK=near('recorrido'),injK=near('inyeccion'),pip=Math.max(flowK,injK*.95);
    for(const k in cu){cu[k].opacity=mix(1,.2,sm(pip));cu[k].depthWrite=pip<.3}
    M.gt+=flowK>.2?v*1.5:0;M.spread=after('recorrido')?Math.min(1,M.spread+v*.16):Math.max(M.spread>.07&&M.inj>0?M.spread:0,M.inj*.07);flow(M.t*1.5,pip>.25,M.spread);G.visible=G.visible&&(M.inj>.02||flowK>.3);
    const run=after('recorrido')||near('sistema')>.5;for(const f of fans)f.rotation.z-=run?v*7:0;
    /* compresor transparente */const ck=sm(near('aceite')*1.5);shell.opacity=mix(1,.17,ck);shell.depthWrite=ck<.5;inner.visible=ck>.02;
    /* kit */const kc=sm(near('conector')*1.3);kitSh.material.opacity=.09*(1-kc);jK.position.y=mix(.98,1.5,kc);jK.rotation.y=-.1;jK.set(0);cK.position.y=mix(-.15,0,kc);const br=.5+.5*Math.sin(M.t*1.6);cK.ball.position.y=.625-.05*br*kc;cK.sp.scale.y=1-.33*br*kc;
    /* microfuga */if(mic.visible||near('microfuga'))micro(M.t,M.seal);
    /* luz UV */const uvw=Math.max(near('uv'),near('verificar'))>.35&&M.uv?1:0;uvk+=(uvw-uvk)*(1-Math.exp(-dt*5));if(Math.abs(uvw-uvk)<.002)uvk=uvw;
    S.environmentIntensity=mix(1,.05,uvk);key.intensity=mix(2.1,.02,uvk);uvL.intensity=70*uvk;uvA.intensity=1.5*uvk;paper.value.copy(white).lerp(night,uvk);
    lamp.visible=near('uv')>.3;const wip=M.clean,ret=cl((wip-1)/2.2),vA=wip>0?cl(1-wip*1.6):1,vB=wip>0?Math.max(cl(1-wip*1.6),sm(ret)):1,pul=1+.05*Math.sin(performance.now()/500);
    for(const[g,a]of[[gA,vA],[gB,vB]]){g.g.visible=uvk*a>.02;g.m.opacity=uvk*a;g.s.material.opacity=.85*uvk*a;g.s.scale.setScalar(g.k*pul)}
    if(M.clean>0&&M.clean<3.4)M.clean=Math.min(3.4,M.clean+dt);
    /* pieza señalada */for(const m of mats){const p=m.userData.part,on=!hot||p===hot||(hot==='pipe'&&cu[p])||(hot==='coil'&&(p==='evap'||p==='cond')),to=on?0:.86,d=m.userData.dim;d.value+=(to-d.value)*(1-Math.exp(-dt*11))}
    pose();
    if(PV.g.visible){if(M.go&&near('viaje')>.6)M.ride=(M.ride+dt*PV.speed(M.ride))%1;if(M.map&&mapN++%3===0)map2(M.map);
      S.environmentIntensity=.5;key.intensity=0;cam.fov=74;cam.near=.03;cam.far=60;cam.updateProjectionMatrix();PV.step(M.ride,M.go?(M.pt=(M.pt||0)+dt):M.pt||0,cam,st);cam.fov=cl(74/st.zoom,30,90);cam.updateProjectionMatrix();R.shadowMap.autoUpdate=false;R.render(S,cam);R.shadowMap.autoUpdate=true;cam.fov=26;cam.up.set(0,1,0)}
    else R.render(S,cam)}
  /* puntos de referencia de los rótulos */
  const kt=(x,y,z)=>V(x,y,z),AN={comp:()=>V(cx-.55,1.5,cz+.85).add(parts.comp.position),cond:()=>V(4.4,1.9,Z+.35).add(parts.cond.position),evap:()=>V(-4.2,3.2,Z+.35).add(parts.evap.position),drier:()=>V(LX,1.5,Z+.33).add(parts.drier.position),sight:()=>V(LX,2.43,Z+.32).add(parts.sight.position),txv:()=>V(LX,E.ys(0)+.3,Z+.3).add(parts.txv.position),suc:()=>V(SX,1.5,cz+.1).add(parts.suc.position),dis:()=>V(1.6,3.05,cz).add(parts.dis.position),liq:()=>V(.5,C.ys(N-1),Z).add(parts.liq.position),valve:()=>V(VX,SY+.3,cz+.1).add(parts.valve.position),
    jbar:()=>V(-.2,1.5,.1).add(jK.position),jpis:()=>V(.27,.33+L0+.6,.05).add(jK.position),jluer:()=>V(.13,.13,.05).add(jK.position),jfl:()=>V(.45,L0+.32,.1).add(jK.position),cnut:()=>V(-.19,.17,.08).add(cK.position),cball:()=>V(0,cK.ball.position.y,.04).add(cK.position),cspr:()=>V(.04,.5,.04).add(cK.position),cluer:()=>V(.1,.8,.02).add(cK.position),
    sjer:()=>V(VX+.2,3.3,cz+.05).add(V(0,jS.position.y-SY-1.24,0)),sconn:()=>V(VX-.18,SY+.62,cz+.05),svalve:()=>V(VX-.12,SY+.12,cz+.1),ssuc:()=>V(VX+.9,SY,cz+.1),oil:()=>V(cx-.6,.55,cz+.75),mot:()=>V(cx-.5,1.1,cz+.55),needle:()=>V(LX+.12,E.ys(0)-.12,Z+.12),flare:()=>V(LX-.4,E.ys(0)+.1,Z+.14),bul:()=>V(SX+.03,evOut.y+.22,Z+1.05),hole:()=>V(.04,1.1,0),wall:()=>V(-3,.8,0),inn:()=>V(2.6,-1.6,-.4),plug:()=>V(.05,.35,.02),lkA:()=>lkA.clone().add(V(.05,0,.06)),lkB:()=>lkB.clone().add(V(0,-.12,.14)),lamp:()=>lamp.position.clone().add(V(.1,.1,.6))};
  return{M,st,draw,to:(p,now)=>{want=p;if(now)M.sp=p},size:(w,h)=>{W0=w;H0=h;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()},light:k=>{hot=k},at:k=>{const p=AN[k]().project(cam);return[(p.x+1)/2,(1-p.y)/2]},get fade(){return fade},get uv(){return uvk},get pov(){return PV.g.visible},station:()=>PV.station(M.ride)}}
