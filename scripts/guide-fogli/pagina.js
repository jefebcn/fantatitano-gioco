/* Il manichino delle guide per i fogli dei fotogrammi (Alex, 28/12): «fai» disegna una guida, sei pose per ognuna delle
   cinque direzioni, in celle quadrate larghe c pixel. Le pose stanno in A (gradi di anca, ginocchio, spalla e gomito). */
import * as T from 'three';
const G=Math.PI/180;
window.fai=(foglio,c)=>{
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(c*2,c*2);r.setClearColor(0xffffff,1);
 const gr=new T.DataTexture(new Uint8Array([165,165,165,255,215,215,215,255,255,255,255,255]),3,1);gr.needsUpdate=true;
 const M=k=>new T.MeshToonMaterial({color:k,gradientMap:gr}),B=new T.MeshBasicMaterial({color:'#222',side:T.BackSide});
 const chiaro='#d9d9d9',scuro='#8f8f8f',corpo='#bfbfbf',nero='#222222';
 const pezzo=(p,g,k,x=0,y=0,z=0,b=.018)=>{const m=new T.Mesh(g,M(k));m.position.set(x,y,z);p.add(m);if(b){g.computeBoundingSphere();const o=new T.Mesh(g.clone(),B);const s=g.attributes.position,n=g.attributes.normal,q=o.geometry.attributes.position;for(let i=0;i<s.count;i++)q.setXYZ(i,s.getX(i)+n.getX(i)*b,s.getY(i)+n.getY(i)*b,s.getZ(i)+n.getZ(i)*b);o.position.copy(m.position);p.add(o);}return m;};
 const arto=(p,x,y,z,l1,l2,r1,k,fine)=>{const a=new T.Group();a.position.set(x,y,z);p.add(a);pezzo(a,new T.CapsuleGeometry(r1,l1,8,20),k,0,-l1/2,0);const b=new T.Group();b.position.y=-l1;a.add(b);pezzo(b,new T.CapsuleGeometry(r1*.88,l2,8,20),k,0,-l2/2,0);fine(b,l2,k);return [a,b];};
 const s=new T.Scene();s.add(new T.AmbientLight(0xffffff,1.5));const d=new T.DirectionalLight(0xffffff,2);d.position.set(-3,6,6);s.add(d);
 const R=new T.Group();s.add(R);const K=new T.Group();R.add(K);const H=new T.Group();K.add(H);const P=new T.Group();H.add(P);
 pezzo(P,new T.CapsuleGeometry(.2,.2,10,28),corpo,0,.24,0);
 const Te=new T.Group();Te.position.y=.52;P.add(Te);pezzo(Te,new T.SphereGeometry(.33,40,30),chiaro,0,.3,0);
 // capelli dietro, occhi e naso davanti: si capisce da che parte guarda
 const cap=new T.SphereGeometry(.345,40,30,0,Math.PI*2,0,Math.PI*.62);cap.rotateX(-.75);pezzo(Te,cap,'#6f6f6f',0,.31,-.012,.012);
 for(const x of[-.12,.12]){const o=pezzo(Te,new T.SphereGeometry(.05,20,16),nero,x,.3,.3,0);o.scale.set(.8,1.3,.5);}pezzo(Te,new T.SphereGeometry(.045,16,12),corpo,0,.21,.33,.01);
 const piede=(b,l,k)=>{const g=new T.CapsuleGeometry(.075,.13,8,18);g.rotateX(Math.PI/2);pezzo(b,g,'#4a4a4a',0,-l-.03,.06);},mano=(b,l,k)=>pezzo(b,new T.SphereGeometry(.085,20,16),k,0,-l-.03,0);
 // la destra del personaggio è chiara, la sinistra scura: le gambe si distinguono
 const gD=arto(H,-.12,.02,0,.2,.2,.09,chiaro,piede),gS=arto(H,.12,.02,0,.2,.2,.09,scuro,piede),bD=arto(P,-.25,.36,0,.17,.16,.068,chiaro,mano),bS=arto(P,.25,.36,0,.17,.16,.068,scuro,mano);
 const O={};
 // gli oggetti: palla, arco, pistole, mezzo, tavola. Si vede solo quello che serve
 O.palla=new T.Group();R.add(O.palla);pezzo(O.palla,new T.SphereGeometry(.12,24,18),'#f2f2f2');
 O.arco=new T.Group();O.arco.position.y=-.2;bS[1].add(O.arco);{const g=new T.TorusGeometry(.34,.02,10,40,Math.PI*.85);g.rotateZ(-Math.PI/2-Math.PI*.425);g.rotateY(Math.PI/2);g.translate(0,.3,0);pezzo(O.arco,g,'#555',0,0,0,.008);}
 O.freccia=new T.Group();bS[1].add(O.freccia);{const g=new T.CylinderGeometry(.012,.012,.62,10);pezzo(O.freccia,g,'#333',0,-.02,0,.006);const p=new T.ConeGeometry(.035,.09,14);p.rotateX(Math.PI);pezzo(O.freccia,p,'#333',0,-.36,0,.006);}
 O.pistole=[bD,bS].map(b=>{const g=new T.Group();b[1].add(g);pezzo(g,new T.BoxGeometry(.05,.22,.06),'#444',0,-.31,.03,.01);pezzo(g,new T.BoxGeometry(.05,.06,.11),'#444',0,-.22,-.03,.01);return g;});
 O.mezzo=new T.Group();K.add(O.mezzo);pezzo(O.mezzo,new T.CapsuleGeometry(.24,.62,8,24).rotateX(Math.PI/2),'#a8a8a8',0,.34,.02);for(const x of[-.11,.11])pezzo(O.mezzo,new T.SphereGeometry(.055,16,12),'#fff',x,.38,.56,.01);for(const z of[-.32,.34])for(const x of[-.2,.2])pezzo(O.mezzo,new T.CylinderGeometry(.16,.16,.09,24).rotateZ(Math.PI/2),'#4a4a4a',x,.17,z);
 O.tavola=new T.Group();K.add(O.tavola);{const g=new T.SphereGeometry(.5,36,20);g.scale(1,.26,.8);pezzo(O.tavola,g,'#e8e8e8',0,.16,0);const q=new T.SphereGeometry(.09,16,12);pezzo(O.tavola,q,'#999',0,.17,.4,.01);}
 const posa=(o)=>{const v=(k,b)=>[].concat(O[k]).forEach(g=>g.visible=!!b);v('palla',o.palla);if(o.palla)O.palla.position.set(...o.palla);v('arco',o.arco);v('freccia',o.freccia);v('pistole',o.pistole);v('mezzo',o.mezzo);v('tavola',o.tavola);
  K.position.y=o.su||0;K.rotation.set((o.beccheggio||0)*G,0,(o.rollio||0)*G);H.position.z=o.avanti||0;H.position.y=.56+(o.y||0);P.rotation.set((o.busto||0)*G,(o.torce||0)*G,0);Te.rotation.set(-(o.busto||0)*.6*G,-(o.torce||0)*.7*G,0);
  gD[0].rotation.set(-o.d[0]*G,0,-(o.apre||0)*G);gD[1].rotation.x=o.d[1]*G;gS[0].rotation.set(-o.s[0]*G,0,(o.apre||0)*G);gS[1].rotation.x=o.s[1]*G;
  bD[0].rotation.set(-o.bd[0]*G,0,-(o.bd[2]??12)*G);bD[1].rotation.x=-o.bd[1]*G;bS[0].rotation.set(-o.bs[0]*G,0,(o.bs[2]??12)*G);bS[1].rotation.x=-o.bs[1]*G;};
 const meta=[{y:0,busto:12,d:[50,8],s:[-38,40],bd:[-50,70],bs:[50,80]},{y:-.07,busto:16,d:[34,58],s:[-22,85],bd:[-25,75],bs:[25,85]},{y:.07,busto:10,d:[-8,6],s:[72,95],bd:[22,85],bs:[-22,75]}];
 const spec=o=>({...o,d:o.s,s:o.d,bd:o.bs,bs:o.bd});
 const corsa=[...meta,...meta.map(spec)];
 const colpo=[{y:-.02,busto:6,torce:0,d:[-10,18],s:[16,16],bd:[20,95,16],bs:[30,95,16]},{y:-.03,busto:0,torce:-22,d:[-18,26],s:[20,18],bd:[-45,95,30],bs:[50,60,16]},{y:-.05,busto:-14,torce:-42,d:[-22,42],s:[34,14],bd:[-80,80,50],bs:[80,20,14]},{y:-.04,busto:20,torce:34,d:[-42,10],s:[42,42],bd:[92,2,2],bs:[-45,70,20]},{y:-.08,busto:34,torce:48,d:[-36,30],s:[44,58],bd:[58,10,-14],bs:[-60,60,24]},{y:-.02,busto:10,torce:8,d:[-12,20],s:[18,18],bd:[26,85,14],bs:[14,90,16]}];

 const gu={d:[-10,18],s:[16,16]},A={};
 A.camminata=corsa;A['colpo-braccio']=colpo;
 A['colpo-arco']=[{...gu,busto:4,bd:[15,60,16],bs:[25,20,16],arco:1},{...gu,busto:2,bd:[70,60,-8],bs:[70,6,2],arco:1,freccia:1},{...gu,y:-.03,busto:-5,torce:-10,bd:[78,142,62],bs:[92,0,0],arco:1,freccia:1},{...gu,y:-.03,busto:0,torce:-16,bd:[50,100,78],bs:[92,0,2],arco:1},{...gu,busto:4,torce:-10,bd:[10,60,60],bs:[84,6,4],arco:1},{...gu,busto:4,bd:[15,60,16],bs:[35,20,14],arco:1}];
 const pa=[-.12,.12,.52];
 A['colpo-calcio']=[{busto:6,d:[-10,18],s:[16,16],bd:[-20,50,20],bs:[25,50,20],palla:pa},{y:-.02,busto:8,d:[-35,55],s:[20,20],bd:[15,50,25],bs:[-15,50,30],palla:pa},{y:-.03,busto:12,torce:14,d:[-52,92],s:[22,26],bd:[50,40,30],bs:[-50,40,45],palla:pa},{y:-.02,busto:-8,torce:-14,d:[62,6],s:[-6,12],bd:[-45,30,35],bs:[55,40,35],palla:[-.12,.3,.68]},{y:0,busto:-16,torce:-20,d:[95,4],s:[-12,8],bd:[-60,30,40],bs:[65,40,40]},{busto:4,d:[20,30],s:[-4,14],bd:[-20,50,22],bs:[25,50,22]}];
 A['colpo-pistole']=[{...gu,busto:4,bd:[10,125,14],bs:[10,125,14],pistole:1},{...gu,busto:6,bd:[45,75,6],bs:[45,75,6],pistole:1},{...gu,y:-.04,busto:10,bd:[84,6,-2],bs:[84,6,-2],pistole:1},{...gu,y:-.03,busto:-4,bd:[84,24,2],bs:[84,24,2],pistole:1},{...gu,y:-.02,busto:-12,bd:[92,48,6],bs:[92,48,6],pistole:1},{...gu,busto:2,bd:[30,105,12],bs:[30,105,12],pistole:1}];
 const sei=[0,1,2,3,4,5].map(k=>k/6*Math.PI*2),sin=Math.sin,cos=Math.cos,sed={d:[78,72],s:[78,72],apre:22,mezzo:1,y:.1,avanti:-.1};
 A['mezzo-movimento']=sei.map(f=>({...sed,busto:12+5*sin(f),bd:[58+4*sin(f),26,8],bs:[58+4*sin(f),26,8],su:.035*sin(f),beccheggio:-5*cos(f),rollio:3*sin(f+1)}));
 const br=[[20,80,16],[-45,95,30],[-80,80,50],[92,2,2],[58,10,-14],[26,70,14]],bu=[8,0,-12,22,30,10],tw=[0,-20,-38,30,40,6];
 A['mezzo-colpo']=br.map((b,k)=>({...sed,busto:bu[k],torce:tw[k],bd:b,bs:[58,30,8],beccheggio:[0,-3,-8,8,5,0][k]}));
 A['volo-movimento']=sei.map(f=>({su:.32+.05*sin(f),busto:24+5*sin(f),bd:[-14+14*sin(f),30,42+12*cos(f)],bs:[-14+14*sin(f),30,42+12*cos(f)],d:[-18+12*sin(f),40+8*cos(f)],s:[-2-12*sin(f),50-8*cos(f)]}));
 A['volo-colpo']=A['colpo-calcio'].map(o=>({...o,su:.3,s:[-14,48],palla:o.palla?[o.palla[0],o.palla[1]+.32,o.palla[2]]:null}));
 const ta={tavola:1,su:.18,y:.2,apre:16};
 A['nuvola-movimento']=sei.map(f=>({...ta,su:.18+.05*sin(f),busto:12+4*sin(f),d:[14+8*sin(f),34+14*sin(f)],s:[26+8*sin(f),42+14*sin(f)],y:.2-.03*sin(f),bd:[-20+8*sin(f),40,45+8*cos(f)],bs:[25-8*sin(f),40,40+8*cos(f)],beccheggio:4*sin(f),rollio:4*cos(f)}));
 A['nuvola-colpo']=[[[30,80,8],[30,80,8],8,0],[[-5,100,4],[30,120,-20],4,-24],[[-35,95,6],[10,130,-34],-6,-40],[[90,4,-12],[90,4,-12],20,0],[[92,2,-10],[92,2,-10],26,4],[[45,60,6],[45,60,6],10,0]].map(([a,b,q,w])=>({...ta,busto:q,torce:w,d:[14,34],s:[26,42],bd:a,bs:b}));
 const FE=[{y:-.12,busto:18,d:[48,85],s:[48,85],bd:[-40,30,20],bs:[-40,30,20]},{y:.02,su:.1,busto:0,d:[0,8],s:[0,8],bd:[120,40,30],bs:[120,40,30]},{su:.32,busto:-8,d:[20,75],s:[-10,60],apre:14,bd:[172,8,24],bs:[172,8,24]},{su:.34,busto:-4,d:[-12,65],s:[24,75],apre:14,bd:[172,20,34],bs:[165,8,12]},{su:.1,busto:4,d:[6,16],s:[6,16],apre:8,bd:[150,40,34],bs:[150,40,34]},{y:-.08,busto:10,d:[34,62],s:[34,62],apre:8,bd:[90,95,30],bs:[90,95,30]}];
 const KO=[{busto:-14,torce:10,d:[14,10],s:[-14,20],bd:[60,30,60],bs:[60,30,60]},{y:-.03,busto:-20,torce:16,d:[30,14],s:[-6,34],rollio:16,bd:[90,20,70],bs:[80,20,70]},{y:-.08,busto:-10,d:[40,50],s:[10,60],rollio:42,su:.02,bd:[110,20,50],bs:[60,20,70]},{busto:-4,d:[34,48],s:[14,40],rollio:72,su:.12,bd:[120,20,40],bs:[30,30,50]},{busto:0,d:[14,30],s:[4,22],rollio:90,su:.24,bd:[140,20,20],bs:[20,20,30]},{busto:4,d:[8,20],s:[2,14],rollio:90,su:.24,bd:[150,14,14],bs:[10,14,20]}];
 const righe=foglio==='esulta-cade'?[FE,KO].map(p=>[0,p]):[0,34,72,146,180].map(g=>[g,A[foglio]]);
 const F=document.createElement('canvas');F.width=c*6;F.height=c*righe.length;const x=F.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,F.width,F.height);x.imageSmoothingQuality='high';
 const [l,cy]=/volo|nuvola/.test(foglio)?[1.2,1.0]:foglio==='esulta-cade'?[1.3,1.0]:/mezzo/.test(foglio)?[1.15,.9]:[1.1,.86];const cam=new T.OrthographicCamera(-l,l,l,-l,.01,50);cam.position.set(0,cy+Math.sin(12*G)*10,Math.cos(12*G)*10);cam.lookAt(0,cy,0);
 righe.forEach(([g,p],ri)=>p.forEach((o,k)=>{posa(o);R.position.x=o.rollio>30?o.rollio/90*.85:0;R.rotation.y=g*G;r.render(s,cam);x.drawImage(r.domElement,k*c,ri*c,c,c);}));
 return F.toDataURL('image/png');};
