/* La «macchina fotografica» delle figurine fluide (Alex, 27/12: «ok prova con Tito»). Gira in una pagina aperta da
   scripts/figurine3d/tito.cjs: carica il modello 3D di Tito, aggiunge le ossa di ali e coda che il modello non ha,
   lo mette in posa fotogramma per fotogramma (volo e calcio) e lo fotografa con il contorno da fumetto.
   avvia: carica e prepara; posa: una posa; scatta: una foto quadrata, in PNG. */
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const G=Math.PI/180, lisc=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const W={};window.W=W;window.T=T;
window.avvia=async(url,palla,px)=>{
 const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(px,px);r.setClearColor(0,0);
 const g=await new GLTFLoader().loadAsync(url);const s=new T.Scene();const radice=new T.Group();s.add(radice);radice.add(g.scene);g.scene.updateMatrixWorld(true);
 let m;g.scene.traverse(o=>{if(o.isSkinnedMesh)m=o;});
 // si congela la posa di riposo: vertici nel mondo, ossa con l'inverso di adesso
 const ge=m.geometry,P=ge.attributes.position,n=P.count,pos=new Float32Array(n*3),v=new T.Vector3();
 for(let i=0;i<n;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);v.toArray(pos,i*3);}
 const ossa=m.skeleton.bones.slice(),B=Object.fromEntries(ossa.map(b=>[b.name,b]));
 const nuovo=(nome,padre,x,y,z)=>{const b=new T.Bone();b.name=nome;padre.updateWorldMatrix(true,false);const l=padre.worldToLocal(new T.Vector3(x,y,z));padre.add(b);b.position.copy(l);b.updateWorldMatrix(true,false);ossa.push(b);B[nome]=b;return b;};
 nuovo('AlaL',B.Spine01,.16,.98,0);nuovo('AlaR',B.Spine01,-.16,.98,0);nuovo('PuntaL',B.AlaL,.34,1.08,0);nuovo('PuntaR',B.AlaR,-.34,1.08,0);
 const coda=[[-.02,.6,.0],[-.12,.5,-.12],[-.22,.42,-.23],[-.31,.34,-.34],[-.38,.27,-.43]];let pa=B.Hips;coda.forEach((c,i)=>{pa=nuovo('C'+i,pa,...c);});
 const I=ge.attributes.skinIndex,Q=ge.attributes.skinWeight,si=new Uint16Array(n*4),sw=new Float32Array(n*4),ix=k=>ossa.indexOf(B[k]);
 const img=(m.material.emissiveMap||m.material.map).image,tl=document.createElement('canvas');tl.width=img.width;tl.height=img.height;const tc=tl.getContext('2d');tc.drawImage(img,0,0);const dt=tc.getImageData(0,0,img.width,img.height).data,UV=ge.attributes.uv;
 // la felpa è quasi nera: i suoi vertici non sono ali. Si guarda il colore attorno al vertice
 const scuro=i=>{const x0=UV.getX(i)*img.width,y0=UV.getY(i)*img.height;let mx=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const X=Math.min(img.width-1,Math.max(0,Math.round(x0+a))),Y=Math.min(img.height-1,Math.max(0,Math.round(y0+b))),k=(Y*img.width+X)*4;mx+=Math.max(dt[k],dt[k+1],dt[k+2]);}return mx/25<78;};
 // un punto è felpa se lo dice la maggioranza dei vertici che stanno lì
 const felpa=new Map();for(let i=0;i<n;i++){const k=[0,1,2].map(j=>Math.round(pos[i*3+j]*2e3)).join();const q=felpa.get(k)||[0,0];q[0]+=scuro(i);q[1]++;felpa.set(k,q);}
 for(let i=0;i<n;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],l=[];for(let k=0;k<4;k++)l.push([I.getComponent(i,k),Q.getComponent(i,k)]);
  const ax=Math.abs(x);let nu=null;
  if(z<.045&&y>.68&&y<1.3&&ax>.1&&!(z<-.06)&&(()=>{const q=felpa.get([0,1,2].map(j=>Math.round(pos[i*3+j]*2e3)).join());return ((ax>.3&&y>1.0)||ax>.36||y>1.13)||q[0]/q[1]<.5;})()){const a=lisc(.12,.22,ax),p=lisc(.3,.42,ax),q=x>0?'L':'R';nu=[[ix('Spine01'),1-a],[ix('Ala'+q),a*(1-p)],[ix('Punta'+q),a*p]];}
  else if(z<-.03&&y<.72){const u=Math.max(0,Math.min(3.999,(-.02-z)/.103)),k=Math.floor(u),f=u-k,h=lisc(-.02,-.09,z);nu=[[ix('Hips'),1-h],[ix('C'+k),h*(1-f)],[ix('C'+Math.min(4,k+1)),h*f]];}
  const w=nu||l;for(let k=0;k<4;k++){si[i*4+k]=w[k]?w[k][0]:0;sw[i*4+k]=w[k]?w[k][1]:0;}}
 const ng=new T.BufferGeometry();ng.setAttribute('position',new T.BufferAttribute(pos,3));ng.setAttribute('uv',ge.attributes.uv);ng.setIndex(ge.index);ng.setAttribute('skinIndex',new T.BufferAttribute(si,4));ng.setAttribute('skinWeight',new T.BufferAttribute(sw,4));ng.computeVertexNormals();
 // normali uguali per i vertici nello stesso punto: niente cuciture
 const N=ng.attributes.normal,som=new Map();for(let i=0;i<n;i++){const k=[0,1,2].map(j=>Math.round(pos[i*3+j]*2e3)).join();const q=som.get(k)||new T.Vector3();q.add(v.fromBufferAttribute(N,i));som.set(k,q);}
 for(let i=0;i<n;i++){const k=[0,1,2].map(j=>Math.round(pos[i*3+j]*2e3)).join();v.copy(som.get(k)).normalize();N.setXYZ(i,v.x,v.y,v.z);}
 const sk=new T.Skeleton(ossa);ossa.forEach(b=>b.updateWorldMatrix(true,false));sk.boneInverses=ossa.map(b=>b.matrixWorld.clone().invert());
 const tex=m.material.emissiveMap||m.material.map;tex.anisotropy=8;
 const gr=new T.DataTexture(new Uint8Array([120,120,120,255,190,190,190,255,235,235,235,255,255,255,255,255]),4,1);gr.minFilter=gr.magFilter=T.LinearFilter;gr.needsUpdate=true;
 const pelle=new T.MeshToonMaterial({map:tex,gradientMap:gr,side:T.DoubleSide,color:'#fff3d6'});
 const bordo=new T.MeshBasicMaterial({color:'#1c1030',side:T.BackSide});bordo.onBeforeCompile=sh=>{sh.uniforms.sp={value:window.SPESSO??.011};sh.vertexShader='uniform float sp;\n'+sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed = position + normal*sp;');};
 g.scene.remove(m);m.parent&&m.parent.remove(m);
 for(const mat of [pelle,bordo]){const x=new T.SkinnedMesh(ng,mat);x.frustumCulled=false;x.bindMode='detached';x.bind(sk,new T.Matrix4());radice.add(x);x.bindMode='detached';x.bindMatrixInverse.identity();x.matrixAutoUpdate=false;}
 // il modello gira con la radice: le maglie restano ferme, girano le ossa
 W.riposo=ossa.map(b=>[b,b.position.clone(),b.quaternion.clone()]);Object.assign(W,{r,s,radice,B,g,maglie:radice.children.filter(c=>c.isSkinnedMesh),px});
 for(const x of W.maglie)s.add(x);
 s.add(new T.AmbientLight(0xffffff,1.45));const sole=new T.DirectionalLight(0xfff4e0,2.3);sole.position.set(-3,6,5);s.add(sole);const retro=new T.DirectionalLight(0xc9b0ff,1.0);retro.position.set(4,3,-5);s.add(retro);
 // la palla: esagoni disegnati, e il bagliore verde
 const c=document.createElement('canvas');c.width=512;c.height=256;const d=c.getContext('2d');d.fillStyle='#fff';d.fillRect(0,0,512,256);d.fillStyle='#17131f';
 for(const [u,w] of [[.0,.5],[.2,.5],[.4,.5],[.6,.5],[.8,.5],[.1,.22],[.3,.22],[.5,.22],[.7,.22],[.9,.22],[.1,.78],[.3,.78],[.5,.78],[.7,.78],[.9,.78]]){for(const o of [-1,0,1]){d.beginPath();const k=1/Math.max(.35,Math.sin(w*Math.PI));for(let a=0;a<5;a++){const t=a/5*6.283;d.lineTo((u+o)*512+Math.cos(t)*21*k,w*256+Math.sin(t)*21);}d.fill();}}
 const pt=new T.CanvasTexture(c);pt.colorSpace=T.SRGBColorSpace;const pg=new T.Group();const sf=new T.SphereGeometry(.13,32,24);pg.add(new T.Mesh(sf,new T.MeshToonMaterial({map:pt,gradientMap:gr})));pg.add(new T.Mesh(new T.SphereGeometry(.141,32,24),new T.MeshBasicMaterial({color:'#1c1030',side:T.BackSide})));
 const cb=document.createElement('canvas');cb.width=cb.height=128;const e=cb.getContext('2d'),gg=e.createRadialGradient(64,64,10,64,64,64);gg.addColorStop(0,'rgba(200,255,90,1)');gg.addColorStop(.45,'rgba(140,240,50,.75)');gg.addColorStop(1,'rgba(90,220,20,0)');e.fillStyle=gg;e.fillRect(0,0,128,128);
 W.bagliori=[0,1,2,3,4,5].map(()=>{const q=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cb),transparent:true,depthWrite:false}));s.add(q);return q;});W.palla=pg;s.add(pg);
 return Object.keys(B).length;};
const qa=new T.Quaternion(),qb=new T.Quaternion(),as=new T.Vector3();
// gira un osso attorno a un asse del modello (x destra di chi guarda, y su, z avanti), gradi
const gira=(n,x,y,z)=>{const b=W.B[n];b.parent.updateWorldMatrix(true,false);const qp=b.parent.getWorldQuaternion(new T.Quaternion()),qr=W.radice.getWorldQuaternion(new T.Quaternion());qa.setFromEuler(new T.Euler(x*G,y*G,z*G,'YXZ'));
 // il giro chiesto, negli assi del modello, passa nel mondo e si somma a quello che l osso ha già
 const R=qr.clone().multiply(qa).multiply(qr.clone().invert());const mondo=qp.clone().multiply(b.quaternion);const nu=R.multiply(mondo);b.quaternion.copy(qp.invert().multiply(nu));b.updateWorldMatrix(false,true);};
const ali=(su,piega,punta)=>{gira('AlaL',0,piega,su);gira('AlaR',0,-piega,-su);gira('PuntaL',0,piega*.6,punta);gira('PuntaR',0,-piega*.6,-punta);};
window.posa=(gesto,k,n,gradi)=>{
 for(const [b,p,q] of W.riposo){b.position.copy(p);b.quaternion.copy(q);b.scale.setScalar(1);}
 W.radice.rotation.set(0,gradi*G,0);W.radice.position.set(0,0,0);W.radice.updateMatrixWorld(true);
 const f=k/n*Math.PI*2;W.palla.visible=false;W.bagliori.forEach(b=>b.visible=false);W.B.Head.scale.setScalar(1.62);W.B.AlaL.scale.setScalar(1.6);W.B.AlaR.scale.setScalar(1.6);W.B.LeftUpLeg.scale.setScalar(.88);W.B.RightUpLeg.scale.setScalar(.88);W.B.C0.scale.setScalar(1.12);
 // le ali scendono svelte e risalgono piano
 const bat=Math.sin(f+.45*Math.sin(f));
 if(gesto==='volo'){
  gira('Hips',14+2*Math.sin(f),0,2.5*Math.sin(f/1));W.radice.position.y=-.05*Math.sin(f+.6);
  gira('Spine01',2,0,-2*Math.sin(f));gira('Head',-16-2*Math.sin(f),0,1.5*Math.sin(f));
  gira('LeftArm',-4+9*Math.sin(f),0,-14+5*Math.cos(f));gira('RightArm',-4-9*Math.sin(f),0,14-5*Math.cos(f));gira('LeftForeArm',-34,0,16);gira('RightForeArm',-34,0,-16);
  gira('LeftUpLeg',-24+9*Math.sin(f),0,4);gira('RightUpLeg',-8-9*Math.sin(f),0,-4);gira('LeftLeg',44+6*Math.cos(f),0,0);gira('RightLeg',34-6*Math.cos(f),0,0);gira('LeftFoot',22,0,0);gira('RightFoot',26,0,0);
  ali(14+36*bat,-6+16*bat,18*Math.sin(f-.9));
  for(let i=0;i<5;i++)gira('C'+i,i?3*Math.sin(f-i*.8):18,(i?11:7)*Math.sin(f-i*.75),0);
 } else {
  // il calcio: carica (0-4), tocco al 5, accompagna e torna
  const t=k,car=lisc(0,3.2,t)*(1-lisc(3.6,5,t)),cal=lisc(3.6,5,t)*(1-lisc(8,n-1,t)),pi=lisc(5,7,t)*(1-lisc(8,n-1,t));
  gira('Hips',14-20*car-12*cal,-14*car+16*cal,0);W.radice.position.y=.05*car-.02*cal;gira('Spine01',2+6*car+10*cal,10*car-18*cal,0);gira('Head',-14+8*car+4*cal,6*car-6*cal,0);
  gira('LeftArm',-4-40*car+34*cal,0,-14+40*cal+30*car);gira('RightArm',-4+44*car-46*cal,0,14-40*car-34*cal);gira('LeftForeArm',-28,0,0);gira('RightForeArm',-28,0,0);
  gira('LeftUpLeg',-16+10*cal,0,5);gira('LeftLeg',40+8*car,0,0);gira('LeftFoot',22,0,0);
  gira('RightUpLeg',-8+46*car-78*cal,0,-3);gira('RightLeg',34+42*car-26*cal-6*pi,0,0);gira('RightFoot',26+14*cal,0,0);
  ali(14+40*car-34*cal,-6-6*car+20*cal,18*car-20*cal);for(let i=0;i<5;i++)gira('C'+i,i?-5*car+7*cal:18,(i?9:6)*(car-cal)+4*Math.sin(f-i*.7),0);
  // la palla: ferma davanti al piede, poi parte con la fiamma verde
  if(t>=1){W.radice.updateMatrixWorld(true);const av=t<=5?0:(t-5),z=.62+av*.14,y=.36+av*.02;const p=W.radice.localToWorld(new T.Vector3(-.16,y,z));const vis=t<=7.5;W.palla.visible=vis;W.palla.position.copy(p);W.palla.rotation.set(t*.7,t*.3,0);W.palla.scale.setScalar(t<2?.5+.5*(t-1):1);
   if(vis&&t>=4)W.bagliori.forEach((b,i)=>{b.visible=true;const a=t<5?0:i*.075*Math.min(1,av+.4);b.position.copy(W.radice.localToWorld(new T.Vector3(-.16+(i%2?.02:-.02)*i,y+(i%3-1)*.015*i,z-a)));b.position.z-=.35;b.position.y-=.14;b.scale.setScalar((.56-i*.07)*(t<5?.8:1));});}
 }
 W.radice.updateMatrixWorld(true);W.maglie[0].skeleton.update();};
window.scatta=(gesto,k,n,gradi,o)=>{posa(gesto,k,n,gradi);const l=o.largo/2,cam=new T.OrthographicCamera(-l,l,l,-l,.01,50),e=o.su*G;const cy=o.cy;cam.position.set(0,cy+Math.sin(e)*10,Math.cos(e)*10);cam.lookAt(0,cy,0);W.r.render(W.s,cam);
 if(!W.tela){W.tela=document.createElement('canvas');}W.tela.width=W.tela.height=o.cella;const c=W.tela.getContext('2d');c.imageSmoothingQuality='high';c.clearRect(0,0,o.cella,o.cella);
 // rimpicciolita a metà per volta, così il contorno resta pulito
 let src=W.r.domElement,d=W.px;while(d/2>=o.cella){const t=document.createElement('canvas');t.width=t.height=d/2;const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,d/2,d/2);src=t;d/=2;}c.drawImage(src,0,0,o.cella,o.cella);return W.tela.toDataURL('image/png');};
