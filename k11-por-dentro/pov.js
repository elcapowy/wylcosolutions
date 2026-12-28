// Viaje en primera persona: el interior del circuito visto desde el producto.
import * as T from 'three';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=t=>{t=cl(t);return t*t*(3-2*t)};
/* [x,y,z,estación]: esquema del recorrido; el radio del caño es 1 */
const PTS=[[0,0,0,'port'],[10,0,-2],[17,0,0],[24,0,2,'comp'],[29,4,2],[30,10,0,'dis'],[25,14,-4],[12,15,-6,'cond'],[-2,15,-6],[-7,15,-9],[-2,15,-12],[12,15,-12],[16,14,-15],[12,12,-18],[-2,11,-18,'liq'],[-12,10,-16,'drier'],[-19,9,-12,'sight'],[-25,8,-7,'txv'],[-30,7,0],[-30,6,9,'evap'],[-25,5,15],[-14,4,15],[-2,3,15],[2,2,12],[-2,1,9],[-13,0,9,'leak'],[-19,0,5.5,'suc'],[-14,0,1.5],[-7,0,0]];
export function pov(mat){
  const g=new T.Group();g.position.y=-300;
  const cv=new T.CatmullRomCurve3(PTS.map(p=>new T.Vector3(p[0],p[1],p[2])),true,'centripetal');cv.arcLengthDivisions=1200;
  const LN=cv.getLengths(),L=LN[1200],U={};PTS.forEach((p,i)=>{if(p[3])U[p[3]]=LN[Math.round(i/PTS.length*1200)]/L});
  const du=(u,v)=>{let d=u-v;d-=Math.round(d);return d*L},bump=(u,v,w)=>Math.exp(-((du(u,v)/w)**2));
  const rad=u=>1+1.35*bump(u,U.comp,3.2)+.75*bump(u,U.drier,2.4)+.1*bump(u,U.sight,1.2)-.6*bump(u,U.txv,1.5);
  const N=1100,Q=36,F=cv.computeFrenetFrames(N,true),P=[];for(let i=0;i<=N;i++)P.push(cv.getPointAt((i/N)%1));
  /* marco local en u: posición, normal, binormal, tangente */
  const at=u=>{u=((u%1)+1)%1;const f=u*N,i=Math.floor(f),k=f-i,j=Math.min(N,i+1),l=(A)=>A[i].clone().lerp(A[j],k);return{p:l(P),n:l(F.normals).normalize(),b:l(F.binormals).normalize(),t:l(F.tangents).normalize()}};
  const put=(u,a,r)=>{const f=at(u);return f.p.addScaledVector(f.n,Math.cos(a)*r).addScaledVector(f.b,Math.sin(a)*r)};
  const C=h=>new T.Color(h),cop=C(0xff8a4c),ste=C(0x93a0a9),bra=C(0xd9b05a),fro=C(0xe0b49c);
  const wall=u=>cop.clone().lerp(ste,cl(bump(u,U.comp,3.6)*1.4)).lerp(ste,cl(bump(u,U.drier,2.6)*.9)).lerp(bra,cl(bump(u,U.txv,2)*1.3+bump(u,U.sight,1.3))).lerp(fro,.55*cl(du(u,U.txv)/3)*cl(-du(u,U.suc)/6+.5)*(u>U.txv&&u<U.suc+.03?1:0));
  {const pos=[],nor=[],col=[],uv=[],ix=[];for(let i=0;i<=N;i++){const u=i/N,r=rad(u),c=wall(u);for(let q=0;q<=Q;q++){const a=q/Q*Math.PI*2,n=F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i],Math.sin(a));const v=P[i].clone().addScaledVector(n,r);pos.push(v.x,v.y,v.z);nor.push(-n.x,-n.y,-n.z);col.push(c.r,c.g,c.b);uv.push(q/Q*3,u*L/5)}}
   for(let i=0;i<N;i++)for(let q=0;q<Q;q++){const a=i*(Q+1)+q,b=a+Q+1;ix.push(a,a+1,b,b,a+1,b+1)}
   const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(pos,3));G.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G.setAttribute('color',new T.Float32BufferAttribute(col,3));G.setAttribute('uv',new T.Float32BufferAttribute(uv,2));G.setIndex(ix);
   /* estrías del trefilado y película de aceite: dan sensación de avance */
   const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#c4c4c4';x.fillRect(0,0,512,512);let s=7;const rn=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<900;i++){const w=1+rn()*2.5,h=30+rn()*190,k=150+rn()*105|0;x.fillStyle=`rgba(${k},${k},${k},.4)`;const a=rn()*512,b=rn()*512;x.fillRect(a,b,w,h);x.fillRect(a,b-512,w,h)}for(let i=0;i<70;i++){x.fillStyle=`rgba(60,60,60,${.1+rn()*.16})`;x.beginPath();x.ellipse(rn()*512,30+rn()*450,3+rn()*9,8+rn()*22,0,0,7);x.fill()}
   const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;
   g.add(new T.Mesh(G,mat('pw',{vertexColors:true,map:t,bumpMap:t,bumpScale:1.4,metalness:.25,roughness:.38,side:T.DoubleSide})))}
  const add=(geo,m,u,a=0,r=0,face)=>{const o=new T.Mesh(geo,m),f=at(u);o.position.copy(put(u,a,r));if(face==='in')o.lookAt(f.p);else o.lookAt(o.position.clone().add(f.t));g.add(o);return o};
  /* anillos de soldadura */
  const wm=mat('pw',{color:0xe2b27c,metalness:.7,roughness:.35});for(const u of[U.port+.022,U.comp-.034,U.comp+.036,U.cond-.012,U.cond+.09,U.liq-.012,U.drier-.026,U.drier+.026,U.txv-.018,U.evap-.02,U.evap+.075,U.evap+.13,U.suc+.02])add(new T.TorusGeometry(rad(u)*.99,.07,10,48),wm,u);
  /* compresor: válvulas de lámina */
  const sm1=mat('pw',{color:0x9aa5ad,metalness:.8,roughness:.3,side:T.DoubleSide}),reeds=[];for(const u of[U.comp-.012,U.comp+.014]){const s=new T.Shape();s.absarc(0,0,rad(u)*1.02,0,7);const h=new T.Path();h.absarc(0,0,1.15,0,7,true);s.holes.push(h);add(new T.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false,curveSegments:40}),sm1,u);for(let k=0;k<3;k++){const o=new T.Group(),f=at(u);o.position.copy(f.p);o.lookAt(f.p.clone().add(f.t));const p=new T.Group();p.rotation.z=k*2.094;const b=new T.Mesh(new T.BoxGeometry(.5,.75,.04),sm1);b.position.y=-.36;const q=new T.Group();q.position.y=1.2;q.add(b);p.add(q);o.add(p);g.add(o);reeds.push(q)}}
  /* filtro: perlas del desecante y mallas */
  {const n=420,m=new T.InstancedMesh(new T.SphereGeometry(.17,14,10),mat('pw',{color:0xe9dcc0,roughness:.75}),n),o=new T.Object3D();for(let i=0;i<n;i++){const k=Math.sin(i*91.7)*.5+.5,u=U.drier+(k-.5)*3.6/L,a=i*2.39996,r=rad(u);o.position.copy(put(u,a,r-.13-(i%3)*.2));o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.frustumCulled=false;g.add(m)}
  /* visor */
  const vis=add(new T.CircleGeometry(.62,40),new T.MeshBasicMaterial({color:0xbff5dc,toneMapped:false}),U.sight,.6,rad(U.sight)*.97,'in');add(new T.TorusGeometry(.66,.1,12,44),mat('pw',{color:0xd9b05a,metalness:.9,roughness:.25}),U.sight,.6,rad(U.sight)*.95,'in');
  /* válvula de expansión: aguja */
  {const o=add(new T.ConeGeometry(.17,1.1,24).rotateX(Math.PI/2),mat('pw',{color:0xc9d0d4,metalness:.9,roughness:.2}),U.txv,2.2,.62,'in');o.name='needle'}
  /* microfuga */
  const LA=.5,lr=rad(U.leak),hole=add(new T.CircleGeometry(.2,28),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),U.leak,LA,lr*.965,'in');
  {const p=hole.geometry.attributes.position;for(let i=1;i<p.count;i++){const k=1+.28*Math.sin(i*2.3)+.18*Math.sin(i*5.1);p.setXY(i,p.getX(i)*k,p.getY(i)*k)}}
  const gc=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),r=x.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.25,'rgba(210,235,255,.35)');r.addColorStop(1,'rgba(180,220,255,0)');x.fillStyle=r;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
  const halo=new T.Sprite(new T.SpriteMaterial({map:gc,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}));halo.position.copy(put(U.leak,LA,lr*.85));g.add(halo);
  const pm=mat('pw',{color:0x58d820,roughness:.18,emissive:0x2f9a08,emissiveIntensity:.55}),plug=[];for(let i=0;i<46;i++){const o=new T.Mesh(new T.SphereGeometry(.1,14,10),pm),k=Math.sqrt((45-i)/46)*.34,a=i*2.4;const f=at(U.leak);const base=put(U.leak+Math.cos(a)*k/L,LA+Math.sin(a)*k/lr,lr*.96);o.position.copy(base);g.add(o);plug.push(o)}
  /* refrigerante y producto que viajan con la cámara */
  const NR=300,NG=34,rm=new T.MeshStandardMaterial({color:0xffffff,roughness:.15,transparent:true,opacity:.7}),R=new T.InstancedMesh(new T.SphereGeometry(1,10,8),rm,NR),G=new T.InstancedMesh(new T.SphereGeometry(1,20,14),mat('pw',{color:0x62e02a,roughness:.08,emissive:0x2f9a08,emissiveIntensity:.5}),NG);R.frustumCulled=G.frustumCulled=false;g.add(R,G);
  const lamp=new T.PointLight(0xffffff,14,26,1.5),back=new T.PointLight(0xffffff,9,10,1.4);g.add(lamp,back);
  const fog=new T.FogExp2(0x0b1a2a,.075),Z={cold:[C(0x9fd0ff),C(0x0d2740),C(0x9ccfff)],comp:[C(0xffd9a0),C(0x1c140c),C(0xffc873)],hot:[C(0xff8a55),C(0x3a0f06),C(0xffa07a)],liq:[C(0xffc061),C(0x35200a),C(0xffe0a8)],white:[C(0xffffff),C(0x2b2a26),C(0xffffff)]};
  /* mezcla de ambientes según la posición */
  const amb=u=>{const w={cold:0,comp:0,hot:0,liq:0};const s=(a,k=5)=>sm(du(u,a)/k+.5);w.comp=cl(bump(u,U.comp,4)*1.3);if(u>U.comp&&u<U.txv){w.hot=1-s(U.liq,26);w.liq=s(U.liq,26);const e=s(U.txv+.004,3);w.cold=e;w.hot*=1-e;w.liq*=1-e}else w.cold=1;for(const k of['cold','hot','liq'])w[k]*=1-w.comp;return w};
  const o=new T.Object3D(),h=i=>{const s=Math.sin(i*127.1+3)*43758.5453;return s-Math.floor(s)},tmp=C(0),z3=new T.Vector3(0,0,1);
  const ST=['port','comp','dis','cond','liq','drier','sight','txv','evap','leak','suc'],ED={port:0,comp:-4,dis:-4,cond:-3,liq:-2,drier:-4.6,sight:-2.8,txv:-2.4,evap:-6,leak:-4.5,suc:-2};
  const station=u=>{let s='port';for(const k of ST)if(u>=U[k]+ED[k]/L)s=k;return s};
  /* más lento donde hay algo para ver */
  const speed=u=>4.2*(1-.55*bump(u,U.leak-2.2/L,3.2)-.35*bump(u,U.txv-1/L,2.5)-.3*bump(u,U.comp,4)-.3*bump(u,U.sight-1/L,2))/L;
  function step(u,t,cam,st){
    const f=at(u),r=rad(u),ah=at(u+2.6/L),seal=sm((du(u,U.leak)+5.5)/4.2);
    cam.position.copy(f.p).addScaledVector(f.n,-.22*r+Math.sin(t*1.1)*.05*r).addScaledVector(f.b,Math.sin(t*.8)*.07*r);
    const look=ah.p.clone();const lk=bump(u,U.leak-2.4/L,2)*.62,vs=bump(u,U.sight-1.8/L,1.3)*.35;look.lerp(hole.position,lk).lerp(vis.position,vs);
    cam.up.copy(f.n);cam.position.add(g.position);look.add(g.position);cam.lookAt(look);cam.rotateY(-cl(st.yaw,-2.6,2.6));cam.rotateX(-cl(st.pit,-1,1));
    const w=amb(u);const a=C(0),b=C(0),c=C(0);for(const k in w){a.add(tmp.copy(Z[k][0]).multiplyScalar(w[k]));b.add(tmp.copy(Z[k][1]).multiplyScalar(w[k]));c.add(tmp.copy(Z[k][2]).multiplyScalar(w[k]))}
    lamp.color.copy(a);back.color.copy(a);fog.color.copy(b);fog.density=.085-.03*w.comp;lamp.position.copy(at(u+3.2/L).p);back.position.copy(f.p);lamp.intensity=(34+8*w.comp*Math.sin(t*9));
    rm.color.copy(c);const liq=w.liq,g0=1-liq;
    for(let i=0;i<NR;i++){const k=h(i),d=((k*17+t*(3+3.5*h(i+50))*(.35+.65*g0))%17)-1.5,uu=u+d/L,rr=rad(uu),q=at(uu),an=h(i+99)*6.283+t*.15,ra=rr*(.35+.6*Math.sqrt(h(i+7)));o.position.copy(q.p).addScaledVector(q.n,Math.cos(an)*ra).addScaledVector(q.b,Math.sin(an)*ra);const s=(i%4&&liq>.5?.0:1)*(.022+.03*h(i+31))*(1+liq*1.3)*sm((d+1.5)/1.2+(ra>.3?.0:0));o.quaternion.setFromUnitVectors(z3,q.t);o.scale.set(s,s,s*(1+5*g0));o.updateMatrix();R.setMatrixAt(i,o.matrix)}
    for(let i=0;i<NG;i++){const d=1.5+h(i+11)*9+Math.sin(t*.5+i)*.35,uu=u+d/L,rr=rad(uu),q=at(uu),an=h(i+3)*6.283+Math.sin(t*.4+i*2)*.4,ra=rr*(.3+.52*h(i+77));o.position.copy(q.p).addScaledVector(q.n,Math.cos(an)*ra).addScaledVector(q.b,Math.sin(an)*ra);const s=(.055+.085*h(i+21))*Math.min(1,rr),wb=1+.14*Math.sin(t*3+i);o.quaternion.setFromUnitVectors(z3,q.t);o.scale.set(s/wb,s/wb,s*wb*1.15);o.updateMatrix();G.setMatrixAt(i,o.matrix)}
    R.instanceMatrix.needsUpdate=G.instanceMatrix.needsUpdate=true;
    plug.forEach((p,i)=>p.scale.setScalar(Math.max(.001,sm(seal*46/9-i/9)*(1.15+.4*h(i)))));halo.scale.setScalar(2.4*(1-seal)+.001);hole.visible=seal<.985;
    reeds.forEach((q,i)=>{q.rotation.x=(i<3?1:-1)*0+.65+.5*Math.sin(t*9+(i<3?0:Math.PI))});
    return seal}
  return{g,U,fog,step,station,speed,L}}
