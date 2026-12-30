(function(){
'use strict';
const $=id=>document.getElementById(id);
const AV=window.ATLAS_V?'?v='+window.ATLAS_V:'';
const stage=$('stage'),hint=$('hint'),bar=$('bar');
function fail(msg){$('fail').hidden=false;if(msg)$('fail').textContent=msg;hint.hidden=true}
function store(k,v){try{if(v===undefined){const s=localStorage.getItem(k);return s?JSON.parse(s):null}localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}
if(!window.THREE||!THREE.OrbitControls){fail();return}
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){fail();return}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
stage.insertBefore(renderer.domElement,stage.firstChild);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(35,1,0.02,200);
const controls=new THREE.OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.dampingFactor=0.12;controls.minDistance=0.08;controls.maxDistance=45;controls.autoRotateSpeed=2.2;
const HOME=new THREE.Vector3(0,0.88,0);
controls.target.copy(HOME);camera.position.set(0,0.88,3.4);

/* ---------- слои ---------- */
const LAYERS=[
 {id:'skin',name:'Кожа',sys:['integumentary'],color:'#c9a184',on:false,z:-0.95,d:'Наружный покров тела: барьер, терморегуляция, осязание.'},
 {id:'muscle',name:'Мышцы',sys:['muscular'],color:'#a9483f',on:true,rad:0.26,d:'Скелетная мышца сокращается и через сухожилия приводит в движение кости, удерживает позу и вырабатывает тепло.'},
 {id:'conn',name:'Суставы и связки',sys:['connective','joints'],color:'#b9cfc6',on:true,rad:0.12,d:'Соединительная ткань: связки, сухожилия, суставные капсулы, мениски, хрящи. Скрепляет кости, стабилизирует суставы, распределяет нагрузку.'},
 {id:'fas',name:'Фасции',sys:['fascia'],color:'#ddd3bf',on:false,rad:0.3,d:'Фасции – соединительнотканные футляры и листки вокруг мышц: собственные фасции конечностей и туловища, межмышечные перегородки, удерживатели и влагалища сухожилий. Показаны полупрозрачными поверх мышц.'},
 {id:'bone',name:'Скелет',sys:['skeletal'],color:'#e4dabd',on:true,d:'Кости образуют опорный каркас тела, защищают органы и служат рычагами для мышц.'},
 {id:'attach',name:'Крепления мышц',sys:['attach'],color:'#d9534f',on:true,d:'Места начала (красные) и прикрепления (синие) мышц на костях. При раздвижении остаются на своей кости.'},
 {id:'heart',name:'Сердце',sys:['cardiac'],color:'#b5544d',on:true,z:0.5,d:'Четырёхкамерный мышечный насос. Клапаны направляют кровь по малому и большому кругам кровообращения.'},
 {id:'resp',name:'Дыхательная',sys:['respiratory'],color:'#c58f99',on:true,z:0.42,d:'Воздухоносные пути: гортань, трахея, бронхиальное дерево.'},
 {id:'dig',name:'Пищеварительная',sys:['digestive'],color:'#c0966c',on:true,z:0.42,d:'Пищеварительный тракт и железы: расщепление пищи, всасывание питательных веществ и воды.'},
 {id:'uro',name:'Мочеполовая',sys:['urinary','reproductive'],color:'#b57a60',on:true,z:0.42,d:'Почки фильтруют кровь; моча по мочеточникам попадает в мочевой пузырь. Переключатель «Анатомия» в панели слоёв показывает мужские или женские половые органы; женские органы малого таза и молочные железы – из открытого набора HuBMAP.'},
 {id:'endo',name:'Железы',sys:['endocrine'],color:'#b79a5e',on:true,z:0.42,d:'Эндокринные железы выделяют гормоны прямо в кровь и управляют обменом веществ, ростом, реакцией на стресс. Все железы тела собраны в области «Железы».'},
 {id:'lymph',name:'Лимфатическая',sys:['lymphatic','lymphnodes'],color:'#7fd08a',on:true,z:0.3,d:'Лимфатические узлы фильтруют лимфу и участвуют в иммунной защите; селезёнка и тимус – органы иммунной системы. Сосуды и протоки показаны схематично: поверхностные лежат на мышцах и идут вдоль подкожных вен, глубокие – вдоль крупных вен; в области «Лимфа» видно направление тока.'},
 {id:'art',name:'Артерии',sys:['arterial'],color:'#c8463c',on:true,z:-0.3,d:'Артерия несёт кровь от сердца к тканям, в малом круге – к лёгким.'},
 {id:'ven',name:'Вены',sys:['venous'],color:'#4f7fb0',on:true,z:-0.44,d:'Вена возвращает кровь к сердцу.'},
 {id:'brain',name:'Мозг',sys:['nervous'],color:'#dcb85f',on:true,z:-0.58,d:'Центральная нервная система: головной мозг с отделами, извилинами и желудочками и спинной мозг.'},
 {id:'nerves',name:'Нервы',sys:['nerves'],color:'#f3dc7a',on:true,z:-0.72,d:'Периферическая нервная система: черепные и спинномозговые нервы, сплетения, симпатический ствол.'},
 {id:'sens',name:'Глаз и ухо',sys:['sensory'],color:'#a9c7d1',on:true,z:0.18,d:'Органы чувств: глаз с оболочками, хрусталиком и сосудами сетчатки, слёзный аппарат, среднее и внутреннее ухо. Подробно – в области «Глаз».'}
];
const layerOfSys={};LAYERS.forEach(l=>l.sys.forEach(s=>layerOfSys[s]=l));
const layerById={};LAYERS.forEach(l=>layerById[l.id]=l);
const LDEF=LAYERS.filter(l=>l.on).map(l=>l.id);   // слои по умолчанию («Всё тело», «Сбросить»)

/* ---------- шейдеры: свойства каждой структуры лежат в текстурах 64×64 ---------- */
const TW=128,NT=TW*TW*4;
const offData=new Float32Array(NT),cenData=new Float32Array(NT),axData=new Float32Array(NT),flatData=new Float32Array(NT),colData=new Uint8Array(NT);
const fTex=d=>new THREE.DataTexture(d,TW,TW,THREE.RGBAFormat,THREE.FloatType);
const skData=new Float32Array(NT*2),tSk=new THREE.DataTexture(skData,TW,TW*2,THREE.RGBAFormat,THREE.FloatType);
/* опорные точки жёстких тел: строка 0 – точка и режим (1 кость, 2 ребро, 3 купол диафрагмы/органы, 5 грудина), строки 1–2 – параметры дыхания */
const rgData=new Float32Array(NT*3),tRg=new THREE.DataTexture(rgData,TW,TW*3,THREE.RGBAFormat,THREE.FloatType);
const tOff=fTex(offData),tCen=fTex(cenData),tAx=fTex(axData),tFlat=fTex(flatData),tCol=new THREE.DataTexture(colData,TW,TW,THREE.RGBAFormat,THREE.UnsignedByteType);
const U={uMin:{value:new THREE.Vector3()},uExt:{value:new THREE.Vector3(1,1,1)},uS1:{value:0},uS2:{value:0},tFlat:{value:tFlat},tOff:{value:tOff},tCol:{value:tCol},tCen:{value:tCen},tAx:{value:tAx},
 uInfl:{value:.0008},uInflN:{value:.0003},uFlowB:{value:0},uDim:{value:0},uTime:{value:0},uFlow:{value:0},uLive:{value:0},uBeat:{value:0},uBeatA:{value:0},uBreath:{value:0},uHeart:{value:new THREE.Vector3()},uBz:{value:0},uReal:{value:1},uClip:{value:new THREE.Vector4(0,1,0,0)},uClipOn:{value:0},uPupil:{value:.002},uIris:{value:new THREE.Vector3(.36,.52,.68)},
 tSk:{value:tSk},tRg:{value:tRg},tSp:{value:null},uWa:{value:Array.from({length:8},()=>new THREE.Vector4())},uWz:{value:[0,0,0,0,0,0,0,0]},uWb:{value:new Array(64).fill(1.2)},uWzv:{value:[new THREE.Vector4(),new THREE.Vector4()]},uWbv:{value:Array.from({length:16},()=>new THREE.Vector4(1.2,1.2,1.2,1.2))},uMove:{value:0},uLyr:{value:0},tEnv:{value:null},uTrI:{value:new THREE.Vector4(-9,-9,-9,-9)},uEv:{value:new THREE.Vector4()},uSk2:{value:0},uSk2K:{value:.3},uGW:{value:0},uKC:{value:1},uHC:{value:1},uBone:{value:Array.from({length:11},()=>new THREE.Matrix4())},uSc:{value:Array.from({length:6},()=>new THREE.Vector4())},uGH:{value:[new THREE.Vector3(),new THREE.Vector3()]},uEL:{value:[new THREE.Vector3(),new THREE.Vector3()]},uHA:{value:[new THREE.Vector3(0,-1,0),new THREE.Vector3(0,-1,0)]},uFA:{value:[new THREE.Vector3(0,-1,0),new THREE.Vector3(0,-1,0)]},uPa:{value:[new THREE.Vector3(),new THREE.Vector3()]},uPd:{value:[new THREE.Vector3(0,-1,0),new THREE.Vector3(0,-1,0)]},uPr:{value:new THREE.Vector2()},uTr:{value:new THREE.Vector4(0,0,.95,1.3)},uTz:{value:-.05},uLeg:{value:new THREE.Vector4()},uRoot:{value:new THREE.Matrix4()},uHd:{value:[new THREE.Vector4(),new THREE.Vector4()]},uWr:{value:[new THREE.Vector3(),new THREE.Vector3()]},uPn:{value:[new THREE.Vector3(1,0,0),new THREE.Vector3(1,0,0)]},uHg:{value:new THREE.Vector2(.083,.073)},uNk:{value:new THREE.Vector4()},uNy:{value:new THREE.Vector3(1.45,1.55,-.03)},uHip:{value:[new THREE.Vector3(),new THREE.Vector3()]},uKn:{value:[new THREE.Vector3(),new THREE.Vector3()]},uPatA:{value:[new THREE.Vector4(1,0,0,0),new THREE.Vector4(1,0,0,0)]},uPatB:{value:[new THREE.Vector4(.7,0,0,-1),new THREE.Vector4(.7,0,0,-1)]},uPatC:{value:[new THREE.Vector3(),new THREE.Vector3()]},uFm:{value:[new THREE.Vector3(0,-1,0),new THREE.Vector3(0,-1,0)]},uTw:{value:0},uEa:{value:[new THREE.Vector3(1,0,0),new THREE.Vector3(1,0,0)]},uTo:{value:[new THREE.Vector3(),new THREE.Vector3()]},uTa:{value:[new THREE.Vector3(0,-1,0),new THREE.Vector3(0,-1,0)]},uTf:{value:[new THREE.Vector3(0,0,1),new THREE.Vector3(0,0,1)]},uFg:{value:Array.from({length:8},(_,i)=>new THREE.Vector4((i%4)*.02,.08,.12,.14))},uTh:{value:[new THREE.Vector4(.045,.073,.011,0),new THREE.Vector4(.045,.073,.011,0)]},uFd:{value:new THREE.Vector2(.008,.008)},uFgD:{value:Array.from({length:8},()=>new THREE.Vector3(.008,.008,.008))},uTj:{value:Array.from({length:10},(_,i)=>new THREE.Vector3(.05+(i%5)*.018,.018,.08))},uTs:{value:.55},uToe:{value:new THREE.Vector2()},uMt:{value:[new THREE.Vector4(.1,.089,.155,.05),new THREE.Vector4(-.1,.089,-.155,.05)]},uMy:{value:.004},uNf:{value:[new THREE.Vector3(0,0,1),new THREE.Vector3(0,0,1)]},uPv:{value:new THREE.Vector2()},uHab:{value:new THREE.Vector4()},uKv:{value:new THREE.Vector2()},uKs:{value:new THREE.Vector2()},uFev:{value:new THREE.Vector2()},uBr:{value:new THREE.Vector2()},uBrS:{value:new THREE.Vector3()},uStU:{value:58.1},uBrY:{value:1.44},uPy:{value:new THREE.Vector2(1.0,1.16)},uAnk:{value:new THREE.Vector2()},uAk:{value:[new THREE.Vector3(0,.06,0),new THREE.Vector3(0,.06,0)]},uA1:{value:[new THREE.Vector3(.874,-.139,-.465),new THREE.Vector3(.874,.139,.465)]},uA2:{value:[new THREE.Vector3(-.078,.669,.739),new THREE.Vector3(.078,.669,.739)]},uSt:{value:[new THREE.Vector3(),new THREE.Vector3()]},uArch:{value:new THREE.Vector2()},uClr:{value:new THREE.Vector2()},uCll:{value:new THREE.Vector2(.15,.15)},uClc:{value:Array.from({length:8},()=>new THREE.Vector4(0,9,0,0))},uPlI:{value:new THREE.Vector3(-9,-9,-9)},uCla:{value:[new THREE.Vector3(1,0,0),new THREE.Vector3(-1,0,0)]},uClp:{value:[new THREE.Vector3(),new THREE.Vector3()]}};
const VS=`attribute float pid;attribute vec4 skw;attribute float fz,lyr;attribute vec4 tw;uniform sampler2D tEnv;uniform vec4 uTrI,uEv;uniform float uLyr,uSk2,uSk2K,uGW,uKC,uHC;uniform vec3 uMin,uExt,uHeart;uniform float uS1,uS2,uLive,uBeat,uBeatA,uBreath,uBz,uInfl,uInflN,uPupil,uGP,uMove,uTz;uniform sampler2D tSk;uniform mat4 uBone[11];uniform vec3 uGH[2],uEL[2],uHA[2],uFA[2],uHip[2],uKn[2],uFm[2],uNy;uniform vec4 uTr,uLeg,uNk,uHd[2];uniform vec3 uEa[2],uNf[2],uTo[2],uTa[2],uTf[2];uniform vec4 uFg[8],uTh[2];uniform vec3 uFgD[8],uTj[10];uniform float uTs;uniform vec2 uFd,uToe;uniform vec4 uMt[2],uPatA[2],uPatB[2];uniform vec3 uPatC[2];uniform float uTw,uMy;uniform vec2 uPv,uPy,uAnk,uKv,uFev,uBr,uKs;uniform vec3 uBrS;uniform float uStU,uBrY;uniform vec4 uHab;uniform vec3 uAk[2],uA1[2],uA2[2],uSt[2],uCla[2],uClp[2];uniform vec4 uClc[8];uniform vec3 uPlI;uniform vec2 uArch,uClr,uCll;uniform mat4 uRoot;uniform vec3 uWr[2],uPn[2],uPa[2],uPd[2];uniform vec2 uHg;uniform vec2 uPr;uniform sampler2D tOff,tCol,tCen,tAx,tFlat,tRg,tSp;uniform vec4 uWa[8],uSc[6];uniform vec4 uWzv[2],uWbv[16];
float wbAt(int k){int q=k/4;vec4 v=uWbv[q];int c=k-q*4;return c==0?v.x:c==1?v.y:c==2?v.z:v.w;}
float wzAt(int k){vec4 v=k<4?uWzv[0]:uWzv[1];int c=k<4?k:k-4;return c==0?v.x:c==1?v.y:c==2?v.z:v.w;}
varying vec3 vN,vV,vW,vO,vA,vL;varying vec4 vC;varying float vP,vT,vK,vF;
vec4 m2q(mat4 m){float t=m[0][0]+m[1][1]+m[2][2],s;vec4 q;
 if(t>0.){s=sqrt(t+1.)*2.;q=vec4((m[1][2]-m[2][1])/s,(m[2][0]-m[0][2])/s,(m[0][1]-m[1][0])/s,.25*s);}
 else if(m[0][0]>m[1][1]&&m[0][0]>m[2][2]){s=sqrt(1.+m[0][0]-m[1][1]-m[2][2])*2.;q=vec4(.25*s,(m[1][0]+m[0][1])/s,(m[2][0]+m[0][2])/s,(m[1][2]-m[2][1])/s);}
 else if(m[1][1]>m[2][2]){s=sqrt(1.+m[1][1]-m[0][0]-m[2][2])*2.;q=vec4((m[1][0]+m[0][1])/s,.25*s,(m[2][1]+m[1][2])/s,(m[2][0]-m[0][2])/s);}
 else{s=sqrt(1.+m[2][2]-m[0][0]-m[1][1])*2.;q=vec4((m[2][0]+m[0][2])/s,(m[2][1]+m[1][2])/s,.25*s,(m[0][1]-m[1][0])/s);}return q;}
vec4 qmul(vec4 a,vec4 b){return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz),a.w*b.w-dot(a.xyz,b.xyz));}
void dqAdd(inout vec4 R,inout vec4 D,mat4 m,float w){if(w<1e-4)return;vec4 q=m2q(m);if(dot(q,R)<0.)q=-q;R+=q*w;D+=qmul(vec4(m[3].xyz,0.),q)*(.5*w);}
vec3 rbr(vec3 om,vec3 r,float k){float l=length(om),a=l*k;if(abs(a)<1e-6)return vec3(0.);vec3 ax=om/l;float c=cos(a),s=sin(a);return r*(c-1.)+cross(ax,r)*s+ax*dot(ax,r)*(1.-c);}
void rotP(inout vec3 p,inout vec3 n,vec3 pv,vec3 ax,float a){float c=cos(a),q=sin(a);vec3 r=p-pv;p=pv+r*c+cross(ax,r)*q+ax*dot(ax,r)*(1.-c);n=n*c+cross(ax,n)*q+ax*dot(ax,n)*(1.-c);}
float brTop(float tu,float z){float yl=.8+tu*.01;if(yl<uBrY-.005)return 1.;float L=1.-smoothstep(uBrY+.005,uBrY+.06,yl),Sh=1.-smoothstep(uBrY-.005,uBrY+.012,yl);return mix(1.,Sh/max(L,1e-3),1.-smoothstep(.018,.04,z-uNy.z));}
float stN(vec3 v){float k=smoothstep(1.372,1.39,v.y);return(1.-smoothstep(mix(.025,.016,k),mix(.045,.023,k),abs(v.x)))*smoothstep(1.215,1.245,v.y)*(1.-smoothstep(1.405,1.435,v.y))*smoothstep(-.03,-.012,v.z-(.101-.497*(v.y-1.246)));}
/* ключица и точка ткани v (в покое): ta – место вдоль оси кости, dm – расстояние до поверхности кости, e – вектор от средней линии в том же поперечном слое, cf – точка кости, с которой ткань переносится (у кости – тот же слой, дальше – точка кости под ней по ширине тела) */
void clvSl(vec3 v,int cI,out float ta,out float dm,out vec3 e,out vec3 cf){vec3 ax=uCla[cI],c0=uClp[cI];ta=dot(v-c0,ax);float sx=cI==0?1.:-1.;vec4 a0=uClc[0],a7=uClc[7];a0.x*=sx;a7.x*=sx;float t0=dot(a0.xyz-c0,ax),t7=dot(a7.xyz-c0,ax),u=clamp((ta-t0)/(t7-t0)*7.,0.,6.999);int j=int(u);vec4 a=uClc[j],b=uClc[j+1];a.x*=sx;b.x*=sx;vec4 cc=mix(a,b,u-float(j));cf=cc.xyz;e=v-cf;dm=length(e)-cc.w;
 float bf=smoothstep(.01,.04,dm);if(bf>0.){u=clamp((mix(ta,(abs(v.x)-abs(c0.x))/max(abs(ax.x),.3),bf)-t0)/(t7-t0)*7.,0.,6.999);j=int(u);a=uClc[j];b=uClc[j+1];a.x*=sx;b.x*=sx;cf=mix(a.xyz,b.xyz,u-float(j));}}
/* вес тканей у ключицы: wd=1 – подкожная мышца шеи и кожа (широкая зона), 0 – остальные; ks – сторона (1 к коже, 0 в глубину), we – выход у концов кости и у средней линии тела */
float clvW(vec3 v,int cI,float wd,out float dm,out vec3 e,out vec3 cp,out float we,out float ks){vec3 ax=uCla[cI],c0=uClp[cI],qc=v-c0;float ta=dot(qc,ax),cL=cI==0?uCll.x:uCll.y;we=smoothstep(-.008,.004,ta)*(1.-smoothstep(cL-.008,cL+.004,ta))*smoothstep(.004,wd>.5?.045:.022,abs(v.x));dm=1e9;e=vec3(0.,1.,0.);cp=c0;ks=0.;vec3 qr=qc-ax*ta;if(we<=0.||dot(qr,qr)>(wd>.5?.0196:.0025))return 0.;
 float t2;clvSl(v,cI,t2,dm,e,cp);vec3 eh=e/max(length(e),1e-5);ks=1.-smoothstep(.1,.7,dot(eh,vec3(0.,-.5,-.866)));return we*(1.-smoothstep(mix(.005,.012,ks*wd),mix(.016,mix(.05,.11,smoothstep(0.,.7,eh.y)),ks*wd),dm));}
/* мышцы и фасции с привязкой к костям при повороте ключицы вокруг оси: сдвиг вместе со средней линией кости и перекат вплотную к кости */
void clvRot(inout vec3 p,inout vec3 n,vec3 v){int cI=v.x*uGH[0].x>0.?0:1;float ca=cI==0?uClr.x:uClr.y;if(abs(ca)<1e-4)return;float dm,we,ks;vec3 e,cp;float wt=clvW(v,cI,0.,dm,e,cp,we,ks);if(wt<=0.)return;
 vec3 ax=uCla[cI],rc=cp-uClp[cI];float cs=cos(ca),sn=sin(ca);vec3 dc=(rc*(cs-1.)+cross(ax,rc)*sn+ax*dot(ax,rc)*(1.-cs))*wt;p+=dc;float wr=we*(1.-smoothstep(.005,.012,dm));if(wr>0.)rotP(p,n,cp+dc,ax,ca*wr);}
/* ткани без привязки: рядом с ключицей идут за ней; ответ – вес ключицы */
float clvFol(inout vec3 p,inout vec3 n,vec3 v,float wd){int cI=v.x*uGH[0].x>0.?0:1;float dm,we,ks;vec3 e,cp;float wt=clvW(v,cI,wd,dm,e,cp,we,ks);if(wt<=0.)return 0.;vec3 q=p,nq=n,cq=cp;float ca=cI==0?uClr.x:uClr.y;
 if(abs(ca)>1e-4){vec3 ax=uCla[cI],rc=cp-uClp[cI];float cs=cos(ca),sn=sin(ca);vec3 dc=rc*(cs-1.)+cross(ax,rc)*sn+ax*dot(ax,rc)*(1.-cs);q+=dc;cq+=dc;float wr=smoothstep(.2,.7,dot(e/max(length(e),1e-5),vec3(0.,-.316,-.949)))*(1.-smoothstep(.005,.012,dm));if(wr>0.)rotP(q,nq,cq,ax,ca*wr);
  vec3 er=e-ax*dot(e,ax);float le=length(er);if(le>1e-5)q+=er/le*(.004*ks*min(1.,abs(sn)*2.)*(1.-smoothstep(.004,.02,dm)));}
 float wn=1.-smoothstep(.004,.02,dm);vec3 o=q-cq,cw,ro,rn;if(cI==0){cw=(uBone[1]*vec4(cq,1.)).xyz;ro=(uBone[1]*vec4(o,0.)).xyz;rn=(uBone[1]*vec4(nq,0.)).xyz;}else{cw=(uBone[6]*vec4(cq,1.)).xyz;ro=(uBone[6]*vec4(o,0.)).xyz;rn=(uBone[6]*vec4(nq,0.)).xyz;}
 p=mix(p,cw+mix(o,ro,wn),wt);n=normalize(mix(n,mix(nq,rn,wn),wt));return wt;}
/* мышца с привязкой к ключице (грудино-ключично-сосцевидная, подключичная): у кости – жёстко с ней, брюшко – переносится вместе с точкой кости под ним */
vec3 clvCar(vec3 p,vec3 v,int cI,mat4 mB){float ta,dm;vec3 e,cf;clvSl(v,cI,ta,dm,e,cf);vec3 o=p-cf;return(mB*vec4(cf,1.)).xyz+mix(o,(mB*vec4(o,0.)).xyz,1.-smoothstep(.004,.02,dm));}
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float zaxY(float y){float u=clamp((y-.95)/.08,0.,6.999);int j=int(u);return mix(wzAt(j),wzAt(j+1),u-float(j));}
/* уровень позвоночника для точки грудной клетки: мягкие ткани у ребра идут вместе с позвонком, к которому ребро крепится */
/* нижний край грудной клетки (таблица по |x| и выносу вперёд): ниже него на 10 см ткани плавно перестают следовать за уровнем рёбер */
float ybt(float ax,float dz){float u=clamp(ax/.03,0.,6.999),v=clamp((dz+.1)/.04,0.,6.999);int i=int(u),j=int(v);float fu=u-float(i),fv=v-float(j);return mix(mix(wbAt(i*8+j),wbAt((i+1)*8+j),fu),mix(wbAt(i*8+j+1),wbAt((i+1)*8+j+1),fu),fv);}
float wpY(vec3 p){float y=p.y,ax=abs(p.x);if(y<.98||y>1.5||ax>.22)return y;float u=clamp((y-.95)/.08,0.,6.999);int j=int(u);float f=u-float(j);vec4 A=mix(uWa[j],uWa[j+1],f);float zx=mix(wzAt(j),wzAt(j+1),f),yb=ybt(ax,p.z-zx),m=smoothstep(yb-.1,yb+.005,y)*(1.-smoothstep(1.44,1.5,y))*(1.-smoothstep(.17,.22,ax));return y+m*(A.x*clamp(p.z-zx,0.,A.z)+A.y*clamp(ax-.02,0.,A.w));}
/* уровень шеи: лицо, челюсть и ткани под подбородком идут вместе с головой */
float nkY(vec3 p){return p.y+max(0.,uNy.y-p.y)*smoothstep(1.462,1.497,p.y)*smoothstep(.055,.085,p.z-uNy.z);}
vec4 spT(float r,float j){return texture2D(tSp,vec2((j+.5)/128.,(r+.5)/8.));}
vec2 rYZ(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(v.x*c-v.y*s,v.x*s+v.y*c);}
/* надколенник: q – точка после сгибания в тазобедренном суставе, k2 и hp – центры колена и бедра, th – сгибание колена, hf – сгибание бедра.
   Центр кости обходит ось колена (угол al) и подтягивается к ней (dl) – так связка надколенника сохраняет длину, а кость остаётся на мыщелках; сама кость наклоняется меньше (be) */
vec2 patYZ(vec2 q,vec2 k2,vec2 hp,int j,float th,float hf,out float be){vec4 A=uPatA[j],Bq=uPatB[j];vec2 ch=hp+rYZ(uPatC[j].yz-hp,hf);float al=th*(A.x+A.y*th),dl=th*(A.z+A.w*th);be=th*(Bq.x+Bq.y*th);return k2+rYZ(ch-k2,al)+rYZ(Bq.zw,hf+al)*dl+rYZ(q-ch,be);}
float spU(float y){return clamp((y-.8)/.01,0.,126.999);}
void spAt(float r,float u,out vec4 q,out vec4 s){float j=floor(u),f=u-j;q=normalize(mix(spT(r,j),spT(r,j+1.),f));s=mix(spT(r+1.,j),spT(r+1.,j+1.),f);}
float envZ(vec2 q){float u=clamp(abs(q.x)/uEv.x,0.,uEv.z-1.001),v=clamp((q.y-uEv.y)/.01,0.,uEv.w-1.001),i=floor(u),j=floor(v);vec2 s=1./uEv.zw;u-=i;v-=j;return mix(mix(texture2D(tEnv,(vec2(i,j)+.5)*s).x,texture2D(tEnv,(vec2(i+1.,j)+.5)*s).x,u),mix(texture2D(tEnv,(vec2(i,j+1.)+.5)*s).x,texture2D(tEnv,(vec2(i+1.,j+1.)+.5)*s).x,u),v);}
void main(){vec2 uv=vec2((mod(pid,128.)+.5)/128.,(floor(pid/128.)+.5)/128.);
vec4 o=texture2D(tOff,uv);vC=texture2D(tCol,uv);vec4 cn=texture2D(tCen,uv);vA=texture2D(tAx,uv).xyz;vK=o.w;vP=pid;
vec3 p=position/65535.*uExt+uMin;vO=p;vL=p-cn.xyz;vec3 n0=normal;
if(abs(o.w-21.)<.5){vec3 ia=normalize(vA);float ih=dot(vL,ia);vec3 iq=vL-ia*ih;float ir=length(iq);float r2=.0061-(.0061-ir)*(.0061-uPupil)/.0041;p=cn.xyz+ia*ih+iq*(r2/max(ir,1e-5));}
vF=dot(p-cn.xyz,vA)/.045;if(abs(o.w-13.)<.5||abs(o.w-16.)<.5)p+=normalize(normal)*uInfl;if(abs(o.w-19.)<.5)p+=normalize(normal)*uInflN;vT=dot(p-cn.xyz,vA)/max(cn.w,.001);
if(uLive>.5){if(abs(o.w-5.)<.5)p=uHeart+(p-uHeart)*(1.+.05*uBeat);if(abs(o.w-6.)<.5)p=uHeart+(p-uHeart)*(1.+.05*uBeatA);
if(o.w>10.5&&o.w<19.5)p+=vec3(0.,.0035,.009)*uBreath*clamp((p.z-uBz)/.16,0.,1.);}
if(uMove>.5){vec4 s1=texture2D(tSk,vec2(uv.x,uv.y*.5));float yq=vO.y,wL=0.,wA=0.,wG=0.,cMd=0.,cBB=0.;int cJ=0;
 /* кость – жёсткое тело: все веса считаются в одной опорной точке кости, поэтому вся кость получает одно и то же движение */
 vec4 rg0=texture2D(tRg,vec2(uv.x,uv.y/3.)),rg1=texture2D(tRg,vec2(uv.x,(uv.y+1.)/3.)),rg2=texture2D(tRg,vec2(uv.x,(uv.y+2.)/3.));float rgM=rg0.w;bool rig=rgM>.5&&rgM<2.5||rgM>4.5&&rgM<6.5||rgM>7.5;vec3 rp=rg0.xyz,pw=rig?rp:p;
 if(s1.w>.5){float code=s1.w,sd=floor(code/1000.+.001);code-=sd*1000.;float md=floor(code/100.+.001);code-=md*100.;float bA=floor(code/10.+.001),bB=code-bA*10.,so=sd>1.5?5.:0.;
  int iA=int(bA>.5?bA+so+.1:.1),iB=int(bB>.5?bB+so+.1:.1);int sJ=sd>1.5?1:0;cMd=md;cBB=bB;cJ=sJ;float pr=sd>1.5?uPr.y:uPr.x;if(md>1.5&&md<3.5)yq=9.;
  /* режим 5 – сосуды, нервы и лимфа руки: та же цепочка, что у мышц руки (плечо, локоть, предплечье, кисть), но ближний конец остаётся с туловищем, и уровень туловища и дыхание переходят по весу плеча – без разрыва со стволами на груди и шее */bool v5=abs(md-5.)<.5,tv=tw.w>0.;float tz=tw.z*1.0039370,th1=tv?(tw.w*255.-1.)/254.:1.;
  if(md>1.5&&md<3.5||v5){vec4 hd=uHd[sJ];if(abs(hd.x)+abs(hd.y)+hd.z>1e-4){vec3 hf=uFA[sJ],wr=uWr[sJ],pn=uPn[sJ];float ht=dot(pw-wr,hf);
   if(ht>-.012){vec3 hx=normalize(cross(hf,pn));float hs=ht-uHg.x;
    if(hd.z>1e-3){vec3 to=uTo[sJ],ta=uTa[sJ],tq=pw-to;vec4 th=uTh[sJ];float ts=dot(tq,ta),wt=(1.-smoothstep(th.z*1.6,th.z*2.6,length(tq-ta*ts)))*smoothstep(-.014,.004,ts);if(tv&&md<2.5)wt=max(wt,(tz*2.-1.)*smoothstep(-.014,.004,ts));
     if(wt>1e-3){float c=hd.z/4.3*wt;vec3 tx=normalize(cross(ta,uTf[sJ]));rotP(p,n0,to+ta*th.y,tx,c*.9*smoothstep(th.y-.006,th.y+.006,ts));rotP(p,n0,to+ta*th.x,tx,c*.6*smoothstep(th.x-.006,th.x+.006,ts));rotP(p,n0,to,tx,c*.8*smoothstep(-.012,.008,ts));}
     float cf=hd.z*(1.-wt);if(hs>-.03&&cf>1e-3){float fu=dot(pw-wr,hx),dn=sJ==0?uFd.x:uFd.y;vec4 f0=sJ==0?uFg[0]:uFg[4],f1=sJ==0?uFg[1]:uFg[5],f2=sJ==0?uFg[2]:uFg[6],f3=sJ==0?uFg[3]:uFg[7];
      int fo=sJ==0?0:4;vec3 J,dd;if(fu<f1.x){float e=clamp((fu-f0.x)/(f1.x-f0.x),0.,1.);J=mix(f0.yzw,f1.yzw,e);dd=mix(uFgD[fo],uFgD[fo+1],e);}else if(fu<f2.x){float e=(fu-f1.x)/(f2.x-f1.x);J=mix(f1.yzw,f2.yzw,e);dd=mix(uFgD[fo+1],uFgD[fo+2],e);}else{float e=clamp((fu-f2.x)/(f3.x-f2.x),0.,1.);J=mix(f2.yzw,f3.yzw,e);dd=mix(uFgD[fo+2],uFgD[fo+3],e);}
      /* фаланги пальцев поворачиваются вокруг центров своих суставов (найдены по костям) */if(abs(rgM-9.)<.5){J=rg1.xyz;dd=vec3(rg1.w,rg2.x,rg2.y);}
      rotP(p,n0,wr+pn*dd.z+hf*J.z,hx,cf*.24*smoothstep(J.z-.007,J.z+.007,ht));rotP(p,n0,wr+pn*dd.y+hf*J.y,hx,cf*.4*smoothstep(J.y-.007,J.y+.007,ht));rotP(p,n0,wr+pn*dd.x+hf*J.x,hx,cf*.36*smoothstep(J.x-.009,J.x+.009,ht));}}
    float ww=smoothstep(-.012,.014,ht);vec3 r=p-wr;float a2=hd.y*ww,c2=cos(a2),s2b=sin(a2);r=r*c2+cross(pn,r)*s2b+pn*dot(pn,r)*(1.-c2);n0=n0*c2+cross(pn,n0)*s2b+pn*dot(pn,n0)*(1.-c2);
    float a1=hd.x*ww,c1=cos(a1),q1=sin(a1);r=r*c1+cross(hx,r)*q1+hx*dot(hx,r)*(1.-c1);n0=n0*c1+cross(hx,n0)*q1+hx*dot(hx,n0)*(1.-c1);p=wr+r;}}}
  if(abs(pr)>1e-4&&(md>1.5&&md<2.5||v5||md>2.5&&bA>3.5)){vec3 fa=uPd[sJ],e0=uPa[sJ];float sl=dot(p-e0,fa),wq=md>2.5&&!v5?(bA>4.5||bB>4.5?1.:0.):tv?tw.x:smoothstep(.03,.235,sl),an=pr*wq,ca=cos(an),sa=sin(an),sq=sin(3.14159265*wq)*sin(pr*.5);vec3 r=(p-e0-fa*sl)*(1.-.3*sq*sq);p=e0+fa*sl+r*ca+cross(fa,r)*sa;n0=n0*ca+cross(fa,n0)*sa+fa*dot(fa,n0)*(1.-ca);}
  if((uClr.x!=0.||uClr.y!=0.)&&md<2.5)clvRot(p,n0,vO);
  vec4 P4=vec4(p,1.),N4=vec4(n0,0.);
  /* новая кожа (тест): у точки до четырёх костей – корпус, ключица, лопатка, плечо; смешиваются повороты (двойные кватернионы), а не положения */
  if(uSk2>.5&&skw.w<.499){int o2=vO.x*uGH[0].x>0.?0:5;vec4 R=vec4(0.,0.,0.,1e-6),D=vec4(0.);mat4 m0=uBone[0];
   float wH=skw.w/.49;/* после округления сумма весов не равна 1 – без деления вся мышца сдвигалась к началу координат на миллиметры и мялась */vec4 kw=vec4(skw.xyz,wH);kw/=max(kw.x+kw.y+kw.z+kw.w,1e-4);{float wn=stN(vO);if(wn>0.)kw=mix(kw,vec4(1.,0.,0.,0.),wn);}wH=kw.w;wG=1.-kw.x;R=m2q(m0)*kw.x;D=qmul(vec4(m0[3].xyz,0.),m2q(m0))*(.5*kw.x);dqAdd(R,D,uBone[1+o2],kw.y);dqAdd(R,D,uBone[2+o2],kw.z);dqAdd(R,D,uBone[3+o2],wH);
   float kD=md<1.5&&bA<1.5&&bB>2.5?uSk2K:1.;vec3 pL=(m0*P4).xyz*kw.x+(uBone[1+o2]*P4).xyz*kw.y+(uBone[2+o2]*P4).xyz*kw.z+(uBone[3+o2]*P4).xyz*wH;
   float L=length(R);R/=L;D/=L;vec3 t=2.*(R.w*D.xyz-D.w*R.xyz+cross(R.xyz,D.xyz));p=mix(pL,p+2.*cross(R.xyz,cross(R.xyz,p)+R.w*p)+t,kD);n0=n0+2.*cross(R.xyz,cross(R.xyz,n0)+R.w*n0);
   if(uEv.x>0.&&(pid>uTrI.x&&pid<uTrI.y||pid>uTrI.z&&pid<uTrI.w))p.z=min(p.z,envZ(p.xy)-min(envZ(vO.xy)-vO.z,.006));}
  else if(md<1.5){vec4 s2=texture2D(tSk,vec2(uv.x,uv.y*.5+.5));float w=smoothstep(.12,.92,dot(p-s1.xyz,s2.xyz)/max(s2.w,1e-4));if(bA<.5)w*=1.-stN(vO);else if(bB<.5)w=mix(w,1.,stN(vO));wG=(bA>.5?1.-w:0.)+(bB>.5?w:0.);
   mat4 mB=uBone[iB];vec3 pB=bA<.5&&bB>.5&&bB<1.5?clvCar(P4.xyz,vO,sJ,mB):(mB*P4).xyz;p=mix((uBone[iA]*P4).xyz,pB,w);n0=mix((uBone[iA]*N4).xyz,(mB*N4).xyz,w);}
  else if(md<2.5||v5){int sI=sd>1.5?1:0;vec3 ha=uHA[sI],el=uEL[sI],ea=uEa[sI];float fx=uHd[sI].w;vec3 qg=p-uGH[sI];float dq=dot(qg,ha),rr=length(qg-ha*dq);mat4 bS=uBone[iA],bH=uBone[int(3.1+so)];float trH=dot(bS[0].xyz,bH[0].xyz)+dot(bS[1].xyz,bH[1].xyz)+dot(bS[2].xyz,bH[2].xyz),angH=acos(clamp((trH-1.)*.5,-1.,1.)),WH=max(.035,.5*(v5?min(rr,.06):rr)*angH),tA=0.,tB=0.;
   if(tv&&th1<.9){vec4 qS=m2q(bS),qr=qmul(vec4(-qS.xyz,qS.w),m2q(bH));float qd=dot(qr.xyz,ha),tt=2.*atan(qd,qr.w);if(tt>3.14159265)tt-=6.2831853;if(tt<-3.14159265)tt+=6.2831853;float qn=sqrt(qd*qd+qr.w*qr.w);tt*=smoothstep(.2,.5,qn);angH=mix(angH,2.*acos(clamp(qn,0.,1.)),smoothstep(.2,.5,qn));WH=max(.035,.5*(v5?min(rr,.06):rr)*angH);tA=tt*smoothstep(-.02,.13,dq);tB=tt;}
  /* мышцы вокруг плечевого сустава: чем выше поднята рука и дальше точка от оси плеча, тем шире переход – иначе задняя дельтовидная рвётся */float w1=bA>2.5?1.:smoothstep(-WH,WH,dq),ws=0.;if(v5){/* с внутренней стороны плеча (к грудной стенке) переход к туловищу ближе к оси: грудная стенка рядом с опущенной рукой остаётся с туловищем */float cm=smoothstep(.3,.8,dot(qg-ha*dq,vec3(sI==0?-1.:1.,0.,0.))/max(rr,1e-4))*(1.-smoothstep(.15,.22,dq));w1*=1.-smoothstep(mix(.055,.04,cm),mix(.08,.055,cm),rr)*(1.-smoothstep(.28,.36,dq));/* у сосудов подмышки вес плеча не больше, чем у окружающих тканей (fz) */w1=min(w1,fz);
   /* у лопатки (слой толщиной ~4 см по обе стороны от её плоскости) сосуды идут вместе с лопаткой */vec4 scA=uSc[sI*3],scB=uSc[sI*3+1],scC=uSc[sI*3+2];vec3 qs=p-scA.xyz;float dn=abs(dot(qs,scB.xyz)),re=length(vec2(dot(qs,scC.xyz)/scA.w,dot(qs,cross(scB.xyz,scC.xyz))/scB.w));ws=(1.-smoothstep(.035,.06,dn))*(1.-smoothstep(1.,1.25,re));wA=bA>1.5?1.:max(w1,ws);}w1*=1.-tw.y;float We=max(.03,.95*abs(dot(p-el,uNf[sI]))*abs(fx)),w2=smoothstep(-We,We,dot(p-el,ha));if(tv)w2=tz<.5?w2*tz*2.:mix(w2,1.,tz*2.-1.);w2=max(w2,smoothstep(.06,.13,dot(vO-el,ha)));int iH=int(3.1+so);
   float ae=fx*w2,ce=cos(ae),se=sin(ae);vec3 r=p-el;vec4 Pe=vec4(el+r*ce+cross(ea,r)*se+ea*dot(ea,r)*(1.-ce),1.),Ne=vec4(n0*ce+cross(ea,n0)*se+ea*dot(ea,n0)*(1.-ce),0.);
   tA*=v5?w1:1.-tw.y;tB=tA-tB;if(tA!=tB){{float sq=sin(3.14159265*tA/(tA-tB))*sin(.5*(tA-tB));vec3 g=uGH[sI];float h=dot(P4.xyz-g,ha),k=1.-.55*sq*sq;P4.xyz=g+ha*h+(P4.xyz-g-ha*h)*k;h=dot(Pe.xyz-g,ha);Pe.xyz=g+ha*h+(Pe.xyz-g-ha*h)*k;}rotP(P4.xyz,N4.xyz,uGH[sI],ha,tA);rotP(Pe.xyz,Ne.xyz,uGH[sI],ha,tB);}
   vec3 pP=(uBone[iA]*P4).xyz,nP=(uBone[iA]*N4).xyz;if(ws>0.){mat4 bL=uBone[int(2.1+so)];pP=mix(pP,(bL*P4).xyz,ws);nP=mix(nP,(bL*N4).xyz,ws);}
   p=pP*(1.-w1)+(uBone[iH]*Pe).xyz*w1;n0=nP*(1.-w1)+(uBone[iH]*Ne).xyz*w1;/* поверхностные вены плеча (код дельтовидной): у места впадения (fz) плавно переходят к туловищу – стык не рвётся */if(!v5&&fz<.999){p=mix(P4.xyz,p,fz);n0=mix(N4.xyz,n0,fz);yq=vO.y;wA=fz;}}
  else if(md<3.5){if(bA>.5&&bA<1.5&&bB<1.5){float ca=sd>1.5?uClr.y:uClr.x;if(abs(ca)>1e-4){vec3 pp=P4.xyz,nn=N4.xyz;rotP(pp,nn,uClp[sJ],uCla[sJ],ca);P4.xyz=pp;N4.xyz=nn;}}p=(uBone[iA]*P4).xyz;n0=(uBone[iA]*N4).xyz;}
  else{vec3 hp=uHip[sJ],kn=uKn[sJ],fm=uFm[sJ];vec2 lg=sd>1.5?uLeg.zw:uLeg.xy;float rh=lg.x-uPv.x-uPv.y,W1=max(.05,.7*(pw.z<hp.z?min(length(pw.yz-hp.yz),abs(pw.z-hp.z)+uGW):abs(pw.z-hp.z))*abs(rh)),W2=max(.04,(pw.z>kn.z?1.15:.7)*abs(kn.z-pw.z)*abs(lg.y)),w1=bB>.5?1.:smoothstep(-W1,W1,dot(pw-hp,fm)),w2=bB>1.5?1.:bB>.5?0.:smoothstep(-W2,W2,dot(pw-kn,fm)),w3=bB>2.5?1.:bB>.5?0.:1.-smoothstep(uAk[sJ].y-.015,uAk[sJ].y+.03,pw.y);w1=min(w1,fz);if(tv)w1=max(tz,min(w1,th1));wL=w1;
   {float ad=sd>1.5?uArch.y:uArch.x;if(ad>1e-5&&w3>0.){vec3 ak=uAk[sJ];float zf=pw.z-ak.z,xm=(pw.x-ak.x)*(sd>1.5?-1.:1.);p.y-=ad*w3*smoothstep(-.045,.04,zf)*(1.-smoothstep(.045,.125,zf))*mix(1.,.3,smoothstep(-.02,.03,xm))*(1.-smoothstep(ak.y-.02,ak.y-.005,pw.y));}}
   /* отведение и поворот бедра: ширина перехода зависит от удаления от оси бедра, иначе ягодичные и напрягатель фасции рвутся у вертела */vec2 hb0=sd>1.5?uHab.zw:uHab.xy;vec3 rq=pw-hp;float hd=dot(rq,fm),rp=length(rq-fm*hd),WX=max(W1,.7*rp*max(abs(hb0.x),abs(hb0.y))),w1x=min(bB>.5?1.:smoothstep(-WX,WX,hd),fz);if(tv)w1x=max(tz,min(w1x,th1));
   float te=sd>1.5?uToe.y:uToe.x;if(abs(te)>1e-4&&w3>0.){/* пальцы стопы развёрнуты наружу: номер пальца определяется поперёк их общего направления */int to=sJ*5;float ax=abs(pw.x)-uTs*pw.z;vec3 t0=uTj[to],t1=uTj[to+1],t2=uTj[to+2],t3=uTj[to+3],t4=uTj[to+4];vec2 tj=ax<t1.x?mix(t0.yz,t1.yz,clamp((ax-t0.x)/(t1.x-t0.x),0.,1.)):ax<t2.x?mix(t1.yz,t2.yz,(ax-t1.x)/(t2.x-t1.x)):ax<t3.x?mix(t2.yz,t3.yz,(ax-t2.x)/(t3.x-t2.x)):mix(t3.yz,t4.yz,clamp((ax-t3.x)/(t4.x-t3.x),0.,1.));float zm=tj.y,wt=w3*smoothstep(zm-.008,zm+.012,pw.z)*(1.-smoothstep(.05,.075,pw.y-uMy));bool tg=abs(rgM-8.)<.5;if(tg)wt=w3*(rg1.z>0.?rg1.z:1.);float at=-te*wt,ct=cos(at),st=sin(at);vec2 tp=tg?rg1.xy:tj,dt=p.yz-tp;p.yz=tp+vec2(dt.x*ct-dt.y*st,dt.x*st+dt.y*ct);n0.yz=vec2(n0.y*ct-n0.z*st,n0.y*st+n0.z*ct);}
   float a=lg.x*w1,ca=cos(a),sa=sin(a);vec2 d=p.yz-hp.yz;if(tv&&tw.x>.01)d*=mix(1.,cos(.5*lg.x)/cos(lg.x*(w1-.5)),tw.x);p.yz=hp.yz+vec2(d.x*ca-d.y*sa,d.x*sa+d.y*ca);n0.yz=vec2(n0.y*ca-n0.z*sa,n0.y*sa+n0.z*ca);
   float cf=cos(lg.x),sf=sin(lg.x);vec2 dk=kn.yz-hp.yz,k2=hp.yz+vec2(dk.x*cf-dk.y*sf,dk.x*sf+dk.y*cf);
   float b=lg.y*w2,tlg=0.;bool pat=abs(rgM-6.)<.5,plg=abs(rgM-10.)<.5;
   /* связка надколенника: верх идёт вместе с надколенником, низ – с бугристостью большеберцовой */
   if(plg){vec3 ab=rg1.xyz-rp;float tl=clamp(dot(vO-rp,ab)/dot(ab,ab),0.,1.),be;vec2 pA=patYZ(p.yz,k2,hp.yz,sJ,lg.y,lg.x,be),pB=k2+rYZ(p.yz-k2,lg.y);p.yz=mix(pA,pB,tl);b=mix(be,lg.y,tl);tlg=tl;n0.yz=rYZ(n0.yz,b);}
   else if(pat){p.yz=patYZ(p.yz,k2,hp.yz,sJ,lg.y,lg.x,b);n0.yz=rYZ(n0.yz,b);}
   else{d=p.yz-k2;p.yz=k2+rYZ(d,b);n0.yz=rYZ(n0.yz,b);}
   float gA=sd>1.5?uAnk.y:uAnk.x,g=gA*w3;vec2 da=uAk[sJ].yz-hp.yz,a2=hp.yz+vec2(da.x*cf-da.y*sf,da.x*sf+da.y*cf);float ck=cos(lg.y),sk=sin(lg.y);da=a2-k2;a2=k2+vec2(da.x*ck-da.y*sk,da.x*sk+da.y*ck);
   /* контакт под коленом: при сильном сгибании бедро и голень не проходят друг сквозь друга, а сминаются по плоскости-биссектрисе */
   if(bB<.5&&uKC>0.&&!rig&&!plg){vec2 dT=normalize(hp.yz-k2),dS=normalize(a2-k2),bs=dT+dS;float bl=length(bs);if(bl>1.){bs/=bl;vec2 mm=normalize(dT-bs*dot(dT,bs)),q=p.yz-k2;float ax=dot(q,bs),sdd=dot(q,mm),act=uKC*smoothstep(1.,1.45,bl)*smoothstep(.0,.03,ax)*(1.-w3),tg=w2<.5?max(sdd,.002):min(sdd,-.002);p.yz+=mm*(tg-sdd)*act;float nw=clamp(abs(tg-sdd)/.015,0.,1.)*act;n0.yz=mix(n0.yz,w2<.5?-mm:mm,nw);n0.x*=1.-nw;}}
   if(abs(g)>1e-4){float kf=sd>1.5?uKs.y:uKs.x;if(kf>.001){vec3 A1=uA1[sJ];A1.yz=rYZ(A1.yz,lg.x+lg.y);rotP(p,n0,vec3(uAk[sJ].x,a2),normalize(mix(vec3(1.,0.,0.),A1,kf)),g);}
    else{float cg=cos(g),sg=sin(g);d=p.yz-a2;p.yz=a2+vec2(d.x*cg-d.y*sg,d.x*sg+d.y*cg);n0.yz=vec2(n0.y*cg-n0.z*sg,n0.y*sg+n0.z*cg);}}
   vec3 a3=vec3(uAk[sJ].x,a2);float fr=(sd>1.5?uFev.y:uFev.x)*w3;if(abs(fr)>1e-4){float th=lg.x+lg.y+gA;vec3 A2=uA2[sJ];A2.yz=rYZ(A2.yz,th);rotP(p,n0,vec3(uSt[sJ].x,a2+rYZ(uSt[sJ].yz-uAk[sJ].yz,th)),A2,fr);}
   {float sg=sd>1.5?-1.:1.,ps=-(sd>1.5?uKs.y:uKs.x)*.349066*sin(1.5708*clamp(lg.y/2.0944,0.,1.))*sg*(pat?0.:plg?tlg:w2);if(abs(ps)>1e-4){vec3 km=vec3(kn.x-sg*.0205,k2);rotP(p,n0,km,normalize(km-a3),ps);}}
   float kv=(sd>1.5?uKv.y:uKv.x)*w1x*(1.-w3);if(abs(kv)>1e-4)rotP(p,n0,hp,normalize(a3-hp),kv);
   vec2 hb=hb0*w1x;if(abs(hb.x)>1e-4){float cH=cos(hb.x),sH=sin(hb.x);vec2 e=p.xy-hp.xy;p.xy=hp.xy+vec2(e.x*cH-e.y*sH,e.x*sH+e.y*cH);n0.xy=vec2(n0.x*cH-n0.y*sH,n0.x*sH+n0.y*cH);}
   if(abs(hb.y)>1e-4){float cH=cos(hb.y),sH=sin(hb.y);vec2 e=p.xz-hp.xz;p.xz=hp.xz+vec2(e.x*cH+e.y*sH,-e.x*sH+e.y*cH);n0.xz=vec2(n0.x*cH+n0.z*sH,-n0.x*sH+n0.z*cH);}}}
 else if(rgM<.5){float wc=clvFol(p,n0,vO,abs(pid-uPlI.x)<.5||abs(pid-uPlI.y)<.5||abs(pid-uPlI.z)<.5?1.:0.);if(wc>0.)wG=wc;}
 float ti=yq>8.?9.:wpY(rig?rp:vO);if(abs(rgM-7.)<.5){vec3 ab=rg1.xyz-rp;ti=mix(rg1.w,rg2.x,clamp(dot(vO-rp,ab)/dot(ab,ab),0.,1.));}float tu=spU(ti);if(wA>0.)tu=mix(tu,spU(9.),wA);if(wG>0.)tu=mix(tu,max(tu,66.),wG);
 /* дыхание: рёбра поворачиваются вокруг головок (грудина смещается вместе с их передними концами), мягкие ткани грудной стенки – вместе с ребром своего уровня; купол диафрагмы опускается, органы под ним – следом */
 if((uBr.x!=0.||uBr.y!=0.)&&yq<8.){float nl=(1.-wL)*(1.-wA)*(1.-wG);
  if(rgM<.5||abs(rgM-3.)<.5||abs(rgM-7.)<.5){
   if(uBr.x!=0.){float j=floor(tu),f=tu-j;vec4 om=mix(spT(4.,j),spT(4.,j+1.),f),hh=mix(spT(5.,j),spT(5.,j+1.),f);float ka=om.w*uBr.x*nl*brTop(tu,vO.z),uu=clamp((hh.y-.95)/.08,0.,6.999);int jj=int(floor(uu));vec4 wa=mix(uWa[jj],uWa[jj+1],uu-float(jj));float zx=mix(wzAt(jj),wzAt(jj+1),uu-float(jj)),xm=max(.02,wa.w+.01-hh.x),zm=max(.02,zx+wa.z-.01-hh.z),sl=om.z>1e-5?-om.x/om.z:1.;
    vec3 rL=vO-hh.xyz,rR=vO-vec3(-hh.x,hh.yz);rL.x=clamp(rL.x,0.,xm);rR.x=clamp(rR.x,-xm,0.);rL.z=clamp(rL.z,-rL.x*sl,zm);rR.z=clamp(rR.z,rR.x*sl,zm);
    vec3 dL=rbr(om.xyz,rL,ka*(1.-smoothstep(0.,.05,vO.x-hh.x-xm))),dR=rbr(vec3(om.x,-om.y,-om.z),rR,ka*(1.-smoothstep(0.,.05,-vO.x-hh.x-xm)));float wst=(1.-smoothstep(.025,.055,abs(vO.x)))*smoothstep(1.215,1.245,vO.y)*(1.-smoothstep(1.405,1.435,vO.y))*smoothstep(-.03,-.012,vO.z-(.101-.497*(vO.y-1.246)));p+=mix(mix(dR,dL,smoothstep(-.015,.015,vO.x)),uBrS*ka,wst);}
   /* брюшная стенка выпячивается только ниже рёберной дуги: в середине – до мечевидного отростка, по бокам ниже */float fz=vO.z-zaxY(vO.y),yb=1.24-1.1*abs(vO.x),wb=smoothstep(.9,1.02,vO.y)*(1.-smoothstep(yb-.05,yb,vO.y))*nl*smoothstep(.04,.12,fz)*(1.-smoothstep(.1,.19,abs(vO.x)));if(abs(rgM-7.)>.5)p.z+=.03*uBr.y*wb;
   if(abs(rgM-3.)<.5)p.y-=rg2.z*(.012*uBr.x+.06*uBr.y)*smoothstep(rg1.x,rg1.y,vO.y)*(1.-smoothstep(rg1.z,rg1.w,vO.z))*(1.-smoothstep(rg2.x,rg2.y,abs(vO.x)))*nl;}
  else if(abs(rgM-2.)<.5){vec3 om=rg1.xyz*uBr.x;float a=length(om);if(a>1e-6)rotP(p,n0,rp,om/a,a);}
  else if(abs(rgM-5.)<.5)p+=rg1.xyz*uBr.x;}
 /* шея и корпус гнутся цепочкой: у каждого уровня высоты свой поворот, ось позвоночника непрерывна; кость берёт значение своего уровня целиком */
 {vec3 pr0=rig?rp:vO;float nu=spU(nkY(pr0));vec4 q,s;spAt(0.,nu,q,s);vec3 pc=p-vec3(0.,.8+nu*.01,uNy.z),pa=s.xyz+qrot(q,pc),na=qrot(q,n0);
  /* ткани перед позвоночником (горло, гортань, подъязычная кость, жевательные мышцы) скручиваются плавно и при выдвижении головы смещаются, не наклоняясь вместе с позвонками */float wv=dot(uNk,uNk)>0.?smoothstep(.018,.04,pr0.z-uNy.z):0.;if(wv>0.){spAt(6.,nu,q,s);pa=mix(pa,s.xyz+qrot(q,pc),wv);na=normalize(mix(na,qrot(q,n0),wv));}p=pa;n0=na;}
 if(rgM<.5&&yq<8.&&wL<.5){float wsv=(1.-smoothstep(.025,.055,abs(vO.x)))*smoothstep(1.215,1.245,vO.y)*(1.-smoothstep(1.405,1.435,vO.y))*smoothstep(-.03,-.012,vO.z-(.101-.497*(vO.y-1.246)))*(1.-wG)*(1.-wA);if(wsv>0.)tu=mix(tu,uStU,wsv);}
 {vec4 q,s;spAt(2.,tu,q,s);vec3 pt=s.xyz+qrot(q,p-vec3(0.,.8+tu*.01,s.w));float k=1.-wL;p=mix(p,pt,k);n0=mix(n0,qrot(q,n0),k);}
 float pa=(uPv.x+uPv.y)*(1.-wL)*(s1.w>.5?1.:smoothstep(.6,.66,rig?rp.y:yq));if(abs(pa)>1e-4){float cP=cos(pa),sP=sin(pa);vec2 dp=p.yz-uHip[0].yz;p.yz=uHip[0].yz+vec2(dp.x*cP-dp.y*sP,dp.x*sP+dp.y*cP);n0.yz=vec2(n0.y*cP-n0.z*sP,n0.y*sP+n0.z*cP);}
 /* контакт бедра с животом: при сильном сгибании в тазобедренном бедро и низ живота сминаются по плоскости-биссектрисе, а не проходят друг сквозь друга */
 if(uHC>0.&&!rig&&rgM<4.&&vO.y<1.34&&(cMd<.5||cMd>3.5&&cMd<4.5&&cBB<.5)){int j=cMd>3.5?cJ:(p.x*uHip[0].x>0.?0:1);vec3 hq=uHip[j];vec2 lj=j==1?uLeg.zw:uLeg.xy;float ca=cos(lj.x),sa=sin(lj.x);vec2 dk=uKn[j].yz-hq.yz,dT=normalize(vec2(dk.x*ca-dk.y*sa,dk.x*sa+dk.y*ca));
  float pt=uPv.x+uPv.y;vec2 bs=dT+vec2(cos(pt),sin(pt));float bl=length(bs);
  if(bl>1.2){bs/=bl;vec2 mm=normalize(dT-bs*dot(dT,bs)),q=p.yz-hq.yz;float ax=dot(q,bs),sdd=dot(q,mm);bool th=cMd>3.5&&wL>.5;
   float act=uHC*(1.-smoothstep(1.22,1.34,vO.y))*smoothstep(1.2,1.6,bl)*smoothstep(.01,.04,ax)*(th?smoothstep(.05,.08,length(q)):(1.-smoothstep(.05,.09,abs(p.x-hq.x)))*smoothstep(hq.y,hq.y+.05,yq)*smoothstep(.02,.05,vO.z-hq.z)),tg=th?max(sdd,.003):min(sdd,-.003);if(cMd>3.5&&tw.w>0.)act*=smoothstep(0.,.6,(tw.w*255.-1.)/254.);p.yz+=mm*(tg-sdd)*act;float nw=clamp(abs(tg-sdd)/.015,0.,1.)*act;n0.yz=mix(n0.yz,th?-mm:mm,nw);n0.x*=1.-nw;}}
 p=(uRoot*vec4(p,1.)).xyz;n0=(uRoot*vec4(n0,0.)).xyz;}
if(uS2>0.){vec4 fl=texture2D(tFlat,uv);float a=fl.w*uS2,cs=cos(a),sn=sin(a);vec2 d=p.xy-cn.xy;p.xy=cn.xy+vec2(d.x*cs-d.y*sn,d.x*sn+d.y*cs);
n0.xy=vec2(n0.x*cs-n0.y*sn,n0.x*sn+n0.y*cs);p+=mix(o.xyz*uS1,fl.xyz,uS2);}else p+=o.xyz*uS1;
vW=p;vec4 mv=modelViewMatrix*vec4(p,1.);
bool gls=o.w>21.5&&o.w<24.5,ghp=vC.a>.27&&vC.a<.4;gl_Position=(vC.a<.25||(uGP>1.5?!ghp:(ghp||(uGP>-.5&&gls!=(uGP>.5)))))?vec4(2.,2.,2.,1.):projectionMatrix*mv;vN=normalMatrix*n0;vV=-mv.xyz;
 if(uLyr>.5){float nv=dot(normalize(vN),normalize(vV));vec4 m2=mv;m2.z-=(nv>0.?lyr*.000125:.015)*min(1.,abs(nv)*4.);vec4 c2=projectionMatrix*m2;gl_Position.z=c2.z/c2.w*gl_Position.w;}}`;
const CLIP=`uniform vec4 uClip;uniform float uClipOn;`;
const FS=`precision highp float;uniform float uMove,uOpacity,uReal,uDim,uTime,uFlow,uFlowB,uGP;uniform vec3 uIris;varying float vF,vP;${CLIP}varying vec3 vN,vV,vW,vO,vA,vL;varying vec4 vC;varying float vT,vK;
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){if(uClipOn>.5&&dot(vW,uClip.xyz)>uClip.w)discard;
vec3 n=normalize(vN);bool back=!gl_FrontFacing;if(back)n=-n;vec3 v=normalize(vV);
bool glass=vK>21.5&&vK<24.5,eye=vK>19.5;
if(eye&&!glass&&back&&uClipOn>.5){n=normalize((viewMatrix*vec4(uClip.xyz,0.)).xyz);back=false;}
vec3 base=vC.rgb;float spec=.14,gl=.2;float ty=(vK>10.5&&vK<12.5)?vK-10.:vK;
if(glass){spec=1.1;gl=1.;back=false;}
else if(abs(vK-20.)<.5){float fr0=smoothstep(.05,.45,vT);float rn=1.-abs(noise(vO*380.)*2.-1.),rn2=1.-abs(noise(vO*900.+3.)*2.-1.);
 base=mix(base,vec3(.80,.30,.26),(smoothstep(.9,.98,rn)*.34+smoothstep(.93,.99,rn2)*.2)*fr0);base*=.95+.07*noise(vO*200.);spec=.45;gl=.85;}
else if(abs(vK-21.)<.5){vec3 ia=normalize(vA);float ih=dot(vL,ia);vec3 iq=vL-ia*ih;float ir=length(iq)/.0061;vec3 e1=normalize(cross(ia,vec3(0.,1.,0.)));vec3 e2=cross(ia,e1);float an=atan(dot(iq,e2),dot(iq,e1));
 vec3 cs3=vec3(cos(an),sin(an),0.);float fib=noise(cs3*22.+vec3(0.,0.,ir*3.))*.55+noise(cs3*60.+vec3(0.,0.,ir*6.))*.45;
 base=uIris*(.5+fib);float colr=smoothstep(.40,.47,ir)*(1.-smoothstep(.47,.58,ir));base=mix(base,uIris*1.25+vec3(.16,.12,.04),colr*.55);
 base=mix(base,base*vec3(1.15,1.,.75)+vec3(.08,.05,0.),(1.-smoothstep(.33,.5,ir))*.5);base=mix(base,uIris*.3,smoothstep(.86,1.,ir));base=mix(vec3(.06,.04,.03),base,smoothstep(.335,.36,ir));spec=.4;gl=.85;}
else if(abs(vK-25.)<.5){float nn=noise(vO*700.),rn=1.-abs(noise(vO*330.)*2.-1.);base*=.82+.3*nn;base=mix(base,base*1.35+vec3(.06,0.,0.),smoothstep(.86,.97,rn)*.45);spec=.3;gl=.7;}
else if(abs(vK-26.)<.5){spec=.2;gl=.6;back=false;}
else if(abs(vK-27.)<.5){spec=.7;gl=1.;back=false;}
else if(abs(vK-28.)<.5){back=false;spec=.34;gl=.5;vec3 fa=normalize(vA+vec3(1e-4));float fl=dot(vO,fa);base*=.9+.08*noise(vec3(fl*90.,vO.x*900.+vO.z*700.,vO.y*40.))+.06*noise(vO*260.);}
if(uReal>.5){float near=smoothstep(4.5,.6,length(vV));
 if(abs(ty-1.)<.5){vec3 a=normalize(vA+vec3(1e-4));float t=dot(vO,a);vec3 q=vO-a*t;
  float f=noise(q*560.+a*t*16.),f2=noise(q*1500.+a*t*30.);
  base*=1.-near*(.26-.36*f);base=mix(base,base*vec3(1.1,.88,.86),near*f2*.35);
  base=mix(base,vec3(.87,.83,.75),smoothstep(.6,.97,abs(vT))*.78);spec=.2;gl=.35;}
 else if(abs(ty-10.)<.5){vec3 a=normalize(vA+vec3(1e-4));float t=dot(vO,a);vec3 q=vO-a*t;float f=noise(q*560.+a*t*16.),f2=noise(q*1500.+a*t*30.),f3=noise(q*210.+a*t*5.);
  base*=(1.-near*(.3-.44*f))*(.9+.2*f3);base=mix(base,base*vec3(1.1,.88,.86),near*f2*.35);spec=.2;gl=.35;}
 else if(abs(ty-2.)<.5){base*=1.-near*(.07-.12*noise(vO*280.));base=mix(base,base*vec3(1.,.95,.86),noise(vO*42.)*.5);spec=.1;}
 else if(abs(ty-3.)<.5||abs(ty-5.)<.5||abs(ty-6.)<.5||abs(ty-13.)<.5){base*=.93+.11*noise(vO*150.);spec=.5;gl=1.;}
 else if(abs(ty-4.)<.5||abs(ty-17.)<.5||abs(ty-18.)<.5){spec=.38;gl=.8;}
 else if(abs(ty-8.)<.5){vec3 a=normalize(vA+vec3(1e-4));float t=dot(vO,a);vec3 q=vO-a*t;base*=1.-near*(.16-.26*noise(q*760.+a*t*12.));spec=.32;gl=.6;}
 else if(abs(ty-9.)<.5||abs(ty-19.)<.5){base*=.92+.12*noise(vO*95.);spec=.28;gl=.7;}}
vec3 L=normalize(vec3(.35,.55,.75));float wrap=max((dot(n,L)+.35)/1.35,0.);
float fill=max(dot(n,normalize(vec3(-.6,.1,.5))),0.);float nv=max(dot(n,v),0.);float fr=pow(1.-nv,3.);
vec3 c=base*(.22+.68*wrap+.16*fill);c*=1.-.38*fr*uReal;
c+=vec3(pow(max(dot(n,normalize(L+v)),0.),mix(16.,64.,gl))*spec)+vec3(.2,.26,.36)*fr*.07;if(glass)c+=vec3(.45,.55,.62)*fr*.55;
if(abs(ty-13.)<.5)c+=base*.3;if(abs(ty-19.)<.5)c+=base*.22;
if(uFlowB>.5&&(abs(ty-17.)<.5||abs(ty-18.)<.5)){float fb=fract(vF*.75-uTime*1.3),db=smoothstep(0.,.14,fb)*(1.-smoothstep(.4,.6,fb));c=c*(.62+1.15*db)+base*db*.25;}if(abs(ty-16.)<.5){float fd=fract(vF-uTime*1.1),dash=smoothstep(0.,.12,fd)*(1.-smoothstep(.42,.6,fd));c=base*(.3+.25*wrap)+base*mix(.45,dash*1.15,uFlow);}if(uDim>.5&&abs(ty-2.)<.5)c*=.38;if(abs(ty-14.)<.5)c=mix(c,base,.45);
if(back)c*=uMove>.5&&(abs(ty-1.)<.5||abs(ty-10.)<.5)?.88:.45;
if(vC.a>.93)c=mix(c,vec3(.31,.82,.77),.45)+vec3(.05,.16,.15);
else if(vC.a>.78)c=mix(c,vec3(.89,.41,.37),.6);
else if(vC.a>.62)c=mix(c,vec3(.35,.79,.54),.6);
float al=uOpacity;if(glass){al=clamp((vK<22.5?.12:vK<23.5?.2:.4)+fr*.5+pow(max(dot(n,normalize(L+v)),0.),64.)*.8,0.,.95);if(vC.a>.93)al=max(al,.62);}
if(uGP>1.5){c=mix(c,vec3(.80,.87,.95),.5)*(.75+.5*fr);al=clamp(.05+fr*.5,0.,.55);}gl_FragColor=vec4(c,al);}`;
const FSP=`precision highp float;${CLIP}varying float vP;varying vec3 vW;void main(){if(uClipOn>.5&&dot(vW,uClip.xyz)>uClip.w)discard;float p=floor(vP+.5);gl_FragColor=vec4(mod(p,256.)/255.,floor(p/256.)/255.,0.,1.);}`;
const FDA={color:[1,1,1],uv:[0,0],uv2:[0,0],fz:[1],lyr:[0],tw:[0,0,0,0],skw:[0,0,0,1]};
function mat(opacity,po,gp){return new THREE.ShaderMaterial({defaultAttributeValues:FDA,uniforms:Object.assign({uOpacity:{value:opacity},uGP:{value:gp||0}},U),vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide,transparent:opacity<1||!!gp,depthWrite:opacity>=1&&!gp,polygonOffset:!!po,polygonOffsetFactor:-1,polygonOffsetUnits:-4})}
const pickMat=new THREE.ShaderMaterial({defaultAttributeValues:FDA,uniforms:Object.assign({uGP:{value:-1}},U),vertexShader:VS,fragmentShader:FSP,side:THREE.DoubleSide});
const pickRT=new THREE.WebGLRenderTarget(1,1);
let labelRT=null;
function matSkin(){const m=mat(.32);Object.assign(m.uniforms,SKU);m.vertexShader=VS.replace('void main(){','attribute vec4 aS;varying vec2 vU;varying vec4 kS;void main(){vU=uv;kS=aS;');
 m.fragmentShader=FS.replace('void main(){',SKH+SKG+'void main(){').replace('if(back)c*=.45;','if(uSkM>.5){if(kS.w<.002&&uOpacity>.99)discard;c=skinLit(n,v,vO,vU,'+SKD+',step(.99,uOpacity),length(vV));}if(back)c*=.45;');m.extensions={derivatives:true};return m}
/* мягкая тень под ногами */
const ground=new THREE.Mesh(new THREE.CircleGeometry(.5,40),new THREE.ShaderMaterial({transparent:true,depthWrite:false,
 vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec2 vU;void main(){float d=length(vU-.5)*2.;gl_FragColor=vec4(0.,0.,0.,.5*pow(1.-clamp(d,0.,1.),2.2));}'}));
ground.rotation.x=-Math.PI/2;ground.position.y=.002;ground.scale.set(1,.62,1);ground.renderOrder=0;scene.add(ground);

/* ---------- состояние ---------- */
let M=null,parts=[],groups=[],primary=-1,isolated=false,spread=0,dirty=true,loaded=false;
let SEX=1;/* 1 – мужская анатомия, 2 – женская: органы другого пола скрыты */
const sel=new Set(),hidden=new Set(),marks=new Map(),meshes={},ghostMeshes={};let glassMesh=null;
/* рентген: ghostFn(p,i) – какие скрытые структуры показать полупрозрачным контекстом (разделы атласа); xraySel – всё, кроме выбранного, полупрозрачно */
let ghostFn=null,xraySel=false;
const C0=new THREE.Vector3();
let live=false,reel=null,labelsOn=false,quiz=null,lastMove=0,labelsStale=true,shown=0,peel=0,flat={w:1,h:1},flatDirty=true,hintDone=false;
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x),S1=s=>Math.min(1,s/.6),S2=s=>sm((s-.6)/.4);
const peeled=p=>p.depth>0&&p.depth<=peel;
let focus=null,tour=null,lymphFocus=false,bloodT=false,bloodV=false;const tourHide=new Set();
const hostOff=p=>p.host>=0&&(!parts[p.host].layer.on||hidden.has(p.host));
const HEARTV=/coronary|cardiac vein|interventricular|^(ascending aorta|arch of aorta|pulmonary trunk|superior vena cava|inferior vena cava)$|pulmonary (artery|vein)/i;
function partPos(i){const p=parts[i],a=S1(shown),b=S2(shown),o=i*4,f=k=>p.c[k]+offData[o+k]*a*(1-b)+flatData[o+k]*b;return new THREE.Vector3(f(0),f(1),f(2))}
function title(p){return p.ru?p.ru+(p.side===1?' (слева)':p.side===2?' (справа)':''):p.en}
function gTitle(g){return(g[1]||g[0])+(g[2]===1?' (слева)':g[2]===2?' (справа)':'')}

const FASUP=/platysma$|^temporoparietalis/i;
function paint(){let n=0;const fasUp=layerById.fas.on;const iso=isolated&&sel.size>0,sko=!mv.on&&!(SES&&SES.on)&&!ghostFn&&(iso?[...sel].every(i=>parts[i].sysId==='integumentary'):layerById.skin.on&&LAYERS.every(l=>l.id==='skin'||!l.on));if(typeof catCheck==='function')catCheck();offSync();
  const gOn=!mv.on&&!!ghostFn&&!iso,xOn=!mv.on&&xraySel&&sel.size>0,gAny={};
  for(let i=0;i<parts.length;i++){const p=parts[i],off=(p.sx&&p.sx!==SEX)||hidden.has(i)||tourHide.has(i)||(iso&&!sel.has(i))||(!iso&&(peeled(p)||hostOff(p)||(focus&&!focus(p)))||(!iso&&fasUp&&p.sysId==='muscular'&&!sel.has(i)&&FASUP.test(p.en))||(mv.on&&p.sysId==='connective'&&p.c[1]>1.5));
    let a=off?0:sel.has(i)&&!(bloodV&&i!==primary)?255:marks.get(i)||128;
    if(off&&gOn&&p.loaded&&!hidden.has(i)&&!tourHide.has(i)&&ghostFn(p,i)){a=80;gAny[p.sysId]=1}
    else if(!off&&xOn&&!sel.has(i)&&p.layer.on&&p.loaded){a=80;gAny[p.sysId]=1}
    if(sko&&iso&&a===255)a=128;if(sko&&p.sysId==='sensory')a=EYEV.test(p.en)&&(!iso||[...sel].some(j=>parts[j].en==='Skin'))?128:0;
    colData[i*4+3]=a;if(a>100&&(p.layer.on||iso)&&p.loaded)n++}
  for(const s in ghostMeshes)ghostMeshes[s].visible=!!gAny[s];
  tCol.needsUpdate=true;if(mv.on){for(let i=0;i<parts.length;i++)colDataB[i*4+3]=colData[i*4+3];tColB.needsUpdate=true}
  const need=new Set();if(iso)sel.forEach(i=>need.add(parts[i].sysId));if(sko)need.add('sensory');
  for(const s in meshes)meshes[s].visible=!iso&&mv.on&&s==='connective'?true:iso||sko?need.has(s)||!iso&&layerOfSys[s].on:layerOfSys[s].on;{const k=meshes.integumentary;if(k){const o=sko?1:.32;if(k.material.uniforms.uOpacity.value!==o){k.material.uniforms.uOpacity.value=o;k.material.transparent=!sko;k.material.depthWrite=sko;k.material.needsUpdate=true}if(k.visible&&!sesBuf)sesLoad().catch(()=>{})}}if(glassMesh&&meshes.sensory)glassMesh.visible=meshes.sensory.visible;
  $('count').textContent=parts.length?n:'–';dirty=true;labelsStale=true;flatDirty=true;if(typeof hideHist!=='undefined')unhideUI()}

/* ---------- камера ---------- */
let anim=null,region=0;
/* свободная часть сцены: карточка снизу и легенда сверху не должны закрывать объект – сдвигаем кадр и учитываем высоту при наезде */
let vShift=0,vShiftT=0,freeK=1,layTop=0;
function layoutFree(){const h=stage.clientHeight||1,card=$('card'),lg=$('legend');
  const lc=$('legcap'),cb=$('catBar'),top=!cb.hidden&&cb.offsetHeight?cb.offsetTop+cb.offsetHeight:!lc.hidden&&lc.offsetHeight?lc.offsetTop+lc.offsetHeight:!lg.hidden&&lg.offsetHeight?lg.offsetTop+lg.offsetHeight:0,bot=!card.hidden&&card.offsetHeight?$('dock').offsetTop+card.offsetTop:h,free=Math.max(h*.22,bot-top);layTop=top;
  vShiftT=Math.round(h/2-(top+bot)/2);freeK=h/free}
function applyShift(){const w=stage.clientWidth,h=stage.clientHeight;if(Math.abs(vShift)<.5)camera.clearViewOffset();else camera.setViewOffset(w,h,0,vShift,w,h)}
function fitDist(r,rh){layoutFree();const t=Math.tan(camera.fov*Math.PI/360);return Math.max(r/t*freeK,(rh||r)/(t*camera.aspect))*1.06}
function bodyDist(s){if(s==null)s=spread;const e=S1(s),dE=fitDist(M.ext[1]*.5*(1+e*.85),M.ext[0]*.52*(1+e*1.7));if(s<=.6)return dE;
  if(flatDirty)computeFlat();return dE+(fitDist(flat.h*.55,flat.w*.52)-dE)*S2(s)}
function refit(){if(!M||anim||stage.dataset.mv==='1'||stage.dataset.ses==='1')return;const F=camFrame(shown),dir=camera.position.clone().sub(controls.target);
  if(F.t)controls.target.copy(F.t);camera.position.copy(controls.target).add(dir.setLength(F.d));folS=shown;dirty=true}
let phDrag=false;
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();applyShift();dirty=true;labelsStale=true;flatDirty=true;if(phDrag){if(M&&loaded&&!navCover())draw()}else refit()}
function flyTo(target,dist,az,pol){const dir=camera.position.clone().sub(controls.target),h=dir.length(),curAz=Math.atan2(dir.x,dir.z);
  let diff=(az==null?curAz:az)-curAz;while(diff>Math.PI)diff-=2*Math.PI;while(diff<-Math.PI)diff+=2*Math.PI;
  const p0=Math.acos(THREE.MathUtils.clamp(dir.y/h,-1,1));
  anim={t:0,t0:controls.target.clone(),t1:target?target.clone():controls.target.clone(),d0:h,d1:dist||h,a0:curAz,da:diff,p0,p1:az==null?p0:pol||Math.PI/2}}
function snap(){if(anim){anim.t=.999;stepAnim(1)}}
function stepAnim(dt){if(!anim)return;anim.t=Math.min(1,anim.t+dt/.5);const k=anim.t,e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  const T=anim.t0.clone().lerp(anim.t1,e),d=anim.d0+(anim.d1-anim.d0)*e,a=anim.a0+anim.da*e,p=anim.p0+(anim.p1-anim.p0)*e;
  controls.target.copy(T);camera.position.set(T.x+Math.sin(p)*Math.sin(a)*d,T.y+Math.cos(p)*d,T.z+Math.sin(p)*Math.cos(a)*d);if(k>=1)anim=null;dirty=true}
new ResizeObserver(resize).observe(stage);resize();

/* ---------- движение: позы плечевого пояса и руки ---------- */
const _m=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_m3=new THREE.Matrix4(),_q=new THREE.Quaternion(),_v=new THREE.Vector3();
function rotAbout(out,piv,ax,ang){_q.setFromAxisAngle(_v.set(ax[0],ax[1],ax[2]).normalize(),ang);out.makeRotationFromQuaternion(_q);const e=out.elements,x=piv[0],y=piv[1],z=piv[2];
  e[12]=x-(e[0]*x+e[4]*y+e[8]*z);e[13]=y-(e[1]*x+e[5]*y+e[9]*z);e[14]=z-(e[2]*x+e[6]*y+e[10]*z);return out}
const D2R=Math.PI/180,_mS=new THREE.Matrix4();let SUV=.4;
/* поза: ce подъём ключицы, cp выдвижение, su поворот лопатки вверх, el подъём в плечевом суставе, pl плоскость (0 – в сторону, 90 – вперёд), ir вращение внутрь, fx сгибание локтя, lean наклон корпуса в противоположную сторону, fwd наклон вперёд */
const _mH=new THREE.Matrix4(),_mC=new THREE.Matrix4(),_mQ=new THREE.Matrix4(),_vd=new THREE.Vector3(),_vg=new THREE.Vector3(),O3=[0,0,0];
/* ритм: при подъёме руки выше ~25° лопатка поворачивается вверх (до 55° при полном подъёме – остальное приходится на плечевой сустав),
   ключица поднимается (до 10°) и отходит назад (до 18°; при движении руки поперёк груди – вперёд). Рука назад за спину лопатку вверх не поворачивает.
   Возвращает [поворот лопатки вверх, добавка подъёма ключицы, добавка выдвижения, наклон лопатки назад, разворот по рёбрам] в градусах */
function shRhythm(sd,mR,ce){const R=M.rig[sd],sx=sd===1?1:-1,S3=THREE.MathUtils.smoothstep,d=_vd.fromArray(R.ha).normalize().transformDirection(mR),th=Math.acos(Math.max(-1,Math.min(1,-d.y)))/D2R,lat=d.x*sx,sn=Math.max(.05,Math.hypot(lat,d.z)),
    bk=S3(-d.z/sn,.3,.75)*(1-S3(th,80,120)),k=Math.max(0,Math.min(1,(th-25)/125))*(1-bk),kb=S3(th,15,55)*bk,ph=Math.atan2(d.z,lat)/D2R,rho=ph<0?1+.2*Math.min(1,-ph/40):ph<20?1:ph<90?1-.65*(ph-20)/70:ph<140?.35-.95*(ph-90)/50:-.6,up=Math.min(60,55*k+.3*Math.max(0,ce));
  /* рука назад (разгибание, рука за спину): лопатка наклоняется вперёд, нижний угол отходит от рёбер, ключица отходит назад */
  return[up-4*kb,10*k,-18*k*(rho+(1-rho)*S3(th,110,160))-5*kb,.45*up-8*kb,.12*up]}
let _brG=0,_brS=null;const brS=()=>_brS||(_brS=(r=>r?[r[5],r[6],r[7]]:[0,0,0])(M.rg&&M.rg.find(r=>r[1]===5)));
const _clr=[0,0];
function setPose(sd,P,B,prV,hdV){const R=M.rig[sd],sx=sd===1?1:-1,o=sd===1?0:5;B=B||U.uBone.value;(hdV||U.uHd.value)[sd-1].set((P.wf||0)*D2R,-(P.wd||0)*D2R*(R.rad||1),(P.fc||0)/100*4.3,(P.fx||0)*D2R);
  const C=B[1+o],S=B[2+o],H=B[3+o],F=B[4+o],K=B[5+o],ce=P.ce||0,cp=P.cp||0,pl=(P.pl||0)*D2R;
  /* направление руки относительно грудной клетки – как задано в сцене: подъём ключицы, поворот лопатки, подъём и вращение в плечевом суставе складываются */
  rotAbout(_mH,O3,[0,0,1],ce*D2R*sx).multiply(rotAbout(_m,O3,[0,1,0],-cp*D2R*sx)).multiply(rotAbout(_m,O3,R.sn,(P.su||0)*D2R*sx)).multiply(rotAbout(_m,O3,[-Math.sin(pl),0,sx*Math.cos(pl)],(P.el||0)*D2R)).multiply(rotAbout(_m,O3,R.ha,(P.ir||0)*D2R*sx));
  const rh=shRhythm(sd,_mH,ce),su=rh[0]*D2R*sx,ceT=(ce+rh[1])*D2R*sx,cpT=(cp+rh[2])*D2R*sx;
  rotAbout(C,R.sc,[0,0,1],ceT).multiply(rotAbout(_m,R.sc,[0,1,0],-cpT));_clr[sd-1]=-.58*rh[0]*D2R*sx;{
   /* вдох: внутренний конец ключицы идёт за рукояткой грудины, наружный остаётся на лопатке – ключица поворачивается вокруг акромиального конца */
   if(_brG){const bS=brS(),a=_vg.fromArray(R.ac).applyMatrix4(C),vx=R.sc[0]-a.x,vy=R.sc[1]-a.y,vz=R.sc[2]-a.z,dy=bS[1]*_brG,dz=bS[2]*_brG,cx=vy*dz-vz*dy,cy=-vx*dz,cz=vx*dy,cl=Math.hypot(cx,cy,cz),vl=Math.hypot(vx,vy,vz),dp=(vy*dy+vz*dz)/vl;
    if(cl>1e-9)C.premultiply(rotAbout(_m,[a.x,a.y,a.z],[cx/cl,cy/cl,cz/cl],Math.atan2(Math.sqrt(Math.max(0,dy*dy+dz*dz-dp*dp)),vl)))}}
  /* лопатка висит на наружном конце ключицы; её поворот вверх сопровождается наклоном назад и разворотом по рёбрам – нижний угол уходит к боковой стенке грудной клетки, а не от неё */
  _vg.fromArray(R.ac).applyMatrix4(C);rotAbout(_mC,O3,[0,1,0],-cpT).multiply(rotAbout(_m,O3,R.sn,su));if(R.st)_mC.multiply(rotAbout(_m,O3,R.st,rh[3]*D2R*sx)).multiply(rotAbout(_m2,O3,R.sv,rh[4]*D2R*sx));
  S.makeTranslation(_vg.x,_vg.y,_vg.z).multiply(_mC).multiply(_mQ.makeTranslation(-R.ac[0],-R.ac[1],-R.ac[2]));
  /* головка плечевой кости остаётся во впадине лопатки */
  _vg.fromArray(R.gh).applyMatrix4(S);H.makeTranslation(_vg.x,_vg.y,_vg.z).multiply(_mH).multiply(_mQ.makeTranslation(-R.gh[0],-R.gh[1],-R.gh[2]));
  F.copy(H).multiply(rotAbout(_m,R.el,R.ea,(P.fx||0)*D2R));K.copy(F);/* пронация: большой палец идёт вперёд и внутрь, ладонь – к телу и назад */(prV||U.uPr.value)[sd===1?'x':'y']=(P.pr==null?PR0:P.pr)*D2R*sx}
function restPose(B){(B||U.uBone.value).forEach(m=>m.identity());U.uPr.value.set(0,0);U.uHd.value.forEach(v=>v.set(0,0,0,0))}
/* ===== позвоночник цепочкой: на каждый уровень высоты (128 уровней по 1 см) – поворот и положение оси; кости берут значение своего уровня целиком и остаются жёсткими ===== */
const SPN=128,SPY0=.8,SPDY=.01;let SPB=null;
/* доли движения по сегментам: уровни опорных точек позвонков (первый – под диском L5–S1) и размах в каждом сегменте, градусы.
   Корпус: L5S1, L4-5, L3-4, L2-3, L1-2, T12-L1 … T1-2; шея: C7-T1, C6-7, C5-6, C4-5, C3-4, C2-3, C1-2, затылок-C1 */
const SPV=[.975,1.008,1.039,1.067,1.094,1.122,1.154,1.181,1.207,1.234,1.262,1.289,1.317,1.347,1.378,1.4,1.422,1.44],
  SPS={f:[9,13,12,10,8,6,6,5,3.5,3,3,2.5,2,2,2,2,2],e:[6,4,3,3,4,4,3,3,2.5,2.5,2.5,2,2,2,2,2,2],l:[3,6,8,6,6,7,6,5,3.5,3,3,2.5,2.5,2.5,2,2,2],r:[1,1.5,1.4,1.2,1.1,1,1.6,2.8,3.2,3.2,3,2.6,2.4,2.2,2,1.6,1.6]},
  NKV=[1.4486,1.456,1.471,1.484,1.496,1.51,1.534,1.55,1.575],NKTOP=1.575,
  NKS={f:[4,8,10,10,7,5,8,10],e:[5,9,10,10,8,5,10,15],l:[4,7,8,11,11,10,5,5],r:[2.1,5.4,6.9,6.8,6.5,3,40,2.5],
  /* выдвижение головы вперёд – нижние шейные сегменты сгибаются, верхние разгибаются, голова остаётся ровно (градусы в конце размаха); p – вперёд, q – назад («двойной подбородок») */
  p:[4,8,10,9,3,-4,-10,-20],q:[-3,-6,-7,-5,-2,4,8,11]};
const spCum=(V,Sh,raw)=>{const tot=raw?180/Math.PI:Sh.reduce((a,b)=>a+b,0),c=[0];for(const v of Sh)c.push(c[c.length-1]+v/tot);const a=new Float32Array(SPN);
  for(let j=0;j<SPN;j++){const y=SPY0+j*SPDY;let k=0;while(k<V.length-2&&V[k+1]<y)k++;a[j]=y<=V[0]?0:y>=V[V.length-1]?c[c.length-1]:c[k]+(c[k+1]-c[k])*(y-V[k])/(V[k+1]-V[k])}
  /* таблица хранит значения через 1 см, а позвонки стоят между узлами: узлы подправляются, чтобы на уровне каждого позвонка получалась ровно его доля */
  for(let it=0;it<40;it++)for(let k=0;k<V.length;k++){const u=(V[k]-SPY0)/SPDY,j=Math.floor(u),t=u-j,r=c[k]-(a[j]*(1-t)+a[j+1]*t),n=(1-t)*(1-t)+t*t;a[j]+=r*(1-t)/n;a[j+1]+=r*t/n}
  for(let j=0;j<SPN;j++){const y=SPY0+j*SPDY;if(y<V[0]-.0101)a[j]=0;if(y>V[V.length-1]+.0101)a[j]=c[c.length-1]}return a};
const SPK={cl:[.0129,0,-.0343,-.0257,0,.00804,.00689,.00574,.00402,.00345,.00345,.00287,.00287,.00287,.0023,.0023,.0023],cr:[.0332,.0499,-.0314,-.0269,-.0247,0,0,0,0,0,0,0,0,0,0,0,0]},
  NKK={cl:[0,.0849,.097,.1334,.1334,.1213,-.57,0],cr:[.0079,.0202,.0258,.0255,.0243,.0112,-.0553,-.0596]},spCumF=(V,Sh)=>spCum(V,Sh.map(x=>x*180/Math.PI),1);
const SPC={f:spCum(SPV,SPS.f),e:spCum(SPV,SPS.e),l:spCum(SPV,SPS.l),r:spCum(SPV,SPS.r),cl:spCumF(SPV,SPK.cl),cr:spCumF(SPV,SPK.cr)},NKC={f:spCum(NKV,NKS.f),e:spCum(NKV,NKS.e),l:spCum(NKV,NKS.l),r:spCum(NKV,NKS.r),p:spCum(NKV,NKS.p,1),q:spCum(NKV,NKS.q,1),cl:spCumF(NKV,NKK.cl),cr:spCumF(NKV,NKK.cr)};
const spF=(a,y)=>{const u=Math.max(0,Math.min(SPN-1.001,(y-SPY0)/SPDY)),j=Math.floor(u);return a[j]+(a[j+1]-a[j])*(u-j)};
/* сколько сантиметров смещения головы даёт полный размах поворотов сегментов */
const nkShift=(a,k)=>{let z=0;for(let j=0;j<SPN-1;j++)for(let i=0;i<4;i++)z+=Math.sin(k*spF(a,SPY0+(j+(i+.5)/4)*SPDY))*SPDY/4;return z},NKP1=nkShift(NKC.p,1),NKQ1=-nkShift(NKC.q,1);
const _qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_qc=new THREE.Quaternion(),_spq=new THREE.Quaternion(),_AX=new THREE.Vector3(1,0,0),_AY=new THREE.Vector3(0,1,0),_AZ=new THREE.Vector3(0,0,1),_sv=new THREE.Vector3(),_sv2=new THREE.Vector3(),_v4z=new THREE.Vector4();
function zaxY(y){const W=U.uWz.value,u=Math.max(0,Math.min(6.999,(y-.95)/.08)),j=Math.floor(u);return W[j]+(W[j+1]-W[j])*(u-j)}
function ybt(ax,dz){const B=U.uWb.value,u=Math.max(0,Math.min(6.999,ax/.03)),v=Math.max(0,Math.min(6.999,(dz+.1)/.04)),i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j;return(B[i*8+j]*(1-fu)+B[(i+1)*8+j]*fu)*(1-fv)+(B[i*8+j+1]*(1-fu)+B[(i+1)*8+j+1]*fu)*fv}
function wpY(x,y,z){const ax=Math.abs(x),S3=THREE.MathUtils.smoothstep;if(y<.98||y>1.5||ax>.22)return y;const W=U.uWa.value,Z=U.uWz.value,u=Math.max(0,Math.min(6.999,(y-.95)/.08)),j=Math.floor(u),f=u-j,l=(a,b)=>a+(b-a)*f,zx=l(Z[j],Z[j+1]),yb=ybt(ax,z-zx),m=S3(y,yb-.1,yb+.005)*(1-S3(y,1.44,1.5))*(1-S3(ax,.17,.22));
  return y+m*(l(W[j].x,W[j+1].x)*Math.max(0,Math.min(l(W[j].z,W[j+1].z),z-zx))+l(W[j].y,W[j+1].y)*Math.max(0,Math.min(l(W[j].w,W[j+1].w),ax-.02)))}
function nkY(x,y,z){const N=U.uNy.value,S3=THREE.MathUtils.smoothstep;return y+Math.max(0,N.y-y)*S3(y,1.462,1.497)*S3(z-N.z,.055,.085)}
let _stLv=null;/* уровень грудины в цепочке корпуса */function stLv(){if(_stLv==null){const r=M.rg&&M.rg.find(r=>r[1]===5);if(!r||!U.uWa.value||!U.uWa.value[0])return 1.381;_stLv=wpY(r[2],r[3],r[4]);U.uStU.value=Math.max(0,Math.min(126.999,(_stLv-SPY0)/SPDY))}return _stLv}
function stWN(x,y,z){const S3=THREE.MathUtils.smoothstep,k=S3(y,1.372,1.39);return(1-S3(Math.abs(x),.025-.009*k,.045-.022*k))*S3(y,1.215,1.245)*(1-S3(y,1.405,1.435))*S3(z-(.101-.497*(y-1.246)),-.03,-.012)}
function stW(x,y,z){const S3=THREE.MathUtils.smoothstep;return(1-S3(Math.abs(x),.025,.055))*S3(y,1.215,1.245)*(1-S3(y,1.405,1.435))*S3(z-(.101-.497*(y-1.246)),-.03,-.012)}
function spInit(){if(!M.rig2)return;{const r=M.rg&&M.rg.find(r=>r[1]===5);if(r)U.uBrS.value.set(r[5],r[6],r[7])}const B=M.rig2.br,S3=THREE.MathUtils.smoothstep,y0=B[0][0],y1=B[B.length-1][0];U.uBrY.value=y1;SPB=new Float32Array(SPN*2*4);
  for(let j=0;j<SPN;j++){const y=SPY0+j*SPDY;let k=0;while(k<B.length-2&&B[k+1][0]<y)k++;const a=B[k],b=B[k+1],f=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));for(let c=0;c<3;c++){SPB[j*4+c]=a[1+c]+(b[1+c]-a[1+c])*f;SPB[(SPN+j)*4+c]=a[4+c]+(b[4+c]-a[4+c])*f}SPB[j*4+3]=S3(y,y0-.03,y0)*(1-S3(y,y1+.005,y1+.06))}}
const _spU={get tr(){return U.uTr.value},get tw(){return U.uTw.value},get pv(){return U.uPv.value},get nk(){return U.uNk.value}};
function spGet(S){S=S||_spU;const T=S.tr,K=S.nk||_v4z,tw=S.tw||0,pvy=S.pv?S.pv.y:0,N=U.uNy.value,Y=U.uPy.value,key=[T.x,T.y,T.z,T.w,tw,pvy,K.x,K.y,K.z,K.w,N.x,N.y,N.z,SPB?1:0,U.uWz.value[3]].join();
  let sp=S.sp;if(!sp){const d=new Float32Array(SPN*8*4);sp=S.sp={d,t:new THREE.DataTexture(d,SPN,8,THREE.RGBAFormat,THREE.FloatType),k:''}}if(sp.k===key)return sp;sp.k=key;const d=sp.d,S3=THREE.MathUtils.smoothstep,NS=10,h=SPDY/NS;
  /* выдвижение головы: до конца размаха – поворотами сегментов, остаток – сдвигом */const nP=K.z>=0?NKC.p:NKC.q,nA=Math.min(1.15,Math.abs(K.z)/(K.z>=0?NKP1:NKQ1)),nZ=K.z-(nA?nkShift(nP,nA):0);
  const qn=(y,o)=>o.setFromAxisAngle(_AZ,K.y*spF(NKC.l,y)-K.w*spF(NKC.cr,y)).multiply(_qa.setFromAxisAngle(_AX,K.x*spF(K.x<0?NKC.e:NKC.f,y)+nA*spF(nP,y))).multiply(_qb.setFromAxisAngle(_AY,K.w*spF(NKC.r,y)-K.y*spF(NKC.cl,y)));
  /* окно по умолчанию – доли по сегментам; своё окно сцены (сутулость, наклон только поясницей) – как задано; поворот всегда по сегментам: поясница почти не вращается */const dW=Math.abs(T.w-1.3)<.005&&T.z<.951;
  const qt=(y,o)=>{const f=S3(y,T.z,T.w),g=S3(y,Y.x,Y.y);return o.setFromAxisAngle(_AX,T.y*(dW?spF(T.y<0?SPC.e:SPC.f,y):f)-pvy*g).multiply(_qa.setFromAxisAngle(_AZ,T.x*(dW?spF(SPC.l,y):f)-tw*spF(SPC.cr,y))).multiply(_qb.setFromAxisAngle(_AY,tw*spF(SPC.r,y)-(dW?T.x*spF(SPC.cl,y):0)))};
  /* строки 0–1 – шея по позвонкам (доли сегментов), 6–7 – ткани перед позвоночником: горло, гортань, подъязычная кость, жевательные мышцы и околоушная область. Они не повторяют резкий поворот между первым и вторым позвонками, а скручиваются плавно по всей шее и выше уровня второго позвонка идут вместе с головой; при выдвижении головы смещаются без наклона */const nY1=M.neck?M.neck.y1:N.y,qv=(y,o)=>{const f=S3(y,N.x,nY1);return o.setFromAxisAngle(_AZ,K.y*f).multiply(_qa.setFromAxisAngle(_AX,K.x*f)).multiply(_qb.setFromAxisAngle(_AY,K.w*f))};
  for(const [row,qf,tr] of [[0,qn,false],[2,qt,true],[6,qv,false]]){let Sx=0,Sy=SPY0,Sz=tr?zaxY(SPY0):N.z,lx=0,ly=0,lz=0,lw=1;
    for(let j=0;j<SPN;j++){const y=SPY0+j*SPDY;if(j>0)for(let k=0;k<NS;k++){const u=y-SPDY+(k+.5)*h;qf(u,_qc);_sv.set(0,1,tr?(zaxY(u+h*.5)-zaxY(u-h*.5))/h:0).applyQuaternion(_qc);Sx+=_sv.x*h;Sy+=_sv.y*h;Sz+=_sv.z*h}
      qf(y,_qc);if(_qc.x*lx+_qc.y*ly+_qc.z*lz+_qc.w*lw<0)_qc.set(-_qc.x,-_qc.y,-_qc.z,-_qc.w);lx=_qc.x;ly=_qc.y;lz=_qc.z;lw=_qc.w;
      const o=(row*SPN+j)*4,o2=((row+1)*SPN+j)*4;d[o]=_qc.x;d[o+1]=_qc.y;d[o+2]=_qc.z;d[o+3]=_qc.w;d[o2]=Sx;d[o2+1]=Sy;d[o2+2]=Sz+(tr?0:row?K.z*S3(y,N.x,nY1):nZ*S3(y,N.x,N.y));d[o2+3]=tr?zaxY(y):0}}
  {const a=(1*SPN+SPN-1)*4,b=(7*SPN+SPN-1)*4,dx=d[a]-d[b],dy=d[a+1]-d[b+1],dz=d[a+2]-d[b+2];sp.nv=!!(K.x||K.y||K.z||K.w);for(let j=0;j<SPN;j++){const f=S3(SPY0+j*SPDY,N.x,N.y),o=(7*SPN+j)*4;d[o]+=dx*f;d[o+1]+=dy*f;d[o+2]+=dz*f}}
  if(SPB)d.set(SPB,4*SPN*4);sp.t.needsUpdate=true;return sp}
/* точка по таблице: row 0 – шея, 2 – корпус; idx – уровень (для кости – уровень её опорной точки) */
function spApply(S,row,idx,v,z0){const sp0=spGet(S);if(row===0&&sp0.nv){const w=THREE.MathUtils.smoothstep((z0==null?v.z:z0)-U.uNy.value.z,.018,.04);if(w>0){const a=w<1?_spv.copy(v):null;spApply(S,6,idx,v);if(a){spApply(S,-1,idx,a);v.lerp(a,1-w)}return v}}if(row<0)row=0;const d=sp0.d,u=Math.max(0,Math.min(126.999,(idx-SPY0)/SPDY)),j=Math.floor(u),f=u-j,a=(row*SPN+j)*4,b=a+4,a2=((row+1)*SPN+j)*4,b2=a2+4,l=(o)=>d[o]+(d[o+4]-d[o])*f;
  _spq.set(l(a),l(a+1),l(a+2),l(a+3)).normalize();const zc=row===0||row===6?U.uNy.value.z:l(a2+3);v.y-=SPY0+u*SPDY;v.z-=zc;v.applyQuaternion(_spq);v.x+=l(a2);v.y+=l(a2+1);v.z+=l(a2+2);return v}
const _spv=new THREE.Vector3();
function trunkPt(v,S,yq,wL,unc){S=S||_spU;const kL=1-(wL||0),ti=yq==null?wpY(v.x,v.y,v.z):yq;
  if(kL>0){if(kL<1)_sv2.copy(v);spApply(S,2,ti,v);if(kL<1)v.lerp(_sv2,1-kL)}
  const pv=S.pv,pa=pv?(pv.x+pv.y)*kL*(yq==null||unc?THREE.MathUtils.smoothstep(ti,.6,.66):1):0;if(pa){const H=U.uHip.value[0];rotYZ(v,H.y,H.z,pa)}return v}
const _hf=new THREE.Vector3(),_hn=new THREE.Vector3(),_hw=new THREE.Vector3(),_hx=new THREE.Vector3();
/* кисть: сгибание пальцев дугой от пястно-фаланговых суставов, затем сгибание и отведение в запястье – как в шейдере */
const _ho=new THREE.Vector3(),_ht=new THREE.Vector3(),_hq=new THREE.Vector3(),_hy=new THREE.Vector3(),_hz=new THREE.Vector3();
function handPt(sd,p,hd,tz){if(Math.abs(hd.x)+Math.abs(hd.y)+hd.z<1e-4)return p;const R=M.rig[sd];if(!R.pn)return p;const fa=_hf.fromArray(R.fa),pn=_hn.fromArray(R.pn),wr=_hw.fromArray(R.wr),t=(p.x-wr.x)*fa.x+(p.y-wr.y)*fa.y+(p.z-wr.z)*fa.z;if(t<=-.012)return p;
  if(hd.z>1e-3&&R.fg){const T=R.th,to=_ho.fromArray(T.o),ta=_ht.fromArray(T.a),ts=(p.x-to.x)*ta.x+(p.y-to.y)*ta.y+(p.z-to.z)*ta.z,rd=_hq.copy(p).sub(to).addScaledVector(ta,-ts).length(),SS=THREE.MathUtils.smoothstep,wt=Math.max((1-SS(rd,T.r*1.6,T.r*2.6)),tz>.5?tz*2-1:0)*SS(ts,-.014,.004),hx=_hx.crossVectors(fa,pn).normalize();
    const rot=(pv,ax,a)=>{if(a)p.sub(pv).applyAxisAngle(ax,a).add(pv)};
    if(wt>1e-3){const c=hd.z/4.3*wt,tx=_hy.crossVectors(ta,_hq.fromArray(T.f)).normalize();rot(_hq.copy(to).addScaledVector(ta,T.ip),tx,c*.9*SS(ts,T.ip-.006,T.ip+.006));rot(_hq.copy(to).addScaledVector(ta,T.mcp),tx,c*.6*SS(ts,T.mcp-.006,T.mcp+.006));rot(to,tx,c*.8*SS(ts,-.012,.008))}
    const cf=hd.z*(1-wt);if(t-R.mcp>-.03&&cf>1e-3){const fu=(p.x-wr.x)*hx.x+(p.y-wr.y)*hx.y+(p.z-wr.z)*hx.z,F=R.fg,k=fu<F[1][0]?0:fu<F[2][0]?1:2,e=Math.max(0,Math.min(1,(fu-F[k][0])/(F[k+1][0]-F[k][0]))),J=[1,2,3].map(q=>F[k][q]+(F[k+1][q]-F[k][q])*e),G=R.fgd,dj=[0,1,2].map(q=>G?G[k][q]+(G[k+1][q]-G[k][q])*e:R.fdn),pj=q=>_hq.copy(wr).addScaledVector(pn,dj[q]).addScaledVector(fa,J[q]);
      rot(pj(2),hx,cf*.24*SS(t,J[2]-.007,J[2]+.007));rot(pj(1),hx,cf*.4*SS(t,J[1]-.007,J[1]+.007));rot(pj(0),hx,cf*.36*SS(t,J[0]-.009,J[0]+.009))}}
  const ww=THREE.MathUtils.smoothstep(t,-.012,.014),ax=_hx.crossVectors(fa,pn).normalize();return p.sub(wr).applyAxisAngle(pn,hd.y*ww).applyAxisAngle(ax,hd.x*ww).add(wr)}
const _pa=new THREE.Vector3(),_pd=new THREE.Vector3();
/* пронация: поворот вокруг оси «головка лучевой – головка локтевой»; full – кисть и лучевая кость, иначе вес растёт к запястью */
/* веса из data/tw.png: часть → 4 байта на вершину; точка берёт вес ближайшей вершины своей части */
let TWD=null;const twC=new Map();
async function twLoad(){if(!M.tw)return;const b=new Uint8Array(await loadChk('data/tw.png'+AV,M.tw.n,M.fh&&M.fh.tw)),mp=new Map(),off={},vo={};let N=0;for(const i of M.tw.p)N+=parts[i].v;parts.forEach((p,i)=>{if(!(p.sysId in off))off[p.sysId]=0;vo[i]=off[p.sysId];off[p.sysId]+=p.v});
  const arr={};let o=0;for(const i of M.tw.p){const p=parts[i],me=meshes[p.sysId],a=arr[p.sysId]||(arr[p.sysId]=new Uint8Array(me.geometry.attributes.position.count*4)),k=vo[i]*4;for(let j=0;j<p.v;j++)for(let c=0;c<4;c++)a[k+j*4+c]=b[c*N+o+j];mp.set(i,k/4);o+=p.v}
  if(o!==N||N*4!==M.tw.n)throw new Error('tw');for(const id in arr)meshes[id].geometry.setAttribute('tw',new THREE.BufferAttribute(arr[id],4,true));TWD={mp,arr};twC.clear();if(SK2){SK2=null;sk2Build()}dirty=true}
function twOf(i,pt){if(!TWD)return null;const vo=TWD.mp.get(i);if(vo===undefined)return null;const key=i+':'+pt[0].toFixed(4)+'_'+pt[1].toFixed(4)+'_'+pt[2].toFixed(4);let r=twC.get(key);if(r)return r;const p=parts[i],pos=meshes[p.sysId].geometry.attributes.position.array,a=TWD.arr[p.sysId],mn=M.min,ex=M.ext,q=[0,1,2].map(k=>(pt[k]-mn[k])/ex[k]*65535);let b=0,m=1e18;
  for(let j=vo;j<vo+p.v;j++){const d=((pos[j*3]-q[0])*ex[0])**2+((pos[j*3+1]-q[1])*ex[1])**2+((pos[j*3+2]-q[2])*ex[2])**2;if(d<m){m=d;b=j}}r=[a[b*4]/255,a[b*4+1]/255,a[b*4+2]/254,(a[b*4+3]-1)/254];if(twC.size>60000)twC.clear();twC.set(key,r);return r}
const _tq=[new THREE.Quaternion(),new THREE.Quaternion()],_tx=new THREE.Vector3(),_tp=new THREE.Vector3();
/* поворот плечевой кости относительно лопатки: [вокруг оси плеча, наклон] */
function shTwist(S,H,ha){const q=_tq[0].setFromRotationMatrix(S).conjugate().multiply(_tq[1].setFromRotationMatrix(H)),d=q.x*ha[0]+q.y*ha[1]+q.z*ha[2];let t=2*Math.atan2(d,q.w);if(t>Math.PI)t-=2*Math.PI;if(t<-Math.PI)t+=2*Math.PI;const n=Math.hypot(d,q.w),f=THREE.MathUtils.smoothstep(n,.2,.5);return[t*f,2*Math.acos(Math.min(1,n)),f]}
const rotAx=(v,o,ax,a)=>{_tp.fromArray(o);return v.sub(_tp).applyAxisAngle(_tx.fromArray(ax),a).add(_tp)};
const radAx=(v,o,ax,k)=>{_tp.fromArray(o);_tx.fromArray(ax);v.sub(_tp);const h=v.dot(_tx);return v.addScaledVector(_tx,-h).multiplyScalar(k).addScaledVector(_tx,h).add(_tp)};
const twHip=(t,w)=>t?Math.max(t[2],Math.min(w,t[3])):w;
function pronPt(sd,v,S,full,tx){const R=M.rig[sd],pr=(S&&S.pr?S.pr:U.uPr.value)[sd===1?'x':'y'];if(!pr||!R.pd||full===null)return v;_pa.fromArray(R.pa);_pd.fromArray(R.pd);const sl=(v.x-_pa.x)*_pd.x+(v.y-_pa.y)*_pd.y+(v.z-_pa.z)*_pd.z,w=full?1:tx!==undefined?tx:THREE.MathUtils.smoothstep(sl,.03,.235);if(!w)return v;const sq=Math.sin(Math.PI*w)*Math.sin(pr*.5),k=1-.3*sq*sq;v.sub(_pa).addScaledVector(_pd,-sl).multiplyScalar(k).addScaledVector(_pd,sl);return v.applyAxisAngle(_pd,pr*w).add(_pa)}
function posePoint(sd,bone,pt,S){if(bone===2&&pt===M.rig[sd].gh)bone=3;const B=S?S.bones:U.uBone.value,o=sd===1?0:5,v=new THREE.Vector3().fromArray(pt);if(bone===5){handPt(sd,v,(S&&S.hd?S.hd:U.uHd.value)[sd-1]);pronPt(sd,v,S,true)}else if(bone===4)pronPt(sd,v,S);return trunkPt(v.applyMatrix4(B[bone+o]),S,9)}
function rotYZ(v,cy,cz,a){const dy=v.y-cy,dz=v.z-cz,c=Math.cos(a),s=Math.sin(a);v.y=cy+dy*c-dz*s;v.z=cz+dy*s+dz*c;return v}
/* точка головы и шеи после наклона, выноса и наклона корпуса */
function neckPoint(pt,S){const v=new THREE.Vector3().fromArray(pt);spApply(S,0,nkY(pt[0],pt[1],pt[2]),v);return trunkPt(v,S,wpY(pt[0],pt[1],pt[2]),0,true)}
/* точка голени и стопы после сгибания в тазобедренном и коленном суставах */
function toePt(sd,v,S,w3){const te=S.toe?(sd===1?S.toe.x:S.toe.y):0,R=M.rig[sd];if(!te||!R.tj)return v;const T=R.tj,ax=Math.abs(v.x)-U.uTs.value*v.z;let k=0;while(k<3&&ax>=T[k+1][0])k++;const e=Math.max(0,Math.min(1,(ax-T[k][0])/(T[k+1][0]-T[k][0]))),ty=T[k][1]+(T[k+1][1]-T[k][1])*e,zm=T[k][2]+(T[k+1][2]-T[k][2])*e,wt=(w3==null?1:w3)*THREE.MathUtils.smoothstep(v.z,zm-.008,zm+.012)*(1-THREE.MathUtils.smoothstep(v.y-M.min[1],.05,.075));return wt?rotYZ(v,ty,zm,-te*wt):v}
const _lA=new THREE.Vector3(),_lB=new THREE.Vector3();
/* отведение и поворот бедра, колено внутрь-наружу: то же, что в шейдере */
/* голеностоп: свободная стопа сгибается вокруг оси через лодыжки, стоящая – в плоскости колена; подтаранный сустав – вокруг своей косой оси */
const ANK_A1=[[.874,-.139,-.465],[.874,.139,.465]],ANK_A2=[[-.078,.669,.739],[.078,.669,.739]];
function ankRot(sd,v,S,A,th0,g){const kf=S.ks?(sd>1?S.ks.y:S.ks.x):0;if(kf<.001)return rotYZ(v,A.y,A.z,g);const a=ANK_A1[sd-1],c=Math.cos(th0),s=Math.sin(th0);_ksA.set(1+(a[0]-1)*kf,(a[1]*c-a[2]*s)*kf,(a[1]*s+a[2]*c)*kf).normalize();return v.sub(A).applyAxisAngle(_ksA,g).add(A)}
function fevRot(sd,v,A,th,fr){const a=ANK_A2[sd-1],R=M.rig[sd],c=Math.cos(th),s=Math.sin(th),dy=-.018,dz=0;_ksA.set(a[0],a[1]*c-a[2]*s,a[1]*s+a[2]*c);_ksP.set(R.ank[0]+(sd===1?.004:-.004),A.y+dy*c-dz*s,A.z+dy*s+dz*c);return v.sub(_ksP).applyAxisAngle(_ksA,fr).add(_ksP)}
/* доворот колена: угол поворота голени внутрь по углу сгибания (рад); ось – от центра голеностопа к внутреннему мыщелку */
const kneeScrew=b=>.349066*Math.sin(1.5708*Math.max(0,Math.min(1,b/2.0944))),_ksA=new THREE.Vector3(),_ksP=new THREE.Vector3();
function kneeTwist(sd,v,S,knx,K,A,b,w){const sg=sd>1?-1:1,ks=S.ks?(sd>1?S.ks.y:S.ks.x):0,ps=-ks*kneeScrew(b)*sg*w;if(Math.abs(ps)<1e-4)return v;_ksP.set(knx-sg*.0205,K.y,K.z);_ksA.copy(_ksP).sub(A).normalize();return v.sub(_ksP).applyAxisAngle(_ksA,ps).add(_ksP)}
/* стопа свободна, если её подошва выше самой низкой точки ног и таза: от 1 до 6 см поворот плавно включается */
function kneeFree(S){let lo=1e9;const h=[0,0];for(const q of[1,2]){const R=M.rig[q],p=soleW(S,q);h[q-1]=Math.min(p[0].y,p[1].y,p[2].y,p[3].y);lo=Math.min(lo,h[q-1],legPoint(q,R.kn,S,true).applyMatrix4(S.root).y-.05,legPoint(q,R.hip,S,true).applyMatrix4(S.root).y-.1)}
  const ss=THREE.MathUtils.smoothstep;S.ks.set(ss(h[0]-lo,.012,.06),ss(h[1]-lo,.012,.06));
  /* свод стопы: вес тела делится между стоящими стопами; сидя на стопы приходится около пятой части веса, лёжа и на коленях – ничего */
  let kn=1e9,hp=1e9;for(const q of[1,2]){const R=M.rig[q];kn=Math.min(kn,legPoint(q,R.kn,S,true).applyMatrix4(S.root).y-.05);hp=Math.min(hp,legPoint(q,R.hip,S,true).applyMatrix4(S.root).y-.1)}
  const sc=SCN[mv.sc],up=kn-lo>.06&&hp-lo>.04&&!(sc&&sc.lie)?(mv.seat?.2:1):0,a=1-S.ks.x,b=1-S.ks.y,t=a+b,dr=x=>.009*(1-Math.exp(-2.7*x))/.9328;S.arch.set(t>1e-3?dr(up*a/t)*a:0,t>1e-3?dr(up*b/t)*b:0)}
function hipX(sd,v,S,A,w1,kw){const H=M.rig[sd].hip,kv=S.kv?(sd===1?S.kv.x:S.kv.y)*w1*kw:0,g=S.hab?(sd===1?S.hab.x:S.hab.z)*w1:0,b=S.hab?(sd===1?S.hab.y:S.hab.w)*w1:0;
  if(kv){_lB.set(A.x-H[0],A.y-H[1],A.z-H[2]).normalize();v.x-=H[0];v.y-=H[1];v.z-=H[2];v.applyAxisAngle(_lB,kv);v.x+=H[0];v.y+=H[1];v.z+=H[2]}
  if(g){const c=Math.cos(g),q=Math.sin(g),x=v.x-H[0],y=v.y-H[1];v.x=H[0]+x*c-y*q;v.y=H[1]+x*q+y*c}
  if(b){const c=Math.cos(b),q=Math.sin(b),x=v.x-H[0],z=v.z-H[2];v.x=H[0]+x*c+z*q;v.z=H[2]-x*q+z*c}return v}
function legPoint(sd,pt,S,thigh,foot){const R=M.rig[sd],L=S.leg,a=sd===1?L.x:L.z,b=sd===1?L.y:L.w,v=new THREE.Vector3().fromArray(pt),k=rotYZ(new THREE.Vector3().fromArray(R.kn),R.hip[1],R.hip[2],a);if(foot)toePt(sd,v,S);
  rotYZ(v,R.hip[1],R.hip[2],a);const A=rotYZ(rotYZ(_lA.fromArray(R.ank),R.hip[1],R.hip[2],a),k.y,k.z,b);
  if(!thigh){rotYZ(v,k.y,k.z,b);const gA=S.ank?(sd===1?S.ank.x:S.ank.y):0;if(foot){if(gA)ankRot(sd,v,S,A,a+b,gA);const fr=S.fev?(sd===1?S.fev.x:S.fev.y):0;if(fr)fevRot(sd,v,A,a+b+gA,fr)}}
  if(!thigh)kneeTwist(sd,v,S,R.kn[0],k,A,b,1);return hipX(sd,v,S,A,1,foot?0:1)}
/* ===== Новая кожа мышц плечевого пояса (туловище–лопатка, широчайшая, большая грудная): смешивание поворотов костей (dual quaternion); веса – по линии волокон, у трапеции – по расстоянию до костей ===== */
let SK2=null,DLT=[.15,.85];
function sk2Region(p){if(p.sysId!=='muscular'||!p.skin||!p.side)return false;const code=p.skin[0]%1000,md=Math.floor(code/100),bA=Math.floor(code%100/10),bB=code%10;
  if(/sternocleidomastoid|omohyoid|deltoid|infraspinatus|supraspinatus|subscapularis|teres|biceps|triceps|brachialis|pronator|anconeus/i.test(p.en))return false;return(md===1&&bA<=2&&bB>=1&&bB<=3)||(md===2&&(bA===2||bA===1&&/deltoid/i.test(p.en)))}
let SK2IT=8;
function sk2Build(){if(SK2||!M.rig)return;const _t0=performance.now();const sk=meshes.skeletal;if(!sk)return;const pos=sk.geometry.attributes.position.array,mn=M.min,ex=M.ext,dec=(j,o)=>[pos[j*3]/65535*ex[0]+mn[0],pos[j*3+1]/65535*ex[1]+mn[1],pos[j*3+2]/65535*ex[2]+mn[2]];
  const off={};for(let i=0;i<parts.length;i++){const p=parts[i];if(!(p.sysId in off))off[p.sysId]=0;p._vo=off[p.sysId];off[p.sysId]+=p.v}
  const take=(re,side,n)=>{const out=[];parts.forEach(p=>{if(p.sysId!=='skeletal'||!re.test(p.en))return;if(side&&p.side!==side)return;const st=Math.max(1,Math.floor(p.v/n));for(let j=0;j<p.v;j+=st)out.push(dec(p._vo+j))});return out};
  const T=take(/rib|sternum|manubrium|xiphoid|thoracic vertebra|costal cartilage|cervical vertebra|^Axis|^Atlas/i,0,60),B={};
  for(const sd of[1,2])B[sd]={C:take(/clavicle/i,sd,500),S:take(/scapula/i,sd,700),H:take(/humerus/i,sd,900).filter(q=>q[1]>M.rig[sd].gh[1]-.13)};
  const nd=(A,x,y,z)=>{let m=1e9;for(const q of A){const d=(q[0]-x)**2+(q[1]-y)**2+(q[2]-z)**2;if(d<m)m=d}return Math.sqrt(m)};
  const W=(sd,x,y,z)=>{const b=B[sd],ds=[nd(T,x,y,z),nd(b.C,x,y,z),nd(b.S,x,y,z),nd(b.H,x,y,z)],w=ds.map(d=>Math.pow(1/Math.max(d,.006),4)),t=w[0]+w[1]+w[2]+w[3];return w.map(v=>v/t)};
  const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const WP=(i,x,y,z)=>{const p=parts[i],code=p.skin[0]%1000,md=Math.floor(code/100);if(md===2&&/deltoid/i.test(p.en)){const R=M.rig[p.side],a0=R.ac,e=[0,1,2].map(k=>R.gh[k]+(R.el[k]-R.gh[k])*.42),d=[e[0]-a0[0],e[1]-a0[1],e[2]-a0[2]],dd=d[0]*d[0]+d[1]*d[1]+d[2]*d[2],
      t=ss(DLT[0],DLT[1],((x-a0[0])*d[0]+(y-a0[1])*d[1]+(z-a0[2])*d[2])/dd),w=[0,0,0,0];w[Math.floor(code%100/10)]+=1-t;w[3]+=t;return w}if(md!==1||/trapezius/i.test(p.en))return W(p.side,x,y,z);const bA=Math.floor(code%100/10),bB=code%10,o=NT+i*4,
    t=ss(.12,.92,((x-skData[i*4])*skData[o]+(y-skData[i*4+1])*skData[o+1]+(z-skData[i*4+2])*skData[o+2])/Math.max(skData[o+3],1e-4)),w=[0,0,0,0];if(bB===3&&bA<2){const mid=/pectoralis major/i.test(p.en)?1:2;w[bA]+=(1-t)*(1-t);w[mid]+=2*t*(1-t);w[3]+=t*t}else{w[bA]+=1-t;w[bB]+=t}return w};
  SK2={W,WP,reg:new Set(),wv:new Map()};const g=meshes.muscular.geometry,mp=g.attributes.position.array,sw=g.attributes.skw.array,gi=g.index.array;
  {let io=0;for(let i=0;i<parts.length;i++){const p=parts[i];if(p.sysId!=='muscular')continue;p._io=io;io+=p.n}}
  /* веса костей сглаживаются по сетке мышцы: без резких скачков между соседними вершинами поверхность не рвётся при больших углах в плече */
  const WM=new Map();parts.forEach((p,i)=>{if(!sk2Region(p))return;SK2.reg.add(i);const n=p.v,w=new Float32Array(n*4);
    for(let j=0;j<n;j++){const v=p._vo+j,x=mp[v*3]/65535*ex[0]+mn[0],y=mp[v*3+1]/65535*ex[1]+mn[1],z=mp[v*3+2]/65535*ex[2]+mn[2],q=WP(i,x,y,z);w.set(q,j*4)}
    if(!/deltoid|pectoralis major/i.test(p.en)){const nb=Array.from({length:n},()=>[]);for(let t=p._io;t<p._io+p.n;t+=3){const a=gi[t]-p._vo,b=gi[t+1]-p._vo,c=gi[t+2]-p._vo;nb[a].push(b,c);nb[b].push(a,c);nb[c].push(a,b)}
      const w2=new Float32Array(n*4);for(let it=0;it<SK2IT;it++){for(let j=0;j<n;j++){const L=nb[j];for(let k=0;k<4;k++){let sum=0;for(const q of L)sum+=w[q*4+k];w2[j*4+k]=L.length?.5*w[j*4+k]+.5*sum/L.length:w[j*4+k]}}w.set(w2)}}
    if(TWD&&TWD.mp.has(i)){const a=TWD.arr.muscular,o=TWD.mp.get(i);for(let j=0;j<n;j++){const q=a[(o+j)*4+1]/255;if(q>0){for(let k=0;k<4;k++)w[j*4+k]*=1-q;w[j*4]+=q}}}WM.set(i,w)});
  /* части большой грудной лежат внахлёст: веса берутся из общего сглаженного поля (радиус 3 см), поэтому соседние листы у шва движутся вместе и не протыкают друг друга при поднятой руке */
  for(const sd of[1,2])for(const rx of[/pectoralis major/i,/trapezius/i]){const L=[...WM.keys()].filter(i=>parts[i].side===sd&&rx.test(parts[i].en));let N=0;L.forEach(i=>N+=parts[i].v);const X=new Float32Array(N*3),O=new Float32Array(N*4),R2=.03*.03,G2=2*.011*.011;let o=0;
    for(const i of L){const p=parts[i],w=WM.get(i);for(let j=0;j<p.v;j++,o++){for(let k=0;k<3;k++)X[o*3+k]=mp[(p._vo+j)*3+k]/65535*ex[k]+mn[k];for(let k=0;k<4;k++)O[o*4+k]=w[j*4+k]}}o=0;
    for(const i of L){const p=parts[i],w=WM.get(i);for(let j=0;j<p.v;j++,o++){const x=X[o*3],y=X[o*3+1],z=X[o*3+2];let a=0,b=0,c=0,d=0,t=0;for(let q=0;q<N;q++){const dx=X[q*3]-x;if(dx>.03||dx<-.03)continue;const dy=X[q*3+1]-y,dz=X[q*3+2]-z,r=dx*dx+dy*dy+dz*dz;if(r>R2)continue;const e=Math.exp(-r/G2);t+=e;a+=e*O[q*4];b+=e*O[q*4+1];c+=e*O[q*4+2];d+=e*O[q*4+3]}w[j*4]=a/t;w[j*4+1]=b/t;w[j*4+2]=c/t;w[j*4+3]=d/t}}}
  {const am=meshes.attach,ap=am&&am.geometry.attributes.position.array;if(ap)WM.forEach((w,i)=>{const e=padsOf(i);if(!e||/pectoralis major|trapezius|deltoid/i.test(parts[i].en))return;/* у большой грудной, трапеции и дельтовидной веса общие для соседних листов – их не трогаем */const p=parts[i],G=[[],[],[],[]];
    for(const j of e.o.concat(e.i)){const q=parts[j],h=parts[q.host];if(!h||q._vo==null||!q.loaded)continue;const c=/clavicle/i.test(h.en)?1:/scapula/i.test(h.en)?2:/humerus/i.test(h.en)?3:0,st=Math.max(1,Math.floor(q.v/120));for(let t=0;t<q.v;t+=st){const v=(q._vo+t)*3;G[c].push(ap[v]/65535*ex[0]+mn[0],ap[v+1]/65535*ex[1]+mn[1],ap[v+2]/65535*ex[2]+mn[2])}}
    for(let j=0;j<p.v;j++){const v=p._vo+j,x=mp[v*3]/65535*ex[0]+mn[0],y=mp[v*3+1]/65535*ex[1]+mn[1],z=mp[v*3+2]/65535*ex[2]+mn[2];for(let c=0;c<4;c++){const L=G[c];if(!L.length)continue;let m=1e9;for(let t=0;t<L.length;t+=3){const d=(L[t]-x)**2+(L[t+1]-y)**2+(L[t+2]-z)**2;if(d<m)m=d}const tP=1-ss(.003,.02,Math.sqrt(m));if(tP>0){for(let k=0;k<4;k++)w[j*4+k]*=1-tP;w[j*4+c]+=tP}}}})}
  WM.forEach((w,i)=>{const p=parts[i],n=p.v;
    for(let j=0;j<n;j++){const v=p._vo+j;sw[v*4]=Math.round(w[j*4]*65535);sw[v*4+1]=Math.round(w[j*4+1]*65535);sw[v*4+2]=Math.round(w[j*4+2]*65535);sw[v*4+3]=Math.round(w[j*4+3]*.49*65535);
      SK2.wv.set(i+':'+mp[v*3]+'_'+mp[v*3+1]+'_'+mp[v*3+2],[w[j*4],w[j*4+1],w[j*4+2],w[j*4+3]])}});
  {const fm=meshes.fascia;if(fm){const C=.012,H=new Map(),key=(a,b,c)=>(a+500)*1e6+(b+500)*1e3+c+500,fp=fm.geometry.attributes.position.array,fw=new Uint16Array(fp.length/3*4);for(let j=3;j<fw.length;j+=4)fw[j]=65535;
    WM.forEach((w,i)=>{const p=parts[i];for(let j=0;j<p.v;j++){const v=p._vo+j,x=mp[v*3]/65535*ex[0]+mn[0],y=mp[v*3+1]/65535*ex[1]+mn[1],z=mp[v*3+2]/65535*ex[2]+mn[2],k=key(Math.floor(x/C),Math.floor(y/C),Math.floor(z/C));let L=H.get(k);if(!L)H.set(k,L=[]);L.push(x,y,z,w[j*4],w[j*4+1],w[j*4+2],w[j*4+3])}});
    let o=0;parts.forEach(p=>{if(p.sysId!=='fascia')return;if(p.side&&p.skin&&FASSK.test(p.en)){const n=p.v,W4=new Float32Array(n*4);for(let j=0;j<n;j++){const v=o+j,x=fp[v*3]/65535*ex[0]+mn[0],y=fp[v*3+1]/65535*ex[1]+mn[1],z=fp[v*3+2]/65535*ex[2]+mn[2],a=Math.floor(x/C),b=Math.floor(y/C),c=Math.floor(z/C),s=[0,0,0,0];let t=0;
        for(let R=1;R<4&&!t;R++)for(let da=-R;da<=R;da++)for(let db=-R;db<=R;db++)for(let dc=-R;dc<=R;dc++){const L=H.get(key(a+da,b+db,c+dc));if(L)for(let q=0;q<L.length;q+=7){const d=(L[q]-x)**2+(L[q+1]-y)**2+(L[q+2]-z)**2,e=Math.exp(-d/(2*(.004*R)**2));t+=e;for(let k=0;k<4;k++)s[k]+=e*L[q+3+k]}}
        if(t>1e-12)for(let k=0;k<4;k++)W4[j*4+k]=s[k]/t;else W4[j*4]=1}
      for(let j=0;j<n;j++){const v=(o+j)*4;for(let k=0;k<3;k++)fw[v+k]=Math.round(W4[j*4+k]*65535);fw[v+3]=Math.round(W4[j*4+3]*.49*65535)}}o+=p.v});fm.geometry.setAttribute('skw',new THREE.BufferAttribute(fw,4,true))}}
  g.attributes.skw.needsUpdate=true;U.uSk2.value=1;window.__sk2t=[Math.round(performance.now()-_t0),SK2.reg.size]}
const _dq=[new THREE.Quaternion(),new THREE.Quaternion()],_dv=new THREE.Vector3(),_dm=new THREE.Vector3(),_ds=new THREE.Vector3();
function envInit(){const E=M.benv;if(!E)return;const n=E.nx*E.ny,d=new Float32Array(n*4);for(let k=0;k<n;k++)d[k*4]=E.v[k]*1e-4;const t=new THREE.DataTexture(d,E.nx,E.ny,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;U.tEnv.value=t;U.uEv.value.set(E.dx,E.y0,E.nx,E.ny);
  const I=[];parts.forEach((p,i)=>{if(p.sysId==='muscular'&&/trapezius/.test(p.en))I.push(i)});const g=I.findIndex((v,k)=>k&&v>I[k-1]+1);U.uTrI.value.set(I[0]-.5,I[g<0?I.length-1:g-1]+.5,g<0?-9:I[g]-.5,g<0?-9:I[I.length-1]+.5)}
function envZ(x,y){const E=M.benv,u=Math.min(Math.abs(x)/E.dx,E.nx-1.001),v=Math.max(0,Math.min((y-E.y0)/E.dy,E.ny-1.001)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,q=(p,r)=>E.v[r*E.nx+p]*1e-4;return(q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}
function sk2Point(i,p,B,r0){const p0=r0?new THREE.Vector3(r0[0],r0[1],r0[2]):p.clone(),sd=parts[i].side,o=sd>1?5:0,mn=M.min,ex=M.ext,wn=stWN(p0.x,p0.y,p0.z);let w=SK2.wv.get(i+':'+Math.round((p0.x-mn[0])/ex[0]*65535)+'_'+Math.round((p0.y-mn[1])/ex[1]*65535)+'_'+Math.round((p0.z-mn[2])/ex[2]*65535))||SK2.WP(i,p0.x,p0.y,p0.z);if(wn>0){const sm=(w[0]+w[1]+w[2]+w[3])||1;w=[w[0]/sm*(1-wn)+wn,w[1]/sm*(1-wn),w[2]/sm*(1-wn),w[3]/sm*(1-wn)]}const Ms=[B[0],B[1+o],B[2+o],B[3+o]],R=new THREE.Vector4(0,0,0,0),D=new THREE.Vector4(0,0,0,0);
  const c=parts[i].skin[0]%1000,kD=Math.floor(c/100)===1&&Math.floor(c%100/10)<2&&c%10===3?U.uSk2K.value:1,pL=new THREE.Vector3();if(kD<1)Ms.forEach((m,k)=>{if(w[k]>1e-5)pL.addScaledVector(p.clone().applyMatrix4(m),w[k])});
  Ms.forEach((m,k)=>{if(w[k]<1e-4)return;m.decompose(_dv,_dq[0],_ds);let q=_dq[0];if(R.x*q.x+R.y*q.y+R.z*q.z+R.w*q.w<0)q=q.clone().set(-q.x,-q.y,-q.z,-q.w);
    const t=_dv,dx=.5*(t.x*q.w+t.y*q.z-t.z*q.y),dy=.5*(-t.x*q.z+t.y*q.w+t.z*q.x),dz=.5*(t.x*q.y-t.y*q.x+t.z*q.w),dw=.5*(-t.x*q.x-t.y*q.y-t.z*q.z);
    R.x+=q.x*w[k];R.y+=q.y*w[k];R.z+=q.z*w[k];R.w+=q.w*w[k];D.x+=dx*w[k];D.y+=dy*w[k];D.z+=dz*w[k];D.w+=dw*w[k]});
  const L=Math.hypot(R.x,R.y,R.z,R.w);R.multiplyScalar(1/L);D.multiplyScalar(1/L);const q=new THREE.Quaternion(R.x,R.y,R.z,R.w);
  const tx=2*(R.w*D.x-D.w*R.x+R.y*D.z-R.z*D.y),ty=2*(R.w*D.y-D.w*R.y+R.z*D.x-R.x*D.z),tz=2*(R.w*D.z-D.w*R.z+R.x*D.y-R.y*D.x);p.applyQuaternion(q);const ENV=M.benv&&/trapezius/.test(parts[i].en),h=ENV?Math.min(envZ(p0.x,p0.y)-p0.z,.006):0;p.x+=tx;p.y+=ty;p.z+=tz;if(kD<1)p.lerp(pL,1-kD);if(ENV)p.z=Math.min(p.z,envZ(p.x,p.y)-h);return 1-w[0]/Math.max(1e-4,w[0]+w[1]+w[2]+w[3])}
/* точка мышцы после всех деформаций позы – повторяет расчёт шейдера (без пронации предплечья) */
const _sa=new THREE.Vector3(),_sb=new THREE.Vector3(),_sc=new THREE.Vector3(),ss=(x,a,b)=>THREE.MathUtils.smoothstep(x,a,b);
function hipContact(i,v,S,wL,yq,z0,tp){const hc=U.uHC.value;if(!(hc>0))return v;const k=parts[i].skin;let md=0,bB=0,sd=0;if(k){let c=k[0];sd=Math.floor(c/1000+.001);c-=sd*1000;md=Math.floor(c/100+.001);c-=md*100;bB=c-Math.floor(c/10+.001)*10}
  {const r=parts[i].rg,m=r?r[0]:0;if(m>.5&&m<2.5||m>=4)return v}if(!(md===0||md===4&&bB===0))return v;const j=md===4?sd:(v.x*M.rig[1].hip[0]>0?1:2),R=M.rig[j],L=S.leg,la=j>1?L.z:L.x,ca=Math.cos(la),sa=Math.sin(la),ky=R.kn[1]-R.hip[1],kz=R.kn[2]-R.hip[2];
  let tY=ky*ca-kz*sa,tZ=ky*sa+kz*ca;const tl=Math.hypot(tY,tZ);tY/=tl;tZ/=tl;const pt=S.pv?S.pv.x+S.pv.y:0;let bY=tY+Math.cos(pt),bZ=tZ+Math.sin(pt);const bl=Math.hypot(bY,bZ);if(bl<=1.2)return v;bY/=bl;bZ/=bl;
  const d=tY*bY+tZ*bZ;let mY=tY-bY*d,mZ=tZ-bZ*d;const ml=Math.hypot(mY,mZ);mY/=ml;mZ/=ml;const qY=v.y-R.hip[1],qZ=v.z-R.hip[2],ax=qY*bY+qZ*bZ,sdd=qY*mY+qZ*mZ,th=md===4&&wL>.5,S3=THREE.MathUtils.smoothstep;
  const act=hc*(1-S3(yq,1.22,1.34))*S3(bl,1.2,1.6)*S3(ax,.01,.04)*(th?S3(Math.hypot(qY,qZ),.05,.08):(1-S3(Math.abs(v.x-R.hip[0]),.05,.09))*S3(yq,R.hip[1],R.hip[1]+.05)*S3(z0-R.hip[2],.02,.05))*(md===4&&tp?S3(tp[3],0,.6):1),tg=th?Math.max(sdd,.003):Math.min(sdd,-.003);v.y+=mY*(tg-sdd)*act;v.z+=mZ*(tg-sdd)*act;return v}
/* вес лопатки для сосудов руки (режим 5): слой ~4 см по обе стороны от плоскости лопатки, в пределах её контура – как в шейдере */

/* сосуды основания подмышки и таза: прежняя привязка считала «рукой» всё, что ближе ~5 см к оси плечевой кости, и узлы и сосуды
   у основания подмышки при поднятой руке уходили вместе с плечом, хотя ткани вокруг них (передняя зубчатая, подлопаточная,
   большая круглая у лопатки) остаются с лопаткой и грудной клеткой. Так же наружные и внутренние подвздошные сосуды и узлы у
   паховой связки двигались с бедром. Для этих частей вес плеча (бедра) ограничен: 0 вдали от стыков и плавно до прежнего у стыка
   с сосудом руки (бедра) – стык не рвётся. Надчревные вены, которые расходились с бедренной и наружной подвздошной при сгибании бедра, у стыка
   идут вместе с ними и плавно переходят к брюшной стенке. Список частей – M.vcap. */
let VCAP=null;const FLD_SYS=new Set(['arterial','venous','lymphnodes','nerves','lymphatic']);
/* готовые веса (data/vcap.png, по системам) – без расчёта при загрузке; расчёт ниже – если данных нет */
async function vcapLoad(){if(VCAP||!M.vcapd)return false;const t0=performance.now(),buf=await loadChk('data/vcap.png'+AV,M.vcapd.n,M.fh&&M.fh.vcap),m=new Map();let o=0,nv=0;
  for(const [id,V] of M.vcapd.s){const za=new Uint8Array(buf,o,V);o+=V;const me=meshes[id];if(!me)continue;const g=me.geometry,pos=g.attributes.position.array;
    if(g.attributes.position.count!==V)throw new Error('vcap '+id);g.setAttribute('fz',new THREE.BufferAttribute(za,1,true));let vo=0;
    for(let i=0;i<parts.length;i++){const p=parts[i];if(p.sysId!==id)continue;for(let j=0;j<p.v;j++){const v=vo+j;if(za[v]<255){nv++;m.set(i+':'+pos[v*3]+'_'+pos[v*3+1]+'_'+pos[v*3+2],za[v]/255)}}vo+=p.v}}
  VCAP={m,t:[Math.round(performance.now()-t0),0,nv]};dirty=true;return true}
const FASTOP=/^(?:(?:left|right) )?(antebrachial fascia|axillary fascia|brachial fascia|crural fascia|deltoid fascia|fascia lata|fascia of latissimus|gluteal (fascia|aponeurosis)|investing abdominal|masseteric|pectoral fascia|popliteal fascia|posterior layer of thoracolumbar|cervicothoracic part|superficial (investing|layer))/i;
const FASSK=/^(?:(?:left|right) )?(axillary fascia|pectoral fascia|fascia of latissimus|superficial investing cervical|cervicothoracic part)/i;
async function lyrLoad(){if(!M.lyr)return;const b=new Uint8Array(await loadChk('data/lyr.png'+AV,M.lyr.n,M.fh&&M.fh.lyr)),v=M.lyr.v;let o=0;for(const [id,V] of M.lyr.s){const g=meshes[id].geometry;if(g.attributes.position.count!==V)throw new Error('lyr '+id);const a=new Int8Array(V);for(let j=0;j<V;j++)a[j]=v[b[o+j]];o+=V;g.setAttribute('lyr',new THREE.BufferAttribute(a,1))}{const m=meshes.fascia;if(m){const a=new Int8Array(m.geometry.attributes.position.count);let o=0;parts.forEach(p=>{if(p.sysId!=='fascia')return;const v=FASTOP.test(p.en)?-100:/retinaculum|aponeurosis|fascia of (hand|foot|sole)|dorsal fascia|palmar fascia|patellar|iliotibial/i.test(p.en)?-16:0;if(v)a.fill(v,o,o+p.v);o+=p.v});m.geometry.setAttribute('lyr',new THREE.BufferAttribute(a,1))}}M.lyr.ok=true;dirty=true}
function vcapBuild(){if(VCAP||!M.vcap)return;const t0=performance.now(),mn=M.min,ex=M.ext,ss=THREE.MathUtils.smoothstep,C=new Set(M.vcap.p),cap=new Map();
  const off={};{const o={};parts.forEach((p,i)=>{if(!(p.sysId in o))o[p.sysId]=0;off[i]=o[p.sysId];o[p.sysId]+=p.v})}
  const P3=(i,j)=>{const pos=meshes[parts[i].sysId].geometry.attributes.position.array,k=(off[i]+j)*3;return [pos[k]/65535*ex[0]+mn[0],pos[k+1]/65535*ex[1]+mn[1],pos[k+2]/65535*ex[2]+mn[2]]};
  const grid=(ids,cs)=>{const g=new Map();ids.forEach(i=>{for(let j=0;j<parts[i].v;j++){const q=P3(i,j),kk=(Math.floor(q[0]/cs)+100)*1e6+(Math.floor(q[1]/cs)+100)*1e3+Math.floor(q[2]/cs)+100;let L=g.get(kk);if(!L)g.set(kk,L=[]);L.push(q)}});return g};
  const near=(g,cs,q,r)=>{let m=9;const cx=Math.floor(q[0]/cs),cy=Math.floor(q[1]/cs),cz=Math.floor(q[2]/cs);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const L=g.get((cx+a+100)*1e6+(cy+b+100)*1e3+cz+c+100);if(L)for(const t of L){const d=Math.hypot(t[0]-q[0],t[1]-q[1],t[2]-q[2]);if(d<m)m=d}}return m<r?m:9};
  /* точки стыка: вершины части a ближе 1,5 мм к вершинам частей b той же системы */
  /* сетка вершин остальных сосудов системы – только в пределах частей с ограничением (+2 см) */
  const box=ids=>{const b=[9,9,9,-9,-9,-9];ids.forEach(i=>{for(let j=0;j<parts[i].v;j++){const q=P3(i,j);for(let c=0;c<3;c++){b[c]=Math.min(b[c],q[c]-.02);b[c+3]=Math.max(b[c+3],q[c]+.02)}}});return b};
  const gridIn=(ids,cs,b)=>{const g=new Map();ids.forEach(i=>{for(let j=0;j<parts[i].v;j++){const q=P3(i,j);if(q[0]<b[0]||q[1]<b[1]||q[2]<b[2]||q[0]>b[3]||q[1]>b[4]||q[2]>b[5])continue;const kk=(Math.floor(q[0]/cs)+100)*1e6+(Math.floor(q[1]/cs)+100)*1e3+Math.floor(q[2]/cs)+100;let L=g.get(kk);if(!L)g.set(kk,L=[]);L.push(q)}});return g};
  const contactsG=(a,g)=>{const out=[];for(let j=0;j<parts[a].v;j++){const q=P3(a,j);if(near(g,.004,q,.0015)<9)out.push(q)}return out};
  const contacts=(a,bs)=>contactsG(a,grid(bs,.004));
  const bySys={};parts.forEach((p,i)=>{if(FLD_SYS.has(p.sysId)&&p.loaded)(bySys[p.sysId]=bySys[p.sysId]||[]).push(i)});
  const setCap=(i,f)=>{for(let j=0;j<parts[i].v;j++){const q=P3(i,j),k=i+':'+j,c=Math.min(cap.has(k)?cap.get(k):1,f(q));cap.set(k,c)}};
  /* 1) части основания подмышки и таза: 0, у стыка с остальными сосудами – прежний вес */
  const OG={};for(const id in bySys){const cs=bySys[id].filter(j=>C.has(j));if(cs.length)OG[id]=gridIn(bySys[id].filter(j=>!C.has(j)),.004,box(cs))}
  /* точки стыка частей с ограничением и без – общие для системы, поэтому соседние части с ограничением получают одинаковый вес в месте стыка */
  const addG=(g,q)=>{const kk=(Math.floor(q[0]/.02)+100)*1e6+(Math.floor(q[1]/.02)+100)*1e3+Math.floor(q[2]/.02)+100;let L=g.get(kk);if(!L)g.set(kk,L=[]);L.push(q)};
  const JR={},JN={};for(const i of C){if(!parts[i]||!parts[i].loaded)continue;const id=parts[i].sysId,J=contactsG(i,OG[id]),nd=/nodes/i.test(parts[i].en),g=(nd?JN:JR)[id]=(nd?JN:JR)[id]||new Map();J.forEach(q=>addG(g,q))}
  /* ветви: вес плеча (бедра) 0, у стыка с сосудом без ограничения – плавно до прежнего (0,5–2,5 см); узлы – 0 целиком, переход – в отходящем сосуде без ограничения (1–4 см) */
  for(const i of C){if(!parts[i]||!parts[i].loaded)continue;const id=parts[i].sysId;
    if(/nodes/i.test(parts[i].en))setCap(i,()=>0);else{const g=JR[id];setCap(i,q=>g?1-ss(near(g,.02,q,.04),.005,.025):0)}}
  for(const id in JN)for(const j of bySys[id])if(!C.has(j))setCap(j,q=>ss(near(JN[id],.02,q,.04),.01,.04));
  /* 2) надчревные вены, расходившиеся с бедренной и наружной подвздошной при сгибании бедра: у стыка – вес бедра как у бедренной (наружной подвздошной), дальше по брюшной стенке – 0 (переход в самой надчревной вене) */
  for(const [i,k2] of M.vcap.j||[]){if(!parts[i]||!parts[k2])continue;const J=contacts(i,[k2]);if(!J.length)continue;const g=new Map();
    J.forEach(q=>{const kk=(Math.floor(q[0]/.02)+100)*1e6+(Math.floor(q[1]/.02)+100)*1e3+Math.floor(q[2]/.02)+100;let L=g.get(kk);if(!L)g.set(kk,L=[]);L.push(q)});
    /* у другого конца надчревной вены (стык с венами туловища) вес бедра – 0 */
    const T=contactsG(i,gridIn(bySys[parts[i].sysId].filter(j=>j!==k2&&!(parts[j].skin&&parts[j].skin[0])),.004,box([i]))),gT=new Map();T.forEach(q=>addG(gT,q));
    setCap(i,q=>Math.min(1-ss(near(g,.02,q,.04),.005,.025),T.length?ss(near(gT,.02,q,.04),.005,.02):1))}
  /* 3) поверхностные вены плеча идут вместе с дельтовидной мышцей, а у места впадения (подмышечная, подключичная вена) плавно, за 6 см, переходят к туловищу */
  for(const [i,k2] of M.vcap.s||[]){if(!parts[i]||!parts[k2])continue;let J=[];const g=grid([k2],.004);for(let j=0;j<parts[i].v;j++){const q=P3(i,j);if(near(g,.004,q,.004)<9)J.push(q)}if(!J.length)continue;const D=q=>{let m=9;for(const t of J){const d=Math.hypot(t[0]-q[0],t[1]-q[1],t[2]-q[2]);if(d<m)m=d}return m};setCap(i,q=>ss(D(q),.004,.07))}
  let nv=0;for(const id of FLD_SYS){const m=meshes[id];if(!m)continue;const g=m.geometry,V=g.attributes.position.count,za=new Uint8Array(V).fill(255);
    for(const i of bySys[id]||[])for(let j=0;j<parts[i].v;j++){const c=cap.get(i+':'+j);if(c!==undefined&&c<1){za[off[i]+j]=Math.round(c*255);nv++}}
    g.setAttribute('fz',new THREE.BufferAttribute(za,1,true))}
  /* для расчёта точек на процессоре: по квантованному положению вершины */
  const m=new Map();cap.forEach((c,k)=>{const [i,j]=k.split(':').map(Number),pos=meshes[parts[i].sysId].geometry.attributes.position.array,o=(off[i]+j)*3;m.set(i+':'+pos[o]+'_'+pos[o+1]+'_'+pos[o+2],Math.round(c*255)/255)});
  VCAP={m,t:[Math.round(performance.now()-t0),C.size,nv]};dirty=true}
function vcapOf(i,x,y,z){if(!VCAP||VCAP.off||!M.vcap)return 1;const mn=M.min,ex=M.ext,c=VCAP.m.get(i+':'+Math.round((x-mn[0])/ex[0]*65535)+'_'+Math.round((y-mn[1])/ex[1]*65535)+'_'+Math.round((z-mn[2])/ex[2]*65535));return c===undefined?1:c}
const _sW=new THREE.Vector3();function scapW(sd,p){const C=M.scap&&M.scap[sd];if(!C)return 0;const qx=p.x-C.c[0],qy=p.y-C.c[1],qz=p.z-C.c[2],n=C.n,u=C.u,v=C.v,dn=Math.abs(qx*n[0]+qy*n[1]+qz*n[2]),re=Math.hypot((qx*u[0]+qy*u[1]+qz*u[2])/C.e[0],(qx*v[0]+qy*v[1]+qz*v[2])/C.e[1]),SS=THREE.MathUtils.smoothstep;return (1-SS(dn,.035,.06))*(1-SS(re,1,1.25))}
const _clv=new THREE.Vector3(),_clc=new THREE.Vector3(),_clq=new THREE.Vector3(),_clo=new THREE.Vector3(),_clG={wt:0,ta:0,dm:0,ex:0,ey:1,ez:0,el:1,cx:0,cy:0,cz:0,we:0,ks:0};
function clvSl(pt,sd,G){const L=M.clc,sx=sd===1?1:-1,c=U.uClp.value[sd-1],a=U.uCla.value[sd-1],n=L.length-1,F=L[0],E=L[n],ta=(pt[0]-c.x)*a.x+(pt[1]-c.y)*a.y+(pt[2]-c.z)*a.z,t0=(F[0]*sx-c.x)*a.x+(F[1]-c.y)*a.y+(F[2]-c.z)*a.z,t7=(E[0]*sx-c.x)*a.x+(E[1]-c.y)*a.y+(E[2]-c.z)*a.z;
  let u=Math.max(0,Math.min(n-.001,(ta-t0)/(t7-t0)*n)),j=Math.floor(u),f=u-j,A=L[j],Bq=L[j+1];G.ta=ta;G.cx=(A[0]+(Bq[0]-A[0])*f)*sx;G.cy=A[1]+(Bq[1]-A[1])*f;G.cz=A[2]+(Bq[2]-A[2])*f;G.ex=pt[0]-G.cx;G.ey=pt[1]-G.cy;G.ez=pt[2]-G.cz;G.el=Math.hypot(G.ex,G.ey,G.ez);G.dm=G.el-(A[3]+(Bq[3]-A[3])*f);
  const bf=ss(G.dm,.01,.04);if(bf>0){const tx=(Math.abs(pt[0])-Math.abs(c.x))/Math.max(Math.abs(a.x),.3);u=Math.max(0,Math.min(n-.001,(ta+(tx-ta)*bf-t0)/(t7-t0)*n));j=Math.floor(u);f=u-j;A=L[j];Bq=L[j+1];G.cx=(A[0]+(Bq[0]-A[0])*f)*sx;G.cy=A[1]+(Bq[1]-A[1])*f;G.cz=A[2]+(Bq[2]-A[2])*f}return G}
function clvGeo(pt,sd,wd){const G=_clG;G.wt=0;if(!M.clc)return G;const c=U.uClp.value[sd-1],a=U.uCla.value[sd-1],cL=U.uCll.value.getComponent(sd-1),qx=pt[0]-c.x,qy=pt[1]-c.y,qz=pt[2]-c.z,ta=qx*a.x+qy*a.y+qz*a.z,we=ss(ta,-.008,.004)*(1-ss(ta,cL-.008,cL+.004))*ss(Math.abs(pt[0]),.004,wd?.045:.022);
  if(we<=0||(qx-a.x*ta)**2+(qy-a.y*ta)**2+(qz-a.z*ta)**2>(wd?.0196:.0025))return G;clvSl(pt,sd,G);const eh=1/Math.max(G.el,1e-5);G.we=we;G.ks=1-ss((-G.ey*.5-G.ez*.866)*eh,.1,.7);const zr=.05+.06*ss(G.ey*eh,0,.7);G.wt=we*(1-ss(G.dm,.005+.007*G.ks*wd,.016+(zr-.016)*G.ks*wd));return G}
function clvPt(pt,p,S){const sd=pt[0]*M.rig[1].gh[0]>0?1:2,ca=S.clr?S.clr[sd-1]:0;if(!ca)return;const G=clvGeo(pt,sd,0);if(G.wt<=0)return;const c=U.uClp.value[sd-1],a=U.uCla.value[sd-1];_clc.set(G.cx,G.cy,G.cz);_clv.copy(_clc).sub(c).applyAxisAngle(a,ca).add(c).sub(_clc).multiplyScalar(G.wt);p.add(_clv);const wr=G.we*(1-ss(G.dm,.005,.012));if(wr>0){_clc.add(_clv);p.sub(_clc).applyAxisAngle(a,ca*wr).add(_clc)}}
function clvFolPt(pt,p,S,wd){const sd=pt[0]*M.rig[1].gh[0]>0?1:2,G=clvGeo(pt,sd,wd);if(G.wt<=0)return 0;const ca=S.clr?S.clr[sd-1]:0,q=_clq.copy(p),cq=_clc.set(G.cx,G.cy,G.cz);
  if(ca){const c=U.uClp.value[sd-1],a=U.uCla.value[sd-1];_clv.copy(cq).sub(c).applyAxisAngle(a,ca).add(c).sub(cq);q.add(_clv);cq.add(_clv);const wr=ss((-G.ey*.316-G.ez*.949)/Math.max(G.el,1e-5),.2,.7)*(1-ss(G.dm,.005,.012));if(wr>0)q.sub(cq).applyAxisAngle(a,ca*wr).add(cq);
    const ea=G.ex*a.x+G.ey*a.y+G.ez*a.z,rx=G.ex-a.x*ea,ry=G.ey-a.y*ea,rz=G.ez-a.z*ea,le=Math.hypot(rx,ry,rz);if(le>1e-5){const u=.004*G.ks*Math.min(1,Math.abs(Math.sin(ca))*2)*(1-ss(G.dm,.004,.02))/le;q.x+=rx*u;q.y+=ry*u;q.z+=rz*u}}
  const m=S.bones[sd>1?6:1],wn=1-ss(G.dm,.004,.02),o=_clv.copy(q).sub(cq),ro=_clo.copy(o).transformDirection(m).multiplyScalar(o.length());cq.applyMatrix4(m);o.lerp(ro,wn);p.lerp(cq.add(o),G.wt);return G.wt}
function clvCarPt(pt,p,sd,m,out){const G=clvSl(pt,sd,_clG),cf=_clc.set(G.cx,G.cy,G.cz),o=_clv.copy(p).sub(cf),ro=_clo.copy(o).transformDirection(m).multiplyScalar(o.length());o.lerp(ro,1-ss(G.dm,.004,.02));return out.copy(cf).applyMatrix4(m).add(o)}
const _bx=new THREE.Vector3(),_bq=new THREE.Vector3(),_bL=new THREE.Vector3(),_bR=new THREE.Vector3(),_bc=new THREE.Vector3();
/* смещение точки r при повороте вокруг оси om на угол |om|·k (как rbr в шейдере) */
function rbrC(ox,oy,oz,r,k){const l=Math.hypot(ox,oy,oz),a=l*k;if(Math.abs(a)<1e-6)return r.set(0,0,0);_bx.set(ox/l,oy/l,oz/l);const c=Math.cos(a),s=Math.sin(a),d=_bx.dot(r);_bc.crossVectors(_bx,r);return r.multiplyScalar(c-1).addScaledVector(_bc,s).addScaledVector(_bx,d*(1-c))}
function brTopC(tu,z){const Y=U.uBrY.value,yl=.8+tu*.01,S3=THREE.MathUtils.smoothstep;if(yl<Y-.005)return 1;const L=1-S3(yl,Y+.005,Y+.06),Sh=1-S3(yl,Y-.005,Y+.012);return 1+(Sh/Math.max(L,1e-3)-1)*(1-S3(z-U.uNy.value.z,.018,.04))}
/* дыхание – зеркало блока шейдера: pt – точка в покое, p – она же после движения конечностей, tu – уровень в цепочке корпуса, nl – доля тканей, не привязанных к конечностям */
function brPt(i,pt,p,S,tu,nl){const r=parts[i].rg,m=r?r[0]:0,bx=S.br.x,by=S.br.y,S3=THREE.MathUtils.smoothstep,x=pt[0],y=pt[1],z=pt[2],cl=(v,a,b)=>Math.min(Math.max(v,a),b);
  if(m===2){_bx.set(r[4],r[5],r[6]);const l=_bx.length();if(l*Math.abs(bx)>1e-6){_bx.multiplyScalar(1/l);_bq.set(r[1],r[2],r[3]);p.sub(_bq).applyAxisAngle(_bx,l*bx).add(_bq)}return}
  if(m===5){p.x+=r[4]*bx;p.y+=r[5]*bx;p.z+=r[6]*bx;return}
  if(!(m===0||m===3||m===7))return;const W=U.uWa.value,Z=U.uWz.value;
  if(bx&&SPB){const j=Math.floor(tu),f=tu-j,a=j*4,h=(SPN+j)*4,L=o=>SPB[o]+(SPB[o+4]-SPB[o])*f,ox=L(a),oy=L(a+1),oz=L(a+2),hx=L(h),hy=L(h+1),hz=L(h+2),ka=L(a+3)*bx*nl*brTopC(tu,z),uu=cl((hy-.95)/.08,0,6.999),jj=Math.floor(uu),g=uu-jj,
      xm=Math.max(.02,W[jj].w+(W[jj+1].w-W[jj].w)*g+.01-hx),zm=Math.max(.02,Z[jj]+(Z[jj+1]-Z[jj])*g+W[jj].z+(W[jj+1].z-W[jj].z)*g-.01-hz),sl=oz>1e-5?-ox/oz:1;
    _bL.set(cl(x-hx,0,xm),y-hy,0);_bL.z=cl(z-hz,-_bL.x*sl,zm);_bR.set(cl(x+hx,-xm,0),y-hy,0);_bR.z=cl(z-hz,_bR.x*sl,zm);
    rbrC(ox,oy,oz,_bL,ka*(1-S3(x-hx-xm,0,.05)));rbrC(ox,-oy,-oz,_bR,ka*(1-S3(-x-hx-xm,0,.05)));_bR.lerp(_bL,S3(x,-.015,.015));
    const wst=stW(x,y,z),B=U.uBrS.value;p.x+=_bR.x+(B.x*ka-_bR.x)*wst;p.y+=_bR.y+(B.y*ka-_bR.y)*wst;p.z+=_bR.z+(B.z*ka-_bR.z)*wst}
  if(by&&m!==7){const u2=cl((y-.95)/.08,0,6.999),j2=Math.floor(u2),fz=z-(Z[j2]+(Z[j2+1]-Z[j2])*(u2-j2)),yb=1.24-1.1*Math.abs(x);p.z+=.03*by*S3(y,.9,1.02)*(1-S3(y,yb-.05,yb))*nl*S3(fz,.04,.12)*(1-S3(Math.abs(x),.1,.19))}
  if(m===3)p.y-=r[10]*(.012*bx+.06*by)*S3(y,r[4],r[5])*(1-S3(z,r[6],r[7]))*(1-S3(Math.abs(x),r[8],r[9]))*nl}
function skinPoint(i,pt,S){const k=parts[i].skin,p=new THREE.Vector3(pt[0],pt[1],pt[2]),y0=p.y,B=S.bones;let yq=k?y0:null,wL=0,wA=0,wG=0;
  if(k){if(S.clr&&(S.clr[0]||S.clr[1])&&Math.floor((k[0]%1000)/100+.001)<3)clvPt(pt,p,S)}else if(!parts[i].rg)wG=clvFolPt(pt,p,S,parts[i]._cw?1:0);
  if(k&&U.uSk2.value>.5&&SK2&&SK2.reg.has(i)){wG=sk2Point(i,p,B,pt)}else if(k){let code=k[0];const sd=Math.floor(code/1000+.001);code-=sd*1000;const md=Math.floor(code/100+.001);code-=md*100;const bA=Math.floor(code/10+.001),bB=code-bA*10,so=sd>1?5:0,R=M.rig[sd],iA=bA>0?bA+so:0,iB=bB>0?bB+so:0;if(md===2||md===3)yq=9;const tp=md===2||md===4||md===5?twOf(i,pt):null;if((md===2||md===3||md===5)&&S.hd)handPt(sd,p,S.hd[sd-1],tp&&md===2?tp[2]:0);if(md===2||md===5||md===3&&bA>3)pronPt(sd,p,S,md===3?(bA>4||bB>4?true:null):false,tp?tp[0]:undefined);
    if(md===1){let w=ss(((p.x-k[1])*k[4]+(p.y-k[2])*k[5]+(p.z-k[3])*k[6])/Math.max(k[7],1e-4),.12,.92);if(bA===0)w*=1-stWN(pt[0],pt[1],pt[2]);else if(bB===0){const q=stWN(pt[0],pt[1],pt[2]);w+=(1-w)*q}_sa.copy(p).applyMatrix4(B[iA]);if(bA===0&&bB===1&&M.clc)clvCarPt(pt,p,sd,B[iB],_sb);else _sb.copy(p).applyMatrix4(B[iB]);p.copy(_sa).lerp(_sb,w);wG=(bA>0?1-w:0)+(bB>0?w:0)}
    else if(md===2||md===5){const ha=R.ha,el=R.el,nf=R.nf||[0,0,1],fx=S.hd?S.hd[sd-1].w:0,rx=p.x-el[0],ry=p.y-el[1],rz=p.z-el[2],qx=p.x-R.gh[0],qy=p.y-R.gh[1],qz=p.z-R.gh[2],dq=qx*ha[0]+qy*ha[1]+qz*ha[2],eS=B[iA].elements,eH=B[3+so].elements,angH=Math.acos(Math.max(-1,Math.min(1,(eS[0]*eH[0]+eS[1]*eH[1]+eS[2]*eH[2]+eS[4]*eH[4]+eS[5]*eH[5]+eS[6]*eH[6]+eS[8]*eH[8]+eS[9]*eH[9]+eS[10]*eH[10]-1)*.5))),rr=Math.hypot(qx-ha[0]*dq,qy-ha[1]*dq,qz-ha[2]*dq),tR=tp&&tp[3]<.9?shTwist(B[iA],B[3+so],ha):null,tt=tR?tR[0]:0,tA0=tt*ss(dq,-.02,.13),WH=Math.max(.035,.5*(md===5?Math.min(rr,.06):rr)*(tR?angH+(tR[1]-angH)*tR[2]:angH)),cm=md===5?ss(((qx-ha[0]*dq)*(sd===1?-1:1))/Math.max(rr,1e-4),.3,.8)*(1-ss(dq,.15,.22)):0,w1=Math.min((bA>2?1:ss(dq,-WH,WH))*(md===5?1-ss(rr,.055-.015*cm,.08-.025*cm)*(1-ss(dq,.28,.36)):1),md===5?vcapOf(i,pt[0],pt[1],pt[2]):1)*(1-(tp?tp[1]:0)),ws=md===5?scapW(sd,p):0,We=Math.max(.03,.95*Math.abs(rx*nf[0]+ry*nf[1]+rz*nf[2])*Math.abs(fx)),w20=ss(rx*ha[0]+ry*ha[1]+rz*ha[2],-We,We),w2=Math.max(tp?(tp[2]<.5?w20*tp[2]*2:w20+(1-w20)*(tp[2]*2-1)):w20,ss((pt[0]-el[0])*ha[0]+(pt[1]-el[1])*ha[1]+(pt[2]-el[2])*ha[2],.06,.13));
      const tA=tA0*(md===5?w1:1-(tp?tp[1]:0)),sk=tt?1-.55*(Math.sin(Math.PI*tA/tt)*Math.sin(.5*tt))**2:1;if(tt){if(sk<1)radAx(p,R.gh,ha,sk);rotAx(p,R.gh,ha,tA)}_sa.copy(p).applyMatrix4(B[iA]);if(ws>0)_sa.lerp(_sW.copy(p).applyMatrix4(B[2+so]),ws);_sa.multiplyScalar(1-w1);_sb.set(rx,ry,rz).applyAxisAngle(_sc.fromArray(R.eaN||R.ea),fx*w2);_sb.x+=el[0];_sb.y+=el[1];_sb.z+=el[2];if(tt){if(sk<1)radAx(_sb,R.gh,ha,sk);rotAx(_sb,R.gh,ha,tA-tt)}_sb.applyMatrix4(B[3+so]).multiplyScalar(w1);p.copy(_sa).add(_sb);if(md===5)wA=bA>1?1:Math.max(w1,ws);else{const f=vcapOf(i,pt[0],pt[1],pt[2]);if(f<.999){p.lerp(_sW.fromArray(pt),1-f);yq=y0;wA=f}}}
    else if(md===3){if(bA===1&&bB===1&&S.clr&&S.clr[sd-1]){const c=U.uClp.value[sd-1];p.sub(c).applyAxisAngle(U.uCla.value[sd-1],S.clr[sd-1]).add(c)}p.applyMatrix4(B[iA])}
    else{const vc=vcapOf(i,pt[0],pt[1],pt[2]),hp=R.hip,kn=R.kn,fm=R.fm,L=S.leg,la=sd>1?L.z:L.x,lb=sd>1?L.w:L.y,rh=la-(S.pv?S.pv.x+S.pv.y:0),W1=Math.max(.05,.7*(p.z<hp[2]?Math.min(Math.hypot(p.y-hp[1],p.z-hp[2]),Math.abs(p.z-hp[2])+U.uGW.value):Math.abs(p.z-hp[2]))*Math.abs(rh)),W2=Math.max(.04,(p.z>kn[2]?1.15:.7)*Math.abs(kn[2]-p.z)*Math.abs(lb)),w1=twHip(tp,Math.min(bB>0?1:ss((p.x-hp[0])*fm[0]+(p.y-hp[1])*fm[1]+(p.z-hp[2])*fm[2],-W1,W1),vc)),w2=bB>1?1:bB>0?0:ss((p.x-kn[0])*fm[0]+(p.y-kn[1])*fm[1]+(p.z-kn[2])*fm[2],-W2,W2),w3=bB>2?1:bB>0?0:1-ss(p.y,R.ank[1]-.015,R.ank[1]+.03),g=S.ank?(sd>1?S.ank.y:S.ank.x)*w3:0;wL=w1;const hbx=S.hab?(sd===1?S.hab.x:S.hab.z):0,hby=S.hab?(sd===1?S.hab.y:S.hab.w):0,qx=p.x-hp[0],qy=p.y-hp[1],qz=p.z-hp[2],hd=qx*fm[0]+qy*fm[1]+qz*fm[2],rp=Math.hypot(qx-fm[0]*hd,qy-fm[1]*hd,qz-fm[2]*hd),WX=Math.max(W1,.7*rp*Math.max(Math.abs(hbx),Math.abs(hby))),w1x=twHip(tp,Math.min(bB>0?1:ss(hd,-WX,WX),vc));if(w3>0)toePt(sd,p,S,w3);
      if(tp&&tp[0]>.01){const k=1+(Math.cos(.5*la)/Math.cos(la*(w1-.5))-1)*tp[0];p.y=hp[1]+(p.y-hp[1])*k;p.z=hp[2]+(p.z-hp[2])*k}rotYZ(p,hp[1],hp[2],la*w1);const k2=rotYZ(_sa.set(kn[0],kn[1],kn[2]),hp[1],hp[2],la);rotYZ(p,k2.y,k2.z,lb*w2);const A=rotYZ(rotYZ(_sb.set(R.ank[0],R.ank[1],R.ank[2]),hp[1],hp[2],la),k2.y,k2.z,lb);if(bB===0&&U.uKC.value>0){const tY=hp[1]-k2.y,tZ=hp[2]-k2.z,tL=Math.hypot(tY,tZ),sY=A.y-k2.y,sZ=A.z-k2.z,sL=Math.hypot(sY,sZ);let bY=tY/tL+sY/sL,bZ=tZ/tL+sZ/sL;const bl=Math.hypot(bY,bZ);
        if(bl>1){bY/=bl;bZ/=bl;const dT=tY/tL*bY+tZ/tL*bZ;let mY=tY/tL-bY*dT,mZ=tZ/tL-bZ*dT;const mL=Math.hypot(mY,mZ);mY/=mL;mZ/=mL;const qY=p.y-k2.y,qZ=p.z-k2.z,ax=qY*bY+qZ*bZ,sdd=qY*mY+qZ*mZ,act=U.uKC.value*ss(bl,1,1.45)*ss(ax,0,.03)*(1-w3),tg=w2<.5?Math.max(sdd,.002):Math.min(sdd,-.002);p.y+=mY*(tg-sdd)*act;p.z+=mZ*(tg-sdd)*act}}if(g)ankRot(sd,p,S,A,la+lb,g);{const fr=S.fev?(sd>1?S.fev.y:S.fev.x)*w3:0;if(fr)fevRot(sd,p,A,la+lb+(S.ank?(sd>1?S.ank.y:S.ank.x):0),fr)}kneeTwist(sd,p,S,kn[0],k2,A,lb,w2);hipX(sd,p,S,A,w1x,1-w3)}}
  let lv=yq===9?9:wpY(pt[0],pt[1],pt[2]);if(wA>0){const u0=Math.max(0,Math.min(126.999,(lv-SPY0)/SPDY));lv=SPY0+SPDY*(u0+(126.999-u0)*wA)}if(wG>0){const u0=Math.max(0,Math.min(126.999,(lv-SPY0)/SPDY));lv=SPY0+SPDY*(u0+(Math.max(u0,66)-u0)*wG)}
  if(S.br&&(S.br.x||S.br.y)&&yq!==9){let lb=lv;const r=parts[i].rg;/* рёберный хрящ: уровень – между своим ребром и грудиной */if(r&&r[0]===7){const ax=r[4]-r[1],ay=r[5]-r[2],az=r[6]-r[3];lb=r[7]+(r[8]-r[7])*Math.max(0,Math.min(1,((pt[0]-r[1])*ax+(pt[1]-r[2])*ay+(pt[2]-r[3])*az)/(ax*ax+ay*ay+az*az)))}brPt(i,pt,p,S,Math.max(0,Math.min(126.999,(lb-SPY0)/SPDY)),(1-wL)*(1-wA)*(1-wG))}
  spApply(S,0,nkY(pt[0],pt[1],pt[2]),p,pt[2]);
  if(!parts[i].rg&&yq!==9&&wL<.5){const w=stW(pt[0],pt[1],pt[2])*(1-wG)*(1-wA);if(w>0)lv+=(stLv()-lv)*w}
  return hipContact(i,trunkPt(p,S,lv,wL,!k),S,wL,yq==null?y0:yq,pt[2],k?twOf(i,pt):null)}
/* длина мышцы относительно позы покоя: ломаная конец – середина – конец */
/* мышцы ног и предплечья: длина по углам в суставах и плечам сил (см на радиан) – ломаная здесь ошибается, потому что оба конца мышцы привязаны к одному сегменту */
const LSPEC=[[/rectus femoris/i,42,{hf:-4,kn:4.5}],[/vastus/i,36,{kn:4.5}],[/short head of .*biceps femoris/i,26,{kn:-3}],[/biceps femoris|semitendinosus|semimembranosus/i,44,{hf:6,kn:-3.5}],[/gracilis/i,45,{hf:1,kn:-3,ab:5}],[/sartorius/i,55,{hf:-3,kn:-2.5,ab:-2}],
  [/iliacus|psoas major/i,30,{hf:-3.5}],[/gluteus maximus/i,22,{hf:5,er:-2}],[/gluteus medius/i,16,{ab:-4.5}],[/gluteus minimus/i,13,{ab:-4}],[/tensor fasciae/i,48,{hf:-3,ab:-4}],[/adductor (brevis|longus|magnus|minimus)|pectineus/i,26,{ab:6}],[/piriformis/i,12,{hf:2,ab:-2.5,pir:1}],[/obturator|gemellus|quadratus femoris/i,9,{hf:1,er:-2.5}],
  [/gastrocnemius|plantaris/i,44,{df:5,kn:-2}],[/soleus/i,31,{df:5}],[/tibialis anterior/i,31,{df:-4,inv:-1.5}],[/extensor (digitorum|hallucis) longus|fibularis tertius/i,42,{df:-4,toe:-1}],[/flexor (digitorum|hallucis) longus/i,44,{df:1.8,toe:1}],[/tibialis posterior/i,33,{df:1,inv:-2}],[/fibularis (longus|brevis)/i,36,{df:1,inv:2}],[/popliteus/i,10,{kn:-.5}],
  [/of (left|right) foot|abductor hallucis|adductor hallucis|flexor hallucis brevis|flexor digitorum brevis|flexor accessorius/i,14,{toe:1}],
  [/flexor carpi|palmaris longus/i,30,{wf:-1.5}],[/flexor digitorum (profundus|superficialis)/i,40,{wf:-1.5,fc:-3}],[/flexor pollicis longus/i,30,{wf:-1.2,fc:-1.5}],[/extensor carpi/i,31,{wf:1.4}],[/extensor digitorum(?! longus| brevis)|extensor digiti minimi|extensor indicis/i,40,{wf:1.4,fc:3}]];
function jointAng(sd,S){const L=S.leg,F=-(sd===1?L.x:L.z),kn=sd===1?L.y:L.w,pv=S.pv?S.pv.x+S.pv.y:0,hb=S.hab?(sd===1?S.hab.x:-S.hab.z):0,hr=S.hab?(sd===1?S.hab.y:-S.hab.w):0,g=S.ank?(sd===1?S.ank.x:S.ank.y):0,h=S.hd?S.hd[sd-1]:null;
  return{hf:F+pv,kn,ab:hb*Math.cos(F)+hr*Math.sin(F),er:hr*Math.cos(F)-hb*Math.sin(F),df:-g,toe:S.toe?(sd===1?S.toe.x:S.toe.y):0,inv:S.fev?(sd===1?S.fev.x:-S.fev.y):0,wf:h?h.x:0,fc:h?h.z/4.3:0}}
/* мышцы у локтя: длина меняется на плечо силы × угол (см на радиан): ef – сгибание локтя, pr – пронация от среднего положения (большой палец вперёд); hum – остальная часть длины считается до плечевой кости (двусуставные) */
const ASPEC=[[/biceps brachii/i,36,{ef:-4,pr:.9},1],[/^(left |right )?brachialis/i,15,{ef:-2.5}],[/brachioradialis/i,27,{ef:-5}],[/long head of .*triceps/i,32,{ef:2.3},1],[/(lateral|medial) head of .*triceps/i,24,{ef:2.3}],[/anconeus/i,8,{ef:1}],[/pronator teres/i,15,{ef:-1.3,pr:-1}],[/pronator quadratus/i,5,{pr:-.8}],[/supinator/i,9,{pr:1}]];
let PADS=null;
function padsOf(i){if(!PADS){PADS=new Map();parts.forEach((q,j)=>{if(q.sysId!=='attach'||!q.kind||!(q.host>=0))return;for(const m of q.links||[]){if(!parts[m]||parts[m].sysId!=='muscular')continue;let e=PADS.get(m);if(!e)PADS.set(m,e={o:[],i:[]});(q.kind===1?e.o:e.i).push(j)}})}return PADS.get(i)}
const _lc=new THREE.Vector3(),_ld=new THREE.Vector3();
/* расстояние «начало – прикрепление» относительно покоя; hum – прикрепление на предплечье считается вместе с плечевой костью (без локтя) */
function lenPads(i,S,hum){const p=parts[i],e=padsOf(i);if(!e||!e.o.length||!e.i.length||/serratus anterior/i.test(p.en))return 0;/* передняя зубчатая огибает грудную клетку – прямая между её концами длину не передаёт */if(p.lp0===undefined){_lc.set(0,0,0);for(const j of e.o)_lc.add(_ld.fromArray(parts[j].c));_lc.multiplyScalar(1/e.o.length);const a=_lc.clone();_lc.set(0,0,0);for(const j of e.i)_lc.add(_ld.fromArray(parts[j].c));_lc.multiplyScalar(1/e.i.length);p.lp0=a.distanceTo(_lc);p.lpS=e.o.every(j=>e.i.every(k=>parts[j].host===parts[k].host))}
  if(p.lpS||p.lp0<.015)return 0;const sd=sideOf(p),at=(L,h)=>{_lc.set(0,0,0);for(const j of L){const q=parts[j],H=h&&parts[q.host]&&/radius|ulna/i.test(parts[q.host].en);_lc.add(H?posePoint(sd,3,q.c,S):skinPoint(j,q.c,S))}return _lc.multiplyScalar(1/L.length).clone()};
  return at(e.o).distanceTo(at(e.i,hum))/p.lp0}
function lenRatio(i,S){const p=parts[i];if(!p.ends)return 1;if(p.ls===undefined){p.ls=null;for(const q of LSPEC)if(q[0].test(p.en)){p.ls=q;break}p.as=null;if(!p.ls)for(const q of ASPEC)if(q[0].test(p.en)){p.as=q;break}}
  if(p.as&&S.hd){const sd=sideOf(p),c=p.as[2],ef=S.hd[sd-1].w,pr=Math.abs(S.pr?(sd===1?S.pr.x:S.pr.y):0)-Math.PI/2,g=p.as[3]?lenPads(i,S,true)||1:1;return Math.max(.6,Math.min(1.4,g+((c.ef||0)*ef+(c.pr||0)*pr)/p.as[1]))}
  if(p.ls&&S.leg){const A=jointAng(sideOf(p),S),c=p.ls[2];let d=0;for(const k in c)d+=k==='pir'?-2.5*Math.cos(Math.min(A.hf,2.4))*A.er:c[k]*A[k];lenGeo(i,S);return Math.max(.6,Math.min(1.4,1+d/p.ls[1]))}
  return Math.max(.6,Math.min(1.4,lenGeo(i,S)))}
const _lp=new THREE.Vector3(),_lq=new THREE.Vector3(),_ln=new THREE.Vector3(),_lp2=new THREE.Vector3(),_lq2=new THREE.Vector3();
/* путь через точки огибания. Точки на грудной клетке и позвонках работают всегда – с туловища мышца не сходит (F). Точка на лопатке, плечевой кости и других костях конечностей работает, пока прямая между её соседями проходит со стороны кости; иначе мышца отошла от кости и идёт напрямую */
function viaLen(a,b,W,N,F){const n=W.length,on=new Array(n).fill(true);for(let it=0;it<4;it++){let ch=false;for(let k=0;k<n;k++){if(!on[k]||F[k])continue;let A=a,B=b;for(let q=k-1;q>=0;q--)if(on[q]){A=W[q];break}for(let q=k+1;q<n;q++)if(on[q]){B=W[q];break}
      _ln.subVectors(B,A);const t=Math.max(0,Math.min(1,_ld.subVectors(W[k],A).dot(_ln)/Math.max(_ln.lengthSq(),1e-12)));_ld.copy(A).addScaledVector(_ln,t).sub(W[k]);/* точка снимается и тогда, когда сосед ушёл за неё – путь не должен возвращаться назад */if(_ld.dot(N[k])>=0||_lq2.subVectors(W[k],A).dot(_lp2.subVectors(B,W[k]))<=0){on[k]=false;ch=true}}if(!ch)break}
  let L=0,p=a;for(let k=0;k<n;k++)if(on[k]){L+=p.distanceTo(W[k]);p=W[k]}return L+p.distanceTo(b)}
function lenPath(i,S){const p=parts[i],V=M.via&&M.via[i];if(!V)return 0;const e=padsOf(i);if(!e||!e.o.length||!e.i.length)return 0;
  if(p.lq0===undefined){const mean=(L,o)=>{o.set(0,0,0);for(const j of L)o.add(_ld.fromArray(parts[j].c));return o.multiplyScalar(1/L.length)};p.lqF=V.map(q=>!parts[q[3]].skin);p.lq0=viaLen(mean(e.o,_lp).clone(),mean(e.i,_lq).clone(),V.map(q=>new THREE.Vector3(q[0],q[1],q[2])),V.map(q=>new THREE.Vector3(q[4],q[5],q[6])),p.lqF)}
  if(p.lq0<.02)return 0;const at=(L,o)=>{o.set(0,0,0);for(const j of L)o.add(skinPoint(j,parts[j].c,S));return o.multiplyScalar(1/L.length)};
  const W=V.map(q=>skinPoint(q[3],q,S)),N=V.map((q,k)=>skinPoint(q[3],[q[0]+q[4]*.01,q[1]+q[5]*.01,q[2]+q[6]*.01],S).sub(W[k]));return viaLen(at(e.o,_lp),at(e.i,_lq),W,N,p.lqF)/p.lq0}
let _dmA=null;
function lenDome(i,S){if(_dmA===null){const p=parts[i],me=meshes[p.sysId];if(!me)return 0;let o=0;for(let j=0;j<i;j++)if(parts[j].sysId===p.sysId)o+=parts[j].v;const a=me.geometry.attributes.position.array,V=new Float32Array(p.v*3);let top=-1;
    for(let j=0;j<p.v;j++){const k=(o+j)*3;V[j*3]=a[k]/65535*M.ext[0]+M.min[0];V[j*3+1]=a[k+1]/65535*M.ext[1]+M.min[1];V[j*3+2]=a[k+2]/65535*M.ext[2]+M.min[2];if(top<0||V[j*3+1]>V[top*3+1])top=j}
    const zc=V[top*3+2]+.016,N=36,B=new Array(N).fill(null);let ym=9,xs=0,n=0;for(let k=0;k<V.length;k+=3)if(Math.abs(V[k+2]-zc)<.006){if(V[k+1]<ym)ym=V[k+1];xs+=V[k];n++}
    _dmA=[];if(n<40)return 0;const ox=xs/n,oy=ym+.005;
    for(let k=0;k<V.length;k+=3){if(Math.abs(V[k+2]-zc)>=.006)continue;const th=Math.atan2(V[k+1]-oy,V[k]-ox);if(th<0)continue;const b=Math.min(N-1,Math.floor(th/Math.PI*N)),r=Math.hypot(V[k]-ox,V[k+1]-oy);if(!B[b]||r>B[b][3])B[b]=[V[k],V[k+1],V[k+2],r]}
    _dmA=B.filter(Boolean);let l=0;for(let k=1;k<_dmA.length;k++)l+=Math.hypot(_dmA[k][0]-_dmA[k-1][0],_dmA[k][1]-_dmA[k-1][1],_dmA[k][2]-_dmA[k-1][2]);_dmA.l0=l}
  if(_dmA.length<12||!(_dmA.l0>.2))return 0;let l=0,a=null;for(const q of _dmA){const v=skinPoint(i,q,S);if(a)l+=v.distanceTo(a);a=v}return l/_dmA.l0}
function lenGeo(i,S){const p=parts[i],e=p.ends;if(!e)return 1;if(p.dome===undefined)p.dome=/^Diaphragm$/i.test(p.en);if(p.dome){const g=lenDome(i,S);if(g)return g}{const g=lenPath(i,S)||lenPads(i,S);if(g)return g}if(!p.l0){const c=p.c;p.l0=Math.hypot(e[0]-c[0],e[1]-c[1],e[2]-c[2])+Math.hypot(e[3]-c[0],e[4]-c[1],e[5]-c[2])}
  const a=skinPoint(i,e,S),m=skinPoint(i,p.c,S),b=skinPoint(i,[e[3],e[4],e[5]],S);return(a.distanceTo(m)+m.distanceTo(b))/Math.max(p.l0,1e-4)}

/* ---------- области ---------- */
function avg(re,side){const v=new THREE.Vector3();let n=0;parts.forEach(p=>{if(re.test(p.en)&&(!side||p.side===side)){v.x+=p.c[0];v.y+=p.c[1];v.z+=p.c[2];n++}});return n?v.multiplyScalar(1/n):null}
let REGIONS=[],regStep=-1;
/* ---------- области «Обзора» ----------
   каждая кнопка задаёт вид целиком: слои, состав, полупрозрачный контекст и камеру – ничего не остаётся от предыдущей кнопки.
   у областей с «шагами» сверху появляются чипы (как слои мышц живота): шаг меняет состав и, если нужно, ракурс.
   конечности показываются по одной (левой) стороне: другая не заслоняет сустав. */
let RSD=2;const mirP=p=>p._mp||(p._mp=Object.assign(Object.create(p),{c:[-p.c[0],p.c[1],p.c[2]],side:p.side===1?2:p.side===2?1:0})),rgFlip=R=>!!(R&&R.side&&!R.eye&&R.side!==RSD),rgCen=R=>{const c=(R.c?R.c():R.t()).clone();if(rgFlip(R))c.x=-c.x;return c};
const rgSide=s=>p=>!s||p.side===s||(p.side===0&&(s===1?p.c[0]>-.005:p.c[0]<.005));
function rgNear(c,R){return p=>{const dx=p.c[0]-c.x,dy=p.c[1]-c.y,dz=p.c[2]-c.z,q=R+Math.min(p.r,.3)*.7;return dx*dx+dy*dy+dz*dz<q*q}}
function avgS(re,s){const v=new THREE.Vector3(),ok=rgSide(s);let n=0;parts.forEach(p=>{if(re.test(p.en)&&ok(p)){v.x+=p.c[0];v.y+=p.c[1];v.z+=p.c[2];n++}});return n?v.multiplyScalar(1/n):null}
const RX={
 thB:/ rib$|costal cartilage|^(Body of sternum|Manubrium|Xiphoid process)$|thoracic vertebra$|disk of .*thoracic vertebra|clavicle$/i,
 thM:/pectoralis|serratus anterior|subclavius|intercostal|transversus thoracis/i,
 thW:/intercostal|transversus thoracis|subcostal|levatores costarum|diaphragm/i,
 thGV:/aort|pulmonary (trunk|arter|vein)|vena cava|brachiocephalic|azygos|common carotid|subclavian (artery|vein)|internal thoracic/i,
 cor:/coronary|cardiac vein|interventricular|marginal (artery|vein|branch)|diagonal branch|circumflex branch|conus branch|septal branch|vein of left ventricle|ventricular branch|atrial branch|nodal branch/i,
 abB:/lumbar vertebra$|disk of .*lumbar vertebra|^(Sacrum|Coccyx)$|hip bone$|(eleventh|twelfth) (rib|thoracic vertebra)$/i,
 kid:/kidney|renal|ureter|adrenal|suprarenal|urinary bladder/i,
 retroV:/aorta|vena cava|renal (artery|vein)|common iliac|internal iliac|external iliac|gonadal|testicular|ovarian|lumbar (artery|vein|arteries|veins)|celiac|superior mesenteric|inferior mesenteric|median sacral/i,
 retroM:/psoas|iliacus|quadratus lumborum|diaphragm/i,
 pvM:/levator ani|puborectalis|pubococcygeus|iliococcygeus|coccygeus|anal sphincter|perine|bulbospongiosus|ischiocavernosus|obturator internus|urethral sphincter|piriformis/i,
 pvB:/^(Sacrum|Coccyx)$|hip bone$|fifth lumbar vertebra$|disk of fifth lumbar/i,
 shB:/clavicle$|scapula$|humerus$|^(Manubrium|Body of sternum)$|(first|second|third|fourth|fifth) (rib|costal cartilage)$/i,
 shJ:/clavicle$|scapula$|humerus$/i,
 shM:/deltoid|pectoralis|trapezius|latissimus|biceps brachii|triceps brachii|coracobrachialis|teres|serratus anterior|subclavius|levator scapulae|rhomboid|supraspinatus|infraspinatus|subscapularis/i,
 cuff:/supraspinatus|infraspinatus|teres (minor|major)|subscapularis/i,
 shL:/glenohumeral ligament|coracohumeral|coraco-?acromial|acromioclavicular ligament|disc of acromioclavicular|trapezoid ligament|conoid ligament|transverse scapular|transverse humeral|glenoid labrum|sternoclavicular|costoclavicular|interclavicular|cartilage of (glenoid cavity|head of humerus|acromion|acromial end of clavicle)/i,
 shC:/capsule of (glenohumeral|acromioclavicular)|bursa/i,
 haB:/phalanx of .*(finger|thumb)|metacarpal|scaphoid|lunate|triquetral|pisiform|trapezium$|trapezoid$|capitate|hamate|radius$|ulna$/i,
 haT:/flexor digitorum|extensor digitorum|flexor pollicis longus|extensor pollicis|abductor pollicis longus|extensor indicis|extensor digiti minimi|carpi|palmaris longus/i,
 haTc:/extensor hood|lateral band of extensor|intertendinous connections|^tendon of|annular ligament|cruciform ligaments|oblique ligament of/i,
 knB:/femur$|tibia$|fibula$|patella$/i,
 knM:/rectus femoris|vastus|sartorius|gracilis|semitendinosus|semimembranosus|biceps femoris|gastrocnem|plantaris|popliteus|articularis genus|soleus|tibialis anterior|extensor digitorum longus|fibularis longus/i,
 knL:/cruciate|menisc|collateral ligament|patellar ligament|transverse ligament of knee|popliteal ligament|popliteofibular|ligament of fibular head|articular cartilage of (distal end of femur|proximal end of tibia|patella)/i,
 knC:/capsule of (knee|superior tibiofibular)|bursa|fat pad|subpopliteal recess/i,
 /* сосуды и нервы подколенной ямки и коленной сети – без длинных кожных ветвей, проходящих мимо */
 knV:/popliteal|genicular|sural (arter|vein)|tibial recurrent|small saphenous|^(left|right) (anterior|posterior) tibial (artery|vein)|^(tibial|common fibular|sural) nerve$|medial sural cutaneous|^(left|right) (femoral (artery|vein)|fibular (artery|vein))$/i,
 ftB:/phalan|metatarsal|talus|calcaneus|navicular|cuboid|cuneiform bone|sesamoid bone of|tibia$|fibula$/i,
 ftT:/tibialis (anterior|posterior)|fibularis|extensor digitorum longus|extensor hallucis longus|flexor digitorum longus|flexor hallucis longus|gastrocnem|soleus|plantaris/i};
function buildRegions(){const H=M.ext[1],G=M.rig&&M.rig[1]?new THREE.Vector3(...M.rig[1].gh):new THREE.Vector3(.165,H*.79,-.024),
    KC=avgS(/^(Medial|Lateral) meniscus$|patella$/i,1)||new THREE.Vector3(.075,H*.26,-.01),HC=avgS(/metacarpal bone/i,1)||new THREE.Vector3(.28,H*.48,0),
    FC=avgS(/metatarsal bone|talus/i,1)||new THREE.Vector3(.07,.04,.05),hn=p=>catReg(p)==='hn',ab=p=>['ab','pv'].includes(catReg(p)),
    nSh=rgNear(G,.11),nHa0=rgNear(HC,.09),nHa=p=>nHa0(p)&&catReg(p)==='ul'&&(p.layer.id!=='fas'||/retinacul|aponeurosis|sheath/i.test(p.en)),nKn=rgNear(KC,.1),nFt0=rgNear(FC,.1),nFt=p=>nFt0(p)&&catReg(p)==='ll'&&(p.layer.id!=='fas'||/retinacul|sheath|plantar aponeurosis/i.test(p.en)),L=(p,s)=>p.layer.id===s;
  REGIONS=[
   {name:'Всё тело',body:true,L:LDEF},
   {name:'Голова',t:()=>avg(/sphenoid bone/i)||new THREE.Vector3(0,H*.93,0),r:.17,az:.4,steps:[
     {n:'Мышцы',L:'muscle bone conn sens',f:hn,d:'Мимические и жевательные мышцы, мышцы шеи; под ними – череп.'},
     {n:'Череп',L:'bone conn sens',f:hn,d:'Кости черепа, зубы, шейные позвонки и подъязычная кость.'},
     {n:'Сосуды',L:'art ven bone',f:hn,d:'Сонные и позвоночные артерии с ветвями, яремные вены, синусы твёрдой мозговой оболочки.'},
     {n:'Нервы',L:'nerves brain',f:hn,g:p=>L(p,'bone')&&hn(p),d:'Головной мозг и черепные нервы; череп – полупрозрачно.'},
     {n:'Лимфоузлы',L:'lymph bone',f:hn,d:'Лимфатические узлы головы и шеи.'}]},
   {name:'Мозг',brain:true,az:1.25,t:()=>BC.clone(),c:()=>BC.clone(),r:.12,L:'brain'},
   {name:'Глаз',eye:true,t:()=>eyeTarget(0),c:()=>eyeTarget(0),r:.034,az:.75,L:'sens muscle conn nerves art ven brain',f:p=>p.eo>0&&(p.side===1||(p.side===0&&p.c[0]>-.004))},
   {name:'Сердце',t:()=>U.uHeart.value.clone(),r:.105,steps:[
     {n:'Сердце',L:'heart art ven',f:p=>L(p,'heart')||HEARTV.test(p.en)||RX.cor.test(p.en),d:'Сердце с венечными сосудами, аортой, лёгочным стволом и полыми венами.'},
     {n:'Камеры и клапаны',L:'heart',f:p=>!/^Wall of/i.test(p.en),d:'Стенки скрыты: полости предсердий и желудочков (синие – правые, красные – левые), клапаны и сосочковые мышцы.'},
     {n:'Венечные сосуды',L:'art ven',f:p=>RX.cor.test(p.en)||/^(Ascending aorta|Arch of aorta)$/i.test(p.en),g:p=>L(p,'heart')&&/^Wall of/i.test(p.en),d:'Венечные артерии и вены, питающие само сердце; стенка – полупрозрачно.'}]},
   {name:'Лимфа',body:true,az:0,L:'lymph bone',dim:true,lymph:true},
   /* головной мозг в области «Нервы» скрыт: здесь периферические нервы; спинной мозг оставлен – от него отходят спинномозговые нервы */
   {name:'Нервы',body:true,az:0,L:'nerves brain bone',dim:true,nerve:true,f:p=>p.layer.id!=='brain'||/spinal cord/i.test(p.en)},
   {name:'Железы',glob:true,az:0,t:()=>new THREE.Vector3(0,H*.72,0),r:.5,L:'endo dig uro lymph sens bone',dim:true,f:p=>p.layer.id==='bone'||p.gland>0},
   {name:'Грудная клетка',t:()=>(avg(/body of sternum/i)||new THREE.Vector3(0,H*.76,0)).setZ(0),r:.24,az:0,s0:2,steps:[
     {n:'Мышцы груди',L:'muscle bone conn',f:p=>L(p,'muscle')?RX.thM.test(p.en):L(p,'bone')?RX.thB.test(p.en):catReg(p)==='th',d:'Большая и малая грудные, передняя зубчатая и межрёберные мышцы на каркасе рёбер.'},
     {n:'Рёбра и дыхательные мышцы',L:'bone muscle conn',f:p=>L(p,'muscle')?RX.thW.test(p.en):L(p,'bone')?RX.thB.test(p.en):catReg(p)==='th',d:'Рёбра, грудина и грудные позвонки; межрёберные мышцы и диафрагма – главные мышцы дыхания.'},
     {n:'Органы',L:'bone resp heart art ven dig muscle lymph',f:p=>{const l=p.layer.id;return l==='bone'?RX.thB.test(p.en):l==='resp'?catReg(p)==='th'||/lung|bronch|trachea/i.test(p.en):l==='heart'?true:l==='art'||l==='ven'?(RX.thGV.test(p.en)||HEARTV.test(p.en))&&p.c[1]>1.1&&catReg(p)!=='ul':l==='dig'?/esophag/i.test(p.en):l==='muscle'?/diaphragm/i.test(p.en):l==='lymph'?/thymus/i.test(p.en):false},d:'Лёгкие, сердце с крупными сосудами, трахея, пищевод и вилочковая железа; снизу – диафрагма.'},
     {n:'Сердце и сосуды',L:'heart art ven',f:p=>L(p,'heart')||(RX.thGV.test(p.en)||HEARTV.test(p.en))&&p.c[1]>1.1&&catReg(p)!=='ul',g:p=>L(p,'bone')&&RX.thB.test(p.en)||L(p,'resp')&&/lobe of/i.test(p.en),d:'Сердце, аорта, лёгочный ствол и полые вены; рёбра и лёгкие – полупрозрачно.'},
     {n:'Лимфа',L:'lymph bone',f:p=>L(p,'lymph')?catReg(p)==='th'||/thoracic duct|thymus/i.test(p.en):RX.thB.test(p.en),d:'Лимфоузлы средостения, грудной проток и вилочковая железа.'}]},
   {name:'Живот и таз',t:()=>(avg(/lumbar vertebra|sacrum/i)||new THREE.Vector3(0,H*.6,0)).setZ(0),r:.25,az:0,steps:[
     {n:'Органы живота',L:'dig uro endo lymph bone',f:p=>{const l=p.layer.id;return l==='bone'?RX.abB.test(p.en):l==='dig'?p.c[1]<1.22&&ab(p):l==='uro'?p.c[1]<1.2&&(RX.kid.test(p.en)||ab(p)):l==='endo'?/adrenal|suprarenal/i.test(p.en):l==='lymph'?/spleen/i.test(p.en):false},d:'Желудок, печень, кишечник, селезёнка и почки; за ними – поясничный отдел позвоночника и таз.'},
     {n:'Почки и крупные сосуды',L:'uro endo art ven muscle bone',f:p=>{const l=p.layer.id;return l==='bone'?RX.abB.test(p.en):l==='uro'?RX.kid.test(p.en):l==='endo'?/adrenal|suprarenal/i.test(p.en):l==='art'||l==='ven'?RX.retroV.test(p.en)&&p.c[1]>.8&&p.c[1]<1.25:l==='muscle'?RX.retroM.test(p.en):false},d:'Забрюшинное пространство: почки с надпочечниками и мочеточниками, аорта и нижняя полая вена, поясничные мышцы.'},
     {n:'Малый таз',L:'uro dig muscle bone conn',f:p=>{const l=p.layer.id;return l==='bone'?RX.pvB.test(p.en):l==='uro'?p.c[1]<1&&ab(p):l==='dig'?/rectum|anal|sigmoid/i.test(p.en):l==='muscle'?RX.pvM.test(p.en):l==='conn'?catReg(p)==='pv':false},d:'Мочевой пузырь, прямая кишка и половые органы; мышцы тазового дна.'},
     {n:'Сосуды',L:'art ven bone',f:p=>L(p,'bone')?RX.abB.test(p.en):ab(p)&&p.c[1]>.72,d:'Артерии и вены живота и таза.'},
     {n:'Нервы',L:'nerves brain bone',f:p=>L(p,'bone')?RX.abB.test(p.en):L(p,'brain')?/cauda equina|spinal cord/i.test(p.en)&&p.c[1]<1.15:ab(p)&&p.c[1]>.72,d:'Поясничное и крестцовое сплетения и начало нервов ноги.'}]},
   {name:'Мышцы живота',abs:true,az:.42,t:()=>{const v=new THREE.Vector3();let n=0;parts.forEach(p=>{if(p.al>0&&p.al<5){v.x+=p.c[0];v.y+=p.c[1];v.z+=p.c[2];n++}});return n?v.multiplyScalar(1/n).setX(0):new THREE.Vector3(0,H*.6,0)},r:.25,L:'muscle bone conn',dim:true,f:p=>p.al>0||p.layer.id==='bone'||/^Inguinal ligament$/.test(p.en)},
   {name:'Плечо',side:1,t:()=>G.clone().add(new THREE.Vector3(-.012,-.012,-.008)),c:()=>G.clone(),r:.15,az:.5,s0:1,steps:[
     {n:'Мышцы',L:'muscle bone',f:p=>L(p,'bone')?RX.shB.test(p.en):RX.shM.test(p.en)&&nSh(p),az:.5,pol:1.45,r:.23,dt:[0,-.03,.01],d:'Дельтовидная, большая грудная, трапециевидная и широчайшая мышцы; двуглавая и трёхглавая мышцы плеча.'},
     {n:'Вращательная манжета',L:'muscle bone',f:p=>L(p,'bone')?RX.shJ.test(p.en):RX.cuff.test(p.en),g:p=>L(p,'muscle')&&/deltoid/i.test(p.en),az:1.95,pol:1.35,r:.13,d:'Надостная, подостная, малая круглая и подлопаточная мышцы прижимают головку плечевой кости к впадине лопатки; дельтовидная – полупрозрачно.'},
     {n:'Сустав и связки',L:'bone conn',f:p=>L(p,'bone')?RX.shJ.test(p.en):RX.shL.test(p.en)&&nSh(p),az:.55,pol:1.3,r:.062,dt:[-.008,.006,.008],d:'Суставная губа и связки плечевого сустава, акромиально-ключичный сустав, клювовидно-акромиальная и клювовидно-ключичные связки.'},
     {n:'Капсула и сумки',L:'bone conn',f:p=>L(p,'bone')?RX.shJ.test(p.en):RX.shC.test(p.en)&&nSh(p),az:.9,pol:1.35,r:.07,dt:[0,.004,0],d:'Суставная капсула и синовиальные сумки: подакромиальная и поддельтовидная отделяют сухожилия манжеты от кости и дельтовидной мышцы.'},
     {n:'Сосуды и нервы',L:'bone art ven nerves',f:p=>L(p,'bone')?RX.shB.test(p.en):rgNear(G,.13)(p)&&Math.abs(p.c[0])>.055&&p.c[1]<1.47&&!/cardiac|coronary|pulmonary|segmental|lingular|aort|vena cava|intercostal|thoracic|vertebral|carotid|jugular|thyroid/i.test(p.en),az:.35,pol:1.5,r:.15,dt:[-.03,-.025,.015],d:'Подмышечные артерия и вена, плечевое сплетение, подмышечный и надлопаточный нервы.'}]},
   {name:'Кисть',side:1,t:()=>HC.clone(),r:.11,az:0,steps:[
     {n:'Мышцы кисти',L:'muscle bone conn',f:p=>L(p,'muscle')?p.c[1]<.86&&catReg(p)==='ul':L(p,'bone')?RX.haB.test(p.en):nHa(p),d:'Мышцы возвышений большого пальца и мизинца, червеобразные и межкостные мышцы.'},
     {n:'Сухожилия',L:'muscle bone fas conn',f:p=>L(p,'muscle')?RX.haT.test(p.en)||p.c[1]<.86&&catReg(p)==='ul':L(p,'bone')?RX.haB.test(p.en):L(p,'conn')?RX.haTc.test(p.en)&&nHa(p):nHa(p),d:'Сухожилия сгибателей и разгибателей пальцев, удерживатели, ладонный апоневроз и влагалища сухожилий.'},
     {n:'Кости и связки',L:'bone conn',f:p=>L(p,'bone')?RX.haB.test(p.en):nHa(p)&&!RX.haTc.test(p.en),d:'Кости запястья, пястные кости и фаланги, связки и капсулы суставов кисти.'},
     {n:'Сосуды и нервы',L:'bone art ven nerves',f:p=>L(p,'bone')?RX.haB.test(p.en):nHa(p),d:'Ладонные артериальные дуги, пальцевые артерии и нервы – ветви срединного, локтевого и лучевого нервов.'}]},
   {name:'Колено',side:1,t:()=>KC.clone(),r:.12,az:.45,s0:1,steps:[
     {n:'Мышцы',L:'muscle bone conn fas',f:p=>{const l=p.layer.id;return l==='bone'?RX.knB.test(p.en):l==='muscle'?RX.knM.test(p.en)&&nKn(p):l==='conn'?/patellar ligament/i.test(p.en):l==='fas'?/iliotibial|patellar retinaculum/i.test(p.en):false},az:.45,pol:1.5,r:.17,d:'Спереди – четырёхглавая мышца со связкой надколенника, изнутри – «гусиная лапка», сзади – двуглавая мышца бедра и икроножная.'},
     {n:'Связки',L:'bone conn fas',f:p=>{const l=p.layer.id;return l==='bone'?RX.knB.test(p.en):l==='conn'?RX.knL.test(p.en)&&!RX.knC.test(p.en)&&nKn(p):l==='fas'?/patellar retinaculum/i.test(p.en):false},az:.5,pol:1.5,r:.1,d:'Связка надколенника и его удерживатели, большеберцовая и малоберцовая коллатеральные связки.'},
     {n:'Мениски и крестообразные',L:'bone conn',f:p=>{const l=p.layer.id;return l==='bone'?/femur$|tibia$|fibula$/i.test(p.en):l==='conn'?/menisc|cruciate|transverse ligament of knee|collateral ligament|articular cartilage of (distal end of femur|proximal end of tibia)/i.test(p.en)&&!/meniscopatellar/i.test(p.en)&&nKn(p):false},az:.3,pol:1.42,r:.064,d:'Надколенник убран. Внутри сустава – мениски и крестообразные связки. Потяните «Раздвинуть», чтобы развести бедренную и большеберцовую кости.'},
     {n:'Капсула и сумки',L:'bone conn',f:p=>{const l=p.layer.id;return l==='bone'?RX.knB.test(p.en):l==='conn'?(RX.knC.test(p.en)||/patellar ligament/i.test(p.en))&&nKn(p):false},az:.5,pol:1.5,r:.1,d:'Суставная капсула, жировое тело и синовиальные сумки колена.'},
     {n:'Сосуды и нервы',L:'bone art ven nerves',f:p=>L(p,'bone')?RX.knB.test(p.en):rgNear(KC,.12)(p)&&RX.knV.test(p.en),az:2.7,pol:1.5,r:.15,d:'Подколенные артерия и вена, коленные артерии; большеберцовый и общий малоберцовый нервы в подколенной ямке.'}]},
   {name:'Стопа',side:1,t:()=>FC.clone(),r:.13,az:.6,pol:1.2,steps:[
     {n:'Мышцы стопы',L:'muscle bone conn',f:p=>L(p,'muscle')?p.c[1]<.075&&catReg(p)==='ll':L(p,'bone')?RX.ftB.test(p.en):nFt(p),az:.6,pol:1.2,d:'Короткие разгибатели на тыле стопы и мышцы подошвы.'},
     {n:'Подошва',L:'muscle bone',f:p=>L(p,'muscle')?p.c[1]<.075&&catReg(p)==='ll':RX.ftB.test(p.en),az:.3,pol:2.55,d:'Вид снизу: мышцы подошвы в несколько слоёв поддерживают свод стопы.'},
     {n:'Сухожилия',L:'muscle bone fas',f:p=>L(p,'muscle')?RX.ftT.test(p.en)||p.c[1]<.075&&catReg(p)==='ll':L(p,'bone')?RX.ftB.test(p.en):nFt(p),az:.6,pol:1.25,d:'Сухожилия мышц голени с влагалищами и удерживателями, ахиллово сухожилие, подошвенный апоневроз.'},
     {n:'Кости и связки',L:'bone conn',f:p=>L(p,'bone')?RX.ftB.test(p.en):nFt(p),az:.6,pol:1.2,d:'Кости предплюсны, плюсны и пальцев, связки голеностопного сустава и свода стопы.'},
     {n:'Сосуды и нервы',L:'bone art ven nerves',f:p=>L(p,'bone')?RX.ftB.test(p.en):nFt(p),az:.6,pol:1.2,d:'Тыльная артерия стопы, подошвенные артерии и нервы.'}]}];
  REGIONS.forEach(R=>{if(typeof R.L==='string')R.L=R.L.split(' ');if(R.steps)R.steps.forEach(S=>{S.L=S.L.split(' ')})});
  }
function markRegion(i){region=i}
/* состав и слои текущего шага области; камера – только если у шага свой ракурс */
function regApply(fly){const R=REGIONS[region];if(!R)return;const St=R.steps?R.steps[regStep]:R,Ls=St.L||LDEF,fl=rgFlip(R),side=rgSide(fl?RSD:R.side||0),f=St.f&&fl?p=>St.f(mirP(p)):St.f,gh=St.g&&fl?p=>St.g(mirP(p)):St.g,sx=fl?-1:1;
  LAYERS.forEach(l=>setLayer(l,Ls.includes(l.id)));
  focus=f||R.side?p=>Ls.includes(p.layer.id)&&side(p)&&(!f||f(p)):null;ghostFn=gh?p=>side(p)&&gh(p):null;
  if(focus&&!R.body&&!R.glob){const t=regT(R,St);focSet(focus,rgCen(R),t,St.r||R.r||.2)}else foc=null;
  isolated=false;if(sel.size||primary>=0)select(-1);
  if(fly&&St.r)flyTo(regT(R,St),fitDist(St.r),(St.az!=null?St.az:R.az||0)*sx,St.pol!=null?St.pol:R.pol);else if(fly&&St.az!=null)flyTo(null,null,St.az*sx,St.pol);paint()}
function regT(R,St){const t=R.t().clone();if(St&&St.dt)t.add(new THREE.Vector3(St.dt[0],St.dt[1],St.dt[2]));if(rgFlip(R))t.x=-t.x;return t}
function regStepGo(k){const R=REGIONS[region];if(!R||!R.steps||!R.steps[k])return;if(spread>0){spread=shown=folS=0;setSpread(0)}regStep=k;regApply(true);regMark()}
function regDesc(){const R=REGIONS[region];return R&&R.steps&&R.steps[regStep]?R.steps[regStep].d||'':''}
function regMark(){if(legendKind!=='steps')return;[...$('legend').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===regStep));
  const C=$('legcap'),d=regDesc(),R=REGIONS[region];C.hidden=!d||$('legend').hidden;C.textContent='';if(d){const st=document.createElement('strong');st.textContent=R.steps[regStep].n+'. ';C.append(st,d)}layoutFree()}
function goRegion(i){if(mv.on)mvQuiet();const R=REGIONS[i];if(!R)return;
  hidden.clear();marks.clear();tourHide.clear();isolated=false;xraySel=false;bloodV=false;abK=0;if(peel)setPeel(0);setClip(-1);catClear();ghostFn=null;
  if(sel.size||primary>=0)select(-1);spread=shown=folS=0;U.uS1.value=U.uS2.value=0;$('spread').value=0;$('spreadOut').textContent='0%';
  markRegion(i);U.uDim.value=R.dim?1:0;lymphFocus=!!R.lymph;U.uInfl.value=R.lymph?.0022:.0008;U.uInflN.value=R.nerve?.0013:.0003;
  regStep=R.steps?R.s0||0:-1;regApply(false);legendShow(regionLegend());if(R.abs)absLayer(0,true);regMark();
  const St=R.steps?R.steps[regStep]:R,az=(St.az!=null?St.az:R.az||0)*(rgFlip(R)?-1:1),pol=St.pol!=null?St.pol:R.pol;
  if(R.body)flyTo(HOME,bodyDist(0),az,pol);else flyTo(regT(R,St),fitDist(St.r||R.r),az,pol);paint()}

/* ---------- разделы атласа: каталог готовых видов по областям (как в анатомических атласах: область → раздел → вид) ---------- */
/* область структуры считается по её центру в исходной позе и по названию; конечности показываются по одной стороне (левая сторона модели, side 1) */
const CAT_UL=/humer|radius|ulna|scaphoid|lunate|triquetr|pisiform|trapezium|trapezoid(?! ligament)|capitate|hamate|metacarp|finger|thumb|pollicis|\bhand\b|palmar|deltoid|biceps brachii|triceps|brachialis|brachioradialis|coracobrachialis|anconeus|supinator|pronator|carpi|palmaris|axillary|brachial(?! plexus)|radial|ulnar|cephalic vein|basilic|median (nerve|cubital|antebrachial)|musculocutaneous|supraspinatus|infraspinatus|teres|subscapularis|scapula|clavicle|acromi|coraco|glenohumeral|glenoid|elbow|wrist|cubital|antebrachi|forearm|of arm|arm\b|subclavius/i;
const CAT_LL=/glute|piriformis|gemell|obturator externus|quadratus femoris|tensor fasciae latae|iliotibial|femur|femoral|femoris|hip joint|iliofemoral|ischiofemoral|pubofemoral|trochanter|sciatic|saphenous|acetabul|ligament of head of femur|zona orbicularis/i;
function catReg(p){if(p.creg)return p.creg;const x=Math.abs(p.c[0]),y=p.c[1],n=p.en;let r;
  if(p.layer.id==='skin')r='skin';
  else if(y<.80&&!(x>.19&&y>.6))r='ll';
  else if(CAT_LL.test(n)&&!/pudendal|obturator internus/i.test(n))r='ll';
  else if((x>.175&&y>.62)||(CAT_UL.test(n)&&!/brachiocephalic|radiation|arm of|pectoral/i.test(n)))r='ul';
  else r=y>1.43?'hn':y>1.2?'th':y>.97?'ab':'pv';
  return p.creg=r}
const CAT_REG=[['hn','Голова и шея'],['th','Грудь'],['bk','Спина'],['ab','Живот'],['pv','Таз'],['ul','Верхняя конечность'],['ll','Нижняя конечность']];
const CAT_SEC=[['top','Топография'],['bone','Кости'],['conn','Соединения'],['mus','Мышцы'],['fas','Фасции'],['vas','Сосуды'],['nrv','Нервы'],['org','Органы']];
const CAT_ALL='muscle bone conn heart resp dig uro endo lymph art ven brain nerves sens';
const cR=r=>p=>catReg(p)===r,cRe=(re,r)=>p=>re.test(p.en)&&(!r||r.includes(catReg(p)));
const cBack=p=>!['ul','ll','skin'].includes(catReg(p))&&p.c[2]<-.035&&p.c[1]>.85&&p.c[1]<1.56;
const CAT_FACEV=/^facial (artery|vein)|common facial|labial|angular (artery|vein)|maxillary (artery|veins)|superficial temporal|deep temporal|middle meningeal|alveolar|palatine|buccal artery|infra-orbital artery|pterygoid canal|sphenopalatine|transverse facial|mental branch|mylohyoid branch|retromandibular|submental|external carotid|posterior auricular|pharyngeal artery|^occipital (artery|vein)|lingual vein/i;
const cEyeM=/(superior|inferior|lateral|medial) rectus(?! (capitis|abdominis|femoris))|(superior|inferior) oblique(?! part)|levator palpebrae/i;
/* [id, область, раздел, название, слои вида, отбор, слои-контекст в рентгене, азимут камеры, полярный угол, сторона] */
const CAT=[
 ['hn_top','hn','top','Голова и шея: все слои',CAT_ALL,cR('hn'),'skin',.55],
 ['hn_skull','hn','bone','Череп и зубы','bone',p=>catReg(p)==='hn'&&p.c[1]>1.49&&!/vertebra|disk|hyoid|cricoid|arytenoid|cornicul|cuneiform|thyroid/i.test(p.en),'skin',.6],
 ['hn_cerv','hn','bone','Шейные позвонки и подъязычная кость','bone conn',p=>catReg(p)==='hn'&&(p.c[1]<1.53||/atlas|axis|atlanto|dens/i.test(p.en))&&!/tooth|mandible|maxilla|stapes|incus|malleus/i.test(p.en),'muscle skin',.7],
 ['hn_ear','hn','bone','Слуховые косточки и среднее ухо','bone sens',cRe(/incus|malleus|stapes|tympanic|cochlea|vestibule|auditory tube/i),'bone',1.57,null,1],
 ['hn_conn','hn','conn','Связки и суставы головы и шеи','conn',cR('hn'),'bone',.7],
 ['hn_mneck','hn','mus','Мышцы шеи спереди и сбоку','muscle',cRe(/sternocleidomastoid|scalen|hyoid|digastric|platysma|longus colli|longus capitis|rectus capitis (anterior|lateralis)|sternothyroid|thyrohyoid/i),'bone skin',.5],
 ['hn_mmast','hn','mus','Жевательные мышцы','muscle',cRe(/masseter|^temporalis$|pterygoid/i),'bone skin',1.25,null,1],
 ['hn_mface','hn','mus','Мимические мышцы','muscle conn',p=>/^(frontalis|occipitalis|temporoparietalis|procerus|corrugator supercilii|nasalis|depressor septi nasi|orbital part of orbicularis oculi|palpebral part of orbicularis oculi|levator labii superioris|levator labii superioris alaeque nasi|levator anguli oris|zygomaticus (major|minor)|risorius|buccinator|orbicularis oris|depressor anguli oris|depressor labii inferioris|mentalis|epicranial aponeurosis)$/i.test(p.en),'bone skin',.55],
 ['hn_mnape','hn','mus','Мышцы затылка и задней поверхности шеи','muscle',cRe(/splenius|semispinalis (capitis|cervicis)|obliquus capitis|rectus capitis posterior|longissimus (capitis|cervicis)|iliocostalis cervicis|levator scapulae|descending part.*trapezius|interspinales cervicis|cervical intertransversarii|cervical rotator/i),'bone skin',Math.PI-.5],
 ['hn_mlar','hn','mus','Мышцы гортани, глотки и нёба','muscle resp',cRe(/arytenoid|crico|vocalis|aryepiglott|pharyngeal constrictor|palat|uvul|pharyngeus|glossus|veli palatini|epiglottis/i),'bone',.9],
 ['hn_meye','hn','mus','Мышцы глазного яблока','muscle sens',p=>(cEyeM.test(p.en)||(p.layer.id==='sens'&&/sclera|cornea|common tendinous ring/i.test(p.en)))&&p.side!==2,'bone',.75,null,1],
 ['hn_fas','hn','fas','Фасции шеи, жевательная и височная','fas',cRe(/cervical fascia|masseteric fascia|temporal fascia/i),'muscle bone',.8,null,1],
 ['hn_art','hn','vas','Артерии головного мозга','art',p=>catReg(p)==='hn'&&p.c[1]>1.5&&!/retinal|ciliary|ophthalmic|lacrimal/i.test(p.en)&&!CAT_FACEV.test(p.en)&&!/carotid artery$|vertebral artery|^occipital artery/i.test(p.en),'bone brain',.9],
 ['hn_eyev','hn','vas','Сосуды и нервы глаза','art ven nerves',p=>/retinal|ciliary|ophthalmic|lacrimal (artery|nerve)|vorticose|optic nerve|oculomotor|trochlear|abducens|nasociliary|frontal nerve|supra-?orbital|supratrochlear|infratrochlear|ethmoidal nerve/i.test(p.en)&&p.side!==2,'bone sens',.75,null,1],
 ['hn_neckv','hn','vas','Сосуды шеи','art ven',p=>/carotid|jugular|vertebral (artery|vein)|subclavian|thyroid (artery|vein)|brachiocephalic|basilar|^facial (artery|vein)|common facial|lingual vein|^occipital (artery|vein)|posterior auricular|pharyngeal artery|retromandibular|submental/i.test(p.en)&&p.c[1]>1.33&&catReg(p)!=='ul','bone muscle',.45],
 ['hn_facev','hn','vas','Сосуды лица, височной и подвисочной областей','art ven',p=>CAT_FACEV.test(p.en)&&p.c[1]>1.42&&catReg(p)!=='ul','bone skin',.75],
 ['hn_sinus','hn','vas','Синусы твёрдой мозговой оболочки и яремные вены','ven',p=>/sinus|basilar venous plexus|internal jugular/i.test(p.en)&&p.c[1]>1.38&&p.layer.id==='ven','bone brain',.9],
 ['hn_cn','hn','nrv','Черепные нервы','nerves',p=>catReg(p)==='hn'&&!/brachial plexus|occipital nerve|auricular nerve|transverse cervical|supraclavicular|phrenic/i.test(p.en),'bone brain',.9],
 ['hn_brain','hn','nrv','Головной мозг','brain',cR('hn'),'bone skin',.9],
 ['hn_plex','hn','nrv','Шейное и плечевое сплетения','nerves',p=>/brachial plexus|phrenic|transverse cervical nerve|(greater|lesser) occipital nerve|great auricular|supraclavicular nerves|accessory nerve/i.test(p.en)&&p.c[1]>1.2,'bone muscle',.5],
 ['hn_mouth','hn','org','Язык и слюнные железы','dig',cR('hn'),'bone skin',.9],
 ['hn_lar','hn','org','Гортань и щитовидная железа','resp endo bone',p=>/epiglottis|thyroid|parathyroid|cricoid|arytenoid|cornicul|cuneiform|hyoid|trachea|larynx/i.test(p.en)&&p.c[1]>1.38&&p.c[1]<1.55,'bone muscle',.5],
 ['hn_sens','hn','org','Глаз и ухо','sens',cR('hn'),'bone',.75],
 ['hn_glands','hn','org','Железы головы: гипофиз, шишковидное тело','endo brain',p=>/pituitary|pineal|hypothalam/i.test(p.en),'bone brain',1.3],

 ['th_top','th','top','Грудная клетка: все слои',CAT_ALL,cR('th'),'skin',.4],
 ['th_bone','th','bone','Рёбра, грудина и грудные позвонки','bone',p=>catReg(p)==='th'||/(^| )rib$|costal cartilage|thoracic vertebra$/i.test(p.en),'heart resp',.4],
 ['th_conn','th','conn','Суставы и связки грудной клетки','conn',cR('th'),'bone',.4],
 ['th_msup','th','mus','Грудные мышцы','muscle',cRe(/pectoralis|serratus anterior|subclavius/i),'bone skin',.4],
 ['th_mdeep','th','mus','Межрёберные мышцы и диафрагма','muscle',cRe(/intercostal|transversus thoracis|subcostal|levatores costarum|diaphragm/i),'bone heart resp',.4],
 ['th_fas','th','fas','Фасции груди и подмышки','fas',cRe(/^(pectoral|clavipectoral|axillary) fascia/i),'muscle bone',.45,null,1],
 ['th_heart','th','vas','Сердце и клапаны','heart art ven',p=>p.layer.id==='heart'||HEARTV.test(p.en),'bone resp',.25],
 ['th_great','th','vas','Аорта и крупные сосуды груди','art ven',p=>/aort|pulmonary (trunk|arter|vein)|vena cava|brachiocephalic|subclavian|azygos|common carotid|internal thoracic|bronchial (artery|vein)/i.test(p.en)&&p.c[1]>1.12&&catReg(p)!=='ul','heart bone',.3],
 ['th_nrv','th','nrv','Нервы груди: блуждающий, диафрагмальный, межрёберные','nerves',cR('th'),'bone',.4],
 ['th_lung','th','org','Лёгкие и бронхи','resp',p=>catReg(p)==='th'||/lung|bronch|trachea/i.test(p.en),'bone heart',.3],
 ['th_lymph','th','org','Лимфоузлы и грудной проток','lymph',cR('th'),'bone heart resp',.4],

 ['bk_top','bk','top','Спина: мышцы и позвоночник','muscle bone conn',p=>cBack(p)&&['muscle','bone','conn'].includes(p.layer.id),'skin',Math.PI],
 ['bk_spine','bk','bone','Позвоночник и крестец','bone',cRe(/vertebra|^atlas|^axis|sacrum|coccyx|intervertebral disk/i,['hn','th','ab','pv']),'skin',2.2],
 ['bk_lig','bk','conn','Связки позвоночника и рёберно-позвоночные суставы','conn',p=>cBack(p)||/longitudinal ligament|flavum|interspinous|supraspinous|intertransverse|nuchal|costotransverse|costovertebral|zygapophys|sacroiliac|iliolumbar/i.test(p.en),'bone',2.4],
 ['bk_msup','bk','mus','Поверхностные мышцы спины','muscle',cRe(/trapezius|latissimus|rhomboid|levator scapulae|serratus posterior/i),'bone skin',Math.PI],
 ['bk_mdeep','bk','mus','Глубокие мышцы спины','muscle',cRe(/iliocostalis|longissimus|spinalis|semispinalis|multifidus|rotator|interspinal|intertransvers|levatores costarum|quadratus lumborum|splenius/i,['hn','th','ab','pv']),'bone',Math.PI],
 ['bk_low','bk','mus','Поясница: мышцы и позвонки','muscle bone conn',p=>p.layer.id==='muscle'?/quadratus lumborum|multifidus lumborum|iliocostalis lumborum|longissimus thoracis|psoas|lumbar (rotator|intertransvers)|interspinales lumborum|lateral lumbar|medial lumbar/i.test(p.en):p.layer.id==='bone'?/lumbar vertebra|sacrum|hip bone|(eleventh|twelfth) (thoracic|rib)|twelfth rib|eleventh rib/i.test(p.en):/iliolumbar|sacro-?iliac/i.test(p.en),'skin',Math.PI-.45,1.45,0,[.86,1.2]],
 ['bk_fas','bk','fas','Фасции спины','fas',cRe(/investing cervical|fascia of latissimus|infraspinous|posterior layer of thoracolumbar|gluteal fascia/i,['hn','th','ab','bk','ul','pv','ll']),'muscle bone',Math.PI,1.45],
 ['bk_tlf','bk','fas','Пояснично-грудная фасция','fas',cRe(/thoracolumbar/i),'muscle bone',Math.PI-.35,1.45],
 ['bk_cord','bk','nrv','Спинной мозг и корешки','brain nerves',p=>/spinal cord|cauda equina|spinal ganglion|root of spinal nerve|sympathetic trunk|ganglia of sympathetic/i.test(p.en),'bone',2.5],

 ['ab_top','ab','top','Живот: все слои',CAT_ALL,cR('ab'),'skin',.35],
 ['ab_wall','ab','mus','Мышцы передней брюшной стенки','muscle conn',cRe(/abdominal oblique|transversus abdominis|rectus abdominis|pyramidalis|tendinous intersection|linea alba|rectus sheath|inguinal ligament/i),'bone skin',.35],
 ['ab_post','ab','mus','Задняя стенка живота и диафрагма','muscle',cRe(/diaphragm|psoas|iliacus|quadratus lumborum/i),'bone',.5],
 ['ab_fas','ab','fas','Фасции живота: собственная, поперечная, подвздошно-поясничная','fas',cRe(/investing abdominal|transversalis fascia|diaphragmatic fascia|iliopsoas fascia/i),'muscle bone',.5],
 ['ab_vas','ab','vas','Сосуды живота','art ven',cR('ab'),'bone dig uro',.35],
 ['ab_nrv','ab','nrv','Нервы и сплетения живота','nerves',cR('ab'),'bone',.4],
 ['ab_gi','ab','org','Желудок и кишечник','dig',cRe(/stomach|duoden|jejun|ileum|ileocecal|colon|cecum|caecum|appendix|rectum|mesentery|mesocolon|taenia|mesoappendix|esophag|oesophag/i),'bone',.3],
 ['ab_liver','ab','org','Печень, жёлчный пузырь и поджелудочная','dig',cRe(/hepat|liver|biliar|gallbladder|cystic duct|bile|pancrea|caudate|porta/i),'bone',.3],
 ['ab_kid','ab','org','Почки, мочеточники, надпочечники','uro endo art ven',p=>/kidney|renal|ureter|adrenal|suprarenal/i.test(p.en),'bone',.3],
 ['ab_lymph','ab','org','Лимфатические узлы и селезёнка','lymph',cR('ab'),'bone dig',.35],

 ['pv_top','pv','top','Таз: все слои',CAT_ALL,cR('pv'),'skin',.45],
 ['pv_bone','pv','bone','Тазовые кости, крестец и копчик','bone conn',p=>/hip bone|sacrum|coccyx|pubic|sacroiliac|sacrospinous|sacrotuberous|iliolumbar|symphysis|obturator membrane|inguinal ligament/i.test(p.en),'skin',.45],
 ['pv_floor','pv','mus','Мышцы тазового дна','muscle',cRe(/levator ani|puborectalis|pubococcygeus|iliococcygeus|coccygeus|anal sphincter|perine|bulbospongiosus|ischiocavernosus|obturator internus|urethral sphincter/i),'bone',.6,1.75],
 ['pv_fas','pv','fas','Фасции таза: грушевидной и подвздошно-поясничной мышц','fas',cRe(/piriformis fascia|iliopsoas fascia/i),'muscle bone',.6,1.3],
 ['pv_vas','pv','vas','Сосуды таза','art ven',p=>catReg(p)==='pv'||(/iliac|pudendal|vesical|rectal (artery|vein)|prostatic|uterine/i.test(p.en)&&p.c[1]<1.08&&p.c[1]>.78),'bone',.45],
 ['pv_nrv','pv','nrv','Нервы таза','nerves',p=>catReg(p)==='pv'||/sacral plexus|lumbosacral|pudendal|obturator nerve|cauda equina/i.test(p.en),'bone',.6],
 ['pv_org','pv','org','Органы малого таза','uro dig',cR('pv'),'bone',.9],
 ['pv_fem','pv','org','Женские органы малого таза','uro art ven',p=>p.sx===2&&p.c[1]<1.0,'bone',.35,1.35],
 ['th_breast','th','org','Молочная железа (женская анатомия)','uro',p=>p.sx===2&&p.c[1]>1.1,'muscle bone',.55,null,1],

 ['ul_top','ul','top','Рука: все слои',CAT_ALL,cR('ul'),'skin',.3,null,1],
 ['ul_bone','ul','bone','Кости руки и плечевого пояса','bone',cR('ul'),'muscle',.3,null,1],
 ['ul_conn','ul','conn','Плечевой, локтевой и лучезапястный суставы','conn',cR('ul'),'bone',.3,null,1],
 ['ul_cuff','ul','mus','Дельтовидная мышца и вращательная манжета','muscle',cRe(/deltoid|supraspinatus|infraspinatus|teres (major|minor)|subscapularis/i,['ul']),'bone',2.1,null,1],
 ['ul_arm','ul','mus','Мышцы плеча','muscle',cRe(/biceps brachii|brachialis|triceps|coracobrachialis|anconeus/i,['ul']),'bone',.3,null,1],
 ['ul_fore','ul','mus','Мышцы предплечья','muscle',cRe(/carpi|digitorum (superficialis|profundus)|extensor digitorum|extensor digiti minimi|pollicis longus|extensor pollicis brevis|pronator|supinator|brachioradialis|palmaris longus|extensor indicis/i,['ul']),'bone',.3,null,1],
 ['ul_hand','ul','mus','Мышцы кисти','muscle',p=>catReg(p)==='ul'&&p.layer.id==='muscle'&&p.c[1]<.86,'bone',.3,null,1],
 ['ul_fas','ul','fas','Фасции плеча и предплечья, межмышечные перегородки','fas',cRe(/deltoid fascia|infraspinous fascia|^brachial fascia|antebrachial fascia|intermuscular septum of arm/i),'muscle bone',.5,null,1],
 ['ul_ret','ul','fas','Удерживатели, апоневроз и влагалища сухожилий кисти','fas',p=>p.layer.id==='fas'&&p.c[1]>.7&&p.c[1]<.93&&/retinaculum|aponeurosis|sheath|(dorsal|palmar) fascia of hand/i.test(p.en),'muscle bone',.3,null,1],
 ['ul_art','ul','vas','Артерии руки','art',cR('ul'),'bone',.3,null,1],
 ['ul_ven','ul','vas','Вены руки','ven',cR('ul'),'bone',.3,null,1],
 ['ul_nrv','ul','nrv','Нервы руки и плечевое сплетение','nerves',p=>catReg(p)==='ul'||(/brachial plexus/i.test(p.en)&&p.c[1]<1.45),'bone',.3,null,1],
 ['ul_lymph','ul','org','Лимфоузлы подмышечной впадины и руки','lymph',p=>catReg(p)==='ul'||/axillary|cubital/i.test(p.en),'bone',.3,null,1],

 ['ll_top','ll','top','Нога: все слои',CAT_ALL,cR('ll'),'skin',.3,null,1],
 ['ll_bone','ll','bone','Кости ноги','bone',cR('ll'),'muscle',.3,null,1],
 ['ll_conn','ll','conn','Тазобедренный, коленный и голеностопный суставы','conn',cR('ll'),'bone',.3,null,1],
 ['ll_glut','ll','mus','Ягодичные мышцы и глубокие ротаторы бедра','muscle',cRe(/glute|piriformis|gemell|obturator (internus|externus)|quadratus femoris|tensor fasciae latae/i,['ll','pv']),'bone',Math.PI-.6,null,1],
 ['ll_thA','ll','mus','Бедро: передняя и медиальная группы','muscle',cRe(/sartorius|rectus femoris|vastus|articularis genus|adductor|gracilis|pectineus/i,['ll']),'bone',.3,null,1],
 ['ll_thP','ll','mus','Бедро: задняя группа','muscle',cRe(/biceps femoris|semitendinosus|semimembranosus/i,['ll']),'bone',Math.PI-.3,null,1],
 ['ll_legA','ll','mus','Голень: передняя и латеральная группы','muscle',cRe(/tibialis anterior|extensor digitorum longus|extensor hallucis longus|fibularis|peroneus/i,['ll']),'bone',.7,null,1],
 ['ll_legP','ll','mus','Голень: задняя группа','muscle',cRe(/gastrocnem|soleus|plantaris|popliteus|tibialis posterior|flexor digitorum longus|flexor hallucis longus/i,['ll']),'bone',Math.PI-.3,null,1],
 ['ll_foot','ll','mus','Мышцы стопы','muscle',p=>catReg(p)==='ll'&&p.layer.id==='muscle'&&p.c[1]<.075,'bone',.6,1.05,1],
 ['ll_fas','ll','fas','Широкая фасция бедра, подвздошно-большеберцовый тракт, фасция голени','fas',cRe(/fascia lata|gluteal fascia|fascia of (foot|sole)|iliotibial|crural fascia|popliteal fascia|femoral intermuscular|septum of leg|patellar retinaculum/i),'muscle bone',.6,null,1],
 ['ll_ret','ll','fas','Удерживатели и влагалища сухожилий стопы, подошвенный апоневроз','fas',p=>p.layer.id==='fas'&&p.c[1]<.16&&/retinacul|sheath|plantar aponeurosis/i.test(p.en),'muscle bone',.6,1.05,1],
 ['ll_art','ll','vas','Артерии ноги','art',cR('ll'),'bone',.3,null,1],
 ['ll_ven','ll','vas','Вены ноги','ven',cR('ll'),'bone',.3,null,1],
 ['ll_nrv','ll','nrv','Нервы ноги','nerves',cR('ll'),'bone',.5,null,1],
 ['ll_lymph','ll','org','Паховые лимфоузлы и лимфатика ноги','lymph',p=>catReg(p)==='ll'||/inguinal/i.test(p.en),'bone',.3,null,1]];
let catCur=null,catList=null,catRegOpen=null;
function catBuild(){if(catList)return catList;catList=[];
  for(const a of CAT){const L=a[4].split(' '),G=a[6]?a[6].split(' '):[],side=a[9]||0,f=a[5];
    const sOk=p=>!side||p.side===side||(p.side===0&&(side===1?p.c[0]>-.005:p.c[0]<.005)),ff=p=>L.includes(p.layer.id)&&sOk(p)&&f(p),ids=[];
    for(let i=0;i<parts.length;i++)if(parts[i].loaded&&ff(parts[i]))ids.push(i);
    if(ids.length<2)continue;
    const b=new THREE.Box3();ids.forEach(i=>{const c=parts[i].c,r=Math.min(parts[i].r,.25)*.5;b.expandByPoint(new THREE.Vector3(c[0]-r,c[1]-r,c[2]-r));b.expandByPoint(new THREE.Vector3(c[0]+r,c[1]+r,c[2]+r))});
    if(a[10]){b.min.y=Math.max(b.min.y,a[10][0]);b.max.y=Math.min(b.max.y,a[10][1])}const gb=b.clone().expandByScalar(.025);gb.expandByVector(b.getSize(new THREE.Vector3()).multiplyScalar(.12));
    const gf=p=>G.includes(p.layer.id)&&(p.layer.id==='skin'?true:gb.containsPoint(new THREE.Vector3(p.c[0],p.c[1],p.c[2])))&&sOk(p);
    catList.push({id:a[0],reg:a[1],sec:a[2],n:a[3],L,G,ff,gf,ids,box:b,az:a[7]||0,pol:a[8]||null,side})}
  return catList}
function catCam(P){const b=P.box,c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),az=P.az,pol=P.pol||Math.PI/2;
  const hw=Math.abs(Math.cos(az))*s.x/2+Math.abs(Math.sin(az))*s.z/2,dep=Math.abs(Math.sin(az))*s.x/2+Math.abs(Math.cos(az))*s.z/2,
    hh=Math.abs(Math.sin(pol))*s.y/2+Math.abs(Math.cos(pol))*dep;
  return{t:c,d:fitDist(Math.max(hh,.03)*1.38+.03,Math.max(hw,.03)*1.38+.03)+dep*.3,az,pol,r:Math.max(hh,hw,.03)*1.2+.02}}
function catMir(P){if(!P.side||P.side===RSD)return P;if(P.mr)return P.mr;const Q=Object.assign({},P);Q.ff=p=>P.ff(mirP(p));Q.gf=p=>P.gf(mirP(p));Q.side=RSD;Q.az=-P.az;Q.box=new THREE.Box3(new THREE.Vector3(-P.box.max.x,P.box.min.y,P.box.min.z),new THREE.Vector3(-P.box.min.x,P.box.max.y,P.box.max.z));Q.ids=[];parts.forEach((p,i)=>{if(p.loaded&&Q.ff(p))Q.ids.push(i)});return P.mr=Q}
function catApply(id){let P=catBuild().find(x=>x.id===id);if(!P)return;P=catMir(P);if(mv.on)mvQuiet();
  hidden.clear();marks.clear();tourHide.clear();isolated=false;xraySel=false;bloodV=false;abK=0;lymphFocus=false;if(/^(pv_fem|th_breast)$/.test(id))sexSet(2,true);if(SEX===2)parts.forEach((p,i)=>{if(p.sx===2&&FEM_PERI.test(p.en))hidden.add(i)});
  U.uDim.value=0;U.uInfl.value=.0008;U.uInflN.value=.0003;if(peel)setPeel(0);if(spread>0){spread=shown=folS=0;setSpread(0)}setClip(-1);regStep=-1;
  LAYERS.forEach(l=>setLayer(l,P.L.includes(l.id)));catCur=P;focus=P.ff;ghostFn=P.G.length?P.gf:null;catGhost=true;{const v=catCam(P);focSet(P.ff,v.t,v.t,v.r)}
  legendShow(null);markRegion(-1);select(-1);catBarShow();openCat(false);
  const v=catCam(P);flyTo(v.t,v.d,v.az,v.pol);paint();if(window.gtag)try{gtag('event','cat',{id})}catch(e){}}
let catGhost=true;
function catCheck(){if(catCur&&(focus!==catCur.ff||mv.on))catClear()}
function catClear(){catCur=null;ghostFn=null;const b=$('catBar');if(b&&!b.hidden){b.hidden=true;layoutFree()}}
function catBarShow(){const P=catCur,bar=$('catBar');if(!P){bar.hidden=true;return}
  const ch=$('catChips');ch.textContent='';
  if(P.G.length){const g=document.createElement('button');g.type='button';g.className='xr';g.textContent='Сквозь: '+P.G.map(x=>layerById[x].name.toLowerCase()).join(', ');g.setAttribute('aria-pressed',catGhost);
    g.addEventListener('click',()=>{catGhost=!catGhost;ghostFn=catGhost?P.gf:null;g.setAttribute('aria-pressed',catGhost);paint()});ch.appendChild(g)}
  if(P.L.length>1)P.L.forEach(id=>{const l=layerById[id];if(!P.ids.some(i=>parts[i].layer===l))return;const b=document.createElement('button');b.type='button';b.style.setProperty('--c',l.color);b.innerHTML='<i></i>'+l.name;b.setAttribute('aria-pressed',l.on);
    b.addEventListener('click',()=>{setLayer(l,!l.on);b.setAttribute('aria-pressed',l.on);if(!l.on&&[...sel].some(i=>parts[i].layer===l)){isolated=false;select(-1)}else paint()});ch.appendChild(b)});
  if(P.side)ch.appendChild(sideChip());bar.hidden=!ch.childElementCount;layoutFree()}
function catThumb(P){const im=document.createElement('img');im.alt='';im.loading='lazy';im.src='data/thumbs/'+P.id+'.jpg'+AV;if(P.side&&P.side!==RSD)im.style.transform='scaleX(-1)';im.onerror=()=>{im.replaceWith(Object.assign(document.createElement('span'),{className:'ph'}))};return im}
function catRender(reg){const box=$('catBody'),L=catBuild();box.textContent='';catRegOpen=reg||null;box.scrollTop=0;
  $('catBack').hidden=!reg;$('catHead').textContent=reg?CAT_REG.find(r=>r[0]===reg)[1]:'Все виды';
  if(!reg){{const h=document.createElement('h3');h.className='sh3';h.textContent='Быстро';const w=document.createElement('div');w.className='wrap';FAST.forEach(f=>btn(w,f[0],()=>goFast(f)));const h2=document.createElement('h3');h2.className='sh3';h2.textContent='Подробно, с картинками';box.append(h,w,h2)}const g=document.createElement('div');g.className='cgrid';
    CAT_REG.forEach(([r,n])=>{const ps=L.filter(P=>P.reg===r);if(!ps.length)return;const b=document.createElement('button');b.type='button';b.className='ccard';
      b.appendChild(catThumb(ps[0]));const t=document.createElement('b');t.textContent=n;const s=document.createElement('small');s.textContent=ps.length+' '+plural(ps.length,'вид','вида','видов');b.append(t,s);
      b.addEventListener('click',()=>catRender(r));g.appendChild(b)});
    const note=document.createElement('p');note.className='cnote';note.textContent='Готовые виды: нужные слои, удобный ракурс и полупрозрачные соседние ткани. Нажмите на структуру – откроется карточка с названием.';
    box.append(g,note);return}
  const row=document.createElement('div');row.className='cgrid';CAT_SEC.forEach(([s,n])=>L.filter(P=>P.reg===reg&&P.sec===s).forEach(P=>{const b=document.createElement('button');b.type='button';b.className='ccard';b.appendChild(catThumb(P));const t=document.createElement('b');t.textContent=P.n;const m=document.createElement('small');m.textContent=n;b.append(t,m);b.addEventListener('click',()=>goBody(()=>catApply(P.id)));row.appendChild(b)}));box.appendChild(row)}
function plural(n,a,b,c){const m=n%10,h=n%100;return m===1&&h!==11?a:m>=2&&m<=4&&(h<10||h>=20)?b:c}
function openCat(on,reg){const s=$('catSheet');if(on){if(!loaded)return;catRender(reg);sheetsOff('catSheet');s.hidden=false}else s.hidden=true}
$('bCat').addEventListener('click',()=>openCat(true,catCur?catCur.reg:null));$('catClose').addEventListener('click',()=>openCat(false));$('catBack').addEventListener('click',()=>catRender(null));
/* ---------- /разделы ---------- */

/* ---------- раздвижение ---------- */
const BC=new THREE.Vector3();function brainTarget(s){const e=S1(Math.min(s==null?spread:s,.6));return new THREE.Vector3(BC.x,BC.y+(BC.y-C0.y)*.8*e,BC.z+((BC.z-C0.z)*1.5+layerById.brain.z)*e)}
const EOZ=[0,-.040,-.020,0,.026,.044,.056,.068,.078,.090,.102];   // глаз: слои расходятся вдоль зрительной оси
function eyeTarget(s){const E=M.eye&&M.eye[1];if(!E)return new THREE.Vector3(.03,M.ext[1]*.94,.05);const e=S1(Math.min(s==null?spread:s,.6));
  return new THREE.Vector3(E.c[0]+((E.c[0]-C0.x)*1.5+E.a[0]*.031)*e,E.c[1]+((E.c[1]-C0.y)*.8+E.a[1]*.031)*e,E.c[2]+((E.c[2]-C0.z)*1.5+layerById.sens.z+E.a[2]*.031)*e)}
function computeOffsets(){let cz=0;parts.forEach(p=>cz+=p.c[2]);cz/=parts.length;C0.set(0,M.ext[1]*.52,cz);U.uBz.value=cz-.06;
  {let n=0;BC.set(0,0,0);parts.forEach(p=>{if(p.lobe>0&&p.lobe<13){BC.x+=p.c[0];BC.y+=p.c[1];BC.z+=p.c[2];n++}});if(n)BC.multiplyScalar(1/n);BC.x=0}
  const hc=new THREE.Vector3();let hn=0;
  parts.forEach((p,i)=>{const dx=p.c[0]-C0.x,dy=p.c[1]-C0.y,dz=p.c[2]-C0.z,L=p.layer;let x=dx*1.5,y=dy*.8,z=dz*1.5;
    if(L.rad){const h=Math.hypot(dx,dz)||1;x+=dx/h*L.rad;z+=dz/h*L.rad*1.5}
    if(L.z)z+=L.z;if(L.id==='skin'){x=0;y=0;z=L.z}
    if(p.eo>0&&p.eo<=10&&M.eye&&M.eye[p.side]){const E=M.eye[p.side],k=EOZ[p.eo];x=(E.c[0]-C0.x)*1.5+E.a[0]*k;y=(E.c[1]-C0.y)*.8+E.a[1]*k;z=(E.c[2]-C0.z)*1.5+layerById.sens.z+E.a[2]*k}
    else if(p.lobe){const d=[p.c[0]-BC.x,p.c[1]-BC.y,p.c[2]-BC.z],dl=Math.hypot(d[0],d[1],d[2])||1,f=Math.min(1.15,.13/dl);x=(BC.x-C0.x)*1.5+d[0]*f;y=(BC.y-C0.y)*.8+d[1]*f;z=(BC.z-C0.z)*1.5+L.z+d[2]*f}
    else if(p.eo>10&&M.eye){const E=M.eye[p.side||(p.c[0]>=0?1:2)],a=E.a,d=[p.c[0]-E.c[0],p.c[1]-E.c[1],p.c[2]-E.c[2]],t=d[0]*a[0]+d[1]*a[1]+d[2]*a[2],q=[d[0]-a[0]*t,d[1]-a[1]*t,d[2]-a[2]*t],ql=Math.hypot(q[0],q[1],q[2])||1,f=Math.min(1.2,.03/ql),k=EOZ[1];
      x=(E.c[0]-C0.x)*1.5+a[0]*k+q[0]*f;y=(E.c[1]-C0.y)*.8+a[1]*k+q[1]*f;z=(E.c[2]-C0.z)*1.5+layerById.sens.z+a[2]*k+q[2]*f}
    offData[i*4]=x;offData[i*4+1]=y;offData[i*4+2]=z;offData[i*4+3]=p.type;
    cenData[i*4]=p.c[0];cenData[i*4+1]=p.c[1];cenData[i*4+2]=p.c[2];cenData[i*4+3]=p.r;
    axData[i*4]=p.ax[0];axData[i*4+1]=p.ax[1];axData[i*4+2]=p.ax[2];flatData[i*4+3]=p.rot;
    if(p.type===5||p.type===6){hc.x+=p.c[0];hc.y+=p.c[1];hc.z+=p.c[2];hn++}});
  parts.forEach((p,i)=>{if(p.host<0)return;const h=p.host*4,o=i*4,H=parts[p.host];for(let k=0;k<3;k++){offData[o+k]=offData[h+k];cenData[o+k]=H.c[k]}cenData[o+3]=H.r;flatData[o+3]=H.rot});
  if(hn)U.uHeart.value.copy(hc.multiplyScalar(1/hn));tOff.needsUpdate=tCen.needsUpdate=tAx.needsUpdate=tFlat.needsUpdate=true;offG=new Float32Array(offData);offKey=null}
/* ---------- раздвижение области ----------
   в области (колено, глаз, сердце…) структуры расходятся вокруг её центра, а не центра тела; камера каждый кадр следует
   за показанной раскладкой (shown), поэтому при перетаскивании ползунка нет рывков и объект не уходит из кадра */
let offG=null,offKey=null,foc=null,folS=0;
function focSet(f,c,t,r){foc={f,c:c.clone(),t0:t.clone(),r0:r,q:Math.min(.6,Math.max(.07,r/.45)),cap:Math.max(.03,r*1.1),T1:t.clone(),r1:r};offKey=null}
function offLocal(p,C,q,o,cap){const L=p.layer;let x,y,z;
  if(p.eo>0&&p.eo<=10&&M.eye&&M.eye[p.side]){const E=M.eye[p.side],k=EOZ[p.eo];x=(E.c[0]-C.x)*1.5+E.a[0]*k;y=(E.c[1]-C.y)*.8+E.a[1]*k;z=(E.c[2]-C.z)*1.5+E.a[2]*k}
  else if(p.lobe){const d=[p.c[0]-BC.x,p.c[1]-BC.y,p.c[2]-BC.z],dl=Math.hypot(d[0],d[1],d[2])||1,f=Math.min(1.15,.13/dl);x=(BC.x-C.x)*1.5+d[0]*f;y=(BC.y-C.y)*.8+d[1]*f;z=(BC.z-C.z)*1.5+d[2]*f}
  else if(p.eo>10&&M.eye){const E=M.eye[p.side||(p.c[0]>=0?1:2)],a=E.a,d=[p.c[0]-E.c[0],p.c[1]-E.c[1],p.c[2]-E.c[2]],t=d[0]*a[0]+d[1]*a[1]+d[2]*a[2],w=[d[0]-a[0]*t,d[1]-a[1]*t,d[2]-a[2]*t],wl=Math.hypot(w[0],w[1],w[2])||1,f=Math.min(1.2,.03/wl),k=EOZ[1];
    x=(E.c[0]-C.x)*1.5+a[0]*k+w[0]*f;y=(E.c[1]-C.y)*.8+a[1]*k+w[1]*f;z=(E.c[2]-C.z)*1.5+a[2]*k+w[2]*f}
  else{const dx=p.c[0]-C.x,dy=p.c[1]-C.y,dz=p.c[2]-C.z;x=dx*1.5;y=dy*.8;z=dz*1.5;
    if(L.rad){const h=Math.hypot(dx,dz)||1;x+=dx/h*L.rad*q;z+=dz/h*L.rad*q*1.5}
    if(L.z)z+=L.z*q;if(L.id==='skin'){x=0;y=0;z=L.z*q}
    const m=Math.hypot(x,y,z);if(cap&&m>cap){const k=cap*(1+Math.log(m/cap)*.35)/m;x*=k;y*=k;z*=k}}
  offData[o]=x;offData[o+1]=y;offData[o+2]=z}
function offSync(){if(!offG)return;const key=foc&&focus&&foc.f===focus?foc:null;if(key===offKey)return;offKey=key;offData.set(offG);
  if(key){const C=key.c,q=key.q,ids=[];
    for(let i=0;i<parts.length;i++){const p=parts[i];if(p.host>=0||!p.loaded)continue;if(focus(p)||ghostFn&&ghostFn(p,i)){offLocal(p,C,q,i*4,key.cap);ids.push(i)}}
    parts.forEach((p,i)=>{if(p.host>=0){const h=p.host*4,o=i*4;offData[o]=offData[h];offData[o+1]=offData[h+1];offData[o+2]=offData[h+2]}});
    const t=key.t0,T1=new THREE.Vector3((t.x-C.x)*1.5,(t.y-C.y)*.8,(t.z-C.z)*1.5).add(t),R0=key.r0*1.3,ds=[];
    for(const i of ids){const p=parts[i];if(!focus(p))continue;const dx=p.c[0]-t.x,dy=p.c[1]-t.y,dz=p.c[2]-t.z;if(dx*dx+dy*dy+dz*dz>R0*R0)continue;const o=i*4;
      ds.push(Math.hypot(p.c[0]+offData[o]-T1.x,p.c[1]+offData[o+1]-T1.y,p.c[2]+offData[o+2]-T1.z)+Math.min(p.r,.06)*.6)}
    ds.sort((a,b)=>a-b);key.T1=T1;key.r1=Math.max(key.r0*1.2,ds.length?ds[Math.floor(ds.length*.93)]*1.05:key.r0*2.5)}
  tOff.needsUpdate=true;flatDirty=true;dirty=true}
/* кадр камеры при раздвижении s: в области – центр и радиус раскладки, для всего тела – прежнее правило bodyDist */
function camFrame(s){const a=S1(s),b=S2(s);
  if(foc&&offKey===foc){const t=foc.t0.clone().lerp(foc.T1,a),d0=fitDist(foc.r0+(foc.r1-foc.r0)*a);let d=d0;
    if(b>0){if(flatDirty)computeFlat();d=d0+(fitDist(flat.h*.55,flat.w*.52)-d0)*b}return{t,d,b}}
  return{t:null,d:bodyDist(s),b}}
const FRONT=new THREE.Vector3(0,0,1),_fq=new THREE.Quaternion(),_fq1=new THREE.Quaternion();
function followSpread(){if(anim||reel||stage.dataset.mv==='1'){folS=shown;return}if(folS===shown)return;
  const A=camFrame(folS),B=camFrame(shown),dir=camera.position.clone().sub(controls.target);let len=dir.length();
  if(A.t&&B.t){controls.target.add(B.t.clone().sub(A.t));len*=B.d/A.d}else len=B.d;
  if(B.b>A.b){const k=(B.b-A.b)/Math.max(1e-6,1-A.b);dir.normalize();_fq.setFromUnitVectors(dir,FRONT);_fq1.identity().slerp(_fq,k);dir.applyQuaternion(_fq1);if(!B.t)controls.target.lerp(HOME,k)}
  camera.position.copy(controls.target).add(dir.setLength(len));folS=shown;dirty=true}
function setSpread(v){spread=v;legendShow(legendKind);$('spread').value=Math.round(v*100);$('spreadOut').textContent=Math.round(v*100)+'%';dirty=true}
/* ---------- раскладка на плоскости: все видимые структуры без наложений, под формат экрана ---------- */
function packBand(items,H,pad){const cols=[];let cur=[],used=0,cw=0,width=0;
  for(const it of items){if(cur.length&&used+it.h+pad>H+1e-9){cols.push([cur,cw]);width+=cw+pad;cur=[];used=0;cw=0}cur.push(it);used+=it.h+pad;if(it.w>cw)cw=it.w}
  if(cur.length){cols.push([cur,cw]);width+=cw+pad}return{cols,width}}
function layoutFlat(items,W,pad){let ytop=0,k=0;
  while(k<items.length){const band=[];let best=null,maxH=0;
    for(let j=k;j<items.length;j++){const it=items[j];let lo=0,hi=band.length;while(lo<hi){const m=(lo+hi)>>1;if(band[m].cx<it.cx)lo=m+1;else hi=m}band.splice(lo,0,it);
      const H=Math.max(maxH,it.h)+pad,r=packBand(band,H,pad);if(r.width>W&&band.length>1){band.splice(lo,1);break}
      maxH=Math.max(maxH,it.h);best={cols:r.cols,width:r.width,H,n:band.length}}
    let x=-best.width/2;
    for(const [col,cw] of best.cols){col.sort((a,b)=>b.cy-a.cy);let tot=0;col.forEach(b=>tot+=b.h+pad);let y=ytop-(best.H-tot)/2;
      for(const b of col){b.X=x+cw/2+pad/2;b.Y=y-b.h/2-pad/2;y-=b.h+pad}x+=cw+pad}
    ytop-=best.H+pad;k+=best.n}
  return -ytop}
function computeFlat(){flatDirty=false;const pad=.004,items=[];let area=0;
  parts.forEach((p,i)=>{if(p.host<0&&p.loaded&&p.layer.on&&!hidden.has(i)&&!peeled(p)&&!(focus&&!focus(p))){const w=p.fh[0]*2,h=p.fh[1]*2;items.push({i,cx:p.c[0],cy:p.c[1],w,h,X:0,Y:0});area+=(w+pad)*(h+pad)}});
  if(!items.length){flat={w:1,h:1};return}
  items.sort((a,b)=>b.cy-a.cy);const asp=Math.min(1.8,Math.max(.4,stage.clientWidth/stage.clientHeight));
  let W=Math.sqrt(area/.58*asp),H=1;
  for(let it=0;it<5;it++){H=layoutFlat(items,W,pad);const a=W/H;if(it===4||Math.abs(a/asp-1)<.05)break;W*=Math.sqrt(asp/a)}
  const FC=foc&&offKey===foc?foc.T1:null,cx=FC?FC.x:0,y0=(FC?FC.y:HOME.y)+H/2,cz=FC?FC.z:C0.z;
  for(let i=0;i<parts.length;i++){const o=i*4;flatData[o]=offData[o];flatData[o+1]=offData[o+1];flatData[o+2]=offData[o+2]}
  for(const it of items){const p=parts[it.i],o=it.i*4;flatData[o]=cx+it.X-p.fe[0]-p.c[0];flatData[o+1]=y0+it.Y-p.fe[1]-p.c[1];flatData[o+2]=cz-p.c[2]}
  parts.forEach((p,i)=>{if(p.host>=0){const h=p.host*4,o=i*4;flatData[o]=flatData[h];flatData[o+1]=flatData[h+1];flatData[o+2]=flatData[h+2]}});
  tFlat.needsUpdate=true;flat={w:W,h:H};dirty=true}

/* ---------- выбор и карточка ---------- */
/* отделы мозга: у каждой доли свой оттенок, извилины внутри доли чуть различаются по яркости */
const BRAIN=[null,{n:'Лобная доля',c:[118,162,216],d:'Отвечает за произвольные движения (предцентральная извилина), речь, планирование, внимание и самоконтроль.'},{n:'Теменная доля',c:[226,190,96],d:'Принимает осязание, боль и температуру (постцентральная извилина), собирает образ тела и пространства.'},{n:'Височная доля',c:[124,190,130],d:'Слух и понимание речи, распознавание лиц и предметов; в глубине – структуры памяти.'},{n:'Затылочная доля',c:[222,124,146],d:'Зрительная кора: сюда приходит сигнал от сетчатки, и здесь складывается изображение.'},{n:'Островок',c:[170,132,206],d:'Скрыт в глубине боковой борозды. Вкус, ощущения от внутренних органов, участие в эмоциях.'},{n:'Лимбическая система',c:[234,150,96],d:'Память и эмоции: гиппокамп запоминает новое, миндалевидное тело запускает страх и тревогу, поясная извилина связывает эмоции и внимание.'},
 {n:'Мозжечок',c:[96,190,186],d:'Координация и точность движений, равновесие, мышечный тонус; участвует в двигательном обучении.'},{n:'Ствол мозга',c:[192,170,144],d:'Средний мозг, мост и продолговатый мозг: центры дыхания и сердцебиения, ядра черепных нервов, все пути между мозгом и телом.'},{n:'Промежуточный мозг',c:[206,132,186],d:'Таламус – «коммутатор» почти всех ощущений по пути к коре; гипоталамус управляет гормонами, температурой, голодом и сном.'},{n:'Базальные ядра',c:[168,190,102],d:'Запуск и плавность движений, привычки. При их поражении возникают болезнь Паркинсона и гиперкинезы.'},{n:'Белое вещество',c:[236,228,208],d:'Пучки нервных волокон в миелине: связывают отделы коры между собой, полушария друг с другом и кору со спинным мозгом.'},{n:'Желудочки',c:[176,220,240],d:'Полости с ликвором. Сосудистые сплетения вырабатывают около 500 мл ликвора в сутки; он омывает и защищает мозг.'},{n:'Спинной мозг',c:[216,206,182],d:'Проводит сигналы между головным мозгом и телом и замыкает рефлексы. Серое вещество – в центре, в форме бабочки.'}];
let lobesOn=true;
/* слои брюшной стенки */
const ABL=[{n:'Все слои',c:[150,160,176]},
 {n:'1 · Наружная косая',c:[178,66,58],t:'Слой 1 – наружная косая мышца',d:'Наружная косая мышца и её апоневроз. Волокна идут сверху вниз и к середине – как руки в карманах. Апоневроз проходит перед прямой мышцей и образует переднюю стенку её влагалища.'},
 {n:'2 · Внутренняя косая',c:[198,100,72],t:'Слой 2 – внутренняя косая мышца',d:'Волокна идут снизу вверх и к середине – крест-накрест с наружной косой. Апоневроз выше пупка расщепляется и охватывает прямую мышцу спереди и сзади.'},
 {n:'3 · Прямая',c:[164,58,74],t:'Слой 3 – прямая мышца живота',d:'Прямая мышца с сухожильными перемычками и пирамидальная мышца лежат во влагалище из апоневрозов широких мышц; посередине их разделяет белая линия.'},
 {n:'4 · Поперечная',c:[186,114,102],t:'Слой 4 – поперечная мышца живота',d:'Самый глубокий слой боковой стенки. Волокна горизонтальные, как пояс; апоневроз образует заднюю стенку влагалища прямой мышцы.'},
 {n:'5 · Задняя стенка',c:[146,74,64],t:'Слой 5 – задняя стенка живота',d:'Квадратная мышца поясницы, большая поясничная и подвздошная мышцы.'}];
let legendKind=null;
function regionLegend(){const R=REGIONS[region];return R&&R.brain?'brain':R&&R.abs?'abs':R&&R.steps?'steps':null}
function legendShow(kind){legendKind=kind||null;const L=$('legend'),vis=!!legendKind&&loaded&&spread<=.6&&(legendKind!=='brain'||lobesOn),key=legendKind==='steps'?'steps'+region+'.'+RSD:legendKind;L.hidden=!vis;$('legcap').hidden=!(vis&&(legendKind==='abs'&&abK>0||legendKind==='move'||legendKind==='steps'&&!!regDesc()));if(!vis||L.dataset.k===key)return;L.dataset.k=key;L.textContent='';
  const chip=(B,fn)=>{const b=document.createElement('button');b.type='button';b.innerHTML='<i></i>';b.append(B.n);b.style.setProperty('--c','rgb('+B.c.join(',')+')');b.addEventListener('click',fn);L.appendChild(b)};
  if(legendKind==='brain')BRAIN.forEach((B,k)=>{if(!B)return;const ids=[];parts.forEach((p,i)=>{if(p.lobe===k&&p.loaded)ids.push(i)});if(ids.length)chip(B,()=>{isolated=false;selectSet(ids,ids[0],B.n);$('cFact').textContent=B.d})});
  else if(legendKind==='steps'){REGIONS[region].steps.forEach((St,k)=>chip({n:St.n,c:St.c||hex(layerById[St.L[0]].color)},()=>regStepGo(k)));const R=REGIONS[region];if(R.side&&!R.eye)L.appendChild(sideChip());regMark()}
  else{ABL.forEach((B,k)=>chip(B,()=>absLayer(k)));absLayer(abK,true)}}
let abK=0;
function absLayer(k,quiet){abK=k;const B=ABL[k],C=$('legcap');[...$('legend').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===k));
  C.hidden=!k;if(k){C.textContent='';const st=document.createElement('strong');st.textContent=B.t+'. ';C.append(st,B.d)}
  if(!quiet){isolated=false;if(sel.size)select(-1);setPeel(k?k-1:0)}}
const IRIS=[['серо-голубой',[.36,.52,.68]],['карий',[.42,.25,.12]],['зелёный',[.36,.5,.3]],['серый',[.5,.55,.58]]];let irisK=+store('atlas.iris.v1')||0,pupilT=.002;if(!IRIS[irisK])irisK=0;U.uIris.value.fromArray(IRIS[irisK][1]);
const GLANDS=['','эндокринная железа','экзокринная железа','железа смешанной секреции'];
const DEPTH=['','1-й слой, поверхностный','2-й слой','3-й слой','4-й слой','5-й слой','6-й слой','7-й слой, самый глубокий'];
/* ---------- связь с картой метаболизма: чем питается эта мышца; ключи те же, что в разделе «Энергия мышцы» карты ---------- */
const NRG='https://claude.ai/artifact/PixHo62t9kwb8vV4xjLmfy',NRGM=[['soleus',/soleus/i],['gastro',/gastrocnemi/i],['tibant',/tibialis anterior/i],['perlong',/(fibularis|peron\w*) longus/i],['bicfem',/bi(ceps|cipitis) femoris/i],['recfem',/rectus femoris/i],['vastlat',/vastus lateralis/i],['vastmed',/vastus medialis/i],['addmag',/adductor magnus/i],['sart',/sartorius/i],['glutmax',/glut\w*us maximus/i],['iliopsoas',/psoas major|iliacus|iliopsoas/i,'Подвздошно-поясничная мышца'],['trap',/trapezi/i],['latdorsi',/latissimus dorsi/i],['rhomb',/rhomboide/i,'Ромбовидные мышцы'],['recabd',/rectus abdominis/i],['delt',/deltoide/i],['erect',/iliocostalis|longissimus|musculus spinalis/i,'Мышца, выпрямляющая позвоночник'],['suprasp',/supraspinatus/i],['infrasp',/infraspinatus/i],['pecmaj',/pectoralis major/i],['bicbr',/bi(ceps|cipitis) brachii/i],['tric',/tri(ceps|cipitis) brachii/i],['brachrad',/brachioradialis/i],['extdig',/^(musculus )?extensor digitorum$/i],['fdp',/flexor (profundus digitorum|digitorum profundus)/i,'Глубокий сгибатель пальцев'],['addpoll',/adductor(is)? pollicis/i,'Мышца, приводящая большой палец'],['scm',/sternocleidomastoide/i],['temporal',/musculus temporalis/i],['frontal',/venter frontalis|musculus frontalis/i],['orbocul',/orbicularis oculi/i]];
function nrgKey(p){if(p.sysId!=='muscular'||/^Aponeurosis|Tendinous intersections/i.test(p.en))return'';const m=NRGM.find(x=>x[1].test(p.la));return m?m[0]:'none'}
/* ссылка с карты: #m-soleus выделяет эту мышцу с обеих сторон */
function nrgOpen(){const h=/^#m-([a-z]+)$/.exec(location.hash),m=h&&NRGM.find(x=>x[0]===h[1]);if(!m||!loaded||quiz||SES&&SES.on)return;goBody(()=>0);const ids=[];parts.forEach((p,i)=>{if(p.loaded&&nrgKey(p)===m[0])ids.push(i)});
  if(ids.length){isolated=false;focus=null;xraySel=true;/* глубокие мышцы и мышцы спины видны сквозь остальное */selectSet(ids,ids[0],m[2]||parts[ids[0]].ru.split(',')[0]||title(parts[ids[0]]));
    /* мышцы спины, ягодиц и икр показываем сзади */const bk=/^(soleus|gastro|bicfem|glutmax|erect|trap|latdorsi|rhomb|suprasp|infrasp|tric)$/.test(m[0]);if(anim)flyTo(anim.t1.clone(),anim.d1,bk?Math.PI:0);setView(bk?1:0)}}
addEventListener('hashchange',nrgOpen);
/* органы: ссылка с карты #o-liver показывает орган здесь, кнопка на карточке органа ведёт в раздел «Тело» карты; ключи те же, что на карте */
const MORG=[['brain','Мозг',p=>p.sysId==='nervous'&&p.c[1]>1.5&&(p.lobe>0||/gyrus|insula|lobule|occipital lobe|cerebell|pons|medulla oblongata|midbrain/i.test(p.en))||/^(Pituitary gland|Pineal body)$/.test(p.en),/Precentral gyrus|gyrus/i],
  ['eye','Глаз',p=>p.sysId==='sensory'&&/^(Sclera|Cornea|Iris|Lens|Pupil|Choroid|Ciliary body|Vitreous body|Optic part|Optic disc|Macula|Fovea|Anterior chamber|Zonular|Depression of optic|Bulbar)/.test(p.en),/^Iris$/],
  ['thyroid','Щитовидная железа',p=>p.en==='Thyroid gland'],['heart','Сердце',p=>p.sysId==='cardiac',/^Wall of ventricle$/],
  ['lung','Лёгкие',p=>p.sysId==='respiratory'&&/lung|bronch|^Trachea$/i.test(p.en),/lobe of right lung/],
  ['liver','Печень',p=>p.sysId==='digestive'&&/Hepatovenous|Caudate lobe|Gallbladder|biliary/i.test(p.en)],
  ['stomach','Желудок',p=>/^(Stomach|Esophagus)$/.test(p.en),/^Stomach$/],['spleen','Селезёнка',p=>p.en==='Spleen'],
  ['pancreas','Поджелудочная железа',p=>p.sysId==='digestive'&&/pancrea/i.test(p.en),/^Pancreas$|^Parenchyma/],['adrenal','Надпочечники',p=>/adrenal gland$/.test(p.en)],
  ['kidney','Почки',p=>p.sysId==='urinary'&&/kidney|ureter|renal pelvis/i.test(p.en),/kidney$/i],
  ['sint','Тонкая кишка',p=>p.sysId==='digestive'&&/Duodenum|jejunum$|ileum$/.test(p.en),/jejunum$/],
  ['colon','Толстая кишка',p=>p.sysId==='digestive'&&/colon$|Appendix|Rectum|Taenia|Ileocecal|Cecum/.test(p.en),/^Transverse colon$/],
  ['gonad','Половые железы',p=>/testis$|^Ovary$/.test(p.en)]],
  MORGL={muscle:['muscle'],bone:['bone'],skin:['skin'],blood:['heart','art','ven']},MORGS={skeletal:'bone',integumentary:'skin',arterial:'blood',venous:'blood',muscular:'muscle'};
function orgKey(p){const o=MORG.find(x=>x[2](p));return o?o[0]:MORGS[p.sysId]||''}
function orgOpen(){const h=/^#o-([a-z]+)$/.exec(location.hash);if(!h||!loaded||quiz||SES&&SES.on)return;goBody(()=>0);const L=MORGL[h[1]];
  if(L){/* ткань по всему телу: оставляем только её слой */if(mv.on)mvQuiet();focus=null;isolated=false;hidden.clear();if(sel.size)select(-1);LAYERS.forEach(l=>setLayer(l,L.includes(l.id)));if(peel)setPeel(0);paint();markRegion(-1);flyTo(new THREE.Vector3(0,M.ext[1]*.5,0),bodyDist(),0);setView(0);return}
  const o=MORG.find(x=>x[0]===h[1]);if(!o)return;const ids=[];parts.forEach((p,i)=>{if(p.loaded&&(!p.sx||p.sx===SEX)&&o[2](p))ids.push(i)});if(!ids.length)return;
  if(mv.on)mvQuiet();focus=null;isolated=false;xraySel=true;/* орган виден сквозь остальное тело: оставляем кожу, кости и его слой */{const on=new Set(['skin','bone',...ids.map(i=>parts[i].layer.id)]);LAYERS.forEach(l=>setLayer(l,on.has(l.id)));if(peel)setPeel(0)}{const mn=o[3]?ids.find(i=>o[3].test(parts[i].en)):-1;selectSet(ids,mn>=0?mn:ids[0],o[1])}if(anim)flyTo(anim.t1.clone(),anim.d1,0);setView(0)}
addEventListener('hashchange',orgOpen);
function showCard(){const card=$('card');if(primary<0||quiz||SES&&SES.on){card.hidden=true;hint.hidden=hintDone||!!quiz;return}
  const p=parts[primary],multi=sel.size>1;
  $('cSys').textContent=p.layer.name+(p.depth&&!multi?' · '+DEPTH[p.depth]:'')+(p.host>=0&&!multi?(p.kind===1?' · начало':' · прикрепление'):'')+(p.gland&&!multi?' · '+GLANDS[p.gland]:'')+(p.lobe&&!multi?' · '+BRAIN[p.lobe].n.toLowerCase():'')+(multi?' · выбрано структур: '+sel.size:'');$('cName').textContent=multi&&p.gname?p.gname:title(p);
  let gLa='';if(multi&&p.gname){const gn=p.gname.replace(/ \((слева|справа)\)$/,'');for(const i of sel){const q=parts[i];if(q.la&&q.ru===gn){gLa=q.la;break}}}
  $('cLat').textContent=multi?gLa:[p.la,p.ru?p.en:''].filter(Boolean).join(' · ');
  $('cFact').textContent=p.host>=0&&!multi?((p.links||[]).length&&p.links.every(j=>parts[j]&&parts[j].sysId!=='muscular')?(p.kind===1?'Здесь начинается связка. ':'Здесь прикрепляется связка. '):(p.kind===1?'Здесь мышца начинается. ':'Здесь мышца прикрепляется. '))+'Кость: '+title(parts[p.host])+'.':p.fact?M.facts[p.fact-1]:p.lobe?BRAIN[p.lobe].n+'. '+BRAIN[p.lobe].d:p.layer.d;
  if(!multi&&p.gland&&/liver|Hepatovenous/i.test(p.en))$('cFact').textContent='Печень – самая крупная железа тела: вырабатывает жёлчь и выводит её по протокам в кишку, а в кровь выделяет белки и гормоны. '+$('cFact').textContent;
  if(!multi){const mn=moveNote(primary);if(mn)$('cFact').textContent=mn+$('cFact').textContent}
  const g=$('cGrp');g.textContent='';if(p.groups.length){g.append('Входит в группу:');p.groups.filter(gi=>groups[gi][1]).forEach(gi=>{const G=groups[gi],b=document.createElement('button');b.type='button';
    b.textContent=gTitle(G)+' · '+G[3].length;b.addEventListener('click',()=>selectGroup(gi,primary));g.appendChild(b)})}
  if(!multi&&(p.sup.length||p.drn.length)){const mk=(t,k)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.addEventListener('click',()=>bloodView(primary,k));g.appendChild(b)};
    if(p.sup.length)mk('Артерии: как кровь приходит · '+p.sup.length,'a');if(p.drn.length)mk('Вены: отток · '+p.drn.length,'v')}
  if(!multi&&p.eo===7){const row=(cap,opts,cur,fn)=>{g.append(cap);opts.forEach(o=>{const b=document.createElement('button');b.type='button';b.textContent=o[0];b.setAttribute('aria-pressed',cur()===o[1]);b.addEventListener('click',()=>{fn(o[1]);showCard()});g.appendChild(b)})};
    row('Цвет:',IRIS.map((c,k)=>[c[0],k]),()=>irisK,k=>{irisK=k;U.uIris.value.fromArray(IRIS[k][1]);store('atlas.iris.v1',k);dirty=true});
    row('Зрачок:',[['на свету',.0013],['обычный',.002],['в темноте',.0036]],()=>pupilT,v=>{pupilT=v})}
  if(p.links.length&&!multi){const chip=(t,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.addEventListener('click',fn);g.appendChild(b)};
    if(p.host>=0){const seen=new Set();p.links.forEach(mi=>{const t=title(parts[mi]);if(seen.has(t))return;seen.add(t);chip('Мышца: '+t,()=>select(mi,true))})}
    else[1,2].forEach(k=>{const ids=p.links.filter(i=>parts[i].kind===k&&parts[i].loaded);if(!ids.length)return;const bones=[...new Set(ids.map(i=>parts[parts[i].host].ru||parts[parts[i].host].en))];
      chip((k===1?'Начало: ':'Прикрепление: ')+bones.slice(0,3).join(', ')+(bones.length>3?' и ещё '+(bones.length-3):''),()=>selectSet(ids,ids[0],(k===1?'Начало: ':'Прикрепление: ')+title(p)))})}
  $('bIso').setAttribute('aria-pressed',isolated);$('bXray').setAttribute('aria-pressed',xraySel);{const k=nrgKey(p),o=k?'':orgKey(p),a=$('bNrg');a.hidden=!(k||o);if(window.ATLAS_V)a.hidden=true;/* карта обмена веществ пока открывается только владельцу – на сайте ссылку не показываем */else if(k||o){a.href=NRG+(k?'#m-'+k:'#o-'+o);a.textContent=k?'Энергия мышцы в покое и работе':'Что здесь происходит';a.title=k?'Чем мышца питается в покое, рывке и долгой работе – на карте метаболизма':'Обмен веществ в этом органе – на карте метаболизма'}cardExtra(p,multi)}card.hidden=false;hint.hidden=true}
function reveal(i){const p=parts[i];if(!p.layer.on)setLayer(p.layer,true);hidden.delete(i);if(peeled(p)){peel=p.depth-1;$('peel').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.k===peel))}
  if(p.host>=0){const H=parts[p.host];if(!H.layer.on)setLayer(H.layer,true);hidden.delete(p.host)}if(focus&&!focus(p))focus=null}
function bloodView(i,k){const p=parts[i],ids=new Set([i]);(k==='a'?p.sup:p.drn).forEach(v=>{let j=v,n=0;while(j>=0&&n++<40&&!ids.has(j)){ids.add(j);j=parts[j].up}});
  focus=null;selectSet([...ids],i,(k==='a'?'Кровоснабжение: ':'Венозный отток: ')+title(p));bloodV=true;isolated=true;{const near=[i,...(k==='a'?p.sup:p.drn)].filter(j=>parts[j].loaded);zoomTo(near)}
  $('cFact').textContent=k==='a'?'Показан путь артериальной крови от сердца к органу: бегущие штрихи идут по направлению тока. Остальные структуры скрыты – нажмите «Отдельно» ещё раз, чтобы вернуть их.':'Показан путь венозной крови от органа к сердцу'+(p.drn.some(v=>/portal|mesenteric|splenic|gastric/i.test(parts[v].en))?' (через воротную вену и печень)':'')+'. Остальные структуры скрыты – нажмите «Отдельно» ещё раз, чтобы вернуть их.';
  $('bIso').setAttribute('aria-pressed',true);paint()}
function selectSet(ids,keep,name){bloodV=false;sel.clear();ids.forEach(i=>{if(parts[i].loaded){sel.add(i);reveal(i)}});primary=keep;parts[keep].gname=name;showCard();zoomTo([...sel]);paint()}
function select(i,zoom){bloodV=false;sel.clear();primary=i;if(i<0){isolated=false;xraySel=false}else{const p=parts[i];p.gname='';sel.add(i);reveal(i)}
  showCard();if(i>=0&&zoom)zoomTo([i]);paint()}
function selectGroup(gi,keep){const G=groups[gi];sel.clear();G[3].forEach(i=>{if(parts[i].loaded){sel.add(i);hidden.delete(i);if(!parts[i].layer.on)setLayer(parts[i].layer,true)}});
  primary=keep;parts[keep].gname=gTitle(G);showCard();zoomTo([...sel]);paint()}
function zoomTo(ids){const b=new THREE.Box3();ids.forEach(i=>{const c=partPos(i),r=parts[i].r*.6;b.expandByPoint(c.clone().addScalar(r));b.expandByPoint(c.clone().addScalar(-r))});
  const s=new THREE.Sphere();b.getBoundingSphere(s);markRegion(-1);flyTo(s.center,fitDist(Math.max(s.radius,.02)*1.45))}
$('bIso').addEventListener('click',()=>{isolated=!isolated;if(isolated)xraySel=false;if(!isolated)bloodV=false;showCard();paint()});
$('bXray').addEventListener('click',()=>{xraySel=!xraySel;if(xraySel&&isolated)isolated=false;showCard();paint()});
/* скрытое возвращается по шагам: каждое нажатие «Скрыть» – отдельный шаг */
var hideHist=[];
function unhideUI(){for(let k=hideHist.length-1;k>=0;k--){hideHist[k].ids=hideHist[k].ids.filter(i=>hidden.has(i));if(!hideHist[k].ids.length)hideHist.splice(k,1)}
}
$('bHide').addEventListener('click',()=>{const ids=[...sel].filter(i=>!hidden.has(i));if(ids.length)hideHist.push({ids,n:$('cName').textContent||'элемент'});sel.forEach(i=>hidden.add(i));isolated=false;select(-1)});
function hideUndo(){const h=hideHist.pop();if(!h)return;h.ids.forEach(i=>hidden.delete(i));isolated=false;if(h.ids.length===1)select(h.ids[0]);else selectSet(h.ids,h.ids[0],h.n);paint()}
function hideAllBack(){hideHist.forEach(h=>h.ids.forEach(i=>hidden.delete(i)));hideHist.length=0;select(-1);paint()}
$('bZoom').addEventListener('click',()=>{if(sel.size)zoomTo([...sel])});
$('bClose').addEventListener('click',()=>select(-1));

/* ---------- выбор пикселем: рисуем номера структур в невидимый буфер ---------- */
function pickPass(rt,fn){const skin=meshes.integumentary,others=Object.keys(meshes).some(s=>s!=='integumentary'&&meshes[s].visible);
  const sv=skin&&skin.visible;if(skin&&others)skin.visible=false;ground.visible=false;const pv=[];for(const k in props){pv.push([props[k],props[k].visible]);props[k].visible=false}
  scene.overrideMaterial=pickMat;renderer.setRenderTarget(rt);renderer.setClearColor(0xffffff,1);renderer.clear();renderer.render(scene,camera);fn();
  renderer.setRenderTarget(null);renderer.setClearColor(0x000000,0);scene.overrideMaterial=null;if(skin)skin.visible=sv;pv.forEach(x=>x[0].visible=x[1]);dirty=true}
const px=new Uint8Array(4);
function pick(x,y){const w=stage.clientWidth,h=stage.clientHeight;camera.setViewOffset(w,h,x,y+vShift,1,1);
  pickPass(pickRT,()=>renderer.readRenderTargetPixels(pickRT,0,0,1,1,px));applyShift();
  const id=px[0]+px[1]*256;return id<parts.length?id:-1}
let down=null;
renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};anim=null;if(loaded&&!hintDone){hintDone=true;hint.hidden=true}});
renderer.domElement.addEventListener('pointerup',e=>{if(!down)return;const dd=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(dd>7||!parts.length||reel)return;NAV.tap=true;if(SES&&SES.on){const q=renderer.domElement.getBoundingClientRect();sesTap(e.clientX-q.left,e.clientY-q.top);return}if(mv.on&&mv.cmp&&mv.mode==='act')return;
  const r=renderer.domElement.getBoundingClientRect();tap(pick(Math.round(e.clientX-r.left),Math.round(e.clientY-r.top)))});
function tap(id){if(mv.on&&mv.mode==='mus'){mvMark(id);return}if(quiz){if(quiz.mode==='find'&&id>=0)quizAnswer(id);return}
  if(id>=0){if(!(sel.size===1&&sel.has(id))){isolated=false;select(id)}}else if(!isolated)select(-1)}
function tapUser(id){NAV.tap=true;tap(id)}

/* ---------- подписи: берём то, что реально видно на экране ---------- */
const labelsBox=$('labels');
function drawLabels(){labelsBox.textContent='';if(!labelsOn||!loaded||reel||(mv.on&&mv.cmp))return;
  const w=stage.clientWidth,h=stage.clientHeight,W=160,H=Math.max(40,Math.round(W*h/w));
  if(!labelRT||labelRT.height!==H){if(labelRT)labelRT.dispose();labelRT=new THREE.WebGLRenderTarget(W,H)}
  const buf=new Uint8Array(W*H*4);pickPass(labelRT,()=>renderer.readRenderTargetPixels(labelRT,0,0,W,H,buf));
  const acc=new Map();
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y*W+x)*4,id=buf[o]+buf[o+1]*256;if(id>=parts.length)continue;let a=acc.get(id);if(!a){a=[0,0,0];acc.set(id,a)}a[0]++;a[1]+=x;a[2]+=y}
  const cand=[...acc.entries()].filter(e=>e[1][0]>=14).sort((a,b)=>b[1][0]-a[1][0]),placed=[],seen=new Set();
  for(const [id,a] of cand){if(placed.length>=11)break;const p=parts[id],t=title(p);if(p.host>=0||seen.has(p.ru||p.en))continue;
    const cx=a[1]/a[0],cy=a[2]/a[0],o=(Math.round(cy)*W+Math.round(cx))*4;if(buf[o]+buf[o+1]*256!==id)continue;
    const x=cx/W*w,y=(1-cy/H)*h,bw=Math.min(150,t.length*6.4+16),bx=x+bw+14>w?x-bw/2-8:x+bw/2+8;
    if(y<layTop+16||y>h-18||bx-bw/2<4)continue;
    if(placed.some(q=>Math.abs(q.x-bx)<(q.w+bw)/2+4&&Math.abs(q.y-y)<22))continue;
    placed.push({x:bx,y,w:bw});seen.add(p.ru||p.en);
    const dot=document.createElement('i');dot.style.left=x+'px';dot.style.top=y+'px';labelsBox.appendChild(dot);
    const b=document.createElement('button');b.type='button';b.textContent=t;b.style.left=bx+'px';b.style.top=y+'px';b.addEventListener('click',()=>tapUser(id));labelsBox.appendChild(b)}
  labelsBox.style.opacity=1}

/* ---------- панель: вкладки, слои, переключатели ---------- */
let openPane=null;
function setPeel(k){peel=k;$('peel').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.k===k));if(k>0&&!layerById.muscle.on)setLayer(layerById.muscle,true);
  if([...sel].some(i=>peeled(parts[i]))){isolated=false;select(-1)}else paint()}
$('peel').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setPeel(+b.dataset.k)});
function setLayer(l,on){l.on=on;l.btn.setAttribute('aria-pressed',on)}
LAYERS.forEach(l=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--c',l.color);b.setAttribute('aria-pressed',l.on);b.innerHTML='<i></i>'+l.name;
  b.addEventListener('click',()=>{if(layerHere(l))return;setLayer(l,!l.on);focus=null;lymphFocus=false;U.uDim.value=0;U.uInfl.value=.0008;U.uInflN.value=.0003;if(!l.on&&[...sel].some(i=>parts[i].layer===l)){isolated=false;select(-1)}else paint()});l.btn=b;b.dataset.l=l.id;$('chips').appendChild(b)});
function toggle(id,get,set){const b=$(id);b.addEventListener('click',()=>{set(!get());b.setAttribute('aria-pressed',get())})}
toggle('tLabels',()=>labelsOn,v=>{labelsOn=v;labelsStale=true;if(!v)labelsBox.textContent='';dirty=true});
toggle('tReal',()=>U.uReal.value>.5,v=>{U.uReal.value=v?1:0;ground.material.visible=v;dirty=true});
toggle('tBlood',()=>bloodT,v=>{bloodT=v;dirty=true});
toggle('tLobes',()=>lobesOn,v=>{lobesOn=v;recolor();legendShow(regionLegend())});
toggle('tLive',()=>live,v=>{live=v;U.uLive.value=v?1:0;dirty=true});
$('spread').addEventListener('input',e=>setSpread(e.target.value/100));
$('spread').addEventListener('change',()=>{if(spread>.6)setView(0)});
function setView(k){$('views').querySelectorAll('button[data-a]').forEach((x,i)=>x.setAttribute('aria-pressed',i===k))}
$('views').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;
  $('views').querySelectorAll('button[data-a]').forEach(x=>x.setAttribute('aria-pressed',x===b));flyTo(null,null,parseFloat(b.dataset.a),b.dataset.pol?+b.dataset.pol:undefined)});
function resetAll(){if(SES&&SES.on){sesSet(false);return}if(mv.on)mvQuiet();abK=0;regStep=-1;legendShow(null);hidden.clear();marks.clear();tourHide.clear();focus=null;foc=null;ghostFn=null;catClear();lymphFocus=false;bloodV=false;U.uDim.value=0;U.uInfl.value=.0008;U.uInflN.value=.0003;isolated=false;LAYERS.forEach(l=>setLayer(l,LDEF.includes(l.id)));peel=0;setPeel(0);setSpread(0);setClip(-1);select(-1);
  setView(0);if(REGIONS.length){markRegion(0);flyTo(HOME,bodyDist(),0)}}
$('bReset').addEventListener('click',()=>goBody(()=>resetAll()));

/* ---------- срез ---------- */
let clipAx=-1,clipSign=1,clipAt=null;
/* clipAt – место среза в метрах; ползунок – доля от того, что видно в выбранной области */
function setClip(ax,at){if(ax!==undefined){if(ax<0||!M){clipAx=-1;clipAt=null}else{if(at!=null)clipAt=at;else if(ax!==clipAx||clipAt==null)clipAt=clipMid(ax);clipAx=ax}}
  $('clipAxis').querySelectorAll('button[data-ax]').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.ax===clipAx));
  const on=clipAx>=0&&clipAt!=null;U.uClipOn.value=on?1:0;$('clipMore').hidden=!on;
  if(on){const n=[0,0,0];n[clipAx]=clipSign;U.uClip.value.set(n[0],n[1],n[2],clipSign*clipAt);const g=clipRng(clipAx),t=Math.max(0,Math.min(1,(clipAt-g[0])/(g[1]-g[0]||1)));$('clipPos').value=t*100;$('clipOut').textContent=Math.round(t*100)+'%'}
  dirty=true;labelsStale=true}
$('clipAxis').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='clipEye')eyeCut();else clipGo(+b.dataset.ax)});
$('clipFlip').addEventListener('click',()=>{clipSign=-clipSign;setClip()});
$('clipPos').addEventListener('input',()=>{if(clipAx<0)return;const g=clipRng(clipAx),t=$('clipPos').value/100;clipAt=g[0]+(g[1]-g[0])*t;U.uClip.value.w=clipSign*clipAt;$('clipOut').textContent=Math.round(t*100)+'%';dirty=true;labelsStale=true});
function eyeCut(){if(!M||!M.eye||!M.eye[1])return;const E=M.eye[1],ei=REGIONS.findIndex(r=>r.eye);if(region!==ei)goRegion(ei);if(spread>0)setSpread(0);clipSign=1;setClip(1,E.c[1]+.0003);flyTo(eyeTarget(),fitDist(.022),.45,.62)}

/* ---------- сохранённые виды ---------- */
const VKEY='atlas.views.v1';let views=store(VKEY)||[];
const FEM_PERI=/^(Broad ligament of uterus|Vesico-uterine pouch|Mesosalpinx|Mesovarium)$/;
function sexSet(v,quiet){const was=SEX;SEX=v===2?2:1;if(SEX===2&&was!==2)parts.forEach((p,i)=>{if(p.sx===2&&FEM_PERI.test(p.en))hidden.add(i)});document.querySelectorAll('#sexSel button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===SEX));if(primary>=0&&parts[primary]&&parts[primary].sx&&parts[primary].sx!==SEX)select(-1);paint();if(!quiet)hint.textContent=(SEX===2?'Женская анатомия: органы малого таза и молочные железы (HuBMAP); скелет и мышцы – мужские. Широкая связка скрыта.':'Мужская анатомия')}
{const ss=document.getElementById('sexSel');if(ss)ss.addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(b)sexSet(+b.dataset.s)})}
function snapshot(){return{mver:M.ver||1,cam:camera.position.toArray(),tg:controls.target.toArray(),layers:LAYERS.filter(l=>l.on).map(l=>l.id),spread,clip:[clipAx,clipSign,+$('clipPos').value,clipAt],hidden:[...hidden],region,peel,sex:SEX}}
function applyView(v){if(v.sex)sexSet(v.sex,true);LAYERS.forEach(l=>setLayer(l,v.layers.includes(l.id)));hidden.clear();/* после пересборки модели номера структур меняются: скрытые из старых видов не переносим */if((v.mver||1)===(M.ver||1))(v.hidden||[]).forEach(i=>hidden.add(i));isolated=false;select(-1);
  peel=v.peel||0;setPeel(peel);clipBack(v.clip);markRegion(-1);setSpread(v.spread);anim=null;
  controls.target.fromArray(v.tg);camera.position.fromArray(v.cam);paint()}
function renderViews(){['vlist','vlist2'].forEach(id=>{const ul=$(id);ul.textContent='';views.forEach((v,i)=>{const li=document.createElement('li'),a=document.createElement('button'),d=document.createElement('button');
  a.type=d.type='button';a.className=d.className='btn';a.textContent=v.name;d.textContent='Удалить';d.setAttribute('aria-label','Удалить вид '+v.name);
  a.addEventListener('click',()=>goBody(()=>viewGo(v)));d.addEventListener('click',()=>{views.splice(i,1);store(VKEY,views);renderViews()});li.append(a,d);ul.appendChild(li)})})}
$('bSave').addEventListener('click',()=>{const v=viewNow();const r=REGIONS[region];v.name='Вид '+(views.length+1)+(primary>=0?' · '+title(parts[primary]):r?' · '+r.name:'');
  views.push(v);if(views.length>12)views.shift();store(VKEY,views);renderViews()});
renderViews();

/* ---------- режим съёмки ---------- */
function setReel(on){if(on&&!loaded)return;document.body.classList.toggle('reel',on);$('reelExit').hidden=!on;
  if(on){select(-1);labelsBox.textContent='';markRegion(0);reel={t:0,live,spread};live=true;U.uLive.value=1;anim=null;
    try{const f=document.documentElement.requestFullscreen;if(f)f.call(document.documentElement).catch(()=>{})}catch(e){}}
  else if(reel){live=reel.live;U.uLive.value=live?1:0;reel=null;setSpread(0);markRegion(0);flyTo(HOME,bodyDist(),0);labelsStale=true;
    try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}}
  dirty=true}
function stepReel(dt){reel.t=(reel.t+dt)%21;const t=reel.t,e=x=>x<=0?0:x>=1?1:x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
  const s=t<1?0:t<6.5?.6*e((t-1)/5.5):t<9.5?.6+.4*e((t-6.5)/3):t<14?1:t<18.5?1-e((t-14)/4.5):0,az=t<6.5?2*Math.PI*e((t-1)/5.5):0;
  spread=shown=s;const d=bodyDist();controls.target.copy(HOME);camera.position.set(HOME.x+Math.sin(az)*d,HOME.y,HOME.z+Math.cos(az)*d);dirty=true}
$('bReel').addEventListener('click',()=>goBody(()=>{resetAll();setReel(true)}));$('reelExit').addEventListener('click',()=>setReel(false));

/* ---------- учёба ---------- */
const TOPICS=[
 {id:'bones',name:'Кости',pool:['bone'],show:['bone'],minR:.014},
 {id:'muscles',name:'Мышцы',pool:['muscle'],show:['muscle','bone'],minR:.035},
 {id:'joints',name:'Связки и суставы',pool:['conn'],show:['conn','bone'],minR:.012},
 {id:'organs',name:'Органы',pool:['dig','uro','endo','resp','heart'],show:['dig','uro','endo','resp','heart'],minR:.014},
 {id:'brain',name:'Мозг',pool:['brain'],show:['brain'],minR:.01},
 {id:'nerves',name:'Нервы',pool:['nerves'],show:['nerves','bone'],minR:.03},
 {id:'lymph',name:'Лимфоузлы',pool:['lymph'],show:['lymph','bone'],minR:.006},
 {id:'eye',name:'Глаз',region:'Глаз',spread:.5,test:p=>p.eo>0&&p.eo<=11&&p.side===1&&!/артериола|венула/.test(p.ru)}];
const QKEY='atlas.quiz.v1';let best=store(QKEY)||{},topic=TOPICS[0];
function showBest(){const a=best[topic.id+'.find'],b=best[topic.id+'.name'];$('qBest').textContent='Лучший результат по теме «'+topic.name+'»: найти – '+(a==null?'нет':a+' из 10')+', назвать – '+(b==null?'нет':b+' из 10')+'.'}
TOPICS.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=t.name;b.setAttribute('aria-pressed',i===0);
  b.addEventListener('click',()=>{topic=t;$('qTopics').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));showBest()});$('qTopics').appendChild(b)});
showBest();
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function quizStart(mode){if(!loaded)return;const seen=new Set(),pool=[];
  parts.forEach((p,i)=>{if(p.loaded&&p.ru&&p.host<0&&(topic.test?topic.test(p):topic.pool.includes(p.layer.id)&&p.r>=topic.minR)&&!/часть|головка|сегмент|ветвь|приток/.test(p.ru)&&!seen.has(p.ru)){seen.add(p.ru);pool.push(i)}});
  if(pool.length<8)return;resetAll();if(topic.region){goRegion(REGIONS.findIndex(r=>r.name===topic.region));legendShow(null);snap();setSpread(topic.spread);shown=topic.spread;refit()}else LAYERS.forEach(l=>setLayer(l,topic.show.includes(l.id)));
  quiz={mode,topic,pool:shuffle(pool).slice(0,10),names:[...seen],n:0,score:0,done:false};quizPane(true);paint();quizAsk()}
function quizAsk(){marks.clear();sel.clear();primary=-1;const id=quiz.pool[quiz.n],p=parts[id];quiz.cur=id;quiz.done=false;quiz.tries=0;$('qOpts').textContent='';
  $('qHint').hidden=quiz.mode!=='find';$('qNext').textContent='Пропустить';
  if(quiz.mode==='find'){$('qText').innerHTML='Найдите и нажмите на модели: <b></b>';$('qText').querySelector('b').textContent=p.ru;if(!quiz.topic.region&&(region!==0||quiz.n===0)){focus=null;foc=null;ghostFn=null;U.uDim.value=0;markRegion(0);flyTo(HOME,bodyDist(0),0);paint()}}
  else{$('qText').textContent='Какая структура подсвечена?';sel.add(id);zoomTo([id]);
    const opts=shuffle([p.ru,...shuffle(quiz.names.filter(n=>n!==p.ru)).slice(0,3)]);
    opts.forEach(n=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=n;b.addEventListener('click',()=>{if(quiz.done)return;
      const ok=n===p.ru;if(ok)quiz.score++;b.classList.add(ok?'ok':'no');if(!ok)[...$('qOpts').children].find(x=>x.textContent===p.ru).classList.add('ok');quizDone()});$('qOpts').appendChild(b)})}
  quizStat();showCard();paint()}
function quizStat(){$('qStat').textContent='Вопрос '+(quiz.n+1)+' из '+quiz.pool.length+' · верно: '+quiz.score}
function quizAnswer(id){if(quiz.done)return;const p=parts[quiz.cur];
  if(parts[id].ru===p.ru){marks.set(id,179);if(quiz.tries===0)quiz.score++;$('qText').textContent='Верно: '+title(parts[id])+'.';quizDone()}
  else{quiz.tries++;marks.set(id,217);$('qText').innerHTML='Это <b></b>. Ищем: <b></b>';const bs=$('qText').querySelectorAll('b');bs[0].textContent=title(parts[id]);bs[1].textContent=p.ru;
    setTimeout(()=>{if(marks.get(id)===217){marks.delete(id);paint()}},1400);paint()}}
function quizDone(){quiz.done=true;$('qNext').textContent=quiz.n+1<quiz.pool.length?'Дальше':'Результат';$('qHint').hidden=true;quizStat();paint()}
$('qHint').addEventListener('click',()=>{if(tour){if(tour.i>0){tour.i--;tourStep()}return}if(!quiz||quiz.done)return;quiz.tries++;const same=[];parts.forEach((p,i)=>{if(p.loaded&&p.ru===parts[quiz.cur].ru)same.push(i)});zoomTo(same)});
$('qNext').addEventListener('click',()=>{if(tour){if(tour.i+1<tour.def.steps.length){tour.i++;tourStep()}else quizStop();return}if(!quiz)return;quiz.n++;if(quiz.n<quiz.pool.length){quizAsk();return}
  const k=quiz.topic.id+'.'+quiz.mode;if(best[k]==null||quiz.score>best[k]){best[k]=quiz.score;store(QKEY,best)}
  marks.clear();sel.clear();$('qText').textContent='Результат: '+quiz.score+' из '+quiz.pool.length+'.';$('qOpts').textContent='';$('qNext').hidden=true;$('qHint').hidden=true;$('qStop').textContent='К темам';paint()});
function quizPane(run){$('qSetup').style.display=run?'none':'contents';$('qRun').hidden=!run}
function quizStop(){quiz=null;tour=null;pupilT=.002;$('qHint').textContent='Подсказка';marks.clear();quizPane(false);$('qNext').hidden=false;$('qStop').textContent='Завершить';showBest();select(-1);resetAll()}
$('qStop').addEventListener('click',quizStop);$('qFind').addEventListener('click',()=>quizStart('find'));$('qName').addEventListener('click',()=>quizStart('name'));

/* ---------- тур: путь крови через сердце ---------- */
const TOUR=[
 [/^(Superior|Inferior) vena cava$/i,null,'Полые вены приносят к сердцу венозную кровь от всего тела.'],
 [/^(Wall|Cavity) of right atrium$/i,null,'Правое предсердие принимает кровь из полых вен и венечного синуса.'],
 [/tricuspid valve/i,/^Wall of/i,'Трёхстворчатый клапан открывается – кровь переходит в правый желудочек. Стенки сердца скрыты, чтобы было видно клапан.'],
 [/^Cavity of right ventricle$|papillary muscle of right ventricle/i,/^Wall of/i,'Правый желудочек сокращается и выталкивает кровь в лёгочный ствол. Сосочковые мышцы удерживают створки клапана.'],
 [/pulmonary valve/i,/^Wall of/i,'Клапан лёгочного ствола не даёт крови вернуться в желудочек.'],
 [/^Pulmonary trunk$|pulmonary artery$/i,null,'Лёгочный ствол и лёгочные артерии несут венозную кровь к лёгким – там она отдаёт углекислый газ и насыщается кислородом.'],
 [/pulmonary vein$/i,null,'По лёгочным венам кровь, богатая кислородом, возвращается к сердцу.'],
 [/^(Wall|Cavity) of left atrium$/i,null,'Левое предсердие принимает кровь из лёгочных вен.'],
 [/mitral valve/i,/^Wall of/i,'Митральный клапан пропускает кровь в левый желудочек и закрывается при его сокращении.'],
 [/^Cavity of left ventricle$|papillary muscle of left ventricle/i,/^Wall of/i,'Левый желудочек – самая мощная камера: выбрасывает кровь в аорту под высоким давлением.'],
 [/aortic valve/i,/^Wall of/i,'Аортальный клапан закрывается, когда желудочек расслабляется, и не даёт крови вернуться.'],
 [/^(Ascending aorta|Arch of aorta)$/i,null,'Аорта разносит кровь по всему телу. Первыми от неё отходят венечные артерии – они питают само сердце.']];
const EYEFRONT=/^(Vitreous body|Ciliary body|Zonular fibres|Lens|Iris|Pupil|Anterior chamber of eyeball|Cornea|Bulbar conjunctiva)$/,EYEMUS=/rectus$|oblique$|levator palpebrae|tarsal plate|lacrimal gland/i;
const TOUR_EYE=[
 [/^Cornea$/,null,'Свет входит через роговицу. Она прозрачна, не имеет сосудов и даёт около двух третей всей преломляющей силы глаза.',.5,0,1.05,1.35],
 [/^Anterior chamber/,null,'Дальше – передняя камера с водянистой влагой: она питает роговицу и хрусталик и поддерживает внутриглазное давление.',.5,0,1.05,1.35],
 [/^Iris$|^Pupil$/,null,'Радужка работает как диафрагма: на ярком свету зрачок сужается – как сейчас, в темноте расширяется. Цвет радужки зависит от количества пигмента.',.5,.0013,.8,1.4],
 [/^Lens$|^Ciliary body$|^Zonular fibres$/,null,'Хрусталик наводит резкость. Ресничная мышца через волокна пояска меняет его кривизну: для близких предметов хрусталик становится выпуклее.',.5,0,1.05,1.35],
 [/^Vitreous body$/,null,'Свет проходит через стекловидное тело – прозрачный гель, который заполняет глаз и прижимает сетчатку.',.5,0,1.05,1.35],
 [/^Optic part of retina$/,EYEFRONT,'На сетчатке изображение получается перевёрнутым и уменьшенным. Палочки и колбочки превращают свет в нервные импульсы; сосуды питают её внутренние слои. Передние структуры скрыты.',.5,0,.15,1.5],
 [/^Macula lutea$|^Fovea centralis$/,EYEFRONT,'Самое чёткое изображение – в жёлтом пятне. В центральной ямке только колбочки и нет сосудов: сюда попадает то, на что мы смотрим.',.5,0,.15,1.5],
 [/^Optic disc$|^Depression of optic disc$/,EYEFRONT,'Волокна нервных клеток сетчатки собираются в диске зрительного нерва. Фоторецепторов здесь нет – это слепое пятно.',.5,0,.15,1.5],
 [/optic nerve$/i,EYEMUS,'По зрительному нерву – около миллиона волокон – сигнал уходит из глазницы в полость черепа. Мышцы глаза скрыты.',0,0,2.2,1.0],
 [/^Optic chiasm$|optic tract$/i,EYEMUS,'В перекрёсте волокна от носовых половин сетчаток переходят на другую сторону. Дальше зрительный тракт ведёт к таламусу, а оттуда сигнал идёт в зрительную кору затылочной доли.',0,0,2.7,.75]];
const TOURS={heart:{name:'путь крови через сердце',region:'Сердце',steps:TOUR,scope:p=>p.sysId==='cardiac'||HEARTV.test(p.en),hide:p=>p.sysId==='cardiac'},
 eye:{name:'путь света в глазу',region:'Глаз',steps:TOUR_EYE,scope:p=>p.eo>0&&p.side!==2&&p.c[0]>-.004,hide:p=>p.eo>0&&p.side===1}};
function tourStep(){const D=tour.def,[rx,hide,text,sp,pup,az,pol]=D.steps[tour.i];tourHide.clear();sel.clear();primary=-1;
  if(sp!=null&&spread!==sp){setSpread(sp);shown=sp;U.uS1.value=S1(sp)}if(D===TOURS.eye)pupilT=pup||.002;
  parts.forEach((p,i)=>{if(!p.loaded)return;if(hide&&D.hide(p)&&hide.test(p.en))tourHide.add(i);if(rx.test(p.en)&&D.scope(p))sel.add(i)});
  $('qText').textContent=text;$('qOpts').textContent='';$('qStat').textContent='Шаг '+(tour.i+1)+' из '+D.steps.length+' · '+D.name;
  $('qHint').hidden=false;$('qHint').textContent='Назад';$('qNext').hidden=false;$('qNext').textContent=tour.i+1<D.steps.length?'Дальше':'Готово';showCard();paint();
  if(sel.size){const ids=[...sel];const b=new THREE.Box3();ids.forEach(i=>{const c=partPos(i),r=parts[i].r*.5;b.expandByPoint(c.clone().addScalar(r));b.expandByPoint(c.clone().addScalar(-r))});const s=new THREE.Sphere();b.getBoundingSphere(s);
    if(D===TOURS.heart)flyTo(U.uHeart.value.clone().lerp(s.center,.5),fitDist(.12));else flyTo(s.center,fitDist(Math.max(s.radius,.009)*1.9),az,pol)}}
function tourStart(k){if(!loaded)return;resetAll();const D=TOURS[k],hi=REGIONS.findIndex(r=>r.name===D.region);goRegion(hi);legendShow(null);snap();quiz={mode:'tour'};tour={i:0,def:D};quizPane(true);tourStep()}
$('qTour').addEventListener('click',()=>tourStart('heart'));$('qTourEye').addEventListener('click',()=>tourStart('eye'));

/* ---------- ИИ-помощник ---------- */
let sample=null,dict=null,chat=[],busy=null;
function note(cls,t){const d=document.createElement('div');d.className=cls;d.textContent=t;$('log').appendChild(d);$('log').scrollTop=1e6;return d}
function context(){if(primary<0)return'Пользователь смотрит на модель тела целиком, структура не выбрана.';const p=parts[primary];
  return'Выбрана структура: '+title(p)+(p.la?' (лат. '+p.la+')':'')+', англ. '+p.en+'. Раздел атласа: '+p.layer.name+'.'+(sel.size>1?' Выбрана группа «'+(p.gname||'')+'» из '+sel.size+' структур.':'')}
function openChat(o){$('chat').hidden=!o;if(o){if(!chat.length&&!$('log').children.length)note('n',primary>=0?'Вопрос будет задан про: '+title(parts[primary])+'.':'Выберите структуру на модели, чтобы спросить именно о ней, или задайте общий вопрос.');$('askIn').focus()}else if(busy){busy.abort();busy=null}}
async function ask(text){if(!sample||busy||!text.trim())return;note('u',text);const out=note('a','…');
  const sys='Ты – помощник в учебном 3D-атласе анатомии человека. Отвечай по-русски, коротко (до 120 слов), простым языком, с точными анатомическими терминами; используй короткое тире «–». Это обучение, а не медицинская консультация: при вопросах о симптомах и лечении советуй обратиться к врачу. '+context();
  const msgs=chat.concat([{role:'user',content:chat.length?text:sys+'\n\nВопрос: '+text}]);
  busy=new AbortController();
  try{const r=await sample(msgs,{cache:false,signal:busy.signal,onText:({text})=>{out.textContent=text;$('log').scrollTop=1e6}});
    out.textContent=r.text;chat=msgs.concat([{role:'assistant',content:r.text}]);if(chat.length>12)chat=[chat[0],chat[1]].concat(chat.slice(-8))}
  catch(e){out.remove();if(e&&e.code==='not_granted'){note('n','Доступ к ИИ-помощнику не разрешён.')}else if(!(e&&e.name==='AbortError'))note('n',e&&e.code==='rate_limited'?'Слишком много запросов. Попробуйте чуть позже.':'Не удалось получить ответ. Попробуйте ещё раз.')}
  busy=null}
$('askForm').addEventListener('submit',e=>{e.preventDefault();const t=$('askIn').value;$('askIn').value='';ask(t)});
$('bAsk').addEventListener('click',()=>openChat(true));$('bChatClose').addEventListener('click',()=>openChat(false));
$('bAskPart').addEventListener('click',()=>{const p=parts[primary];chat=[];$('log').textContent='';openChat(true);ask('Расскажи коротко: что это за структура, где находится и какую функцию выполняет – '+title(p)+'.')});
$('bMic').addEventListener('click',()=>{if(!dict)return;if($('bMic').classList.contains('on')){dict.stop().catch(()=>{});return}
  dict.start().catch(e=>{if(e&&e.code==='not_granted')$('bMic').hidden=true})});
if(window.claude&&typeof claude.use==='function'){
  claude.use('sample').then(s=>{if(!s)return;sample=s;$('bAsk').hidden=false;$('bAskPart').hidden=false}).catch(()=>{});
  claude.use('dictation').then(d=>{if(!d)return;dict=d;$('bMic').hidden=false;
    d.onFinal(({text})=>{const i=$('askIn');i.value=(i.value?i.value+' ':'')+text});
    d.onState(({state})=>$('bMic').classList.toggle('on',state==='listening'))}).catch(()=>{})}

/* ---------- загрузка: геометрия лежит в PNG-контейнерах, распаковываем без потерь ---------- */
/* ---------- сверка выпуска: страница, программа, манифест и файлы данных должны быть от одного выпуска ---------- */
const BUILD='bcf5768361563';
/* контрольная сумма данных: две суммы по 32-битным словам – обычная и с номером слова (та же, что в упаковщике) */
function fsum(buf){const n=buf.byteLength,n4=n>>2,w=new Uint32Array(buf,0,n4);let a=0,b=0;for(let i=0;i<n4;i++){const x=w[i];a=(a+x)|0;b=(b+Math.imul(x,i+1))|0}
  if(n&3){const t=new Uint8Array(buf,n4*4);let x=0;for(let k=0;k<t.length;k++)x|=t[k]<<(8*k);a=(a+x)|0;b=(b+Math.imul(x,n4+1))|0}
  const h=v=>('0000000'+(v>>>0).toString(16)).slice(-8);return h(a)+h(b)}
const relErr=u=>{const e=new Error('файл от другого выпуска: '+u);e.stale=true;return e};
/* верная копия – на место неверной в хранилище сайта */
function relHeal(url){if(!AV||!window.caches)return;(async()=>{for(const k of await caches.keys())if(/^atlas/.test(k))await(await caches.open(k)).delete(url);await fetch(url,{cache:'reload'})})().catch(()=>{})}
async function loadChk(url,bytes,sum){let b=await loadBin(url,bytes);if(!sum||fsum(b)===sum)return b;
  console.warn('файл данных от другого выпуска:',url);
  /* свежий файл с сервера: на сайте – под другим адресом (хранилище сайта подбирает копию по адресу), иначе – в обход памяти браузера */
  b=await loadBin(AV?url+'&r='+Date.now():url,bytes,{cache:'reload'});
  if(fsum(b)!==sum)throw relErr(url);
  relHeal(url);return b}
/* устарела сама страница: убираем сохранённые копии и открываем заново – один раз, чтобы не зациклиться */
let relBusy=false;
async function relFix(why){if(relBusy)return;relBusy=true;console.warn('выпуск собран из разных версий:',why);
  let last=0;try{last=+sessionStorage.getItem('atlas.fix')||0}catch(e){}
  if(!last){const m=/^atlasfix(\d+)$/.exec(window.name||'');if(m)last=+m[1]}
  if(Date.now()-last<180000){fail('Атлас на этом устройстве собран из файлов разных версий и не смог обновиться сам. Проверьте интернет и откройте атлас заново; если не поможет – очистите данные сайта в настройках браузера.');return}
  let ok=false;try{sessionStorage.setItem('atlas.fix',String(Date.now()));ok=true}catch(e){}
  if(!ok){try{window.name='atlasfix'+Date.now();ok=true}catch(e){}}
  if(!ok){fail('Атлас на этом устройстве собран из файлов разных версий. Откройте его заново.');return}
  hint.hidden=false;hint.textContent='Обновляю атлас до свежей версии…';
  try{if(window.caches)for(const k of await caches.keys())if(/^atlas/.test(k))await caches.delete(k)}catch(e){}
  try{await Promise.all(['app.js'+AV,'data/manifest.json'+AV].map(u=>fetch(u,{cache:'reload'}).catch(()=>0)))}catch(e){}
  if(AV)location.replace(location.pathname+'?fresh='+Date.now());else location.reload()}
async function loadBin(url,bytes,init){const res=await fetch(url,init||{cache:'no-cache'});if(!res.ok)throw new Error(url);const ab=await res.arrayBuffer();
  const dv=new DataView(ab),w=dv.getUint32(16),h=dv.getUint32(20);
  if(window.DecompressionStream){const idat=[];let o=8;while(o<ab.byteLength){const len=dv.getUint32(o),type=String.fromCharCode(dv.getUint8(o+4),dv.getUint8(o+5),dv.getUint8(o+6),dv.getUint8(o+7));
      if(type==='IDAT')idat.push(new Uint8Array(ab,o+8,len));o+=12+len}
    const raw=new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    const out=new Uint8Array(w*h);for(let y=0;y<h;y++)out.set(raw.subarray(y*(w+1)+1,(y+1)*(w+1)),y*w);return out.buffer.slice(0,bytes)}
  const bmp=await createImageBitmap(new Blob([ab],{type:'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');cx.drawImage(bmp,0,0);
  const d=cx.getImageData(0,0,w,h).data,out=new Uint8Array(w*h);for(let i=0;i<out.length;i++)out[i]=d[i*4];return out.buffer.slice(0,bytes)}
/* плотная упаковка (M.pk): треугольники записаны обходом по соседству, положение вершины – поправкой к параллелограмму соседних граней, нормаль – поправкой к вычисленной по граням; порядок действий тот же, что в упаковщике */
function unpackSys(b,V,I,X,ps,M){const NT=I/3,P=new Uint16Array(V*3),N=new Int8Array(V*3),G=new Uint32Array(I),A=new Float64Array(V*3),sh=M.pk,S=[M.ext[0]/65535,M.ext[1]/65535,M.ext[2]/65535];
  const EA=new Int32Array(16),EB=new Int32Array(16),EO=new Int32Array(16),VF=new Int32Array(16);let c0=0,x=NT,vb=0,ib=0;const L=NT+X,H=k=>L+V*(k*2+1),lo=[L,L+V*2,L+V*4],hi=[H(0),H(1),H(2)],nb=L+V*6,m0=(65536>>sh[0])-1,m1=(65536>>sh[1])-1,m2=(65536>>sh[2])-1,s0=sh[0],s1=sh[1],s2=sh[2],l0=lo[0],l1=lo[1],l2=lo[2],h0=hi[0],h1=hi[1],h2=hi[2];
  const cl=v=>v<0?0:v>65535?65535:v,vi=()=>{let r=0,q=0,c;do{c=b[x++];r|=(c&127)<<q;q+=7}while(c>127);return r};
  const put=(v,px,py,pz)=>{let z=b[l0+v]|b[h0+v]<<8;P[v*3]=(((px>>s0)+(z&1?-((z+1)>>1):z>>1))&m0)<<s0;z=b[l1+v]|b[h1+v]<<8;P[v*3+1]=(((py>>s1)+(z&1?-((z+1)>>1):z>>1))&m1)<<s1;z=b[l2+v]|b[h2+v]<<8;P[v*3+2]=(((pz>>s2)+(z&1?-((z+1)>>1):z>>1))&m2)<<s2};
  for(const p of ps){let next=0,last=0,eh=0,vh=0;const nt=p.n/3;
    for(let t=0;t<nt;t++){const c=b[c0++];let u,w,z;
      if(c<240){const e=(eh-1-(c>>4))&15,l=c&15;u=EA[e];w=EB[e];if(l===0){z=next++;const i=(vb+u)*3,j=(vb+w)*3,k=(vb+EO[e])*3;put(vb+z,cl(P[i]+P[j]-P[k]),cl(P[i+1]+P[j+1]-P[k+1]),cl(P[i+2]+P[j+2]-P[k+2]));VF[vh++&15]=z}
        else if(l<14)z=VF[(vh-l)&15];else{const d=vi();last=z=last+(d&1?-((d+1)>>1):d>>1);VF[vh++&15]=z}
        EA[eh&15]=z;EB[eh&15]=w;EO[eh++&15]=u;EA[eh&15]=u;EB[eh&15]=z;EO[eh++&15]=w}
      else{const q=[0,0,0];for(let k=0;k<3;k++){const d=vi();let v;if(d)v=next-d;else{v=next++;const i=(vb+(k?q[k-1]:v-1))*3;if(k===0&&v===0)put(vb,0,0,0);else put(vb+v,P[i],P[i+1],P[i+2])}q[k]=last=v;VF[vh++&15]=v}u=q[0];w=q[1];z=q[2];
        EA[eh&15]=w;EB[eh&15]=u;EO[eh++&15]=z;EA[eh&15]=z;EB[eh&15]=w;EO[eh++&15]=u;EA[eh&15]=u;EB[eh&15]=z;EO[eh++&15]=w}
      const i=(vb+u)*3,j=(vb+w)*3,k=(vb+z)*3;G[ib++]=vb+u;G[ib++]=vb+w;G[ib++]=vb+z;
      const ux=(P[j]-P[i])*S[0],uy=(P[j+1]-P[i+1])*S[1],uz=(P[j+2]-P[i+2])*S[2],vx=(P[k]-P[i])*S[0],vy=(P[k+1]-P[i+1])*S[1],vz=(P[k+2]-P[i+2])*S[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      A[i]+=nx;A[i+1]+=ny;A[i+2]+=nz;A[j]+=nx;A[j+1]+=ny;A[j+2]+=nz;A[k]+=nx;A[k+1]+=ny;A[k+2]+=nz}
    vb+=p.v}
  for(let v=0;v<V;v++){const i=v*3,X_=A[i],Y=A[i+1],Z=A[i+2],l=Math.sqrt(X_*X_+Y*Y+Z*Z)||1;N[i]=Math.floor(X_/l*127+.5)+b[nb+v];N[i+1]=Math.floor(Y/l*127+.5)+b[nb+V+v];N[i+2]=Math.floor(Z/l*127+.5)+b[nb+V*2+v]}
  return{P,N,G}}
function recolor(){const mvc=mv.on&&mv.mode==='act'&&!mv.gapsOn;parts.forEach((p,i)=>{const L=lobesOn&&p.lobe;let c=L?BRAIN[p.lobe].c:p.rgb,k=L?p.kb:p.k,cb=c;
  if(mvc&&p.layer.id==='muscle'){c=mv.colA.get(i)||MVGRAY;cb=mv.colB.get(i)||MVGRAY;k=1;/* апоневрозы и сухожильные перемычки – не мышечная ткань: остаются светлыми, цвет роли только оттенком */
    if(p.apo==null)p.apo=/^Aponeurosis|Tendinous intersections/i.test(p.en);if(p.apo){const tn=x=>x===MVGRAY?MVTEND:[0,1,2].map(j=>x[j]*.4+MVTEND[j]*.6);c=tn(c);cb=tn(cb)}}
  for(let j=0;j<3;j++){colData[i*4+j]=Math.min(255,c[j]*k);colDataB[i*4+j]=Math.min(255,cb[j]*k)}});tCol.needsUpdate=tColB.needsUpdate=true;dirty=true}
function hex(c){return[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)]}
async function load(){
  const r=await fetch('data/manifest.json'+AV,AV?{}:{cache:'no-cache'});if(!r.ok)throw new Error('manifest');M=await r.json();if(M.bid&&BUILD.charAt(0)!=='@'&&M.bid!==BUILD)throw relErr('manifest.json');groups=M.groups;
  U.uMin.value.fromArray(M.min);U.uExt.value.fromArray(M.ext);
  const sysIds=M.systems.map(s=>s[0]);
  parts=M.parts.map((a,i)=>{const sysId=sysIds[a[1]],layer=layerOfSys[sysId];let rgb=hex(layer.color);
    if(sysId==='joints')rgb=[214,222,206];let type=a[12],kv=1;
    if(sysId==='attach'){rgb=a[20]===1?[218,70,62]:[66,118,224];kv=0}
    if(sysId==='cardiac'){if(/atrium/i.test(a[0]))type=6;if(/^Cavity of right/i.test(a[0]))rgb=[78,98,160];else if(/^Cavity of left/i.test(a[0]))rgb=[158,44,48];else if(/leaflet|cusp/i.test(a[0]))rgb=[228,216,198];else if(/papillary/i.test(a[0]))rgb=[176,84,72]}
    if(a[20]===4)type=17;if(a[20]===5)type=18;if(sysId==='nerves')kv=0;if(/lobe of (right|left) lung/i.test(a[0]))rgb=[212,150,160];
    if(sysId==='lymphnodes'){type=a[20]===3?16:13;if(a[20]===3||/cisterna/i.test(a[0])){rgb=[150,240,160];kv=0}}
    if(/^Hepatovenous segment|^Caudate lobe of liver/i.test(a[0]))rgb=[142,76,60];if(a[27]){rgb=a[27];kv=0}if(sysId==='skeletal'&&/cartilage/i.test(a[0]))rgb=[190,212,220];const lobe=a[28]||0;if(lobe)rgb=hex(layer.color);const k=kv?.9+((i*2654435761>>>0)%1000)/1000*.2:1,kb=.93+((i*2654435761>>>0)%1000)/1000*.14;colData[i*4+3]=128;
    return{en:a[0],sysId,layer,v:a[2],n:a[3],c:[a[4],a[5],a[6]],r:a[7],ru:a[8]||'',side:a[9],la:a[10]||'',ends:a[31]||0,ax:a[11],type,fact:a[13],groups:a[14],rot:a[15],fh:a[16],fe:a[17],depth:a[18]||0,host:a[19],kind:a[20],links:a[21],up:a[22],sup:a[23]||[],drn:a[24]||[],gland:a[25]||0,eo:a[26]||0,al:a[29]||0,skin:a[30]||0,lobe,rgb,k,kb,loaded:false,gname:''}});
  /* мышцы, чьё брюшко лежит на лопатке или на спине, а сухожилие идёт к плечевой кости: вес плеча растёт только у самого сустава – при подъёме руки брюшко остаётся на месте и не отрывается от лопатки и рёбер */
  if(M.rig)parts.forEach(p=>{if(!p.skin||!p.side||!M.rig[p.side])return;const sd=p.side,g=M.rig[sd].gh,sg=g[0]>0?1:-1;let o=null;
    if(/^(Left|Right) (infraspinatus muscle|subscapularis|supraspinatus|teres major|teres minor)$/.test(p.en)){o=p.c;/* надостная в новой сетке доходит до большого бугорка: начало перехода сдвинуто к позвоночному краю лопатки, чтобы изгиб над головкой плеча был плавным */if(/supraspinatus|infraspinatus|teres minor/i.test(p.en)){const k=/supraspinatus/i.test(p.en)?.6:.3;o=[p.c[0]+(p.c[0]-g[0])*k,p.c[1]+(p.c[1]-g[1])*k,p.c[2]+(p.c[2]-g[2])*k]}}else if(/^Latissimus dorsi/.test(p.en))o=[sg*.12,1.27,-.09];
    /* надколенник скользит по бедру и при сгибании колена поворачивается примерно на половину угла, а не целиком с голенью */if(/^(Left|Right) patella$/.test(p.en)&&p.skin[0]%100===2){p.skin=[p.skin[0]-2];return}if(!o)return;
    const d=[g[0]-o[0],g[1]-o[1],g[2]-o[2]],L=Math.hypot(...d);p.skin=[sd*1000+100+(/^Latissimus/.test(p.en)?3:23),o[0],o[1],o[2],d[0]/L,d[1]/L,d[2]/L,L]});
  /* ветви у плеча, лежащие на одной мышце (грудоспинные, подлопаточные, огибающие и т. п.), двигаются вместе с ней: тот же код кожи, что у мышцы */
  if(M.vhost)M.vhost.forEach(([i,h])=>{const q=parts[h];if(q&&q.skin&&parts[i])parts[i].skin=q.skin.slice()});
  /* крепления мышц следуют за своей костью: тот же код кожи и та же опорная точка жёсткого тела */
  if(M.rg)M.rg.forEach(r=>{parts[r[0]].rg=r.slice(1)});
  parts.forEach(p=>{if(p.sysId==='fascia'&&p.side&&FASSK.test(p.en)&&!(p.skin&&p.skin[0]))p.skin=[p.side*1000+103]});
  parts.forEach(p=>{if(p.sysId!=='attach'||!(p.host>=0))return;const h=parts[p.host];if(h&&h.skin&&!p.skin)p.skin=[h.skin[0]];if(h&&h.rg)p.rg=h.rg});
  parts.forEach((p,i)=>{const r=p.rg;if(!r)return;rgData[i*4]=r[1];rgData[i*4+1]=r[2];rgData[i*4+2]=r[3];rgData[i*4+3]=r[0];for(let c=0;c<4;c++){rgData[NT+i*4+c]=r[4+c];rgData[2*NT+i*4+c]=r[8+c]}});tRg.needsUpdate=true;
  if(M.rig2){M.rig2.wk.forEach((w,j)=>{U.uWa.value[j].set(w[0],w[1],w[2],w[3]);U.uWz.value[j]=w[4]});if(M.rig2.yb)M.rig2.yb.forEach((v,k)=>{U.uWb.value[k]=v});U.uWb.value.forEach((v,k)=>U.uWbv.value[k>>2].setComponent(k&3,v));U.uWz.value.forEach((v,k)=>U.uWzv.value[k>>2].setComponent(k&3,v));spInit()}
  parts.forEach((p,i)=>{const k=p.skin;if(!k)return;skData[i*4+3]=k[0];if(k.length>1){skData[i*4]=k[1];skData[i*4+1]=k[2];skData[i*4+2]=k[3];const o=NT+i*4;skData[o]=k[4];skData[o+1]=k[5];skData[o+2]=k[6];skData[o+3]=k[7]}});tSk.needsUpdate=true;
  if(M.scap)[1,2].forEach(sd=>{const C=M.scap[sd];if(!C)return;const k=(sd-1)*3;U.uSc.value[k].set(C.c[0],C.c[1],C.c[2],C.e[0]);U.uSc.value[k+1].set(C.n[0],C.n[1],C.n[2],C.e[1]);U.uSc.value[k+2].set(C.u[0],C.u[1],C.u[2],0)});
  if(M.rig)[1,2].forEach(sd=>{const R=M.rig[sd];if(!R)return;U.uGH.value[sd-1].fromArray(R.gh);if(R.sc&&R.ac){U.uClp.value[sd-1].fromArray(R.sc);U.uCla.value[sd-1].set(R.ac[0]-R.sc[0],R.ac[1]-R.sc[1],R.ac[2]-R.sc[2]);U.uCll.value.setComponent(sd-1,U.uCla.value[sd-1].length());U.uCla.value[sd-1].normalize();if(sd===1&&M.clc&&U.uPlI.value.x<0){M.clc.forEach((q,k)=>{if(k<8)U.uClc.value[k].fromArray(q)});const I=[-9,-9,-9];parts.forEach((q,k)=>{if(q.sysId==='muscular'&&/platysma/i.test(q.en)){q._cw=1;I[I[0]<0?0:1]=k}else if(q.sysId==='integumentary'&&/^skin$/i.test(q.en)){q._cw=1;I[2]=k}});U.uPlI.value.set(I[0],I[1],I[2])}}U.uEL.value[sd-1].fromArray(R.el);U.uHA.value[sd-1].fromArray(R.ha);U.uFA.value[sd-1].fromArray(R.fa);{/* ось пронации: от головки лучевой кости к головке локтевой */if(!R.pa){R.pa=R.el;R.pu=[R.el[0]+R.fa[0]*.23,R.el[1]+R.fa[1]*.23,R.el[2]+R.fa[2]*.23]}const d=new THREE.Vector3().fromArray(R.pu).sub(new THREE.Vector3().fromArray(R.pa)).normalize();R.pd=d.toArray();U.uPa.value[sd-1].fromArray(R.pa);U.uPd.value[sd-1].copy(d)}{const ea=new THREE.Vector3().fromArray(R.ea).normalize(),c=new THREE.Vector3().crossVectors(ea,new THREE.Vector3().fromArray(R.ha)).normalize(),w0=new THREE.Vector3().fromArray(R.wr),w1=w0.clone().applyMatrix4(rotAbout(new THREE.Matrix4(),R.el,R.ea,.3));if(w1.sub(w0).dot(c)<0)c.negate();R.nf=c.toArray();R.eaN=ea.toArray();U.uEa.value[sd-1].copy(ea);U.uNf.value[sd-1].copy(c)}if(R.pn){U.uWr.value[sd-1].fromArray(R.wr);U.uPn.value[sd-1].fromArray(R.pn);U.uHg.value.set(R.mcp,R.lf);if(R.fg){{const wr=new THREE.Vector3().fromArray(R.wr),hxv=new THREE.Vector3().crossVectors(new THREE.Vector3().fromArray(R.fa),new THREE.Vector3().fromArray(R.pn)).normalize();R.fgd=R.fg.map(()=>[R.fdn,R.fdn,R.fdn]);const seen=new Set();(M.rg||[]).forEach(r=>{const p=parts[r[0]];if(r[1]!==9||!p||p.side!==sd||p.sysId!=='skeletal')return;const fu=(r[2]-wr.x)*hxv.x+(r[3]-wr.y)*hxv.y+(r[4]-wr.z)*hxv.z;let q=0;R.fg.forEach((f,j)=>{if(Math.abs(f[0]-fu)<Math.abs(R.fg[q][0]-fu))q=j});if(seen.has(q))return;seen.add(q);R.fg[q][1]=r[5];R.fg[q][2]=r[6];R.fg[q][3]=r[7];R.fgd[q]=[r[8],r[9],r[10]]});R.fgd.forEach((g,q)=>U.uFgD.value[(sd-1)*4+q].set(g[0],g[1],g[2]))}R.fg.forEach((f,q)=>U.uFg.value[(sd-1)*4+q].set(f[0],f[1],f[2],f[3]));U.uFd.value[sd===1?'x':'y']=R.fdn;{const ta=new THREE.Vector3().fromArray(R.th.a),fd=new THREE.Vector3().fromArray(R.hx).multiplyScalar(R.rad*.88).addScaledVector(new THREE.Vector3().fromArray(R.pn),.48);fd.addScaledVector(ta,-fd.dot(ta)).normalize();R.th.f=fd.toArray()}U.uTo.value[sd-1].fromArray(R.th.o);U.uTa.value[sd-1].fromArray(R.th.a);U.uTf.value[sd-1].fromArray(R.th.f);U.uTh.value[sd-1].set(R.th.mcp,R.th.ip,R.th.r,0)}}if(R.hip){U.uHip.value[sd-1].fromArray(R.hip);U.uKn.value[sd-1].fromArray(R.kn);if(R.pat){const q=R.pat;U.uPatA.value[sd-1].set(q.a[0],q.a[1],q.d[0],q.d[1]);U.uPatB.value[sd-1].set(q.b[0],q.b[1],q.u[0],q.u[1]);U.uPatC.value[sd-1].fromArray(q.c)}U.uFm.value[sd-1].fromArray(R.fm);if(R.ank)U.uAk.value[sd-1].fromArray(R.ank);U.uSt.value[sd-1].set(R.ank[0]+(sd===1?.004:-.004),R.ank[1]-.018,R.ank[2]);{const f=(rx)=>{const q=parts.find(p=>p.side===sd&&rx.test(p.en));return q?q.c:null},a=f(/first metatarsal/i),b=f(/proximal phalanx of .*big toe/i),c2=f(/fifth metatarsal/i),d=f(/proximal phalanx of .*little toe/i);if(a&&b&&c2&&d){R.mt=[b[0],a[2]+(b[2]-a[2])*.68,d[0],c2[2]+(d[2]-c2[2])*.68];U.uMt.value[sd-1].fromArray(R.mt);U.uMy.value=M.min[1]}{/* пальцы стопы: наклон их общего направления к оси «вперёд» и положение каждого пальца поперёк этого направления */const T=[],PR={},DS={};(M.rg||[]).forEach(r=>{const p=parts[r[0]];if(r[1]!==8||!p||p.side!==sd||p.sysId!=='skeletal')return;const m=/^(Proximal|Distal) phalanx of (?:left|right) (.+)$/i.exec(p.en);if(m)(m[1][0]==='P'?PR:DS)[m[2]]=r});let sl=0,n=0;for(const k in PR)if(DS[k]){sl+=(Math.abs(DS[k][2])-Math.abs(PR[k][2]))/(DS[k][4]-PR[k][4]);n++}if(n===5){sl/=n;U.uTs.value=sl;for(const k in PR){const r=PR[k];T.push([Math.abs(r[2])-sl*r[4],r[5],r[6]])}T.sort((u,v)=>u[0]-v[0]);R.tj=T;T.forEach((t,q)=>U.uTj.value[(sd-1)*5+q].set(t[0],t[1],t[2]))}}}}});if(M.neck)U.uNy.value.set(M.neck.y0,NKTOP,M.neck.z);
  if(M.sex){M.sex.m.forEach(i=>{if(parts[i])parts[i].sx=1});M.sex.f.forEach(i=>{if(parts[i])parts[i].sx=2})}
  envInit();recolor();
  computeOffsets();buildRegions();flyTo(HOME,bodyDist(),0);paint();
  /* сначала то, что включено при открытии; файлы качаются по три сразу, разбираются по очереди */
  const total=M.systems.reduce((s,x)=>s+x[3],0),fst={};let done=0;parts.forEach((p,i)=>{if(!(p.sysId in fst))fst[p.sysId]=i});
  const ord=M.systems.filter(x=>layerOfSys[x[0]].on).concat(M.systems.filter(x=>!layerOfSys[x[0]].on)),jobs=[],get=k=>{if(k<ord.length&&!jobs[k]){const f=()=>loadChk('data/'+ord[k][0]+'.png'+AV,ord[k][3],ord[k][5]),w=t=>new Promise(r=>setTimeout(r,t)),again=t=>e=>e&&e.stale?Promise.reject(e):w(t).then(f);/* обрыв связи: ещё две попытки; файл от другого выпуска повторять незачем */jobs[k]=f().catch(again(800)).catch(again(2500));jobs[k].catch(()=>{})}};
  for(let k=0;k<ord.length;k++){const [id,V,I,bytes,X]=ord[k];
    hint.textContent='Загрузка: '+layerOfSys[id].name.toLowerCase()+'…';
    get(k);get(k+1);get(k+2);const buf=await jobs[k];jobs[k]=1;
    const g=new THREE.BufferGeometry(),pid=new Float32Array(V);let idx,vo=0,io=0;const ps=[];
    for(let i=fst[id];i<parts.length&&parts[i].sysId===id;i++){const p=parts[i];pid.fill(i,vo,vo+p.v);vo+=p.v;ps.push(p)}
    if(M.pk){const u=unpackSys(new Uint8Array(buf),V,I,X,ps,M);idx=u.G;g.setAttribute('position',new THREE.BufferAttribute(u.P,3));g.setAttribute('normal',new THREE.BufferAttribute(u.N,3,true))}
    else{g.setAttribute('position',new THREE.BufferAttribute(new Uint16Array(buf,0,V*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(buf,V*6,V*3),3,true));
      const li=new Uint16Array(buf,V*9+(V%2),I);idx=new Uint32Array(I);vo=0;for(const p of ps){for(let j=0;j<p.n;j++)idx[io+j]=li[io+j]+vo;vo+=p.v;io+=p.n}}
    ps.forEach(p=>{p.loaded=true});
    g.setAttribute('pid',new THREE.BufferAttribute(pid,1));if(id==='muscular'){const sw=new Uint16Array(V*4);for(let j=3;j<V*4;j+=4)sw[j]=65535;g.setAttribute('skw',new THREE.BufferAttribute(sw,4,true))}g.setIndex(new THREE.BufferAttribute(idx,1));
    const skin=id==='integumentary',fas=id==='fascia',m=new THREE.Mesh(g,skin?matSkin():mat(fas?.78:1,id==='attach'));m.frustumCulled=false;m.renderOrder=skin?3:fas?2:1;if(fas){/* сначала только глубина: полупрозрачным рисуется лишь ближайший листок фасции, без пятен от задних слоёв */const pm=mat(1);pm.colorWrite=false;const pre=new THREE.Mesh(g,pm);pre.frustumCulled=false;pre.renderOrder=1.5;m.add(pre)}scene.add(m);meshes[id]=m;
    {const gm=new THREE.Mesh(g,mat(1,false,2));gm.frustumCulled=false;gm.renderOrder=4;gm.visible=false;scene.add(gm);ghostMeshes[id]=gm}
    if(id==='sensory'){glassMesh=new THREE.Mesh(g,mat(1,false,1));glassMesh.frustumCulled=false;glassMesh.renderOrder=2;scene.add(glassMesh)}
    done+=bytes;bar.style.width=Math.round(done/total*100)+'%';paint()}
  loaded=true;try{sk2Build()}catch(e){console.warn('sk2',e)}{const st=(n,e)=>{console.warn(n,e);if(e&&e.stale){relFix(e.message);return true}return false};twLoad().catch(e=>st('tw',e));vcapLoad().then(ok=>{if(!ok)vcapBuild()}).catch(e=>{if(st('vcap',e))return;try{vcapBuild()}catch(e2){}});lyrLoad().catch(e=>st('lyr',e))}bar.style.opacity=0;hint.textContent='Вращайте пальцем, нажмите на структуру';legendShow(regionLegend());paint();mv.want=false;sesReady();navReady();nrgOpen();orgOpen()}
load().catch(e=>{console.error(e);if(e&&e.stale){relFix(e.message);return}fail('Не удалось загрузить модель. Обновите страницу или проверьте соединение.')});

/* ---------- цикл: рисуем только когда что-то изменилось ---------- */
let last=performance.now(),clock=0;
function loop(now){const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;
  if(reel)stepReel(Math.min(.25,raw));
  if(spread>.6&&flatDirty&&M)computeFlat();
  if(shown!==spread){shown+=(spread-shown)*Math.min(1,dt*12);if(Math.abs(spread-shown)<.0005)shown=spread;dirty=true}
  offSync();if(M&&loaded)followSpread();U.uS1.value=S1(shown);U.uS2.value=S2(shown);ground.visible=shown<.02&&!mv.seat;
  const bloodOn=(bloodT||bloodV)&&!reel,lymphOn=layerById.lymph.on&&(lymphFocus||live)&&!reel,flowOn=bloodOn||lymphOn;U.uFlowB.value=bloodOn?1:0;U.uFlow.value=lymphOn?1:0;if(flowOn){U.uTime.value=(U.uTime.value+dt)%1000;dirty=true}
  if(live){clock+=dt;const hb=(clock*1.15)%1;U.uBeat.value=Math.exp(-hb*9)*Math.sin(hb*18)*-1+Math.exp(-Math.pow((hb-.32)*9,2))*.35;const ha=(clock*1.15+.2)%1;U.uBeatA.value=-Math.exp(-ha*9)*Math.sin(ha*18)+Math.exp(-Math.pow((ha-.32)*9,2))*.35;U.uBreath.value=.5-.5*Math.cos(clock*1.5);dirty=true}
  if(Math.abs(U.uPupil.value-pupilT)>2e-6){U.uPupil.value+=(pupilT-U.uPupil.value)*Math.min(1,dt*5);dirty=true}
  layoutFree();if(vShift!==vShiftT){vShift+=(vShiftT-vShift)*Math.min(1,dt*9);if(Math.abs(vShift-vShiftT)<.6)vShift=vShiftT;applyShift();dirty=true;labelsStale=true}
  U.uLyr.value=mv.on&&!mv.gapsOn&&M.lyr&&M.lyr.ok?1:0;mvTick(dt);stepAnim(dt);if(controls.update())dirty=true;
  navTick(now);if(dirty&&!navCover()){dirty=false;lastMove=now;if(labelsOn&&labelsBox.childElementCount&&!live&&!flowOn){labelsBox.style.opacity=0;labelsStale=true}draw()}
  if(labelsOn&&labelsStale&&!reel&&now-lastMove>260&&!live&&!flowOn&&!navCover()){labelsStale=false;drawLabels();dirty=false;draw()}
  if(labelsOn&&(live||flowOn)&&labelsStale&&!reel&&!anim&&!down){labelsStale=false;drawLabels()}
  requestAnimationFrame(loop)}
requestAnimationFrame(loop);
/* ================= движение и мышечная нагрузка: прототип для плечевого пояса ================= */
const ROLE={A:{n:'Создаёт движение',c:[246,198,62]},S:{n:'Помогает',c:[98,190,122]},T:{n:'Удерживает положение',c:[92,150,232]},C:{n:'Контролирует возврат',c:[178,132,222]},N:{n:'Минимальное участие',c:[158,128,124]}};
const DIFF={up:{n:'Выше – измерено',c:[240,140,50]},mup:{n:'Выше – расчёт по модели',c:[236,110,110]},hyp:{n:'Возможно выше – по позе',c:[224,180,128]},down:{n:'Ниже – измерено',c:[104,190,204]},mdn:{n:'Ниже – расчёт по модели',c:[110,150,220]},hypd:{n:'Возможно ниже – по позе',c:[150,196,196]},same:{n:'Без выявленных изменений',c:[150,154,162]},nd:{n:'Нет данных',c:[86,92,106]}};
const MVTEND=[176,158,146],MVGRAY=[136,82,78];
/* условная шкала напряжения: уровень по роли мышцы и характеру задачи, с поправкой там, где есть измерения */
const LV={A:1,S:.65,T:.45,C:.55},DMOD={up:.2,mup:.2,hyp:.1,down:-.2,mdn:-.2,hypd:-.1},HEAT=[[0,112,112,118],[.2,98,190,122],[.45,244,204,66],[.7,240,140,50],[1,224,58,52]],LVN=[[.3,'низкое'],[.55,'умеренное'],[.8,'высокое'],[9,'максимальное']];
const heat=x=>{if(x<.04)return MVGRAY;for(let i=1;i<HEAT.length;i++)if(x<=HEAT[i][0]){const a=HEAT[i-1],b=HEAT[i],t=(x-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t]}return HEAT[HEAT.length-1].slice(1)};
const lvName=x=>LVN.find(l=>x<l[0])[1];
const LEN_S=[150,112,236],LEN_L=[44,198,188],lenCol=r=>{const d=r-1,t=Math.min(1,Math.max(0,(Math.abs(d)-.04)/.18));if(t<=0)return MVGRAY;const c=d<0?LEN_S:LEN_L;return[MVGRAY[0]+(c[0]-MVGRAY[0])*t,MVGRAY[1]+(c[1]-MVGRAY[1])*t,MVGRAY[2]+(c[2]-MVGRAY[2])*t]},lenName=r=>r<.94?'укорочена':r>1.06?'растянута':'близко к обычной длине';
const MK={
 trapU:{n:'Трапециевидная, верхняя часть',rx:/^Descending part of .*trapezius$/},
 trapM:{n:'Трапециевидная, средняя часть',rx:/^Transverse part of .*trapezius$/},
 trapL:{n:'Трапециевидная, нижняя часть',rx:/^Ascending part of .*trapezius$/},
 lev:{n:'Мышца, поднимающая лопатку',rx:/levator scapulae$/},
 rhom:{n:'Ромбовидные мышцы',rx:/rhomboid (major|minor)$/},
 serr:{n:'Передняя зубчатая',rx:/serratus anterior$/},
 delA:{n:'Дельтовидная, передняя часть',rx:/^Clavicular part of .*deltoid$/},
 delM:{n:'Дельтовидная, средняя часть',rx:/^Acromial part of .*deltoid$/},
 delP:{n:'Дельтовидная, задняя часть',rx:/^Spinal part of .*deltoid$/},
 supra:{n:'Надостная',rx:/supraspinatus$/},
 infra:{n:'Подостная',rx:/infraspinatus/},
 tmin:{n:'Малая круглая',rx:/teres minor$/},
 subsc:{n:'Подлопаточная',rx:/subscapularis$/},
 pecMaj:{n:'Большая грудная',rx:/pectoralis major$/},
 lat:{n:'Широчайшая мышца спины',rx:/^Latissimus dorsi/},
 bic:{n:'Двуглавая мышца плеча',rx:/biceps brachii$/},
 brach:{n:'Плечевая и плечелучевая',rx:/brachialis$|brachioradialis$/},
 tri:{n:'Трёхглавая мышца плеча и локтевая мышца',rx:/triceps brachii$|anconeus$/},
 wext:{n:'Разгибатели запястья и пальцев',rx:/extensor carpi|extensor digitorum$|extensor digiti minimi$|extensor indicis$/},
 wflex:{n:'Сгибатели запястья и пальцев',rx:/flexor carpi|flexor digitorum (superficialis|profundus)|palmaris longus$/},
 scm:{n:'Грудино-ключично-сосцевидная',rx:/sternocleidomastoid$/},
 scal:{n:'Лестничные мышцы',rx:/scalenus (anterior|medius|posterior)$/},
 nkExt:{n:'Разгибатели шеи',rx:/splenius (capitis|cervicis)$|semispinalis (capitis|cervicis)$|longissimus (capitis|cervicis)$|^Multifidus cervicis$|cervical rotator$|interspinales cervicis$|posterior cervical intertransversarii$|iliocostalis cervicis$/,both:true},
 subocc:{n:'Подзатылочные мышцы',rx:/rectus capitis posterior|obliquus capitis/,both:true},
 erT:{n:'Разгибатели спины, грудной отдел',rx:/iliocostalis thoracis$|spinalis thoracis$|semispinalis thoracis$|^Multifidus thoracis$|^Thoracic rotator$|^Spinalis$/,both:true},
 erL:{n:'Разгибатели спины, поясничный отдел',rx:/iliocostalis lumborum$|longissimus thoracis$/,both:true},
 obl:{n:'Косые мышцы живота',rx:/^(External|Internal) abdominal oblique muscle$|^Aponeurosis of (external|internal) abdominal oblique muscle$/,both:true},
 ilio:{n:'Подвздошно-поясничная',rx:/iliacus$|psoas major$/,both:true},
 trunk:{n:'Боковые мышцы туловища',rx:/^(External|Internal) abdominal oblique muscle$|^Quadratus lumborum muscle$|iliocostalis (lumborum|thoracis)$/,both:true}};
const CUFF={infra:'T',tmin:'T',subsc:'T'};
const SRC=[null,
 {t:'Davidson и соавт., 2020. Оценка жёсткости тканей при пальпации.',u:'https://pubmed.ncbi.nlm.nih.gov/31663159/',chk:false},
 {t:'Hunter, 2018. Утомляемость зависит от характера задачи.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6027928/',chk:false},
 {t:'Phadke, Camargo, Ludewig, 2009. Работа мышц лопатки и вращательной манжеты при подъёме руки.',u:'https://pubmed.ncbi.nlm.nih.gov/20411160/',chk:false},
 {t:'Dupuis и соавт., 2021, PLoS ONE. Утомление меняет движения корпуса и плеча при дотягивании: 40 здоровых участников.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8031876/',chk:true},
 {t:'Gonçalves и соавт., 2017, J Phys Ther Sci. Опора под предплечье и активность верхней трапециевидной и передней дельтовидной: 23 студентки.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5462674/',chk:true},
 {t:'Fujitani и соавт., 2021, J Phys Ther Sci. Прямая и сутулая посадка без спинки: активность мышц туловища и таза у здоровых участников.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8012196/',chk:true},
 {t:'Waongenngarm и соавт., 2015, J Phys Ther Sci. Час сидения в трёх позах без опоры: 10 офисных работников, активность мышц и дискомфорт в пояснице.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4540846/',chk:true},
 {t:'Caneiro и соавт., 2010, Manual Therapy. Поза сидя, положение головы и активность мышц шеи и грудного отдела: 20 участников.',u:'https://doi.org/10.1016/j.math.2009.06.002',chk:true},
 {t:'Namwongsa и соавт., 2019, Ergonomics. Угол наклона шеи при наборе текста на смартфоне и активность мышц: 44 участника.',u:'https://doi.org/10.1080/00140139.2019.1661525',chk:true},
 {t:'Hardie и соавт., 2015, J Hum Kinet. Сумка на одном плече при ходьбе: 12 студенток, груз 10 % веса тела.',u:'https://doi.org/10.1515/hukin-2015-0005',chk:true},
 {t:'Pandis, Prinold, Bull, 2015, Clin Biomech. Силы мышц плеча при резких поворотах руля: 8 мужчин, симулятор и расчётная модель.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4577652/',chk:true},
 {t:'Kinali, Kara, Yıldırım, 2016, J Phys Ther Sci. Работа с поднятой рукой: 40 студентов, сгибание плеча 0–135°.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4932089/',chk:true},
 {t:'European Spine Journal, 2026. Сидение на диване со спинкой 30 минут у людей с болью в пояснице и без неё: наклон таза, положение корпуса и активность мышц поясницы.',u:'https://link.springer.com/article/10.1007/s00586-026-10015-1',chk:'сверено по резюме публикации'},
 {t:'Sánchez-Zuriaga, Adams, Dolan, 2010, Spine. Час сидения в согнутом положении и рефлекторное включение разгибателей спины: 15 здоровых участников.',u:'https://pubmed.ncbi.nlm.nih.gov/20147877/',chk:'сверено по резюме публикации'},
 {t:'Callaghan, Dunk, 2002, Clin Biomech. Сутулая посадка и активность грудных и поясничных разгибателей спины.',u:'https://pubmed.ncbi.nlm.nih.gov/12084539/',chk:'сверено по резюме публикации'},
 {t:'Motmans, Tomlow, Vissers, 2006, Ergonomics. Способы ношения школьной сумки и активность мышц туловища: 19 студентов, стоя, груз 15 % веса тела.',u:'https://doi.org/10.1080/00140130500435066',chk:'сверено по резюме публикации'},
 {t:'Youdas и соавт., 2010, J Strength Cond Res. Активность мышц при подтягиваниях прямым и обратным хватом: 25 участников.',u:'https://pubmed.ncbi.nlm.nih.gov/21068680/',chk:'сверено по резюме публикации'},
 {t:'Cogley и соавт., 2005, J Strength Cond Res. Постановка рук при отжиманиях и активность большой грудной и трёхглавой: 40 участников.',u:'https://www.proquest.com/docview/213066347',chk:'сверено по резюме публикации'},
 {t:'Marcolin и соавт., 2015, J Athl Train. Варианты отжиманий и активность 12 мышц плеча, руки и туловища.',u:'https://pubmed.ncbi.nlm.nih.gov/26488636/',chk:'сверено по резюме публикации'},
 {t:'Makhsous и соавт., 2009, BMC Musculoskelet Disord. Сиденье с усиленной опорой под поясницу и разгрузкой седалищных бугров: активность мышц поясницы ниже, чем в обычной посадке.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2654542/',chk:'сверено по резюме публикации'}];
/* позы. Рука: ce,cp,su,el,pl,ir,fx,pr; тело: lean,fwd,hip,knee,nf (наклон головы вперёд),nt (к плечу),np (вынос, см); вторая рука: o:{…} или sym:true */
const P0={};
const SIT={hip:86,knee:86},LAP={el:8,pl:85,fx:62,pr:150,ir:12};
const P_SHELF={ce:11,su:27,el:78,pl:40,fx:10,pr:55},P_SHELF_B={ce:19,su:25,el:69,pl:40,fx:24,pr:55,lean:9,fwd:3};
const P_TOOL={ce:5,su:10,el:38,pl:70,fx:72,pr:95,fc:70};
const S_REST={...SIT,...LAP,o:LAP,lap:1};
const D_A={...SIT,ce:5,su:4,el:24,pl:72,fx:70,pr:150,ir:3,o:LAP},D_B={...SIT,ce:0,su:2,el:30,pl:72,fx:62,pr:150,ir:3,o:LAP};
const D_HIGH={...SIT,ce:16,su:10,el:34,pl:52,fx:96,pr:150,ir:8,o:LAP},D_FAR={...SIT,ce:6,su:10,el:50,pl:78,fx:42,pr:150,ir:3,o:LAP};
const D_KEY={...SIT,ce:5,su:4,el:24,pl:76,fx:84,pr:150,ir:26,sym:true},D_ELB={...SIT,fwd:12,ty0:.9,ty1:1.1,ce:13,su:6,el:46,pl:80,fx:100,pr:150,ir:34,sym:true};
const D_HEAD={...SIT,fwd:15,ty0:1.05,ty1:1.42,np:5,nf:-9,ce:6,su:5,el:24,pl:72,fx:82,pr:150,ir:3,o:LAP};
const U_UP={...SIT,...LAP,sym:true,lap:1},U_SLUMP={...SIT,...LAP,sym:true,lap:1,fwd:24,ty0:1.0,ty1:1.42,np:5,nf:-12},U_LEAN={...SIT,...LAP,sym:true,lap:1,fwd:26,ty0:.9,ty1:1.06,nf:-14},U_BACK={...SIT,...LAP,sym:true,lap:1,fwd:-7,ty0:.9,ty1:1.06},U_REC={...SIT,...LAP,sym:true,lap:1,fwd:-27,ty0:.93,ty1:1.12,nf:24,np:1};
const PH_EYE={...SIT,ce:4,su:14,el:58,pl:92,fx:108,pr:95,ir:22,o:LAP},PH_LOW={...SIT,nf:40,np:3,ce:2,su:2,el:16,pl:88,fx:100,pr:95,ir:24,o:LAP};
const E_HAND={ce:6,su:14,el:56,pl:62,fx:138,pr:60,ir:-10},E_CRAD={ce:24,su:6,nt:26,el:6,pl:80,fx:36,pr:120};
const CAR={hip:76,knee:42},W_TWO={...CAR,ce:4,su:10,el:46,pl:84,fx:40,pr:100,fc:58,sym:true},W_ONE={...CAR,ce:5,su:14,el:58,pl:98,fx:34,pr:140,fc:58,o:LAP},W_FAR={...CAR,ce:6,su:16,el:62,pl:86,fx:14,pr:100,fc:58,sym:true},W_REST={...CAR,...LAP,o:LAP,lap:1};
const B_ON={ce:9,su:3,lean:-4,el:4,pl:60,fx:40,pr:90};
const O_MID={ce:6,su:18,el:64,pl:72,fx:52,pr:90,sym:true,fc:78},O_UP={ce:12,su:36,el:100,pl:68,fx:42,pr:90,sym:true,fc:78};
const lprL=B=>B<=30?B*19.7/30:B<=60?19.7+(B-30)*14.2/30:B<=90?33.9+(B-60)*7.7/30:41.6,
 lprPose=(B,W)=>{const s=B/111,L=lprL(B),P={...W};for(const k in W)if(typeof W[k]==='number'&&k!=='pl')P[k]=W[k]*s;P.fwd=1.105*L;P.pt=-.369*L;P.hg=B-.631*L;return P},
 lprK=(R,W)=>{const K=[[0,R],[.12,R]];for(const B of[6,15,30,45,60,75,90,100,107,111]){const x=B/111;K.push([.12+.26*(.5-Math.sin(Math.asin(1-2*x)/3)),lprPose(B,W)])}K.push([1,lprPose(111,W)]);K.lin=true;return K};
const kf=(R,W,a=.1,b=.3,c=.9)=>[[0,R],[a,R],[b,W],[c,W],[1,R]],hold=(R,W)=>[[0,R],[.12,R],[.38,W],[1,W]];
const nd=o=>Object.fromEntries(Object.keys(o).map(k=>[k,['nd','']]));
const R_LIFT={delA:'A',delM:'A',supra:'A',serr:'S',trapL:'S',trapU:'S',...CUFF},R_HOLD={delA:'A',delM:'A',supra:'A',serr:'T',trapL:'T',trapU:'T',wflex:'S',...CUFF},R_LOWER={delA:'C',delM:'C',supra:'C',serr:'C',trapL:'C',trapU:'C',...CUFF};
const R_TOOL={delA:'A',bic:'A',brach:'A',delM:'S',supra:'S',wflex:'S',trapU:'T',serr:'T',trapL:'T',wext:'T',...CUFF};
const R_SIT={erL:'T',erT:'T',obl:'T.3',ilio:'T.35'},R_MOUSE={delA:'A',trapU:'T',supra:'T',bic:'S',brach:'S',wext:'S',...CUFF,...R_SIT},R_REACH={delA:'A',bic:'A',brach:'A',supra:'S',trapU:'T',serr:'T',...CUFF};
const R_HEAD={nkExt:'T',subocc:'T',trapU:'T',lev:'S'};
const R_WHEEL={delA:'T',supra:'T',infra:'T',trapU:'T',trapM:'T',serr:'T',bic:'S',tri:'S',wflex:'S',delM:'S'};
const R_OVER={delA:'A',delM:'A',supra:'A',serr:'T',trapU:'T',trapL:'T',tri:'S',wext:'S',wflex:'S',...CUFF};
const sitPh=(n,roles,txt)=>[['Исходная поза',.12,R_SIT,'Модель сидит прямо, руки лежат на бёдрах. Позу удерживают разгибатели спины и мышцы живота.'],['Переход в позу',.38,roles,txt],[n,1,roles,txt]];
const deskPh=(reach,work,txt)=>[['Исходное положение',.1,R_SIT,'Модель сидит, руки на бёдрах.'],['Рука выносится к столу',.3,{...R_REACH,...R_SIT},reach],['Работа',.9,work,txt],['Возврат',1,{delA:'C',bic:'C',brach:'C',...R_SIT},'Рука опускается на бедро.']];
const SCN=[
 {id:'shelf',ld:.85,n:'Полка',t:'Достать товар с верхней полки',dur:6,src:[3,4],cam:{y:.04,z:.05,r:.6,rh:.4,az:.5,cmp:2.2},
  q:[{q:'Как высоко стоит товар? Сколько раз за смену вы тянетесь за ним этой рукой?',f:'Много раз за смену тянется выше плеча'},
     {q:'К концу смены вы тянетесь к той же полке всем корпусом или движение остаётся прежним?',f:'К концу смены подключает корпус',e:'Если техника меняется, отметьте возможное перераспределение работы. По движению корпуса нельзя определить, какая мышца утомилась первой.'}],
  lim:'Роли мышц – по обзору [3] и общей анатомии. Вариант «Последние повторения» повторяет наблюдение из исследования [4]: это средние изменения движений в группе после утомляющей нагрузки, а не измерение у вашего клиента. Направление наклона корпуса в модели условное.',
  vars:[
   {n:'Первые повторения',K:[[0,P0],[.08,P0],[.42,P_SHELF],[.62,P_SHELF],[1,P0]],ph:[
     ['Исходное положение',.08,{},'Рука опущена. Мышцы плечевого пояса удерживают лопатку и плечо.'],
     ['Подъём руки',.42,R_LIFT,'Дельтовидная и надостная поднимают руку. Передняя зубчатая и нижняя часть трапециевидной поворачивают лопатку вверх, верхняя часть трапециевидной поднимает ключицу. Вращательная манжета удерживает головку плеча в суставе. Участие верхней трапециевидной здесь ожидаемо. [3]'],
     ['Удержание у полки',.62,R_HOLD,'Те же мышцы работают статически: удерживают руку и лопатку, пока кисть берёт товар.'],
     ['Контролируемое опускание',1,R_LOWER,'Рука опускается под контролем: мышцы, которые её поднимали, уступают весу руки и тормозят движение.']]},
   {n:'Последние повторения',K:[[0,P0],[.08,P0],[.42,P_SHELF_B],[.62,P_SHELF_B],[1,P0]],
    diff:{delA:['up','После утомляющей нагрузки амплитуда сигнала передней дельтовидной была выше, а его частота ниже – так в исследовании подтверждали утомление. [4]'],delM:['nd','Активность измеряли, но изменение в резюме исследования не описано.'],
      trapU:['hyp','Ключица поднималась выше. Активность самой мышцы не измеряли. [4]'],lev:['hyp','Ключица и лопатка поднимались выше. Активность мышцы не измеряли. [4]'],trunk:['hyp','Наклон и поворот корпуса были больше. Какие мышцы это обеспечили, не измеряли. [4]'],
      supra:['nd',''],serr:['nd',''],trapL:['nd',''],infra:['nd',''],tmin:['nd',''],subsc:['nd','']},
    ph:[
     ['Исходное положение',.08,{},'Рука опущена.'],
     ['Подъём руки',.42,{...R_LIFT,lev:'S',trunk:'S'},'Рука достигает той же полки иначе: в плечевом суставе движения меньше, локоть согнут сильнее, ключица поднимается выше, корпус наклоняется. Так двигались участники исследования после утомляющей нагрузки. [4]'],
     ['Удержание у полки',.62,{...R_HOLD,lev:'T',trunk:'T'},'Положение удерживается с участием корпуса. Какая мышца утомилась первой, по движению корпуса сказать нельзя.'],
     ['Контролируемое опускание',1,{...R_LOWER,trunk:'C'},'Рука и корпус возвращаются в исходное положение.']]}]},
 {id:'desk',ld:.42,n:'Стол',t:'Работать за столом сидя',dur:7,src:[5,8],seat:1,cam:{y:-.3,z:.2,r:.78,rh:.52,az:1.0},
  q:[{q:'Когда вы пользуетесь мышью или печатаете, предплечья лежат на столе или остаются на весу?',f:'Предплечья при работе на весу'},
     {q:'Плечи во время работы приподняты? Локти ниже столешницы или на её уровне?',f:'Стол высокий: плечи приподняты'},
     {q:'К концу дня голова оказывается ближе к экрану, чем утром?',f:'Голова выдвигается к экрану'}],
  lim:'Цифры из исследования [5] получены у 23 студенток в заданных позах (сгибание плеча 0–60°), по ним нельзя рассчитать процент компенсации у клиента. Высокий стол и опору на локти с переносом веса корпуса в сверенных источниках не измеряли – это версии по позе. Данные о голове и шее – из исследования поз сидя [8], без работы за компьютером. В варианте «Голова вперёд» на дальней стороне скрыты трапециевидная и ромбовидные мышцы, чтобы были видны разгибатели шеи.',
  vars:[
   {n:'Мышь, предплечье на весу',K:kf(S_REST,D_A),solve:[{t:c=>new THREE.Vector3(c.sg*.245,c.R.el[1]+.05,c.R.gh[2]+.37),k:['el','fx']}],ph:deskPh('Передняя часть дельтовидной выносит руку вперёд, сгибатели локтя поднимают предплечье.',R_MOUSE,'Предплечье на весу: передняя часть дельтовидной удерживает руку, верхняя часть трапециевидной – надплечье. Усилие небольшое, но длится часами.')},
   {n:'Предплечье на опоре',K:kf(S_REST,D_B),solve:[{t:c=>c.H0.clone().add(_v.set(0,-.012,.02)),k:['el','fx']}],
    diff:{delA:['down','С опорой активность снижалась в среднем на 7,8 % от максимальной произвольной. [5]'],trapU:['down','С опорой активность снижалась в среднем на 3,8 % от максимальной – меньше, чем у дельтовидной. [5]'],supra:['nd',''],bic:['nd',''],brach:['nd',''],wext:['nd',''],infra:['nd',''],tmin:['nd',''],subsc:['nd','']},
    ph:deskPh('Рука выносится вперёд и ложится предплечьем на стол.',{delA:'S',trapU:'T',supra:'T',wext:'S',...CUFF,...R_SIT},'Предплечье лежит на столе: часть веса руки принимает опора. В исследовании активность передней дельтовидной и верхней трапециевидной при опоре была ниже во всех проверенных положениях плеча. [5]')},
   {n:'Высокий стол',dy:.07,K:kf(S_REST,D_HIGH),solve:[{t:c=>c.H0.clone().add(_v.set(c.sg*.03,.07,0)),k:['el','fx','pl']}],
    diff:{trapU:['hyp','Чтобы кисть легла на высокую столешницу, надплечье приподнято. Активность мышцы для такой позы в сверенных источниках не измерена.'],lev:['hyp','Лопатка приподнята. Измерений нет.'],delM:['hyp','Локоть отведён в сторону. Измерений нет.'],delA:['nd',''],supra:['nd',''],bic:['nd',''],brach:['nd',''],wext:['nd','']},
    ph:deskPh('Рука поднимается к высокой столешнице: надплечье приподнимается, локоть уходит в сторону.',{...R_MOUSE,lev:'T',delM:'T'},'Столешница выше локтя: надплечье приподнято, локоть отведён. Это версия по позе – измерений активности мышц для неё в сверенных источниках нет.')},
   {n:'Мышь далеко',K:kf(S_REST,D_FAR),solve:[{t:c=>c.H0.clone().add(_v.set(0,.005,.17)),k:['el','fx']}],
    diff:{delA:['up','Без опоры активность росла с увеличением угла сгибания плеча (проверено 0–60°). [5]'],trapU:['up','Без опоры активность росла с увеличением угла сгибания плеча. [5]'],supra:['nd',''],bic:['nd',''],brach:['nd',''],wext:['nd',''],infra:['nd',''],tmin:['nd',''],subsc:['nd','']},
    ph:deskPh('Рука вытягивается к мыши, которая лежит далеко от корпуса.',R_MOUSE,'Рука вытянута вперёд без опоры: чем больше сгибание в плечевом суставе, тем выше была активность передней дельтовидной и верхней трапециевидной. [5]')},
   {n:'Клавиатура, руки на весу',both:1,K:kf(S_REST,D_KEY),solve:[{t:c=>new THREE.Vector3(c.sg*.085,c.H0.y+.004,c.H0.z-.03),k:['el','fx','ir']}],
    diff:nd(R_MOUSE),
    ph:deskPh('Обе руки выносятся к клавиатуре.',R_MOUSE,'Обе руки на весу над клавиатурой: та же статическая работа, но с двух сторон. Сравнения «мышь или клавиатура» в сверенных источниках нет.')},
   {n:'Опора на локти',both:1,K:kf(S_REST,D_ELB),solve:[{b:3,p:'el',t:c=>new THREE.Vector3(c.sg*.225,c.deskY+.032,c.deskZ+.07),k:['el','pl','ce']},{t:c=>new THREE.Vector3(c.sg*.07,c.deskY+.05,c.deskZ+.27),k:['fx','ir']}],
    diff:{delA:['hypd','Предплечья на опоре: в исследовании [5] опора снижала активность. Опору с переносом веса корпуса на локти там не измеряли.'],trapU:['hypd','То же: по данным об опоре под предплечье [5]. При давлении на локти надплечья могут выталкиваться вверх – это не измерено.'],erL:['nd','Корпус наклонён вперёд и частично опирается на руки. Измерений нет.'],erT:['nd',''],supra:['nd',''],bic:['nd',''],brach:['nd',''],wext:['nd','']},
    ph:deskPh('Обе руки ложатся на стол, корпус наклоняется и переносит часть веса на локти.',{delA:'T.2',trapU:'T.2',serr:'T',trapL:'T',pecMin:'T.4',lat:'T.3',...CUFF,...R_SIT},'Обе руки лежат на столе, вес корпуса частично передаётся на локти. Корпус при этом висит между лопатками: его удерживают мышцы, которые опускают и прижимают лопатку, – передняя зубчатая, нижняя часть трапециевидной, малая грудная. Если они расслаблены, надплечья выталкиваются к ушам пассивно. Давление приходится на область локтевого отростка. Измерений для этой позы в сверенных источниках нет.')},
   {n:'Голова вперёд к экрану',hideO:/trapezius$|levator scapulae|rhomboid/,cam:{y:-.3,z:.2,r:.78,rh:.52,az:2.15},K:kf(S_REST,D_HEAD),solve:[{t:c=>c.H0.clone(),k:['el','fx']}],
    diff:{nkExt:['up','В сутулой посадке голова была вынесена вперёд сильнее, а активность разгибателей шеи была выше, чем в прямых посадках. [8]'],erT:['down','Активность разгибателей грудного отдела в сутулой посадке была ниже, чем при выпрямленном грудном отделе. [8]'],subocc:['hyp','Голова вынесена вперёд и запрокинута, чтобы взгляд остался на экране. Активность этих мышц не измеряли.'],trapU:['nd',''],delA:['nd',''],supra:['nd','']},
    ph:deskPh('Рука выносится к мыши, корпус округляется, голова выдвигается к экрану.',{...R_MOUSE,...R_HEAD},'Спина округлена, голова вынесена вперёд. В исследовании поз сидя такая посадка сопровождалась более высокой активностью разгибателей шеи. [8]')}]},
 {id:'sit',ld:.42,n:'Посадка',t:'Сидеть без опоры под поясницей',dur:7,src:[6,7,8,13,14,15,20],seat:1,hide:/Latissimus dorsi|serratus posterior inferior|trapezius$|rhomboid/,cam:{y:-.3,z:.1,r:.78,rh:.48,az:2.25},
  q:[{q:'Вы сидите с опорой на спинку или поясница остаётся без опоры? Спина при этом прямая или округлена?',f:'Подолгу сидит без опоры под поясницей'},
     {q:'Вы часто сидите, наклонившись вперёд к столу или экрану?',f:'Подолгу сидит с наклоном вперёд'},{q:'Вы сидите в кресле, съехав тазом к краю и опираясь на спинку лопатками? Сколько времени подряд?',f:'Подолгу сидит полулёжа, съехав к краю'}],
  lim:'Вариант «Полулёжа»: поворот таза назад модель не показывает – корпус откинут от уровня поясницы, поэтому изгиб поясницы условный. Ощущение напряжения в пояснице в этой позе исследования связывают с положением таза и натяжением пассивных тканей [13, 15], а не с ростом активности мышц; это не исключает защитного напряжения у конкретного клиента – его нужно проверять отдельно. После часа сидения в согнутом положении разгибатели спины включались с задержкой [14]. В исследованиях [6] и [7] участники сидели без спинки. В сутулой посадке активность разгибателей поясницы была ниже, чем в прямой, а не выше: позу при этом удерживают в основном связки и другие пассивные ткани, их нагрузку атлас не показывает. Для посадки со спинкой и опорой под поясницу снижение активности мышц спины описано в [20]. Многораздельных мышц в модели нет, показаны поверхностные разгибатели. Широчайшая, трапециевидная и ромбовидные мышцы в этой сцене скрыты, чтобы разгибатели были видны.',
  vars:[
   {n:'Прямо, без опоры',both:1,K:hold(U_UP,U_UP),ph:sitPh('Прямая посадка',R_SIT,'Спина прямая, поясница без опоры: положение удерживают разгибатели спины, мышцы живота и подвздошно-поясничная мышца.')},
   {n:'Сутуло, без опоры',both:1,K:hold(U_UP,U_SLUMP),
    diff:{erL:['down','В сутулой посадке активность поясничных разгибателей была ниже, чем в прямой [6]; за час сидения – самая низкая из трёх поз [7].'],obl:['down','Активность внутренней и наружной косых мышц в сутулой посадке была ниже. [6]'],ilio:['down','Активность подвздошно-поясничной мышцы в сутулой посадке была ниже. [6]'],erT:['down','Активность разгибателей грудного отдела в сутулой посадке ниже, чем при выпрямленном грудном отделе. [8]'],nkExt:['up','Голова вынесена вперёд сильнее, активность разгибателей шеи выше. [8]']},
    ph:sitPh('Сутулая посадка',{erL:'T.3',erT:'T.3',nkExt:'T',subocc:'T'},'Таз откинут назад, поясница округлена. Мышцы-разгибатели работают меньше, чем в прямой посадке [6, 7]; голова выдвигается вперёд, и разгибатели шеи работают больше [8].')},
   {n:'Наклон вперёд',both:1,K:hold(U_UP,U_LEAN),
    diff:{erL:['up','При наклоне вперёд активность пояснично-грудных разгибателей была выше, чем в прямой и сутулой посадке; дискомфорт в пояснице за час – самый высокий. [7]'],obl:['nd',''],ilio:['nd',''],erT:['nd','']},
    ph:sitPh('Посадка с наклоном вперёд',{erL:'T.8',erT:'T.6',obl:'T.3'},'Корпус наклонён вперёд без опоры: разгибатели спины удерживают его против силы тяжести. В исследовании это была поза с самой высокой активностью мышц поясницы. [7]')},
   {n:'Полулёжа, таз на краю',both:1,rec:1,cam:{y:-.3,z:0,r:.78,rh:.56,az:1.95},K:hold(U_UP,U_REC),solve:[{t:c=>c.lapT.clone(),k:['el','fx']}],
    diff:{erL:['nd','Для этой позы прямого сравнения активности мышц с прямой посадкой в сверенных источниках нет. В сутулой посадке активность поясничных разгибателей оставалась примерно прежней [15]; при сидении на диване боль была связана с наклоном таза назад, а не с активностью мышц [13].'],erT:['down','В сутулой посадке разгибатели грудного отдела расслаблялись. [15]'],scm:['hyp','Корпус откинут, голова удерживается впереди без опоры. Активность не измеряли.'],obl:['nd',''],ilio:['nd','']},
    ph:sitPh('Полулёжа',{erL:'T.3',scm:'T',scal:'T.3',recAbd:'T.3',obl:'T.3'},'Таз у края сиденья, на спинку опираются лопатки, под поясницей пустота. Согнутая поясница держится на связках и дисках – эту нагрузку атлас не показывает. Рост активности мышц поясницы для такой позы в источниках не показан. [13, 15]')},
   {n:'Со спинкой и валиком',both:1,back:1,K:hold(U_UP,U_BACK),diff:{erL:['down','Спинка с опорой под поясницу снижает активность мышц спины и давление в поясничных дисках. [20]'],erT:['hypd','Часть веса корпуса принимает спинка.'],obl:['nd',''],ilio:['nd','']},
    ph:sitPh('Посадка с опорой',{erL:'T.3',erT:'T.3'},'Спина опирается на спинку, под поясницей валик: часть веса корпуса принимает спинка, разгибателям спины работать нужно меньше. [20]')}]},
 {id:'tool',ld:.8,n:'Инструмент',t:'Удерживать инструмент на весу',dur:7,src:[2],cam:{y:-.09,z:.15,r:.46,rh:.37,az:1.15},
  q:[{q:'Сколько времени рука остаётся поднятой без перерыва? Когда появляется тяжесть?',f:'Подолгу держит руку поднятой без перерыва'}],
  lim:'Измерений активности мышц для этих трёх вариантов в прототипе нет, поэтому атлас не расставляет мышцы по скорости утомления. Утомляемость зависит от нагрузки, темпа, длительности, числа повторений и отдыха. [2]',
  vars:[
   {n:'Один подъём',K:[[0,P0],[.1,P0],[.4,P_TOOL],[.6,P_TOOL],[1,P0]],ph:[
     ['Исходное положение',.1,{},'Рука с инструментом опущена.'],
     ['Подъём инструмента',.4,{...R_TOOL,trapU:'S',serr:'S',trapL:'S'},'Передняя часть дельтовидной и сгибатели локтя поднимают инструмент, мышцы лопатки поворачивают её вверх, кисть удерживает хват.'],
     ['Короткое удержание',.6,R_TOOL,'Мышцы работают статически несколько секунд.'],
     ['Опускание',1,{delA:'C',bic:'C',brach:'C',delM:'C',supra:'C',wflex:'S',...CUFF},'Инструмент опускается под контролем тех же мышц.']]},
   {n:'Длительное удержание',K:[[0,P0],[.05,P0],[.18,P_TOOL],[.9,P_TOOL],[1,P0]],diff:nd(R_TOOL),ph:[
     ['Исходное положение',.05,{},'Рука с инструментом опущена.'],
     ['Подъём инструмента',.18,{...R_TOOL,trapU:'S',serr:'S',trapL:'S'},'Инструмент поднят в рабочее положение.'],
     ['Длительное удержание',.9,R_TOOL,'Рука остаётся поднятой без перерыва. Со временем отдельно фиксируют: когда клиент чувствует тяжесть, когда падает сила и когда меняется техника – это разные события. [2]'],
     ['Опускание',1,{delA:'C',bic:'C',brach:'C',delM:'C',supra:'C',wflex:'S',...CUFF},'Инструмент опускается.']]},
   {n:'Серия коротких подъёмов',K:[[0,P0],[.04,P0],[.16,P_TOOL],[.24,P_TOOL],[.36,P0],[.48,P_TOOL],[.56,P_TOOL],[.68,P0],[.8,P_TOOL],[.88,P_TOOL],[1,P0]],diff:nd(R_TOOL),ph:[
     ['Исходное положение',.04,{},'Рука с инструментом опущена.'],
     ['Серия подъёмов и опусканий',1,R_TOOL,'Короткие подъёмы чередуются с опусканием: между повторениями мышцы частично отдыхают. Как это меняет утомление по сравнению с длительным удержанием, зависит от веса, темпа и пауз. [2]']]}]},
 {id:'over',ld:1,n:'Над головой',t:'Работать руками над головой',dur:7,src:[12,2],cam:{y:.1,z:.1,r:.7,rh:.44,az:.75},
  q:[{q:'Сколько времени за смену руки подняты выше плеч? Есть ли паузы, когда руки опущены?',f:'Подолгу работает с руками выше плеч'}],
  lim:'В исследовании [12] измеряли переднюю дельтовидную и мышцы предплечья при сгибании плеча 0–135° у 40 студентов; верхнюю трапециевидную и мышцы лопатки не измеряли. Для длительного удержания измерений в прототипе нет.',
  vars:[
   {n:'Руки на уровне плеч',both:1,ld:.8,K:kf(P0,O_MID,.08,.3,.8),ph:[
     ['Исходное положение',.08,{},'Руки опущены.'],['Подъём рук',.3,{...R_LIFT,tri:'S'},'Дельтовидные и надостные поднимают руки, мышцы лопатки поворачивают её вверх.'],
     ['Работа на уровне плеч',.8,R_OVER,'Руки удерживаются на уровне плеч: дельтовидные и надостные держат вес рук, мышцы лопатки – её положение, кисти удерживают инструмент.'],['Опускание',1,R_LOWER,'Руки опускаются под контролем.']]},
   {n:'Руки над головой',both:1,ceil:1,K:kf(P0,O_UP,.08,.3,.8),
    diff:{delA:['up','Активность передней дельтовидной росла с углом сгибания плеча: при 135° она была примерно вдвое выше, чем при 0°. [12]'],wflex:['same','Активность сгибателей запястья с углом заметно не менялась; сила хвата при этом снижалась. [12]'],wext:['same','Активность разгибателей запястья менялась мало. [12]'],trapU:['nd','В исследовании [12] не измеряли.'],serr:['nd',''],trapL:['nd',''],delM:['nd',''],supra:['nd',''],tri:['nd',''],infra:['nd',''],tmin:['nd',''],subsc:['nd','']},
    ph:[['Исходное положение',.08,{},'Руки опущены.'],['Подъём рук',.3,{...R_LIFT,tri:'S'},'Руки поднимаются выше плеч: лопатка поворачивается вверх сильнее.'],
     ['Работа над головой',.8,R_OVER,'Руки выше плеч. В исследовании активность передней дельтовидной росла с углом подъёма, а сила хвата снижалась. [12]'],['Опускание',1,R_LOWER,'Руки опускаются под контролем.']]},
   {n:'Над головой, длительно',both:1,ceil:1,K:kf(P0,O_UP,.04,.14,.92),diff:nd(R_OVER),
    ph:[['Исходное положение',.04,{},'Руки опущены.'],['Подъём рук',.14,{...R_LIFT,tri:'S'},'Руки подняты в рабочее положение.'],
     ['Длительное удержание',.92,R_OVER,'Руки остаются над головой без перерыва. Когда появляется тяжесть, когда падает сила и когда меняется техника – разные события, их фиксируют отдельно. [2]'],['Опускание',1,R_LOWER,'Руки опускаются.']]}]},
 {id:'phone',ld:.45,n:'Смартфон',t:'Смотреть в телефон, который держат в руке',dur:7,src:[9],seat:1,hideO:/trapezius$|levator scapulae|rhomboid/,cam:{y:-.3,z:.14,r:.78,rh:.48,az:1.95},
  q:[{q:'Сколько часов в день вы смотрите в телефон? Где он при этом – на уровне глаз или у груди и ниже?',f:'Подолгу смотрит в телефон с опущенной головой'}],
  lim:'В исследовании [9] 44 участника набирали текст на смартфоне при разных углах наклона шеи: с ростом угла активность разгибателей шеи росла, а верхней трапециевидной снижалась. Это короткая задача (полторы минуты), а не часы использования. На дальней стороне трапециевидная и ромбовидные мышцы скрыты, чтобы были видны разгибатели шеи.',
  vars:[
   {n:'Телефон на уровне глаз',K:kf(S_REST,PH_EYE,.1,.3,.9),solve:[{t:c=>new THREE.Vector3(c.sg*.045,c.eye.y-.05,c.eye.z+.3),k:['el','fx','pl']}],ph:[
     ['Исходное положение',.1,R_SIT,'Модель сидит, руки на бёдрах.'],['Рука поднимает телефон',.3,{...R_REACH,...R_SIT},'Передняя часть дельтовидной и сгибатели локтя поднимают телефон к лицу.'],
     ['Телефон на уровне глаз',.9,{delA:'T',bic:'T',brach:'T',supra:'T',trapU:'T',wflex:'S',...R_SIT},'Голова прямо, телефон держит поднятая рука: статически работают передняя часть дельтовидной, сгибатели локтя и верхняя часть трапециевидной.'],['Возврат',1,{delA:'C',bic:'C',...R_SIT},'Рука опускается.']]},
   {n:'Голова опущена к телефону',K:kf(S_REST,PH_LOW,.1,.3,.9),solve:[{t:c=>new THREE.Vector3(c.sg*.045,c.R.gh[1]-.17,c.R.gh[2]+.33),k:['el','fx','pl']}],
    diff:{nkExt:['up','С увеличением угла наклона шеи активность разгибателей шеи росла. [9]'],trapU:['down','С увеличением угла наклона шеи активность верхней трапециевидной снижалась. [9]'],subocc:['nd',''],delA:['nd',''],bic:['nd',''],brach:['nd',''],supra:['nd','']},
    ph:[['Исходное положение',.1,R_SIT,'Модель сидит, руки на бёдрах.'],['Рука поднимает телефон',.3,{...R_REACH,...R_SIT},'Телефон поднимается только до груди, голова опускается к нему.'],
     ['Голова опущена',.9,{nkExt:'T',subocc:'T',bic:'T',brach:'T',delA:'S',wflex:'S',...R_SIT},'Телефон у груди, шея согнута и вытянута вперёд: голову удерживают разгибатели шеи. В исследовании их активность росла с углом наклона. [9]'],['Возврат',1,{nkExt:'A',bic:'C',...R_SIT},'Голова и рука возвращаются.']]}]},
 {id:'ear',ld:.55,n:'Телефон у уха',t:'Говорить по телефону',dur:7,src:[],cam:{y:.02,z:.04,r:.42,rh:.34,az:.55},
  q:[{q:'Вы зажимаете телефон между плечом и ухом, чтобы освободить руки? Как часто и надолго?',f:'Зажимает телефон плечом'}],
  lim:'Измерений активности мышц для телефона, зажатого между плечом и ухом, в сверенных источниках нет. Всё, что показано во втором варианте, – версия по позе: надплечье поднято, голова наклонена к нему.',
  vars:[
   {n:'Телефон в руке',K:kf(P0,E_HAND,.1,.3,.9),solve:[{t:c=>c.ear.clone().add(_v.set(c.sg*.045,-.03,.035)),k:['fx','ir','pl']}],ph:[
     ['Исходное положение',.1,{},'Рука опущена.'],['Рука поднимает телефон',.3,R_REACH,'Сгибатели локтя и дельтовидная подносят телефон к уху.'],
     ['Разговор',.9,{bic:'T',brach:'T',delA:'T',delM:'T',supra:'T',trapU:'T',wflex:'S',...CUFF},'Голова прямо, телефон у уха держит рука: статически работают сгибатели локтя, дельтовидная и мышцы, удерживающие лопатку.'],['Возврат',1,{bic:'C',delA:'C'},'Рука опускается.']]},
   {n:'Телефон зажат плечом',K:kf(P0,E_CRAD,.1,.3,.9),
    diff:{trapU:['hyp','Надплечье поднято и удерживается у уха. Активность не измерена.'],lev:['hyp','Лопатка поднята. Активность не измерена.'],scal:['hyp','Голова наклонена к плечу. Активность не измерена.'],scm:['hyp','Голова наклонена к плечу. Активность не измерена.'],nkExt:['nd',''],bic:['nd','Рука свободна.'],delA:['nd','Рука свободна.'],delM:['nd',''],supra:['nd','']},
    ph:[['Исходное положение',.1,{},'Рука опущена.'],['Плечо поднимается к уху',.3,{trapU:'A',lev:'A',scal:'A',scm:'S'},'Надплечье поднимается, голова наклоняется к нему.'],
     ['Телефон зажат',.9,{trapU:'T',lev:'T',scal:'T',scm:'T',nkExt:'S'},'Телефон зажат между плечом и ухом, рука свободна. Позу удерживают мышцы, поднимающие лопатку, и мышцы, наклоняющие голову. Это версия по позе: измерений для неё нет.'],['Возврат',1,{trapU:'C',lev:'C',scal:'C'},'Плечо и голова возвращаются.']]}]},
 {id:'drive',ld:.5,n:'Руль',t:'Вести автомобиль',dur:7,src:[11],seat:2,cam:{y:-.3,z:.26,r:.78,rh:.56,az:1.05},
  q:[{q:'Вы ведёте машину двумя руками или чаще одной? Какой рукой и где она лежит на руле?',f:'Подолгу ведёт одной рукой'},
     {q:'Как далеко сиденье от руля: руки почти выпрямлены или заметно согнуты в локтях?',f:'Сидит далеко от руля, руки почти прямые'}],
  lim:'В исследовании [11] восемь мужчин выполняли резкие повороты руля на симуляторе; силы мышц рассчитаны по модели, а не измерены датчиками. Спокойное удержание руля на прямой дороге там не изучали, поэтому переносить эти цифры на часы за рулём нельзя.',
  vars:[
   {n:'Обе руки на руле',both:1,K:kf(W_REST,W_TWO,.1,.3,.9),solve:[{t:c=>c.rim(70,0),k:['el','fx','pl']}],ph:[
     ['Исходное положение',.1,R_SIT,'Водитель сидит, руки на бёдрах.'],['Руки ложатся на руль',.3,{...R_REACH,...R_SIT},'Передняя часть дельтовидной выносит руки вперёд.'],
     ['Удержание руля',.9,R_WHEEL,'Обе руки на руле: руки удерживают дельтовидные и вращательная манжета, лопатку – трапециевидная и передняя зубчатая.'],['Возврат',1,{delA:'C',...R_SIT},'Руки опускаются.']]},
   {n:'Одна рука на руле',K:kf(W_REST,W_ONE,.1,.3,.9),solve:[{t:c=>c.rim(8,0),k:['el','fx','pl','ir']}],
    diff:{supra:['mdn','При поворотах одной рукой расчётная сила надостной была ниже, чем двумя (около 97 против 128 Н). [11]'],infra:['mdn','Расчётная сила подостной при поворотах одной рукой была ниже. [11]'],bic:['mdn','Расчётная сила длинной головки двуглавой была ниже. [11]'],delM:['same','Достоверных отличий для средней части дельтовидной не найдено. [11]'],trapM:['same','Достоверных отличий для средней части трапециевидной не найдено. [11]'],delA:['nd',''],trapU:['nd',''],serr:['nd',''],tri:['nd',''],wflex:['nd','']},
    ph:[['Исходное положение',.1,R_SIT,'Водитель сидит, руки на бёдрах.'],['Рука ложится на руль',.3,{...R_REACH,...R_SIT},'Одна рука выносится к верхней части руля, вторая остаётся на бедре.'],
     ['Удержание руля одной рукой',.9,R_WHEEL,'Руль держит одна рука. В расчётной модели резких поворотов силы надостной, подостной и двуглавой при этом были ниже, чем при вождении двумя руками. [11]'],['Возврат',1,{delA:'C',...R_SIT},'Рука опускается.']]},
   {n:'Сиденье далеко от руля',both:1,dz:.13,K:kf(W_REST,W_FAR,.1,.3,.9),solve:[{t:c=>c.rim(70,.13),k:['el','fx','pl']}],
    diff:{delM:['mup','Дальняя посадка дала самую высокую расчётную активацию – 71 % для средней части дельтовидной. [11]'],supra:['mup','При посадке ближе к рулю расчётная сила надостной была ниже на 31–45 %; дальняя посадка в целом повышала нагрузку. [11]'],delA:['nd',''],infra:['nd',''],trapU:['nd',''],trapM:['nd',''],serr:['nd',''],bic:['nd',''],tri:['nd',''],wflex:['nd','']},
    ph:[['Исходное положение',.1,R_SIT,'Водитель сидит, руки на бёдрах.'],['Руки тянутся к рулю',.3,{...R_REACH,...R_SIT},'Руль далеко: руки почти выпрямляются.'],
     ['Удержание руля на вытянутых руках',.9,R_WHEEL,'Руки почти прямые. В расчётной модели резких поворотов дальняя посадка повышала силы мышц плеча, а посадка ближе к рулю снижала. [11]'],['Возврат',1,{delA:'C',...R_SIT},'Руки опускаются.']]}]},
 {id:'bag',ld:.6,n:'Сумка',t:'Нести сумку на одном плече',dur:6,src:[10,16],cam:{y:-.14,z:.02,r:.56,rh:.4,az:.4},
  q:[{q:'На каком плече вы носите сумку? Сколько она весит и как долго вы с ней ходите?',f:'Подолгу носит сумку на этом плече'}],
  lim:'В исследовании [10] 12 студенток шли по дорожке с сумкой весом 10 % массы тела: трапециевидная мышца на стороне сумки работала активнее, чем без сумки, на другой стороне отличий не было. Какая часть трапециевидной измерялась, в резюме не уточнено; длительное ношение не изучали.',
  vars:[
   {n:'Без сумки',K:hold(P0,P0),ph:[['Исходная поза',.12,{},'Руки опущены, груза нет.'],['Стойка',.38,{},'Груза нет: мышцы плечевого пояса удерживают лопатку и плечо с минимальным усилием.'],['Стойка без груза',1,{},'Груза нет: мышцы плечевого пояса удерживают лопатку и плечо с минимальным усилием.']]},
   {n:'Сумка на плече',bag:1,K:hold(P0,B_ON),
    diff:{trapU:['up','Трапециевидная мышца на стороне сумки была активнее, чем без сумки. [10]'],lev:['hyp','Надплечье удерживается приподнятым, чтобы ремень не сползал. Активность не измеряли.'],erL:['same','Для ремня на том же плече достоверных отличий разгибателей спины от ходьбы без сумки не найдено [10]. В другом исследовании, стоя и с грузом 15 % веса тела, активность разгибателей спины с сумкой на плече была выше [16] – данные расходятся.'],trunk:['nd','']},
    ph:[['Исходная поза',.12,{},'Руки опущены.'],['Сумка надета',.38,{trapU:'A',lev:'A'},'Ремень ложится на плечо: надплечье приподнимается.'],['Ношение сумки',1,{trapU:'T',lev:'T',trunk:'S',bic:'S'},'Ремень давит на надплечье, его удерживают верхняя часть трапециевидной и мышца, поднимающая лопатку. Корпус слегка отклоняется в другую сторону.']]}]}];
/* ---------- дополнительные сцены: азбука движений, ноша, быт, сон, спорт, профессии, справка ---------- */
const GEN_LIM='Роли мышц – по функциональной анатомии и кинезиологии; там, где есть номер источника, уровень сверен с измерениями. Проверку ролей в декабре 2026 выполнил ИИ-ассистент по литературе, практикующий специалист по биомеханике её не подтверждал.';
const rHold=r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v[0]==='A'?'T1':v[0]==='S'?'T.65':v])),rRet=r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v[0]==='T'?v:'C'+Math.round((v.length>1?+v.slice(1):LV[v[0]])*60)/100]));
const abc=(id,n,t,R,W,roles,txt,grav,o)=>({id,g:'Азбука движений',n,t,dur:5,ld:.75,src:[],q:[],lim:GEN_LIM,cam:{y:-.04,z:.05,r:.5,rh:.42,az:.6},vars:[{n:'Движение',both:o&&o.both,K:kf(R,W,.1,.45,.6),ph:[
  ['Исходное положение',.1,{},'Исходное положение.'],['Движение',.45,roles,txt],['Удержание',.6,rHold(roles),'Конечное положение удерживают те же мышцы.'],
  ['Возврат',1,grav?rRet(roles):{},grav?'Возврат под контролем тех же мышц: они уступают силе тяжести и тормозят движение.':'Возврат в исходное положение: мышцы расслабляются, работают их антагонисты.']]}],...o});
const E90={fx:90,pr:90},HA0={su:22,ce:4,el:62,pl:8},P_PUT={el:44,pl:88,fx:28,pr:90,fc:75},P_PULL={el:-14,pl:88,fx:96,pr:90,fc:75};
const R_CUFFS={supra:'T',infra:'T',tmin:'T',subsc:'T'};
const LIE={hip:34,knee:52},SL_A={...LIE,el:62,pl:92,fx:58,pr:90,o:{el:40,pl:96,fx:52,pr:120}},SL_B={...LIE,nt:-6,ce:10,su:44,el:104,pl:74,fx:128,ir:-20,pr:60,o:{el:40,pl:96,fx:52,pr:120}};
const PR_A={ny:72,el:4,pl:20,fx:6,pr:150,sym:true},PR_B={ny:72,ce:12,su:34,el:86,pl:8,ir:-40,fx:108,pr:150,sym:true};
const BG2={ce:-2,el:3,pl:10,fx:6,pr:100,fc:80,sym:true},BG1={ce:1,lean:-5,el:3,pl:10,fx:6,pr:100,fc:80},CH={ce:6,lean:-7,el:16,pl:58,fx:98,ir:24,pr:120};
const PU_T={el:74,pl:80,fx:4,cp:8,pr:150,sym:true},PU_B={el:50,pl:-38,fx:104,cp:-6,pr:150,sym:true};
const BE_T={knee:86,el:84,pl:80,fx:4,pr:150,cp:6,sym:true},BE_B={knee:86,el:70,pl:-14,fx:98,pr:150,cp:-6,sym:true};
const PL_H={knee:28,ce:18,su:56,el:112,pl:22,fx:6,pr:150,sym:true},PL_T={knee:28,ce:2,su:24,el:40,pl:8,fx:138,pr:150,cp:-8,sym:true};
const SW_R={ce:14,su:54,el:118,pl:72,fx:6,pr:150},SW_P={su:30,el:66,pl:84,fx:62,ir:34,pr:150},SW_E={el:-14,pl:88,fx:14,pr:150},SW_O={ce:6,su:22,el:74,pl:-14,fx:104,pr:150};
const HR_A={ce:8,su:22,el:60,pl:62,fx:92,ir:8,pr:120,sym:true},HR_B={ce:2,su:6,el:22,pl:72,fx:104,ir:8,pr:120,sym:true};
const DN_A={...SIT,fwd:22,nf:26,ny:18,np:2,ce:8,su:8,el:42,pl:70,fx:84,pr:120,sym:true},DN_B={...SIT,fwd:14,nf:20,ny:18,np:2,ce:2,su:4,el:26,pl:72,fx:92,pr:120,sym:true};
const MS_A={fwd:28,ty0:.9,ty1:1.06,nf:-10,ce:2,su:10,el:36,pl:88,fx:4,pr:150,sym:true},MS_H={fwd:14,ty0:.9,ty1:1.06,nf:-4,ce:20,su:16,el:52,pl:80,fx:46,pr:150,sym:true},MS_F={fwd:20,ty0:.9,ty1:1.06,nf:-8,ce:6,su:10,el:30,pl:78,fx:70,pr:150,sym:true};
const D_LAP={...SIT,...LAP,sym:true,lap:1,fwd:12,ty0:1.02,ty1:1.42,nf:30,np:2},W_DOOR={...CAR,ce:8,su:14,el:60,pl:14,fx:74,pr:120,o:W_TWO};
const rootRot=(S,ax,a)=>{S.root.makeTranslation(0,1,0).multiply(ax==='x'?_m.makeRotationX(a):_m.makeRotationZ(a)).multiply(_m2.makeTranslation(0,-1,0))};
const stat=(n,W,roles,txt,o)=>({n,K:hold(W,W),ph:[[n,1,roles,txt]],...o});
SCN.forEach(s=>{s.g={shelf:'Работа',desk:'Работа',sit:'Работа',tool:'Работа',over:'Работа',phone:'Быт',ear:'Быт',drive:'Быт',bag:'Ноша'}[s.id]});
SCN.find(s=>s.id==='bag').vars.push({n:'Рюкзак на двух лямках',pack:1,both:1,K:hold(P0,{ce:2,fwd:3}),
  diff:{trapU:['same','С рюкзаком на двух лямках активность трапециевидной не отличалась от ходьбы без груза и была ниже, чем с сумкой на одном плече. [10]'],erL:['down','С рюкзаком активность разгибателей спины была ниже, чем без груза: груз сзади сам разгибает корпус. [16]'],recAbd:['up','Прямая мышца живота с рюкзаком работала активнее: она удерживает корпус от отклонения назад. [16]'],lev:['nd','']},
  ph:[['Исходная поза',.12,{},'Руки опущены.'],['Рюкзак надет',.38,{trapU:'S',recAbd:'S.5'},'Лямки ложатся на оба надплечья.'],['Ношение рюкзака',1,{trapU:'T',recAbd:'T.5',obl:'T.4',erL:'T.3'},'Груз распределён на оба плеча и тянет корпус назад: его уравновешивают мышцы живота и небольшой наклон вперёд, разгибателям спины работать нужно меньше [16]. Активность трапециевидной не отличалась от ходьбы без груза. [10]']]});
SCN.find(s=>s.id==='desk').vars.push({n:'Ноутбук на коленях',both:1,nodesk:1,laptop:1,hideO:/trapezius$|levator scapulae|rhomboid/,cam:{y:-.3,z:.2,r:.78,rh:.52,az:2.0},K:kf(S_REST,D_LAP),solve:[{t:c=>c.lapT.clone().add(_v.set(-c.sg*.05,.01,.09)),k:['el','fx']}],
  diff:{nkExt:['hyp','Голова опущена к экрану на коленях. Для ноутбука на коленях измерений в сверенных источниках нет; для смартфона активность разгибателей шеи росла с углом наклона. [9]'],erT:['nd',''],delA:['nd',''],trapU:['nd','']},
  ph:deskPh('Руки ложатся на клавиатуру ноутбука, голова опускается к экрану.',{nkExt:'T1',subocc:'T',trapU:'T',wext:'S',...R_SIT},'Ноутбук на коленях: руки лежат на бёдрах, но экран низко – голову удерживают разгибатели шеи. Это версия по позе: измерений для неё в сверенных источниках нет.')});
SCN.find(s=>s.id==='drive').vars.push({n:'Рука на двери',door:1,K:kf(W_REST,W_DOOR,.1,.3,.9),
  diff:nd(R_WHEEL),ph:[['Исходное положение',.1,R_SIT,'Водитель сидит, руки на бёдрах.'],['Рука ложится на дверь',.3,{delM:'A',supra:'S',...R_SIT},'Рука отводится в сторону и ложится на подоконник двери.'],
   ['Рука на двери',.9,{delM:'S',supra:'S',trapU:'T',...R_SIT},'Плечо отведено и лежит на опоре, руль держит вторая рука. Надплечье может оставаться приподнятым. Измерений для этой позы в сверенных источниках нет.'],['Возврат',1,R_SIT,'Рука возвращается.']]});
SCN.push(
 abc('a_flex','Сгибание плеча','Поднять руку вперёд и вверх',P0,{ce:8,su:40,el:104,pl:78},{delA:'A',pecMaj:'S.5',cbr:'S.5',bic:'S.4',serr:'S',trapU:'S',trapL:'S',...R_CUFFS},'Передняя часть дельтовидной поднимает руку вперёд, ей помогают ключичная часть большой грудной, клювовидно-плечевая и двуглавая. Передняя зубчатая и трапециевидная поворачивают лопатку вверх, вращательная манжета удерживает головку плеча.',true,{cam:{y:.06,z:.12,r:.62,rh:.42,az:1.1}}),
 abc('a_abd','Отведение плеча','Поднять руку в сторону и вверх',P0,{ce:8,su:44,el:108,pl:4},{delM:'A',supra:'A.8',delA:'S.5',serr:'S',trapU:'S',trapL:'S',infra:'T',tmin:'T',subsc:'T'},'Средняя часть дельтовидной и надостная отводят руку. Передняя зубчатая и трапециевидная поворачивают лопатку вверх; подостная, малая круглая и подлопаточная прижимают головку плеча к суставной впадине.',true,{cam:{y:.06,z:.05,r:.62,rh:.46,az:.3}}),
 abc('a_ext','Разгибание плеча','Отвести руку назад',P0,{el:-40,pl:90,cp:-6},{lat:'A',delP:'A',tmaj:'S.8',tri:'S.5',rhom:'S',trapM:'S'},'Широчайшая мышца спины и задняя часть дельтовидной отводят руку назад, им помогают большая круглая и длинная головка трёхглавой. Ромбовидные и средняя часть трапециевидной сводят лопатку к позвоночнику.',true,{cam:{y:-.06,z:-.02,r:.5,rh:.42,az:2.2}}),
 abc('a_er','Наружная ротация','Повернуть плечо наружу при согнутом локте',E90,{...E90,ir:-48},{infra:'A',tmin:'A',delP:'S.5',trapM:'T',rhom:'T'},'Подостная и малая круглая поворачивают плечо наружу, задняя часть дельтовидной помогает. Средняя часть трапециевидной и ромбовидные удерживают лопатку.',false,{ld:.5,cam:{y:-.1,z:.02,r:.44,rh:.38,az:2.3}}),
 abc('a_ir','Внутренняя ротация','Повернуть плечо внутрь при согнутом локте',{...E90,ir:-30},{...E90,ir:52,el:8,pl:84},{subsc:'A',pecMaj:'A.7',lat:'S',tmaj:'S',delA:'S.5'},'Подлопаточная поворачивает плечо внутрь, ей помогают большая грудная, широчайшая, большая круглая и передняя часть дельтовидной.',false,{ld:.5,cam:{y:-.1,z:.1,r:.44,rh:.38,az:.5}}),
 abc('a_shrug','Подъём надплечий','Поднять плечи к ушам',P0,{ce:24,sym:true},{trapU:'A',lev:'A',rhom:'S.5'},'Верхняя часть трапециевидной и мышца, поднимающая лопатку, поднимают надплечья. Ромбовидные помогают.',true,{both:1,cam:{y:.02,z:-.02,r:.42,rh:.4,az:2.6}}),
 abc('a_retr','Сведение лопаток','Свести лопатки к позвоночнику',P0,{cp:-14,sym:true},{trapM:'A',rhom:'A',trapL:'S'},'Средняя часть трапециевидной и ромбовидные сводят лопатки, нижняя часть трапециевидной помогает и не даёт им подниматься.',false,{both:1,ld:.6,cam:{y:-.06,z:-.02,r:.44,rh:.42,az:2.7}}),
 abc('a_prot','Разведение лопаток','Вывести плечи вперёд',P0,{cp:15,sym:true},{serr:'A',pecMin:'S',pecMaj:'S.5'},'Передняя зубчатая сдвигает лопатку вперёд по грудной клетке; помогают малая и большая грудные.',false,{both:1,ld:.6,cam:{y:-.06,z:.05,r:.44,rh:.42,az:.9}}),
 {id:'a_hadd',g:'Азбука движений',n:'Рука перед грудью и назад',t:'Привести руку к груди и отвести назад в горизонтальной плоскости',dur:6,ld:.75,src:[],q:[],lim:GEN_LIM,cam:{y:.02,z:.08,r:.5,rh:.46,az:.7},vars:[{n:'Движение',K:[[0,HA0],[.1,HA0],[.42,{su:18,ce:4,el:62,pl:112,cp:10}],[.55,{su:18,ce:4,el:62,pl:112,cp:10}],[.9,{su:22,ce:4,el:62,pl:-22,cp:-10}],[1,HA0]],ph:[
   ['Рука в стороне',.1,{delM:'T1',supra:'T',trapU:'T',...CUFF},'Рука отведена в сторону: её удерживают средняя часть дельтовидной и надостная.'],
   ['Приведение к груди',.42,{pecMaj:'A',delA:'A.8',cbr:'S.5',serr:'S',bic:'S.4',delM:'T',supra:'T'},'Большая грудная и передняя часть дельтовидной ведут руку к груди, клювовидно-плечевая помогает, передняя зубчатая выдвигает лопатку вперёд.'],
   ['Рука перед грудью',.55,{pecMaj:'T.8',delA:'T1',serr:'T',supra:'T'},'Положение удерживают те же мышцы.'],
   ['Отведение назад',.9,{delP:'A',infra:'S',tmin:'S',trapM:'S',rhom:'S',delM:'T',supra:'T'},'Задняя часть дельтовидной отводит руку назад, подостная и малая круглая помогают; средняя часть трапециевидной и ромбовидные сводят лопатку.'],
   ['Возврат',1,{delM:'T1',supra:'T'},'Рука возвращается в сторону.']]}]},
 abc('a_elb','Сгибание локтя','Согнуть и разогнуть руку в локте',P0,{fx:138,pr:90},{bic:'A',brach:'A',wflex:'S.3'},'Двуглавая, плечевая и плечелучевая сгибают локоть.',true,{ld:.5,cam:{y:-.16,z:.1,r:.44,rh:.36,az:1.2}}),
 {id:'bags',g:'Ноша',n:'Пакеты в руках',t:'Нести тяжёлые пакеты в руках',dur:6,ld:.7,src:[],lim:GEN_LIM,cam:{y:-.3,z:.02,r:.7,rh:.44,az:.45},
  q:[{q:'Вы часто носите тяжёлые сумки или пакеты в руках? В одной руке или в обеих, как далеко?',f:'Подолгу носит тяжёлое в руке'}],
  vars:[stat('Без груза',P0,{},'Руки опущены, груза нет.'),
   {n:'Пакеты в обеих руках',both:1,bags:2,K:hold(P0,BG2),diff:{trapU:['hyp','Груз тянет надплечье вниз, мышца удерживает его. Активность не измерена.'],lev:['hyp','То же: удерживает лопатку от опускания.'],wflex:['hyp','Удерживает хват.'],supra:['nd',''],delM:['nd','']},
    ph:[['Исходная поза',.12,{},'Руки опущены.'],['Груз взят',.38,{wflex:'A',trapU:'A.8',lev:'A.8'},'Кисти сжимают ручки, надплечья принимают вес.'],['Ношение',1,{wflex:'T1',trapU:'T.9',lev:'T.8',supra:'T.6',delM:'T.5',bic:'S.4',erL:'T.5'},'Груз тянет руки вниз: хват удерживают сгибатели пальцев, надплечья – верхняя часть трапециевидной и мышца, поднимающая лопатку; надостная и дельтовидная удерживают головку плеча.']]},
   {n:'Пакет в одной руке',bags:1,K:hold(P0,BG1),diff:{trapU:['hyp','Весь груз на одном надплечье. Активность не измерена.'],lev:['hyp',''],trunk:['hyp','Корпус отклоняется в противоположную сторону.'],wflex:['hyp','']},
    ph:[['Исходная поза',.12,{},'Руки опущены.'],['Груз взят',.38,{wflex:'A',trapU:'A.8',lev:'A.8'},'Кисть сжимает ручку.'],['Ношение',1,{wflex:'T1',trapU:'T1',lev:'T.9',supra:'T.6',delM:'T.5',trunk:'T.6',erL:'T.5'},'Груз в одной руке: надплечье этой стороны удерживает весь вес, корпус отклоняется в другую сторону, чтобы сохранить равновесие.']]}]},
 {id:'child',g:'Ноша',n:'Ребёнок на руке',t:'Держать ребёнка на согнутой руке',dur:6,ld:.8,src:[],lim:GEN_LIM,cam:{y:-.16,z:.08,r:.56,rh:.42,az:.6},
  q:[{q:'На какой руке вы обычно носите ребёнка? Сколько он весит и как долго вы его держите?',f:'Подолгу носит ребёнка на этой руке'}],
  vars:[stat('Без груза',P0,{},'Руки опущены, груза нет.'),
   {n:'Ребёнок на руке',child:1,K:hold(P0,CH),diff:{bic:['hyp','Удерживает согнутый локоть под весом. Активность не измерена.'],brach:['hyp',''],trapU:['hyp','Удерживает надплечье.'],trunk:['hyp','Корпус отклонён в противоположную сторону, таз выдвинут под ребёнка.'],delA:['nd',''],erL:['nd','']},
    ph:[['Исходная поза',.12,{},'Руки опущены.'],['Ребёнок на руке',.38,{bic:'A',brach:'A',delA:'A.7',trapU:'A.7'},'Рука сгибается и принимает вес.'],['Ношение',1,{bic:'T1',brach:'T1',delA:'T.7',trapU:'T.8',lev:'T.6',wflex:'T.6',trunk:'T.7',erL:'T.6',...CUFF},'Вес ребёнка лежит на согнутой руке: локоть удерживают двуглавая и плечевая, плечо – дельтовидная и вращательная манжета, надплечье – трапециевидная. Корпус отклоняется в другую сторону.']]}]},
 {id:'mop',g:'Быт',n:'Швабра и пылесос',t:'Мыть пол шваброй или пылесосить',dur:5,ld:.6,src:[],lim:GEN_LIM,cam:{y:-.3,z:.3,r:.8,rh:.52,az:1.1},
  q:[{q:'Вы моете пол или пылесосите одной и той же рукой? Сколько времени подряд?',f:'Подолгу работает шваброй этой рукой'}],
  vars:[{n:'Толчок и тяга',K:[[0,{fwd:14,...P_PULL}],[.45,{fwd:18,cp:8,...P_PUT}],[.55,{fwd:18,cp:8,...P_PUT}],[1,{fwd:14,...P_PULL}]],ph:[
   ['Толчок от себя',.45,{delA:'A',pecMaj:'A.8',tri:'A.8',serr:'S',wflex:'T.6',trapU:'T',erL:'T.7',...CUFF},'Рука толкает рукоятку вперёд: работают передняя часть дельтовидной, большая грудная и трёхглавая, передняя зубчатая выдвигает лопатку. Разгибатели спины удерживают наклон корпуса.'],
   ['Смена направления',.55,{delA:'T.7',wflex:'T.6',erL:'T.7'},'Рука вытянута, движение останавливается.'],
   ['Тяга к себе',1,{lat:'A',delP:'A.8',bic:'A.8',brach:'A.8',rhom:'S',trapM:'S',wflex:'T.6',erL:'T.7'},'Рука тянет рукоятку к себе: работают широчайшая, задняя часть дельтовидной и сгибатели локтя; ромбовидные и средняя часть трапециевидной сводят лопатку.']]}]},
 {id:'sl_side',g:'Сон',n:'Сон на боку',t:'Спать на боку',dur:6,ld:.3,col:'len',lie:1,src:[],cam:{loc:[0,1.22,.05],r:.5,rh:.72,az:.25,pol:1.05},
  rootFn:(S,P,c)=>rootRot(S,'z',-c.sg*Math.PI/2),
  q:[{q:'На каком боку вы обычно засыпаете и просыпаетесь? Где при этом нижняя рука – под головой, под подушкой или перед собой?',f:'Спит на этом боку с рукой под головой'}],
  lim:'Во сне мышцы в основном расслаблены, поэтому сцена открывается в режиме «Длина мышц»: показано, какие мышцы в этой позе часами остаются укороченными или растянутыми. Это расчёт по геометрии модели, а не измерение. Сдавление плеча весом тела и натяжение нервов модель не показывает. Измерений для поз сна в сверенных источниках нет.',
  vars:[stat('Руки перед собой',SL_A,{},'Модель лежит на боку, нижняя рука вытянута перед собой. Вес тела приходится на нижнее плечо.'),
   stat('Рука под головой',SL_B,{},'Нижняя рука поднята и согнута под головой: плечо долго остаётся в положении подъёма и наружного поворота. Цвет показывает, какие мышцы при этом укорочены, а какие растянуты.',{diff:{}})]},
 {id:'sl_prone',g:'Сон',n:'Сон на животе',t:'Спать на животе',dur:6,ld:.3,col:'len',lie:1,src:[],cam:{loc:[0,1.3,0],r:.5,rh:.7,az:1.0,pol:.75},
  rootFn:(S,P,c)=>rootRot(S,'x',Math.PI/2),
  q:[{q:'Вы спите на животе? В какую сторону повёрнута голова и где руки – вдоль тела или под подушкой?',f:'Спит на животе, голова повёрнута в эту сторону'}],
  lim:'Во сне мышцы в основном расслаблены, поэтому сцена открывается в режиме «Длина мышц». Поворот головы распределён по позвонкам по средним долям из измерений. Это расчёт по геометрии модели, измерений для поз сна в сверенных источниках нет.',
  vars:[stat('Руки вдоль тела',PR_A,{},'Модель лежит на животе, голова повёрнута в сторону на всю ночь: мышцы шеи с одной стороны укорочены, с другой растянуты.',{both:1}),
   stat('Руки под подушкой',PR_B,{},'Голова повёрнута в сторону, обе руки подняты и согнуты у головы: плечи долго остаются в положении отведения и наружного поворота.',{both:1,diff:{}})]},
 {id:'pushup',g:'Спорт',n:'Отжимания',t:'Отжиматься от пола',dur:4,ld:1,lie:1,src:[],lim:GEN_LIM+' Кисти в модели могут немного скользить по полу: поза подбирается приближённо.',cam:{loc:[0,1.05,.1],r:.62,rh:.8,az:1.35,pol:1.3},
  rootFn:(S,P,c)=>{const t=c.toe,a=Math.atan2(S.hand.y-t.y,S.hand.z-t.z);S.root.makeRotationX(a).multiply(_m.makeTranslation(-t.x,-t.y,-t.z))},
  q:[{q:'Сколько отжиманий вы делаете за подход и как часто? Где появляется усталость или боль – в груди, плечах, локтях?',f:'Регулярно отжимается'}],
  vars:[{n:'Отжимание',both:1,K:[[0,PU_T],[.08,PU_T],[.45,PU_B],[.55,PU_B],[.92,PU_T],[1,PU_T]],ph:[
   ['Упор лёжа',.08,{tri:'T.8',pecMaj:'T.6',delA:'T.7',serr:'T.8',obl:'T.7',wext:'T.5'},'Руки прямые. Корпус удерживают мышцы живота, лопатку – передняя зубчатая.'],
   ['Опускание',.45,{pecMaj:'C',delA:'C',tri:'C',serr:'T.8',obl:'T.7',...CUFF},'Большая грудная, передняя часть дельтовидной и трёхглавая уступают весу тела и тормозят опускание.'],
   ['Нижняя точка',.55,{pecMaj:'T1',delA:'T1',tri:'T1',serr:'T.8',obl:'T.7',...CUFF},'Те же мышцы удерживают тело у пола; большая грудная растянута.'],
   ['Подъём',.92,{pecMaj:'A',delA:'A',tri:'A',serr:'S',obl:'T.7',...CUFF},'Большая грудная, передняя часть дельтовидной и трёхглавая выталкивают тело вверх, передняя зубчатая разводит лопатки.'],
   ['Упор лёжа',1,{tri:'T.8',pecMaj:'T.6',delA:'T.7',serr:'T.8',obl:'T.7'},'Руки прямые.']]}]},
 {id:'bench',g:'Спорт',n:'Жим лёжа',t:'Жать штангу лёжа',dur:4,ld:1,lie:1,src:[],lim:GEN_LIM,cam:{loc:[0,1.3,.2],r:.6,rh:.62,az:.9,pol:1.2},
  rootFn:(S,P,c)=>rootRot(S,'x',-Math.PI/2),
  q:[{q:'С каким весом и сколько раз вы жмёте? Насколько широко хват и до какой точки опускаете штангу?',f:'Регулярно жмёт лёжа'}],
  vars:[{n:'Жим',both:1,K:[[0,BE_T],[.08,BE_T],[.45,BE_B],[.55,BE_B],[.92,BE_T],[1,BE_T]],ph:[
   ['Штанга на прямых руках',.08,{tri:'T.8',delA:'T.7',pecMaj:'T.6',serr:'T.6',wflex:'T.6'},'Руки прямые, штанга над грудью.'],
   ['Опускание к груди',.45,{pecMaj:'C',delA:'C',tri:'C',lat:'T.5',trapM:'T.6',rhom:'T.6',...CUFF},'Большая грудная, передняя часть дельтовидной и трёхглавая тормозят штангу; лопатки сведены и прижаты к скамье.'],
   ['Штанга у груди',.55,{pecMaj:'T1',delA:'T1',tri:'T.8',trapM:'T.6',rhom:'T.6',...CUFF},'Нижняя точка: большая грудная растянута и удерживает вес.'],
   ['Жим',.92,{pecMaj:'A',delA:'A',tri:'A',serr:'S',...CUFF},'Большая грудная и передняя часть дельтовидной сводят плечи, трёхглавая разгибает локти.'],
   ['Штанга на прямых руках',1,{tri:'T.8',delA:'T.7',pecMaj:'T.6',serr:'T.6'},'Руки прямые.']]}]},
 {id:'pullup',g:'Спорт',n:'Подтягивания',t:'Подтягиваться на перекладине',dur:5,ld:1,lie:1,src:[],lim:GEN_LIM,cam:{loc:[0,1.5,0],r:.9,rh:.5,az:2.6,pol:1.45},
  rootFn:(S,P,c)=>S.root.makeTranslation(0,2.2-S.hand.y,-S.hand.z),
  q:[{q:'Сколько раз вы подтягиваетесь и каким хватом? Опускаетесь до полного виса?',f:'Регулярно подтягивается'}],
  vars:[{n:'Подтягивание',both:1,K:[[0,PL_H],[.1,PL_H],[.45,PL_T],[.55,PL_T],[.92,PL_H],[1,PL_H]],ph:[
   ['Вис',.1,{wflex:'T1',lat:'T.5',trapL:'T.5',bic:'T.3'},'Тело висит на прямых руках: хват удерживают сгибатели пальцев, широчайшая растянута.'],
   ['Подъём',.45,{lat:'A',bic:'A',brach:'A',trapL:'S',rhom:'S',trapM:'S',delP:'S',pecMaj:'S.5',wflex:'T1',infra:'T',tmin:'T'},'Широчайшая приводит плечи к корпусу, двуглавая и плечевая сгибают локти; нижняя часть трапециевидной и ромбовидные опускают и сводят лопатки.'],
   ['Верхняя точка',.55,{lat:'T1',bic:'T1',brach:'T1',trapL:'T.7',rhom:'T.7',trapM:'T.7',wflex:'T1'},'Те же мышцы удерживают тело у перекладины.'],
   ['Опускание',.92,{lat:'C',bic:'C',brach:'C',trapL:'C',rhom:'C',wflex:'T1'},'Мышцы уступают весу тела и тормозят опускание.'],
   ['Вис',1,{wflex:'T1',lat:'T.5',trapL:'T.5'},'Вис на прямых руках.']]}]},
 {id:'swim',g:'Спорт',n:'Плавание кролем',t:'Плыть кролем на груди',dur:4,ld:.9,lie:1,src:[],lim:GEN_LIM+' Цикл гребка упрощён до четырёх положений; поворот корпуса и головы на вдох не показан.',cam:{loc:[0,1.25,.05],r:.6,rh:.9,az:1.2,pol:.8},
  rootFn:(S,P,c)=>rootRot(S,'x',Math.PI/2),
  q:[{q:'Сколько вы плаваете за тренировку и каким стилем? На какую сторону дышите?',f:'Регулярно плавает кролем'}],
  vars:[{n:'Цикл гребка',K:[[0,{...SW_R,o:SW_E}],[.25,{...SW_P,o:SW_O}],[.5,{...SW_E,o:SW_R}],[.75,{...SW_O,o:SW_P}],[1,{...SW_R,o:SW_E}]],ph:[
   ['Захват воды',.25,{lat:'A',pecMaj:'A',subsc:'S',serr:'T.7',wflex:'T.6',tri:'S.4',supra:'T'},'Рука вытянута вперёд и начинает гребок: широчайшая и большая грудная тянут её вниз и назад, подлопаточная поворачивает плечо внутрь.'],
   ['Гребок и отталкивание',.5,{lat:'A',pecMaj:'A.7',tri:'A',subsc:'S',delP:'S',serr:'T.6',wflex:'T.6'},'Рука проходит под телом к бедру: широчайшая продолжает тянуть, трёхглавая разгибает локоть.'],
   ['Выход руки из воды',.75,{delM:'A',delP:'A',supra:'S',trapU:'S',trapM:'S',rhom:'S',infra:'S',tmin:'S'},'Локоть поднимается над водой: работают средняя и задняя части дельтовидной и надостная, лопатку поднимают и сводят трапециевидная и ромбовидные.'],
   ['Пронос вперёд',1,{delA:'A',delM:'A.8',supra:'S',serr:'S',trapU:'S',infra:'S',tmin:'S'},'Рука проносится вперёд над водой: передняя зубчатая выдвигает лопатку, подостная и малая круглая поворачивают плечо наружу.']]}]},
 {id:'hair',g:'Профессии',n:'Парикмахер',t:'Стричь клиента',dur:6,ld:.8,src:[12],lim:GEN_LIM+' Про угол подъёма: в исследовании [12] активность передней дельтовидной росла с углом сгибания плеча, но задача там была другой.',cam:{y:-.04,z:.12,r:.54,rh:.42,az:.9},
  q:[{q:'На какой высоте голова клиента относительно ваших плеч? Сколько часов в день локти подняты?',f:'Подолгу работает с поднятыми локтями'}],
  vars:[{n:'Руки на уровне плеч',both:1,ball:1,K:kf(P0,HR_A,.08,.25,.9),ph:[['Исходное положение',.08,{},'Руки опущены.'],['Руки поднимаются',.25,{delA:'A',delM:'A',supra:'S',serr:'S',trapU:'S',bic:'S.5'},'Дельтовидные поднимают руки к голове клиента.'],
     ['Работа',.9,{delA:'T1',delM:'T1',supra:'T.8',trapU:'T.8',serr:'T.6',bic:'T.5',wflex:'S.5',wext:'S.5',...CUFF},'Локти подняты и разведены без опоры: вес рук удерживают дельтовидные и надостная, надплечья – верхняя часть трапециевидной.'],['Опускание',1,{delA:'C',delM:'C'},'Руки опускаются.']]},
   {n:'Клиент ниже, локти у корпуса',both:1,ball:1,K:kf(P0,HR_B,.08,.25,.9),diff:{delA:['hypd','Плечо поднято меньше. Измерений для этой работы нет; в исследовании с другой задачей активность росла с углом подъёма. [12]'],delM:['hypd','Локоть ближе к корпусу.'],supra:['hypd',''],trapU:['hypd',''],bic:['nd','']},
    ph:[['Исходное положение',.08,{},'Руки опущены.'],['Руки поднимаются',.25,{bic:'A',brach:'A',delA:'S'},'Сгибаются локти, плечи почти не поднимаются.'],
     ['Работа',.9,{bic:'T.8',brach:'T.8',delA:'T.6',trapU:'T.5',supra:'T.5',wflex:'S.5',wext:'S.5',...CUFF},'Кресло поднято так, что голова клиента на уровне локтей мастера: плечи опущены, работают в основном сгибатели локтя.'],['Опускание',1,{bic:'C',brach:'C'},'Руки опускаются.']]}]},
 {id:'dent',g:'Профессии',n:'Стоматолог',t:'Работать над пациентом сидя',dur:6,ld:.65,seat:1,src:[5,9],hideO:/trapezius$|levator scapulae|rhomboid/,lim:GEN_LIM+' Про опору предплечий – по исследованию [5], про наклон головы – по [9]; обе работы выполнены для других задач.',cam:{y:-.3,z:.22,r:.78,rh:.52,az:1.9},
  q:[{q:'Вы работаете сидя или стоя? Голова наклонена и повёрнута в одну и ту же сторону? Есть ли опора для предплечий?',f:'Подолгу работает с наклоном и поворотом головы'}],
  vars:[{n:'Наклон без опоры рук',both:1,ball:2,K:kf(S_REST,DN_A,.08,.25,.9),ph:[['Исходное положение',.08,R_SIT,'Сидит прямо, руки на бёдрах.'],['Наклон к пациенту',.25,{...R_REACH,nkExt:'S',erL:'S',erT:'S'},'Корпус и голова наклоняются, руки выносятся вперёд.'],
     ['Работа',.9,{nkExt:'T1',subocc:'T.7',erT:'T.8',erL:'T.9',trapU:'T.8',delA:'T.8',supra:'T.6',wflex:'S.5',wext:'S.5',obl:'S',ilio:'S'},'Корпус наклонён, голова опущена и повёрнута, руки на весу: голову удерживают разгибатели шеи, корпус – разгибатели спины, руки – дельтовидная и трапециевидная.'],['Возврат',1,{erL:'A',nkExt:'A'},'Корпус и голова выпрямляются.']]},
   {n:'С опорой предплечий',both:1,ball:2,K:kf(S_REST,DN_B,.08,.25,.9),diff:{delA:['hypd','Предплечья на опоре: в исследовании с другой задачей опора снижала активность. [5]'],trapU:['hypd','То же. [5]'],nkExt:['hypd','Наклон головы меньше; активность разгибателей шеи росла с углом наклона. [9]'],erL:['nd',''],erT:['nd','']},
    ph:[['Исходное положение',.08,R_SIT,'Сидит прямо, руки на бёдрах.'],['Наклон к пациенту',.25,{...R_REACH,nkExt:'S',erL:'S'},'Наклон меньше, локти ближе к корпусу.'],
     ['Работа',.9,{nkExt:'T.8',subocc:'T.6',erT:'T.6',erL:'T.7',trapU:'T.5',delA:'T.5',supra:'T.4',wflex:'S.5',wext:'S.5',obl:'S'},'Пациент расположен выше и ближе, предплечья опираются: наклон корпуса и головы меньше.'],['Возврат',1,{erL:'A',nkExt:'A'},'Корпус и голова выпрямляются.']]}]},
 {id:'mass',g:'Профессии',n:'Массажист за столом',t:'Работать за массажным столом',dur:6,ld:.8,src:[],lim:GEN_LIM,cam:{y:-.3,z:.3,r:.8,rh:.52,az:1.15},
  q:[{q:'На какой высоте ваш стол относительно опущенной руки – у костяшек кулака, выше или ниже? Давите весом корпуса или силой рук?',f:'Работает за слишком высоким столом'}],
  vars:[{n:'Прямые руки, вес корпуса',both:1,table:1,K:kf(P0,MS_A,.08,.28,.9),ph:[['Исходное положение',.08,{},'Стоит прямо.'],['Наклон к столу',.28,{erL:'C',erT:'C',delA:'A.6',tri:'A.6'},'Корпус наклоняется от тазобедренных суставов, руки ставятся на стол.'],
     ['Давление',.9,{tri:'T.5',pecMaj:'T.6',serr:'T.8',delA:'T.6',lat:'T.5',erL:'T.5',erT:'T.4',gmax:'T.4',ham:'T.4',wflex:'T.5',wext:'T.3',recAbd:'T.4',obl:'T.5'},'Руки прямые, давление создаёт вес корпуса: он передаётся через выпрямленные локти, лопатку прижимает передняя зубчатая. Чем больше веса лежит на руках, тем меньше работы у разгибателей спины; наклон от тазобедренных суставов держат ягодичные и мышцы задней поверхности бедра. Кисть разогнута под весом, её удерживают сгибатели запястья.'],['Возврат',1,{erL:'A',erT:'A'},'Корпус выпрямляется.']]},
   {n:'Высокий стол',both:1,table:1,K:kf(P0,MS_H,.08,.28,.9),diff:{trapU:['hyp','Надплечья подняты, чтобы руки легли на высокий стол. Активность не измерена.'],lev:['hyp',''],delA:['hyp','Руки согнуты и подняты: давить весом корпуса труднее.'],bic:['hyp',''],erL:['hypd','Наклон корпуса меньше.']},
    ph:[['Исходное положение',.08,{},'Стоит прямо.'],['Руки на стол',.28,{delA:'A',trapU:'A.7',lev:'A.7',bic:'S'},'Плечи поднимаются, локти сгибаются.'],
     ['Давление',.9,{trapU:'T.9',lev:'T.8',delA:'T.9',tri:'T.8',pecMaj:'T.8',serr:'T.7',bic:'T.5',erL:'T.6',wflex:'T.5',wext:'T.3'},'Стол высокий: плечи подняты, локти согнуты, давление создают мышцы рук и плечевого пояса, а не вес корпуса.'],['Возврат',1,{delA:'C'},'Руки опускаются.']]},
   {n:'Согнутые руки',both:1,table:1,K:kf(P0,MS_F,.08,.28,.9),diff:{tri:['hyp','Локти согнуты: трёхглавая удерживает их под нагрузкой. Активность не измерена.'],pecMaj:['hyp',''],delA:['hyp',''],erL:['nd','']},
    ph:[['Исходное положение',.08,{},'Стоит прямо.'],['Наклон к столу',.28,{erL:'C',delA:'A.6',tri:'A.6'},'Корпус наклоняется, руки ставятся на стол согнутыми.'],
     ['Давление',.9,{tri:'T1',pecMaj:'T.9',delA:'T.9',serr:'T.8',erL:'T.6',erT:'T.5',wflex:'T.5',wext:'T.3'},'Локти согнуты: давление удерживают трёхглавая, большая грудная и дельтовидная.'],['Возврат',1,{erL:'A'},'Корпус выпрямляется.']]}]},
 {id:'free',kind:'free',g:'Справка',n:'Конструктор позы',t:'Собрать позу клиента ползунками',dur:6,ld:1,src:[],q:[],cam:{y:-.1,z:.08,r:.62,rh:.44,az:.7},
  lim:'В конструкторе цвет – оценка по силе тяжести: чем дальше рука, голова или корпус вынесены от опоры, тем выше уровень. Опора (стол, спинка), груз в руке, скорость и привычка в расчёт не входят. Это ориентир для разговора с клиентом, а не измерение.',
  vars:[{n:'Своя поза',ph:[['Своя поза',1,{},'Двигайте ползунки, чтобы повторить позу клиента. Цвет показывает оценку нагрузки по силе тяжести, в режиме «Длина мышц» – укороченные и растянутые мышцы.']]}]},
 {id:'gaps',kind:'gaps',g:'Справка',n:'Узкие места',t:'Где могут сдавливаться нервы и сосуды руки',dur:6,ld:1,src:[],q:[],cam:{y:0,z:0,r:.2,rh:.2,az:.5},
  lim:'Описание – по общей анатомии. Положение рук и надплечий, при котором пространство уменьшается, указано как известная закономерность, без ссылки на отдельное исследование. Онемение, слабость или изменение цвета руки – повод направить клиента к врачу, а не усиливать давление.',
  vars:[
   {n:'Между лестничными мышцами',rx:/^(Left|Right) scalenus (anterior|medius)$|(Superior|Middle|Inferior) trunk of brachial plexus$|Roots of brachial plexus|subclavian artery$|first rib$/i,hide:/sternocleidomastoid|trapezius$|platysma|omohyoid|sternohyoid|sternothyroid|levator scapulae/i,az:.75,
    ph:[['Между лестничными мышцами',1,{},'Стволы плечевого сплетения и подключичная артерия выходят из шеи между передней и средней лестничными мышцами, над первым ребром. Подключичная вена проходит впереди передней лестничной. Грудино-ключично-сосцевидная и трапециевидная скрыты.']]},
   {n:'Под ключицей',rx:/^(Left|Right) clavicle$|first rib$|subclavius$|subclavian (artery|vein)$|division of (superior|middle|inferior) trunk/i,hide:/sternocleidomastoid|trapezius$|platysma|pectoralis major$|deltoid$/i,az:.5,
    ph:[['Под ключицей',1,{},'Между ключицей и первым ребром проходят подключичные артерия и вена и пучки плечевого сплетения. Это пространство уменьшается, когда надплечье опущено и отведено назад – например под тяжёлой лямкой или рюкзаком.']]},
   {n:'Под малой грудной',rx:/pectoralis minor$|axillary (artery|vein)$|cord of brachial plexus$|^(Left|Right) scapula$/i,hide:/pectoralis major$|deltoid$|platysma/i,az:.6,
    ph:[['Под малой грудной мышцей',1,{},'Под сухожилием малой грудной мышцы у клювовидного отростка лопатки проходят пучки плечевого сплетения и подмышечные сосуды. Пространство уменьшается, когда рука поднята над головой, – например во сне с рукой под головой или при работе над головой. Большая грудная и дельтовидная скрыты.']]}]});
const FREE=[['el','Рука: назад ↔ подъём',-60,165],['pl','В сторону ↔ вперёд',-20,120],['ir','Поворот плеча',-60,100],['fx','Локоть',0,145],['ce','Надплечье вверх',0,25],['cp','Лопатка ↔',-15,15],['nf','Голова вниз',-20,45],['np','Голова вперёд',0,6],['nt','Наклон головы',-30,30],['ny','Поворот головы',-70,70],['hg','Наклон от бёдер',0,90],['fwd','Спина: прогиб ↔ сгиб',-25,45],['pt','Таз: назад ↔ вперёд',-20,20],['lean','Корпус вбок',-25,25],['tw','Поворот корпуса',-45,45],['pr','Поворот предплечья',0,180],['wf','Кисть: разгиб. ↔ сгиб.',-70,80],['wd','Кисть: к большому ↔ к мизинцу',-20,35],['fc','Пальцы: сжатие',0,100],['hip','Нога: бедро вперёд',-20,120],['knee','Нога: колено (сидя – разгиб. ↔ сгиб.)',-86,140],['hab','Нога: отведение',-25,50],['hro','Нога: поворот бедра',-45,75],['ank','Стопа: на себя ↔ от себя',-25,45],['br','Вдох: грудь (100 – полный вдох)',-34,100],['bb','Вдох: живот',-38,100]];
const PALP={
 trapU:'Валик между шеей и акромионом. Захватывается пальцами над ключицей и остью лопатки; волокна идут от затылка и шейных остистых отростков к наружной трети ключицы. Лежит поверхностно, под ней – мышца, поднимающая лопатку, и надостная.',
 trapM:'Между остью лопатки и остистыми отростками верхних грудных позвонков, волокна почти горизонтальны. Поверхностная; под ней ромбовидные.',
 trapL:'Треугольник от остистых отростков нижних грудных позвонков к внутреннему концу ости лопатки. Напрягается, когда лопатку тянут вниз и к позвоночнику.',
 lev:'От верхнего угла лопатки к поперечным отросткам верхних шейных позвонков. Нижний конец прощупывается у верхнего угла лопатки под трапециевидной, верхний – сбоку шеи позади грудино-ключично-сосцевидной.',
 rhom:'Между внутренним краем лопатки и остистыми отростками от седьмого шейного до пятого грудного, под средней частью трапециевидной. Волокна идут косо вниз к лопатке.',
 serr:'Зубцы на боковой поверхности рёбер ниже подмышки, между широчайшей и большой грудной. Основная часть лежит под лопаткой и недоступна.',
 delA:'От наружной трети ключицы к дельтовидной бугристости на середине наружной поверхности плеча. Лежит поверхностно, спереди граничит с большой грудной.',
 delM:'От акромиона к дельтовидной бугристости. Образует округлость плеча, лежит поверхностно.',
 delP:'От ости лопатки к дельтовидной бугристости. Лежит поверхностно, под ней подостная и малая круглая.',
 supra:'В надостной ямке над остью лопатки, под верхней частью трапециевидной. Сухожилие уходит под акромион к большому бугорку плечевой кости.',
 infra:'В подостной ямке ниже ости лопатки. Большая часть доступна между задней частью дельтовидной, трапециевидной и широчайшей.',
 tmin:'Узкий тяж вдоль наружного края лопатки над большой круглой, идёт к большому бугорку плечевой кости.',
 subsc:'На передней поверхности лопатки, обращённой к рёбрам. Доступен только край – в подмышечной впадине перед наружным краем лопатки.',
 pecMaj:'Передняя стенка подмышечной впадины. Ключичная часть – под ключицей, грудино-рёберная – от грудины; сходятся к гребню большого бугорка плеча.',
 lat:'Задняя стенка подмышечной впадины; широкий пласт от поясницы и нижних грудных позвонков к плечевой кости.',
 bic:'Передняя поверхность плеча. Сухожилие – в локтевом сгибе, длинная головка – в борозде между бугорками плечевой кости.',
 brach:'Плечевая лежит под двуглавой в нижней половине плеча и прощупывается по её краям. Плечелучевая – наружный валик предплечья у локтя.',
 tri:'Задняя поверхность плеча; общее сухожилие идёт к локтевому отростку.',
 wext:'Тыльно-наружная поверхность предплечья, начало – у наружного надмыщелка плеча.',
 wflex:'Ладонно-внутренняя поверхность предплечья, начало – у внутреннего надмыщелка плеча.',
 scm:'Косой тяж от сосцевидного отростка за ухом к грудине и внутренней трети ключицы; хорошо виден при повороте головы в противоположную сторону.',
 scal:'Сбоку шеи позади грудино-ключично-сосцевидной, над ключицей; идут от поперечных отростков шейных позвонков к первому и второму рёбрам. Между передней и средней выходят плечевое сплетение и подключичная артерия – давить здесь нужно осторожно.',
 nkExt:'Задняя поверхность шеи по сторонам от остистых отростков, под трапециевидной: ременные и полуостистые мышцы.',
 subocc:'Глубоко под затылочной костью, между затылком и вторым шейным позвонком; прощупываются только через лежащие сверху мышцы.',
 erT:'Продольные валики по сторонам от остистых отростков грудного отдела, под трапециевидной и ромбовидными.',
 erL:'Продольные валики по сторонам от остистых отростков поясницы, под плотной пояснично-грудной фасцией.',
 obl:'Боковая стенка живота между нижними рёбрами и гребнем подвздошной кости.',
 ilio:'Глубокая мышца: большая поясничная лежит у позвоночника за органами живота, подвздошная – во внутренней ямке таза. Для пальпации почти недоступна.'};
/* ---------- упражнения: полный состав мышц и варианты с ошибками техники ---------- */
Object.assign(MK,{
 recAbd:{n:'Прямая мышца живота',rx:/^Rectus abdominis muscle$|^Tendinous intersections of rectus abdominis$|^Pyramidalis muscle$/,both:true},
 trAbd:{n:'Поперечная мышца живота',rx:/^Transversus abdominis muscle$|^Aponeurosis of transversus abdominis muscle$/,both:true},
 gmax:{n:'Большая ягодичная',rx:/gluteus maximus$/,both:true},
 gmed:{n:'Средняя ягодичная',rx:/gluteus medius$/,both:true},
 quad:{n:'Четырёхглавая мышца бедра',rx:/rectus femoris$|vastus (lateralis|medialis|intermedius)$/,both:true},
 ham:{n:'Задняя группа мышц бедра',rx:/biceps femoris$|semitendinosus$|semimembranosus$/,both:true},
 calf:{n:'Икроножная, камбаловидная и подошвенная',rx:/gastrocnemius$|soleus$|plantaris$/,both:true},
 tibA:{n:'Передняя большеберцовая',rx:/tibialis anterior$/,both:true},
 pecMin:{n:'Малая грудная и подключичная',rx:/pectoralis minor$|subclavius$/},
 tmaj:{n:'Большая круглая',rx:/teres major$/},
 cbr:{n:'Клювовидно-плечевая',rx:/coracobrachialis$/}});
Object.assign(PALP,{
 recAbd:'Две продольные ленты по сторонам от белой линии живота, от мечевидного отростка и рёбер до лобка. Лежит поверхностно, под апоневрозами косых мышц.',
 trAbd:'Самый глубокий слой боковой стенки живота, под косыми мышцами. Отдельно не прощупывается.',
 gmax:'Основной объём ягодицы: от крестца и гребня подвздошной кости к бедренной кости и широкой фасции.',
 gmed:'На наружной поверхности таза ниже гребня подвздошной кости, выше и кнаружи от большой ягодичной; задняя часть прикрыта ею.',
 quad:'Передняя и боковые поверхности бедра; общее сухожилие идёт через надколенник к бугристости большеберцовой кости.',
 ham:'Задняя поверхность бедра от седалищного бугра; сухожилия ограничивают подколенную ямку с двух сторон.',
 calf:'Задняя поверхность голени; обе мышцы сходятся в ахиллово сухожилие.',
 tibA:'Передне-наружная поверхность голени сразу кнаружи от гребня большеберцовой кости.',
 pecMin:'Под большой грудной: от третьего – пятого рёбер к клювовидному отростку лопатки. Прощупывается через большую грудную ниже ключицы, кнутри от плеча. Под ней проходят сосуды и нервы руки – давить нужно осторожно.',
 tmaj:'От нижнего угла лопатки к плечевой кости, ниже малой круглой; вместе с широчайшей образует заднюю стенку подмышечной впадины.',
 cbr:'Узкая мышца на внутренней поверхности плеча от клювовидного отростка, рядом с короткой головкой двуглавой.'});
{const drop=new Set(['pushup','bench','pullup','swim']);for(let i=SCN.length-1;i>=0;i--)if(drop.has(SCN[i].id))SCN.splice(i,1)}
const X_LIM=GEN_LIM+' Варианты с ошибками показывают позу и версию того, как меняется работа мышц; измерений за ними нет. Риск травмы атлас не оценивает.';
const X_CORE={recAbd:'T.8',obl:'T.7',trAbd:'T.6',gmax:'T.5',quad:'T.6',ilio:'T.4',erL:'T.3',tibA:'T.3',nkExt:'T.4'},X_CUFF={supra:'T',infra:'T',tmin:'T',subsc:'T'};
const proneRoot=(pt,h)=>(S,P,c)=>{const sd=mv.side,R=M.rig[sd],mz=R.mt?Math.max(R.mt[1],R.mt[3])-.004:R.ank[2]+.1,t=legPoint(sd,[R.kn[0],M.min[1]+.014,mz],S),q=pt(S,c),dy=q.y-t.y,dz=q.z-t.z,a=Math.atan2(dy,dz)-Math.asin(Math.max(-.9,Math.min(.9,(h-.016)/Math.hypot(dy,dz))));S.root.makeTranslation(0,.016,0).multiply(_m.makeRotationX(a)).multiply(_m2.makeTranslation(-t.x,-t.y,-t.z));
  /* пальцы стоп разгибаются настолько, чтобы лечь на пол */
  const A=legPoint(sd,[R.ank[0],M.min[1],R.ank[2]-.05],S,false,true).applyMatrix4(S.root),B=legPoint(sd,[R.ank[0],M.min[1],R.ank[2]+.04],S,false,true).applyMatrix4(S.root),te=Math.max(0,Math.min(1.5,Math.atan2(A.y-B.y,B.z-A.z)));S.toe.set(te,te)};
const cycK=(T,B)=>[[0,T],[.08,T],[.45,B],[.55,B],[.92,T],[1,T]];
const SAG={fwd:-15,ty0:.95,ty1:1.25,nf:-10},PIKE={hip:27,nf:14};
/* отжимания */
const PUT={el:63,pl:75,fx:4,cp:8,pr:150,wf:-78,sym:true},PUB={el:50,pl:-38,fx:104,cp:-6,pr:150,wf:-78,sym:true},PUBF={el:74,pl:-4,fx:100,cp:-6,ce:6,pr:150,wf:-78,sym:true},PUBH={el:62,pl:30,fx:52,cp:2,pr:150,wf:-78,sym:true};
const puPh=(n,o)=>{const e=o||{},m=r=>({...r,...(e.add||{})}),t=(s)=>e.txt?e.txt:s;return[
  ['Упор лёжа',.08,m({tri:'T.6',pecMaj:'T.6',delA:'T.7',serr:'T.9',pecMin:'T.5',wext:'T.3',wflex:'T.5',trapL:'T.4',...X_CUFF,...X_CORE}),t('Руки прямые. Передняя зубчатая разводит лопатки и прижимает их к рёбрам; мышцы живота, ягодицы и четырёхглавые держат тело прямой линией.')],
  ['Опускание',.45,m({pecMaj:'C.65',delA:'C.65',tri:'C.65',cbr:'C.4',serr:'T.8',trapM:'T.4',rhom:'T.4',trapL:'T.5',lat:'T.4',bic:'T.3',wext:'T.3',wflex:'T.5',...X_CUFF,...X_CORE}),t('Большая грудная, передняя часть дельтовидной и трёхглавая уступают весу тела и тормозят опускание; лопатки сходятся под контролем передней зубчатой, которая работает на удлинение.')],
  ['Нижняя точка',.55,m({pecMaj:'T1',delA:'T1',tri:'T1',cbr:'T.6',serr:'T.8',trapM:'T.4',rhom:'T.4',lat:'T.4',wext:'T.3',wflex:'T.5',...X_CUFF,...X_CORE}),t('Тело у пола: большая грудная растянута и удерживает вес вместе с дельтовидной и трёхглавой.')],
  ['Подъём',.92,m({pecMaj:'A',delA:'A',tri:'A',cbr:'S.6',serr:'S.9',pecMin:'S.5',wext:'T.3',wflex:'T.5',...X_CUFF,...X_CORE}),t('Большая грудная и передняя часть дельтовидной сводят плечи, трёхглавая разгибает локти, передняя зубчатая в конце разводит лопатки.')],
  ['Упор лёжа',1,m({tri:'T.6',pecMaj:'T.6',delA:'T.7',serr:'T.9',pecMin:'T.5',...X_CUFF,...X_CORE}),t('Руки прямые.')]]};
/* планка */
const PKW={el:78,pl:84,fx:92,ir:8,cp:8,pr:150,sym:true},R_PLANK={recAbd:'T1',obl:'T.9',trAbd:'T.8',serr:'T.8',pecMin:'T.5',delA:'T.6',pecMaj:'T.5',tri:'T.3',lat:'T.4',trapL:'T.5',gmax:'T.6',quad:'T.7',ilio:'T.5',erL:'T.3',tibA:'T.3',nkExt:'T.4',...X_CUFF};
const plank=(n,W,roles,txt,o)=>({n,both:1,K:hold(W,W),ph:[[n,1,roles,txt]],...o});
/* жим лёжа */
const BET={knee:86,el:84,pl:80,fx:4,pr:150,cp:-4,fc:88,wf:-8,sym:true},BEB={knee:86,el:68,pl:-22,fx:100,pr:150,cp:-8,fc:88,wf:-8,sym:true},BEBF={knee:86,el:84,pl:-2,fx:96,pr:150,cp:-6,ce:5,fc:88,wf:-8,sym:true};
const bePh=o=>{const e=o||{},m=r=>({...r,...(e.add||{})}),t=s=>e.txt?e.txt:s,ST={trapM:'T.6',rhom:'T.6',trapL:'T.5',lat:'T.5',erL:'T.4',gmax:'T.4',quad:'T.3',wflex:'T.7',wext:'T.5',...X_CUFF};return[
  ['Штанга на прямых руках',.08,m({tri:'T.8',delA:'T.7',pecMaj:'T.6',serr:'T.5',...ST}),t('Руки прямые, штанга над грудью. Лопатки сведены и опущены, ноги упираются в пол.')],
  ['Опускание к груди',.45,m({pecMaj:'C.65',delA:'C.65',tri:'C.6',cbr:'C.4',bic:'T.3',...ST}),t('Большая грудная, передняя часть дельтовидной и трёхглавая тормозят штангу; сведённые лопатки удерживают трапециевидная и ромбовидные.')],
  ['Штанга у груди',.55,m({pecMaj:'T1',delA:'T1',tri:'T.8',cbr:'T.6',...ST}),t('Нижняя точка: большая грудная растянута и удерживает вес, локти под углом около 45° к корпусу.')],
  ['Жим',.92,m({pecMaj:'A',delA:'A',tri:'A',cbr:'S.6',serr:'S.5',...ST}),t('Большая грудная и передняя часть дельтовидной сводят плечи, трёхглавая разгибает локти.')],
  ['Штанга на прямых руках',1,m({tri:'T.8',delA:'T.7',pecMaj:'T.6',serr:'T.5',...ST}),t('Руки прямые.')]]};
/* подтягивания */
const PLH={knee:28,ce:18,su:56,el:112,pl:22,fx:6,pr:150,fc:92,sym:true},PLT={knee:28,ce:2,su:24,el:40,pl:8,fx:138,pr:150,cp:-8,fc:92,sym:true},PLTS={knee:28,ce:22,su:30,el:54,pl:14,fx:132,pr:150,cp:6,fc:92,sym:true},PLTC={knee:28,ce:10,su:28,el:52,pl:10,fx:126,pr:150,cp:-2,nf:-32,np:3,fc:92,sym:true},PLTH={knee:28,ce:10,su:40,el:76,pl:16,fx:92,pr:150,cp:-4,fc:92,sym:true};
const plPh=o=>{const e=o||{},m=r=>({...r,...(e.add||{})}),t=s=>e.txt?e.txt:s,ST={wflex:'T1',recAbd:'T.5',obl:'T.4',erL:'T.4',tmin:'T',subsc:'T'};return[
  ['Вис',.1,m({lat:'T.5',trapL:'T.5',bic:'T.3',infra:'T',...ST}),t('Тело висит на прямых руках: хват удерживают сгибатели пальцев, широчайшая растянута, нижняя часть трапециевидной не даёт плечам подняться к ушам.')],
  ['Подъём',.45,m({lat:'A',tmaj:'A',bic:'A',brach:'A',trapL:'S',rhom:'S',trapM:'S',delP:'S',pecMaj:'S.5',pecMin:'S.4',tri:'S.3',infra:'S.7',...ST}),t('Широчайшая и большая круглая приводят плечи к корпусу, двуглавая и плечевая сгибают локти; нижняя часть трапециевидной и ромбовидные опускают и сводят лопатки. Подостная удерживает головку плеча и в измерениях работала на высоком уровне. [17]')],
  ['Верхняя точка',.55,m({lat:'T1',tmaj:'T.9',bic:'T1',brach:'T1',trapL:'T.7',rhom:'T.7',trapM:'T.7',delP:'T.6',infra:'T.7',...ST}),t('Подбородок над перекладиной: те же мышцы удерживают тело, лопатки опущены и сведены.')],
  ['Опускание',.92,m({lat:'C.65',tmaj:'C.6',bic:'C.65',brach:'C.65',trapL:'C.4',rhom:'C.4',infra:'T',...ST}),t('Мышцы уступают весу тела и тормозят опускание до полного виса.')],
  ['Вис',1,m({lat:'T.5',trapL:'T.5',infra:'T',...ST}),t('Вис на прямых руках.')]]};
/* кроль */
const SWR={ce:14,su:54,el:118,pl:72,fx:6,pr:150},SWP={su:30,el:66,pl:84,fx:62,ir:34,pr:150},SWE={el:-14,pl:88,fx:14,pr:150},SWO={ce:6,su:22,el:74,pl:-14,fx:104,pr:150},SWRX={ce:14,su:54,el:118,pl:104,ir:22,fx:6,pr:150},SWPD={su:26,el:52,pl:84,fx:16,ir:0,pr:150};
const swK=(R,P)=>[[0,{...R,o:SWE}],[.25,{...P,o:SWO}],[.5,{...SWE,o:SWR}],[.75,{...SWO,o:SWP}],[1,{...R,o:SWE}]];
const swPh=o=>{const e=o||{},m=r=>({...r,...(e.add||{})}),t=s=>e.txt?e.txt:s,ST={recAbd:'T.5',obl:'T.5',erL:'T.5',gmax:'S.5',ham:'S.4',quad:'S.5',ilio:'S.4',nkExt:'T.4'};return[
  ['Захват воды',.25,m({lat:'A',tmaj:'A.8',pecMaj:'A',subsc:'S',serr:'T.7',wflex:'T.6',tri:'S.4',supra:'T',...ST}),t('Рука вытянута вперёд и начинает гребок: широчайшая, большая круглая и большая грудная тянут её вниз и назад, подлопаточная поворачивает плечо внутрь. Корпус держат мышцы живота и спины, ноги работают от бедра.')],
  ['Гребок и отталкивание',.5,m({lat:'A',tmaj:'A.8',pecMaj:'A.7',tri:'A',subsc:'S',delP:'S',serr:'T.6',wflex:'T.6',...ST}),t('Рука проходит под телом к бедру: широчайшая продолжает тянуть, трёхглавая разгибает локоть.')],
  ['Выход руки из воды',.75,m({delM:'A',delP:'A',supra:'S',trapU:'S',trapM:'S',rhom:'S',infra:'S',tmin:'S',...ST}),t('Локоть поднимается над водой: работают средняя и задняя части дельтовидной и надостная, лопатку поднимают и сводят трапециевидная и ромбовидные.')],
  ['Пронос вперёд',1,m({delA:'A',delM:'A.8',supra:'S',serr:'S',trapU:'S',infra:'S',tmin:'S',...ST}),t('Рука проносится вперёд над водой: передняя зубчатая выдвигает лопатку, подостная и малая круглая поворачивают плечо наружу.')]]};
SCN.push(
 {id:'pushup',g:'Спорт',n:'Отжимания',t:'Отжиматься от пола',dur:4,ld:1,lie:1,src:[18,19],lim:X_LIM+'',cam:{loc:[0,1.05,.1],r:.62,rh:.8,az:1.35,pol:1.3,cmp:1.25},
  rootFn:proneRoot(S=>S.hand,.022),
  q:[{q:'Сколько отжиманий вы делаете за подход и как часто? Где появляется усталость или боль – в груди, плечах, локтях, пояснице?',f:'Регулярно отжимается'},{q:'К концу подхода таз провисает или уходит вверх? Локти расходятся в стороны?',f:'К концу подхода техника отжиманий меняется'}],
  vars:[
   {n:'Правильно',both:1,K:cycK(PUT,PUB),ph:puPh()},
   {n:'Ошибка: провис в пояснице',both:1,K:cycK({...PUT,...SAG},{...PUB,...SAG}),
    diff:{recAbd:['hypd','Таз провис: мышцы живота не удерживают тело прямой линией.'],obl:['hypd',''],trAbd:['hypd',''],gmax:['hypd',''],erL:['nd','Поясница прогибается под действием силы тяжести: её удерживают суставы и связки, а не мышцы. Рост активности разгибателей спины для этой ошибки не показан; нагрузку на пассивные ткани атлас не отображает.'],pecMaj:['nd',''],tri:['nd','']},
    ph:puPh(0,{add:{recAbd:'T.4',obl:'T.4',trAbd:'T.3',gmax:'T.2',erL:'T.3'},txt:'Ошибка: таз провисает, поясница прогнута. Мышцы живота и ягодицы не держат прямую линию, корпус висит на суставах и связках поясницы. Руки работают как при правильном отжимании.'})},
   {n:'Ошибка: таз вверх',both:1,K:cycK({...PUT,...PIKE},{...PUBH,...PIKE}),
    diff:{recAbd:['hypd','Тело сложено в тазобедренных суставах: держать прямую линию не нужно.'],obl:['hypd',''],gmax:['hypd',''],delA:['hyp','Вес смещается на плечи.'],pecMaj:['hypd','Грудь опускается меньше.'],ilio:['hyp','']},
    ph:puPh(0,{add:{recAbd:'T.4',obl:'T.3',gmax:'T.2',ilio:'T.7',delA:'T1'},txt:'Ошибка: таз поднят, тело сложено «домиком». Нагрузка на мышцы живота меньше, вес смещается на плечи, грудь опускается не полностью.'})},
   {n:'Ошибка: локти в стороны',both:1,hw:.4,hd:.1,K:cycK({...PUT,el:72,pl:52},PUBF),
    diff:{pecMaj:['nd','Большая грудная растянута сильнее, но выше ли её активность – данных нет. Измерения есть для ширины постановки рук: при узкой постановке большая грудная и трёхглавая работали активнее, чем при широкой. [18, 19]'],delA:['hyp','Передняя часть дельтовидной в невыгодном положении.'],tri:['hypd','Трёхглавая участвует меньше: при широкой постановке рук её активность была ниже [18, 19]; для разведённых локтей отдельно не измеряли.'],trapU:['hyp','Надплечья поднимаются к ушам.'],supra:['hyp','Плечо отведено и повёрнуто внутрь под нагрузкой.']},
    ph:puPh(0,{add:{trapU:'T.6'},txt:'Ошибка: локти разведены в стороны под прямым углом к корпусу, надплечья поднимаются. Большая грудная и передняя часть дельтовидной работают в растянутом положении, трёхглавая помогает меньше.'})},
   {n:'Ошибка: неполная амплитуда',both:1,K:cycK(PUT,PUBH),
    diff:{pecMaj:['hypd','Грудь не опускается к полу: большая грудная не доходит до растянутого положения.'],delA:['hypd',''],tri:['same','Трёхглавая работает в привычном диапазоне.'],serr:['nd','']},
    ph:puPh(0,{txt:'Ошибка: движение обрывается на половине, грудь не доходит до пола. Мышцы работают в коротком диапазоне, большая грудная не растягивается.'})}]},
 {id:'plank',g:'Спорт',n:'Планка',t:'Стоять в планке на предплечьях',dur:6,ld:.85,lie:1,src:[],lim:X_LIM,cam:{loc:[0,1.05,.08],r:.62,rh:.8,az:1.35,pol:1.3,cmp:1.25},
  rootFn:proneRoot((S,c)=>posePoint(mv.side,3,c.R.el,S),.045),
  q:[{q:'Сколько времени вы стоите в планке? Где чувствуете работу – в животе, плечах или пояснице?',f:'Регулярно делает планку'},{q:'К концу подхода поясница прогибается или таз поднимается?',f:'К концу планки поза меняется'}],
  vars:[
   plank('Правильно',PKW,R_PLANK,'Опора на предплечья и носки, тело – прямая линия. Мышцы живота не дают пояснице прогнуться, передняя зубчатая разводит лопатки, ягодицы и четырёхглавые держат таз и колени.'),
   plank('Ошибка: провис в пояснице',{...PKW,...SAG},{...R_PLANK,recAbd:'T.4',obl:'T.4',trAbd:'T.3',gmax:'T.2',erL:'T.3'},'Ошибка: таз провисает, поясница прогнута. Мышцы живота и ягодицы выключаются, корпус висит на суставах и связках поясницы и на плечах.',
    {diff:{recAbd:['hypd','Таз провис: мышцы живота не удерживают прямую линию.'],obl:['hypd',''],trAbd:['hypd',''],gmax:['hypd',''],erL:['nd','Поясница прогибается под действием силы тяжести: её удерживают суставы и связки, а не мышцы. Рост активности разгибателей спины для этой ошибки не показан; нагрузку на пассивные ткани атлас не отображает.'],serr:['nd','']}}),
   plank('Ошибка: таз вверх',{...PKW,...PIKE},{...R_PLANK,recAbd:'T.4',obl:'T.3',gmax:'T.2',ilio:'T.7',delA:'T.9'},'Ошибка: таз поднят выше линии плеч и пяток. Мышцам живота легче, вес смещается на плечи.',
    {diff:{recAbd:['hypd','Тело сложено в тазобедренных суставах.'],obl:['hypd',''],gmax:['hypd',''],delA:['hyp','Вес смещается на плечи.'],ilio:['hyp','']}}),
   plank('Ошибка: провал между лопаток',{...PKW,cp:-12,ce:14,nf:10},{...R_PLANK,serr:'T.2',pecMin:'T.2',trapL:'T.2',trapU:'T.2',lev:'T.2',rhom:'T.2'},'Ошибка: грудная клетка провисает между лопатками, лопатки сведены, плечи оказываются у ушей. Передняя зубчатая не удерживает лопатки, тело висит на связках плечевого пояса. Надплечья подняты пассивно – весом корпуса, а не работой мышц.',
    {diff:{serr:['hypd','Лопатки сведены: передняя зубчатая не удерживает их разведёнными.'],pecMin:['hypd',''],trapL:['hypd','Не удерживает лопатку опущенной.'],trapU:['nd','Верхняя часть трапециевидной укорочена, но не нагружена: надплечья подняты весом корпуса. Измерений нет.'],lev:['nd','То же: укорочена, но не нагружена.'],recAbd:['nd','']}}),
   plank('Ошибка: голова опущена',{...PKW,nf:38,np:2},{...R_PLANK,nkExt:'T.8',subocc:'T.4'},'Ошибка: голова свисает вниз. Разгибатели шеи растянуты и удерживают голову в невыгодном положении; остальное тело работает как в правильной планке.',
    {diff:{nkExt:['hyp','Голова опущена и висит на разгибателях шеи.'],recAbd:['same',''],serr:['same','']}})]},
 {id:'bench',g:'Спорт',n:'Жим лёжа',t:'Жать штангу лёжа',dur:4,ld:1,lie:1,src:[],lim:X_LIM,cam:{loc:[0,1.3,.2],r:.6,rh:.62,az:.9,pol:1.2,cmp:1.3},
  rootFn:(S,P,c)=>rootRot(S,'x',-Math.PI/2),
  q:[{q:'С каким весом и сколько раз вы жмёте? Насколько широко хват и до какой точки опускаете штангу?',f:'Регулярно жмёт лёжа'},{q:'Локти при опускании идут в стороны? Лопатки остаются сведёнными?',f:'Жмёт с разведёнными локтями или без сведения лопаток'}],
  vars:[
   {n:'Правильно',both:1,pole:[.66,-.58,-.48],K:cycK(BET,BEB),ph:bePh()},
   {n:'Ошибка: локти в стороны',both:1,pole:[.95,-.05,-.3],K:cycK(BET,BEBF),
    diff:{pecMaj:['hyp','Плечи отведены под прямым углом: большая грудная растянута сильнее.'],delA:['hyp',''],supra:['hyp','Плечо отведено и нагружено в крайнем положении.'],tri:['hypd',''],lat:['hypd','Широчайшая не помогает удерживать плечи.']},
    ph:bePh({txt:'Ошибка: локти разведены под прямым углом к корпусу, штанга опускается к верху груди. Большая грудная и передняя часть дельтовидной работают в растянутом положении, широчайшая и трёхглавая помогают меньше.'})},
   {n:'Ошибка: плечи вперёд',both:1,pole:[.66,-.58,-.48],K:cycK({...BET,cp:12,ce:6},{...BEB,cp:6,ce:6}),
    diff:{trapM:['hypd','Лопатки не сведены и не прижаты к скамье.'],rhom:['hypd',''],trapL:['hypd',''],delA:['hyp','Плечи выдвинуты вперёд: передняя часть дельтовидной берёт больше работы.'],pecMin:['hyp','Малая грудная тянет лопатку вперёд.'],pecMaj:['hypd','Грудь работает в укороченном положении.']},
    ph:bePh({add:{trapM:'T.2',rhom:'T.2',trapL:'T.2',pecMin:'T.7',serr:'T.7'},txt:'Ошибка: лопатки не сведены, плечи выдвинуты вперёд и отрываются от скамьи. Опора для плеч теряется, нагрузка смещается с груди на переднюю часть дельтовидной.'})},
   {n:'Ошибка: кисти заломлены',both:1,pole:[.66,-.58,-.48],keepW:1,K:cycK({...BET,wf:-48},{...BEB,wf:-48}),
    diff:{wflex:['hyp','Кисть разогнута под весом: сгибатели запястья растянуты и удерживают штангу от скатывания.'],wext:['hypd',''],pecMaj:['same',''],tri:['same','']},
    ph:bePh({add:{wflex:'T1'},txt:'Ошибка: кисти заломлены назад, штанга лежит на пальцах, а не над предплечьем. Вес проходит мимо оси лучезапястного сустава, сгибатели запястья работают в растянутом положении.'})}]},
 {id:'pullup',g:'Спорт',n:'Подтягивания',t:'Подтягиваться на перекладине',dur:5,ld:1,lie:1,src:[17],lim:X_LIM+' Уровни в варианте «Правильно» сверены с измерениями [17]: выше всего работали широчайшая и двуглавая, затем подостная, нижняя часть трапециевидной и большая грудная, ниже – разгибатели спины и наружная косая.',cam:{loc:[0,1.5,0],r:.9,rh:.5,az:2.6,pol:1.45,cmp:1.7},
  rootFn:(S,P,c)=>S.root.makeTranslation(0,2.2-S.hand.y,-S.hand.z),
  q:[{q:'Сколько раз вы подтягиваетесь и каким хватом? Опускаетесь до полного виса?',f:'Регулярно подтягивается'},{q:'В верхней точке плечи поднимаются к ушам? Тянетесь подбородком к перекладине?',f:'Подтягивается с поднятыми плечами или вытянутой шеей'}],
  vars:[
   {n:'Правильно',both:1,K:[[0,PLH],[.1,PLH],[.45,PLT],[.55,PLT],[.92,PLH],[1,PLH]],ph:plPh()},
   {n:'Ошибка: плечи к ушам',both:1,K:[[0,PLH],[.1,PLH],[.45,PLTS],[.55,PLTS],[.92,PLH],[1,PLH]],
    diff:{trapL:['hypd','Лопатки не опускаются и не сводятся.'],rhom:['hypd',''],lat:['hypd','Широчайшая работает в неполном диапазоне.'],trapU:['nd','В висе надплечья подняты к ушам весом тела: верхняя часть трапециевидной при этом укорочена, но не нагружена. Измерений нет.'],lev:['nd','То же: укорочена, но не нагружена.'],bic:['hyp','Подъём выполняется в основном сгибателями локтя.'],brach:['hyp','']},
    ph:plPh({add:{trapU:'T.2',lev:'T.2',trapL:'T.2',rhom:'T.3'},txt:'Ошибка: плечи остаются у ушей, лопатки не опущены. Это не работа мышц, поднимающих лопатку, а недостаток работы тех, что её опускают: тело вытягивают в основном сгибатели локтя, широчайшая и нижняя часть трапециевидной работают слабее, плечевой сустав висит на капсуле и связках.'})},
   {n:'Ошибка: тянется подбородком',both:1,K:[[0,PLH],[.1,PLH],[.45,PLTC],[.55,PLTC],[.92,PLH],[1,PLH]],
    diff:{nkExt:['hyp','Голова запрокинута, шея вытянута к перекладине.'],subocc:['hyp',''],scm:['hyp',''],lat:['nd','Тело поднято ниже; меняется ли работа широчайшей – данных нет.'],trapL:['nd','']},
    ph:plPh({add:{nkExt:'T.8',subocc:'T.7',scm:'T.5'},txt:'Ошибка: тело не дотянуто, подбородок выводится над перекладиной за счёт запрокинутой головы и вытянутой шеи. Работу добирают мышцы шеи вместо мышц спины.'})},
   {n:'Ошибка: неполная амплитуда',both:1,K:[[0,PLTH],[.1,PLTH],[.45,PLT],[.55,PLT],[.92,PLTH],[1,PLTH]],
    diff:{lat:['hypd','Широчайшая не доходит до растянутого положения в висе.'],tmaj:['hypd',''],trapL:['nd',''],bic:['same','']},
    ph:plPh({txt:'Ошибка: руки внизу не выпрямляются, полного виса нет. Широчайшая и большая круглая работают в коротком диапазоне, без растянутого положения.'})}]},
 {id:'swim',g:'Спорт',n:'Плавание кролем',t:'Плыть кролем на груди',dur:4,ld:.9,lie:1,src:[],lim:X_LIM+' Цикл гребка упрощён до четырёх положений; поворот корпуса и головы на вдох и работа ног не показаны.',cam:{loc:[0,1.25,.05],r:.6,rh:.9,az:1.2,pol:.8,cmp:1.2},
  rootFn:(S,P,c)=>rootRot(S,'x',Math.PI/2),
  q:[{q:'Сколько вы плаваете за тренировку и каким стилем? На какую сторону дышите?',f:'Регулярно плавает кролем'},{q:'Рука входит в воду перед плечом или заходит за середину головы?',f:'Рука при входе в воду пересекает среднюю линию'}],
  vars:[
   {n:'Правильно',K:swK(SWR,SWP),ph:swPh()},
   {n:'Ошибка: рука за среднюю линию',K:swK(SWRX,SWP),
    diff:{supra:['hyp','Плечо приведено и повёрнуто внутрь в поднятом положении.'],subsc:['hyp',''],serr:['hyp',''],lat:['nd',''],pecMaj:['nd','']},
    ph:swPh({txt:'Ошибка: при входе в воду кисть пересекает среднюю линию тела. Плечо оказывается приведённым и повёрнутым внутрь в поднятом положении – в каждом гребке.'})},
   {n:'Ошибка: провал локтя',K:swK(SWR,SWPD),
    diff:{lat:['hypd','Локоть опущен, рука идёт прямой: тяга широчайшей передаётся хуже.'],tmaj:['hypd',''],pecMaj:['hypd',''],subsc:['hypd',''],delA:['hyp','Прямая рука давит на воду вниз.']},
    ph:swPh({txt:'Ошибка: в начале гребка локоть проваливается ниже кисти, рука давит на воду вниз, а не назад. Широчайшая и большая грудная работают менее выгодно.'})}]});
/*MOVE5-BEGIN*/
/* ---------- поясничный отдел: мышцы ---------- */
Object.assign(MK,{
 ql:{n:'Квадратная мышца поясницы',rx:/^Quadratus lumborum muscle$/},
 lumbD:{n:'Глубокие короткие мышцы поясницы',rx:/interspinales lumborum$|lumbar intertransversarius$|^Multifidus lumborum$|lumbar rotator$/,both:true},
 pir:{n:'Грушевидная',rx:/piriformis$/},
 gmin:{n:'Малая ягодичная',rx:/gluteus minimus$/},
 tfl:{n:'Напрягатель широкой фасции',rx:/tensor fasciae latae$/},
 addH:{n:'Приводящие мышцы бедра',rx:/adductor (magnus|longus|brevis|minimus)$|pectineus$|gracilis$/},
 rotH:{n:'Глубокие вращатели бедра',rx:/gemellus (superior|inferior)$|obturator (internus|externus)$|quadratus femoris$/}});
Object.assign(PALP,{
 ql:'Между двенадцатым ребром, гребнем подвздошной кости и поперечными отростками поясничных позвонков. Доступен только наружный край – сбоку от разгибателей спины, над гребнем, лучше в положении на боку. Лежит глубоко, под разгибателями и широчайшей.',
 lumbD:'Короткие мышцы между остистыми и поперечными отростками соседних поясничных позвонков. Лежат под разгибателями спины у самого позвоночника и отдельно не прощупываются. Многораздельных мышц в модели нет.',
 pir:'В глубине ягодицы, от передней поверхности крестца к верхушке большого вертела. Проекция – середина линии между краем крестца и большим вертелом; прощупывается через расслабленную большую ягодичную. Под мышцей или сквозь неё выходит седалищный нерв.',
 gmin:'Под средней ягодичной на наружной поверхности подвздошной кости, идёт к большому вертелу. Отдельно от средней ягодичной не прощупывается.',
 tfl:'Короткое мышечное брюшко ниже и кнаружи от передней верхней подвздошной ости, переходит в плотный тяж по наружной поверхности бедра. Напрягается при сгибании и отведении бедра.',
 addH:'Внутренняя поверхность бедра от лобковой и седалищной костей к бедренной кости. Сухожилие длинной приводящей – плотный тяж в паху при отведённом бедре.',
 rotH:'Короткие мышцы позади тазобедренного сустава, ниже грушевидной, под большой ягодичной. Идут от таза к большому вертелу и отдельно не прощупываются.'});

/* ---------- поясничный отдел: источники ---------- */
SRC.push(
 {t:'van Dieën, Hoozemans, Toussaint, 1999, Clin Biomech. Наклон или присед: обзор 27 биомеханических работ о технике подъёма груза.',u:'https://pubmed.ncbi.nlm.nih.gov/10545622/',chk:'сверено по резюме публикации'},
 {t:'Colloca, Hinrichs, 2005, J Manipulative Physiol Ther. Обзор: молчание разгибателей спины в полном наклоне и перераспределение нагрузки на связки и диски.',u:'https://pubmed.ncbi.nlm.nih.gov/16226632/',chk:'сверено по резюме публикации'},
 {t:'Marshall, Patel, Callaghan, 2011, Hum Mov Sci. Два часа стояния: боль в пояснице, выносливость в боковой планке и совместная работа средних ягодичных; 24 участника.',u:'https://researchers.westernsydney.edu.au/en/publications/gluteus-medius-strength-endurance-and-co-activation-in-the-develo/',chk:'сверено по резюме публикации'},
 {t:'Ekstrom, Donatelli, Carp, 2007, J Orthop Sports Phys Ther. Активность мышц туловища, таза и бедра в девяти упражнениях: мост, боковая планка, планка, подъём руки и ноги на четвереньках; 30 участников.',u:'https://www.pubmed.gov/18560185/',chk:'сверено по резюме публикации'},
 {t:'Juker, McGill, Kropf, Steffen, 1998, Med Sci Sports Exerc. Активность поясничной мышцы и мышц живота, измеренная внутримышечными электродами, в разных упражнениях; 8 участников.',u:'https://libra.unine.ch/handle/20.500.14713/50967',chk:'сверено по резюме публикации'},
 {t:'Martín-Fuentes, Oliva-Lozano, Muyor, 2020, PLoS One. Систематический обзор активности мышц в становой тяге и её вариантах.',u:'https://pubmed.ncbi.nlm.nih.gov/32107499/',chk:'сверено по резюме публикации'},
 {t:'Callaghan, Gunning, McGill, 1998, Phys Ther. Нагрузка на поясничный отдел и активность мышц в упражнениях на разгибание.',u:'https://acnpsearch.tweb-dev.unibo.it/singlejournalindex/51764485',chk:'сверено по резюме публикации'},
 {t:'Clin Biomech (PMID 11415651). Активность квадратной мышцы поясницы и разгибателей спины, измеренная внутримышечными электродами, в наклоне и других задачах.',u:'https://pubmed.ncbi.nlm.nih.gov/11415651/',chk:'сверено по резюме публикации'},
 {t:'Исследование 2021 года (PMC8599159). Нагрузка на поясничный отдел при свободном подъёме, приседе и наклоне: 30 здоровых участников, ящик 15 кг.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC8599159',chk:'сверено по резюме публикации'});
/* ---------- поясничный отдел: опоры и реквизит ---------- */
const L_LIM=GEN_LIM+' Нагрузку на диски, суставы и связки атлас не отображает – только условный уровень работы мышц. Боль в пояснице с отдачей в ногу, онемением или слабостью – повод направить клиента к врачу, а не усиливать давление.';
const LX_LIM=L_LIM+' Варианты с ошибками показывают позу и версию того, как меняется работа мышц; измерений за ними нет, если не указан источник. Риск травмы атлас не оценивает.';
const _mi=new THREE.Matrix4(),HB=/Latissimus dorsi|serratus posterior inferior/,HBT=/Latissimus dorsi|serratus posterior inferior|trapezius$|rhomboid/;
const solePt=sd=>{const R=M.rig[sd];return[R.ank[0],M.min[1],R.ank[2]+.03]},_mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
/* центр масс тела в позе (доли массы сегментов – по де Лева), при необходимости с грузом */
const bodyCOM=(S,lm,lp)=>{let m=0;const C=new THREE.Vector3(),add=(p,w)=>{C.addScaledVector(p,w);m+=w};
  add(neckPoint([0,1.66,.02],S),.069);add(trunkPt(new THREE.Vector3(0,.95,-.03),S),.112);add(trunkPt(new THREE.Vector3(0,1.12,-.01),S),.163);add(trunkPt(new THREE.Vector3(0,1.32,-.02),S),.16);
  for(const sd of[1,2]){const R=M.rig[sd];add(posePoint(sd,3,_mid(R.gh,R.el),S),.027);add(posePoint(sd,4,_mid(R.el,R.wr),S),.016);add(posePoint(sd,5,R.hand,S),.006);add(legPoint(sd,_mid(R.hip,R.kn),S,true),.1416);add(legPoint(sd,_mid(R.kn,R.ank),S),.0433);add(legPoint(sd,[R.ank[0],M.min[1]+.03,R.ank[2]+.06],S,false,true),.0137)}
  if(lm&&lp)add(lp,lm);return C.multiplyScalar(1/m)};
const ldOf=(sc,V)=>({m:(V&&V.lm!=null?V.lm:sc.lm)||0,p:(V&&V.lp)||sc.lp||'hands'});
const loadPt=(S,sc,V)=>{const p=ldOf(sc,V).p;return p==='back'?trunkPt(new THREE.Vector3(0,1.4,-.108),S):p==='hand'?posePoint(mv.side,5,M.rig[mv.side].hand,S):posePoint(1,5,M.rig[1].hand,S).add(posePoint(2,5,M.rig[2].hand,S)).multiplyScalar(.5)};
const loadW=(sc,P,V)=>ldOf(sc,V).m*(V&&V.fl&&V.K&&P&&P.u!=null?sm((P.u-V.K[2][0])/Math.max(.01,V.K[3][0]-V.K[2][0])):1);
/* равновесие в стойке: тело поворачивается в голеностопах так, чтобы центр масс оказался над серединой опоры, стопы остаются на полу */
const balance=(S,P,c,V)=>{const sc=SCN[mv.sc],sd=mv.side,ot=3-sd,R=M.rig[sd],wf=V&&V.balW?V.balW(P||{},V):sc.balW?sc.balW(P||{},V):1;if(!(wf>0))return 0;
  const A=legPoint(sd,R.ank,S),hl=q=>legPoint(q,[M.rig[q].ank[0],M.min[1],M.rig[q].ank[2]-.05],S,false,true),tp=q=>legPoint(q,[M.rig[q].ank[0],M.min[1],M.rig[q].ank[2]+.15],S,false,true),h=hl(sd),t=tp(sd),h2=hl(ot),t2=tp(ot);
  let z0=Math.min(h.z,t.z),z1=Math.max(h.z,t.z);if(Math.abs(h2.y-t2.y)<.025&&Math.min(h2.y,t2.y)<Math.min(h.y,t.y)+.22){z0=Math.min(z0,h2.z,t2.z);z1=Math.max(z1,h2.z,t2.z)}
  const lm=loadW(sc,P,V),C=bodyCOM(S,lm,lm?loadPt(S,sc,V):null),tz=z0+(z1-z0)*.45,dy=C.y-A.y,dz=C.z-A.z,Rr=Math.hypot(dy,dz)||1,phi=Math.asin(Math.max(-1,Math.min(1,(tz-A.z)/Rr)))-Math.atan2(dz,dy);
  return Math.max(-.26,Math.min(.26,phi))*wf};
const footRoot=(S,P,c,V)=>{const sd=mv.side,R=M.rig[sd],phi=balance(S,P,c,V);S.bal=phi;if(phi){S.ank.x-=phi;S.ank.y-=phi}
  const p=solePt(sd),q=legPoint(sd,p,S,false,true),A=legPoint(sd,R.ank,S);if(phi)rotYZ(q,A.y,A.z,phi);S.root.makeTranslation(0,p[1]-q.y,p[2]-q.z);
  if(phi)S.root.multiply(_m.makeTranslation(0,A.y,A.z)).multiply(_m2.makeRotationX(phi)).multiply(_mi.makeTranslation(0,-A.y,-A.z));
  if(P&&P.yaw)S.root.premultiply(_m.makeTranslation(0,0,p[2]).multiply(_m2.makeRotationY(P.yaw*D2R*(sd===1?1:-1))).multiply(_mi.makeTranslation(0,0,-p[2])))};
const kneeRoot=(S,P,c)=>{const sd=mv.side,R=M.rig[sd],q=legPoint(sd,R.kn,S,true);S.root.makeTranslation(0,M.min[1]+.05-q.y,R.kn[2]-q.z)};
/* опора на колено и стопу: пол – под самой низкой точкой опоры, положение вдоль – по стопе передней ноги */
const kneelRoot=(S,P,c)=>{const sd=mv.side,ot=3-sd,fl=M.min[1];let lo=legPoint(sd,M.rig[sd].kn,S,true).y-.05;for(const q of[sd,ot]){const Rq=M.rig[q];for(const z of[-.05,.03,.12,.17])lo=Math.min(lo,legPoint(q,[Rq.ank[0],fl,Rq.ank[2]+z],S,false,true).y);lo=Math.min(lo,legPoint(q,[Rq.ank[0],fl+.045,Rq.ank[2]+.09],S,false,true).y-.01)}
  const p=solePt(ot),q=legPoint(ot,p,S,false,true);S.root.makeTranslation(0,fl-lo,p[2]-q.z)};
const lieRoot=(fA,fB,hA,hB,up,ff)=>(S,P,c)=>{const run=()=>{const A=fA(S,c),B=fB(S,c),vy=B.y-A.y,vz=B.z-A.z,d=Math.hypot(vy,vz)||1,th=Math.atan2(vz,vy),a=(up?-1:1)*Math.acos(Math.max(-1,Math.min(1,(hB-hA)/d)))-th;S.root.makeTranslation(0,hA,0).multiply(_m.makeRotationX(a)).multiply(_m2.makeTranslation(0,-A.y,-A.z))};run();
  if(ff&&P&&(P.flat||0)>.5)for(let it=0;it<2;it++){for(const sd of[1,2]){const R=M.rig[sd],k=sd===1?'x':'y',er=()=>legPoint(sd,[R.ank[0],M.min[1],R.ank[2]+.1],S,false,true).applyMatrix4(S.root).y-legPoint(sd,[R.ank[0],M.min[1],R.ank[2]-.05],S,false,true).applyMatrix4(S.root).y,e0=er();S.ank[k]+=.05;const e1=er();S.ank[k]-=.05;if(Math.abs(e1-e0)>1e-6)S.ank[k]-=e0*.05/(e1-e0)}run()}};
const bpt=(x,y,z)=>S=>trunkPt(new THREE.Vector3(x,y,z),S),soleP=S=>legPoint(mv.side,solePt(mv.side),S,false,true),hipP=S=>new THREE.Vector3().fromArray(M.rig[mv.side].hip);
const sideRoot=h=>(S,P,c)=>{const sd=mv.side,sg=c.sg,R=M.rig[sd],A=legPoint(sd,[R.ank[0]+sg*.04,M.min[1]+.03,R.ank[2]],S,false,true),B=posePoint(sd,3,R.el,S),vx=B.x-A.x,vy=B.y-A.y,d=Math.hypot(vx,vy)||1,ps=Math.atan2(vy,vx),as=Math.asin(Math.max(-1,Math.min(1,h/d))),b=(sg>0?as:Math.PI-as)-ps;S.root.makeTranslation(0,.03,0).multiply(_m.makeRotationZ(b)).multiply(_m2.makeTranslation(-A.x,-A.y,0))};
/* цель для кистей в мировых координатах (от стоп): пересчёт в систему тела с учётом опоры на стопы */
const hw=(x,y,z)=>c=>{const S=mv.st[2],W=c.W,ot=3-mv.side;if(W){bodyState(S,W);setPose(mv.side,W,S.bones,S.pr,S.hd);setPose(ot,W.sym?W:(W.o||P0),S.bones,S.pr,S.hd)}footRoot(S,null,c,c.V);return new THREE.Vector3(c.sg*x,M.min[1]+y,M.rig[mv.side].ank[2]+z).applyMatrix4(_mi.copy(S.root).invert())};
const wpt=(S,x,y,z)=>new THREE.Vector3(x,M.min[1]+y,M.rig[mv.side].ank[2]+z).applyMatrix4(_mi.copy(S.root).invert());
const handsMid=S=>S.hand.clone().add(S.hand2).multiplyScalar(.5);
const pfFloor=(show,z,w,l)=>show('pfloor',0,M.min[1]-.012,M.rig[mv.side].ank[2]+(z||.15)).scale.set(w||1.3,.02,l||1.7);
const pfLoad=(S,show,V,sx,sy,sz)=>{const K=V.K,t0=K[2][0],onF=mv.u<t0-.02&&V.fl,m=onF?wpt(S,0,V.fl[0],V.fl[1]):handsMid(S);show('load',0,m.y-(onF?0:.07),m.z+(onF?0:.02)).scale.set(sx||.34,sy||.22,sz||.3)};
const GR={fc:85,pr:90},ARM0={el:2,pl:90,fx:4,pr:90,sym:true};
/* ---------- подъём груза с пола ---------- */
const LF_UP={el:4,pl:90,fx:22,...GR,sym:true},LF_ST={hg:62,fwd:42,ty1:1.38,knee:12,hip:6,flat:1,nf:-12,el:92,pl:90,fx:6,...GR,sym:true},LF_SQ={hip:94,knee:118,flat:1,hg:34,fwd:6,nf:-22,el:48,pl:90,fx:8,...GR,sym:true},LF_HG={hg:74,knee:30,hip:14,flat:1,nf:-30,el:78,pl:90,fx:4,...GR,sym:true},LF_FAR={hg:70,knee:26,hip:12,flat:1,nf:-30,el:104,pl:90,fx:4,...GR,sym:true};
const liftK=D=>[[0,ARM0],[.08,ARM0],[.34,D],[.48,D],[.86,LF_UP],[1,LF_UP]];
const liftPh=o=>[['Исходное положение',.08,{},'Стоит прямо, груз на полу перед стопами.'],
  ['Наклон к грузу',.34,o.dn,o.dnT],['Захват внизу',.48,o.lo,o.loT],['Подъём',.86,o.up,o.upT],
  ['Стойка с грузом',1,{erL:'T.5',erT:'T.4',wflex:'T1',trapU:'T.6',bic:'T.4',brach:'T.4',recAbd:'T.2',obl:'T.3'},'Груз у корпуса: разгибатели спины уравновешивают его вес, хват держат сгибатели пальцев.']];
SCN.push(
 {id:'l_lift',lm:.15,g:'Поясница: быт',n:'Подъём груза с пола',t:'Поднять тяжёлый груз с пола',dur:6,ld:.95,src:[21,22,29],lim:L_LIM+' Сравнение техник – по обзору [21] и исследованию [29]: речь о моменте и сжатии в поясничном отделе, а не о риске травмы.',hide:HB,cam:{loc:[0,.75,.15],r:1.0,rh:.95,az:2.05,pol:1.4,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.2);pfLoad(S,show,V)},
  q:[{q:'Как часто вы поднимаете тяжёлое с пола и сколько оно весит? Спина при этом круглая или прямая, груз стоит близко к стопам или приходится тянуться?',f:'Регулярно поднимает тяжёлое с пола'},{q:'В какой момент появляется боль – внизу, при отрыве груза или когда уже выпрямились?',f:'Боль появляется в определённой фазе подъёма'}],
  vars:[
   {n:'Наклон с круглой спиной',both:1,fit:[['hg',2,14],['fwd',2,8],['knee',2,30,.6]],fl:[.16,.3],K:liftK(LF_ST),solve:[{t:hw(.15,.24,.3),k:['el','fx']},{t:hw(.15,.24,.3),k:['el','fx']}],ph:liftPh({
     dn:{erL:'C.7',erT:'C.6',gmax:'C.5',ham:'C.6',lumbD:'C.5'},dnT:'Корпус опускается, колени почти прямые: разгибатели спины и мышцы задней поверхности бедра уступают весу корпуса.',
     lo:{erL:'T.2',erT:'T.3',ham:'T.7',gmax:'T.4',ql:'T.4',lumbD:'T.5',wflex:'T.8'},loT:'В полном наклоне поверхностные разгибатели спины почти замолкают: корпус удерживают связки, диски и растянутые мышцы, а также глубокие мышцы поясницы [22]. С грузом в руках это молчание может не наступать.',
     up:{erL:'A',erT:'A.8',gmax:'A.8',ham:'A.9',lumbD:'S',ql:'S.6',trapU:'T.6',wflex:'T1',obl:'T.4',recAbd:'T.3',quad:'S.3'},upT:'Разгибатели спины включаются и вместе с ягодичными и мышцами задней поверхности бедра поднимают корпус с грузом. Спина разгибается из согнутого положения под нагрузкой.'})},
   {n:'Присед, спина прямая',both:1,fl:[.16,.26],K:liftK(LF_SQ),solve:[{t:hw(.17,.24,.26),k:['el','fx']},{t:hw(.17,.24,.26),k:['el','fx']}],
    diff:{quad:['hyp','Колени согнуты глубоко: тело с грузом поднимают четырёхглавые.'],gmax:['hyp',''],erL:['nd','По обзору 27 биомеханических работ момент и сжатие в пояснице при приседе равны или немного выше, чем при наклоне; ниже – только когда груз удаётся поставить между стопами [21]. В другом исследовании сжатие при наклоне было ниже, а сдвиг выше [29].'],ham:['hypd','']},
    ph:liftPh({dn:{quad:'C.7',gmax:'C.6',erL:'T.6',erT:'T.5',calf:'T.4',tibA:'T.4'},dnT:'Колени и тазобедренные суставы сгибаются, спина остаётся прямой: четырёхглавые и ягодичные тормозят опускание.',
     lo:{quad:'T.8',gmax:'T.7',erL:'T.7',erT:'T.6',calf:'T.4',tibA:'T.5',addH:'T.4',wflex:'T.8',lumbD:'T.5'},loT:'Нижняя точка приседа: вес тела держат четырёхглавые и ягодичные, разгибатели спины удерживают спину прямой.',
     up:{quad:'A',gmax:'A',erL:'A.8',erT:'S',ham:'S',addH:'S.5',calf:'S.4',lumbD:'S',wflex:'T1',trapU:'T.6',obl:'T.4',recAbd:'T.3'},upT:'Ноги выпрямляются: основную работу делают четырёхглавые и ягодичные, разгибатели спины держат корпус. Обзор 27 работ не нашёл оснований считать присед более щадящим для поясницы, чем наклон. [21]'})},
   {n:'Наклон от бёдер, спина прямая',both:1,fit:[['hg',2,10],['knee',2,50,.8]],fl:[.16,.3],K:liftK(LF_HG),solve:[{t:hw(.15,.24,.3),k:['el','fx']},{t:hw(.15,.24,.3),k:['el','fx']}],
    diff:{erL:['hyp','Спина прямая: разгибатели удерживают её всё движение и не выключаются внизу.'],ham:['hyp','Наклон идёт в тазобедренных суставах: мышцы задней поверхности бедра растянуты и нагружены.'],gmax:['hyp',''],lumbD:['nd','']},
    ph:liftPh({dn:{erL:'T.8',erT:'T.7',gmax:'C.6',ham:'C.7',lumbD:'T.6'},dnT:'Таз уходит назад, корпус наклоняется в тазобедренных суставах, спина прямая: ягодичные и мышцы задней поверхности бедра уступают, разгибатели спины держат её неподвижной.',
     lo:{erL:'T1',erT:'T.8',ham:'T.9',gmax:'T.7',lumbD:'T.7',ql:'T.5',wflex:'T.8'},loT:'Корпус почти горизонтален, спина прямая: разгибатели спины работают статически на высоком уровне, мышцы задней поверхности бедра растянуты.',
     up:{gmax:'A',ham:'A',erL:'A',erT:'A.8',lumbD:'S',ql:'S.6',wflex:'T1',trapU:'T.6',obl:'T.4',recAbd:'T.3',quad:'S.4'},upT:'Корпус поднимают ягодичные и мышцы задней поверхности бедра, разгибатели спины удерживают спину прямой.'})},
   {n:'Груз далеко от тела',both:1,fit:[['hg',2,8],['fwd',2,24],['knee',2,46,.7]],fl:[.16,.5],K:liftK(LF_FAR),solve:[{t:hw(.15,.24,.5),k:['el','fx']},{t:hw(.15,.24,.5),k:['el','fx']}],
    diff:{erL:['hyp','Груз дальше от поясницы: плечо силы больше, и момент, который должны уравновесить разгибатели, растёт пропорционально расстоянию. Это механика; активность для этой позы не измерялась.'],erT:['hyp',''],delA:['hyp','Руки вытянуты вперёд с грузом.'],gmax:['hyp',''],ham:['hyp','']},
    ph:liftPh({dn:{erL:'T.8',erT:'T.7',gmax:'C.6',ham:'C.7',delA:'S.5'},dnT:'Груз стоит далеко: корпус наклоняется, руки тянутся вперёд.',
     lo:{erL:'T1',erT:'T.9',ham:'T.9',gmax:'T.7',lumbD:'T.7',delA:'T.7',trapU:'T.6',wflex:'T.8'},loT:'Руки вытянуты вперёд: груз далеко от поясницы.',
     up:{erL:'A',erT:'A',gmax:'A',ham:'A',delA:'S.8',trapU:'S',lumbD:'S',ql:'S.6',wflex:'T1',obl:'T.4'},upT:'Груз поднимается на вытянутых руках: чем дальше он от корпуса, тем больше работы у разгибателей спины.'})}]},
 /* ---------- работа в наклоне ---------- */
 {id:'l_bend',g:'Поясница: быт',n:'Работа в наклоне',t:'Подолгу работать в наклоне: раковина, глажка, огород',dur:6,ld:.6,src:[22],lim:L_LIM,hide:HB,cam:{loc:[0,.85,.12],r:.95,rh:.9,az:2.05,pol:1.4,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.2);if(V.sink){const m=handsMid(S);show('table',0,m.y-.09,m.z+.2).scale.set(.8,.06,.55)}if(V.step){const p=wpt(S,-c.sg*.09,.09,.27);show('cush',p.x,p.y-.02,p.z).scale.set(.2,.16,.3)}},
  q:[{q:'Сколько времени подряд вы стоите в наклоне – у раковины, гладильной доски, на грядках? Есть ли возможность опереться рукой или поставить ногу на подставку?',f:'Подолгу работает в наклоне без опоры'},{q:'Поясница устаёт во время работы или «не разгибается» после неё?',f:'После работы в наклоне трудно выпрямиться'}],
  vars:[
   {n:'Полунаклон у раковины',both:1,sink:1,K:hold(ARM0,{hg:24,fwd:10,nf:14,el:38,pl:88,fx:38,pr:120,fc:30,sym:true}),ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Наклон',.38,{erL:'C.7',erT:'C.6',gmax:'C.4',ham:'C.4'},'Корпус наклоняется к раковине.'],
     ['Работа в полунаклоне',1,{erL:'T.9',erT:'T.8',lumbD:'T.6',gmax:'T.4',ham:'T.5',nkExt:'T.6',delA:'T.4',ql:'T.4'},'Небольшой наклон – самое трудное положение для разгибателей спины: корпус уже вынесен вперёд, а связки ещё не натянуты, поэтому весь его вес удерживают мышцы. Работают статически, без пауз.']]},
   {n:'Нога на подставке',both:1,sink:1,step:1,K:hold(ARM0,{hg:20,fwd:6,nf:14,hipO:34,kneeO:42,flatO:1,flat:1,el:36,pl:88,fx:40,pr:120,fc:30,sym:true}),
    diff:{erL:['hypd','Одна нога на подставке: таз слегка подкручивается, поясничный прогиб уменьшается, нагрузку можно перекладывать с ноги на ногу. Привычный совет эргономики, измерений в сверенных источниках нет.'],erT:['nd',''],gmax:['nd','']},
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Наклон',.38,{erL:'C.6',erT:'C.6'},'Одна стопа ставится на низкую подставку.'],['Работа с подставкой',1,{erL:'T.8',erT:'T.8',lumbD:'T.6',gmax:'T.4',ham:'T.4',nkExt:'T.6',delA:'T.4',ilio:'T.3'},'Одна нога на подставке высотой 10–15 см. Позу легко менять, перенося вес с ноги на ногу.']]},
   {n:'Глубокий наклон к полу',both:1,fit:[['hg',2,16],['fwd',2,10],['knee',2,40,.6]],K:hold(ARM0,{hg:68,fwd:40,ty1:1.38,knee:14,hip:6,flat:1,nf:-8,el:96,pl:90,fx:8,pr:90,fc:40,sym:true}),solve:[{t:hw(.16,.1,.32),k:['el','fx']},{t:hw(.16,.1,.32),k:['el','fx']}],
    diff:{erL:['down','В полном наклоне поверхностные разгибатели спины почти замолкают: корпус висит на связках, дисках и растянутых мышцах. [22]'],erT:['hypd',''],ham:['hyp','Мышцы задней поверхности бедра растянуты и удерживают таз.'],lumbD:['nd','Глубокие мышцы поясницы и квадратная мышца, по обзору, продолжают работать. [22]']},
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Наклон',.38,{erL:'C.7',erT:'C.6',ham:'C.6',gmax:'C.5'},'Корпус опускается к полу, спина округляется.'],['Работа у пола',1,{erL:'T.5',erT:'T.4',ham:'T.8',gmax:'T.4',lumbD:'T.5',ql:'T.5',nkExt:'T.4'},'Корпус висит на прямых ногах. Поверхностные разгибатели спины расслаблены, нагрузку несут связки и диски поясницы [22] – атлас её не отображает. Выпрямляться из этой позы приходится из согнутого положения.']]},
   {n:'На одном колене',both:1,rootFn:kneelRoot,K:hold(ARM0,{hg:22,fwd:8,knee:92,ank:80,hipO:87,kneeO:87,flatO:1,ankO:0,nf:6,el:50,pl:90,fx:30,pr:90,fc:40,sym:true}),cam:{loc:[0,.75,.15],r:.9,rh:.8,az:2.0,pol:1.4,cmp:1.5},
    diff:{erL:['hypd','Корпус ближе к земле, наклон меньше. Измерений нет.'],ham:['hypd',''],quad:['hyp','Передняя нога согнута и держит часть веса.']},
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Опускание на колено',.38,{quad:'C.7',gmax:'C.6',erL:'T.5'},'Одно колено опускается на землю.'],['Работа на колене',1,{erL:'T.6',erT:'T.5',lumbD:'T.4',quad:'T.5',gmax:'T.5',gmed:'T.4',nkExt:'T.4'},'Опора на колено и стопу другой ноги: до земли ближе, наклон корпуса меньше.']]}]},
 /* ---------- долгое стояние ---------- */
 {id:'l_stand',g:'Поясница: быт',n:'Долгое стояние',t:'Подолгу стоять на месте',dur:6,ld:.42,src:[23],lim:L_LIM+' Про связь стояния с болью – по исследованию [23]: это наблюдение за здоровыми людьми в течение двух часов, а не объяснение причины боли.',hide:HB,cam:{loc:[0,.95,0],r:.85,rh:.95,az:2.2,pol:1.42,cmp:1.4},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.05,1.2,1.2);if(V.step){const p=wpt(S,-c.sg*.09,.07,.2);show('cush',p.x,p.y-.02,p.z).scale.set(.2,.12,.3)}},
  q:[{q:'Сколько часов в день вы стоите на месте – за прилавком, у станка, на кухне? Можете ли вы переминаться, присесть или поставить ногу на подставку?',f:'Подолгу стоит на месте'},{q:'Когда появляется боль в пояснице – через сколько минут стояния? Проходит ли она, когда вы садитесь или проходитесь?',f:'Боль в пояснице появляется при стоянии и проходит при смене позы'}],
  vars:[
   {n:'Ровная стойка',both:1,K:hold(P0,{el:1}),ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Стойка',.38,{erL:'T.3',gmed:'T.3',calf:'T.4'},'Вес поровну на обеих ногах.'],['Стояние',1,{erL:'T.3',lumbD:'T.3',obl:'T.2',gmed:'T.3',calf:'T.5',ilio:'T.2'},'В ровной стойке мышцы работают на низком уровне: камбаловидная удерживает голени, разгибатели спины и средние ягодичные слегка подстраивают корпус и таз. В исследовании у 17 из 24 здоровых людей за два часа стояния появлялась боль в пояснице. [23]']]},
   {n:'Прогиб, живот вперёд',both:1,K:hold(P0,{pt:15,fwd:-7,ty1:1.3,nf:8,np:2,el:1}),
    diff:{recAbd:['hypd','Живот расслаблен и вынесен вперёд.'],gmax:['hypd','Ягодичные не удерживают таз от наклона вперёд.'],erL:['nd','Поясница прогнута и укорочена, но работает ли она сильнее – данных нет: в прогибе корпус опирается на суставы поясницы.'],ilio:['nd','Подвздошно-поясничная укорочена.']},
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Таз наклоняется вперёд',.38,{erL:'T.3',ilio:'T.3'},'Таз наклоняется вперёд, поясничный прогиб растёт.'],['Стояние с прогибом',1,{erL:'T.3',lumbD:'T.3',ilio:'T.3',calf:'T.5',gmed:'T.3',recAbd:'T.2',gmax:'T.2'},'Таз наклонён вперёд, живот вынесен, прогиб в пояснице увеличен. Корпус «висит» на суставах поясницы; мышцы живота и ягодичные расслаблены. В режиме «Длина мышц» видно, что укорочено.']]},
   {n:'Вес на одной ноге',K:hold(P0,{lean:-7,hipO:14,kneeO:26,flatO:1,el:1,yaw:0}),rootFn:(S,P,c,V)=>{footRoot(S,P,c,V);const p=solePt(mv.side);S.root.premultiply(_m.makeTranslation(p[0],p[1],0).multiply(_m2.makeRotationZ(-c.sg*5*D2R)).multiply(_mi.makeTranslation(-p[0],-p[1],0)))},
    diff:{gmed:['hyp','Опорная сторона: средняя ягодичная удерживает таз, если он не «вывешен» на связках. Версия.'],tfl:['hyp',''],ql:['hyp','Квадратная мышца поясницы на стороне ненагруженной ноги удерживает таз от опускания. Версия.'],erL:['nd','']},
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Перенос веса',.38,{gmed:'A.6',tfl:'S.5'},'Вес переносится на одну ногу, колено другой расслаблено.'],['Стояние на одной ноге',1,{gmed:'T.6',gmin:'T.5',tfl:'T.5',ql:'T.4',erL:'T.4',lumbD:'T.4',calf:'T.6',trunk:'T.3'},'Вес на одной ноге, таз со стороны свободной ноги опущен, поясница наклонена вбок. Если долго стоять на одной и той же ноге, мышцы таза и поясницы на двух сторонах часами работают по-разному.']]},
   {n:'Нога на подставке',both:1,step:1,K:hold(P0,{hipO:28,kneeO:36,flatO:1,pt:-5,el:1}),
    diff:{erL:['nd','Поясничный прогиб уменьшается, нагрузку можно перекладывать с ноги на ногу. Привычный совет; в сверенных источниках сравнения нет.'],ilio:['nd','']},
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Нога на подставку',.38,{ilio:'A.4',quad:'S.3'},'Одна стопа ставится на низкую подставку.'],['Стояние с подставкой',1,{erL:'T.3',lumbD:'T.3',gmed:'T.4',calf:'T.5',ilio:'T.2'},'Одна нога на подставке: таз слегка подкручен, прогиб меньше. Главное – позу можно менять.']]}]}
);

/* ---------- повороты с грузом ---------- */
const TW_H={el:14,pl:90,fx:88,pr:90,fc:60,sym:true},twK=(W,R)=>[[0,R||TW_H],[.15,R||TW_H],[.5,W],[.7,W],[1,R||TW_H]];
const seatPf=(S,show,V,dy)=>{const S2=mv.st[2];bodyState(S2,V.K[V.sk||0][1]);footRoot(S2);const h=hipP(S2).applyMatrix4(S2.root);show('wA',0,h.y-.125+(dy||0),h.z-.04).scale.set(.46,.05,.46);show('wB',0,(h.y-.15+(dy||0)+M.min[1])/2,h.z-.04).scale.set(.4,h.y-.15+(dy||0)-M.min[1],.4)};
SCN.push(
 {id:'l_twist',lm:.12,g:'Поясница: быт',n:'Повороты с грузом',t:'Переносить груз с поворотом корпуса',dur:6,ld:.85,src:[],lim:L_LIM,hide:HB,cam:{loc:[0,.95,.1],r:.9,rh:.95,az:2.5,pol:1.35,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.1,1.4,1.4);pfLoad(S,show,V,.3,.22,.26)},
  q:[{q:'Вам приходится перекладывать тяжёлое в сторону – с конвейера, из тележки, из багажника? Вы разворачиваетесь стопами или поворачиваете только корпус?',f:'Перекладывает груз с поворотом корпуса'},{q:'Поворот чаще в одну и ту же сторону?',f:'Поворачивается с грузом преимущественно в одну сторону'}],
  vars:[
   {n:'Разворот стопами',both:1,K:twK({...TW_H,yaw:70}),ph:[['Груз у корпуса',.15,{erL:'T.6',erT:'T.5',bic:'T.7',brach:'T.6',wflex:'T.7',trapU:'T.5',obl:'T.3'},'Груз держат у живота, спина прямая.'],['Разворот',.5,{erL:'T.6',erT:'T.5',bic:'T.7',brach:'T.6',wflex:'T.7',gmed:'S.5',rotH:'S.5',obl:'T.3'},'Тело поворачивается целиком, переступая стопами: поясница остаётся без скручивания.'],
     ['Груз в новом положении',.7,{erL:'T.6',erT:'T.5',bic:'T.7',brach:'T.6',wflex:'T.7',obl:'T.3'},'Плечи и таз смотрят в одну сторону.'],['Возврат',1,{erL:'T.6',bic:'T.7',wflex:'T.7',gmed:'S.5'},'Разворот обратно.']]},
   {n:'Скручивание в пояснице',both:1,K:twK({...TW_H,tw:42}),
    diff:{obl:['hyp','Стопы на месте, корпус повёрнут: косые мышцы живота создают и удерживают поворот с грузом.'],lumbD:['hyp','Глубокие мышцы поясницы работают на скручивание.'],erL:['hyp','Разгибатели спины двух сторон работают неодинаково.'],ql:['hyp','']},
    ph:[['Груз у корпуса',.15,{erL:'T.6',erT:'T.5',bic:'T.7',brach:'T.6',wflex:'T.7',trapU:'T.5',obl:'T.3'},'Груз держат у живота.'],['Скручивание',.5,{obl:'A.9',erL:'A.8',erT:'S',lumbD:'S',ql:'S.6',bic:'T.7',brach:'T.6',wflex:'T.7'},'Стопы остаются на месте, плечи с грузом поворачиваются: поворот происходит в позвоночнике.'],
     ['Удержание в повороте',.7,{obl:'T.9',erL:'T.8',erT:'T.6',lumbD:'T.7',ql:'T.6',bic:'T.7',wflex:'T.7'},'Корпус скручен с грузом в руках: косые мышцы живота и разгибатели спины удерживают поворот.'],['Возврат',1,{obl:'A.7',erL:'T.7',bic:'T.7',wflex:'T.7'},'Корпус раскручивается обратно.']]},
   {n:'Наклон со скручиванием',both:1,K:twK({hg:20,tw:36,fwd:4,el:18,pl:90,fx:80,pr:90,fc:60,sym:true},{hg:50,fwd:18,tw:-28,knee:16,hip:8,flat:1,el:74,pl:90,fx:16,pr:90,fc:60,sym:true}),
    diff:{erL:['hyp','Наклон и скручивание одновременно: разгибатели удерживают вес корпуса с грузом и поворот.'],obl:['hyp',''],ql:['hyp',''],lumbD:['hyp',''],gmax:['hyp',''],ham:['hyp','']},
    ph:[['Груз внизу сбоку',.15,{erL:'T.9',erT:'T.7',ham:'T.7',gmax:'T.6',obl:'T.6',ql:'T.6',lumbD:'T.6',wflex:'T.7'},'Груз берут снизу сбоку: корпус наклонён и повёрнут.'],['Подъём с поворотом',.5,{erL:'A',erT:'A.8',gmax:'A.8',ham:'A.8',obl:'A.9',ql:'S',lumbD:'S',bic:'S',wflex:'T.7'},'Корпус одновременно выпрямляется и поворачивается в другую сторону с грузом в руках.'],
     ['Груз в стороне',.7,{erL:'T.8',obl:'T.8',lumbD:'T.6',ql:'T.6',bic:'T.7',wflex:'T.7'},'Груз перенесён на другую сторону, корпус скручен.'],['Возврат',1,{erL:'C.7',obl:'A.6',ham:'C.6',gmax:'C.5'},'Наклон обратно к месту, откуда берут груз.']]}]},
 /* ---------- надеть обувь ---------- */
 {id:'l_shoe',g:'Поясница: быт',n:'Надеть обувь',t:'Наклониться, чтобы обуться или завязать шнурки',dur:6,ld:.6,src:[22],lim:L_LIM,hide:HB,cam:{loc:[0,.7,.12],r:.95,rh:.85,az:2.0,pol:1.4,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.15);if(V.chair)seatPf(S,show,V)},
  q:[{q:'Как вы обуваетесь – стоя в наклоне, сидя или с опорой на колено? Трудно ли наклониться утром?',f:'Обувается стоя в глубоком наклоне'},{q:'Боль появляется при наклоне или когда выпрямляетесь?',f:'Боль при выпрямлении из наклона'}],
  vars:[
   {n:'Стоя, круглая спина',both:1,fit:[['hg',2,18],['fwd',2,12],['knee',2,50,.6]],K:hold(ARM0,{hg:66,fwd:44,ty1:1.38,knee:16,hip:8,flat:1,nf:-6,el:96,pl:90,fx:8,pr:90,fc:50,sym:true}),solve:[{t:hw(.1,.07,.16),k:['el','fx']},{t:hw(.1,.07,.16),k:['el','fx']}],
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Наклон',.38,{erL:'C.7',erT:'C.6',ham:'C.6',gmax:'C.5'},'Корпус опускается к стопам, спина округляется.'],['Обувается в наклоне',1,{erL:'T.3',erT:'T.3',ham:'T.8',gmax:'T.4',lumbD:'T.5',ql:'T.5',wflex:'T.4'},'Корпус висит на прямых ногах: поверхностные разгибатели спины почти выключены, нагрузку несут связки и диски [22]. Мышцы задней поверхности бедра растянуты.']]},
   {n:'Сидя на стуле',both:1,chair:1,sk:2,balW:P=>1-sm(((P.u==null?1:P.u)-.12)/.18),K:hold(ARM0,{hip:86,knee:94,flat:1,hg:40,fwd:38,ty1:1.38,nf:-4,el:78,pl:90,fx:10,pr:90,fc:50,sym:true}),solve:[{t:hw(.1,.07,.18),k:['el','fx']},{t:hw(.1,.07,.18),k:['el','fx']}],
    diff:{ham:['hypd','Колени согнуты: мышцы задней поверхности бедра не натянуты.'],erL:['nd','Вес таза принимает стул; спина всё равно согнута.'],gmax:['hypd','']},
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит.'],['Садится и наклоняется',.38,{quad:'C.6',gmax:'C.5',erL:'C.6'},'Садится на стул и наклоняется к стопам.'],['Обувается сидя',1,{erL:'T.3',erT:'T.3',lumbD:'T.4',wflex:'T.4',nkExt:'T.3'},'Таз на стуле, наклон идёт от тазобедренных суставов и спины. Ноги согнуты, тянуть задней поверхности бедра нечего.']]},
   {n:'На одном колене',both:1,rootFn:kneelRoot,K:hold(ARM0,{hg:36,fwd:22,knee:92,ank:80,hipO:87,kneeO:87,flatO:1,ankO:0,nf:8,el:74,pl:90,fx:20,pr:90,fc:50,sym:true}),cam:{loc:[0,.7,.15],r:.9,rh:.8,az:2.0,pol:1.4,cmp:1.5},
    diff:{erL:['nd','Стопа ближе к рукам: наклон меньше.'],ham:['hypd',''],quad:['hyp','']},
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит.'],['Опускание на колено',.38,{quad:'C.7',gmax:'C.6',erL:'T.5'},'Одно колено опускается на пол.'],['Обувается с колена',1,{erL:'T.6',erT:'T.5',quad:'T.5',gmax:'T.5',gmed:'T.4',lumbD:'T.4',wflex:'T.4'},'Опора на колено, стопа другой ноги перед собой: до неё ближе, спина согнута меньше.']]}]},
 /* ---------- встать со стула ---------- */
 {id:'l_sts',balW:P=>sm(((P.u||0)-.33)/.12),g:'Поясница: быт',n:'Встать со стула',t:'Встать со стула или с дивана',dur:5,ld:.75,src:[],lim:L_LIM,hide:HB,cam:{loc:[0,.88,.1],r:1.16,rh:1.05,az:2.0,pol:1.4,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.05);seatPf(S,show,V)},
  q:[{q:'Трудно ли вам вставать после долгого сидения? С какой высоты – со стула, с низкого дивана, из машины? Помогаете ли себе руками?',f:'Трудно вставать после долгого сидения'},{q:'Где чувствуете боль в момент вставания – в пояснице, в бёдрах, в коленях?',f:'Боль в пояснице в момент вставания'}],
  vars:(()=>{const mk=(n,h,k,arm,o,lg)=>{const S0={hip:h,knee:k,flat:1,...arm},LN={hip:h,knee:k,flat:1,hg:lg||38,fwd:6,nf:-16,...arm},MD={hip:h*.55,knee:k*.6,flat:1,hg:42,nf:-20,...arm};return{n,both:1,K:[[0,S0],[.1,S0],[.32,LN],[.38,LN],[.6,MD],[.9,ARM0],[1,ARM0]],...o}},LAPA={el:12,pl:90,fx:64,pr:150,sym:true},
    ph=(e)=>[['Сидит',.1,{erL:'T.3',erT:'T.3'},'Сидит на стуле, стопы на полу.'],['Наклон корпуса вперёд',.35,{ilio:'A.5',recAbd:'S.3',erL:'C.6',erT:'C.5',tibA:'S.5',...(e.ln||{})},'Корпус наклоняется вперёд, чтобы вынести вес над стопами.'],
     ['Отрыв от сиденья',.6,{quad:'A',gmax:'A',erL:'A.8',erT:'S',ham:'S',tibA:'S.5',calf:'S.4',lumbD:'S.6',...(e.up||{})},e.t||'Таз отрывается от сиденья: колени разгибают четырёхглавые, тазобедренные суставы – ягодичные, разгибатели спины удерживают наклонённый корпус. Это момент наибольшей нагрузки.'],
     ['Выпрямление',.9,{quad:'A.7',gmax:'A.8',ham:'S',erL:'A.6',calf:'S.4'},'Колени и тазобедренные суставы выпрямляются, корпус поднимается.'],['Стоит',1,{erL:'T.3',calf:'T.4'},'Стоит прямо.']];
    return[{...mk('С наклоном корпуса',86,92,LAPA),ph:ph({})},
     {...mk('С опорой руками о колени',86,92,{el:16,pl:90,fx:52,pr:150,sym:true}),diff:{erL:['hypd','Руки упираются в бёдра и принимают часть веса корпуса.'],quad:['hypd',''],tri:['hyp','Руки толкают корпус вверх.']},ph:ph({ln:{tri:'S.5'},up:{tri:'A.7',delA:'S.5',pecMaj:'S.4'},t:'Руки упираются в бёдра и помогают поднять корпус: работы у разгибателей спины и четырёхглавых меньше.'})},
     {...mk('С низкого сиденья',100,110,LAPA,null,32),diff:{quad:['hyp','Колени согнуты сильнее: четырёхглавым нужно больше усилия.'],gmax:['hyp',''],erL:['hyp','Чтобы вынести вес над стопами, корпус наклоняется сильнее.']},ph:ph({t:'Сиденье ниже колен: суставы согнуты сильнее, корпус приходится наклонять дальше вперёд, усилие всех разгибателей больше.'})}]})()},
 /* ---------- багажник ---------- */
 {id:'l_trunk',lm:.15,g:'Поясница: быт',n:'Груз из багажника',t:'Достать тяжёлое из багажника',dur:6,ld:.95,src:[],lim:L_LIM,hide:HB,cam:{loc:[0,.9,.3],r:1.0,rh:.9,az:2.05,pol:1.38,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.3,1.4,2.0);const z0=M.rig[mv.side].ank[2];show('wC',0,M.min[1]+.56,z0+.75).scale.set(1.2,.04,.86);show('wB',0,M.min[1]+.3,z0+.3).scale.set(1.2,.6,.05);pfLoad(S,show,V,.34,.2,.28)},
  q:[{q:'Как вы достаёте тяжёлое из багажника – тянетесь на прямых руках или сначала подтягиваете груз к краю?',f:'Достаёт груз из глубины багажника на вытянутых руках'}],
  vars:[
   {n:'Груз в глубине, руки прямые',both:1,fit:[['hg',2,22],['knee',2,24,.6]],fl:[.69,.7],K:liftK({hg:44,fwd:14,knee:4,nf:-20,el:70,pl:90,fx:8,...GR,sym:true}),solve:[{t:hw(.15,.76,.7),k:['el','fx']},{t:hw(.15,.76,.7),k:['el','fx']}],
    ph:liftPh({dn:{erL:'C.7',erT:'C.6',gmax:'C.5',ham:'C.6',delA:'S.5'},dnT:'Корпус наклоняется через борт, руки тянутся в глубину багажника. Колени упираются в бампер и согнуть их нельзя.',
     lo:{erL:'T1',erT:'T.9',ham:'T.8',gmax:'T.6',lumbD:'T.7',delA:'T.8',trapU:'T.6',wflex:'T.8'},loT:'Груз далеко от поясницы, на вытянутых руках: плечо силы большое.',
     up:{erL:'A',erT:'A',gmax:'A.8',ham:'A.8',delA:'S.8',trapU:'S',lumbD:'S',ql:'S.6',bic:'S',wflex:'T1',obl:'T.4'},upT:'Груз поднимают и несут к себе на вытянутых руках: разгибатели спины работают на максимуме при прямых ногах.'})},
   {n:'Сначала подтянуть к краю',both:1,fit:[['hg',2,22],['knee',2,24,.6]],fl:[.69,.44],K:liftK({hg:22,fwd:8,knee:4,nf:-14,el:40,pl:90,fx:40,...GR,sym:true}),solve:[{t:hw(.15,.76,.44),k:['el','fx']},{t:hw(.15,.76,.44),k:['el','fx']}],
    diff:{erL:['hypd','Груз у самого борта: плечо силы меньше, момент в пояснице падает пропорционально расстоянию. Это механика; активность не измерялась.'],erT:['hypd',''],delA:['hypd',''],ham:['hypd','']},
    ph:liftPh({dn:{erL:'C.5',erT:'C.5',gmax:'C.4'},dnT:'Груз заранее подтянут к краю багажника: наклон небольшой.',
     lo:{erL:'T.7',erT:'T.6',ham:'T.5',gmax:'T.5',lumbD:'T.5',bic:'T.6',wflex:'T.8'},loT:'Груз близко к корпусу, руки согнуты.',
     up:{erL:'A.8',erT:'S',gmax:'S',ham:'S',bic:'A.8',brach:'A.8',trapU:'S',lumbD:'S.6',wflex:'T1',obl:'T.4'},upT:'Груз поднимают у самого корпуса: работы у разгибателей спины заметно меньше.'})}]},
 /* ---------- лопата ---------- */
 {id:'l_shovel',lm:.05,g:'Поясница: быт',n:'Лопата',t:'Копать или убирать снег лопатой',dur:4,ld:.9,src:[],lim:L_LIM,hide:HB,cam:{loc:[0,.9,.25],r:1.05,rh:.95,az:2.3,pol:1.38,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.3,1.6,2.0);const a=S.hand2,b=S.hand,d=b.clone().sub(a).normalize(),e=b.clone().addScaledVector(d,.52),m=a.clone().add(e).multiplyScalar(.5),p=show('shaft',m.x,m.y,m.z);p.scale.y=a.distanceTo(e)+.12;p.quaternion.setFromUnitVectors(_v.set(0,1,0),d);const bl=show('blade',e.x+d.x*.12,e.y+d.y*.12,e.z+d.z*.12);bl.scale.set(.26,.3,.02);bl.quaternion.copy(p.quaternion)},
  q:[{q:'Сколько времени подряд вы работаете лопатой? Бросаете снег или землю всегда в одну сторону?',f:'Подолгу работает лопатой, бросает в одну сторону'},{q:'При броске вы разворачиваетесь стопами или поворачиваете только корпус?',f:'Бросает с лопаты скручиванием корпуса'}],
  vars:(()=>{const SC={hg:52,fwd:16,tw:-12,knee:28,hip:12,flat:1,nf:-20,el:58,pl:85,fx:14,pr:90,fc:85,o:{el:34,pl:80,fx:78,pr:90,fc:85}},LI={hg:22,fwd:4,knee:10,hip:4,flat:1,nf:-8,el:28,pl:85,fx:52,pr:90,fc:85,o:{el:16,pl:70,fx:98,pr:90,fc:85}},ar={el:42,pl:70,fx:34,pr:90,fc:85,o:{el:24,pl:60,fx:82,pr:90,fc:85}},
    K=T=>[[0,SC],[.12,SC],[.45,LI],[.75,T],[.85,T],[1,SC]],ph=e=>[['Захват',.12,{erL:'T.9',erT:'T.7',ham:'T.6',gmax:'T.6',quad:'T.5',wflex:'T.8',delA:'S.5',bic:'S.5',lumbD:'T.6'},'Лопата входит в снег или землю: корпус наклонён, колени согнуты.'],
     ['Подъём лопаты',.45,{erL:'A',erT:'A.8',gmax:'A.8',ham:'A.7',quad:'S',bic:'A.8',brach:'A.8',delA:'S',wflex:'T1',lumbD:'S',obl:'T.5'},'Груз на лопате поднимают разгибатели спины, ягодичные и руки. Нижняя рука – опора рычага, верхняя давит на рукоять.'],
     ['Разворот и бросок',.85,e.r,e.t],['Возврат',1,{erL:'C.7',ham:'C.5',gmax:'C.5',obl:'S.5'},'Наклон за следующей порцией.']];
    return[{n:'Бросок скручиванием корпуса',K:K({hg:14,tw:44,...ar}),ph:ph({r:{obl:'A',erL:'A.8',lumbD:'S',ql:'S',delA:'A.7',tri:'S',wflex:'T1',trunk:'S'},t:'Стопы на месте, корпус с грузом резко поворачивается: бросок выполняют косые мышцы живота и разгибатели спины, поясница скручивается под нагрузкой.'})},
     {n:'Бросок с разворотом стоп',K:K({hg:14,tw:8,yaw:52,...ar}),diff:{obl:['hypd','Тело разворачивается стопами: скручивания в пояснице почти нет.'],lumbD:['hypd',''],ql:['hypd',''],gmed:['hyp','Поворот идёт в тазобедренных суставах.']},
      ph:ph({r:{obl:'S.5',erL:'A.7',gmed:'S',rotH:'S',delA:'A.7',tri:'S',wflex:'T1'},t:'Перед броском стопы переступают, тело разворачивается целиком: поясница остаётся без скручивания.'})}]})()},
 /* ---------- ребёнок на бедре ---------- */
 {id:'l_hipkid',lm:.14,lp:'hand',g:'Поясница: быт',n:'Ребёнок на бедре',t:'Носить ребёнка на бедре',dur:6,ld:.8,src:[16],lim:L_LIM,cam:{loc:[0,1.0,.05],r:.85,rh:.9,az:.6,pol:1.4,cmp:1.4},
  rootFn:(S,P,c,V)=>{footRoot(S,P,c,V);if(P.lean){const p=solePt(mv.side);S.root.premultiply(_m.makeTranslation(p[0],p[1],0).multiply(_m2.makeRotationZ(c.sg*P.lean*.5*D2R)).multiply(_mi.makeTranslation(-p[0],-p[1],0)))}},
  pf:(S,c,show,V)=>{pfFloor(show,.05,1.2,1.2);const R=M.rig[mv.side],e=posePoint(mv.side,3,R.el,S),w=sm((mv.u-.12)/.26),m=V.front?handsMid(S):null,p=V.front?show('child',0,m.y-.04,m.z+.03):show('child',e.x+c.sg*.05,R.hip[1]+.2,(e.z+S.hand.z)/2);p.scale.setScalar(.66*(.2+.8*w))},
  q:[{q:'Вы носите ребёнка на бедре? Всегда на одной стороне? Сколько времени в день?',f:'Подолгу носит ребёнка на одном бедре'},{q:'С какой стороны поясница устаёт или болит сильнее?',f:'Поясница болит сильнее на стороне, противоположной ребёнку'}],
  vars:[
   {n:'На одном бедре',K:hold(P0,{lean:-9,ce:6,el:20,pl:46,fx:102,ir:22,pr:120,fc:40}),ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Ребёнок взят',.38,{bic:'A',brach:'A',delA:'S',trapU:'S',trunk:'S'},'Ребёнка сажают на бедро и прижимают рукой.'],
     ['Ношение на бедре',1,{trunk:'T.7',erL:'T.6',ql:'T.6',gmed:'T.6',tfl:'T.4',bic:'T.8',brach:'T.7',delA:'T.4',trapU:'T.6',wflex:'T.4',obl:'T.5'},'Таз выдвинут в сторону ребёнка, корпус отклонён в противоположную: боковые мышцы туловища и поясницы с одной стороны работают без отдыха, с другой – укорочены. Отводящие мышцы бедра удерживают таз.']]},
   {n:'Перед собой на двух руках',both:1,front:1,K:hold(P0,{fwd:-6,el:22,pl:84,fx:108,ir:26,pr:120,fc:40,sym:true}),
    diff:{trunk:['hypd','Груз по центру: бокового отклонения нет.'],ql:['hypd',''],gmed:['hypd',''],erL:['nd','Груз спереди: в исследовании с грузом в сумке спереди активность разгибателей спины была выше, чем без груза [16]; с ношением на бедре это не сравнивали.']},
    ph:[['Исходная поза',.12,{erL:'T.3'},'Стоит прямо.'],['Ребёнок взят',.38,{bic:'A',brach:'A',delA:'S',trapU:'S'},'Ребёнка берут перед собой двумя руками.'],
     ['Ношение перед собой',1,{erL:'T.8',erT:'T.6',lumbD:'T.5',bic:'T.8',brach:'T.7',delA:'T.5',trapU:'T.6',wflex:'T.4',gmax:'T.3'},'Груз спереди и по центру: корпус отклоняется назад, разгибатели спины работают симметрично.']]}]}
);

/* ---------- поясничный отдел: упражнения ---------- */
const cyc2=(T,B)=>[[0,T],[.08,T],[.4,B],[.5,B],[.85,T],[1,T]],OH={pr:150,fc:92};
const pfBar=(S,show,m,pl)=>{show('barbell',0,m.y,m.z);if(pl){show('plA',.62,m.y,m.z);show('plB',-.62,m.y,m.z)}};
const romRoot=(S,P,c)=>{const H=M.rig[mv.side].hip;S.root.makeTranslation(0,.95,0).multiply(_m.makeRotationX(Math.PI/2)).multiply(_m2.makeTranslation(0,-H[1],-H[2]))};
const supRoot=lieRoot(S=>bpt(0,.92,-.108)(S),S=>bpt(0,1.36,-.128)(S),0,0,true),footHipRoot=lieRoot(soleP,hipP,0,.1,true,1),bridgeRoot=lieRoot(soleP,S=>bpt(0,1.38,-.128)(S),0,.0,true,1),proneRoot2=lieRoot(S=>bpt(0,.9,.09)(S),S=>bpt(0,1.08,.105)(S),0,0,false);
const pfMat=(show,z,l)=>show('pfloor',0,-.012,z||0).scale.set(1.1,.02,l||2.4);
const X_BR={recAbd:'T.5',obl:'T.5',trAbd:'T.5'},ARMX={el:28,pl:95,fx:128,ir:40,pr:120,sym:true},KN={hip:48,knee:96,flat:1,ank:90};
/* становая тяга */
const DL_T={el:0,pl:90,fx:2,...OH,sym:true},DL_S={hip:58,knee:72,flat:1,hg:52,nf:-30,el:52,pl:90,fx:2,...OH,sym:true};
const dlPh=o=>{const e=o||{},m=r=>({...r,...(e.add||{})}),t=s=>e.txt||s;return[
  ['Стойка со штангой',.08,m({erL:'T.4',erT:'T.4',gmax:'T.4',trapU:'T.8',trapM:'T.6',wflex:'T1',quad:'T.3',...(e.top||{})}),e.topT||'Штанга в опущенных руках, корпус выпрямлен. Штанга висит близко к телу: по расчёту момент в пояснице здесь в несколько раз меньше, чем в старте.'],
  ['Опускание',.4,m({erL:'C.7',erT:'C.6',gmax:'C.6',ham:'C.6',quad:'C.6',trapU:'T.6',wflex:'T1',lumbD:'T.6',...X_BR}),t('Таз уходит назад, колени сгибаются, штанга скользит вдоль бёдер и голеней. Разгибатели спины удерживают её прямой.')],
  ['Старт: штанга на полу',.5,m({erL:'T.9',erT:'T.8',quad:'T.6',gmax:'T.6',ham:'T.7',lat:'T.6',trapU:'T.6',trapM:'T.6',rhom:'T.5',wflex:'T1',lumbD:'T.6',ql:'T.5',...X_BR}),t('Стартовое положение: спина прямая, плечи над штангой, штанга у голеней. Разгибатели спины работают статически, широчайшие прижимают штангу к ногам.')],
  ['Подъём',.85,m({erL:'A',quad:'A',gmax:'A.8',ham:'A.8',erT:'A.8',lat:'S',trapU:'S',trapM:'S',addH:'S.5',calf:'S.3',lumbD:'S',ql:'S.5',wflex:'T1',...X_BR}),t('Штангу отрывают ноги, затем корпус выпрямляется. По обзору измерений, разгибатели спины и четырёхглавые в становой тяге активнее, чем большая ягодичная и двуглавая мышца бедра. [26]')],
  ['Стойка со штангой',1,m({erL:'T.4',erT:'T.4',gmax:'T.4',trapU:'T.8',trapM:'T.6',wflex:'T1',quad:'T.3',...(e.top||{})}),e.topT||'Верхняя точка: колени и тазобедренные суставы выпрямлены, штанга близко к телу – спине держать почти нечего.']]};
SCN.push(
 {id:'x_dl',lm:1,g:'Поясница: упражнения',n:'Становая тяга',t:'Делать становую тягу со штангой',dur:5,ld:1,src:[26,25],lim:LX_LIM+' По измерениям внутримышечными электродами, поясничная мышца при подъёме штанги до 100 кг работала слабо [25].',cam:{loc:[0,.75,.15],r:1.0,rh:.95,az:2.05,pol:1.4,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.15,1.7,1.6);pfBar(S,show,handsMid(S),1)},
  q:[{q:'С каким весом и как часто вы делаете становую тягу? Спина в старте прямая или округляется? Штанга идёт вплотную к ногам?',f:'Регулярно делает становую тягу'},{q:'Когда появляется боль – при срыве штанги с пола, в середине или в верхней точке?',f:'Боль в пояснице в определённой фазе тяги'}],
  vars:[
   {n:'Правильно',both:1,K:cyc2(DL_T,DL_S),fit:[['hg',2,18],['knee',2,24,1]],solve:[{t:hw(.2,.225,.11),k:['el','fx']},{t:hw(.2,.225,.11),k:['el','fx']}],ph:dlPh()},
   {n:'Ошибка: круглая спина',both:1,K:cyc2(DL_T,{...DL_S,hg:40,fwd:38,ty1:1.38,nf:-18}),fit:[['hg',2,18],['knee',2,24,1]],solve:[{t:hw(.2,.225,.11),k:['el','fx']},{t:hw(.2,.225,.11),k:['el','fx']}],
    diff:{erL:['nd','Поясница согнута под нагрузкой: мышцы работают в растянутом положении, часть нагрузки переходит на связки и диски. Меняется ли активность – в сверенных источниках не измерено.'],erT:['nd',''],lumbD:['nd',''],lat:['hypd','Плечи выдвинуты вперёд, штанга не прижата к ногам.'],trapM:['hypd','']},
    ph:dlPh({add:{lat:'T.3',trapM:'T.3'},txt:'Ошибка: спина в старте округлена и остаётся круглой при срыве. Мышцы спины тянут штангу из растянутого положения, нагрузку делят с ними связки и диски поясницы – атлас её не отображает.'})},
   {n:'Ошибка: штанга далеко от ног',both:1,K:cyc2(DL_T,{...DL_S,hg:56,el:70}),fit:[['hg',2,18],['knee',2,24,1]],solve:[{t:hw(.2,.225,.2),k:['el','fx']},{t:hw(.2,.225,.2),k:['el','fx']}],
    diff:{erL:['hyp','Штанга дальше от поясницы: плечо силы больше, момент растёт пропорционально расстоянию. Это механика; активность не измерялась.'],erT:['hyp',''],lat:['hypd','Широчайшие не прижимают штангу к ногам.'],delA:['hyp','Руки удерживают штангу впереди.']},
    ph:dlPh({add:{lat:'T.2',delA:'T.5'},txt:'Ошибка: штанга стоит и идёт на расстоянии от голеней. Чем дальше она от тела, тем больше момент, который должны уравновесить разгибатели спины.'})},
   {n:'Ошибка: таз поднимается первым',both:1,K:[[0,DL_T],[.08,DL_T],[.4,DL_S],[.5,DL_S],[.64,{hip:24,knee:28,flat:1,hg:76,nf:-34,el:78,pl:90,fx:2,...OH,sym:true}],[.85,DL_T],[1,DL_T]],fit:[['hg',2,18],['knee',2,24,1]],solve:[{t:hw(.2,.225,.11),k:['el','fx']},{t:hw(.2,.225,.11),k:['el','fx']}],
    diff:{quad:['hypd','Колени выпрямляются раньше, чем поднимается штанга: ноги выключаются из подъёма.'],erL:['hyp','Корпус остаётся почти горизонтальным со штангой в руках: весь подъём достаётся спине и задней поверхности бедра.'],ham:['hyp',''],gmax:['hyp','']},
    ph:dlPh({txt:'Ошибка: в начале подъёма таз уходит вверх, а штанга почти не движется. Дальше её поднимают уже не ноги, а разгибатели спины, ягодичные и мышцы задней поверхности бедра.'})},
   {n:'Ошибка: переразгиб вверху',both:1,K:cyc2({...DL_T,hg:-7,fwd:-16,pt:8,ty1:1.3},DL_S),fit:[['hg',2,18],['knee',2,24,1]],solve:[{t:hw(.2,.225,.11),k:['el','fx']},{t:hw(.2,.225,.11),k:['el','fx']}],
    diff:{erL:['nd','Корпус отклоняется назад за вертикаль, поясница прогибается. По расчёту момент для мышц спины при этом не растёт: нагрузка смещается на суставы позвонков, атлас её не отображает. Активность мышц для этой ошибки не измерялась.'],gmax:['hypd','Движение заканчивается в пояснице, а не в тазобедренных суставах.'],recAbd:['hypd','']},
    ph:dlPh({top:{erL:'T.5',gmax:'T.3',recAbd:'T.2'},topT:'Ошибка: в верхней точке корпус отклонён назад, поясница прогнута под весом штанги. Тазобедренные суставы не доразогнуты ягодичными – движение «добирает» поясница, нагрузка ложится на суставы позвонков.'})}]},
 /* ---------- приседания ---------- */
 {id:'x_sq',lm:.8,lp:'back',g:'Поясница: упражнения',n:'Приседания со штангой',t:'Приседать со штангой на плечах',dur:5,ld:1,src:[],lim:LX_LIM,cam:{loc:[0,.85,.05],r:1.05,rh:1.0,az:2.05,pol:1.4,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.1,1.7,1.5);pfBar(S,show,trunkPt(new THREE.Vector3(0,1.4,-.108),S),1)},
  q:[{q:'С каким весом и до какой глубины вы приседаете? В нижней точке таз подкручивается под себя? Корпус сильно наклоняется вперёд?',f:'Регулярно приседает со штангой'},{q:'Где появляется боль – в пояснице, в тазобедренных суставах, в коленях? В нижней точке или при подъёме?',f:'Боль в пояснице в нижней точке приседа'}],
  vars:(()=>{const BA={el:62,pl:8,fx:142,ir:-62,pr:150,fc:80,sym:true},T={...BA},B={hip:98,knee:124,flat:1,hg:30,nf:-12,...BA},ph=o=>{const e=o||{},m=r=>({...r,...(e.add||{})}),t=s=>e.txt||s,ST={erT:'T.7',trapU:'T.6',trapM:'T.6',rhom:'T.5',...X_BR};return[
     ['Стойка',.08,m({erL:'T.4',quad:'T.3',gmax:'T.3',calf:'T.3',...ST,erT:'T.5'}),'Штанга на плечах, корпус выпрямлен: вес идёт вдоль позвоночника, мышцы спины только удерживают равновесие.'],
     ['Опускание',.4,m({quad:'C.7',gmax:'C.6',addH:'C.4',erL:'T.8',ham:'T.4',calf:'T.4',tibA:'T.4',lumbD:'T.6',...ST}),t('Колени и тазобедренные суставы сгибаются, таз уходит назад и вниз. Четырёхглавые и ягодичные тормозят опускание, разгибатели спины удерживают её прямой.')],
     ['Нижняя точка',.5,m({quad:'T1',gmax:'T.9',addH:'T.6',erL:'T.9',ham:'T.5',calf:'T.4',tibA:'T.5',lumbD:'T.6',...ST}),t('Бёдра параллельны полу или ниже: четырёхглавые и ягодичные растянуты и держат вес, поясница сохраняет естественный прогиб.')],
     ['Подъём',.85,m({quad:'A',gmax:'A',addH:'S',ham:'S.5',erL:'A.8',calf:'S.4',lumbD:'S',...ST}),t('Колени разгибают четырёхглавые, тазобедренные суставы – ягодичные и приводящие; разгибатели спины удерживают наклон корпуса со штангой.')],
     ['Стойка',1,m({erL:'T.4',quad:'T.3',gmax:'T.3',calf:'T.3',...ST,erT:'T.5'}),'Стойка со штангой.']]};
    return[{n:'Правильно',both:1,K:cyc2(T,B),ph:ph()},
     {n:'Ошибка: таз подкручивается внизу',both:1,K:cyc2(T,{...B,hip:104,knee:128,pt:-18,fwd:18,ty1:1.22}),diff:{erL:['nd','В нижней точке поясница сгибается под нагрузкой: разгибатели растянуты, часть нагрузки переходит на связки и диски. Активность для этой ошибки в сверенных источниках не измерена.'],lumbD:['nd',''],gmax:['nd','']},
      ph:ph({txt:'Ошибка: в нижней точке таз подкручивается под себя, поясничный прогиб исчезает и поясница сгибается со штангой на плечах. Нагрузку на диски и связки атлас не отображает.'})},
     {n:'Ошибка: корпус заваливается вперёд',both:1,K:cyc2(T,{...B,hip:68,knee:92,hg:58,nf:-34}),diff:{erL:['hyp','Корпус почти горизонтален: штанга далеко от поясницы, плечо силы больше.'],erT:['hyp',''],gmax:['hyp',''],ham:['hyp',''],quad:['hypd','Колени согнуты меньше: ноги делают меньше работы.']},
      ph:ph({txt:'Ошибка: таз остаётся высоко, корпус сильно наклоняется вперёд. Присед превращается в наклон со штангой: работа переходит с четырёхглавых на разгибатели спины и заднюю поверхность бедра.'})},
     {n:'Ошибка: неполная амплитуда',both:1,K:cyc2(T,{...B,hip:48,knee:60,hg:20,nf:-8}),diff:{gmax:['hypd','Тазобедренные суставы согнуты мало: ягодичные не доходят до растянутого положения.'],addH:['hypd',''],quad:['nd',''],erL:['hypd','Наклон корпуса меньше.']},
      ph:ph({txt:'Ошибка: присед на четверть амплитуды. Ягодичные и приводящие работают в коротком диапазоне.'})}]})()},
 /* ---------- гиперэкстензия и лодочка ---------- */
 {id:'x_hyp',g:'Поясница: упражнения',n:'Гиперэкстензия и «лодочка»',t:'Делать гиперэкстензию или «лодочку»',dur:5,ld:.85,lie:1,src:[27,28],lim:LX_LIM,hide:HB,cam:{loc:[0,.95,.25],r:1.0,rh:.8,az:2.0,pol:1.35,cmp:1.5},rootFn:romRoot,
  pf:(S,c,show,V)=>{if(V.mat){pfMat(show,.2);return}show('pfloor',0,-.012,0).scale.set(1.1,.02,2.4);show('wA',0,.84,-.27).scale.set(.42,.08,.3);show('wB',0,1.05,-.86).scale.set(.42,.07,.1);show('wC',0,.42,-.5).scale.set(.1,.84,.9)},
  q:[{q:'Вы делаете гиперэкстензию или «лодочку»? До какой точки поднимаете корпус – до прямой линии или выше?',f:'Делает гиперэкстензию с подъёмом выше прямой линии'},{q:'После упражнения остаётся ощущение сжатия или боли в пояснице?',f:'После разгибаний остаётся боль в пояснице'}],
  vars:(()=>{const UP={...ARMX},DN={hg:62,fwd:8,nf:-6,...ARMX},ph=o=>{const e=o||{},m=r=>({...r,...(e.add||{})});return[
     ['Прямая линия',.08,m({erL:'T.7',erT:'T.6',gmax:'T.7',ham:'T.7',lumbD:'T.5',...(e.top||{})}),e.topT||'Корпус на одной линии с ногами: его удерживают разгибатели спины, ягодичные и мышцы задней поверхности бедра.'],
     ['Опускание',.4,m({erL:'C.6',erT:'C.5',gmax:'C.6',ham:'C.6'}),e.dnT||'Корпус опускается, сгибаясь в тазобедренных суставах, спина остаётся прямой.'],
     ['Нижняя точка',.5,m({erL:'T.5',erT:'T.4',ham:'T.6',gmax:'T.4',...(e.lo||{})}),e.loT||'Корпус внизу, мышцы задней поверхности бедра и ягодичные растянуты.'],
     ['Подъём',.85,m({gmax:'A',ham:'A',erL:'A.8',erT:'S',lumbD:'S',...(e.up||{})}),e.upT||'Корпус поднимают ягодичные и мышцы задней поверхности бедра, разгибатели спины удерживают её прямой.'],
     ['Прямая линия',1,m({erL:'T.7',erT:'T.6',gmax:'T.7',ham:'T.7',lumbD:'T.5',...(e.top||{})}),e.topT||'Подъём заканчивается на прямой линии.']]};
    return[{n:'До прямой линии',both:1,K:cyc2(UP,DN),ph:ph()},
     {n:'Ошибка: переразгиб вверху',both:1,K:cyc2({hg:-8,fwd:-24,ty1:1.3,nf:-22,...ARMX},DN),diff:{erL:['hyp','Корпус поднят выше прямой линии: поясница прогибается, разгибатели работают в укороченном положении. В измерениях упражнения с активным разгибанием корпуса давали наибольшее сжатие поясничного отдела и наибольшую активность разгибателей. [27]'],erT:['hyp',''],gmax:['nd','']},
      ph:ph({top:{erL:'T1',erT:'T.9'},topT:'Ошибка: корпус поднят выше линии ног, поясница прогнута. Суставы поясницы сжимаются; чем выше подъём, тем больше сжатие [27].'})},
     {n:'Ошибка: движение спиной',both:1,K:cyc2(UP,{hg:20,fwd:50,ty1:1.4,nf:10,...ARMX}),diff:{gmax:['hypd','Тазобедренные суставы почти не двигаются.'],ham:['hypd',''],erL:['hyp','Спина сгибается и разгибается под весом корпуса: работу делают разгибатели, а не ягодичные.'],erT:['hyp','']},
      ph:ph({lo:{erL:'T.4',erT:'T.4',ham:'T.3',gmax:'T.2'},loT:'Ошибка: корпус не складывается в тазобедренных суставах, а скругляется в спине.',up:{erL:'A',erT:'A',gmax:'S.4',ham:'S.4'},upT:'Спина разгибается из согнутого положения: работают разгибатели спины, ягодичные почти не участвуют.',dnT:'Спина округляется, таз остаётся на месте.'})},
     {n:'«Лодочка» на полу',both:1,mat:1,rootFn:proneRoot2,cam:{loc:[0,1.05,.12],r:.95,rh:.6,az:2.0,pol:1.3,cmp:1.5},K:[[0,{ank:62,el:150,pl:70,fx:20,pr:150,sym:true}],[.1,{ank:62,el:150,pl:70,fx:20,pr:150,sym:true}],[.35,{ank:62,fwd:-26,ty0:1.04,ty1:1.4,hip:-15,nf:-22,el:158,pl:70,fx:14,pr:150,sym:true}],[.85,{ank:62,fwd:-26,ty0:1.04,ty1:1.4,hip:-15,nf:-22,el:158,pl:70,fx:14,pr:150,sym:true}],[1,{ank:62,el:150,pl:70,fx:20,pr:150,sym:true}]],
      diff:{erL:['nd','Отдельное упражнение: с гиперэкстензией его не сравнивали. В измерениях упражнения с активным разгибанием корпуса давали наибольшее сжатие поясничного отдела. [27]'],gmax:['nd',''],ham:['nd','']},
      ph:[['Лёжа на животе',.1,{},'Лежит на животе, руки вытянуты вперёд.'],['Подъём',.35,{erL:'A',erT:'A',gmax:'A.8',ham:'S',lumbD:'S',trapL:'S',trapM:'S',delP:'S.5',nkExt:'S'},'Грудь и ноги одновременно отрываются от пола: работают разгибатели спины по всей длине и ягодичные.'],
       ['Удержание',.85,{erL:'T1',erT:'T1',gmax:'T.8',ham:'T.6',lumbD:'T.7',trapL:'T.6',trapM:'T.6',delP:'T.5',nkExt:'T.6'},'Корпус и ноги удерживаются над полом, поясница в крайнем прогибе. Одновременный подъём ног лёжа на животе давал наибольшую активность поверхностных разгибателей поясницы [28]; сжатие поясничного отдела в таких упражнениях наибольшее [27].'],['Опускание',1,{erL:'C.6',erT:'C.6',gmax:'C.5'},'Корпус и ноги опускаются на пол.']]}]})()}
);

/* ---------- скручивания и подъём ног ---------- */
const absK=(R,W)=>[[0,R],[.1,R],[.32,W],[.85,W],[1,R]],HH={el:62,pl:14,fx:142,ir:-52,pr:150,sym:true},SIDE0={el:6,pl:20,fx:6,pr:150,sym:true};
SCN.push(
 {id:'x_abs',g:'Поясница: упражнения',n:'Скручивания и подъём ног',t:'Качать пресс: скручивания, подъём корпуса, подъём ног',dur:5,ld:.85,lie:1,src:[25],lim:LX_LIM+' Про поясничную мышцу – по измерениям внутримышечными электродами у восьми человек [25].',cam:{loc:[0,1.0,.1],r:.95,rh:.6,az:.9,pol:1.2,cmp:1.5},rootFn:footHipRoot,
  pf:(S,c,show,V)=>pfMat(show,-.5),
  q:[{q:'Какие упражнения на пресс вы делаете – скручивания, полный подъём корпуса, подъём прямых ног? Поясница при этом прижата к полу?',f:'Делает подъёмы корпуса или прямых ног на пресс'},{q:'Где чувствуете работу – в животе, в передней части бёдер или в пояснице?',f:'В упражнениях на пресс устаёт поясница или передняя часть бёдер'}],
  vars:[
   {n:'Скручивание',both:1,K:absK({...KN,...ARMX},{...KN,fwd:36,ty0:1.12,ty1:1.42,nf:16,...ARMX}),ph:[['Лёжа на спине',.1,{},'Лежит на спине, колени согнуты, стопы на полу.'],
     ['Подъём лопаток',.32,{recAbd:'A',obl:'S',trAbd:'S.4',scm:'S.5',ilio:'T.15'},'Грудная клетка подтягивается к тазу, от пола отрываются только голова и лопатки: работает прямая мышца живота, помогают косые.'],
     ['Удержание',.85,{recAbd:'T1',obl:'T.7',trAbd:'T.4',scm:'T.5',ilio:'T.15'},'Поясница остаётся на полу. В измерениях поясничная мышца при таком скручивании работала слабо – меньше 10 % максимума. [25]'],['Опускание',1,{recAbd:'C.6',obl:'C.4'},'Лопатки опускаются на пол.']]},
   {n:'Полный подъём корпуса',both:1,K:absK({...KN,...ARMX},{...KN,hg:64,fwd:22,ty0:1.0,ty1:1.4,nf:10,...ARMX}),
    diff:{ilio:['up','Корпус поднимается сгибанием в тазобедренных суставах: во всех вариантах полного подъёма поясничная мышца работала на 15–35 % максимума против менее 10 % при скручивании. [25]'],quad:['hyp','Прямая мышца бедра помогает сгибать тазобедренные суставы.'],recAbd:['nd','']},
    ph:[['Лёжа на спине',.1,{},'Лежит на спине, колени согнуты, стопы на полу.'],['Подъём корпуса',.32,{recAbd:'A',obl:'S',ilio:'A.8',quad:'S.5',tfl:'S.4',scm:'S.5',trAbd:'S.4'},'После отрыва лопаток корпус поднимают уже мышцы, сгибающие тазобедренные суставы, – подвздошно-поясничная и прямая мышца бедра. Поясничная мышца тянет поясничные позвонки вперёд.'],
     ['Верхняя точка',.85,{recAbd:'T.6',obl:'T.5',ilio:'T.7',quad:'T.4'},'Корпус поднят до сидячего положения.'],['Опускание',1,{recAbd:'C.6',ilio:'C.6',obl:'C.4'},'Корпус опускается под контролем мышц живота и сгибателей бедра.']]},
   {n:'Подъём прямых ног',both:1,rootFn:supRoot,cam:{loc:[0,.8,.25],r:1.2,rh:.7,az:.9,pol:1.2,cmp:1.5},K:absK({...SIDE0},{hip:70,knee:6,...SIDE0}),
    diff:{ilio:['hyp','Ноги – длинный рычаг: их поднимают сгибатели тазобедренных суставов.'],quad:['hyp',''],recAbd:['nd','Мышцы живота работают статически – удерживают таз и поясницу.']},
    ph:[['Лёжа на спине',.1,{},'Лежит на спине, ноги прямые.'],['Подъём ног',.32,{ilio:'A',quad:'A.7',tfl:'S',addH:'S.4',recAbd:'T.8',obl:'T.7',trAbd:'T.5'},'Прямые ноги поднимают подвздошно-поясничная и прямая мышца бедра. Мышцы живота не двигают корпус, а удерживают таз, чтобы поясница не прогнулась.'],
     ['Ноги вверху',.85,{ilio:'T.5',quad:'T.4',recAbd:'T.5',obl:'T.4'},'Ноги подняты: рычаг короче, удерживать легче.'],['Опускание ног',1,{ilio:'C.7',quad:'C.6',recAbd:'T.9',obl:'T.8'},'Самая трудная часть: ноги опускаются, и мышцам живота всё тяжелее удерживать поясницу у пола.']]},
   {n:'Ошибка: поясница отрывается от пола',both:1,rootFn:supRoot,cam:{loc:[0,.8,.25],r:1.2,rh:.7,az:.9,pol:1.2,cmp:1.5},K:absK({...SIDE0},{hip:34,knee:4,pt:16,fwd:-12,ty1:1.3,...SIDE0}),
    diff:{recAbd:['hypd','Мышцы живота не удержали таз: он наклонился вперёд вслед за ногами.'],obl:['hypd',''],ilio:['hyp','Поясничная мышца тянет поясничные позвонки вперёд и вниз.'],erL:['nd','Поясница прогнута; работают ли при этом разгибатели – данных нет.']},
    ph:[['Лёжа на спине',.1,{},'Лежит на спине, ноги прямые.'],['Подъём ног',.32,{ilio:'A',quad:'A.7',tfl:'S',recAbd:'T.4',obl:'T.3'},'Ошибка: ноги поднимаются, а поясница отрывается от пола и прогибается.'],
     ['Ноги невысоко над полом',.85,{ilio:'T1',quad:'T.7',recAbd:'T.4',obl:'T.3',erL:'T.3'},'Ноги низко над полом – рычаг наибольший. Таз наклонён вперёд, поясница висит в прогибе: мышцы живота не справились с тягой сгибателей бедра.'],['Опускание ног',1,{ilio:'C.7',quad:'C.6'},'Ноги опускаются.']]},
   {n:'Ошибка: рывок головой',both:1,K:absK({...KN,...HH},{...KN,hg:58,fwd:24,ty0:1.0,ty1:1.4,nf:42,np:3,...HH,el:70,pl:40}),
    diff:{nkExt:['hyp','Руки тянут голову вперёд: шея согнута до упора.'],scm:['hyp',''],recAbd:['hypd','Часть подъёма выполняется рывком рук и шеи.'],ilio:['up','Полный подъём корпуса: поясничная мышца работает активнее, чем при скручивании. [25]']},
    ph:[['Лёжа на спине',.1,{},'Лежит на спине, руки за головой.'],['Подъём рывком',.32,{recAbd:'A.7',ilio:'A.8',quad:'S.5',scm:'A.7',obl:'S',delP:'S.4'},'Ошибка: подъём начинается с рывка головой, руки тянут затылок вперёд.'],
     ['Верхняя точка',.85,{recAbd:'T.5',ilio:'T.7',nkExt:'T.7',scm:'T.4'},'Шея согнута до упора под тягой рук.'],['Опускание',1,{recAbd:'C.6',ilio:'C.6'},'Корпус опускается.']]}]},
 /* ---------- ягодичный мост ---------- */
 {id:'x_bridge',g:'Поясница: упражнения',n:'Ягодичный мост',t:'Делать ягодичный мост',dur:5,ld:.8,lie:1,src:[24],lim:LX_LIM+' Мост входил в измерения активности мышц в упражнениях [24]; уровни здесь – условная шкала.',cam:{loc:[0,.95,.1],r:.95,rh:.6,az:.9,pol:1.2,cmp:1.5},rootFn:bridgeRoot,
  pf:(S,c,show,V)=>pfMat(show,-.6),
  q:[{q:'Вы делаете ягодичный мост? Где чувствуете работу – в ягодицах, в задней поверхности бедра или в пояснице?',f:'В ягодичном мосте работает поясница, а не ягодицы'}],
  vars:(()=>{const NFB=30,R={hip:46,knee:104,flat:1,ank:90,...SIDE0},ph=o=>{const e=o||{},m=r=>({...r,...(e.add||{})});return[
     ['Лёжа на спине',.1,{},'Лежит на спине, колени согнуты, стопы на полу.'],['Подъём таза',.32,m({gmax:'A',ham:'A.7',erL:'S.6',lumbD:'S.5',addH:'S.4',quad:'S.3',...X_BR}),e.upT||'Таз поднимают ягодичные, им помогают мышцы задней поверхности бедра. Мышцы живота и спины удерживают корпус прямым.'],
     ['Верхняя точка',.85,m({gmax:'T1',ham:'T.7',erL:'T.6',lumbD:'T.5',addH:'T.4',quad:'T.3',...X_BR}),e.topT||'Плечи, таз и колени на одной линии: вес удерживают ягодичные.'],['Опускание',1,m({gmax:'C.6',ham:'C.5'}),'Таз опускается на пол.']]};
    return[{n:'Правильно',both:1,K:absK(R,{hip:4,knee:84,flat:1,ank:90,nf:NFB,...SIDE0}),ph:ph()},
     {n:'Ошибка: переразгиб поясницы',both:1,K:absK(R,{hip:14,knee:90,flat:1,ank:90,fwd:-22,ty0:1.0,ty1:1.3,pt:10,nf:NFB+8,...SIDE0}),diff:{erL:['hyp','Таз поднят выше прямой линии за счёт прогиба в пояснице.'],lumbD:['hyp',''],gmax:['hypd','Тазобедренные суставы не доразогнуты: ягодичные работают меньше.'],recAbd:['hypd','']},
      ph:ph({add:{erL:'T.9',gmax:'T.6',recAbd:'T.2'},topT:'Ошибка: вместо разгибания в тазобедренных суставах прогибается поясница. Рёбра раскрыты, мышцы живота расслаблены, работу ягодичных забирают разгибатели спины.',upT:'Таз идёт вверх, поясница прогибается.'})},
     {n:'Ошибка: стопы далеко от таза',both:1,K:absK({hip:34,knee:68,flat:1,ank:90,...SIDE0},{hip:-4,knee:48,flat:1,ank:90,nf:NFB,...SIDE0}),diff:{ham:['hyp','Колени согнуты мало: мост удерживают мышцы задней поверхности бедра, нередко до судороги.'],gmax:['hypd',''],calf:['hyp','']},
      ph:ph({add:{ham:'T1',gmax:'T.6',calf:'T.4'},topT:'Ошибка: стопы стоят далеко, колени почти прямые. Основную работу берут мышцы задней поверхности бедра, ягодичные участвуют меньше.'})}]})()},
 /* ---------- птица-собака ---------- */
 {id:'x_bird',g:'Поясница: упражнения',n:'«Птица-собака»',t:'Поднимать противоположные руку и ногу на четвереньках',dur:5,ld:.7,lie:1,src:[24,27],lim:LX_LIM,hide:HB,cam:{loc:[0,.75,.2],r:1.0,rh:.7,az:2.2,pol:1.25,cmp:1.5},rootFn:kneeRoot,
  pf:(S,c,show,V)=>{const p=wpt(S,0,0,0);show('pfloor',0,M.min[1]-.012,M.rig[mv.side].kn[2]+.2).scale.set(1.1,.02,2.4)},
  q:[{q:'Вы делаете упражнение на четвереньках с подъёмом руки и ноги? Поясница при этом остаётся неподвижной или прогибается?',f:'В упражнении на четвереньках прогибается поясница'}],
  vars:(()=>{const Q={hg:79,knee:92,ank:80,nf:-24,el:88,pl:90,fx:2,pr:150,wf:-78,sym:true},W={hg:79,knee:92,ank:80,nf:-24,hipO:-79,kneeO:4,ankO:30,el:166,pl:90,fx:2,pr:150,o:{el:88,pl:90,fx:2,pr:150,wf:-78}},ph=o=>{const e=o||{},m=r=>({...r,...(e.add||{})});return[
     ['На четвереньках',.1,{serr:'T.5',tri:'T.3',recAbd:'T.3',obl:'T.3',erL:'T.3',quad:'T.2'},'Опора на ладони и колени, спина прямая.'],['Подъём руки и ноги',.32,m({gmax:'A.8',ham:'S.6',delA:'A.7',trapL:'S',erL:'S.7',lumbD:'S',obl:'S.6',trAbd:'S.5',gmed:'S.5',serr:'T.7',tri:'T.4'}),e.upT||'Рука вытягивается вперёд, противоположная нога – назад. Ногу поднимают большая ягодичная и мышцы задней поверхности бедра, корпус не даёт себе развернуться.'],
     ['Удержание',.85,m({gmax:'T.8',ham:'T.5',delA:'T.6',trapL:'T.5',erL:'T.6',lumbD:'T.6',obl:'T.6',trAbd:'T.5',gmed:'T.6',serr:'T.7',tri:'T.4',recAbd:'T.3'}),e.topT||'Корпус неподвижен, таз не поворачивается. Подъём ноги при неподвижной спине нагружает мышцы спины неодинаково с двух сторон и даёт меньшую нагрузку на поясницу, чем разгибания корпуса; добавление руки увеличивает нагрузку. [27]'],['Возврат',1,{gmax:'C.5',delA:'C.4'},'Рука и нога возвращаются на пол.']]};
    return[{n:'Правильно',both:1,K:absK(Q,W),ph:ph()},
     {n:'Ошибка: провис поясницы',both:1,K:absK(Q,{...W,fwd:-18,pt:10,ty1:1.3,hipO:-92}),diff:{recAbd:['hypd','Мышцы живота не удерживают корпус: поясница провисает.'],obl:['hypd',''],trAbd:['hypd',''],erL:['nd','Поясница прогнута под весом корпуса и ноги; рост активности разгибателей не показан.']},
      ph:ph({add:{recAbd:'T.15',obl:'T.3',trAbd:'T.2'},topT:'Ошибка: живот провисает, поясница прогибается. Нога поднята за счёт прогиба, а не разгибания в тазобедренном суставе.'})},
     {n:'Ошибка: нога высоко, таз развёрнут',both:1,K:absK(Q,{...W,hipO:-101,tw:-20,fwd:-14,ty1:1.3}),diff:{erL:['hyp','Нога поднята выше линии корпуса: таз разворачивается, поясница прогибается и скручивается.'],lumbD:['hyp',''],obl:['hypd','Корпус не удержан от поворота.'],gmed:['hypd','']},
      ph:ph({add:{erL:'T.8',lumbD:'T.8',obl:'T.3'},topT:'Ошибка: нога поднята слишком высоко, таз раскрывается в сторону. Поясница одновременно прогнута и скручена.'})}]})()},
 /* ---------- боковая планка ---------- */
 {id:'x_side',g:'Поясница: упражнения',n:'Боковая планка',t:'Стоять в боковой планке',dur:6,ld:.85,lie:1,src:[25,23,28],lim:LX_LIM,cam:{loc:[0,.95,.05],r:1.0,rh:.75,az:.35,pol:1.25,cmp:1.5},rootFn:sideRoot(.05),
  pf:(S,c,show,V)=>show('pfloor',0,-.012,0).scale.set(2.6,.02,1.0),
  q:[{q:'Вы делаете боковую планку? Сколько держите на каждом боку – одинаково или один бок слабее?',f:'В боковой планке один бок заметно слабее'}],
  vars:(()=>{const SP={el:76,pl:4,fx:90,pr:150,nt:0,o:{el:6,pl:10,fx:20,pr:150}},R0={obl:'T1',ql:'T.9',trAbd:'T.6',gmed:'T.8',gmin:'T.6',tfl:'T.5',erL:'T.5',lat:'T.5',serr:'T.7',delM:'T.6',supra:'T',infra:'T',subsc:'T',recAbd:'T.4',gmax:'T.4'};
    return[stat('Правильно',SP,R0,'Опора на предплечье и стопы, тело – прямая линия. Таз от провисания удерживают косые мышцы живота и квадратная мышца поясницы нижней стороны, бедро – средняя ягодичная. По измерениям это лучший способ нагрузить мышцы живота при слабой работе поясничной мышцы [25]; квадратная мышца поясницы сильнее всего работала при боковом наклоне лёжа на боку [28].'),
     stat('Ошибка: таз провисает',{...SP,lean:16,ty1:1.3},{...R0,obl:'T.4',ql:'T.4',gmed:'T.4',trAbd:'T.3'},'Ошибка: таз опускается к полу, корпус прогибается вбок. Боковые мышцы туловища не удерживают линию, тело висит на плече и связках.',{diff:{obl:['hypd','Таз провис: боковые мышцы живота не удерживают прямую линию.'],ql:['hypd',''],gmed:['hypd',''],delM:['nd','']}}),
     stat('Ошибка: таз уходит назад',{...SP,hg:26},{...R0,obl:'T.6',ql:'T.6',gmax:'T.2',ilio:'T.4'},'Ошибка: тело сложено в тазобедренных суставах, таз отведён назад. Удерживать позу легче, нагрузка на боковые мышцы меньше.',{diff:{obl:['hypd','Тело сложено: рычаг короче.'],ql:['hypd',''],gmax:['hypd','']}})]})()},
 /* ---------- тяга в наклоне ---------- */
 {id:'x_row',lm:.5,g:'Поясница: упражнения',n:'Тяга штанги в наклоне',t:'Делать тягу штанги в наклоне',dur:4,ld:1,src:[],lim:LX_LIM,cam:{loc:[0,.85,.15],r:1.0,rh:.95,az:2.05,pol:1.4,cmp:1.5},rootFn:footRoot,
  pf:(S,c,show,V)=>{pfFloor(show,.15,1.7,1.6);pfBar(S,show,handsMid(S),1)},
  q:[{q:'С каким весом вы делаете тягу в наклоне? Спина прямая всё время или округляется? Помогаете себе рывком корпуса?',f:'Делает тягу в наклоне с рывком корпуса или круглой спиной'}],
  vars:(()=>{const BD={hg:58,knee:24,hip:12,flat:1,nf:-32},T={...BD,el:58,pl:90,fx:2,...OH,sym:true},B={...BD,el:10,pl:90,fx:104,...OH,sym:true},K=(a,b)=>[[0,a],[.1,a],[.45,b],[.55,b],[.9,a],[1,a]],ST={erL:'T1',erT:'T.9',lumbD:'T.6',gmax:'T.6',ham:'T.7',quad:'T.3',wflex:'T1',...X_BR},ph=o=>{const e=o||{},m=r=>({...r,...(e.add||{})});return[
     ['Штанга в опущенных руках',.1,m({lat:'T.4',trapM:'T.4',...ST}),e.t0||'Корпус наклонён, спина прямая, штанга висит в прямых руках. Разгибатели спины удерживают наклон статически всё упражнение.'],
     ['Тяга к животу',.45,m({lat:'A',rhom:'A',trapM:'A',delP:'A.8',bic:'A.8',brach:'A.8',trapL:'S',tmaj:'S',infra:'S.5',...ST}),e.t1||'Широчайшие и задние части дельтовидных тянут локти назад, ромбовидные и средняя часть трапециевидной сводят лопатки, сгибатели локтя помогают.'],
     ['Штанга у живота',.55,m({lat:'T1',rhom:'T.9',trapM:'T.9',delP:'T.7',bic:'T.7',brach:'T.7',...ST}),'Лопатки сведены, штанга у живота.'],
     ['Опускание',.9,m({lat:'C.65',rhom:'C.5',trapM:'C.5',bic:'C.5',...ST}),'Штанга опускается под контролем.'],['Штанга в опущенных руках',1,m({lat:'T.4',trapM:'T.4',...ST}),'Руки прямые.']]};
    return[{n:'Правильно',both:1,K:K(T,B),ph:ph()},
     {n:'Ошибка: круглая спина',both:1,K:K({...T,hg:44,fwd:36,ty1:1.38,nf:-18,el:66},{...B,hg:44,fwd:36,ty1:1.38,nf:-18}),diff:{erL:['nd','Спина согнута под нагрузкой: мышцы работают в растянутом положении, часть нагрузки переходит на связки и диски. Активность для этой ошибки не измерена.'],erT:['nd',''],trapM:['hypd','Лопатки не сводятся до конца.'],rhom:['hypd','']},
      ph:ph({t0:'Ошибка: спина округлена весь подход. Вес штанги и корпуса удерживают растянутые мышцы спины вместе со связками и дисками.'})},
     {n:'Ошибка: рывок корпусом',both:1,K:K(T,{...B,hg:32,knee:14,hip:6}),diff:{erL:['hyp','Штангу забрасывают рывком корпуса: разгибатели спины работают динамически под весом.'],gmax:['hyp',''],ham:['hyp',''],lat:['hypd','Широчайшим достаётся меньше работы.'],rhom:['hypd','']},
      ph:ph({t1:'Ошибка: штангу поднимают не руки и спина, а рывок корпуса вверх. Поясница разгибается под нагрузкой и на скорости.'})}]})()},
 /* ---------- мёртвый жук ---------- */
 {id:'x_bug',g:'Поясница: упражнения',n:'«Мёртвый жук»',t:'Лёжа на спине опускать противоположные руку и ногу',dur:5,ld:.65,lie:1,src:[],lim:LX_LIM,cam:{loc:[0,1.05,.25],r:.95,rh:.65,az:.9,pol:1.15,cmp:1.5},rootFn:supRoot,
  pf:(S,c,show,V)=>pfMat(show,-.4),
  q:[{q:'Вы делаете упражнение лёжа на спине с опусканием руки и ноги? Удаётся ли держать поясницу прижатой к полу?',f:'В упражнении лёжа на спине поясница отрывается от пола'}],
  vars:(()=>{const R={hip:90,knee:90,el:88,pl:90,fx:4,pr:150,sym:true},W={hip:90,knee:90,hipO:14,kneeO:8,el:168,pl:90,fx:2,pr:150,o:{el:88,pl:90,fx:4,pr:150}},ph=o=>{const e=o||{},m=r=>({...r,...(e.add||{})});return[
     ['Исходное положение',.1,{recAbd:'T.5',obl:'T.5',trAbd:'T.5',ilio:'T.5',quad:'T.3',delA:'T.3'},'Лежит на спине, руки подняты вверх, ноги согнуты под прямым углом. Поясница прижата к полу.'],
     ['Опускание руки и ноги',.32,m({recAbd:'T.8',obl:'T.8',trAbd:'T.7',ilio:'C.6',quad:'C.5',delA:'C.4',lat:'S.3'}),e.t||'Рука уходит за голову, противоположная нога выпрямляется и опускается. Чем длиннее рычаг, тем сильнее мышцам живота приходится удерживать таз и поясницу.'],
     ['Удержание',.85,m({recAbd:'T.9',obl:'T.9',trAbd:'T.8',ilio:'T.8',quad:'T.6',delA:'T.3'}),e.t2||'Нога почти прямая и низко над полом: поясница остаётся прижатой за счёт мышц живота.'],['Возврат',1,{ilio:'A.6',quad:'S.5',recAbd:'T.6',obl:'T.6'},'Рука и нога возвращаются в исходное положение.']]};
    return[{n:'Правильно',both:1,K:absK(R,W),ph:ph()},
     {n:'Ошибка: поясница отрывается от пола',both:1,K:absK(R,{...W,pt:16,fwd:-12,ty1:1.3}),diff:{recAbd:['hypd','Мышцы живота не удержали таз: поясница прогнулась вслед за ногой.'],obl:['hypd',''],trAbd:['hypd',''],ilio:['hyp','Сгибатели бедра тянут таз и поясничные позвонки вперёд.'],erL:['nd','']},
      ph:ph({add:{recAbd:'T.4',obl:'T.4',trAbd:'T.3',ilio:'T.9'},t:'Ошибка: нога опускается, а поясница отрывается от пола.',t2:'Таз наклонён вперёд, поясница в прогибе: упражнение теряет смысл – вместо мышц живота работают сгибатели бедра.'})}]})()}
);

/* ---------- сон и отдых: поясница ---------- */
const SLP_LIM='Во сне мышцы в основном расслаблены, поэтому сцена открывается в режиме «Длина мышц»: показано, какие мышцы поясницы и таза в этой позе часами остаются укороченными или растянутыми. Это расчёт по геометрии модели, а не измерение. Давление на диски и суставы, жёсткость матраса и привычку модель не учитывает; измерений для поз сна в сверенных источниках нет.';
const kneeMid=S=>legPoint(1,M.rig[1].kn,S,true).add(legPoint(2,M.rig[2].kn,S,true)).multiplyScalar(.5),SLA={...SL_A};
SCN.push(
 {id:'l_sleep',g:'Сон',n:'Сон: поясница',t:'Спать и отдыхать лёжа – положение поясницы',dur:6,ld:.3,col:'len',lie:1,src:[],lim:SLP_LIM,cam:{loc:[0,.95,.1],r:1.0,rh:.6,az:.9,pol:1.1},rootFn:supRoot,
  pf:(S,c,show,V)=>{if(V.sidel){const lo=.785;show('bed',0,lo-.03,.2).scale.set(2.3,.06,1.5);show('pillow',c.sg*.62,lo+.07,-.02).scale.set(.44,.13,.4);if(V.cush){const k=kneeMid(S);show('cush',0,k.y-.02,k.z).scale.set(.13,.22,.28)}return}
    show('bed',0,-.035,-.75).scale.set(1.0,.06,2.3);if(V.prone)show('pillow',0,.02,.62).scale.set(.5,.05,.36);else show('pillow',0,.03,-1.5).scale.set(.5,.07,.36);if(V.roll){const k=legPoint(mv.side,M.rig[mv.side].kn,S,true);show('roll',0,k.y,k.z-.085).scale.set(1,.62,1)}},
  q:[{q:'В какой позе вы засыпаете и просыпаетесь – на спине, на животе, на боку? Утром поясница скована или болит, и проходит ли это после того, как вы расходитесь?',f:'Утренняя скованность в пояснице, связанная с позой сна'},{q:'Подкладываете ли вы что-нибудь под колени или между коленей?',f:'Спит без опоры под колени или между коленей'}],
  vars:[
   stat('На спине, ноги прямые',{pt:6,...SIDE0},{},'Лежит на спине с прямыми ногами. Бёдра разогнуты, подвздошно-поясничная мышца натянута и поддерживает прогиб в пояснице; под поясницей остаётся просвет.',{both:1}),
   stat('На спине, валик под коленями',{hip:26,knee:36,ank:14,pt:-7,...SIDE0},{},'Под коленями валик: бёдра слегка согнуты, подвздошно-поясничная мышца расслаблена и укорочена, таз подкручивается, прогиб в пояснице уменьшается.',{both:1,roll:1,diff:{}}),
   stat('На животе',{ank:62,fwd:-10,pt:8,ty1:1.3,ny:68,el:118,pl:24,fx:104,pr:150,sym:true},{},'Лежит на животе, голова повёрнута в сторону. Таз наклонён вперёд, прогиб в пояснице увеличен на всю ночь: разгибатели поясницы укорочены, мышцы живота растянуты.',{both:1,prone:1,rootFn:proneRoot2,cam:{loc:[0,1.0,.05],r:1.0,rh:.6,az:2.1,pol:1.0},diff:{}}),
   stat('На боку, подушка между колен',{...SLA,hip:50,knee:72},{},'Лежит на боку, колени согнуты, между ними подушка: верхнее бедро не опускается, таз и поясница остаются без скручивания.',{sidel:1,cush:1,rootFn:(S,P,c)=>rootRot(S,'z',-c.sg*Math.PI/2),cam:{loc:[0,1.0,.1],r:.95,rh:.75,az:.3,pol:1.0},diff:{}}),
   stat('На боку, верхняя нога упала вперёд',{...SLA,el:80,pl:97,fx:90,ir:-71,pr:126,hip:12,knee:20,hipO:80,kneeO:84,tw:-24},{},'Нижняя нога почти прямая, верхняя согнута и лежит впереди на постели: таз разворачивается за ней, а плечи остаются на месте – поясница скручена на всю ночь. Мышцы поясницы и таза двух сторон находятся в разной длине.',{sidel:1,rootFn:(S,P,c)=>{rootRot(S,'z',-c.sg*Math.PI/2);S.root.multiply(_m.makeTranslation(0,0,-.03)).multiply(_m2.makeRotationY(-c.sg*.3))},cam:{loc:[0,1.0,.1],r:.95,rh:.75,az:.3,pol:1.0},diff:{}})]},
 /* ---------- глубокие мышцы поясницы ---------- */
 {id:'l_deep',kind:'gaps',g:'Справка',n:'Мышцы поясницы по слоям',t:'Какие мышцы лежат в пояснице и где их искать',dur:6,ld:1,src:[22,28],q:[],cam:{y:0,z:0,r:.2,rh:.2,az:2.6},
  lim:'Слои показаны по анатомии модели. Многораздельных мышц в модели нет – вместо них показаны короткие межостистые и межпоперечные мышцы. Глубокие слои руками отдельно не прощупываются: под пальцами всегда сначала поверхностный слой. Измерения активности глубоких мышц сделаны внутримышечными электродами и описаны в [22, 28].',
  vars:[
   {n:'Поверхностный слой',rx:/Latissimus dorsi|serratus posterior inferior$|gluteus maximus$/i,hide:/^$/,az:2.7,ph:[['Поверхностный слой',1,{},'Сверху поясницу закрывают широчайшая мышца спины с плотным сухожильным растяжением и нижняя задняя зубчатая; ниже гребня подвздошной кости – большая ягодичная. Именно этот слой первым оказывается под руками.']]},
   {n:'Разгибатели спины',rx:/iliocostalis (lumborum|thoracis)$|longissimus thoracis$|spinalis thoracis$/i,hide:/Latissimus dorsi|serratus posterior|trapezius$|rhomboid/i,az:2.7,ph:[['Разгибатели спины',1,{},'Два продольных валика по сторонам от остистых отростков: ближе к позвоночнику длиннейшая мышца, снаружи – подвздошно-рёберная. Начинаются от крестца и гребня подвздошной кости. Широчайшая и зубчатая скрыты. В полном наклоне эти мышцы почти выключаются [22].']]},
   {n:'Глубокий слой',rx:/Quadratus lumborum|interspinales lumborum$|lumbar intertransversarius$|lumbar vertebra$|Twelfth rib|twelfth rib/i,hide:/Latissimus dorsi|serratus posterior|trapezius$|rhomboid|iliocostalis|longissimus|spinalis|semispinalis/i,az:2.75,ph:[['Глубокий слой',1,{},'Под разгибателями: квадратная мышца поясницы между двенадцатым ребром, гребнем подвздошной кости и поперечными отростками, и короткие мышцы между соседними позвонками. Доступен только наружный край квадратной мышцы – сбоку, над гребнем. По измерениям она сильнее всего работает при боковом наклоне и продолжает работать в полном наклоне вперёд [22, 28].']]},
   {n:'Спереди: подвздошно-поясничная',rx:/psoas major$|iliacus$|lumbar vertebra$|^(Left|Right) hip bone$|femur$/i,hide:/abdominal|Rectus abdominis|Aponeurosis|Transversus|pyramidalis|Tendinous intersections|sartorius|rectus femoris|tensor fasciae|pectineus|adductor longus|pectoralis|serratus anterior|Diaphragm/i,az:.4,ph:[['Подвздошно-поясничная мышца',1,{},'Большая поясничная мышца начинается прямо от поясничных позвонков и дисков, подвздошная – от внутренней поверхности таза; вместе они идут под паховой связкой к бедренной кости. Сгибают бедро и тянут поясничные позвонки вперёд. Мышцы живота скрыты; через живот мышца прощупывается с трудом и только у расслабленного клиента.']]},
   {n:'Ягодичная область',rx:/piriformis$|gemellus (superior|inferior)$|obturator internus$|quadratus femoris$|gluteus (medius|minimus)$|Sacrum$|Sciatic nerve$/i,hide:/gluteus maximus$/i,az:2.75,ph:[['Грушевидная и глубокие вращатели',1,{},'Под большой ягодичной: средняя и малая ягодичные, грушевидная мышца от крестца к большому вертелу и короткие вращатели бедра ниже неё. Большая ягодичная скрыта. Через эту область проходит седалищный нерв.']]}]}
);
/* узкие места поясницы и таза */
{const G=SCN.find(s=>s.id==='gaps');G.t='Где могут сдавливаться нервы и сосуды: рука, поясница, таз';G.lim='Описание – по общей анатомии. Положения, при которых пространство уменьшается, указаны как известная закономерность, без ссылки на отдельное исследование. Онемение, слабость, боль с отдачей в руку или ногу, изменение цвета конечности – повод направить клиента к врачу, а не усиливать давление.';
 G.vars.push(
  {n:'Под грушевидной мышцей',rx:/piriformis$|Sciatic nerve$|Superior gluteal nerve$|Pudendal nerve$|Sacrum$|Sacrospinous ligament|Sacrotuberous ligament/i,hide:/gluteus (maximus|medius)$/i,az:2.75,
   ph:[['Под грушевидной мышцей',1,{},'Седалищный нерв выходит из таза под нижним краем грушевидной мышцы, а у части людей проходит сквозь неё. Пространство уменьшается, когда бедро согнуто, приведено и повёрнуто внутрь, – например при долгом сидении нога на ногу или на жёстком предмете в заднем кармане. Большая и средняя ягодичные скрыты.']]},
  {n:'Выход корешков из поясницы',rx:/lumbar vertebra$|Intervertebral dis[ck] of (first|second|third|fourth|fifth) lumbar|Cauda equina|Femoral nerve$|Obturator nerve$|Iliohypogastric nerve|Sacrum$/i,hide:/Latissimus dorsi|serratus posterior|trapezius$|iliocostalis|longissimus|spinalis|Quadratus lumborum|interspinales|intertransvers|gluteus|psoas major/i,az:2.5,
   ph:[['Межпозвонковые отверстия',1,{},'Корешки нервов выходят из позвоночного канала через отверстия между соседними позвонками, позади дисков. Отверстия становятся уже при прогибе назад и наклоне в ту же сторону и шире при сгибании. Мышцы спины скрыты.']]},
  {n:'Под паховой связкой',rx:/Inguinal ligament|Femoral nerve$|Femoral branch of genitofemoral|femoral (artery|vein)$|iliacus$|psoas major$/i,hide:/abdominal|Rectus abdominis|Aponeurosis|sartorius|rectus femoris|tensor fasciae|pectineus|adductor longus|pyramidalis|Tendinous intersections|Transversus/i,az:.45,
   ph:[['Под паховой связкой',1,{},'Бедренный нерв выходит на бедро под паховой связкой вместе с подвздошно-поясничной мышцей, рядом идут бедренные сосуды. У наружного конца связки проходит наружный кожный нерв бедра (в модели его нет): его сдавливают тугой ремень, пояс с инструментом или долгое сгибание в тазобедренном суставе – появляется онемение наружной поверхности бедра.']]})}
/* отжимания: кисти стоят на месте – расстояние от носков до кистей одно и то же во всех точках движения */
{const pu=SCN.find(q=>q.id==='pushup');if(pu)pu.prep=(c,S)=>{const pl0=RNG.pl[0];RNG.pl[0]=-70;/* локоть в нижней точке уходит назад за плоскость плеч */
  const sd=mv.side,R=M.rig[sd],mz=R.mt?Math.max(R.mt[1],R.mt[3])-.004:R.ank[2]+.1,seen=new Set(),V3=a=>new THREE.Vector3().fromArray(a),L1=V3(R.gh).distanceTo(V3(R.el)),L2=V3(R.el).distanceTo(V3(R.wr));let D0=0,X0=0;
  const st=Q=>{S.bones.forEach(m=>m.identity());S.pr.set(0,0);bodyState(S,Q);setPose(sd,Q,S.bones,S.pr,S.hd)};
  const meas=Q=>{st(Q);const H=posePoint(sd,5,R.hand,S),T=legPoint(sd,[R.kn[0],M.min[1]+.014,mz],S);return{H,T,d:Math.hypot(H.y-T.y,H.z-T.z),e:new THREE.Vector3(0,H.y-T.y,H.z-T.z).normalize()}};
  /* кисть стоит на месте: цель – та же точка пола; локоть – на окружности «плечо–запястье», в сторону, заданную позой */
  const sx=sd===1?1:-1,flat=(Q,one)=>{const m=meas(Q);aimHand(sd,Q,S,{n:new THREE.Vector3(0,-m.e.z,m.e.y),f:new THREE.Vector3(-sx*.3,m.e.y,m.e.z).normalize(),keys:['pr','wf'],pr0:165,wfMin:-90,wfMax:0,one})};
  const ik=(Q,one,hw,hd)=>{if(!D0){flat(Q);const m=meas(Q);D0=m.d;X0=m.H.x;return}for(let ps=0;ps<2;ps++){const m=meas(Q);const Ht=new THREE.Vector3(hw?Math.sign(X0)*hw:X0,m.T.y+m.e.y*(D0+(hd||0)),m.T.z+m.e.z*(D0+(hd||0))),G=posePoint(sd,2,R.gh,S),p=posePoint(sd,3,R.el,S).sub(G).normalize();
    for(let it=0;it<3;it++){st(Q);const W=posePoint(sd,5,R.wr,S),H=posePoint(sd,5,R.hand,S);if(it&&H.distanceTo(Ht)<.004)break;const Wt=Ht.clone().sub(H).add(W),a=Wt.clone().sub(G),D=Math.min(a.length(),L1+L2-.003);a.normalize();
      const t=(L1*L1-L2*L2+D*D)/(2*D),r=Math.sqrt(Math.max(0,L1*L1-t*t)),q=p.clone().addScaledVector(a,-p.dot(a));if(q.lengthSq()>1e-6&&r>.02)reach(sd,Q,G.clone().addScaledVector(a,t).addScaledVector(q.normalize(),r),S,['el','pl'],3,'el');
      reach(sd,Q,Ht,S,['ir','fx']);reach(sd,Q,Ht,S,['el','pl','fx'])}flat(Q,one||ps)}};
  pu.vars.forEach(V=>V.K.forEach(k=>{const Q=k[1];if(seen.has(Q))return;seen.add(Q);ik(Q,0,V.hw,V.hd)}));
  /* между опорными позами: поправки к позе руки по ходу движения, чтобы кисть не скользила */
  const KS=['el','pl','fx','ir','pr','wf'],N=8;pu.vars.forEach(V=>{for(let i=0;i<V.K.length-1;i++){const a=V.K[i],b=V.K[i+1];if(a[1]===b[1]||a[2])continue;const tab=[];
    for(let j=0;j<=N;j++){const P=poseAt(V.K,a[0]+(b[0]-a[0])*j/N),o={};for(const k of KS)o[k]=P[k]||0;if(j>0&&j<N)ik(P,1,V.hw,V.hd);tab.push([sm(j/N),KS.map(k=>(P[k]||0)-o[k])])}
    a[2]=(P,e)=>{let j=0;while(j<N-1&&tab[j+1][0]<e)j++;const t0=tab[j],t1=tab[j+1],w=t1[0]>t0[0]?(e-t0[0])/(t1[0]-t0[0]):0;KS.forEach((k,q)=>{const d=t0[1][q]+(t1[1][q]-t0[1][q])*w;P[k]=(P[k]||0)+d;if(P.o)P.o[k]=(P.o[k]||0)+d})}}});RNG.pl[0]=pl0}}
/* подтягивания и жим: кисти не скользят по грифу – ширина хвата постоянна, гриф идёт по прямой, локоть задан направлением */
const armIK=(sd,Q,S,Ht,p)=>{const R=M.rig[sd],V3=a=>new THREE.Vector3().fromArray(a),L1=V3(R.gh).distanceTo(V3(R.el)),L2=V3(R.el).distanceTo(V3(R.wr));
  for(let it=0;it<3;it++){setPose(sd,Q,S.bones,S.pr,S.hd);const G=posePoint(sd,2,R.gh,S),W=posePoint(sd,5,R.wr,S),H=posePoint(sd,5,R.hand,S);if(it&&H.distanceTo(Ht)<.004)break;
    const Wt=Ht.clone().sub(H).add(W),a=Wt.clone().sub(G),D=Math.min(a.length(),L1+L2-.003);a.normalize();const t=(L1*L1-L2*L2+D*D)/(2*D),r=Math.sqrt(Math.max(0,L1*L1-t*t)),q=p.clone().addScaledVector(a,-p.dot(a));
    if(q.lengthSq()>1e-6&&r>.02)reach(sd,Q,G.clone().addScaledVector(a,t).addScaledVector(q.normalize(),r),S,['el','pl'],3,'el');reach(sd,Q,Ht,S,['ir','fx']);reach(sd,Q,Ht,S,['el','pl','fx'])}};
const barPrep=(id,o)=>{const sc=SCN.find(q=>q.id===id);if(!sc)return;sc.prep=(c,S)=>{const sd=mv.side,sx=sd===1?1:-1,R=M.rig[sd],sv=[RNG.ir[0],RNG.pl[0]],seen=new Map();RNG.ir[0]=-95;RNG.pl[0]=-70;
  const st=Q=>{S.bones.forEach(m=>m.identity());S.pr.set(0,0);bodyState(S,Q);setPose(sd,Q,S.bones,S.pr,S.hd)},vec=(a)=>new THREE.Vector3(a[0]*sx,a[1],a[2]).normalize();
  const solve=(Q,Ht,p,V,one)=>{for(let ps=0;ps<2;ps++){st(Q);armIK(sd,Q,S,Ht,p);aimHand(sd,Q,S,{n:new THREE.Vector3(o.n[0],o.n[1],o.n[2]),ax:new THREE.Vector3(1,0,0),keys:V.keepW?['pr']:['pr','wf'],pr0:o.pr0||165,wfMin:-30,wfMax:15,one:one||ps})}st(Q);armIK(sd,Q,S,Ht,p)};
  const key=(Q,V)=>{if(seen.has(Q))return seen.get(Q);st(Q);const m={H:posePoint(sd,5,R.hand,S),G:posePoint(sd,2,R.gh,S),E:posePoint(sd,3,R.el,S)},pl=V.pole||o.pole,r={Ht:o.tgt(m,sx,V),p:pl?vec(pl):m.E.clone().sub(m.G).normalize()};seen.set(Q,r);solve(Q,r.Ht,r.p,V);return r};
  sc.vars.forEach(V=>V.K.forEach(k=>key(k[1],V)));
  const KS=['el','pl','fx','ir','pr','wf'],N=8,gv=(P,k)=>P[k]==null?(k==='pr'?PR0:0):P[k];sc.vars.forEach(V=>{for(let i=0;i<V.K.length-1;i++){const a=V.K[i],b=V.K[i+1];if(a[1]===b[1]||a[2])continue;const A=key(a[1],V),B=key(b[1],V),tab=[];
    for(let j=0;j<=N;j++){const P=poseAt(V.K,a[0]+(b[0]-a[0])*j/N),o2={},w=sm(j/N);for(const k of KS)o2[k]=gv(P,k);if(j>0&&j<N)solve(P,A.Ht.clone().lerp(B.Ht,w),A.p.clone().lerp(B.p,w).normalize(),V,1);tab.push([w,KS.map(k=>gv(P,k)-o2[k])])}
    a[2]=(P,e)=>{let j=0;while(j<N-1&&tab[j+1][0]<e)j++;const t0=tab[j],t1=tab[j+1],w=t1[0]>t0[0]?(e-t0[0])/(t1[0]-t0[0]):0;KS.forEach((k,q)=>{const d=t0[1][q]+(t1[1][q]-t0[1][q])*w;P[k]=gv(P,k)+d;if(P.o)P.o[k]=gv(P.o,k)+d})}}});RNG.ir[0]=sv[0];RNG.pl[0]=sv[1]}};
barPrep('pullup',{n:[0,0,1],pole:[.5,-.85,.15],tgt:(m,sx)=>new THREE.Vector3(sx*.3,Math.max(m.H.y,m.G.y+.07),m.H.z)});
barPrep('bench',{n:[0,-1,0],tgt:(m,sx)=>new THREE.Vector3(sx*.35,m.H.y,m.H.z)});
/* ---------- статика: моменты силы тяжести в суставах (тело 70 кг) ---------- */
SRC.push(
 {t:'de Leva, 1996, J Biomech 29(9):1223–1230. Доли массы и положение центров масс частей тела (поправки к данным Зациорского и Селуянова).',u:'https://doi.org/10.1016/0021-9290(95)00178-6',chk:'сверено название и выходные данные; доли массы взяты по общеизвестной таблице из этой работы'},
 {t:'Suprak, Dawes, Stephenson, 2011, J Strength Cond Res 25(2):497–503. Какая доля массы тела приходится на руки в отжимании: 28 тренированных мужчин, силовая платформа.',u:'https://pubmed.ncbi.nlm.nih.gov/20179649/',chk:'сверено по резюме публикации; проценты – по изложению результатов на сайте Cooper Institute'});
const SRC_SEG=SRC.length-2,SRC_PU=SRC.length-1,BMK=70,G9=9.81,_lp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],_v3=(x,y,z)=>new THREE.Vector3(x,y,z);
{const setL=(id,vi,lm,lp)=>{const q=SCN.find(a=>a.id===id);if(q&&q.vars[vi]){q.vars[vi].lm=lm;q.vars[vi].lp=lp}};setL('bag',1,.07,'sh');setL('bag',2,.1,'pack');setL('bags',1,.14,'hands');setL('bags',2,.07,'hand');setL('child',1,.14,'hand')}
function bodySegs(S){const o={},W=p=>p.applyMatrix4(S.root);
  o.head=[W(neckPoint([0,1.645,-.012],S)),.0694];o.thx=[W(trunkPt(_v3(0,1.3,-.02),S)),.1596];o.abd=[W(trunkPt(_v3(0,1.13,-.01),S)),.1633];o.pel=[W(trunkPt(_v3(0,.95,-.035),S)),.1117];
  for(const sd of[1,2]){const R=M.rig[sd];o['ua'+sd]=[W(posePoint(sd,3,_lp3(R.gh,R.el,.577),S)),.0271];o['fa'+sd]=[W(posePoint(sd,4,_lp3(R.el,R.wr,.457),S)),.0162];o['ha'+sd]=[W(posePoint(sd,5,R.hand,S)),.0061];
    o['th'+sd]=[W(legPoint(sd,_lp3(R.hip,R.kn,.41),S,true)),.1416];o['sh'+sd]=[W(legPoint(sd,_lp3(R.kn,R.ank,.446),S)),.0433];o['ft'+sd]=[W(legPoint(sd,[R.ank[0],M.min[1]+.03,R.ank[2]+.06],S,false,true)),.0137]}
  return o}
/* какие суставы можно считать: n шея, l поясница, h тазобедренные, k колени, s плечо, e локоть; p – упор лёжа на руках и носках */
function statSet(sc,vi,V,P){if(sc.kind==='gaps')return'';if(sc.kind==='free')return mv.free.legs&&!mv.free.sit&&!mv.free.floor&&!freeModel().bal?'nlhkse':'nlse';if(V&&V.press)return't';if(/^(n_rot|n_tuck|b_reach|h_cross|w_mouse|w_keys)$/.test(sc.id))return'nl';if(sc.id==='h_drive')return'n';if(/^g_/.test(sc.id))return'';if(V&&V.rootFn===kneeRoot)return'nl';if(sc.id==='pushup'||sc.id==='plank'||sc.id==='x_side')return'p';if(sc.id==='x_bridge')return'b';if(/^x_(hyp|abs|bug|bird)$/.test(sc.id))return'F';if(sc.lie||sc.stretch||/pullup|swim/.test(sc.id))return'';
  if(sc.seat)return sc.id==='sit'&&vi<3?'nl':'n';if(sc.id==='mass')return'n';if(V&&V.rootFn===kneelRoot)return'nlse';
  const bw=V&&V.balW?V.balW(P||{},V):sc.balW?sc.balW(P||{},V):1;return bw<.99?'nlse':/^x_(dl|sq)$/.test(sc.id)?'nlhk':'nlhkse'}
function jointLoads(S,sc,vi,V,P){const set=statSet(sc,vi,V,P),out={set,r:{},kg:0};if(!set)return out;
  const g=bodySegs(S),W=p=>p.applyMatrix4(S.root),sd=mv.side,L=ldOf(sc,V),lw=loadW(sc,P,V),ld=[];out.kg=lw*BMK;out.lp=L.p;
  if(lw>0){if(L.p==='back')ld.push([W(trunkPt(_v3(0,1.4,-.108),S)),lw,'t']);else if(L.p==='pack')ld.push([W(trunkPt(_v3(0,1.27,-.16),S)),lw,'t']);else if(L.p==='sh'){const a=M.rig[sd].ac;ld.push([W(trunkPt(_v3(a[0],a[1]+.02,a[2]),S,9)),lw,'t'])}else if(L.p==='hand')ld.push([g['ha'+sd][0],lw,'a'+sd]);else{ld.push([g.ha1[0],lw/2,'a1']);ld.push([g.ha2[0],lw/2,'a2'])}}
  const U=[g.head,g.thx,g.abd,g.ua1,g.fa1,g.ha1,g.ua2,g.fa2,g.ha2,...ld],JL=W(trunkPt(_v3(0,.987,-.028),S));
  if(set==='p'){const sidep=sc.id==='x_side',T=_v3(0,0,0);if(sidep)T.copy(W(legPoint(sd,M.rig[sd].ank,S)));else{for(const q of[1,2]){const R=M.rig[q];T.add(W(legPoint(q,[R.kn[0],M.min[1]+.014,R.ank[2]+.1],S)))}T.multiplyScalar(.5)}out.sidep=sidep;
    const H=sidep?W(posePoint(sd,3,M.rig[sd].el,S)):sc.id==='plank'?W(posePoint(1,3,M.rig[1].el,S)).add(W(posePoint(2,3,M.rig[2].el,S))).multiplyScalar(.5):g.ha1[0].clone().add(g.ha2[0]).multiplyScalar(.5),e=_v3(H.x-T.x,0,H.z-T.z),sH=e.length();e.multiplyScalar(1/(sH||1));
    const sv=p=>(p.x-T.x)*e.x+(p.z-T.z)*e.z;let m=0,c=0;for(const k in g){m+=g[k][1];c+=g[k][1]*sv(g[k][0])}const fh=c/m/sH,sJ=sv(JL);let mu=0;for(const a of U)mu+=a[1]*(sv(a[0])-sJ);
    const Ml=(mu-fh*(sH-sJ))*BMK*G9;out.hands=fh;const SH=W(posePoint(1,2,M.rig[1].gh,S)).add(W(posePoint(2,2,M.rig[2].gh,S))).multiplyScalar(.5),sS=sv(SH)||1;/* таз выше линии носки–плечи: тело работает как арка, часть нагрузки берёт трение опор */
    if(!sidep&&JL.y-(T.y+(SH.y-T.y)*sJ/sS)>.07)out.pike=true;else out.r.l={M:Math.abs(Ml),f:Ml,l:0};return out}
  const fz=_v3(0,0,1).transformDirection(S.root);out.sup=fz.y;
  if(set==='b'||set==='F'){const hd=g.head[0],pv=g.pel[0],ax=_v3(hd.x-pv.x,0,hd.z-pv.z).normalize(),lev=(J,list)=>{let x=0,z=0;for(const a of list){x+=(a[0].x-J.x)*a[1];z+=(a[0].z-J.z)*a[1]}return{M:Math.hypot(x,z)*BMK*G9,f:(x*ax.x+z*ax.z)*BMK*G9,l:0}},HM=W(legPoint(1,M.rig[1].hip,S,true)).add(W(legPoint(2,M.rig[2].hip,S,true))).multiplyScalar(.5);
    if(set==='b'){const Fp=W(legPoint(1,M.rig[1].ank,S)).add(W(legPoint(2,M.rig[2].ank,S))).multiplyScalar(.5),Sh=W(trunkPt(_v3(0,1.38,-.128),S)),e=_v3(Fp.x-Sh.x,0,Fp.z-Sh.z),sF=e.length();e.multiplyScalar(1/(sF||1));const sv=p=>(p.x-Sh.x)*e.x+(p.z-Sh.z)*e.z;let m=0,c=0;for(const k in g){m+=g[k][1];c+=g[k][1]*sv(g[k][0])}const rf=c/m/sF,KM=W(legPoint(1,M.rig[1].kn,S,true)).add(W(legPoint(2,M.rig[2].kn,S,true))).multiplyScalar(.5);
      const part=(J,ks)=>{const sJ=sv(J);let mu=0;for(const k of ks)mu+=g[k][1]*(sv(g[k][0])-sJ);const v=(rf*(sF-sJ)-mu)*BMK*G9;return{M:Math.abs(v),f:v,l:0}};out.feet=rf;out.r.h=part(HM,['th1','th2','sh1','sh2','ft1','ft2']);out.r.k=part(KM,['sh1','sh2','ft1','ft2']);out.r.l=part(JL,['pel','th1','th2','sh1','sh2','ft1','ft2']);return out}
    let lo=1e9;for(const k in g)lo=Math.min(lo,g[k][0].y);
    const legFree=q=>W(legPoint(q,M.rig[q].kn,S,true)).y>lo+.16&&W(legPoint(q,M.rig[q].ank,S)).y>lo+.1||(sc.id==='x_bug'||(sc.id==='x_abs'&&vi>=2&&vi<=3))&&W(legPoint(q,M.rig[q].ank,S)).y>lo+.1;
    let bl=null,nf=0;const fr=[];for(const q of[1,2])if(!(sc.id==='x_hyp'&&vi<3)&&legFree(q)){fr.push(g['th'+q],g['sh'+q],g['ft'+q]);const m=lev(W(legPoint(q,M.rig[q].hip,S,true)),[g['th'+q],g['sh'+q],g['ft'+q]]);nf++;if(!bl||m.M>bl.M)bl=m}if(bl&&bl.M>3){out.r.hl=bl;bl.n=nf}if(fr.length&&fz.y>.3&&sc.id!=='x_bird'){const m=lev(JL,fr);if(m.M>6){out.r.l=m;m.legs=1}}
    if(sc.id==='x_hyp'){out.r.l=lev(JL,U);if(vi<3)out.r.h=lev(HM,[...U,g.pel])}
    if(sc.id==='x_abs'&&(vi<2||vi===4)){if(vi===1)out.r.h=lev(HM,U);const JT=W(trunkPt(_v3(0,1.12,-.03),S)),up=[g.head,g.thx,g.ua1,g.fa1,g.ha1,g.ua2,g.fa2,g.ha2],m=vi===1?lev(JL,U):lev(JT,up);if(m.M>3)out.r.l=m}
    if(sc.id==='x_bird'||sc.id==='x_bug'){let best=null;for(const q of[1,2]){const h=g['ha'+q][0];if(h.y<lo+.12)continue;const m=lev(W(posePoint(q,2,M.rig[q].gh,S)),[g['ua'+q],g['fa'+q],g['ha'+q]]);m.sd=q;if(!best||m.M>best.M)best=m}if(best&&best.M>1)out.r.s=best}
    if(!Object.keys(out.r).length)out.set='';return out}
  if(set==='t'){const pr=V.press,F=pr.f,R=M.rig[sd],wr=W(posePoint(sd,4,R.wr,S)),hd=g['ha'+sd][0],el=W(posePoint(sd,3,R.el,S)),gh=W(posePoint(sd,2,R.gh,S)),C=pr.at==='el'?el.clone():pr.at==='fa'?el.clone().lerp(wr,.45):wr.clone().lerp(hd,pr.at),hz=(a,b)=>[a.x-b.x,a.z-b.z];
    const net=(J,segs,k)=>{let x=F*(C.x-J.x)*k,z=F*(C.z-J.z)*k;for(const a of segs){x-=(a[0].x-J.x)*a[1]*BMK*G9;z-=(a[0].z-J.z)*a[1]*BMK*G9}return{M:Math.hypot(x,z),f:z,l:0}};
    out.press=F/G9;if(typeof pr.at==='number'){out.r.w=net(wr,[g['ha'+sd]],1);if(pr.at>1.6)out.r.c=net(wr.clone().lerp(hd,.35),[],1)}
    if(pr.at!=='el')out.r.e=net(el,[g['fa'+sd],g['ha'+sd]],1);out.r.s=net(gh,[g['ua'+sd],g['fa'+sd],g['ha'+sd]],1);out.r.s.sd=sd;
    {const C0=C.clone();C0.x=0;const fv2=_v3(0,0,1).transformDirection(S.root);fv2.y=0;fv2.normalize();let x=-2*F*(C0.x-JL.x),z=-2*F*(C0.z-JL.z);let gx=0,gz=0;for(const a of U){gx+=(a[0].x-JL.x)*a[1]*BMK*G9;gz+=(a[0].z-JL.z)*a[1]*BMK*G9}x+=gx;z+=gz;out.r.l={M:Math.hypot(x,z),f:x*fv2.x+z*fv2.z,l:0};out.r.l0={M:Math.hypot(gx,gz),f:gx*fv2.x+gz*fv2.z,l:0}}
    out.r.n=(()=>{const J=W(trunkPt(_v3(0,1.448,-.04),S)),a=g.head;const x=(a[0].x-J.x)*a[1],z=(a[0].z-J.z)*a[1];return{M:Math.hypot(x,z)*BMK*G9,f:1,l:0}})();return out}
  const fv=_v3(0,0,1).transformDirection(S.root);fv.y=0;const fl=fv.length();if(fl<.4){out.set='';return out}fv.multiplyScalar(1/fl);
  const mom=(J,list)=>{let x=0,z=0;for(const a of list){x+=(a[0].x-J.x)*a[1];z+=(a[0].z-J.z)*a[1]}return{M:Math.hypot(x,z)*BMK*G9,f:(x*fv.x+z*fv.z)*BMK*G9,l:(z*fv.x-x*fv.z)*BMK*G9}};
  if(set.includes('n'))out.r.n=mom(W(trunkPt(_v3(0,1.448,-.04),S)),[g.head]);
  if(set.includes('l'))out.r.l=mom(JL,U);
  /* таз и колени: считается только составляющая вперёд-назад – как вес делится между ногами вбок, по позе не определить */
  const sag=m=>{m.M=Math.abs(m.f);m.l=0;return m};
  if(set.includes('h'))out.r.h=sag(mom(W(legPoint(1,M.rig[1].hip,S,true)).add(W(legPoint(2,M.rig[2].hip,S,true))).multiplyScalar(.5),[...U,g.pel]));
  if(set.includes('k')){const low=q=>{const R=M.rig[q];return Math.min(W(legPoint(q,[R.ank[0],M.min[1],R.ank[2]-.05],S,false,true)).y,W(legPoint(q,[R.ank[0],M.min[1],R.ank[2]+.12],S,false,true)).y)},l1=low(1),l2=low(2),lo=Math.min(l1,l2),pl=[1,2].filter(q=>(q===1?l1:l2)<lo+.03),J=_v3(0,0,0),list=[...U,g.pel,g.th1,g.th2];
    if(pl.length===2){for(const q of[1,2])J.add(W(legPoint(q,M.rig[q].kn,S,true)));J.multiplyScalar(.5);out.r.k=sag(mom(J,list))}}
  for(const [k,b,pt,ks] of[['s',2,'gh',['ua','fa','ha']],['e',3,'el',['fa','ha']]])if(set.includes(k)){let best=null;for(const q of[1,2]){const J=W(posePoint(q,b,M.rig[q][pt],S)),m=mom(J,[...ks.map(n=>g[n+q]),...ld.filter(a=>a[2]==='a'+q).map(a=>L.p==='hands'?[J.clone().addScaledVector(fv,(a[0].x-J.x)*fv.x+(a[0].z-J.z)*fv.z),a[1]]:a)]);m.sd=q;if(!best||m.M>best.M)best=m}out.r[k]=best}
  /* стойка на одной ноге: момент вбок в опорном тазобедренном суставе */
  if(V&&V.pinX&&set.includes('h')){const st=V.pinO?3-sd:sd,sw=3-st,lowq=q=>{const R=M.rig[q];return Math.min(W(legPoint(q,[R.ank[0],M.min[1],R.ank[2]-.05],S,false,true)).y,W(legPoint(q,[R.ank[0],M.min[1],R.ank[2]+.12],S,false,true)).y)};
    if(lowq(sw)>lowq(st)+.03){const J=W(legPoint(st,M.rig[st].hip,S,true));let m=0;for(const a of[...U,g.pel,g['th'+sw],g['sh'+sw],g['ft'+sw]])m+=((a[0].x-J.x)*fv.z-(a[0].z-J.z)*fv.x)*a[1];out.r.ha={M:Math.abs(m)*BMK*G9,f:1,l:0}}}
  return out}
const rndM=x=>x<20?Math.round(x):Math.round(x/5)*5;
function loadSheet(B,el){const sc=SCN[mv.sc],free=sc.kind==='free',vi=free?0:(mv.cmp?mv.cv:mv.v),S=mv.st[2];$('mvSheetT').textContent='Нагрузка на суставы: расчёт';
  const NM={l:'Поясница (L5–S1)',l0:'Поясница без опоры на руки',h:'Тазобедренные суставы, оба',ha:'Опорный тазобедренный сустав: момент вбок',hl:'Тазобедренный сустав: нога на весу',k:'Коленные суставы',s:'Плечевой сустав',e:'Локтевой сустав',w:'Лучезапястный сустав',c:'Основание большого пальца',n:'Шея (C7–T1)'},ORD=['l','l0','h','ha','hl','k','s','e','w','c','n'];
  const calc=(v,u)=>{mvState(2,v,u);return jointLoads(S,sc,v,free?null:sc.vars[v],S.P)},R0=sc.kind==='gaps'?{set:''}:calc(vi,mv.u);
  if(!R0.set){el('p','','Для этой сцены расчёт не делается: тело лежит или опирается на сиденье, спинку, стол или перекладину, и по позе нельзя определить, как вес делится между опорами.');el('p','cap','Расчёт есть в сценах, где человек стоит на ногах, в упоре, в упражнениях лёжа с корпусом или ногами на весу, в приёмах массажиста и для шеи и поясницы – в сценах сидя. Для ходьбы, бега, растяжки и положений лёжа на опоре статический расчёт не делается.');return}
  el('p','cap','Момент силы тяжести: вес частей тела и груза, умноженный на плечо силы. Столько должны уравновесить мышцы и связки сустава вместе. Человек 70 кг, статика – без рывка.');
  const lyF=R0.set==='F',sup=(R0.sup||0)>0;const note=(k,m)=>{if(R0.set==='t')return k==='l'?(m.M<12?'вес корпуса уравновешен опорой на руки':m.f>=0?'держат разгибатели спины':'веса не хватает: давление создают мышцы живота и сгибатели бедра'):k==='l0'?'лёгкие приёмы без давления: корпус держат разгибатели спины':k==='w'?'держат сгибатели и разгибатели запястья':k==='c'?'держат мышцы большого пальца и связки его сустава':k==='e'?'держит трицепс, если локоть согнут':k==='s'?'держат мышцы плеча и лопатки':'держат разгибатели шеи';if(R0.set==='b')return k==='k'?'держат задняя поверхность бедра и четырёхглавая':'держат ягодичные и задняя поверхность бедра';if(k==='ha')return'держат средняя и малая ягодичные – не дают тазу опуститься';if(lyF)return k==='l'?(m.legs?'от веса ног: мышцы живота не дают пояснице прогнуться':sup?'держат мышцы живота':'держат разгибатели спины'):k==='h'?(sup?'держат сгибатели бедра':'держат ягодичные и задняя поверхность бедра'):k==='hl'?((m.n>1?'на каждую ногу · ':'')+(sup?'держат сгибатели бедра, поясницу прижимают мышцы живота':'держат ягодичные и задняя поверхность бедра')):k==='s'?(m.sd===2?'правый':'левый')+' · рука на весу':'';if(k==='l')return R0.set==='p'?(R0.sidep?'держат мышцы бока – не дают тазу провиснуть':m.f<0?'держат мышцы живота – не дают пояснице провиснуть':'держат разгибатели спины'):m.f>=0?'держат разгибатели спины и связки':'держат мышцы живота';if(k==='h')return m.f>=0?'держат ягодичные и задняя поверхность бедра':'держат сгибатели бедра';
    if(k==='k')return'оба · '+(m.f<0?'вес позади оси колен: держит четырёхглавая':'вес впереди оси колен: четырёхглавой почти нечего держать');if(k==='s')return(m.sd===2?'правый':'левый')+' · держат дельтовидная и мышцы лопатки';if(k==='e')return m.sd===2?'правый':'левый';if(k==='n')return m.f>=0?'держат разгибатели шеи':'голова позади опоры';return''};
  const bar=(p,x,mx,cur)=>{const d=document.createElement('div');d.style.cssText='height:5px;border-radius:3px;background:var(--line);margin-top:5px;overflow:hidden';const i=document.createElement('i');i.style.cssText='display:block;height:100%;border-radius:3px;width:'+Math.max(2,Math.min(100,x/mx*100)).toFixed(0)+'%;background:'+(cur?'var(--accent,#4fd1c5)':'var(--muted)');d.appendChild(i);p.appendChild(d)};
  /* пик за движение по каждому варианту */
  const nV=free?1:sc.vars.length,PK=[];for(let v=0;v<nV;v++){const pk={};if(free){const r=calc(0,0);for(const k in r.r)pk[k]=r.r[k].M;if(r.hands!=null)pk.hd=r.hands}else for(let i=0;i<=24;i++){const r=calc(v,i/24);for(const k in r.r)pk[k]=Math.max(pk[k]||0,r.r[k].M);if(r.hands!=null&&!r.sidep)pk.hd=Math.max(pk.hd||0,r.hands);if(r.kg)pk.kg=Math.max(pk.kg||0,r.kg)}PK.push(pk)}
  const mxk=k=>Math.max(1,...PK.map(p=>p[k]||0));
  const V=free?null:sc.vars[vi],ph=V?V.ph[Math.max(0,mv.phase[0])]:null;el('h3','mvh',free?'В этой позе':'Сейчас: '+ph[0].toLowerCase()+' · '+V.n.toLowerCase());
  if(R0.kg>.3)el('p','cap','Груз в расчёте: '+Math.round(R0.kg)+' кг '+({back:'на плечах',pack:'в рюкзаке',sh:'на одном плече',hand:'в одной руке',hands:'в руках'})[R0.lp]+'.');
  if(R0.press)el('p','cap','Давление в расчёте: '+Math.round(R0.press)+' кг на каждую руку, направлено вертикально вниз. Это условная величина – реальное давление зависит от приёма и клиента.');if(R0.feet!=null)el('p','','На стопы приходится ≈ '+Math.round(R0.feet*100)+' % веса тела, остальное – на лопатки.');if(R0.hands!=null){const p=el('p','','На '+(R0.sidep?'локоть':'руки')+' приходится ≈ '+Math.round(R0.hands*100)+' % веса тела');const s=document.createElement('small');s.style.cssText='display:block;color:var(--muted);font-size:12.5px;margin-top:2px';s.textContent=R0.sidep?'остальное – на стопы':sc.id==='pushup'?'по измерениям на силовой платформе – около 69 % в верхней и 75 % в нижней точке ['+SRC_PU+']':'остальное – на носки';p.appendChild(s)}
  if(R0.pike)el('p','cap','Таз поднят: тело работает как арка, и часть нагрузки берёт трение кистей и стоп о пол. Момент в пояснице по одной позе здесь не определить.');
  for(const k of ORD){const m=R0.r[k];if(!m)continue;const p=el('div','mvrow'),t=document.createElement('span');t.textContent=NM[k]+' · ≈ '+rndM(m.M)+' Н·м';p.appendChild(t);const s=document.createElement('small');s.textContent=note(k,m)+(Math.abs(m.l)>.45*m.M&&m.M>8?' · заметная часть – вбок':'');p.appendChild(s);bar(p,m.M,Math.max(mxk(k),m.M),true)}
  if(nV>1){el('h3','mvh','Наибольшее за движение – по вариантам');for(const k of ORD){if(!PK.some(p=>p[k]!=null)||mxk(k)<(k==='n'||k==='w'||k==='c'?1.5:6))continue;const p=el('div','mvrow'),t=document.createElement('span');t.textContent=NM[k];t.style.fontWeight='600';p.appendChild(t);
      PK.forEach((pk,v)=>{if(pk[k]==null)return;const s=document.createElement('small');s.textContent=(v===vi?'● ':'')+sc.vars[v].n+' – '+rndM(pk[k])+' Н·м';if(v===vi)s.style.color='var(--text,inherit)';p.appendChild(s);bar(p,pk[k],mxk(k),v===vi)})}
    if(PK.some(p=>p.hd!=null)){const p=el('div','mvrow'),t=document.createElement('span');t.textContent='Доля веса на руках';t.style.fontWeight='600';p.appendChild(t);PK.forEach((pk,v)=>{if(pk.hd==null)return;const s=document.createElement('small');s.textContent=(v===vi?'● ':'')+sc.vars[v].n+' – до '+Math.round(pk.hd*100)+' %';p.appendChild(s)})}}
  el('p','cap','Это расчёт по позе модели, а не измерение. Массы частей тела – средние доли по де Лева ['+SRC_SEG+'], рост модели 176 см. Расчёт не знает, как момент делится между мышцами и связками, каково сжатие дисков и что добавляют рывок и совместное напряжение мышц. Если человек опирается рукой о бедро, стол или раковину, реальная нагрузка ниже.');
  {const p=el('p','mvsrc');p.append('['+SRC_SEG+'] ');const a=document.createElement('a');a.href=SRC[SRC_SEG].u;a.target='_blank';a.rel='noopener';a.textContent=SRC[SRC_SEG].t;p.append(a)}
  if(sc.id==='pushup'){const p=el('p','mvsrc');p.append('['+SRC_PU+'] ');const a=document.createElement('a');a.href=SRC[SRC_PU].u;a.target='_blank';a.rel='noopener';a.textContent=SRC[SRC_PU].t;p.append(a,' – '+SRC[SRC_PU].chk+'.')}}
/*MOVE5-END*/
/*MOVE6-BEGIN*/
/* ---------- новые отделы: мышцы ---------- */
Object.assign(MK,{
 splen:{n:'Ременные мышцы головы и шеи',rx:/splenius (capitis|cervicis)$/},
 semisp:{n:'Полуостистые мышцы головы и шеи',rx:/semispinalis (capitis|cervicis)$/},
 longC:{n:'Глубокие сгибатели шеи',rx:/longus (colli|capitis)$|rectus capitis (anterior|lateralis)$|anterior cervical intertransversarii$/,both:true},
 hyo:{n:'Над- и подподъязычные мышцы',rx:/digastric$|mylohyoid$|geniohyoid$|stylohyoid$|sternohyoid$|omohyoid$|thyrohyoid$|sternothyroid$/,both:true},
 diaph:{n:'Диафрагма',rx:/^Diaphragm$/,both:true},
 icE:{n:'Наружные межрёберные и мышцы, поднимающие рёбра',rx:/^External intercostal muscle$|levatores costarum (breves|longi)$/,both:true},
 icI:{n:'Внутренние межрёберные и поперечная мышца груди',rx:/^(Internal|Innermost) intercostal muscle$|transversus thoracis$/,both:true},
 serrP:{n:'Задние зубчатые',rx:/serratus posterior (superior|inferior)$/,both:true},
 tibP:{n:'Задняя большеберцовая',rx:/tibialis posterior$/},
 per:{n:'Малоберцовые мышцы',rx:/fibularis (longus|brevis|tertius)$/},
 toeF:{n:'Длинные сгибатели пальцев стопы',rx:/flexor (hallucis|digitorum) longus$/},
 toeE:{n:'Длинные разгибатели пальцев стопы',rx:/extensor (hallucis|digitorum) longus$/},
 footI:{n:'Короткие мышцы подошвы',rx:/abductor hallucis$|flexor digitorum brevis$|flexor hallucis brevis$|adductor hallucis$|flexor accessorius$|of (left|right) foot$/},
 rf:{n:'Прямая мышца бедра',rx:/rectus femoris$/},
 vmo:{n:'Медиальная широкая мышца бедра',rx:/vastus medialis$/},
 bfem:{n:'Двуглавая мышца бедра',rx:/biceps femoris$/},
 pes:{n:'Портняжная, тонкая и полусухожильная',rx:/sartorius$|gracilis$|semitendinosus$/},
 pop:{n:'Подколенная',rx:/popliteus$/},
 pron:{n:'Пронаторы предплечья',rx:/pronator (teres|quadratus)$/},
 supi:{n:'Супинатор',rx:/supinator$/},
 then:{n:'Мышцы возвышения большого пальца',rx:/(abductor|flexor) pollicis brevis$|opponens pollicis$|adductor pollicis$/},
 thL:{n:'Длинные мышцы большого пальца',rx:/pollicis longus$|extensor pollicis brevis$/},
 handI:{n:'Межкостные и червеобразные мышцы кисти',rx:/(interossei|interosseous|lumbricals?) of (left|right) hand$/}});
/* группы для мышц, которые раньше не входили ни в одну: чтобы у каждой мышцы в «Движении» была своя строка, даже если в сцене её роль не описана */
Object.assign(MK,{
 footD:{n:'Короткие разгибатели пальцев стопы',rx:/extensor (digitorum|hallucis) brevis$/},
 hypo:{n:'Мышцы возвышения мизинца',rx:/digiti minimi( brevis)? of (left|right) hand$/},
 pfl:{n:'Мышцы тазового дна',rx:/coccygeus$|pubococcygeus$|puborectalis$|anal sphincter$|perineal muscle$/,both:true},
 jaw:{n:'Жевательные мышцы',rx:/masseter$|^Temporalis$|pterygoid$/,both:true},
 face:{n:'Мимические мышцы',rx:/^(Frontalis|Occipitalis|Temporoparietalis|Procerus|Corrugator supercilii|Nasalis|Depressor septi nasi|Levator labii superioris|Levator labii superioris alaeque nasi|Levator anguli oris|Zygomaticus major|Zygomaticus minor|Risorius|Buccinator|Orbicularis oris|Depressor anguli oris|Depressor labii inferioris|Mentalis)$|orbicularis oculi$|platysma$/,both:true},
 eye:{n:'Мышцы глазного яблока и века',rx:/(inferior|superior) (oblique|rectus)$|(lateral|medial) rectus$|levator palpebrae superioris$/,both:true},
 phar:{n:'Мышцы гортани, глотки, языка и нёба',rx:/arytenoid$|cricothyroid$|vocalis$|aryepiglotticus$|pharyngeal constrictor$|palatopharyngeus$|salpingopharyngeus$|stylopharyngeus$|veli palatini$|^Uvular muscle$|genioglossus$|hyoglossus$/,both:true}});
Object.assign(PALP,{
 splen:'От остистых отростков нижних шейных и верхних грудных позвонков косо вверх и наружу – к сосцевидному отростку и поперечным отросткам верхних шейных позвонков. Прощупываются сбоку-сзади на шее, между трапециевидной и грудино-ключично-сосцевидной; напрягаются при повороте головы в свою сторону.',
 semisp:'Продольный валик по обе стороны от средней линии шеи, под трапециевидной. Идут от поперечных отростков грудных и нижних шейных позвонков к затылочной кости и остистым отросткам. Напрягаются, когда голову разгибают против сопротивления.',
 longC:'Лежат на передней поверхности шейных позвонков, позади глотки и пищевода. Руками не прощупываются; о работе судят по кивку с втягиванием подбородка без напряжения грудино-ключично-сосцевидных.',
 hyo:'Мышцы выше и ниже подъязычной кости: дно полости рта и передняя поверхность шеи по бокам от гортани. Тонкие, поверхностные; напрягаются при глотании и при открывании рта против сопротивления.',
 diaph:'Купол между грудной и брюшной полостью, крепится к нижним рёбрам, грудине и поясничным позвонкам. Доступен только край – под рёберной дугой на выдохе, у расслабленного человека лёжа на спине.',
 icE:'В промежутках между рёбрами, волокна идут косо вниз и вперёд. Прощупываются как податливая полоска между соседними рёбрами сбоку грудной клетки.',
 icI:'В межрёберных промежутках под наружными, волокна идут косо вниз и назад. Отдельно от наружных не прощупываются.',
 serrP:'Тонкие пластинки под ромбовидными (верхняя) и под широчайшей (нижняя), идут от остистых отростков к рёбрам. Отдельно не прощупываются.',
 tibP:'В глубине голени между большеберцовой и малоберцовой костью. Доступно сухожилие – позади и ниже внутренней лодыжки, по пути к ладьевидной кости; напрягается, когда стопу поворачивают подошвой внутрь.',
 per:'Наружная поверхность голени от головки малоберцовой кости вниз; сухожилия огибают наружную лодыжку сзади. Напрягаются, когда наружный край стопы поднимают.',
 toeF:'В глубине задней поверхности голени под камбаловидной. Доступны сухожилия позади внутренней лодыжки и напряжение при сгибании пальцев против сопротивления.',
 toeE:'Передне-наружная поверхность голени рядом с передней большеберцовой. Сухожилия видны на тыле стопы, когда пальцы тянут вверх.',
 footI:'Мягкие ткани подошвы под плотным подошвенным апоневрозом: брюшко по внутреннему краю свода (отводящая большой палец), середина подошвы (короткий сгибатель пальцев), наружный край.',
 rf:'Посередине передней поверхности бедра, от передней нижней подвздошной ости к надколеннику. Единственная головка четырёхглавой, которая проходит через тазобедренный сустав.',
 vmo:'Внутренняя часть передней поверхности бедра; нижние волокна образуют «каплю» над внутренним краем надколенника. Хорошо видна при полном разгибании колена.',
 bfem:'Наружная часть задней поверхности бедра. Сухожилие – плотный тяж с наружной стороны подколенной ямки, идёт к головке малоберцовой кости.',
 pes:'Три сухожилия сходятся на внутренней поверхности большеберцовой кости ниже колена («гусиная лапка»). Портняжная идёт наискось по передней поверхности бедра, тонкая – по внутренней, полусухожильная – по задней.',
 pop:'В глубине подколенной ямки, от наружного мыщелка бедра косо вниз к задней поверхности большеберцовой кости. Лежит под икроножной и прощупывается с трудом – у внутреннего края голени сразу под коленом.',
 pron:'Круглый пронатор – косой валик от внутреннего надмыщелка плеча к середине лучевой кости, в верхней трети предплечья спереди. Квадратный лежит глубоко над запястьем и не прощупывается.',
 supi:'В глубине верхней трети предплечья, огибает лучевую кость снаружи. Лежит под разгибателями запястья; через него проходит глубокая ветвь лучевого нерва.',
 then:'Мышечное возвышение у основания большого пальца на ладони. Приводящая большой палец – в глубине первого межпальцевого промежутка, прощупывается щипком между большим и указательным пальцами.',
 thL:'Длинные сгибатель, разгибатели и отводящая мышца большого пальца лежат на предплечье; сухожилия образуют края «анатомической табакерки» у основания большого пальца на тыле кисти.',
 handI:'Между пястными костями (межкостные) и на ладони вдоль сухожилий сгибателей (червеобразные). Первая тыльная межкостная – брюшко между большим и указательным пальцами на тыле кисти.'});
/* тот же мускул без подсветки обеих сторон и «другая сторона» */
const MKS=k=>{const s=k+'S';if(!MK[s]){MK[s]={n:MK[k].n,rx:MK[k].rx,alt:1};if(PALP[k])PALP[s]=PALP[k]}return s};
const MKO=k=>{const b=MK[k].both?MKS(k):k,o=b+'_o';if(!MK[o]){MK[o]={n:MK[k].n+' – другая сторона',rx:MK[k].rx,opp:1};if(PALP[k])PALP[o]=PALP[k]}return o};
['gmax','gmed','quad','ham','calf','tibA','ilio','erL','obl','erT'].forEach(MKS);
['scm','scal','splen','trapU','lev','semisp','gmax','gmed','quad','ham','calf','tibA','ilio','obl','erL','erT','ql','addH','tfl','gmin','pir','rf','per','tibP','lat','rhom','trapM','delP','serr'].forEach(MKO);

/* ---------- новые отделы: источники ---------- */
const SRC0=SRC.length;
SRC.push(
 {t:'Falla, Jull, Hodges, 2004, Spine 29(19):2108–2114. Кивок с втягиванием подбородка лёжа: у 10 человек с хронической болью в шее активность глубоких сгибателей шеи ниже, чем у 10 здоровых.',u:'https://research.birmingham.ac.uk/en/publications/patients-with-neck-pain-demonstrate-reduced-electromyographic-act/',chk:'сверено по резюме публикации'},
 {t:'Обзор 2008 года (PMID 18804003). Тест кивка: при боли в шее глубокие сгибатели работают слабее, поверхностные – сильнее.',u:'https://pubmed.ncbi.nlm.nih.gov/18804003/',chk:'сверено по резюме публикации'},
 {t:'De Troyer, Boriek, 2011, Compr Physiol 1(3):1273–1300. Механика дыхательных мышц: диафрагма, межрёберные, мышцы шеи и живота.',u:'https://pubmed.ncbi.nlm.nih.gov/23733642/',chk:'сверено по резюме публикации'},
 {t:'Snijders и соавт., 1995, Spine 20(18):1989–1993. Сидение нога на ногу и активность косых мышц живота у здоровых людей.',u:'https://pubmed.ncbi.nlm.nih.gov/8578373/',chk:'сверено по резюме публикации'},
 {t:'McFadyen, Winter, 1988, J Biomech 21(9):733–744. Подъём и спуск по лестнице: движения, моменты в суставах и работа мышц.',u:'https://doi.org/10.1016/0021-9290(88)90282-5',chk:'сверены название и выходные данные; выводы – по изложению в более поздней статье (PMC4658237)'},
 {t:'Boudreau и соавт., 2009, J Sport Rehabil 18(1):91–103. Выпад, присед на одной ноге и шаг через ступеньку: активность мышц таза и бедра у 44 здоровых людей.',u:'https://pubmed.ncbi.nlm.nih.gov/19321909/',chk:'сверено по резюме публикации'},
 {t:'Escamilla, 2001, Med Sci Sports Exerc 33(1):127–141. Обзор: силы в колене и работа мышц в приседе.',u:'https://pubmed.ncbi.nlm.nih.gov/11194098/',chk:'сверено по резюме публикации'},
 {t:'Csapo, Maganaris, Seynnes, Narici, 2010, J Exp Biol 213:2582–2588. Привычка к каблукам: у 11 женщин пучки икроножной мышцы короче, а ахиллово сухожилие жёстче, чем у 9 женщин, носящих плоскую обувь.',u:'https://www.research.unipd.it/handle/11577/3267057',chk:'сверено по резюме публикации'},
 {t:'Winter, Yack, 1987, Electroencephalogr Clin Neurophysiol 67(5):402–411. Профили активности мышц при обычной ходьбе.',u:'https://doi.org/10.1016/0013-4694(87)90003-4',chk:'сверены название и выходные данные; резюме недоступно, фазы – по общепринятому описанию цикла шага'},
 {t:'Novacheck, 1998, Gait Posture 7(1):77–95. Обзор биомеханики бега: фазы, движения в суставах, время включения мышц.',u:'https://doi.org/10.1016/s0966-6362(97)00038-6',chk:'сверены название, выходные данные и аннотация'},
 {t:'Исследование (PMID 17326516). Опора под предплечье и под запястье при работе мышью: 12 мужчин, активность трапециевидной, дельтовидной, двуглавой и разгибателей запястья и пальцев.',u:'https://www.pubmed.gov/17326516/',chk:'сверено по резюме публикации'},
 {t:'Phys Ther, 2003, 83(9):816–830 (PMID 12940768). Наклон клавиатуры, положение запястья и активность мышц предплечья.',u:'https://pubmed.ncbi.nlm.nih.gov/12940768/',chk:'сверено по резюме публикации'},
 {t:'Snodgrass и соавт., 2003, Aust J Physiother 49(4):243–250. Боль в большом пальце у физиотерапевтов: 24 человека с болью и 20 без неё.',u:'https://openresearch.newcastle.edu.au/articles/journal_contribution/Factors_related_to_thumb_pain_in_physiotherapists/28960931',chk:'сверено по резюме публикации'},
 {t:'Arnold, Ward, Lieber, Delp, 2010, Ann Biomed Eng 38(2):269–279. Модель нижней конечности по данным 21 препарата: как длина мышц и плечи сил зависят от углов в суставах.',u:'https://pubmed.ncbi.nlm.nih.gov/19957039/',chk:'сверены название, выходные данные и аннотация; числа атласа с таблицами статьи не сверялись'});
const S_DCF=SRC0,S_CCF=SRC0+1,S_RESP=SRC0+2,S_CROSS=SRC0+3,S_STAIR=SRC0+4,S_LUNGE=SRC0+5,S_SQK=SRC0+6,S_HEEL=SRC0+7,S_GAIT=SRC0+8,S_RUN=SRC0+9,S_MOUSE=SRC0+10,S_KEYB=SRC0+11,S_THUMB=SRC0+12,S_LEGM=SRC0+13;

/* ---------- новые отделы: опоры и реквизит ---------- */
const lowSole=(S,sd)=>{const R=M.rig[sd];let lo=1e9;for(const z of[-.05,.03,.1,.17])lo=Math.min(lo,legPoint(sd,[R.ank[0],M.min[1],R.ank[2]+z],S,false,true).y);return lo};
/* опора на выбранную стопу без поиска равновесия: сидя, на носках, на ступеньке */
const plantRoot=(S,P,c,V)=>{const sd=V&&V.pinO?3-mv.side:mv.side,R=M.rig[sd],q=legPoint(sd,[R.ank[0],M.min[1],R.ank[2]+.03],S,false,true);S.root.makeTranslation(V&&V.pinX?R.ank[0]-q.x:0,M.min[1]-lowSole(S,sd)+((P&&P.up)||0)/100+((V&&V.lift)||0),R.ank[2]+.03-q.z)};
/* шаг на месте: на полу та стопа, которая ниже */
const gaitRoot=(S,P,c,V)=>{S.root.makeTranslation(0,M.min[1]-Math.min(lowSole(S,1),lowSole(S,2))+((P&&P.up)||0)/100,0)};
const hipW=(S,sd)=>legPoint(sd||mv.side,M.rig[sd||mv.side].hip,S,true).applyMatrix4(S.root);
const chairPf=(S,show,back,dz)=>{const h=hipW(S,1).add(hipW(S,2)).multiplyScalar(.5),top=h.y-.085,fl=M.min[1];show('pfloor',0,fl-.012,h.z+.3).scale.set(1.2,.02,1.5);show('wA',0,top-.02,h.z+.1+(dz||0)).scale.set(.46,.04,.46);show('wB',0,(top-.04+fl)/2,h.z+.1+(dz||0)).scale.set(.08,top-.04-fl,.08);if(back)show('wC',0,top+.21,h.z-.15).scale.set(.44,.42,.03)};
/* кисти ложатся на бёдра: позы с пометкой rest подгоняются под ногу */
const restHands=sc=>(c,S)=>{const sd=mv.side,R=M.rig[sd],seen=new Set();sc.vars.forEach(V=>V.K.forEach(k=>{const Q=k[1];if(!Q.rest||seen.has(Q))return;seen.add(Q);S.bones.forEach(m=>m.identity());S.pr.set(0,0);bodyState(S,Q);const f=Q.rest===1?.82:Q.rest,t=legPoint(sd,[R.hip[0]+(R.kn[0]-R.hip[0])*f+c.sg*.01,R.hip[1]+(R.kn[1]-R.hip[1])*f,R.hip[2]+.1],S,true);reach(sd,Q,t,S,['el','fx'])}))};
const flr=(show,z,w,l)=>show('pfloor',0,M.min[1]-.012,z||.1).scale.set(w||1.2,.02,l||1.4);
const SEAT={hip:86,knee:86,flat:1,el:8,pl:85,fx:62,pr:150,ir:12,sym:true};
const H3=(a,b,c)=>[['Исходная поза',.12,a[0],a[1]],[b[0],.38,b[1],b[2]],[c[0],1,c[1],c[2]]];
const LIE0={},PRN0={ank:62};
const N_LIM=GEN_LIM+' Движение шеи делится между позвонками по средним долям из рентгеновских и томографических измерений; у конкретного человека доли другие. Жевательных мышц в модели нет. Головокружение, онемение рук или лица, резкая боль при движении головы – повод направить клиента к врачу.';

/* ---------- шея ---------- */
SCN.push(
{id:'n_rot',g:'Шея',n:'Поворот головы',t:'Оглянуться через плечо',dur:5,ld:.75,src:[],lim:N_LIM+' Около половины поворота даёт сустав между первым и вторым шейными позвонками – так же на модели. Подсвечены обе стороны: мышцы на стороне поворота и на противоположной работают по-разному.',cam:{loc:[0,1.4,0],r:.42,rh:.5,az:2.5,pol:1.3,cmp:.8},rootFn:plantRoot,pf:(S,c,show)=>chairPf(S,show),
  q:[{q:'В какую сторону повернуть голову труднее? Где при этом тянет или болит – на стороне поворота или на противоположной?',f:'Ограничен или болезнен поворот головы в эту сторону'},{q:'Вы подолгу сидите, повернув голову в одну сторону – второй монитор, собеседник сбоку, телевизор не по центру?',f:'Подолгу держит голову повёрнутой в эту сторону'}],
  vars:[
   {n:'Поворот шеей',K:hold(SEAT,{...SEAT,ny:66}),ph:H3([{},'Сидит прямо, взгляд вперёд.'],['Поворот',{splen:'A.7',subocc:'A.6',scm_o:'A.7',lev:'S.4',trapU_o:'S.3'},'Голову поворачивают ременные мышцы и нижняя косая мышца головы на стороне поворота и грудино-ключично-сосцевидная на противоположной.'],['Голова повёрнута',{splen:'T.6',subocc:'T.6',scm_o:'T.6',lev:'T.4',trapU_o:'T.3',scal_o:'T.3'},'Крайнее положение: мышцы-вращатели укорочены и удерживают голову, их пары на другой стороне растянуты. В режиме «Длина мышц» видно, что именно натянуто.'])},
   {n:'Поворот при выдвинутой голове',K:hold({...SEAT,fwd:14,np:4,nf:-6,ty0:1.1,ty1:1.42},{...SEAT,fwd:14,np:4,nf:-6,ty0:1.1,ty1:1.42,ny:52}),
    diff:{subocc:['hyp','Голова вынесена вперёд, верхняя шея уже разогнута: подзатылочные мышцы начинают поворот из укороченного положения. Версия по позе.'],scm_o:['nd',''],splen:['nd','']},
    ph:H3([{subocc:'T.4',semisp:'T.4'},'Сидит сутуло, голова вынесена вперёд.'],['Поворот',{splen:'A.7',subocc:'A.8',scm_o:'A.7',lev:'S.5'},'Из сутулой позы поворот короче: нижние шейные позвонки согнуты, верхние разогнуты.'],['Голова повёрнута',{splen:'T.6',subocc:'T.8',scm_o:'T.6',lev:'T.5',semisp:'T.4'},'Объём поворота меньше, чем при прямой посадке. Это видно на модели как поза; измерений именно для этой сцены в сверенных источниках нет.'])},
   {n:'Поворот вместе с корпусом',K:hold(SEAT,{...SEAT,ny:38,tw:34}),
    diff:{splen:['hypd','Часть поворота берёт на себя грудной отдел – шее нужно повернуться меньше. Версия по позе.'],scm_o:['hypd',''],obl:['hyp','']},
    ph:H3([{},'Сидит прямо.'],['Поворот',{obl:'A.6',erT:'S.4',splen:'A.5',scm_o:'A.5',subocc:'S.4'},'Поворачиваются и грудная клетка, и голова.'],['Корпус и голова повёрнуты',{obl:'T.5',erT:'T.4',splen:'T.4',scm_o:'T.4',subocc:'T.4'},'Тот же взгляд назад при меньшем повороте шеи: работу делят косые мышцы живота и мышцы грудного отдела.'])}]},
{id:'n_up',g:'Шея',n:'Запрокинуть голову',t:'Смотреть вверх: потолок, верхняя полка, мойка в парикмахерской',dur:5,ld:.75,src:[],lim:N_LIM+' Когда голова уходит за вертикаль, её удерживают мышцы передней поверхности шеи – это следует из положения центра тяжести головы; измерений для этих поз в сверенных источниках нет.',cam:{loc:[0,1.5,0],r:.5,rh:.55,az:1.9,pol:1.35,cmp:.8},rootFn:footRoot,pf:(S,c,show)=>flr(show),
  q:[{q:'Вам приходится подолгу смотреть вверх – красить потолок, работать с верхними полками, развешивать бельё?',f:'Подолгу работает с запрокинутой головой'},{q:'Что вы чувствуете, когда запрокидываете голову: сжатие в затылке, натяжение спереди шеи, головокружение?',f:'Неприятные ощущения при запрокидывании головы'}],
  vars:[
   {n:'Разгибается вся шея',both:1,K:hold(P0,{nf:-36}),ph:H3([{},'Стоит прямо.'],['Голова уходит назад',{splen:'A.5',semisp:'A.5',subocc:'A.5',longC:'C.4',scm:'C.4'},'Движение начинают разгибатели шеи. Как только голова уходит за вертикаль, её вес тянет назад – движение тормозят передние мышцы.'],['Голова запрокинута',{longC:'T.5',scm:'T.5',hyo:'T.3',subocc:'T.3'},'Голова лежит позади опоры: её удерживают грудино-ключично-сосцевидные и глубокие сгибатели, а задние мышцы укорочены и сжаты.'])},
   {n:'Только верхняя шея, подбородок вверх',both:1,K:hold(P0,{nf:-16,np:4.5}),
    diff:{subocc:['hyp','Разгибание идёт в основном в верхней шее: подзатылочные мышцы укорочены и удерживают голову. Версия по позе.'],semisp:['hyp',''],longC:['hypd','']},
    ph:H3([{},'Стоит прямо.'],['Подбородок вверх',{subocc:'A.7',semisp:'A.6',splen:'S.5'},'Голова выдвигается вперёд, подбородок поднимается.'],['Подбородок вверх, голова впереди',{subocc:'T.8',semisp:'T.7',splen:'T.5',trapU:'T.4',lev:'T.4'},'Голова впереди опоры и при этом разогнута: вес головы держат задние мышцы, особенно подзатылочные.'])},
   {n:'С прогибом в грудном отделе',both:1,K:hold(P0,{nf:-20,fwd:-12,ty0:1.12,ty1:1.42}),
    diff:{longC:['hypd','Часть наклона назад даёт грудной отдел – шея разгибается меньше. Версия по позе.'],scm:['hypd',''],erT:['hyp','']},
    ph:H3([{},'Стоит прямо.'],['Грудь вверх, голова назад',{erT:'A.6',splen:'A.4',semisp:'A.4'},'Разгибаются грудной отдел и шея.'],['Взгляд вверх',{erT:'T.6',longC:'T.3',scm:'T.3',trapM:'T.4',rhom:'T.4'},'Тот же взгляд вверх при меньшем разгибании шеи.'])}]},
{id:'n_tuck',g:'Шея',n:'Кивок с втягиванием подбородка',t:'Упражнение: втянуть подбородок и слегка кивнуть',dur:5,ld:.75,src:[S_DCF,S_CCF],lim:N_LIM+' В исследованиях ['+S_DCF+'] и ['+S_CCF+'] кивок выполняли лёжа на спине с датчиком давления под шеей; здесь он показан сидя. Глубокие сгибатели шеи на модели видны, если скрыть гортань и мышцы передней поверхности шеи.',cam:{loc:[0,1.48,0],r:.36,rh:.45,az:1.57,pol:1.4,cmp:.75},rootFn:plantRoot,pf:(S,c,show)=>chairPf(S,show),
  q:[{q:'Когда вы втягиваете подбородок, что напрягается – глубоко под подбородком или тяжи по бокам шеи спереди?',f:'При кивке заметно напрягаются боковые тяжи шеи'}],
  vars:[
   {n:'Правильно: кивок',both:1,K:hold(SEAT,{...SEAT,np:-2.2,nf:7}),ph:H3([{},'Сидит прямо.'],['Кивок',{longC:'A.6',hyo:'S.3',scm:'S.2'},'Подбородок уходит назад и чуть вниз: это движение в верхней шее, которое делают глубокие сгибатели.'],['Удержание',{longC:'T.6',hyo:'T.3',scm:'T.2',subocc:'T.2'},'Задняя поверхность шеи удлиняется, грудино-ключично-сосцевидные остаются мягкими. У здоровых людей активность глубоких сгибателей растёт с каждой ступенью кивка. ['+S_DCF+']'])},
   {n:'Ошибка: голова вперёд, тяжи напряжены',both:1,K:hold(SEAT,{...SEAT,np:3,nf:18}),
    diff:{scm:['up','У людей с болью в шее при кивке сильнее работают поверхностные сгибатели. ['+S_CCF+']'],scal:['up','['+S_CCF+']'],longC:['down','Глубокие сгибатели при боли в шее работают слабее. ['+S_DCF+']']},
    ph:H3([{},'Сидит прямо.'],['Наклон головы',{scm:'A.6',scal:'A.5',longC:'S.3'},'Вместо кивка голова наклоняется вперёд целиком.'],['Удержание',{scm:'T.6',scal:'T.5',longC:'T.3',semisp:'T.4',splen:'T.4'},'Голова вынесена вперёд, работают поверхностные мышцы. Так кивок выглядит у многих людей с болью в шее. ['+S_CCF+']'])}]},
{id:'n_lie',g:'Шея',n:'С телефоном лёжа',t:'Лежать с телефоном или книгой',dur:6,ld:.5,lie:1,src:[],lim:N_LIM+' Для поз лёжа измерений в сверенных источниках нет: роли – по положению головы относительно опоры, длина мышц – по геометрии модели.',cam:{loc:[0,1.42,.05],r:.6,rh:.7,az:1.3,pol:1.15,cmp:1.1},
  pf:(S,c,show,V)=>{show('pfloor',0,-.03,.75).scale.set(1.1,.02,2.3);if(V.pil){const p=neckPoint([0,1.66,-.1],S).applyMatrix4(S.root);show('wE',0,p.y/2-.02,p.z+.02).scale.set(.5,Math.max(.03,p.y-.02),.3)}if(V.ph1)show('phone',S.hand.x*.4,S.hand.y+.03,S.hand.z).rotation.set(V.ph1,0,0)},
  q:[{q:'Вы читаете или смотрите в телефон лёжа? В какой позе – на спине с высокой подушкой, на животе на локтях?',f:'Подолгу лежит с телефоном или книгой'}],
  vars:[
   {n:'На спине, высокая подушка',both:1,pil:1,ph1:.7,rootFn:supRoot,K:hold({...LIE0,nf:38,el:34,pl:88,fx:118,pr:120,sym:true},{...LIE0,nf:38,el:34,pl:88,fx:118,pr:120,sym:true}),ph:[['Голова на высокой подушке',1,{splen:'T.2',semisp:'T.2'},'Голова согнута подушкой и лежит на опоре: мышцы почти не работают, но задняя поверхность шеи растянута, а передняя укорочена. Переключите режим на «Длина мышц».']]},
   {n:'На спине без подушки, телефон над лицом',both:1,ph1:1.4,rootFn:supRoot,K:hold({...LIE0,el:62,pl:88,fx:96,pr:120,sym:true},{...LIE0,el:62,pl:88,fx:96,pr:120,sym:true}),
    diff:{delA:['hyp','Руки держат телефон на весу над лицом. Версия по позе.'],splen:['hypd','Шея в среднем положении.']},
    ph:[['Телефон над лицом',1,{delA:'T.5',pecMaj:'T.4',bic:'T.4',serr:'T.3'},'Шея лежит ровно, зато руки долго держат телефон на весу: работают передняя часть дельтовидной, большая грудная и сгибатели локтя.']]},
   {n:'На животе, опора на локти',both:1,rootFn:proneRoot2,cam:{loc:[0,1.3,.05],r:.6,rh:.62,az:1.9,pol:1.2,cmp:1.3},K:hold({...PRN0,fwd:-30,ty0:1.0,ty1:1.4,nf:-24,el:60,pl:84,fx:84,pr:150,sym:true},{...PRN0,fwd:-30,ty0:1.0,ty1:1.4,nf:-24,el:60,pl:84,fx:84,pr:150,sym:true}),
    diff:{subocc:['hyp','Голова на весу и разогнута, чтобы смотреть вперёд. Версия по позе.'],semisp:['hyp',''],splen:['hyp',''],erL:['hyp','Поясница прогнута и опирается на суставы.'],serr:['hyp','']},
    ph:[['Опора на локти',1,{semisp:'T.7',splen:'T.6',subocc:'T.7',trapU:'T.5',lev:'T.4',serr:'T.5',erL:'T.3',erT:'T.4'},'Голова держится на весу в разгибании, грудная клетка висит между лопатками: работают разгибатели шеи и передние зубчатые, поясница прогнута.']]}]}
);

/* ---------- дыхание и грудной отдел ---------- */
const CG1={rest:1,hg:30,knee:18,hip:8,flat:1,br:65,bb:45,el:34,pl:80,fx:24,ir:40,pr:140,wf:-40,sym:true},CG2={rest:1,hg:40,knee:18,hip:8,flat:1,br:-34,bb:-38,fwd:10,nf:10,el:36,pl:80,fx:34,ir:40,pr:140,wf:-40,sym:true};
const brK=(I,E)=>[[0,E||P0],[.42,I],[.5,I],[.92,E||P0],[1,E||P0]],B_LIM=GEN_LIM+' Рёбра на модели поворачиваются вокруг своих головок, купол диафрагмы опускается, органы под ним – следом; размах – по измерениям у здоровых людей (см. источники). Лёгкие и сердце в движении не показаны. Роли дыхательных мышц – по обзору ['+S_RESP+'].';
SCN.push(
{id:'b_breath',g:'Дыхание и грудной отдел',n:'Дыхание',t:'Дышать: спокойно, грудью, глубоко',dur:5,ld:.6,src:[S_RESP],lim:B_LIM,cam:{loc:[0,1.22,0],r:.62,rh:.6,az:.75,pol:1.4,cmp:.9},rootFn:footRoot,pf:(S,c,show)=>flr(show),hide:/pectoralis major$/,
  q:[{q:'Когда вы спокойно дышите, что движется заметнее – живот или верх груди и плечи?',f:'В покое дышит верхней частью груди, плечи поднимаются'},{q:'Бывает ли ощущение, что не получается вдохнуть полной грудью? Когда оно появляется?',f:'Жалуется на неполный вдох'}],
  vars:[
   {n:'Спокойное, диафрагмой',both:1,K:brK({bb:28,br:12}),ph:[['Вдох',.42,{diaph:'A.5',icE:'S.3',scal:'S.2'},'Диафрагма опускается, живот и нижние рёбра расходятся. Лестничные мышцы работают даже при спокойном вдохе – они приподнимают верхние рёбра. ['+S_RESP+']'],['Пауза',.5,{diaph:'T.2'},'Вдох закончен.'],['Выдох',.92,{},'Спокойный выдох пассивен: лёгкие и грудная клетка возвращаются сами, мышцы расслабляются. ['+S_RESP+']'],['Пауза',1,{},'Перед следующим вдохом.']]},
   {n:'Верхнее, плечи поднимаются',both:1,K:brK({br:38,bb:-3,ce:7,sym:true}),
    diff:{scal:['hyp','На вдохе поднимаются ключицы и плечи: больше работают лестничные и грудино-ключично-сосцевидные. Версия по позе; уровень в покое у конкретного человека не измерялся.'],scm:['hyp','В норме включается только при глубоком вдохе. ['+S_RESP+']'],trapU:['hyp',''],diaph:['nd','']},
    ph:[['Вдох',.42,{scal:'A.6',scm:'A.5',icE:'A.5',trapU:'S.4',pecMin:'S.4',diaph:'S.3'},'Грудная клетка поднимается вверх, живот почти не движется, плечи идут к ушам.'],['Пауза',.5,{scal:'T.3',trapU:'T.3'},'Вдох закончен.'],['Выдох',.92,{},'Плечи опускаются.'],['Пауза',1,{},'Перед следующим вдохом.']]},
   {n:'Глубокий вдох',both:1,K:brK({br:100,bb:80,fwd:-4,ce:3,sym:true}),
    diff:{diaph:['up','При глубоком вдохе все мышцы вдоха работают сильнее. ['+S_RESP+']'],icE:['up',''],scal:['up',''],scm:['up','Грудино-ключично-сосцевидные подключаются на больших объёмах. ['+S_RESP+']']},
    ph:[['Глубокий вдох',.42,{diaph:'A.9',icE:'A.8',scal:'A.7',scm:'S.6',serrP:'S.4',pecMin:'S.4',erT:'S.3'},'Расходятся и живот, и рёбра, грудной отдел слегка разгибается.'],['Пауза',.5,{diaph:'T.5',icE:'T.4'},'Вдох удерживается.'],['Выдох',.92,{},'Пассивный выдох.'],['Пауза',1,{},'Перед следующим вдохом.']]},
   {n:'Форсированный выдох',both:1,K:[[0,P0],[.3,{br:40,bb:35}],[.38,{br:40,bb:35}],[.8,{br:-34,bb:-35,fwd:6}],[.9,{br:-34,bb:-35,fwd:6}],[1,P0]],
    diff:{obl:['up','Активный выдох делают мышцы живота и внутренние межрёберные. ['+S_RESP+']'],trAbd:['up',''],recAbd:['up',''],icI:['up','']},
    ph:[['Вдох',.38,{diaph:'A.7',icE:'A.6',scal:'S.4'},'Обычный вдох перед выдохом.'],['Форсированный выдох',.9,{obl:'A.8',trAbd:'A.8',recAbd:'A.6',icI:'A.6'},'Мышцы живота сжимают брюшную полость и толкают диафрагму вверх, внутренние межрёберные опускают рёбра. ['+S_RESP+']'],['Возврат',1,{},'Мышцы живота расслабляются.']]}]},
{id:'b_cough',g:'Дыхание и грудной отдел',n:'Кашель и чихание',t:'Кашлять или чихать',dur:3.2,ld:1,src:[S_RESP],lim:B_LIM+' Боль в пояснице или шее, которая «простреливает» при кашле и чихании, – повод направить клиента к врачу.',cam:{loc:[0,1.05,.05],r:.8,rh:.85,az:1.25,pol:1.4,cmp:1.2},rootFn:footRoot,pf:(S,c,show)=>flr(show),hide:/^Aponeurosis of (external|internal)/,
  q:[{q:'Отдаёт ли кашель или чихание в поясницу, шею или в ногу?',f:'Кашель или чихание отдаёт в спину'},{q:'У вас был долгий кашель в последние недели? Болели ли после него мышцы живота или рёбра?',f:'Недавно был затяжной кашель'}],
  vars:[
   {n:'Стоя прямо',both:1,K:[[0,P0],[.3,{br:65,bb:45,nf:-8,fwd:-3}],[.42,{br:65,bb:45,nf:-8,fwd:-3}],[.58,{br:-34,bb:-38,fwd:22,nf:16,hg:8}],[.72,{br:-34,bb:-38,fwd:22,nf:16,hg:8}],[1,P0]],
    ph:[['Вдох',.3,{diaph:'A.8',icE:'A.7',scal:'S.5'},'Быстрый глубокий вдох.'],['Запирание',.42,{obl:'T.8',trAbd:'T.8',recAbd:'T.7',diaph:'T.6'},'Голосовая щель закрыта, мышцы живота напрягаются – давление в груди и животе растёт.'],['Толчок',.72,{obl:'A1',trAbd:'A1',recAbd:'A1',icI:'A.8',lat:'S.5',erL:'S.5'},'Резкий выдох: мышцы живота работают на пределе, корпус сгибается толчком. Широчайшая и разгибатели спины удерживают корпус.'],['Возврат',1,{erL:'A.4'},'Корпус выпрямляется.']]},
   {n:'С опорой руками на бёдра',both:1,K:[[0,P0],[.3,CG1],[.42,CG1],[.58,CG2],[.72,CG2],[1,P0]],
    diff:{erL:['hypd','Руки упираются в бёдра и берут на себя часть веса корпуса. Версия по позе; измерений нет.'],recAbd:['nd','']},
    ph:[['Наклон и вдох',.3,{diaph:'A.8',icE:'A.7',tri:'T.3'},'Лёгкий наклон, ладони на бёдрах.'],['Запирание',.42,{obl:'T.8',trAbd:'T.8',recAbd:'T.7'},'Мышцы живота напрягаются.'],['Толчок',.72,{obl:'A1',trAbd:'A1',recAbd:'A1',icI:'A.8',tri:'T.5',lat:'S.4',erL:'S.3'},'Толчок приходится на корпус, который опирается на руки: спина сгибается меньше.'],['Возврат',1,{erL:'A.3'},'Выпрямление.']]}]},
{id:'b_post',g:'Дыхание и грудной отдел',n:'Осанка: грудной отдел',t:'Стоять сутуло или «грудь колесом»',dur:6,ld:.45,src:[],lim:GEN_LIM+' Связь осанки с болью атлас не оценивает. Для этих поз показана длина мышц по геометрии модели и версия того, какие мышцы удерживают позу; измерений нет.',cam:{loc:[0,1.25,0],r:.62,rh:.62,az:2.0,pol:1.4,cmp:.9},rootFn:footRoot,pf:(S,c,show)=>flr(show),hide:HB,
  q:[{q:'В какой позе вы обычно стоите и сидите – плечи впереди, спина округлена? Можете ли выпрямиться без усилия?',f:'Привычная сутулая осанка'}],
  vars:[
   {n:'Ровная стойка',both:1,K:hold(P0,{el:1}),ph:H3([{},'Стоит прямо.'],['Стойка',{erT:'T.3'},'Ровная стойка.'],['Ровная стойка',{erT:'T.3',trapM:'T.2',rhom:'T.2',semisp:'T.3'},'Голова над плечами, лопатки лежат на грудной клетке: мышцы работают на низком уровне.'])},
   {n:'Сутулая: плечи вперёд',both:1,K:hold(P0,{fwd:16,ty0:1.12,ty1:1.44,np:4.5,nf:-8,cp:11,ir:16,el:4,pl:60,sym:true}),
    diff:{semisp:['hyp','Голова вынесена вперёд: её вес держат разгибатели шеи. Версия по позе.'],subocc:['hyp',''],rhom:['nd','Ромбовидные и средняя трапеция растянуты; работают ли они сильнее – данных нет.'],trapM:['nd',''],pecMin:['nd','Малая грудная укорочена.'],erT:['nd','']},
    ph:H3([{},'Стоит прямо.'],['Плечи уходят вперёд',{pecMin:'S.3',serr:'S.3'},'Грудной отдел округляется, лопатки расходятся.'],['Сутулая стойка',{semisp:'T.6',subocc:'T.6',splen:'T.5',trapU:'T.4',lev:'T.4',erT:'T.3',rhom:'T.3',trapM:'T.3'},'Грудной отдел согнут, плечи впереди, голова вынесена. В режиме «Длина мышц» видно: грудные укорочены, мышцы между лопатками растянуты.'])},
   {n:'«Грудь колесом»',both:1,K:hold(P0,{fwd:-10,ty0:1.1,ty1:1.42,cp:-11,pt:8,el:4,pl:20,sym:true}),
    diff:{erT:['hyp','Грудной отдел разогнут активно: разгибатели спины и мышцы между лопатками работают постоянно. Версия по позе.'],rhom:['hyp',''],trapM:['hyp',''],erL:['hyp','']},
    ph:H3([{},'Стоит прямо.'],['Лопатки сводятся',{rhom:'A.6',trapM:'A.6',erT:'A.5'},'Лопатки сводятся, грудь поднимается.'],['Поза удерживается',{erT:'T.6',rhom:'T.6',trapM:'T.6',trapL:'T.4',erL:'T.5'},'Поза держится мышечным усилием: её нельзя сохранять долго без усталости между лопатками.'])}]},
{id:'b_reach',g:'Дыхание и грудной отдел',n:'Достать с заднего сиденья',t:'Сидя повернуться и потянуться рукой назад',dur:5,ld:.75,src:[],lim:N_LIM+' Для этой сцены измерений в сверенных источниках нет: роли – по функциональной анатомии.',cam:{loc:[0,1.2,0],r:.66,rh:.7,az:2.75,pol:1.2,cmp:1.1},rootFn:plantRoot,pf:(S,c,show)=>{chairPf(S,show,1);props.wC.scale.x=.3},hide:HB,
  q:[{q:'Вы часто тянетесь назад из положения сидя – за сумкой на заднем сиденье, к розетке за креслом?',f:'Часто тянется рукой назад из положения сидя'},{q:'Где возникает боль при таком движении – в плече спереди, между лопатками, в пояснице?',f:'Боль при повороте с вытянутой назад рукой'}],
  vars:[
   {n:'Поворот корпусом',K:hold(SEAT,{...SEAT,sym:false,tw:38,ny:42,el:-34,pl:60,fx:22,ir:-10,pr:90,o:{el:8,pl:85,fx:62,pr:150,ir:12}}),ph:H3([{},'Сидит прямо.'],['Поворот и рука назад',{obl:'A.7',erT:'S.5',delP:'A.6',lat:'S.5',rhom:'S.5',trapM:'S.5',splen:'A.5',scm_o:'A.5'},'Грудная клетка поворачивается, рука уходит назад.'],['Рука за спинкой сиденья',{obl:'T.6',erT:'T.5',delP:'T.6',lat:'T.4',rhom:'T.5',trapM:'T.5',tri:'T.4',splen:'T.4',scm_o:'T.4'},'Движение делят корпус и плечо: косые мышцы живота поворачивают грудную клетку, задняя часть дельтовидной и мышцы лопатки отводят руку назад.'])},
   {n:'Только рукой, корпус на месте',K:hold(SEAT,{...SEAT,sym:false,tw:8,ny:30,el:-52,pl:50,fx:30,ir:-25,pr:90,cp:-12,o:{el:8,pl:85,fx:62,pr:150,ir:12}}),
    diff:{delP:['hyp','Корпус почти не повёрнут – весь путь проходит плечо, до крайнего разгибания. Версия по позе.'],rhom:['hyp',''],pecMaj:['nd','Большая грудная и передняя капсула плеча растянуты – видно в режиме «Длина мышц».'],obl:['hypd','']},
    ph:H3([{},'Сидит прямо.'],['Рука назад',{delP:'A.9',lat:'A.6',rhom:'A.7',trapM:'A.6',tmaj:'S.5'},'Рука тянется назад почти без поворота корпуса.'],['Рука в крайнем разгибании',{delP:'T.9',lat:'T.6',rhom:'T.7',trapM:'T.6',tri:'T.5',obl:'T.3'},'Плечо в крайнем разгибании с поворотом: работает задняя часть дельтовидной, передняя поверхность плеча растянута. Так тянутся за тяжёлой сумкой и срывают плечо.'])}]}
);
/* ---------- ноги: общие части ---------- */
const LG_LIM=GEN_LIM+' Нагрузку на суставные поверхности, мениски и связки атлас не показывает. Отёк, блокировка или «подкашивание» колена, боль в икре с отёком и покраснением – повод направить клиента к врачу.';
/* поворот и наклон таза в шаге: всё тело поворачивается вокруг центра таза, ноги в это время повёрнуты в суставах обратно (см. gaitK) */
const pelvRot=(S,P)=>{const sx=mv.side===1?1:-1,a=((P&&P.pvo)||0)*D2R*sx,f=-((P&&P.pvr)||0)*D2R*sx;if(!a&&!f)return;const H=M.rig[1].hip,c=_vg.set(0,H[1],H[2]).applyMatrix4(S.root);
  S.root.premultiply(_m.makeTranslation(c.x,c.y,c.z).multiply(_m2.makeRotationZ(a)).multiply(_mi.makeRotationY(f)).multiply(_mQ.makeTranslation(-c.x,-c.y,-c.z)))};
const rollFix=(S,P,sd)=>{const a=((P&&P.roll)||0)*D2R*(sd===1?1:-1);if(!a)return;const R=M.rig[sd],p=legPoint(sd,[R.ank[0],M.min[1],R.ank[2]+.03],S,false,true).applyMatrix4(S.root);S.root.premultiply(_m.makeTranslation(p.x,p.y,0).multiply(_m2.makeRotationZ(a)).multiply(_mi.makeTranslation(-p.x,-p.y,0)))};
const stepRoot=(S,P,c,V)=>{plantRoot(S,P,c,V);rollFix(S,P,V&&V.pinO?3-mv.side:mv.side)};
/* точки подошвы в мире: пятка, свод, плюсна, носок */
const soleW=(S,sd)=>{const R=M.rig[sd];return[-.05,.03,.1,.17].map(z=>legPoint(sd,[R.ank[0],M.min[1],R.ank[2]+z],S,false,true).applyMatrix4(S.root))};
/* равновесие вперёд-назад: если центр масс вышел за опору, тело поворачивается в голеностопе опорной ноги (как маятник), стопа остаётся на месте.
   st – опорная сторона, wS – доля одноопорной стойки (0 – обе стопы на полу) */
/* края опоры одной стопы вдоль тела: пятка, свод, плюсна, носок. Пятка и свод перестают быть опорой по мере подъёма над полом (0,5–3 см) – остаются головки плюсневых костей и пальцы; при подъёме носка – наоборот */
const supZ=(S,q,lo)=>{const p=soleW(S,q),s=h=>sm((h-.005)/.025),h=p.map(v=>v.y-lo),a=s(h[0]),b=a*s(h[1]),f=s(h[3]),g=f*s(h[2]),e=g*s(h[1]);
  return[p[0].z+(p[1].z-p[0].z)*a+(p[2].z-p[1].z)*b,p[3].z-(p[3].z-p[2].z)*f-(p[2].z-p[1].z)*g-(p[1].z-p[0].z)*e,Math.min(h[0],h[1],h[2],h[3])]};
const sagBal=(S,st,wS,lim)=>{const R=M.rig[st],A=legPoint(st,R.ank,S).applyMatrix4(S.root),C=bodyCOM(S).applyMatrix4(S.root);let lo=1e9;for(const q of[1,2])for(const p of soleW(S,q))lo=Math.min(lo,p.y);
  const E=supZ(S,st,lo),O=supZ(S,3-st,lo),k=(1-wS)*(1-sm((O[2]-.005)/.025));let z0=Math.min(E[0],E[1]),z1=Math.max(E[0],E[1]);z0+=(Math.min(z0,O[0],O[1])-z0)*k;z1+=(Math.max(z1,O[0],O[1])-z1)*k;
  const L=Math.max(.02,z1-z0),a=z0+L*.2,b=z0+L*(.6+.1*sm((L-.12)/.06)),tz=Math.max(a,Math.min(b,C.z));if(Math.abs(tz-C.z)<1e-4)return 0;
  const dy=C.y-A.y,dz=C.z-A.z,Rr=Math.hypot(dy,dz)||1,phi=Math.max(-lim,Math.min(lim,Math.asin(Math.max(-1,Math.min(1,(tz-A.z)/Rr)))-Math.atan2(dz,dy)));
  S.ank.x-=phi;S.ank.y-=phi;S.root.premultiply(_m.makeTranslation(0,A.y,A.z).multiply(_m2.makeRotationX(phi)).multiply(_mi.makeTranslation(0,-A.y,-A.z)));S.bal=(S.bal||0)+phi;return phi};
/* равновесие в стороны: в стойке на одной ноге тело переносится на опорную стопу (центр масс – не дальше 2 см от её середины к середине тела), подошва остаётся на полу */
const latBal=(S,st,wS)=>{if(!(wS>.001))return 0;const R=M.rig[st],sg=st===1?1:-1,F=legPoint(st,[R.ank[0],M.min[1],R.ank[2]+.04],S,false,true).applyMatrix4(S.root),C=bodyCOM(S).applyMatrix4(S.root),
    tx=sg>0?Math.max(C.x,F.x-.02):Math.min(C.x,F.x+.02),d=(tx-C.x)*wS;if(Math.abs(d)<1e-4)return 0;
  const dx=C.x-F.x,dy=C.y-F.y,Rr=Math.hypot(dx,dy)||1,th=Math.max(-.16,Math.min(.16,Math.atan2(dx,dy)-Math.asin(Math.max(-1,Math.min(1,(dx+d)/Rr)))));
  S.root.premultiply(_m.makeTranslation(F.x,F.y,0).multiply(_m2.makeRotationZ(th)).multiply(_mi.makeTranslation(-F.x,-F.y,0)));S.fev[st===1?'x':'y']-=th;return th};
/* опорная нога – та, чья подошва ниже; вторая считается снятой с опоры, когда её стопа ушла со своего места рядом с опорной (поднята, вынесена вперёд, назад или в сторону) */
const balPost=(S,P,c,V)=>{for(const q of[1,2])if(legPoint(q,M.rig[q].kn,S,true).applyMatrix4(S.root).y<M.min[1]+.11)return;const y=q=>{let lo=1e9;for(const p of soleW(S,q))lo=Math.min(lo,p.y);return lo},l1=y(1),l2=y(2),st=l1<=l2?1:2,ot=3-st,fc=q=>{const R=M.rig[q];return legPoint(q,[R.ank[0],M.min[1],R.ank[2]+.04],S,false,true).applyMatrix4(S.root)},a=fc(st),b=fc(ot),
    wS=sm((Math.hypot(b.x+a.x-(M.rig[1].ank[0]+M.rig[2].ank[0]),b.y-a.y,b.z-a.z)-.012)/.06);sagBal(S,st,wS,.26);latBal(S,st,wS)};
const stepPf=(S,c,show,V,dn)=>{const R=M.rig[mv.side],fl=M.min[1],h=V.lift||.18,z=R.ank[2]+.07;show('pfloor',0,fl-.012,z+(dn?.35:-.2)).scale.set(1.1,.02,1.5);show('wA',0,fl+h/2,z+(dn?-.2:0)).scale.set(.8,h,dn?.5:.3);if(!dn)show('wD',0,fl+h,z+.3).scale.set(.8,h*2,.3)};
const ARMF={el:62,pl:90,fx:12,pr:90,sym:true};
/* ---------- таз и тазобедренный сустав ---------- */
const CRO={hipO:86,kneeO:86,flatO:1,habO:0,hroO:0,ankO:0},XL1={...SEAT,hip:103,knee:80,flat:0,ank:22,hro:-21,hab:6,...CRO,pt:-9,fwd:7,lean:-3},XL2={...SEAT,hip:100,knee:120,flat:0,ank:20,hab:-98,hro:29,...CRO,pt:-6,fwd:5},XL3={...SEAT,lean:-9};
const DRV0={fO:1,hg:-14,hip:74,knee:52,ank:14,hro:7,hipO:74,kneeO:62,ankO:6,hroO:9,el:46,pl:86,fx:52,pr:110,fc:62,sym:true},DRV1={...DRV0,hip:62,knee:26,ank:24,hipO:62,kneeO:34,pt:-14,fwd:14,el:62,fx:22},DRV2={...DRV0,hg:-8,hip:100,knee:84,ank:8,hipO:100,kneeO:92};
const ST_A={fO:1,hip:58,knee:82,flat:1,hg:20,hipO:12,kneeO:40,flatO:1,habO:0,el:8,pl:90,fx:22,o:{el:-10,pl:90,fx:18}},ST_B={hip:5,knee:8,flat:1,hg:5,hipO:44,kneeO:78,ankO:0,habO:0,el:-8,pl:90,fx:18,o:{el:10,pl:90,fx:24}},mixP=(A,B,t)=>{const o={...A};for(const k in A)if(typeof A[k]==='number'&&typeof B[k]==='number')o[k]=A[k]+(B[k]-A[k])*t;if(A.o&&B.o)o.o=mixP(A.o,B.o,t);return o},stK=(A,B)=>{const m=mixP(A,B,.4);const md={...m,fO:0,kneeO:(m.kneeO||0)+34,hipO:(m.hipO||0)+6};return[[0,A],[.1,A],[.3,md],[.58,B],[.72,B],[.88,md],[1,A]]};
const stPh=(e,sx)=>{e=e||{};const m=o=>({...o});return[['Стопа на ступеньке',.1,m({quadS:'T.4',gmaxS:'T.4',gmedS:'T.4',...(e.a||{})}),e.aT||'Стопа стоит на ступеньке, вес ещё на нижней ноге.'],
  ['Подъём',.58,m({quadS:'A1',gmaxS:'A.8',gmedS:'T.7',hamS:'S.5',calfS:'S.5',calfS_o:'A.6',erL:'T.4',...(e.up||{})}),e.upT||'Тело поднимает нога, стоящая на ступеньке: главную работу делают разгибатели колена, им помогает большая ягодичная. Средняя ягодичная держит таз ровно. ['+S_STAIR+']'],
  ['Наверху',.72,m({gmedS:'T.6',calfS:'T.5',ilioS_o:'A.5',tibAS_o:'A.4',...(e.top||{})}),'Опорная нога выпрямлена, другая переносится на следующую ступеньку.'],
  ['Возврат',1,m({quadS:'C.7',gmaxS:'C.5',gmedS:'T.6'}),'Спуск обратно под контролем тех же мышц.']]};
const LU_B={fO:1,hip:82,knee:92,flat:1,hg:8,hipO:-20,kneeO:78,ankO:66,toeO:66,habO:0,kvO:0,el:6,pl:90,fx:16,sym:true},luK=B=>{const md={...B,fO:0,hip:B.hip*.5,knee:B.knee*.5,hg:(B.hg||0)*.5,kv:(B.kv||0)*.5,hipO:B.hipO*.5,kneeO:B.kneeO*.5+12,ankO:B.ankO*.4,toeO:B.toeO*.35};return[[0,ARM0],[.08,ARM0],[.25,md],[.42,B],[.52,B],[.72,md],[.9,ARM0],[1,ARM0]]};
const luPh=e=>{e=e||{};return[['Стойка',.08,{},'Стоит прямо.'],['Шаг и опускание',.42,{quadS:'C.9',gmaxS:'C.8',gmedS:'T.7',hamS:'S.4',quadS_o:'C.6',...(e.dn||{})},e.dnT||'Шаг вперёд, оба колена сгибаются: передняя нога принимает вес и тормозит опускание.'],
  ['Нижняя точка',.52,{quadS:'T1',gmaxS:'T.9',gmedS:'T.7',addH:'T.5',hamS:'T.4',calfS:'T.4',quadS_o:'T.6',erL:'T.4',...(e.lo||{})},e.loT||'Бедро передней ноги почти горизонтально, колено над стопой. Работают четырёхглавая, большая и средняя ягодичные; сгибатели бедра задней ноги растянуты. ['+S_LUNGE+']'],
  ['Подъём',.9,{quadS:'A1',gmaxS:'A.9',gmedS:'T.7',hamS:'S.5',calfS:'S.4',quadS_o:'A.5',...(e.up||{})},'Передняя нога выталкивает тело назад в стойку.'],['Стойка',1,{},'Исходное положение.']]};
/* вторая стопа ставится на пол: сгиб колена подбирается так, чтобы подошва коснулась опоры */
const fitO=(c,S)=>{const sc=c.sc,ot=3-mv.side,R=M.rig[ot],seen=new Set();sc.vars.forEach(V=>V.K.forEach(k=>{const Q=k[1];if(!Q.fO||seen.has(Q))return;seen.add(Q);const rf=V.rootFn||sc.rootFn,low=()=>{S.bones.forEach(m=>m.identity());S.pr.set(0,0);bodyState(S,Q);rf(S,Q,c,V);let lo=1e9;for(const z of[-.05,.03,.1,.17])lo=Math.min(lo,legPoint(ot,[R.ank[0],M.min[1],R.ank[2]+z],S,false,true).applyMatrix4(S.root).y);return lo-M.min[1]-(Q.fO===1?0:Q.fO)};
  if(Q._k0==null)Q._k0=Q.kneeO||0;let best=null,pv=null,pk=0;for(let k=0;k<=140;k+=2){Q.kneeO=k;const v=low();if(pv!=null&&(v===0||v*pv<0)){const r=pk+(k-pk)*Math.abs(pv)/(Math.abs(pv)+Math.abs(v));if(best==null||Math.abs(r-Q._k0)<Math.abs(best-Q._k0))best=r}pv=v;pk=k}Q.kneeO=best==null?Q._k0:Math.round(best*10)/10}))};
SCN.push(
{id:'h_cross',g:'Таз и бедро',n:'Нога на ногу',t:'Сидеть, положив ногу на ногу',dur:6,ld:.45,src:[S_CROSS],col:'len',lim:LG_LIM+' Мышцы в этих позах почти не работают, поэтому сцена открывается в режиме «Длина мышц»: это расчёт по геометрии модели. Наклон таза вбок на сиденье модель не показывает.',cam:{loc:[0,.95,.15],r:.62,rh:.7,az:.75,pol:1.2,cmp:1.0},rootFn:plantRoot,pf:(S,c,show)=>chairPf(S,show),
  q:[{q:'Вы обычно сидите нога на ногу? Какая нога сверху – всегда одна и та же?',f:'Подолгу сидит нога на ногу, эта нога сверху'},{q:'Где тянет или немеет после долгого сидения в этой позе – в ягодице, по наружной стороне бедра, в пояснице?',f:'После сидения нога на ногу тянет в ягодице или пояснице'}],
  vars:[
   {n:'Обе стопы на полу',both:1,K:hold(SEAT,SEAT),ph:[['Ровная посадка',1,{obl:'T.3',erL:'T.3',ilio:'T.2'},'Обе стопы на полу, таз стоит ровно. Косые мышцы живота слегка работают, удерживая таз и поясницу.']]},
   {n:'Колено на колено',pinO:1,K:hold(XL1,XL1),
    diff:{obl:['down','В положении нога на ногу активность косых мышц живота ниже, чем при обычной посадке. ['+S_CROSS+']'],pir:['nd','Грушевидная и ягодичные мышцы верхней ноги растянуты: бедро согнуто и приведено.'],gmaxS:['nd','Растянута.'],erL:['nd','Таз подкручен назад, поясница округлена.']},
    ph:[['Нога на ногу',1,{obl:'T.2',erL:'T.2',addH:'T.2',tfl:'T.2'},'Верхняя нога согнута и приведена, таз подкручивается назад и слегка поворачивается. Мышцы живота работают меньше ['+S_CROSS+'], зато ягодичные и грушевидная верхней ноги растянуты, а сгибатели бедра укорочены.']]},
   {n:'«Четвёрка»: лодыжка на колене',pinO:1,K:hold(XL2,XL2),
    diff:{addH:['nd','Приводящие мышцы растянуты: бедро отведено и повёрнуто наружу.'],pes:['nd','Портняжная укорочена – это её положение.'],gmedS:['nd',''],obl:['nd','']},
    ph:[['Лодыжка на колене',1,{obl:'T.2',erL:'T.2',pes:'T.2'},'Бедро согнуто, отведено и повёрнуто наружу. Растянуты приводящие мышцы и мышцы, поворачивающие бедро внутрь; глубокие вращатели и портняжная укорочены.']]},
   {n:'С опорой на одну ягодицу',both:1,K:hold(SEAT,XL3),rootFn:(S,P,c,V)=>{plantRoot(S,P,c,V);const p=solePt(mv.side);S.root.premultiply(_m.makeTranslation(0,.45,0).multiply(_m2.makeRotationZ(c.sg*5*D2R*sm(((P&&P.u)||0)/.38))).multiply(_mi.makeTranslation(0,-.45,0)))},
    diff:{ql:['hyp','Таз наклонён вбок, поясница изогнута в противоположную сторону: мышцы поясницы двух сторон работают по-разному. Версия по позе.'],erL:['hyp',''],obl:['nd','']},
    ph:H3([{obl:'T.3',erL:'T.3'},'Сидит ровно.'],['Вес уходит на одну ягодицу',{ql:'A.4',erL:'S.4'},'Таз наклоняется – например, из-за кошелька в заднем кармане или привычки сидеть боком.'],['Сидит на одной ягодице',{ql:'T.5',erL:'T.4',obl:'T.3',trunk:'T.3'},'Таз наклонён, поясница выгнута вбок: с одной стороны мышцы укорочены и держат корпус, с другой растянуты.'])}]},
{id:'h_drive',g:'Таз и бедро',n:'За рулём: ноги и таз',t:'Долго вести машину',dur:6,ld:.45,src:[],lim:LG_LIM+' Для поз ног за рулём измерений в сверенных источниках нет: показаны поза, длина мышц по геометрии модели и версия того, какие мышцы держат ногу на педали.',cam:{loc:[0,.9,.25],r:.72,rh:.78,az:1.2,pol:1.3,cmp:1.1},rootFn:plantRoot,pf:(S,c,show,V)=>{chairPf(S,show,1,-.02);const R=M.rig[mv.side],a=legPoint(mv.side,[R.ank[0],M.min[1],R.ank[2]+.1],S,false,true).applyMatrix4(S.root);show('wD',a.x,a.y-.012,a.z+.02).scale.set(.1,.012,.2);props.wD.rotation.set(-.6,0,0);const fa=palmFrame(mv.side,S),fb=palmFrame(3-mv.side,S),m=fa.c.clone().addScaledVector(fa.n,.02).add(fb.c.clone().addScaledVector(fb.n,.02)).multiplyScalar(.5);show('wheel',0,m.y,m.z)},
  q:[{q:'Сколько часов подряд вы проводите за рулём? Коробка автоматическая или механическая?',f:'Подолгу за рулём без перерыва'},{q:'Что устаёт или немеет к концу поездки – правая голень, ягодица, поясница, задняя поверхность бедра?',f:'После долгой езды устаёт правая нога или ягодица'}],
  vars:[
   {n:'Нога на педали газа',K:hold(DRV0,DRV0),ph:[['Нога держит педаль',1,{tibAS:'T.4',calfS:'T.3',ilioS:'T.3',toeE:'T.3',erL:'T.2'},'Правая стопа часами держит одно и то же положение на педали: работают передняя большеберцовая и икроножные, бедро удерживает подвздошно-поясничная. Движения почти нет – это статическая нагрузка.']]},
   {n:'Сиденье далеко: нога почти прямая',K:hold(DRV1,DRV1),
    diff:{hamS:['nd','Задняя поверхность бедра натянута: колено почти прямое, таз подкручен назад.'],erL:['hyp','Чтобы достать до руля, спина округляется и отрывается от спинки. Версия по позе.'],ilioS:['hyp','']},
    ph:[['Тянется к педалям',1,{tibAS:'T.4',calfS:'T.4',ilioS:'T.4',quadS:'T.3',erL:'T.4',toeE:'T.3'},'До педалей и руля приходится тянуться: колено почти прямое, таз съезжает вперёд, поясница округляется и теряет опору.']]},
   {n:'Сиденье низко: колени выше таза',K:hold(DRV2,DRV2),
    diff:{ilioS:['nd','Сгибатели бедра укорочены: угол между бедром и корпусом острый.'],gmaxS:['nd','Ягодичные растянуты и сдавлены сиденьем.'],hamS:['nd','']},
    ph:[['Колени выше таза',1,{tibAS:'T.4',calfS:'T.3',ilioS:'T.2',erL:'T.3'},'Бёдра сильно согнуты: сгибатели бедра укорочены, ягодичные растянуты, таз подкручен назад.']]}]},
{id:'h_stairs',g:'Таз и бедро',n:'Подъём по лестнице',t:'Подниматься по лестнице',dur:4,ld:.85,src:[S_STAIR],lim:LG_LIM+' Показан один шаг вверх и возврат. Варианты с ошибками – версия по позе.',cam:{loc:[0,.75,.15],r:.95,rh:.95,az:1.15,pol:1.4,cmp:1.4},rootFn:stepRoot,pf:(S,c,show,V)=>stepPf(S,c,show,V),hide:HB,
  q:[{q:'Где устаёт или болит при подъёме по лестнице – спереди в колене, в ягодице, в икре?',f:'Боль или усталость при подъёме по лестнице'},{q:'Вы поднимаетесь, наклоняясь вперёд или подтягиваясь за перила?',f:'Поднимается по лестнице с опорой на перила или сильным наклоном'}],
  vars:[
   {n:'Обычный шаг',lift:.18,K:stK(ST_A,ST_B),ph:stPh()},
   {n:'Через ступеньку',lift:.34,K:stK({...ST_A,hip:86,knee:112,hg:30},ST_B),
    diff:{quadS:['hyp','Колено и бедро согнуты сильнее – разгибателям приходится работать из более невыгодного положения. Версия по позе.'],gmaxS:['hyp','']},ph:stPh({up:{quadS:'A1',gmaxS:'A1'}})},
   {n:'С сильным наклоном корпуса',lift:.18,K:stK({...ST_A,hg:42,hip:66},{...ST_B,hg:16}),
    diff:{gmaxS:['hyp','Корпус вынесен вперёд: больше работы у разгибателей бедра, меньше у четырёхглавой. Версия по расчёту плеч сил.'],hamS:['hyp',''],quadS:['hypd',''],erL:['hyp','']},ph:stPh({up:{gmaxS:'A1',hamS:'S.7',quadS:'A.8',erL:'T.6'},upT:'Вес корпуса вынесен вперёд: колену легче, тазобедренному суставу и спине – тяжелее.'})},
   {n:'Колено уходит внутрь',lift:.18,K:stK({...ST_A,kv:13},{...ST_B,kv:4}),
    diff:{gmedS:['hypd','Колено заваливается внутрь: средняя ягодичная и наружные вращатели не удерживают бедро. Версия; причина может быть и в стопе.'],rotH:['hypd',''],addH:['hyp',''],tfl:['hyp','']},ph:stPh({up:{gmedS:'T.4',addH:'S.6',tfl:'S.6'},upT:'Ошибка: при подъёме колено уходит внутрь от линии стопы.'})}]},
{id:'h_lunge',g:'Таз и бедро',n:'Выпад',t:'Упражнение: выпад вперёд',dur:4.5,ld:.9,src:[S_LUNGE],lim:LG_LIM+' В исследовании ['+S_LUNGE+'] сравнивали выпад, присед на одной ноге и шаг через ступеньку. Варианты с ошибками – версия по позе.',cam:{loc:[0,.7,.05],r:1.0,rh:.95,az:1.25,pol:1.4,cmp:1.4},rootFn:stepRoot,pf:(S,c,show)=>flr(show,.05,1.2,2.0),hide:HB,
  q:[{q:'В выпаде вам труднее удержать колено над стопой или корпус ровно?',f:'В выпаде колено уходит внутрь'},{q:'Где ощущается работа – в бедре спереди, в ягодице или в колене?',f:'В выпаде чувствует колено, а не мышцы'}],
  vars:[
   {n:'Правильно',K:luK(LU_B),ph:luPh()},
   {n:'Ошибка: колено внутрь',K:luK({...LU_B,kv:15}),
    diff:{gmedS:['hypd','Колено заваливается внутрь: бедро приводится и поворачивается. Версия – средняя ягодичная и наружные вращатели не удерживают бедро.'],rotH:['hypd',''],addH:['hyp',''],tfl:['hyp','']},ph:luPh({lo:{gmedS:'T.4',addH:'T.7',tfl:'T.6'},loT:'Ошибка: колено передней ноги уходит внутрь от стопы.'})},
   {n:'Ошибка: короткий шаг, колено далеко за носком',K:luK({...LU_B,hip:74,knee:116,hipO:-4,kneeO:92}),
    diff:{quadS:['hyp','Колено согнуто сильнее и вынесено вперёд: плечо силы для четырёхглавой больше. Версия по расчёту.'],gmaxS:['hypd',''],calfS:['hyp','']},ph:luPh({lo:{quadS:'T1',gmaxS:'T.6',calfS:'T.6'},loT:'Ошибка: шаг короткий, колено уходит далеко вперёд, пятка стремится оторваться.'})},
   {n:'Корпус наклонён вперёд',K:luK({...LU_B,hg:34}),
    diff:{gmaxS:['hyp','Корпус вынесен вперёд: больше работы у разгибателей бедра. Версия по расчёту плеч сил.'],hamS:['hyp',''],quadS:['hypd',''],erL:['hyp','']},ph:luPh({lo:{gmaxS:'T1',hamS:'T.6',quadS:'T.8',erL:'T.6'},loT:'Корпус наклонён вперёд: нагрузка смещается с колена на тазобедренный сустав и спину.'})}]}
);
/* ---------- колено ---------- */
const DN_A_n={hip:6,knee:8,flat:1,hipO:22,kneeO:12,ankO:8,habO:0,kvO:0,el:0,pl:90,fx:16,sym:true},DN_B_n={hip:34,knee:66,flat:1,hg:10,hipO:24,kneeO:8,ankO:28,habO:0,kvO:0,el:0,pl:90,fx:16,sym:true};
const dnPh=e=>{e=e||{};return[['Стоит на ступеньке',.1,{gmedS:'T.5',calfS:'T.3'},'Вес на ноге, стоящей на ступеньке; другая выносится вперёд.'],
  ['Опускание',.58,{quadS:'C1',gmaxS:'C.6',gmedS:'T.7',calfS:'C.7',vmo:'C.8',...(e.dn||{})},e.dnT||'Опорная нога сгибается и тормозит тело: четырёхглавая работает уступая – это самая тяжёлая для неё фаза. Голень наклоняется вперёд под контролем икроножных. ['+S_STAIR+']'],
  ['Касание нижней ступеньки',.72,{quadS:'T.8',gmedS:'T.6',calfS_o:'C.6',tibAS_o:'S.4',...(e.lo||{})},'Нижняя нога встречает опору носком: удар гасят её икроножные мышцы. ['+S_STAIR+']'],['Возврат',1,{quadS:'A.8',gmaxS:'A.6',gmedS:'T.6'},'Подъём обратно.']]};
const SQ0={el:70,pl:90,fx:8,pr:90,sym:true},DS_A={hip:119,knee:146,flat:1,hg:20,fwd:24,ty1:1.3,el:58,pl:88,fx:40,pr:90,sym:true},DS_B={hip:108,knee:150,flat:0,ank:24,toe:66,hg:10,fwd:14,el:52,pl:88,fx:50,pr:90,sym:true},DS_C={hip:60,knee:150,ank:74,el:10,pl:88,fx:58,pr:150,ir:12,sym:true};
const bwK=B=>[[0,SQ0],[.08,SQ0],[.42,B],[.52,B],[.9,SQ0],[1,SQ0]];
const bwPh=e=>{e=e||{};return[['Стойка',.08,{},'Стоит прямо, руки впереди для равновесия.'],['Опускание',.42,{quad:'C.8',gmax:'C.6',ham:'S.3',erL:'T.4',...(e.dn||{})},'Колени и тазобедренные суставы сгибаются: четырёхглавые и ягодичные уступают весу тела.'],
  ['Нижняя точка',.52,{quad:'T.9',gmax:'T.7',addH:'T.5',ham:'T.4',calf:'T.4',erL:'T.5',...(e.lo||{})},e.loT||'Нижняя точка приседа.'],['Подъём',.9,{quad:'A1',gmax:'A.8',addH:'S.5',ham:'S.4',calf:'S.4',erL:'T.5',...(e.up||{})},'Разгибаются колени и тазобедренные суставы.'],['Стойка',1,{},'Исходное положение.']]};
SCN.push(
{id:'k_down',g:'Колено',n:'Спуск по лестнице',t:'Спускаться по лестнице',dur:4,ld:.85,src:[S_STAIR],lim:LG_LIM+' Показан один шаг вниз и возврат. Вариант с ошибкой – версия по позе.',cam:{loc:[0,.75,.2],r:.95,rh:.95,az:1.15,pol:1.4,cmp:1.4},rootFn:stepRoot,pf:(S,c,show,V)=>stepPf(S,c,show,V,1),hide:HB,
  q:[{q:'Что труднее – подниматься или спускаться? Где болит при спуске: под надколенником, снаружи колена, в бедре спереди?',f:'Спуск по лестнице труднее подъёма, болит спереди в колене'},{q:'Вы спускаетесь боком или ставите на каждую ступеньку обе ноги?',f:'Спускается приставным шагом или боком'}],
  vars:[
   {n:'Обычный шаг',lift:.18,K:stK(DN_A_n,DN_B_n),ph:dnPh()},
   {n:'Высокая ступенька',lift:.3,K:stK(DN_A_n,{...DN_B_n,hip:50,knee:98,hg:16,hipO:30,ankO:34}),
    diff:{quadS:['hyp','Колено сгибается глубже, прежде чем нижняя нога достанет до опоры: четырёхглавая дольше работает уступая. Версия по позе.'],vmo:['hyp',''],calfS:['hyp','']},ph:dnPh({dn:{quadS:'C1',calfS:'C.9'},dnT:'Ступенька высокая: опорное колено сгибается почти до прямого угла под весом всего тела.'})},
   {n:'Колено уходит внутрь',lift:.18,K:stK(DN_A_n,{...DN_B_n,kv:14}),
    diff:{gmedS:['hypd','Колено заваливается внутрь: бедро не удерживается средней ягодичной и наружными вращателями. Версия; причина может быть и в стопе.'],rotH:['hypd',''],addH:['hyp',''],tfl:['hyp','']},ph:dnPh({dn:{gmedS:'T.4',addH:'S.6',tfl:'S.6'},dnT:'Ошибка: на спуске колено уходит внутрь от линии стопы.'})}]},
{id:'k_squat',g:'Колено',n:'На корточках и на коленях',t:'Работать на корточках или на коленях',dur:6,ld:.5,src:[S_SQK],lim:LG_LIM+' По обзору ['+S_SQK+'] силы в колене в приседе наименьшие при сгибании до 50 градусов и растут с глубиной; сами силы атлас не показывает.',cam:{loc:[0,.75,.1],r:.85,rh:.85,az:1.2,pol:1.35,cmp:1.3},rootFn:footRoot,pf:(S,c,show)=>flr(show,.05,1.2,1.6),
  q:[{q:'Вам приходится подолгу работать на корточках или на коленях – плитка, грядки, ремонт, уборка?',f:'Подолгу работает на корточках или на коленях'},{q:'Что мешает сидеть на корточках – колени, натяжение в икрах, не опускаются пятки?',f:'Не может сесть на корточки с опущенными пятками'}],
  vars:[
   {n:'На корточках, пятки на полу',both:1,K:hold(SQ0,DS_A),ph:H3([{},'Стоит прямо.'],['Опускание',{quad:'C.8',gmax:'C.6',tibA:'S.4',erL:'T.4'},'Глубокое сгибание коленей и бёдер, голени наклоняются вперёд.'],['На корточках',{tibA:'T.5',quad:'T.3',erL:'T.3',toeE:'T.3'},'Колени согнуты до предела, тело «висит» на связках и мягких тканях. Передние большеберцовые удерживают голени наклонёнными, чтобы не упасть назад; икроножные и ягодичные растянуты.'])},
   {n:'На корточках, на носках',both:1,rootFn:plantRoot,K:hold(SQ0,DS_B),
    diff:{calf:['hyp','Пятки не опущены: вес держат икроножные мышцы и пальцы стоп. Версия по позе.'],toeF:['hyp',''],footI:['hyp',''],tibA:['hypd','']},
    ph:H3([{},'Стоит прямо.'],['Опускание',{quad:'C.8',gmax:'C.6',calf:'C.6'},'Пятки отрываются от пола.'],['На носках',{calf:'T.6',toeF:'T.5',footI:'T.5',quad:'T.4',erL:'T.3'},'Опора на передний отдел стоп: равновесие неустойчивое, икроножные и мышцы стопы работают постоянно. Так садятся, когда не хватает тыльного сгибания в голеностопе.'])},
   {n:'На коленях, таз на пятках',both:1,rootFn:kneeRoot,K:hold(DS_C,DS_C),
    diff:{quad:['nd','Четырёхглавые растянуты до предела – колени полностью согнуты.'],tibA:['nd','Передние мышцы голени растянуты: стопы вытянуты.'],calf:['nd','']},
    ph:[['Сидит на пятках',1,{erL:'T.3'},'Колени согнуты полностью, стопы вытянуты, вес тела лежит на голенях и коленях. Мышцы почти не работают; растянуты четырёхглавые и передние мышцы голени – смотрите режим «Длина мышц».']]}]},
{id:'k_deep',g:'Колено',n:'Присед без веса',t:'Упражнение: присед с собственным весом',dur:4.5,ld:.75,src:[S_SQK],lim:LG_LIM+' По обзору ['+S_SQK+'] силы в колене наименьшие при сгибании до 50 градусов. Варианты с ошибками – версия по позе.',cam:{loc:[0,.75,.1],r:.95,rh:.95,az:1.1,pol:1.4,cmp:1.4},rootFn:footRoot,pf:(S,c,show)=>flr(show,.05,1.2,1.6),
  q:[{q:'До какой глубины вы приседаете без боли? Что останавливает – колени, бёдра, пятки?',f:'Не может присесть глубоко без боли'},{q:'Куда смотрят колени в приседе – по линии стоп или внутрь?',f:'В приседе колени уходят внутрь'}],
  vars:[
   {n:'До параллели',both:1,K:bwK({...SQ0,hip:92,knee:106,flat:1,hg:30}),ph:bwPh({loT:'Бёдра параллельны полу, пятки на полу, колени идут по линии стоп.'})},
   {n:'Глубокий',both:1,K:bwK({...SQ0,hip:116,knee:138,flat:1,hg:26,fwd:10}),
    diff:{quad:['nd','По обзору силы в колене растут с глубиной приседа. ['+S_SQK+'] Активность мышц в самой глубокой точке в сверенных источниках не уточнялась.'],gmax:['hyp','Ягодичные работают из растянутого положения. Версия по позе.'],addH:['hyp','']},ph:bwPh({lo:{gmax:'T.8',addH:'T.6'},loT:'Таз опущен ниже коленей: колени и бёдра согнуты почти до предела.'})},
   {n:'Ошибка: колени внутрь',both:1,K:bwK({...SQ0,hip:92,knee:106,flat:1,hg:30,hab:10,kv:2}),
    diff:{gmed:['hypd','Колени сходятся: средние ягодичные и наружные вращатели не удерживают бёдра. Версия; причина может быть и в стопах.'],rotH:['hypd',''],addH:['hyp',''],tfl:['hyp','']},ph:bwPh({lo:{gmed:'T.3',addH:'T.7',tfl:'T.5'},loT:'Ошибка: колени уходят внутрь от линии стоп.'})},
   {n:'Ошибка: пятки отрываются',both:1,rootFn:plantRoot,K:bwK({...SQ0,hip:95,knee:135,flat:0,ank:-15,toe:25,hg:32}),
    diff:{calf:['hyp','Пятки отрываются: вес уходит на носки, икроножные работают сильнее. Версия по позе – обычно не хватает тыльного сгибания в голеностопе.'],quad:['hyp','Колени уходят далеко вперёд.'],gmax:['hypd','']},ph:bwPh({lo:{calf:'T.7',quad:'T1',gmax:'T.5',toeF:'T.4'},loT:'Ошибка: пятки оторваны, колени далеко впереди стоп.'})}]}
);
/* ---------- голень и стопа ---------- */
const TOE_B={ank:36,toe:36},HL=(a,e)=>({ank:a,toe:a,...e}),ANK_F={ank:-7};
SCN.push(
{id:'f_raise',g:'Голень и стопа',n:'Подъём на носки',t:'Подняться на носки',dur:4,ld:.85,src:[],lim:LG_LIM+' Разделение работы между икроножной и камбаловидной при прямом и согнутом колене – по анатомии: икроножная проходит через коленный сустав, камбаловидная нет.',cam:{loc:[0,.42,.05],r:.6,rh:.62,az:2.3,pol:1.42,cmp:.9},rootFn:stepRoot,pf:(S,c,show)=>flr(show,.05,1.0,1.0),
  q:[{q:'Можете ли вы 10 раз подняться на носок одной ноги? Одинаково ли справа и слева?',f:'На этой ноге труднее подниматься на носок'},{q:'Сводит ли икры или стопы – ночью, после ходьбы, в обуви на каблуке?',f:'Судороги в икре или стопе'}],
  vars:[
   {n:'На двух ногах, колени прямые',both:1,K:cyc2(P0,TOE_B),ph:[['Стойка',.08,{calf:'T.3'},'Стоит прямо.'],['Подъём',.4,{calf:'A1',tibP:'S.6',per:'S.6',toeF:'S.5',footI:'S.5'},'Пятки поднимают икроножная и камбаловидная мышцы; задняя большеберцовая и малоберцовые удерживают стопу от завала.'],['На носках',.5,{calf:'T.9',tibP:'T.6',per:'T.6',toeF:'T.5',footI:'T.6'},'Опора на головки плюсневых костей и пальцы.'],['Опускание',.85,{calf:'C.7',tibP:'C.4',per:'C.4'},'Те же мышцы тормозят опускание.'],['Стойка',1,{calf:'T.3'},'Исходное положение.']]},
   {n:'Колени согнуты',both:1,K:cyc2({hip:22,knee:40,flat:1,hg:12},{hip:22,knee:40,hg:12,ank:54,toe:36}),
    diff:{calf:['nd','При согнутом колене икроножная укорочена и развивает меньше силы, больше работы достаётся камбаловидной – по анатомии. На модели обе мышцы подсвечены вместе.'],quad:['hyp','']},
    ph:[['Полуприсед',.08,{quad:'T.5',calf:'T.3'},'Колени согнуты.'],['Подъём',.4,{calf:'A1',quad:'T.6',tibP:'S.6',per:'S.6',toeF:'S.5'},'Подъём на носки с согнутыми коленями.'],['На носках',.5,{calf:'T.9',quad:'T.6',tibP:'T.6',per:'T.6',footI:'T.6'},'Основную работу делает камбаловидная – глубокая часть икры.'],['Опускание',.85,{calf:'C.7',quad:'T.5'},'Опускание.'],['Полуприсед',1,{quad:'T.5'},'Исходное положение.']]},
   {n:'На одной ноге',K:cyc2({hipO:18,kneeO:62,habO:0},{ank:36,toe:36,hipO:18,kneeO:62,habO:0}),
    diff:{calfS:['mup','Весь вес тела на одной ноге – нагрузка на икру примерно вдвое выше. Расчёт.'],gmedS:['hyp','Таз нужно удерживать от наклона.'],per:['hyp',''],tibP:['hyp','']},
    ph:[['Стойка на одной ноге',.08,{gmedS:'T.6',calfS:'T.4',per:'T.4',tibP:'T.4'},'Вес на одной ноге.'],['Подъём',.4,{calfS:'A1',gmedS:'T.7',tibP:'S.8',per:'S.8',toeF:'S.6',footI:'S.6'},'Одна икра поднимает всё тело.'],['На носке',.5,{calfS:'T1',gmedS:'T.7',tibP:'T.7',per:'T.7',footI:'T.7'},'Равновесие на одном носке: боковые мышцы голени работают постоянно.'],['Опускание',.85,{calfS:'C.9',gmedS:'T.6'},'Опускание.'],['Стойка на одной ноге',1,{gmedS:'T.6',calfS:'T.4'},'Исходное положение.']]},
   {n:'Ошибка: завал на наружный край',both:1,K:cyc2(P0,{ank:36,toe:30,fev:13}),
    diff:{per:['hypd','Стопа заваливается наружу: малоберцовые мышцы не удерживают её. Версия по позе.'],tibP:['hyp','']},
    ph:[['Стойка',.08,{calf:'T.3'},'Стоит прямо.'],['Подъём',.4,{calf:'A1',tibP:'S.8',toeF:'S.5',per:'S.3'},'Пятки уходят внутрь, вес – на мизинцы.'],['На носках с завалом',.5,{calf:'T.9',tibP:'T.8',per:'T.3',footI:'T.5'},'Опора на наружный край стопы: так подворачивают голеностоп.'],['Опускание',.85,{calf:'C.7'},'Опускание.'],['Стойка',1,{calf:'T.3'},'Исходное положение.']]}]},
{id:'f_heels',g:'Голень и стопа',n:'Обувь на каблуке',t:'Стоять и ходить на каблуках',dur:6,ld:.55,src:[S_HEEL],lim:LG_LIM+' Изменения в пояснице и коленях при каблуке – версия по позе. Исследование ['+S_HEEL+'] – о тех, кто носил каблук не ниже 5 см не менее двух лет.',cam:{loc:[0,.6,.05],r:.85,rh:.85,az:1.9,pol:1.42,cmp:1.2},rootFn:stepRoot,
  pf:(S,c,show,V)=>{flr(show,.05,1.0,1.0);if(V.heel)for(const [sd,k] of[[1,'wE'],[2,'wF']]){const R=M.rig[sd],p=legPoint(sd,[R.ank[0],M.min[1],R.ank[2]-.04],S,false,true).applyMatrix4(S.root);show(k,p.x,(p.y+M.min[1])/2-.004,p.z).scale.set(.05,Math.max(.01,p.y-M.min[1]-.004),.05)}},
  q:[{q:'Как часто и по сколько часов вы носите обувь на каблуке? Какой высоты?',f:'Часто носит обувь на высоком каблуке'},{q:'Тянет ли икры или ахиллово сухожилие, когда вы ходите босиком или в плоской обуви?',f:'В плоской обуви тянет икры'}],
  vars:[
   {n:'Без каблука',both:1,K:hold(P0,{el:1}),ph:H3([{},'Стоит прямо.'],['Стойка',{calf:'T.3'},'Плоская подошва.'],['Плоская подошва',{calf:'T.4',tibA:'T.2',footI:'T.3',erL:'T.3'},'Пятка и передний отдел стопы на одном уровне, голень вертикальна.'])},
   {n:'Каблук 5 см',both:1,heel:1,K:hold(P0,HL(19,{knee:3,hip:2})),
    diff:{calf:['nd','Икроножные укорочены. У тех, кто годами носит каблук от 5 см, пучки икроножной мышцы короче, а ахиллово сухожилие жёстче. ['+S_HEEL+']'],footI:['hyp','Вес смещён на передний отдел стопы. Версия по позе.'],toeF:['hyp','']},
    ph:H3([{},'Стоит прямо.'],['Пятки поднимаются',{calf:'A.5'},'Каблук поднимает пятку.'],['Стойка на каблуке',{calf:'T.5',footI:'T.5',toeF:'T.4',per:'T.4',tibP:'T.4',quad:'T.3',erL:'T.3'},'Пятка поднята, вес смещён на головки плюсневых костей. Икроножные укорочены, мышцы стопы и голени удерживают равновесие на меньшей опоре.'])},
   {n:'Каблук 10 см',both:1,heel:1,K:hold(P0,HL(40,{knee:8,hip:5,pt:6,fwd:-5,ty1:1.3})),
    diff:{calf:['nd','Икроножные сильно укорочены. ['+S_HEEL+']'],quad:['hyp','Колени слегка согнуты – четырёхглавые работают постоянно. Версия по позе.'],erL:['hyp','Таз наклонён вперёд, поясничный прогиб увеличен. Версия по позе.'],footI:['hyp',''],toeF:['hyp','']},
    ph:H3([{},'Стоит прямо.'],['Пятки поднимаются',{calf:'A.6'},'Высокий каблук.'],['Стойка на высоком каблуке',{calf:'T.6',footI:'T.6',toeF:'T.5',per:'T.5',tibP:'T.5',quad:'T.5',erL:'T.5',gmed:'T.4'},'Стопа почти на носке, колени чуть согнуты, таз наклонён вперёд. Опора маленькая и неустойчивая: мышцы голени и стопы работают без пауз.'])}]},
{id:'f_stand',g:'Голень и стопа',n:'Работа стоя: голень и стопа',t:'Подолгу стоять',dur:6,ld:.5,src:[],lim:LG_LIM+' Для этих поз измерений в сверенных источниках нет: роли – по положению центра тяжести относительно стоп.',cam:{loc:[0,.45,.05],r:.62,rh:.65,az:1.9,pol:1.42,cmp:.95},rootFn:stepRoot,pf:(S,c,show)=>flr(show,.05,1.0,1.0),
  q:[{q:'К концу дня устают стопы, икры или голени спереди? Есть ли отёки?',f:'К концу дня устают стопы и голени'},{q:'На чём вы стоите – твёрдый пол, коврик, какая обувь?',f:'Подолгу стоит на твёрдом полу'}],
  vars:[
   {n:'Вес посередине стоп',both:1,K:hold(P0,{el:1}),ph:H3([{},'Стоит прямо.'],['Стойка',{calf:'T.3'},'Ровная стойка.'],['Вес посередине стоп',{calf:'T.4',tibA:'T.2',footI:'T.3',tibP:'T.3',per:'T.2'},'Центр тяжести чуть впереди голеностопов: тело удерживает камбаловидная мышца, свод стопы – короткие мышцы подошвы и задняя большеберцовая.'])},
   {n:'Вес на носках',both:1,K:hold(P0,ANK_F),
    diff:{calf:['mup','Тело наклонено вперёд от голеностопов: плечо силы для икроножных мышц больше. Расчёт по позе.'],toeF:['hyp',''],footI:['hyp','']},
    ph:H3([{},'Стоит прямо.'],['Наклон вперёд',{calf:'C.6'},'Тело наклоняется вперёд от голеностопов – как у прилавка или станка.'],['Вес на носках',{calf:'T.7',toeF:'T.5',footI:'T.5',tibP:'T.4',per:'T.4',ham:'T.3',erL:'T.4'},'Вес на передних отделах стоп: икроножные мышцы и сгибатели пальцев держат тело от падения вперёд всё время стояния.'])},
   {n:'Вес на пятках',both:1,K:hold(P0,{ank:5,toe:14}),
    diff:{tibA:['mup','Тело отклонено назад: его удерживают передние мышцы голени. Расчёт по позе.'],toeE:['hyp',''],calf:['hypd','']},
    ph:H3([{},'Стоит прямо.'],['Отклонение назад',{tibA:'C.5'},'Тело отклоняется назад, пальцы приподнимаются.'],['Вес на пятках',{tibA:'T.6',toeE:'T.5',quad:'T.4',ilio:'T.3',recAbd:'T.3'},'Вес на пятках: работают передние большеберцовые и разгибатели пальцев, а также мышцы передней поверхности тела.'])}]}
);
/* ---------- ходьба и бег ---------- */
const hsp=(T,u,j)=>{const n=T.length;let i=n-1;for(let k=0;k<n;k++)if(u>=T[k][0])i=k;const a=T[i],b=T[(i+1)%n],p=T[(i-1+n)%n],q=T[(i+2)%n],ta=a[0],tb=b[0]+(i===n-1?1:0),tp=p[0]-(i===0?1:0),tq=q[0]+(i>=n-2?1:0),d=tb-ta,s=(u-ta)/d,m0=(b[j]-p[j])/(tb-tp),m1=(q[j]-a[j])/(tq-ta),s2=s*s,s3=s2*s;
  return(2*s3-3*s2+1)*a[j]+(s3-2*s2+s)*d*m0+(-2*s3+3*s2)*b[j]+(s3-s2)*d*m1};
const gaitK=(T,o)=>{const N=48,K=[],wq=x=>sm((x-.38)/.08)*(1-sm((x-.6)/.06)),leg=(u,pf)=>{u=(u+(o.sh||0))%1;const hip=hsp(T,u,1),knee=Math.max(0,hsp(T,u,2)),ff=o.ff?sm((u-o.ff[0])/(o.ff[1]-o.ff[0]))*(1-sm((u-o.ff[2])/(o.ff[3]-o.ff[2]))):0,ank=hsp(T,u,3)*(1-ff)+(hip-knee)*ff-(pf||0)*wq(u),pitch=ank-(hip-knee);return{hip,knee,ank,toe:u>o.t0&&u<o.t1?Math.max(0,Math.min(62,pitch)):0}},bump=(u,c0)=>{let d=Math.abs(u-c0);d=Math.min(d,1-d);return d<o.fw?Math.pow(Math.cos(d/o.fw*Math.PI/2),2):0};
  for(let i=0;i<=N;i++){const u=i/N,sw=Math.cos(2*Math.PI*u),st=u<o.t1?1:0,py=(o.pvr||0)*sw,pd=(o.drop||0)*bump(u,o.rc),po=(o.pvo||0)*Math.sin(2*Math.PI*(u+.05))+pd,A=leg(u%1,1.8*Math.max(0,-po)),B=leg((u+.5)%1,1.8*Math.max(0,po));
    K.push([u,{hip:A.hip,knee:A.knee,ank:A.ank,toe:A.toe,hipO:B.hip,kneeO:B.knee+(o.stp||0)*bump(u,o.rc),ankO:B.ank,toeO:B.toe,flat:0,flatO:0,hab:-po,habO:po,hro:py,hroO:-py,pvr:py,pvo:po,hg:o.hg,tw:o.tw*sw,ny:((o.pvr||0)-o.tw)*sw,up:o.fly?o.fly*(bump(u,o.f1)+bump(u,o.f2)):0,roll:(o.roll?o.roll*bump(u,o.rc):0)-(o.sway||0)*Math.sin(2*Math.PI*(u-.05)),lean:(o.roll?-o.roll*.8*bump(u,o.rc):0)-1.4*(po-pd)-1.5*pd,el:(o.ab||0)-o.arm*sw,pl:90,fx:o.fx+o.fxa*Math.max(0,-sw),pr:90,o:{el:(o.ab||0)+o.arm*sw,pl:90,fx:o.fx+o.fxa*Math.max(0,sw),pr:90}}])}K.lin=true;return K};
/* углы подобраны расчётом опоры: пятка касается пола в начале цикла, стопа стоит всей подошвой с 10 до 40 % цикла, пятка поднимается около 42 %, носок отрывается около 61 %, вторая нога в это время уже на полу; в переносе носок проходит над полом */const WALK=[[0,24,7,0],[.07,21,9,10],[.12,19,15,1],[.31,-1,8,-2],[.4,-11,4,-14],[.5,-20,8,-10],[.56,-15,23,3],[.62,-9,33,18],[.73,10,67,6],[.8,22,48,-8],[.87,32,24,-1]],SHUF=[[0,12,4,2],[.07,10,9,1],[.12,8,8,0],[.31,1,5,-2],[.4,-1,5,-6],[.5,-9,8,-9],[.56,-9,17,-4],[.62,-2,22,-7],[.73,13,33,-12],[.8,16,29,-6],[.87,26,23,2]],WO={t0:.3,t1:.66,hg:4,tw:7.6,arm:12.5,ab:-6,fx:14,fxa:12,fw:.1,ff:[.05,.09,.37,.42],sway:1.3,pvr:4.6,pvo:4};
const RUN=[[0,28,20,2],[.15,18,42,-22],[.3,-2,30,-12],[.38,-10,18,20],[.55,5,85,10],[.7,35,100,0],[.85,42,55,-2]],RO={t0:.22,t1:.44,hg:10,tw:7,arm:32,fx:92,fxa:0,fly:5,f1:.44,f2:.94,fw:.09};
const wPh=e=>{e=e||{};const t=e.tm||[.03,.12,.31,.5,.62,.75,.87,1];return[
  ['Постановка пятки',t[0],{tibAS:'T.6',quadS:'S.4',hamS:'S.5',gmaxS:'S.4',...(e.ic||{})},'Пятка касается опоры, колено почти прямое.'],
  ['Нагружение',t[1],{quadS:'C.7',tibAS:'C.7',gmaxS:'A.6',hamS:'S.5',gmedS:'T.7',erL:'T.3',...(e.lr||{})},e.lrT||'Вес переходит на ногу: четырёхглавая гасит сгибание колена, передняя большеберцовая плавно опускает стопу, средняя ягодичная удерживает таз.'],
  ['Середина опоры',t[2],{gmedS:'T.7',calfS:'C.5',tfl:'T.4',quadS:'S.3',...(e.ms||{})},e.msT||'Тело проходит над стопой на одной ноге. Камбаловидная тормозит наклон голени вперёд, средняя ягодичная держит таз.'],
  ['Конец опоры',t[3],{calfS:'A1',toeF:'S.5',tibP:'S.5',per:'S.5',footI:'S.5',gmedS:'T.4',...(e.ts||{})},e.tsT||'Пятка отрывается: икроножная и камбаловидная работают на пике и толкают тело вперёд.'],
  ['Перед переносом',t[4],{ilioS:'A.6',addH:'S.5',rf:'S.4',calfS:'S.4',...(e.ps||{})},'Вес уходит на другую ногу, колено сгибается, бедро начинает движение вперёд.'],
  ['Начало переноса',t[5],{ilioS:'A.6',tibAS:'A.5',bfem:'S.4',pes:'S.3',...(e.is||{})},'Нога отрывается от опоры: бедро сгибается, стопа поднимается, чтобы носок не задел пол.'],
  ['Середина переноса',t[6],{tibAS:'A.4',ilioS:'S.3'},'Нога проходит под телом почти по инерции.'],
  ['Конец переноса',t[7],{hamS:'C.6',tibAS:'T.5',quadS:'S.4',gmaxS:'S.3',...(e.es||{})},'Задняя поверхность бедра тормозит голень перед постановкой пятки.']]};
const rPh=e=>{e=e||{};return[
  ['Приземление',.08,{quadS:'C.9',gmaxS:'A.7',gmedS:'T.8',calfS:'C.7',tibP:'C.6',hamS:'S.5',...(e.ic||{})},e.icT||'Стопа встречает опору под телом, колено уже согнуто.'],
  ['Амортизация',.2,{quadS:'C1',calfS:'C.9',gmedS:'T.8',gmaxS:'T.7',tibP:'C.6',footI:'C.5',...(e.ab||{})},'Колено и голеностоп сгибаются под весом тела: четырёхглавая и икроножные работают уступая и запасают энергию в сухожилиях.'],
  ['Толчок',.38,{calfS:'A1',gmaxS:'A.8',hamS:'A.6',quadS:'A.6',toeF:'S.6',footI:'S.5',...(e.po||{})},'Нога разгибается и выталкивает тело вперёд и вверх.'],
  ['Полёт, начало переноса',.55,{ilioS:'A.8',rf:'S.6',hamS:'A.5',tibAS:'A.4'},'Обе стопы в воздухе. Бедро сгибается, пятка поднимается к ягодице.'],
  ['Перенос',.8,{ilioS:'A.6',tibAS:'A.4',quadS:'S.3'},'Колено выносится вперёд.'],
  ['Перед приземлением',1,{hamS:'C.9',gmaxS:'C.6',tibAS:'T.5',quadS:'S.4',...(e.ls||{})},'Задняя поверхность бедра тормозит голень – в этой фазе она работает сильнее всего.']]};
const G_LIM=LG_LIM+' Показана нога наблюдаемой стороны; вторая проходит те же фазы со сдвигом на полцикла. Шаг показан на месте, как на беговой дорожке. Углы в суставах – типичные для здоровых взрослых, у конкретного человека они другие.';
SCN.push(
{id:'g_walk',g:'Ходьба и бег',n:'Ходьба',t:'Идти обычным шагом',dur:2.2,ld:.75,src:[S_GAIT],lim:G_LIM+' Фазы и время включения мышц – по общепринятому описанию цикла шага; работа ['+S_GAIT+'] описывает разброс этих профилей между людьми.',cam:{loc:[0,.8,.05],r:1.05,rh:1.0,az:1.35,pol:1.42,cmp:1.5},rootFn:(S,P,c,V)=>{gaitRoot(S,P,c,V);pelvRot(S,P);rollFix(S,P,mv.side);/* после переноса корпуса на опорную ногу стопы снова ставятся на пол */let lo=1e9;for(const q of[1,2]){const Rq=M.rig[q];for(const z of[-.05,.03,.1,.17])lo=Math.min(lo,legPoint(q,[Rq.ank[0],M.min[1],Rq.ank[2]+z],S,false,true).applyMatrix4(S.root).y)}S.root.premultiply(_m.makeTranslation(0,M.min[1]+((P&&P.up)||0)/100-lo,0))},pf:(S,c,show)=>flr(show,.1,1.0,2.2),hide:HB,
  q:[{q:'На каком расстоянии или через сколько минут ходьбы появляется усталость или боль? Где именно?',f:'Боль или усталость появляется при ходьбе'},{q:'Замечали ли вы или близкие, что вы прихрамываете, шаркаете или раскачиваетесь при ходьбе?',f:'Изменённая походка'}],
  vars:[
   {n:'Обычный шаг',K:gaitK(WALK,WO),ph:wPh()},
   {n:'Таз проваливается на опорной ноге',K:gaitK(WALK,{...WO,drop:6,rc:.25,fw:.24,sway:2.2}),
    diff:{gmedS:['hypd','В опоре таз опускается в сторону переносимой ноги, корпус наклоняется к опорной. Версия: средняя ягодичная не удерживает таз; причина может быть и в суставе.'],gmin:['hypd',''],tfl:['hyp',''],ql_o:['hyp','Квадратная мышца поясницы на стороне переносимой ноги подтягивает таз. Версия.']},
    ph:wPh({lr:{gmedS:'T.4',ql_o:'S.5'},ms:{gmedS:'T.4',tfl:'T.6',ql_o:'T.5'},msT:'Ошибка походки: на одной ноге таз проваливается, корпус качается в сторону опорной ноги.'})},
   {n:'Короткий шаркающий шаг',K:gaitK(SHUF,{...WO,arm:5,ab:-3,hg:9,tw:2.5,pvr:1.5,pvo:2,sh:.3,t1:.7,ff:[.05,.09,.4,.46],sway:.8}),
    diff:{calfS:['hypd','Толчка почти нет: пятка поднимается мало. Версия по позе.'],tibAS:['hypd','Носок поднимается мало – стопа идёт близко к полу.'],ilioS:['hypd',''],erL:['hyp','Корпус наклонён вперёд.']},
    ph:wPh({tm:[.03,.1,.3,.48,.54,.7,.86,1],ts:{calfS:'A.5'},tsT:'Шаг короткий, пятка почти не поднимается, толчок слабый.',is:{tibAS:'A.3',ilioS:'A.4'}})}]},
{id:'g_run',g:'Ходьба и бег',n:'Бег трусцой',t:'Бежать в спокойном темпе',dur:1.5,ld:.95,src:[S_RUN],lim:G_LIM+' Фазы и время включения мышц – по обзору ['+S_RUN+']. Вариант с приземлением на пятку – версия по позе; риск травм атлас не оценивает.',cam:{loc:[0,.8,.05],r:1.1,rh:1.0,az:1.35,pol:1.42,cmp:1.5},rootFn:gaitRoot,pf:(S,c,show)=>flr(show,.1,1.0,2.4),hide:HB,
  q:[{q:'Сколько километров в неделю вы бегаете и как давно? Увеличивали ли объём в последний месяц?',f:'Бегает регулярно, недавно увеличил объём'},{q:'Где болит после бега – голень спереди или изнутри, ахиллово сухожилие, колено, наружная сторона бедра?',f:'Боль после бега в голени, колене или стопе'}],
  vars:[
   {n:'Приземление под собой',K:gaitK(RUN,RO),ph:rPh()},
   {n:'Приземление на пятку далеко впереди',K:gaitK([[0,40,8,-8],[.15,20,38,-20],[.3,-2,30,-12],[.38,-10,18,20],[.55,5,85,10],[.7,35,100,0],[.85,46,40,-6]],RO),
    diff:{tibAS:['hyp','Стопа приземляется на пятку с поднятым носком: передняя большеберцовая тормозит шлепок стопы. Версия по позе.'],quadS:['hyp','Нога встречает опору впереди тела почти прямой. Версия по позе.'],calfS:['hypd','']},
    ph:rPh({ic:{tibAS:'C.8',quadS:'C1'},icT:'Ошибка техники: стопа ставится на пятку далеко впереди тела, колено почти прямое.'})}]}
);
for(const id of['h_stairs','h_drive','h_lunge'])SCN.find(a=>a.id===id).prep=fitO;
/* ---------- предплечье и кисть ---------- */
const W_LIM=GEN_LIM+' Онемение пальцев по ночам, слабость хвата или боль, которая будит, – повод направить клиента к врачу. Движения отдельных пальцев модель показывает общим сжатием кисти.';
const DSK={hip:86,knee:86,flat:1,el:14,pl:84,fx:86,ir:8},dskPf=(kb)=>(S,c,show,V)=>{chairPf(S,show);const h=S.hand.clone().applyMatrix4(S.root),h0=(c.H0||S.hand).clone().applyMatrix4(S.root),ty=h0.y-.04;show('wC',0,ty-.015,h0.z+.08).scale.set(.95,.03,.62);if(kb)show('wE',0,ty+.009,h0.z+.03).scale.set(.42,.018,.15);else if(V&&V.vm)show('wE',h.x,ty+.045,h.z+.02).scale.set(.045,.09,.085);else show('wE',h.x,ty+.016,h.z+.035).scale.set(.06,.032,.1)};
const HCAM={hand:[.0,-.06],r:.2,rh:.17,az:1.15,pol:1.05,cmp:1.6};
SCN.push(
{id:'w_mouse',g:'Предплечье и кисть',n:'Работа мышью',t:'Подолгу работать компьютерной мышью',dur:6,ld:.6,src:[S_MOUSE],lim:W_LIM+' В исследовании ['+S_MOUSE+'] сравнивали опору под предплечье и под запястье у 12 мужчин.',cam:HCAM,rootFn:plantRoot,pf:dskPf(0),
  q:[{q:'Где лежит рука, когда вы работаете мышью: на столе всем предплечьем, только запястьем или на весу?',f:'Работает мышью без опоры под предплечье'},{q:'Что устаёт к концу дня – тыл предплечья у локтя, запястье, основание большого пальца?',f:'К концу дня болит тыл предплечья или запястье'}],
  vars:[
   {n:'Упор запястьем, кисть разогнута',K:hold({...DSK,pr:168,wf:-30,fc:34,o:{...LAP}},{...DSK,pr:168,wf:-30,fc:34,o:{...LAP}}),ph:[['Кисть разогнута',1,{wext:'T.6',pron:'T.4',handI:'T.3',wflex:'T.3',trapU:'T.3',delA:'T.3'},'Предплечье на весу, запястье упирается в стол, кисть разогнута: разгибатели запястья и пальцев держат кисть и пальцы над кнопками без пауз.']]},
   {n:'Предплечье на столе, кисть ровно',K:hold({...DSK,pr:168,wf:-7,fc:34,o:{...LAP}},{...DSK,pr:168,wf:-7,fc:34,o:{...LAP}}),
    diff:{wext:['down','С опорой под предплечье активность разгибателей запястья и пальцев ниже. ['+S_MOUSE+']'],trapU:['down','['+S_MOUSE+']'],delA:['down','['+S_MOUSE+']']},
    ph:[['Кисть в среднем положении',1,{wext:'T.4',pron:'T.4',handI:'T.3',wflex:'T.2',trapU:'T.2',delA:'T.2'},'Предплечье лежит на столе, кисть продолжает его линию. С опорой под предплечье мышцы плеча и предплечья работают меньше. ['+S_MOUSE+']']]},
   {n:'Вертикальная мышь',vm:1,K:hold({...DSK,pr:96,wf:-7,fc:40,o:{...LAP}},{...DSK,pr:96,wf:-7,fc:40,o:{...LAP}}),
    diff:{pron:['hypd','Ладонь стоит ребром: предплечье не докручено ладонью вниз, пронаторы расслаблены. Версия по позе.'],wext:['nd','']},
    ph:[['Кисть ребром',1,{wext:'T.4',handI:'T.3',wflex:'T.3',then:'T.3'},'Кисть стоит ребром, как при рукопожатии: кости предплечья не перекрещены.']]}]},
{id:'w_keys',g:'Предплечье и кисть',n:'Набор на клавиатуре',t:'Много печатать',dur:6,ld:.6,src:[S_KEYB],lim:W_LIM+' В работе ['+S_KEYB+'] обратный наклон клавиатуры уменьшал разгибание запястья примерно с 12 градусов до лёгкого сгибания.',cam:HCAM,rootFn:plantRoot,pf:dskPf(1),
  q:[{q:'Как стоит клавиатура – плоско или на ножках? Запястья лежат на столе или на весу?',f:'Печатает с разогнутыми запястьями'},{q:'Немеют ли пальцы во время работы или ночью? Какие именно?',f:'Немеют пальцы'}],
  vars:[
   {n:'Клавиатура на ножках, кисти разогнуты',both:1,K:hold({...DSK,pr:172,wf:-24,fc:46,sym:true},{...DSK,pr:172,wf:-24,fc:46,sym:true}),ph:[['Кисти разогнуты',1,{wext:'T.6',wflex:'A.4',handI:'A.4',pron:'T.5',trapU:'T.3'},'Кисти разогнуты и повёрнуты ладонями вниз: разгибатели запястья держат их на весу, пальцы работают сгибателями и мелкими мышцами кисти.']]},
   {n:'Клавиатура плоско, запястья ровно',both:1,K:hold({...DSK,pr:172,wf:-3,fc:46,sym:true},{...DSK,pr:172,wf:-3,fc:46,sym:true}),
    diff:{wext:['nd','Разгибание запястья меньше ['+S_KEYB+']; как при этом меняется активность мышц, в резюме работы не указано.']},
    ph:[['Запястья ровно',1,{wext:'T.4',wflex:'A.4',handI:'A.4',pron:'T.5',trapU:'T.3'},'Кисть продолжает линию предплечья.']]},
   {n:'Кисти отведены к мизинцу',both:1,K:hold({...DSK,pr:172,wf:-16,wd:24,fc:46,sym:true},{...DSK,pr:172,wf:-16,wd:24,fc:46,sym:true}),
    diff:{wext:['hyp','Кисть отклонена к мизинцу, чтобы пальцы легли на ряд клавиш: локтевые разгибатель и сгибатель запястья держат её в этом положении. Версия по позе.'],wflex:['hyp','']},
    ph:[['Кисти отведены',1,{wext:'T.7',wflex:'T.5',handI:'A.4',pron:'T.5'},'Локти прижаты к телу, кисти отведены к мизинцу – так бывает на узкой прямой клавиатуре.']]}]},
{id:'w_grip',g:'Предплечье и кисть',n:'Хват инструмента',t:'Держать инструмент: молоток, пинцет, отвёртка',dur:4,ld:.85,src:[],lim:W_LIM+' Для этих хватов измерений в сверенных источниках нет: роли – по функциональной анатомии.',cam:{hand:[.0,-.05],r:.22,rh:.18,az:1.2,pol:1.2,cmp:1.6},rootFn:footRoot,pf:(S,c,show,V)=>{flr(show);if(V.tool)gripProp(show('tool',0,0,0),S,mv.side)},
  q:[{q:'Каким инструментом вы работаете дольше всего? Рукоятка тонкая или толстая, приходится ли сильно сжимать?',f:'Подолгу сжимает инструмент'},{q:'Где болит – у наружного или внутреннего надмыщелка локтя, в основании большого пальца?',f:'Боль в локте или основании большого пальца при хвате'}],
  vars:[
   {n:'Силовой хват',tool:1,K:hold({el:6,pl:80,fx:88,pr:92,wf:-20,wd:8,fc:100},{el:6,pl:80,fx:88,pr:92,wf:-20,wd:8,fc:100}),ph:[['Кулак сжат',1,{wflex:'T.9',wext:'T.7',handI:'T.6',then:'T.6',brach:'T.4',bic:'T.3'},'Рукоятку сжимают сгибатели пальцев. Чтобы они работали в полную силу, запястье удерживают в разгибании разгибатели – поэтому при сильном хвате устаёт и тыл предплечья.']]},
   {n:'Щипковый хват',K:hold({el:10,pl:84,fx:96,pr:120,wf:-12,fc:56},{el:10,pl:84,fx:96,pr:120,wf:-12,fc:56}),
    diff:{then:['hyp','Мелкий предмет держат большой и указательный пальцы: вся сила идёт через мышцы возвышения большого пальца. Версия по функции.'],thL:['hyp',''],handI:['hyp',''],wflex:['hypd','']},
    ph:[['Щипок',1,{then:'T.9',thL:'T.7',handI:'T.8',wflex:'T.5',wext:'T.5',pron:'T.3'},'Пинцет, игла, ручка: большой палец прижат к указательному. Усилие маленькое, но держится часами.']]},
   {n:'Отвёртка: вращение',tool:1,K:[[0,{el:10,pl:84,fx:90,pr:150,wf:-10,fc:100}],[.1,{el:10,pl:84,fx:90,pr:150,wf:-10,fc:100}],[.5,{el:10,pl:84,fx:90,pr:40,wf:-10,fc:100}],[.6,{el:10,pl:84,fx:90,pr:40,wf:-10,fc:100}],[1,{el:10,pl:84,fx:90,pr:150,wf:-10,fc:100}]],
    diff:{supi:['hyp','Закручивание правой рукой – это поворот предплечья ладонью вверх.'],bic:['hyp','Двуглавая – самый сильный супинатор при согнутом локте.'],pron:['hyp','']},
    ph:[['Хват',.1,{wflex:'T.8',wext:'T.6',then:'T.6'},'Рукоятка сжата.'],['Поворот ладонью вверх',.5,{supi:'A.8',bic:'A.8',wflex:'T.8',wext:'T.6',then:'T.6',brach:'T.4'},'Предплечье поворачивается ладонью вверх: работают супинатор и двуглавая мышца плеча.'],['Удержание',.6,{supi:'T.5',bic:'T.5',wflex:'T.8'},'Конец поворота.'],['Поворот обратно',1,{pron:'A.7',wflex:'T.8',wext:'T.6'},'Обратный поворот делают пронаторы.']]}]},
{id:'w_phone',g:'Предплечье и кисть',n:'Смартфон: большой палец',t:'Печатать на телефоне большим пальцем',dur:6,ld:.6,src:[],lim:W_LIM+' Для этой сцены измерений в сверенных источниках нет: роли – по функциональной анатомии.',cam:{hand:[.02,-.04],r:.24,rh:.2,az:1.25,pol:1.25,cmp:1.6},rootFn:footRoot,pf:(S,c,show)=>{flr(show);palmProp(show('phone',0,0,0),S,mv.side,.045)},
  q:[{q:'Сколько часов в день вы держите телефон в руке? Печатаете одним большим пальцем или двумя руками?',f:'Подолгу печатает на телефоне одним большим пальцем'},{q:'Болит ли основание большого пальца или лучевая сторона запястья?',f:'Боль в основании большого пальца'}],
  vars:[
   {n:'Одной рукой',K:hold({el:16,pl:84,fx:104,pr:60,wf:8,fc:60,nf:26,np:3},{el:16,pl:84,fx:104,pr:60,wf:8,fc:60,nf:26,np:3}),ph:[['Телефон в одной руке',1,{then:'A.7',thL:'A.7',wflex:'T.5',handI:'T.5',wext:'T.3',bic:'T.4',brach:'T.4'},'Четыре пальца держат телефон, большой палец работает один на весь экран: мышцы его возвышения и длинные мышцы большого пальца не отдыхают.']]},
   {n:'Двумя руками',both:1,K:hold({el:16,pl:84,fx:104,pr:60,wf:4,fc:52,nf:26,np:3,sym:true},{el:16,pl:84,fx:104,pr:60,wf:4,fc:52,nf:26,np:3,sym:true}),
    diff:{then:['hypd','Работу делят два больших пальца, каждому нужно тянуться меньше. Версия по позе.'],thL:['hypd',''],wflex:['hypd','']},
    ph:[['Телефон в двух руках',1,{then:'A.5',thL:'A.5',wflex:'T.4',handI:'T.4',bic:'T.4',brach:'T.4'},'Телефон лежит на пальцах обеих рук, большие пальцы работают по своей половине экрана.']]}]}
);
/* ---------- техники массажиста ---------- */
const hwP=(x,y,z)=>c=>{const S=mv.st[2],W=c.W,ot=3-mv.side;bodyState(S,W);setPose(mv.side,W,S.bones,S.pr,S.hd);setPose(ot,W.sym?W:(W.o||P0),S.bones,S.pr,S.hd);plantRoot(S,W,c,c.V);return new THREE.Vector3(c.sg*x,M.min[1]+(c.V.th||.72)+y,M.rig[mv.side].ank[2]+z).applyMatrix4(_mi.copy(S.root).invert())};
const TT=o=>({hip:4,knee:8,flat:1,hg:10,el:44,pl:88,fx:6,pr:168,wf:-60,fc:10,sym:true,...o}),ttPf=(S,c,show,V)=>{const R=M.rig[mv.side],fl=M.min[1],h=V.th||.72;show('pfloor',0,fl-.012,R.ank[2]+.3).scale.set(1.3,.02,1.7);show('wC',0,fl+h-.04,R.ank[2]+.5).scale.set(.72,.08,.7);show('wB',0,fl+(h-.08)/2,R.ank[2]+.52).scale.set(.5,h-.08,.46);show('wE',0,fl+h+.085,R.ank[2]+.5).scale.set(.44,.17,.66)};
const ttSolve=(z,el,st)=>({solve:[el?{t:hwP(.17,.21,z),k:['el','fx'],b:3,p:'el'}:{t:hwP(.12,.2,z),k:st?['el']:['el','fx']},el?{t:hwP(.17,.21,z),k:['el','fx'],b:3,p:'el'}:{t:hwP(.12,.2,z),k:st?['el']:['el','fx']}],fit:[['hg',2,40],['knee',2,30,.6]]});
const ttPh=(r,t,e)=>H3([{},'Стоит у стола.'],['Наклон к столу',{erL:'C.5',erT:'C.4',...(e||{})},'Корпус наклоняется, руки ставятся на клиента.'],['Давление',r,t]);
const T_LIM=GEN_LIM+' Расчёт нагрузки для этой сцены сделан для давления около 5 кг на каждую руку – это условная величина. Данные о боли в большом пальце у специалистов мануальных техник – из работы ['+S_THUMB+'].';
SCN.push(
{id:'t_tech',g:'Профессии',n:'Массажист: приёмы давления',t:'Давить ладонью, пальцами, кулаком, предплечьем, локтем',dur:6,ld:.8,src:[S_THUMB],lim:T_LIM,cam:{loc:[0,1.02,.22],r:.78,rh:.5,az:1.25,pol:1.32,cmp:1.7},rootFn:plantRoot,pf:ttPf,
  q:[{q:'Какими приёмами вы давите чаще всего – большими пальцами, основанием ладони, локтем? Сколько сеансов в день?',f:'Много работает большими пальцами'},{q:'На какой высоте ваш стол относительно опущенной руки – у костяшек кулака, выше, ниже?',f:'Стол не подобран по высоте'},{q:'Что болит после рабочего дня – основание большого пальца, запястье, плечо, поясница?',f:'После работы болит основание большого пальца или запястье'}],
  vars:[
   {n:'Основание ладони, прямые руки',both:1,press:{f:50,at:.3},K:hold(P0,TT({})),...ttSolve(.36,0,1),ph:ttPh({tri:'T.5',pecMaj:'T.5',serr:'T.7',delA:'T.5',lat:'T.4',erL:'T.5',wflex:'T.4',wext:'T.3',gmax:'T.4',ham:'T.4'},'Руки прямые, кисть разогнута, давление идёт весом корпуса через основание ладони. Мышцы рук только держат суставы – это самый экономный приём.')},
   {n:'Большие пальцы',both:1,press:{f:50,at:1.7},K:hold(P0,TT({wf:-18,fc:62})),...ttSolve(.36),
    diff:{then:['mup','Вся сила проходит через большой палец: плечо силы для его суставов самое большое из всех приёмов. Расчёт – в листе «Нагрузка на суставы».'],thL:['mup',''],wflex:['hyp','Четыре пальца упираются и стабилизируют кисть. Версия по позе.'],handI:['hyp','']},
    ph:ttPh({then:'T1',thL:'T.9',wflex:'T.7',handI:'T.6',wext:'T.5',tri:'T.5',pecMaj:'T.5',serr:'T.6',erL:'T.5'},'Давление точечное, через большие пальцы. Суставы большого пальца маленькие, а нагрузка та же, что и на ладонь. Все специалисты с болью в большом пальце в исследовании связывали её с мануальными приёмами. ['+S_THUMB+']')},
   {n:'Кулак',both:1,press:{f:50,at:1.5},K:hold(P0,TT({wf:-4,fc:100})),...ttSolve(.36),
    diff:{then:['hypd','Большой палец не нагружен.'],wflex:['hyp','Запястье нужно удерживать прямым: работают и сгибатели, и разгибатели. Версия по позе.'],wext:['hyp','']},
    ph:ttPh({wflex:'T.7',wext:'T.6',tri:'T.5',pecMaj:'T.5',serr:'T.7',delA:'T.5',erL:'T.5'},'Давление костяшками сжатого кулака, запястье прямое: пальцы разгружены, но запястье должны удерживать мышцы предплечья.')},
   {n:'Предплечье',both:1,press:{f:50,at:'fa'},K:hold(P0,TT({hg:30,el:30,fx:92,wf:0,fc:30,knee:16,hip:8})),...ttSolve(.3,1),
    diff:{wflex:['hypd','Кисть и пальцы не участвуют.'],then:['hypd',''],tri:['hypd','Локоть согнут и лежит на клиенте: трицепсу держать нечего.'],erL:['mup','Корпус наклонён сильнее – момент в пояснице выше. Расчёт.']},
    ph:ttPh({erL:'T.7',erT:'T.5',gmax:'T.5',ham:'T.5',serr:'T.5',pecMaj:'T.4',lat:'T.4',quad:'T.4'},'Давление всей локтевой стороной предплечья: кисть и пальцы отдыхают, зато корпус наклонён ниже – работает спина и ноги.')},
   {n:'Локоть',both:1,press:{f:50,at:'el'},K:hold(P0,TT({hg:30,el:38,fx:128,wf:0,fc:40,knee:16,hip:8})),...ttSolve(.32,1),
    diff:{wflex:['hypd',''],then:['hypd',''],tri:['hypd',''],erL:['mup','Корпус наклонён сильнее. Расчёт.'],delA:['hyp','Плечо удерживает локоть над точкой давления.']},
    ph:ttPh({erL:'T.7',erT:'T.5',delA:'T.5',pecMaj:'T.5',serr:'T.6',lat:'T.4',gmax:'T.5',ham:'T.5',quad:'T.4'},'Точечное давление локтем: самый сильный приём при наименьшей нагрузке на кисть. Требует наклона и контроля, чтобы не передавить.')},
   {n:'Низкий стол',both:1,th:.58,press:{f:50,at:.3},K:hold(P0,TT({})),...ttSolve(.36),
    diff:{erL:['mup','Стол ниже – наклон корпуса больше. Пока руки опираются на клиента, поясницу разгружает опора; при лёгких приёмах без опоры момент в пояснице выше. Расчёт – в листе «Нагрузка на суставы».'],gmax:['hyp',''],ham:['hyp','']},
    ph:ttPh({tri:'T.5',pecMaj:'T.5',serr:'T.7',delA:'T.5',erL:'T.8',gmax:'T.6',ham:'T.6',wflex:'T.4'},'Стол ниже костяшек опущенной руки: чтобы достать до клиента, корпус наклоняется сильнее.')},
   {n:'Высокий стол',both:1,th:.86,press:{f:50,at:.3},K:hold(P0,TT({hg:4,el:52,pl:70,fx:42,ce:12,wf:-55})),...ttSolve(.34),
    diff:{trapU:['hyp','Стол высокий: локти согнуты и разведены, надплечья подняты. Версия по позе.'],delM:['hyp',''],tri:['mup','Локоть согнут – давление держит трицепс, а не вес корпуса. Расчёт.'],erL:['hypd','']},
    ph:ttPh({tri:'T.8',delA:'T.7',delM:'T.6',trapU:'T.6',pecMaj:'T.6',serr:'T.5',wflex:'T.5',erL:'T.3'},'Стол выше костяшек: навалиться весом не получается, давление создают мышцы рук и плечевого пояса.')}]}
);
/* ---------- клиент на столе ---------- */
const tblPf=(S,c,show,V)=>{const h=neckPoint([0,1.6,0],S).applyMatrix4(S.root),a=legPoint(1,M.rig[1].ank,S).applyMatrix4(S.root),zc=(h.z+a.z)/2;show('wA',0,-.045,zc).scale.set(V.pil==='knee'?.86:.72,.07,2.15);show('wB',0,-.4,zc).scale.set(.5,.64,1.5);
  if(V.bol){const p=V.bol==='kn'?legPoint(1,M.rig[1].kn,S,true).applyMatrix4(S.root):a;show('wR',0,(p.y-.04)/2,p.z).scale.set(Math.max(.06,p.y-.045),.6,Math.max(.06,p.y-.045))}
  if(V.pil==='head')show('wE',0,h.y/2-.04,h.z).scale.set(.42,Math.max(.03,h.y-.09),.3);if(V.pil==='belly'){const b=trunkPt(_v3(0,1.08,.1),S).applyMatrix4(S.root);show('wE',0,b.y/2-.01,b.z).scale.set(.4,Math.max(.03,b.y-.02),.34)}
  if(V.pil==='knee'){const k=legPoint(mv.side,M.rig[mv.side].kn,S,true).applyMatrix4(S.root),a2=legPoint(mv.side,M.rig[mv.side].ank,S).applyMatrix4(S.root);const ph=Math.max(.04,Math.min(k.y,a2.y)-.055);show('wE',(k.x+a2.x)/2+.02,ph/2,(k.z+a2.z)/2).scale.set(.3,ph,.52);show('wD',h.x,(h.y-.08)/2,h.z).scale.set(.4,Math.max(.03,h.y-.08),.28)}};
const sideLie=(S,P,c)=>{supRoot(S,P,c);const R0=S.root.clone();for(const sg of[1,-1]){S.root.copy(R0).premultiply(_m.makeRotationZ(sg*Math.PI/2));if(hipW(S,mv.side).y>hipW(S,3-mv.side).y)break}const h=hipW(S,3-mv.side),sh=posePoint(3-mv.side,2,M.rig[3-mv.side].gh,S).applyMatrix4(S.root);const fx0=_v3(0,0,1).transformDirection(S.root).x;S.root.premultiply(_m.makeTranslation(-(h.x+hipW(S,mv.side).x)/2-fx0*.16,-(Math.min(h.y-.07,sh.y)-.04),0))};
const sidePrep=(c,S)=>{const sd=mv.side,ot=3-sd,W=SDL,fresh=()=>{S.bones.forEach(m=>m.identity());S.pr.set(0,0);bodyState(S,W);setPose(sd,W,S.bones,S.pr,S.hd);setPose(ot,W.o,S.bones,S.pr,S.hd);sideLie(S,W,c)};
  for(let pass=0;pass<2;pass++){fresh();const f=_v3(0,0,1).transformDirection(S.root),Ls=posePoint(ot,2,M.rig[ot].gh,S).applyMatrix4(S.root),inv=_mi.copy(S.root).invert().clone(),T=(dx,y,dz)=>_v3(Ls.x+f.x*dx,y,Ls.z+dz).applyMatrix4(inv),D=(x,y,z)=>_v3(x,y,z).transformDirection(inv);
    /* верхняя рука – ладонью на стол перед грудью, нижняя – согнута, кисть у лица ладонью вверх */
    aimHand(sd,W,S,{p:T(.24,.012,.1),n:D(0,-1,0),f:D(f.x*.6,0,-.8),pr0:160,wfMin:-60,wfMax:10,reg:.1});aimHand(ot,W.o,S,{p:T(.2,.03,-.22),n:D(0,1,0),f:D(f.x*.3,0,-.95),pr0:60,wfMin:-25,wfMax:25,reg:.1})}};
const SDL={hip:44,knee:66,hab:-8,hipO:8,kneeO:16,habO:5,el:66,pl:128,fx:70,ir:30,pr:120,o:{el:84,pl:93,fx:100,ir:0,pr:90}},supLie=(S,P,c)=>supRoot(S,P,c),C_LIM='Сцена открывается в режиме «Длина мышц»: это расчёт относительно положения стоя, а не измерение у клиента. Расслабленная мышца может быть и укорочена, и растянута – цвет показывает только длину. Список мышц с процентами – кнопка «Что растянуто».';
const TB=(n,W,txt,o)=>({n,both:1,K:hold(W,W),ph:[[n,1,{},txt]],...o});
SCN.push(
{id:'c_table',g:'Клиент на столе',n:'Положение на столе',t:'Как положение клиента меняет длину мышц',dur:6,ld:.3,col:'len',lie:1,nofind:1,src:[],lim:C_LIM,cam:{loc:[0,.98,0],r:.5,rh:.74,az:.85,pol:1.0,cmp:1.5},pf:tblPf,prep:sidePrep,
  q:[{q:'В каком положении вам удобнее лежать – на животе, на спине, на боку? Что мешает в остальных?',f:'Не может долго лежать на животе'}],
  vars:[
   TB('На животе, голова набок',{...PR_A,ank:58},'Руки вдоль тела, голова повёрнута. Шея скручена на весь сеанс: с одной стороны мышцы укорочены, с другой растянуты. Поясница в лёгком прогибе, стопы вытянуты – икроножные укорочены.',{rootFn:proneRoot2}),
   TB('На животе, валик под голеностопы',{...PR_A,ny:0,knee:20,ank:30},'Лицо в прорези стола – шея ровная. Валик под голеностопами сгибает колени: задняя поверхность бедра и икроножные расслаблены и укорочены, с ними удобнее работать.',{rootFn:proneRoot2,bol:'ank',diff:{}}),
   TB('На животе, подушка под живот',{...PR_A,ny:0,fwd:14,ty0:.98,ty1:1.3,nf:-16,knee:20,ank:30},'Подушка под животом убирает прогиб: поясничные разгибатели и квадратные мышцы удлиняются, суставы поясницы разгружаются.',{rootFn:proneRoot2,bol:'ank',pil:'belly',diff:{}}),
   TB('На животе, руки под головой',{...PR_B,ank:58},'Руки подняты и согнуты у головы: широчайшие и большие грудные растянуты, верхние трапеции укорочены. Доступ к межлопаточной области хуже – лопатки развёрнуты.',{rootFn:proneRoot2,diff:{}}),
   TB('На спине, ровно',{el:4,pl:20,fx:6,pr:60,sym:true},'Ноги прямые: сгибатели бедра натянуты и тянут поясницу в прогиб, поэтому под поясницей остаётся просвет.',{rootFn:supLie,diff:{}}),
   TB('На спине, валик под колени',{el:4,pl:20,fx:6,pr:60,hip:24,knee:42,ank:12,sym:true},'Валик сгибает бёдра и колени: подвздошно-поясничные расслаблены, поясница ложится на стол, мышцы живота мягче.',{rootFn:supLie,bol:'kn',diff:{}}),
   {n:'На боку, подушка между колен',K:hold(SDL,SDL),rootFn:sideLie,pil:'knee',cam:{loc:[0,.98,0],r:.5,rh:.74,az:-.9,pol:1.0,cmp:1.5},diff:{},ph:[['На боку',1,{},'Верхняя нога согнута и лежит на подушке: таз не скручивается, ягодичные и мышцы наружной поверхности бедра верхней ноги доступны и расслаблены. Без подушки верхнее бедро провисает к столу и растягивает их.']]}]}
);
/* ---------- растяжка ---------- */
const wT=fn=>c=>{const S=mv.st[2],W=c.W,ot=3-mv.side;S.bones.forEach(q=>q.identity());S.pr.set(0,0);bodyState(S,W);setPose(mv.side,W,S.bones,S.pr,S.hd);setPose(ot,W.sym?W:(W.o||P0),S.bones,S.pr,S.hd);(c.V.rootFn||c.sc.rootFn)(S,W,c,c.V);return fn(S,c).applyMatrix4(_mi.copy(S.root).invert())};
const S_LIM='Длина мышц – расчёт относительно положения стоя. Для мышц ног и предплечья он идёт по углам в суставах и округлённым типичным плечам сил, для остальных – по расстоянию между концами мышцы в модели; для мышц, огибающих сустав, оценка грубая. Как такие длины считают точно – см. ['+S_LEGM+']. Список мышц с процентами – кнопка «Что растянуто». Растяжку не делают через боль; при недавней травме, отёке, онемении – сначала к врачу.';
const ST=(n,tg,W,txt,o)=>({n,tg,K:hold(W,W),ph:[[n,1,{},txt]],diff:{},...o});
SCN.push(
{id:'st_up',g:'Растяжка',n:'Шея, плечи, предплечья',t:'Растянуть мышцы шеи, плеча и предплечья',dur:6,ld:.3,col:'len',nofind:1,stretch:1,src:[S_LEGM],lim:S_LIM,cam:{loc:[0,1.36,.05],r:.5,rh:.36,az:.45,pol:1.35,cmp:1.7},rootFn:footRoot,pf:(S,c,show)=>flr(show),
  q:[],
  vars:[
   ST('Наклон головы вбок',['trapU','scal','lev','scm'],{nt:-32,ce:-2,el:2,pl:10,fx:4},'Цель – верхняя часть трапециевидной и лестничные мышцы. Голова наклоняется к противоположному плечу, плечо на стороне растяжки тянется вниз.'),
   ST('Подбородок к подмышке',['lev','splen','trapU','semisp'],{nf:34,ny:-38,nt:-14,el:2,pl:10,fx:4},'Цель – мышца, поднимающая лопатку, и ременные. Голова повёрнута в противоположную сторону и наклонена вперёд, как будто нос тянется к подмышке.'),
   ST('Рука поперёк груди',['delP','infra','tmin','rhom','trapM'],{el:88,pl:128,fx:8,ir:20,pr:90},'Цель – задняя часть дельтовидной, подостная и малая круглая, ромбовидные. Прямая рука прижимается к груди другой рукой.'),
   ST('Грудные у дверного косяка',['pecMaj','pecMin','delA','subsc'],{el:90,pl:-16,ir:-62,fx:90,pr:90,cp:-12,tw:-14},'Цель – большая и малая грудные. Предплечье на косяке, корпус поворачивается от руки.'),
   ST('Локоть за голову',['tri','lat','tmaj'],{el:164,pl:58,fx:142,lean:8,pr:90},'Цель – длинная головка трицепса и широчайшая. Локоть поднят к потолку, кисть тянется между лопаток.'),
   ST('Сгибатели запястья',['wflex'],{el:78,pl:90,fx:2,pr:8,wf:-72,fc:0},'Цель – сгибатели запястья и пальцев. Рука прямая, ладонь смотрит вперёд, пальцы тянутся на себя.',{cam:{hand:[.05,-.12],r:.36,rh:.3,az:1.1,pol:1.2,cmp:1.4}}),
   ST('Разгибатели запястья',['wext'],{el:78,pl:90,fx:2,pr:172,wf:76,wd:18,fc:86},'Цель – разгибатели запястья и пальцев. Рука прямая, кисть согнута вниз и сжата в кулак.',{cam:{hand:[.05,-.12],r:.36,rh:.3,az:1.1,pol:1.2,cmp:1.4}})]},
{id:'st_tr',g:'Растяжка',n:'Корпус',t:'Растянуть мышцы спины, живота и бока',dur:6,ld:.3,col:'len',nofind:1,stretch:1,src:[S_LEGM],lim:S_LIM,cam:{loc:[0,1.0,.05],r:.95,rh:.95,az:1.9,pol:1.38,cmp:1.4},rootFn:footRoot,pf:(S,c,show)=>flr(show,.05,1.2,1.6),
  q:[],
  vars:[
   ST('Наклон вбок, рука вверх',['lat','ql','obl'],{lean:26,el:168,pl:40,fx:20,pr:90},'Цель – широчайшая, квадратная мышца поясницы и косые мышцы живота на стороне поднятой руки.',{cam:{loc:[0,1.1,.05],r:1.0,rh:.55,az:.25,pol:1.4,cmp:1.6}}),
   ST('Наклон вперёд стоя',['erL','erT','gmax','ham'],{hg:72,fwd:46,nf:30,el:74,pl:90,fx:4,sym:true},'Цель – разгибатели спины, ягодичные и задняя поверхность бедра. Спина округляется, руки свисают.',{both:1}),
   ST('«Кобра»',['recAbd','obl'],{ank:60,fwd:-30,ty0:1.0,ty1:1.42,nf:-14,el:36,pl:86,fx:26,pr:150,wf:-70,sym:true},'Цель – прямая и косые мышцы живота. Таз остаётся на полу, грудь поднимается на руках.',{both:1,rootFn:proneRoot2,solve:[{t:wT((S,c)=>{const sh=posePoint(mv.side,2,M.rig[mv.side].gh,S).applyMatrix4(S.root);return _v3(sh.x*1.15,.03,sh.z+.03)}),k:['el','pl','fx']}],cam:{loc:[0,1.1,.1],r:.9,rh:.6,az:1.8,pol:1.2,cmp:1.5}}),
   ST('Скручивание сидя',['obl','lumbD'],{...SEAT,sym:false,tw:44,ny:36,el:-32,pl:74,fx:22,ir:-10,pr:120,o:{el:40,pl:122,fx:44,ir:30,pr:150}},'Цель – косые мышцы живота и мелкие мышцы-вращатели спины. Таз остаётся на стуле, поворачивается грудная клетка.',{rootFn:plantRoot,pf:(S,c,show)=>chairPf(S,show)})]},
{id:'st_hip',g:'Растяжка',n:'Таз и бедро',t:'Растянуть мышцы таза и бедра',dur:6,ld:.3,col:'len',nofind:1,stretch:1,src:[S_LEGM],lim:S_LIM,cam:{loc:[0,.8,.05],r:1.0,rh:.7,az:1.25,pol:1.35,cmp:1.5},rootFn:footRoot,pf:(S,c,show)=>flr(show,.05,1.4,2.4),
  q:[],
  vars:[
   ST('Выпад на колене',['ilio','rf'],{hip:-17,knee:96,ank:72,hipO:90,kneeO:96,flatO:1,ankO:0,habO:0,pt:-8,el:4,pl:20,fx:8,sym:true},'Цель – подвздошно-поясничная и прямая мышца бедра ноги, стоящей на колене. Таз подаётся вперёд и подкручивается, корпус остаётся вертикальным.',{rootFn:kneelRoot}),
   ST('«Четвёрка» лёжа',['gmax','pir'],{hip:112,knee:120,hab:-98,hro:29,hipO:98,kneeO:96,habO:0,hroO:0,el:60,pl:88,fx:60,sym:true},'Цель – большая ягодичная, грушевидная и глубокие вращатели. Лодыжка лежит на колене другой ноги, обе ноги подтягиваются к груди.',{rootFn:supLie,cam:{loc:[0,.95,.2],r:.8,rh:.8,az:1.0,pol:1.0,cmp:1.2}}),
   ST('Прямая нога вверх лёжа',['ham','calf','bfem'],{hip:84,knee:2,ank:-20,hipO:0,kneeO:0,ankO:0,habO:0,el:4,pl:20,fx:6,sym:true},'Цель – задняя поверхность бедра и икроножная. Колено прямое, носок на себя; другая нога лежит на полу.',{rootFn:supLie,cam:{loc:[0,.8,.3],r:.95,rh:.95,az:1.2,pol:1.1,cmp:1.3}}),
   ST('Пятка к ягодице стоя',['quad','rf'],{hip:-12,knee:142,ank:30,hipO:0,kneeO:2,habO:0,pt:-6,el:-34,pl:84,fx:24,ir:20,pr:150},'Цель – четырёхглавая, особенно прямая мышца бедра. Колено смотрит вниз, таз подкручен.',{pinO:1,rootFn:stepRoot}),
   ST('Широкая стойка',['addH'],{hab:34,flat:1,hg:14,el:30,pl:88,fx:10,sym:true},'Цель – приводящие мышцы бедра. Стопы широко, вес посередине; для одной стороны вес переносят на согнутую ногу.',{both:1,rootFn:stepRoot})]},
{id:'st_leg',g:'Растяжка',n:'Голень и стопа',t:'Растянуть мышцы голени и стопы',dur:6,ld:.3,col:'len',nofind:1,stretch:1,src:[S_LEGM],lim:S_LIM,cam:{loc:[0,.9,.12],r:.95,rh:.6,az:1.3,pol:1.4,cmp:1.6},rootFn:stepRoot,pf:(S,c,show,V)=>{flr(show,.05,1.3,1.8);if(V.wall){const h=S.hand.clone().applyMatrix4(S.root);show('wC',0,1.0,h.z+.04).scale.set(1.0,2.0,.04)}},
  q:[],
  vars:[
   ST('Икроножная у стены',['calf'],{fO:1,hip:-26,knee:0,flat:1,hipO:30,kneeO:44,flatO:1,habO:0,hg:14,el:78,pl:90,fx:22,pr:150,wf:-60,sym:true},'Цель – икроножная мышца задней ноги. Колено прямое, пятка прижата к полу, корпус подаётся к стене.',{wall:1}),
   ST('Камбаловидная: колено согнуто',['calf'],{fO:1,hip:12,knee:40,flat:1,hipO:30,kneeO:52,flatO:1,habO:0,hg:8,el:82,pl:90,fx:14,pr:150,wf:-60,sym:true},'Цель – камбаловидная мышца. Та же поза, но колено задней ноги согнуто: икроножная при этом расслабляется, тянется глубокий слой.',{wall:1}),
   ST('Сидя на пятках',['tibA','toeE','quad'],{hip:60,knee:150,ank:74,el:10,pl:88,fx:58,pr:150,ir:12,sym:true},'Цель – передняя большеберцовая, разгибатели пальцев и четырёхглавая. Стопы вытянуты, таз опускается на пятки.',{both:1,rootFn:kneeRoot,cam:{loc:[0,.95,-.05],r:.6,rh:.5,az:1.2,pol:1.3,cmp:1.6}}),
   ST('Сидя на пятках, пальцы подвёрнуты',['footI','toeF'],{hip:40,knee:148,ank:0,toe:70,el:10,pl:88,fx:40,pr:150,ir:12,sym:true},'Цель – короткие мышцы подошвы и сгибатели пальцев. Пальцы стоп упираются в пол, вес постепенно переносится на пятки.',{both:1,rootFn:kneeRoot,cam:{loc:[0,.95,-.05],r:.6,rh:.5,az:1.2,pol:1.3,cmp:1.6}})]}
);
/* ---------- тесты движения ---------- */
const TE_LIM=GEN_LIM+' Тест показывает только, как выглядит движение. Версии о том, что его ограничивает, нужно проверять другими приёмами; диагноз по тесту не ставится. Боль при выполнении – причина остановиться.';
const OH_n={el:168,pl:60,fx:4,pr:90,sym:true};
SCN.push(
{id:'te_bend',g:'Тесты движения',n:'Наклон вперёд',t:'Тест: наклониться вперёд с прямыми ногами',dur:5,ld:.6,nofind:1,src:[],lim:TE_LIM,cam:{loc:[0,.8,.15],r:.95,rh:.6,az:1.35,pol:1.4,cmp:1.6},rootFn:footRoot,pf:(S,c,show)=>flr(show,.05,1.2,1.6),hide:HB,
  q:[{q:'Докуда достают пальцы при наклоне – до колен, до середины голени, до пола? Где тянет?',f:'В наклоне вперёд не достаёт до середины голени'}],
  vars:[
   {n:'Свободный наклон',both:1,K:lprK(P0,{nf:26,knee:2,el:104,pl:90,fx:4,cp:8,sym:true}),ph:[['Исходная поза',.12,{},'Стоит прямо.'],
    ['Начало наклона',.215,{erL:'C.6',erT:'C.5',gmax:'C.4',ham:'C.4'},'Первые 30° наклона идут в основном за счёт поясницы: она сгибается почти вдвое быстрее, чем тазобедренные суставы. Разгибатели спины уступают весу корпуса.'],
    ['Наклон',.38,{erL:'C.5',erT:'C.5',gmax:'C.6',ham:'C.6'},'С 30° до 60° поясница и тазобедренные суставы сгибаются поровну, дальше движение переходит в тазобедренные суставы: поясница уже почти согнута, таз наклоняется вперёд, корпус удерживают ягодичные и мышцы задней поверхности бедра.'],
    ['Наклон до конца',1,{ham:'T.4',gmax:'T.3',erL:'T.2',calf:'T.3'},'Полный наклон – около 110°: примерно 40° даёт поясница и 70° – тазобедренные суставы. Таз уходит назад, чтобы тело не упало вперёд; руки висят отвесно, пальцы опускаются до нижней трети голени – до пола достают те, у кого наклон глубже среднего. Выпрямление идёт в обратном порядке: сначала разгибаются бёдра, в конце – поясница.']]},
   {n:'Таз не идёт, спина круглая',both:1,K:hold(P0,{hg:34,fwd:60,ty0:.96,ty1:1.42,nf:30,knee:2,el:70,pl:90,fx:4,sym:true}),
    diff:{ham:['hyp','Таз почти не наклоняется, движение идёт за счёт спины. Версия: задняя поверхность бедра не даёт тазу повернуться. Проверка – подъём прямой ноги лёжа.'],gmax:['hyp',''],erL:['nd','Поясница согнута до предела.']},
    ph:H3([{},'Стоит прямо.'],['Наклон',{erL:'C.6',erT:'C.6',ham:'C.5'},'Таз останавливается рано, дальше сгибается только спина.'],['Наклон до конца',{ham:'T.5',erL:'T.2',erT:'T.3'},'Пальцы не достают до пола, спина круглая, таз почти вертикален.'])},
   {n:'Спина плоская, сгибаются только бёдра',both:1,K:hold(P0,{hg:86,fwd:4,nf:10,knee:2,el:80,pl:90,fx:4,sym:true}),
    diff:{erL:['hyp','Поясница не округляется. Версия: её удерживают разгибатели спины или движение ограничено в самих суставах. Проверка – сгибание поясницы сидя и на четвереньках.'],lumbD:['hyp',''],ham:['nd','Бёдра сгибаются свободно.']},
    ph:H3([{},'Стоит прямо.'],['Наклон',{erL:'T.6',gmax:'C.6',ham:'C.6'},'Корпус наклоняется как одно целое.'],['Наклон до конца',{erL:'T.6',erT:'T.5',ham:'T.5',gmax:'T.4'},'Наклон глубокий, но поясница остаётся плоской – вся амплитуда в тазобедренных суставах.'])}]},
{id:'te_squat',g:'Тесты движения',n:'Присед с руками вверх',t:'Тест: присесть, держа руки над головой',dur:5,ld:.75,nofind:1,src:[],lim:TE_LIM,cam:{loc:[0,.95,.12],r:1.1,rh:.62,az:1.2,pol:1.4,cmp:1.6},rootFn:footRoot,pf:(S,c,show)=>flr(show,.05,1.2,1.6),
  q:[{q:'Что происходит в приседе с руками вверх: отрываются пятки, руки падают вперёд, колени сходятся?',f:'В приседе с руками вверх руки падают вперёд или отрываются пятки'}],
  vars:[
   {n:'Свободный присед',both:1,K:bwK({...OH_n,hip:100,knee:116,flat:1,hg:24,el:176,pl:82}),ph:bwPh({lo:{delA:'T.5',trapL:'T.5',serr:'T.5',erT:'T.5'},loT:'Пятки на полу, колени по линии стоп, руки остаются над головой, спина прямая.'})},
   {n:'Пятки отрываются',both:1,rootFn:plantRoot,K:bwK({...OH_n,hip:95,knee:135,flat:0,ank:-15,toe:25,hg:32,el:176,pl:82}),
    diff:{calf:['hyp','Пятки отрываются. Версия: не хватает тыльного сгибания в голеностопе – из-за икроножных мышц или самого сустава. Проверка – тест «колено к стене».'],quad:['hyp','']},ph:bwPh({lo:{calf:'T.7',quad:'T1'},loT:'Вес уходит на носки, колени далеко впереди.'})},
   {n:'Руки падают вперёд, спина круглая',both:1,K:bwK({...OH_n,hip:100,knee:116,flat:1,hg:34,fwd:20,ty0:1.1,ty1:1.42,el:112}),
    diff:{lat:['hyp','Руки не удерживаются над головой. Версия: широчайшая и грудные мышцы ограничивают подъём рук или грудной отдел не разгибается. Проверка – подъём рук лёжа на спине.'],pecMin:['hyp',''],erT:['hypd',''],trapL:['hypd','']},ph:bwPh({lo:{erT:'T.4',delA:'T.4'},loT:'Руки ушли вперёд, грудной отдел округлён.'})},
   {n:'Колени внутрь',both:1,K:bwK({...OH_n,hip:100,knee:116,flat:1,hg:24,el:176,pl:82,hab:10,kv:2}),
    diff:{gmed:['hypd','Колени сходятся. Версия: средние ягодичные и наружные вращатели не удерживают бёдра, либо заваливаются стопы. Проверка – присед на одной ноге.'],rotH:['hypd',''],addH:['hyp','']},ph:bwPh({lo:{gmed:'T.3',addH:'T.7'},loT:'Колени уходят внутрь от линии стоп.'})}]},
{id:'te_arm',g:'Тесты движения',n:'Подъём рук вверх',t:'Тест: поднять прямые руки вверх',dur:5,ld:.65,nofind:1,src:[3],lim:TE_LIM,cam:{loc:[0,1.3,.05],r:.75,rh:.75,az:1.9,pol:1.38,cmp:1.1},rootFn:footRoot,pf:(S,c,show)=>flr(show),hide:HB,
  q:[{q:'Одинаково ли высоко поднимаются руки? Что происходит с плечом и поясницей в верхней точке?',f:'Рука не поднимается до вертикали без прогиба в пояснице'}],
  vars:[
   {n:'Свободный подъём',both:1,K:hold(P0,{ce:10,su:52,el:112,pl:70,fx:4,pr:90,sym:true}),ph:H3([{},'Стоит прямо.'],['Подъём',{delA:'A.7',delM:'A.6',supra:'S.6',serr:'A.7',trapU:'S.5',trapL:'S.5'},'Руку поднимают дельтовидная и надостная, лопатку поворачивают передняя зубчатая и трапециевидная. [3]'],['Руки вверху',{delA:'T.5',delM:'T.5',serr:'T.6',trapL:'T.5',trapU:'T.4',supra:'T.4'},'Руки у ушей, поясница не прогибается, надплечья не подняты.'])},
   {n:'Плечо уходит к уху',both:1,K:hold(P0,{ce:24,su:40,el:104,pl:70,fx:8,pr:90,sym:true}),
    diff:{trapU:['hyp','Надплечье поднимается вместо поворота лопатки. Версия: верхняя трапеция и мышца, поднимающая лопатку, замещают нижнюю трапецию и переднюю зубчатую. Проверка – подъём руки у стены.'],lev:['hyp',''],serr:['hypd',''],trapL:['hypd','']},
    ph:H3([{},'Стоит прямо.'],['Подъём',{trapU:'A.8',lev:'S.6',delA:'A.7',delM:'A.6',serr:'S.4'},'Плечо идёт к уху с самого начала движения.'],['Руки вверху',{trapU:'T.8',lev:'T.6',delA:'T.5',delM:'T.5',serr:'T.3',trapL:'T.2'},'Руки подняты не до конца, надплечья у ушей.'])},
   {n:'Прогиб в пояснице вместо подъёма',both:1,K:hold(P0,{ce:8,su:44,el:100,pl:70,fx:6,pr:90,fwd:-14,pt:10,ty1:1.34,sym:true}),
    diff:{lat:['hyp','Руки доходят до вертикали только за счёт прогиба в пояснице. Версия: широчайшая или грудные мышцы не дают плечу согнуться до конца. Проверка – подъём рук лёжа на спине с согнутыми коленями.'],pecMaj:['hyp',''],erL:['hyp','']},
    ph:H3([{},'Стоит прямо.'],['Подъём',{delA:'A.7',delM:'A.6',serr:'A.6',erL:'A.5'},'В конце подъёма рёбра выходят вперёд, поясница прогибается.'],['Руки вверху',{erL:'T.6',delA:'T.5',serr:'T.5',trapL:'T.4'},'Руки вертикальны, но грудная клетка отклонена назад.'])}]},
{id:'te_one',g:'Тесты движения',n:'Стойка на одной ноге',t:'Тест: постоять на одной ноге',dur:5,ld:.7,nofind:1,src:[],lim:TE_LIM,cam:{loc:[0,.9,0],r:1.0,rh:1.0,az:2.7,pol:1.42,cmp:1.4},rootFn:stepRoot,pf:(S,c,show)=>flr(show),hide:HB,
  q:[{q:'На какой ноге стоять труднее? Что происходит – качается стопа, опускается таз, наклоняется корпус?',f:'На этой ноге стоять труднее'}],
  vars:[
   {n:'Устойчиво',pinX:1,K:hold(P0,{hipO:34,kneeO:58,habO:0}),ph:H3([{},'Стоит на двух ногах.'],['Перенос веса',{gmedS:'A.6',tfl:'S.5'},'Вес переходит на одну ногу, другая поднимается.'],['Стойка на одной ноге',{gmedS:'T.7',gmin:'T.6',tfl:'T.5',calfS:'T.5',per:'T.5',tibP:'T.5',footI:'T.5',ql_o:'T.4',erL:'T.3'},'Таз горизонтален: его держат средняя и малая ягодичные опорной ноги. Стопа всё время подстраивается – работают мышцы голени и подошвы.'])},
   {n:'Таз опускается',pinX:1,K:[[0,P0],[.12,P0],[.25,{hipO:30,kneeO:54,habO:5}],[.38,{hipO:34,kneeO:58,habO:9,hab:-9,roll:9,lean:-9}],[1,{hipO:34,kneeO:58,habO:9,hab:-9,roll:9,lean:-9}]],
    diff:{gmedS:['hypd','Таз опускается на стороне поднятой ноги. Версия: средняя ягодичная опорной ноги не удерживает таз; причина может быть и в суставе.'],gmin:['hypd',''],tfl:['hyp','']},
    ph:H3([{},'Стоит на двух ногах.'],['Перенос веса',{gmedS:'A.4',tfl:'S.6'},'Таз начинает опускаться.'],['Таз провисает',{gmedS:'T.4',gmin:'T.3',tfl:'T.6',calfS:'T.5',per:'T.5',tibP:'T.5'},'Таз наклонён в сторону поднятой ноги и «висит» на связках опорного бедра.'])},
   {n:'Корпус наклоняется к опорной ноге',pinX:1,K:hold(P0,{hipO:34,kneeO:58,habO:0,hab:4,roll:-4,lean:-14,el:12,pl:0,fx:6,o:{el:12,pl:0,fx:8}}),
    diff:{gmedS:['mdn','Корпус над опорной ногой: плечо силы веса меньше, момент в опорном суставе ниже – расчёт в листе «Нагрузка на суставы». Версия: так компенсируют слабость или боль ягодичных.'],ql:['hyp',''],obl:['hyp','']},
    ph:H3([{},'Стоит на двух ногах.'],['Перенос веса',{gmedS:'A.4',ql:'S.5'},'Корпус уходит в сторону опорной ноги.'],['Корпус над опорной ногой',{gmedS:'T.4',ql:'T.6',obl:'T.5',erL:'T.5',calfS:'T.5',per:'T.5'},'Вес корпуса перенесён прямо над опорным бедром: ягодичным легче, зато работает бок.'])}]}
);
SCN.find(a=>a.id==='st_leg').prep=fitO;
/* ---------- длина мышц в позе: список и обратный поиск растяжки ---------- */
function geoList(S){const out=[];for(const k in MK){const K=MK[k];if(K.alt||K.opp)continue;const ids=mkParts(k,0);if(!ids.length)continue;const a={1:[0,0],2:[0,0]};
    for(const i of ids){const p=parts[i];if(!p.ends)continue;const r=lenRatio(i,S),w=p.l0||.1,sd=sideOf(p);a[sd][0]+=r*w;a[sd][1]+=w}
    const m=mv.side,o=3-m,rm=a[m][1]?a[m][0]/a[m][1]:null,ro=a[o][1]?a[o][0]/a[o][1]:null;if(rm==null&&ro==null)continue;
    if(rm!=null&&ro!=null&&Math.abs(rm-ro)<.02)out.push([k,0,(rm+ro)/2]);else{if(rm!=null)out.push([k,m,rm]);if(ro!=null)out.push([k,o,ro])}}return out}
function geoSheet(B,el){const sc=SCN[mv.sc],S=mv.st[0];$('mvSheetT').textContent='Длина мышц в этой позе';
  el('p','cap','Расчёт относительно положения стоя, не измерение у клиента. Мышцы ног и предплечья – по углам в суставах и округлённым типичным плечам сил; остальные – по расстоянию между концами мышцы в модели, для мышц, огибающих сустав или кость, оценка грубая. Значения больше 40 % обрезаны.');
  const L=geoList(S),row=a=>{const b=el('button','mvrow');b.type='button';const t=document.createElement('span'),d=Math.round((a[2]-1)*100);t.textContent=MK[a[0]].n+(a[1]?' · '+SIDEN[a[1]]+' сторона':'')+' · '+(d>0?'+':'−')+Math.abs(d)+' %'+(Math.abs(d)>=40?' и более':'');b.appendChild(t);b.addEventListener('click',()=>{$('mvSheet').hidden=true;const ids=mkParts(a[0],a[1]);if(ids.length){isolated=false;selectSet(ids,ids[0],MK[a[0]].n)}})};
  const up=L.filter(a=>a[2]>=1.03).sort((a,b)=>b[2]-a[2]).slice(0,14),dn=L.filter(a=>a[2]<=.97).sort((a,b)=>a[2]-b[2]).slice(0,14);
  if(!up.length&&!dn.length){el('p','','В этой позе длина мышц почти не отличается от положения стоя.');return}
  if(up.length){const h=el('h3','mvh','Удлинены');h.style.setProperty('--c','rgb(60,200,190)');up.forEach(row)}
  if(dn.length){const h=el('h3','mvh','Укорочены');h.style.setProperty('--c','rgb(150,110,230)');dn.forEach(row)}
  el('p','cap','Удлинённая мышца не обязательно напряжена, а укороченная – не обязательно расслаблена: длина и напряжение – разные вещи. Нажмите на строку, чтобы увидеть мышцу на модели.')}
function stretchFind(B,el){if(!mv.marks.size)return;const hit=[];SCN.forEach((s,si)=>{if(!s.stretch)return;s.vars.forEach((V,vi)=>{if(!V.tg)return;const ks=[...mv.marks].filter(k=>aliasKeys(k).some(a=>V.tg.includes(a)));if(ks.length)hit.push([si,vi,ks])})});
  el('h3','mvh','Растяжка для отмеченных мышц');
  if(!hit.length){el('p','cap','Для отмеченных мышц в атласе пока нет позы растяжки.');return}
  el('p','cap','Позы растяжки, для которых отмеченная мышца – цель по функциональной анатомии. Насколько она удлиняется в модели, покажет кнопка «Что растянуто». Растяжка не устраняет причину напряжения; сначала проверьте версии выше.');
  hit.sort((a,b)=>b[2].length-a[2].length).forEach(h=>{const s=SCN[h[0]],V=s.vars[h[1]];el('p','',V.n+' – '+h[2].map(k=>MK[k].n.toLowerCase()).join(', ')+'.');
    const b=el('button','btn','Показать растяжку');b.type='button';b.addEventListener('click',()=>{$('mvSheet').hidden=true;mv.mode='act';mvScene(h[0]);mv.v=h[1];mvRefresh();mvCam()})})}
{const b=document.createElement('button');b.className='btn';b.type='button';b.dataset.k='geo';b.textContent='Что растянуто';const r=$('mvInfo').querySelector('[data-k=load]')||$('mvInfo').querySelector('[data-k=roles]');if(r)r.after(b);else $('mvInfo').appendChild(b)}
/* ---------- что делает кисть в каждой сцене: опора ладонью, хват рукоятки, рука на бедре ---------- */
const FLT={flat:1,pr0:165},FLR=y=>({flat:1,y,pr0:165}),LAPH={thigh:.62,pr0:160},fl0=()=>M.min[1]-.002,MED=[-1,0,0],
  PHN={n:[0,.62,-.78],f:[0,.78,.62],pr0:40},lapQ=Q=>Q.lap||(Q.hip||0)>60&&(Q.fx||0)>40&&(Q.el||0)<20&&(Q.pr||0)>=140;
const HSPEC={
 desk:(V,vi,Q)=>Q.lap?{M:LAPH,O:LAPH}:{M:FLT,O:LAPH},
 sit:()=>({M:LAPH,O:LAPH}),
 phone:(V,vi,Q)=>Q.lap?{M:LAPH,O:LAPH}:{M:vi?PHN:{n:[0,.12,-1],f:[0,1,.1],pr0:60},O:LAPH},
 ear:(V,vi,Q)=>vi===0&&(Q.fx||0)>100?{M:{n:[-1,.1,-.15],mir:1,f:[0,.8,-.6],pr0:70}}:null,
 drive:(V,vi,Q)=>({O:Q.sym?null:(Q.o&&(Q.o.fx||0)>40&&(Q.o.el||0)<20?LAPH:null)}),
 shelf:(V,vi,Q)=>(Q.el||0)>40?{M:{n:[0,-.5,.86],f:[0,.86,.5],pr0:150}}:null,
 tool:(V,vi,Q)=>(Q.fc||0)>40?{M:{grip:[1,0,0],n:[0,-1,0],pr0:160}}:null,
 over:(V,vi,Q)=>(Q.el||0)>40?{M:{grip:[1,0,0],n:[0,.4,.9],pr0:160}}:null,
 mass:(V,vi,Q)=>(Q.el||0)>15?{M:FLT}:null,
 
 plank:()=>({M:{flat:1,y:fl0(),pr0:170,keys:['fx','ir','pr','wf']}}),
 x_bird:(V,vi,Q)=>Q.sym?{M:{flat:1,heel:1,y:fl0(),fd:[0,0,1],pr0:165,wfMin:-90,fit:['hg',1.5,30]}}:{O:Q.o&&(Q.o.wf||0)<-30?{flat:1,heel:1,y:fl0(),fd:[0,0,1],pr0:165,wfMin:-90,fit:['hg',1.5,30]}:null},
 x_side:()=>({M:FLR(fl0())}),
 x_abs:(V,vi,Q)=>(Q.el||0)<15&&(Q.fx||0)<15?{M:FLR(fl0())}:null,
 x_bridge:()=>({M:FLR(fl0())}),
 l_sleep:(V,vi,Q)=>vi>=3?{M:{flat:-1,y:.785,pr0:60},O:FLR(.785)}:(Q.el||0)<15&&(Q.fx||0)<15?{M:FLR(fl0())}:null,
 sl_prone:(V,vi)=>vi===0?{M:{flat:-1,y:.86,pr0:150}}:null,
 sl_side:(V,vi)=>({M:vi?null:{flat:-1,y:.785,pr0:60},O:FLR(.785)}),
 l_bend:(V,vi,Q)=>vi<2&&(Q.el||0)>20?{M:{n:[0,-1,0],wn:1.5,keys:['ir','pr','wf']}}:null,
 st_hip:(V,vi,Q)=>vi===1?{M:{thigh:.92,leg:'X',dx:-.03,pr0:150},O:{thigh:.92,dx:.03,pr0:150}}:vi===2?{M:FLR(fl0())}:vi===3&&(Q.knee||0)>100?{M:{pt:(S,q)=>{const R=M.rig[q];return{p:legPoint(q,[R.ank[0],R.ank[1]+.05,R.ank[2]+.07],S)}},keys:['el','pl','fx'],reg:.1}}:null,
 c_table:(V,vi,Q)=>vi===4||vi===5?{M:FLR(-.01)}:null,
 n_rot:(V,vi,Q)=>lapQ(Q)?{M:(Q.tw||0)?{thigh:.42,pr0:160}:LAPH,O:LAPH}:null,
 n_tuck:(V,vi,Q)=>lapQ(Q)?{M:LAPH,O:LAPH}:null,
 h_drive:(V,vi,Q)=>({M:{pt:(S,q)=>{const R=M.rig[q],g=posePoint(q,2,R.gh,S),sg=q===1?1:-1,F=palmFrame(q,S);return{p:new THREE.Vector3(sg*.185,F.c.y,F.c.z),n:new THREE.Vector3(-sg,0,.2).normalize(),f:new THREE.Vector3(0,.35,.94).normalize()}},pr0:100,reg:.15}}),
 h_cross:(V,vi,Q)=>lapQ(Q)?(vi===1&&(Q.hro||0)<-5?{M:{thigh:.56,pr0:160},O:{thigh:.8,leg:'X',pr0:160}}:{M:LAPH,O:LAPH}):null,
 b_reach:(V,vi,Q)=>lapQ(Q)?{M:LAPH,O:LAPH}:{O:LAPH},
 w_mouse:(V,vi,Q,ki,c)=>({M:vi<2?null:{pt:(S,q)=>{const F=palmFrame(q,S),sg=q===1?1:-1;return{p:new THREE.Vector3(F.c.x,(c.H0?c.H0.y:F.c.y)+.03,F.c.z),n:new THREE.Vector3(-sg,-.15,0).normalize(),f:new THREE.Vector3(0,-.1,1).normalize()}},pr0:95,reg:.15},O:LAPH}),
 w_phone:(V,vi,Q)=>(Q.fx||0)>60?{M:PHN}:null,
 w_grip:(V,vi,Q)=>vi===0?{M:{grip:[0,1,.25],n:[-1,0,0],mir:1,pr0:95,keys:['ir','pr','wf']}}:null,
 k_squat:(V,vi,Q)=>vi===2&&(Q.knee||0)>100?{M:{thigh:.5,pr0:160}}:null,
 st_leg:(V,vi,Q)=>vi>=2?{M:{thigh:vi===3?.3:.5,pr0:160}}:{M:{n:[0,0,1],f:[0,1,0],pr0:160}},
 b_cough:(V,vi,Q)=>Q.rest?{M:{thigh:.45,pr0:130}}:null,
 st_tr:(V,vi,Q)=>vi===2?{M:{flat:1,heel:1,y:fl0(),pr0:165,wfMin:-90}}:vi===3&&(Q.tw||0)>20?{O:{thigh:.9,leg:'X',dx:.05,pr0:150}}:null,
 t_tech:(V,vi,Q)=>(vi===0||vi>=5)&&(Q.wf||0)<-30?{M:FLT}:null
};
/* ---------- конструктор позы: работа мышц по каждому суставу ---------- */
const S_FR0=SRC.length;SRC.push(
 {t:'Ludewig, Cook, 2000, Phys Ther 80(3):276–291. Подъём руки у людей с болью в плече и без неё: движение лопатки, активность трапециевидной и передней зубчатой.',u:'https://doi.org/10.1093/ptj/80.3.276',chk:'сверено по резюме публикации'},
 {t:'Ackland, Pak, Richardson, Pandy, 2008, J Anat 213(4):383–390. Плечи сил мышц плечевого сустава при отведении и сгибании: 8 препаратов.',u:'https://doi.org/10.1111/j.1469-7580.2008.00965.x',chk:'сверено по резюме публикации'},
 {t:'Ackland, Pandy, 2011, J Orthop Res. Плечи сил мышц плечевого сустава при повороте плеча внутрь и наружу.',u:'https://doi.org/10.1002/jor.21269',chk:'сверено по резюме публикации'},
 {t:'Neumann, 2010, J Orthop Sports Phys Ther 40(2):82–94. Действия мышц тазобедренного сустава в трёх плоскостях: обзор.',u:'https://doi.org/10.2519/jospt.2010.3025',chk:'сверено по резюме публикации'});
const S_LUD=S_FR0,S_ACK=S_FR0+1,S_ACK2=S_FR0+2,S_NEU=S_FR0+3,S_PHA=SRC.findIndex(x=>x&&/^Phadke/.test(x.t)),S_FRX=SRC.findIndex(x=>x&&/^Colloca/.test(x.t)),S_FAL=SRC.findIndex(x=>x&&/^Falla/.test(x.t)),S_DTR=SRC.findIndex(x=>x&&/^De Troyer/.test(x.t));
const S_HB0=SRC.length;SRC.push(
 {t:'Mallon, Herring, Sallay и соавт., 1996, J Shoulder Elbow Surg, с. 299–306. Уровень позвонка как мера поворота плеча внутрь: рентгенологический анализ.',u:'https://manuscript.isc.ac/Inventory/10/1863504.htm',chk:'сверено по резюме публикации'},
 {t:'Wakabayashi, Itoi, Minagawa и соавт., 2006, J Shoulder Elbow Surg 15(3):306–310. Отражает ли «рука за спину» настоящий поворот плеча внутрь? Электромагнитное слежение, 7 плечевых суставов.',u:'https://manuscript.isc.ac/Inventory/10/1867175.htm',chk:'сверено по резюме публикации'},
 {t:'Greis, Kuhn, Schultheis, Hintermeister, Hawkins, 1996, Am J Sports Med 24(5):589–593. Тест отрыва кисти от спины: активность подлопаточной мышцы (ЭМГ).',u:'https://shoulderdoc.co.uk/blogs/research/validation-of-the-lift-off-test-and-analysis-of-subscapularis-activity-during-maximal-internal-rotation',chk:'сверено по резюме публикации'},
 {t:'Segawa, Hamada, Karasuno и соавт., 2026, The Open Orthopaedics Journal. Кинематика и ЭМГ трёх видов поворота плеча внутрь, 10 здоровых мужчин.',u:'https://www.eurekalert.org/news-releases/1140867',chk:'сверено только по пресс-релизу, текст статьи не читал'});
const S_MAL=S_HB0,S_WAK=S_HB0+1,S_GRE=S_HB0+2,S_SEG=S_HB0+3;
/* Движения: j – сустав, n – что происходит, s – чья сторона (a рука, l нога, o опорная нога, b обе, h – сторона, которая держит),
   r – мышцы и роли: A создаёт или держит движение, S помогает, T стабилизирует; число – доля от нагрузки движения; @x – противоположная сторона, @b – обе;
   how – механика, st – что при этом растянуто, comp – чем обычно подменяют (версия для проверки) */
const FMV={
 sh_flex:{j:'Плечо',n:'рука вынесена вперёд',s:'a',r:{delA:'A',pecMaj:'S.55',cbr:'S.5',bic:'S.35',delM:'S.4',supra:'S.5',serr:'S.65',trapU:'S.5',trapL:'S.5',infra:'T.4',tmin:'T.4',subsc:'T.4'},
  how:'Руку вперёд и вверх тянут передняя часть дельтовидной, ключичная часть большой грудной и надостная – у них самые большие плечи сил для сгибания ['+S_ACK+']; клювовидно-плечевая и двуглавая помогают. Лопатку вверх поворачивает передняя зубчатая, трапециевидная поднимает ключицу и удерживает лопатку у позвоночника ['+S_PHA+']; вращательная манжета прижимает головку плеча к впадине.',cp:{ce:14,fwd:-10},
  st:'широчайшая, большая круглая, задняя часть дельтовидной, длинная головка трёхглавой',
  comp:'надплечье уходит к уху – вместо поворота лопатки её поднимают верхняя часть трапециевидной и мышца, поднимающая лопатку; поясница прогибается и корпус отклоняется назад; локоть уходит в сторону – работу берёт средняя часть дельтовидной. У людей с болью в плече при подъёме руки передняя зубчатая работала слабее, а верхняя и нижняя части трапециевидной – сильнее ['+S_LUD+'].',src:[S_ACK,S_PHA,S_LUD]},
 sh_abd:{j:'Плечо',n:'рука поднята в сторону',s:'a',r:{delM:'A',supra:'A.85',delA:'S.45',delP:'S.25',serr:'S.6',trapU:'S.55',trapL:'S.5',infra:'T.45',tmin:'T.45',subsc:'T.45'},
  how:'Руку в сторону поднимают средняя и передняя части дельтовидной – у них самые большие плечи сил для отведения ['+S_ACK+'] – и надостная, которая важнее в начале движения. Лопатку вверх поворачивает передняя зубчатая, трапециевидная поднимает ключицу и удерживает лопатку ['+S_PHA+']; подостная, малая круглая и подлопаточная прижимают головку плеча и не дают дельтовидной сдвинуть её вверх.',cp:{ce:14,lean:10},
  st:'широчайшая, большая круглая, нижние пучки большой грудной',
  comp:'надплечье уходит к уху (верхняя часть трапециевидной, мышца, поднимающая лопатку); корпус наклоняется в противоположную сторону (квадратная мышца поясницы, косые мышцы живота); рука уходит вперёд и разворачивается ладонью вверх – помогают передняя часть дельтовидной и двуглавая ['+S_LUD+'].',src:[S_ACK,S_PHA,S_LUD]},
 sh_ext:{j:'Плечо',n:'рука удерживается сзади',s:'a',r:{lat:'A',delP:'A.9',tmaj:'S.8',tri:'S.5',rhom:'S.5',trapM:'S.5',infra:'T.3',tmin:'T.3',subsc:'T.3'},
  how:'Руку назад тянут широчайшая мышца спины, задняя часть дельтовидной и большая круглая; у большой круглой и задней части дельтовидной самые большие плечи сил для разгибания ['+S_ACK+']. Длинная головка трёхглавой помогает. Ромбовидные и средняя часть трапециевидной прижимают лопатку к позвоночнику – без этого лопатка наклоняется вперёд.',
  st:'передняя часть дельтовидной, большая грудная, клювовидно-плечевая, двуглавая',
  comp:'корпус наклоняется вперёд; лопатка наклоняется вперёд и поднимается (малая грудная, верхняя часть трапециевидной); локоть сгибается.',cp:{hg:14,ce:8},src:[S_ACK]},
 sh_add:{j:'Плечо',n:'рука прижимается к корпусу против силы тяжести',s:'a',r:{lat:'A',pecMaj:'A.9',tmaj:'A.8',tri:'S.4',cbr:'S.35',rhom:'S.4',subsc:'T.3',infra:'T.3'},
  how:'Руку к корпусу приводят большая круглая, средние и нижние пучки широчайшей и большой грудной – самые эффективные приводящие ['+S_ACK+']. Ромбовидные удерживают лопатку.',
  st:'средняя часть дельтовидной, надостная',comp:'корпус наклоняется в сторону руки; плечо поворачивается внутрь.',src:[S_ACK]},
 sh_hadd:{j:'Плечо',n:'рука заведена перед грудью',s:'a',r:{pecMaj:'A',delA:'A.8',cbr:'S.5',serr:'S.5',bic:'S.35',pecMin:'S.4',subsc:'T.35'},
  how:'Руку к груди и за среднюю линию приводят большая грудная и передняя часть дельтовидной; передняя зубчатая и малая грудная выдвигают лопатку вперёд вслед за рукой.',
  st:'задняя часть дельтовидной, подостная, малая круглая, ромбовидные, средняя часть трапециевидной',comp:'корпус поворачивается вслед за рукой; лопатка выдвигается вперёд сильнее, чем движется плечо.'},
 sh_habd:{j:'Плечо',n:'рука отведена назад в горизонтальной плоскости',s:'a',r:{delP:'A',infra:'S.6',tmin:'S.6',trapM:'S.65',rhom:'S.6',trapL:'S.4',delM:'T.35',supra:'T.35'},
  how:'Руку назад в горизонтали отводят задняя часть дельтовидной, подостная и малая круглая. Средняя часть трапециевидной и ромбовидные сводят лопатку к позвоночнику.',
  st:'большая грудная, передняя часть дельтовидной, малая грудная',comp:'корпус поворачивается; надплечье поднимается; рука опускается – работу берёт широчайшая.'},
 sh_er:{j:'Плечо',n:'плечо повёрнуто наружу',s:'a',r:{infra:'A',tmin:'A.85',delP:'S.45',supra:'S.3',trapM:'T.35',rhom:'T.35'},
  how:'Наружу плечо поворачивают подостная и малая круглая – у них самые большие плечи сил для этого движения ['+S_ACK2+']; задняя часть дельтовидной помогает. Средняя часть трапециевидной и ромбовидные удерживают лопатку.',
  st:'подлопаточная, большая грудная, широчайшая, большая круглая',comp:'лопатка сводится к позвоночнику и корпус поворачивается; локоть отходит от корпуса; разгибается запястье.',cp:{cp:-10},src:[S_ACK2]},
 sh_ir:{j:'Плечо',n:'плечо повёрнуто внутрь',s:'a',r:{subsc:'A',pecMaj:'A.7',lat:'S.55',tmaj:'S.55',delA:'S.4'},
  how:'Внутрь плечо поворачивает подлопаточная – у неё самое большое плечо силы для этого движения ['+S_ACK2+']; помогают большая грудная, широчайшая, большая круглая и передняя часть дельтовидной.',
  st:'подостная, малая круглая, задняя часть дельтовидной',comp:'лопатка уходит вперёд и наклоняется (малая грудная); локоть отводится от корпуса; корпус поворачивается.',cp:{cp:10},src:[S_ACK2]},
 sh_hbb:{j:'Плечо',n:'кисть заведена за спину',s:'a',r:{subsc:'A',delP:'S.6',lat:'S.5',tmaj:'S.5',rhom:'S.5',pecMin:'S.45',lev:'S.4',supra:'T.35',infra:'T.35',tmin:'T.3',tri:'T.3'},
  how:'Движение складывается из трёх частей: плечо поворачивается внутрь и уходит назад, лопатка наклоняется вперёд и поворачивается вниз, локоть сгибается. Плечевой сустав и лопатка делят движение примерно 2:1, причём именно лопатка важнее для того, чтобы завести руку за спину ['+S_MAL+']. Около двух третей поворота плеча внутрь набирается, пока кисть доходит до крестца; выше её поднимает в основном сгибание локтя ['+S_WAK+']. Удерживает кисть у спины подлопаточная: когда кисть отрывают от поясницы, её активность около 70 % максимальной, а большая грудная и другие мышцы, поворачивающие плечо внутрь, почти не помогают ['+S_GRE+']. По небольшому исследованию 2026 года, к концу движения работают все мышцы вращательной манжеты, а выше кисть поднимают разгибание плеча и наклон лопатки вперёд ['+S_SEG+']. Ромбовидные, мышца, поднимающая лопатку, и малая грудная в этой схеме – версия по положению лопатки, а не измерение.',
  comp:'корпус наклоняется вперёд или в сторону; надплечье поднимается, лопатка уходит вперёд; кисть ведут сгибанием запястья; поясница прогибается. Если кисть выше не идёт, ограничивать могут поворот плеча внутрь, разгибание и приведение, а выше крестца – сгибание локтя: уровень, до которого достаёт большой палец, не равен углу поворота плеча ['+S_MAL+','+S_WAK+'].',cp:{hg:10,ce:8,cp:8},src:[S_MAL,S_WAK,S_GRE,S_SEG]},
 sc_elev:{j:'Лопатка',n:'надплечье поднято',s:'a',r:{trapU:'A',lev:'A.9',rhom:'S.4'},
  how:'Надплечье поднимают верхняя часть трапециевидной и мышца, поднимающая лопатку; ромбовидные помогают. В этом положении они держат вес всей руки.',
  st:'нижняя часть трапециевидной, малая грудная, широчайшая',comp:'голова наклоняется к плечу; надплечье остаётся поднятым и в покое – привычное удержание.'},
 sc_hang:{j:'Лопатка',n:'вес руки висит на надплечье',s:'a',r:{trapU:'T.9',lev:'T.7'},
  how:'Когда рука опущена или работает на весу, её вес через ключицу и лопатку держат верхняя часть трапециевидной и мышца, поднимающая лопатку.'},
 sc_prot:{j:'Лопатка',n:'лопатка выдвинута вперёд',s:'a',r:{serr:'A',pecMin:'S.7',pecMaj:'S.4'},
  how:'Лопатку вперёд по грудной клетке сдвигает передняя зубчатая; малая и большая грудные помогают.',
  st:'ромбовидные, средняя часть трапециевидной',comp:'грудной отдел округляется; корпус поворачивается; лопатка наклоняется вперёд (малая грудная) вместо скольжения.'},
 sc_retr:{j:'Лопатка',n:'лопатка сведена к позвоночнику',s:'a',r:{trapM:'A',rhom:'A',trapL:'S.5',lat:'S.3'},
  how:'Лопатку к позвоночнику сводят средняя часть трапециевидной и ромбовидные; нижняя часть трапециевидной не даёт ей подняться.',
  st:'передняя зубчатая, малая и большая грудные',comp:'надплечье поднимается (верхняя часть трапециевидной, мышца, поднимающая лопатку); поясница прогибается; плечо уходит назад вместо лопатки.',cp:{ce:10,fwd:-8}},
 el_flex:{j:'Локоть',n:'предплечье удерживается на весу сгибателями',s:'a',r:{bic:'A',brach:'A',pron:'S.3',wflex:'S.2',wext:'S.2'},
  how:'Локоть сгибают двуглавая, плечевая и плечелучевая. Когда ладонь повёрнута вверх, больше работает двуглавая; когда вниз – плечевая и плечелучевая.',
  st:'трёхглавая',comp:'плечо уходит назад или надплечье вверх; предплечье поворачивается ладонью вниз – работу берёт плечелучевая; запястье сгибается.',cp:{ce:10}},
 el_ext:{j:'Локоть',n:'предплечье удерживается на весу разгибателем',s:'a',r:{tri:'A'},
  how:'Локоть от сгибания под тяжестью предплечья удерживает трёхглавая: так бывает, когда плечо поднято выше горизонтали или отведено назад.',
  st:'двуглавая, плечевая',comp:'плечо отводится и поворачивается внутрь, чтобы локоть разгибался под тяжестью; плечо опускается.'},
 fa_pron:{j:'Предплечье',n:'ладонь повёрнута вниз',s:'a',r:{pron:'A',brach:'S.25',wflex:'S.2'},
  how:'Предплечье ладонью вниз поворачивают круглый и квадратный пронаторы: лучевая кость перекрещивается с локтевой.',
  st:'супинатор, двуглавая',comp:'плечо отводится и поворачивается внутрь – кисть разворачивается за счёт плеча.'},
 fa_sup:{j:'Предплечье',n:'ладонь повёрнута вверх',s:'a',r:{supi:'A.8',bic:'A',wext:'S.2'},
  how:'Предплечье ладонью вверх поворачивают супинатор и двуглавая; двуглавая сильнее всего при согнутом локте.',
  st:'пронаторы',comp:'плечо приводится и поворачивается наружу; локоть сгибается, чтобы включить двуглавую.'},
 wr_ext:{j:'Кисть',n:'кисть разогнута или удерживается от падения ладонью вниз',s:'a',r:{wext:'A',wflex:'T.2'},
  how:'Запястье разгибают лучевые и локтевой разгибатели запястья, разгибатель пальцев помогает.',
  st:'сгибатели запястья и пальцев',comp:'вместо запястья разгибаются пальцы; предплечье поворачивается.'},
 wr_flex:{j:'Кисть',n:'кисть согнута или удерживается ладонью вверх',s:'a',r:{wflex:'A',thL:'S.2',wext:'T.2'},
  how:'Запястье сгибают лучевой и локтевой сгибатели запястья, сгибатели пальцев помогают.',
  st:'разгибатели запястья и пальцев',comp:'вместо запястья сгибаются пальцы.'},
 wr_rad:{j:'Кисть',n:'кисть отведена к большому пальцу',s:'a',r:{wext:'A.7',wflex:'A.5',thL:'S.5'},
  how:'К большому пальцу кисть отводят лучевые разгибатели и лучевой сгибатель запястья вместе; длинные мышцы большого пальца помогают.',st:'локтевой сгибатель и локтевой разгибатель запястья'},
 wr_uln:{j:'Кисть',n:'кисть отведена к мизинцу',s:'a',r:{wext:'A.7',wflex:'A.7'},
  how:'К мизинцу кисть отводят локтевой разгибатель и локтевой сгибатель запястья вместе.',st:'лучевые разгибатели запястья, длинные мышцы большого пальца'},
 grip:{j:'Кисть',n:'пальцы сжаты',s:'a',r:{wflex:'A',handI:'S.6',then:'S.55',thL:'S.4',wext:'T.55'},
  how:'Пальцы сжимают поверхностный и глубокий сгибатели; межкостные и червеобразные сгибают основания пальцев, мышцы возвышения большого пальца прижимают его. Разгибатели запястья держат кисть слегка разогнутой – без этого сила сжатия падает.',
  st:'разгибатель пальцев',comp:'запястье сгибается (разгибатели не удерживают); надплечье поднимается; хват держат одни кончики пальцев.'},
 nk_ext:{j:'Шея',n:'голова удерживается от падения вперёд',s:'b',r:{nkExt:'A',semisp:'A.9',splen:'A.9',subocc:'S.5',trapU:'S.4',lev:'S.4'},
  how:'Центр тяжести головы лежит впереди позвоночника, поэтому при любом наклоне вперёд – головы или всего корпуса – её держат разгибатели шеи: ременные, полуостистые и длиннейшие мышцы. Верхняя часть трапециевидной и мышца, поднимающая лопатку, помогают.',
  st:'сами разгибатели шеи – они работают в удлинённом положении',comp:'подбородок выдвигается вперёд и поднимается: нижние шейные позвонки висят на связках, а разгибаются только верхние – подзатылочные мышцы укорачиваются; надплечья поднимаются.',cp:{np:4,ce:8}},
 nk_flex:{j:'Шея',n:'голова удерживается сгибателями',s:'b',r:{longC:'A',scm:'A.8',scal:'S.5',hyo:'S.4'},
  how:'Когда голова отклонена назад или корпус откинут, голову держат сгибатели: глубокие (длинные мышцы головы и шеи) и грудино-ключично-сосцевидные; лестничные и подъязычные помогают.',
  st:'разгибатели шеи, подзатылочные',comp:'подбородок уходит вперёд: работают грудино-ключично-сосцевидные без глубоких сгибателей. У людей с хронической болью в шее в тесте кивка глубокие сгибатели работали слабее ['+S_FAL+'].',cp:{np:4},src:[S_FAL]},
 nk_prot:{j:'Шея',n:'голова выдвинута вперёд',s:'b',r:{subocc:'A.8',nkExt:'A.8',scm:'S.5',lev:'S.5',trapU:'S.4'},
  how:'Нижние шейные позвонки согнуты, верхние разогнуты, чтобы взгляд остался горизонтальным. Подзатылочные мышцы укорочены и напряжены, разгибатели шеи и мышца, поднимающая лопатку, держат голову на длинном рычаге.',
  st:'глубокие сгибатели шеи, подъязычные мышцы',comp:'это положение само часто бывает компенсацией – сутулой посадки или экрана, стоящего далеко.'},
 nk_side:{j:'Шея',n:'голова наклонена вбок',s:'h',r:{scal:'A',scm:'A.7',splen:'S.5',lev:'S.5',trapU:'S.4'},
  how:'Стоя и сидя наклонённую голову держат мышцы противоположной стороны: лестничные, грудино-ключично-сосцевидная, ременные и мышца, поднимающая лопатку. Они работают в удлинённом положении, а мышцы на стороне наклона укорочены.',
  st:'те же мышцы на удерживающей стороне',comp:'голова поворачивается; надплечье поднимается навстречу уху.'},
 nk_rot:{j:'Шея',n:'голова повёрнута',s:'h',r:{'scm@x':'A',splen:'A.9',subocc:'S.6',lev:'S.3','scal@x':'S.3'},
  how:'Голову поворачивают грудино-ключично-сосцевидная противоположной стороны и ременные мышцы той стороны, куда повёрнуто лицо; половину поворота даёт сустав между первым и вторым позвонком – там работают подзатылочные.',
  st:'грудино-ключично-сосцевидная на стороне поворота, ременные на противоположной',comp:'вместо шеи поворачивается корпус; голова наклоняется.'},
 tr_ext:{j:'Спина',n:'корпус удерживается от наклона вперёд',s:'b',r:{erL:'A',erT:'A.85',lumbD:'S.6',ql:'S.4'},
  how:'Вес головы, рук и грудной клетки впереди поясницы держат разгибатели спины и глубокие короткие мышцы поясницы. Чем дальше корпус вынесен вперёд, тем больше плечо силы тяжести.',
  st:'в глубоком наклоне – сами разгибатели и связки спины',comp:'спина округляется вместо наклона от бёдер: в полном сгибании разгибатели спины замолкают и нагрузку несут связки и диски ['+S_FRX+'].',cp:{hg:-20,fwd:26},src:[S_FRX]},
 hp_hinge:{j:'Таз',n:'корпус наклонён от тазобедренных суставов',s:'b',r:{gmax:'A',ham:'A.95',addH:'S.4'},
  how:'При наклоне от бёдер корпус держат разгибатели тазобедренного сустава: большая ягодичная, мышцы задней поверхности бедра и задняя часть большой приводящей. Мышцы задней поверхности бедра при этом растягиваются и работают одновременно.',cp:{hg:-20,fwd:26},
  st:'мышцы задней поверхности бедра',comp:'колени сгибаются; таз не наклоняется и сгибается поясница – когда мышцы задней поверхности бедра не пускают таз.',src:[S_NEU]},
 tr_flex:{j:'Спина',n:'корпус отклонён назад',s:'b',r:{recAbd:'A',obl:'A.7',ilio:'S.6',rf:'S.3'},
  how:'Когда корпус отклонён назад, его держат мышцы живота; подвздошно-поясничная удерживает поясницу и таз спереди.',
  st:'разгибатели спины',comp:'поясница прогибается и таз наклоняется вперёд – корпус «висит» на сгибателях бедра.'},
 tr_side:{j:'Спина',n:'корпус наклонён вбок',s:'h',r:{ql:'A',obl:'A.7',erL:'S.5',trunk:'S.8',gmed:'S.3'},
  how:'Стоя наклонённый вбок корпус держат мышцы противоположной стороны: квадратная мышца поясницы, косые мышцы живота и разгибатели спины этой стороны. Они работают в удлинённом положении.',
  st:'те же мышцы на удерживающей стороне',comp:'корпус поворачивается; таз сдвигается в противоположную сторону.'},
 tr_rot:{j:'Спина',n:'корпус повёрнут',s:'b',r:{obl:'A',lumbD:'S.5',erT:'S.4',trAbd:'S.3'},
  how:'Корпус поворачивают косые мышцы живота: наружная одной стороны вместе с внутренней другой. Глубокие короткие мышцы поясницы удерживают позвонки.',
  comp:'поворачиваются таз и стопы; корпус наклоняется вбок.'},
 pv_ant:{j:'Таз',n:'таз наклонён вперёд, прогиб в пояснице увеличен',s:'b',r:{ilio:'A',erL:'A.8',rf:'S.5',tfl:'S.4'},
  how:'Таз вперёд наклоняют подвздошно-поясничная и разгибатели поясницы – пара сил спереди и сзади; прямая мышца бедра и напрягатель широкой фасции помогают.',
  st:'прямая мышца живота, большая ягодичная, мышцы задней поверхности бедра',src:[S_NEU]},
 pv_post:{j:'Таз',n:'таз подкручен назад, поясница уплощена',s:'b',r:{recAbd:'A',gmax:'A.9',ham:'S.6',obl:'S.5'},
  how:'Таз назад подкручивают мышцы живота спереди и большая ягодичная с мышцами задней поверхности бедра сзади.',
  st:'подвздошно-поясничная, разгибатели поясницы, прямая мышца бедра',src:[S_NEU]},
 hp_flex:{j:'Бедро',n:'бедро поднято вперёд',s:'l',r:{ilio:'A',rf:'A.8',tfl:'S.5',pes:'S.45',addH:'S.35',recAbd:'T.35',obl:'T.35'},
  how:'Бедро вперёд поднимают подвздошно-поясничная и прямая мышца бедра; помогают напрягатель широкой фасции, портняжная и передние приводящие. Мышцы живота удерживают таз, иначе сгибатели наклонят его вперёд – о совместной работе мышц бедра и корпуса см. обзор ['+S_NEU+'].',cp:{pt:-12,fwd:8},
  st:'большая ягодичная, мышцы задней поверхности бедра',
  comp:'таз подкручивается назад и поясница округляется; корпус отклоняется назад; бедро уходит в сторону и разворачивается наружу – работу берут напрягатель широкой фасции и портняжная.',src:[S_NEU]},
 hp_ext:{j:'Бедро',n:'бедро отведено назад',s:'l',r:{gmax:'A',ham:'A.85',addH:'S.4',gmed:'S.3',erL:'T.4',recAbd:'T.3'},
  how:'Бедро назад отводят большая ягодичная и мышцы задней поверхности бедра, задняя часть большой приводящей помогает. Мышцы живота удерживают таз от наклона вперёд.',cp:{pt:12,fwd:-10},
  st:'подвздошно-поясничная, прямая мышца бедра',
  comp:'поясница прогибается и таз наклоняется вперёд – движение идёт из спины; колено сгибается – работают мышцы задней поверхности бедра без ягодичной; таз поворачивается.',src:[S_NEU]},
 hp_abd:{j:'Бедро',n:'бедро отведено в сторону',s:'l',r:{gmed:'A',gmin:'A.8',tfl:'S.6',gmax:'S.35',pir:'S.3'},
  how:'Бедро в сторону отводят средняя и малая ягодичные, напрягатель широкой фасции помогает.',cp:{lean:9,hip:16,hroER:16},
  st:'приводящие мышцы бедра, тонкая мышца',
  comp:'таз поднимается на стороне ноги (квадратная мышца поясницы); корпус наклоняется в опорную сторону; нога уходит вперёд и разворачивается носком наружу – отведение подменяют напрягатель широкой фасции и сгибатели бедра.',src:[S_NEU]},
 hp_add:{j:'Бедро',n:'бедро приведено',s:'l',r:{addH:'A',pes:'S.5',gmax:'S.3'},
  how:'Бедро к средней линии приводят приводящие мышцы, тонкая мышца помогает.',
  st:'средняя и малая ягодичные, напрягатель широкой фасции',comp:'бедро сгибается и поворачивается внутрь; таз наклоняется вбок.',src:[S_NEU]},
 hp_er:{j:'Бедро',n:'бедро повёрнуто наружу',s:'l',r:{rotH:'A',pir:'A.8',gmax:'A.6',pes:'S.4',gmed:'S.3'},
  how:'Наружу бедро поворачивают глубокие вращатели, грушевидная и большая ягодичная; портняжная и задние пучки средней ягодичной помогают.',
  st:'малая ягодичная, напрягатель широкой фасции, передние пучки средней ягодичной',comp:'поворачивается таз; бедро отводится.',src:[S_NEU]},
 hp_ir:{j:'Бедро',n:'бедро повёрнуто внутрь',s:'l',r:{gmin:'A.9',tfl:'A.8',gmed:'A.7',addH:'S.3'},
  how:'Отдельной сильной мышцы для поворота внутрь нет: работают передние пучки малой и средней ягодичных и напрягатель широкой фасции.',
  st:'глубокие вращатели, грушевидная, большая ягодичная',comp:'поворачивается таз; бедро приводится; таз поднимается.',src:[S_NEU]},
 st_leg:{j:'Опорная нога',n:'вес тела на одной ноге',s:'o',r:{gmed:'T1',gmin:'T.85',tfl:'T.6',calf:'T.5',per:'T.45',tibP:'T.4',footI:'T.45',quad:'T.3','ql@x':'S.5','obl@b':'T.35'},
  how:'Когда одна нога оторвана от пола, таз от провисания держат отводящие мышцы опорной стороны: средняя и малая ягодичные и напрягатель широкой фасции. Мышцы голени и подошвы всё время подстраивают стопу.',
  comp:'таз провисает на стороне поднятой ноги; корпус наклоняется над опорной ногой – так плечо силы тяжести становится короче и ягодичным легче; таз на стороне поднятой ноги подтягивает квадратная мышца поясницы.',cp:{lean:10},src:[S_NEU]},
 kn_ext:{j:'Колено',n:'голень удерживается на весу разгибателем',s:'l',r:{quad:'A',rf:'A.8',vmo:'A'},
  how:'Колено разгибает четырёхглавая мышца бедра. Прямая мышца бедра проходит и через тазобедренный сустав: при согнутом бедре она укорочена и слабее, основную работу берут широкие мышцы.',
  st:'мышцы задней поверхности бедра',comp:'сидя корпус отклоняется назад и таз подкручивается – так натяжение мышц задней поверхности бедра не мешает разогнуть колено; бедро разворачивается.',cp:{pt:-12,fwd:-10}},
 kn_flex:{j:'Колено',n:'голень удерживается на весу сгибателями',s:'l',r:{ham:'A',bfem:'A',pes:'S.5',pop:'S.4',calf:'S.35'},
  how:'Колено сгибают мышцы задней поверхности бедра; портняжная, тонкая, подколенная и икроножная помогают.',
  st:'четырёхглавая мышца бедра, особенно прямая мышца бедра',comp:'сгибается тазобедренный сустав и поднимается таз; голень поворачивается; икроножная берёт больше работы – отсюда судороги.'},
 an_df:{j:'Стопа',n:'носок на себя',s:'l',r:{tibA:'A',toeE:'S.6'},
  how:'Носок на себя тянет передняя большеберцовая, длинные разгибатели пальцев помогают.',st:'икроножная и камбаловидная',comp:'вместо стопы разгибаются пальцы; стопа заваливается наружу.'},
 an_pf:{j:'Стопа',n:'носок от себя',s:'l',r:{calf:'A',tibP:'S.5',per:'S.5',toeF:'S.45'},
  how:'Носок от себя тянут икроножная и камбаловидная; задняя большеберцовая, малоберцовые и сгибатели пальцев помогают и удерживают стопу от завала.',st:'передняя большеберцовая',comp:'вместо стопы сгибаются пальцы; колено сгибается.'},
 an_hold:{j:'Стопа',n:'стопа на весу',s:'l',r:{tibA:'T.8',toeE:'T.4'},how:'Когда нога на весу, стопу от провисания носком вниз удерживает передняя большеберцовая.'},
 sq_knee:{j:'Колено',n:'колени согнуты под весом тела',s:'l',r:{quad:'A',vmo:'A',rf:'A.7',gmax:'S.6',ham:'S.35',calf:'T.4',addH:'T.3',gmed:'T.3'},how:'Когда обе стопы на полу и колени согнуты, вес тела стремится согнуть их дальше: колени держит четырёхглавая мышца бедра, большая ягодичная разгибает бедро, задняя группа бедра и мышцы голени стабилизируют колено. Чем дальше таз позади коленей, тем больше нагрузка.',st:'',comp:'колени уходят внутрь – слабее работают ягодичные; пятки отрываются от пола; корпус сильно наклоняется вперёд – нагрузка уходит с четырёхглавой на ягодичные и разгибатели спины.'},
 sq_fwd:{j:'Стопа',n:'вес тела смещён вперёд, на носки',s:'l',r:{calf:'A',toeF:'S.5',footI:'S.5',tibP:'S.4',per:'S.4'},how:'Когда центр тяжести впереди голеностопа, тело от падения вперёд держат икроножная и камбаловидная, пальцы стопы прижимаются к полу.',st:'',comp:''},
 sq_back:{j:'Стопа',n:'вес тела смещён назад, на пятки',s:'l',r:{tibA:'A',toeE:'S.6',rf:'S.3'},how:'Когда центр тяжести позади голеностопа, тело от падения назад держат передняя большеберцовая и разгибатели пальцев стопы.',st:'',comp:''},
 stand:{j:'Стойка',n:'спокойная стойка на двух ногах',s:'b',r:{calf:'T1',footI:'T.5',gmed:'T.4'},how:'В спокойной стойке линия тяжести проходит впереди голеностопов: тело от падения вперёд удерживают камбаловидные мышцы.'},
 br_chest:{j:'Дыхание',n:'вдох грудью',s:'b',r:{icE:'A',diaph:'A.8',scal:'S.7',scm:'S.45',serrP:'S.4',pecMin:'S.35'},
  how:'Рёбра поднимают наружные межрёберные и лестничные мышцы, диафрагма опускается. При глубоком вдохе подключаются грудино-ключично-сосцевидные и малая грудная ['+S_DTR+'].',
  comp:'надплечья поднимаются на каждом вдохе – дыхание идёт вспомогательными мышцами шеи.',cp:{ce:10},src:[S_DTR]},
 br_belly:{j:'Дыхание',n:'вдох животом',s:'b',r:{diaph:'A',icE:'S.3'},how:'Диафрагма опускается и выталкивает живот вперёд; мышцы живота расслаблены ['+S_DTR+'].',src:[S_DTR]},
 br_out:{j:'Дыхание',n:'усиленный выдох',s:'b',r:{trAbd:'A',icI:'A.9',obl:'A.8',recAbd:'S.6'},how:'Спокойный выдох пассивный. Усиленный делают мышцы живота – они поднимают диафрагму – и внутренние межрёберные, которые опускают рёбра ['+S_DTR+'].',src:[S_DTR]}
};
const FM_ORD=Object.keys(FMV);
/* Антагонисты: какие мышцы удлиняются в конечном положении каждого движения и насколько (1 – сильнее всего).
   По анатомии: мышцы противоположного действия и соседние с ними. Пометки те же, что у ролей: @x – другая сторона, @b – обе */
const FMX={sh_flex:{lat:.8,tmaj:.75,tri:.5,delP:.45,pecMaj:.4,pecMin:.4,rhom:.35,lev:.3},sh_abd:{lat:.8,tmaj:.75,pecMaj:.65,pecMin:.4,rhom:.35,tri:.35,lev:.3,cbr:.3},sh_ext:{delA:.75,pecMaj:.6,cbr:.55,bic:.5,serr:.25},sh_add:{delM:.25,supra:.3},
  sh_hadd:{delP:.85,infra:.6,tmin:.6,rhom:.6,trapM:.55,trapL:.3,lat:.3},sh_habd:{pecMaj:.9,delA:.7,cbr:.5,pecMin:.5,serr:.4,bic:.35,subsc:.3},sh_er:{subsc:.85,pecMaj:.7,tmaj:.55,lat:.5,delA:.4},sh_ir:{infra:.85,tmin:.75,delP:.5,supra:.25},sh_hbb:{delA:.85,infra:.7,tmin:.65,pecMaj:.6,cbr:.6,supra:.55,bic:.5},
  sc_elev:{trapL:.7,pecMin:.45,lat:.35,serr:.25},sc_prot:{rhom:.85,trapM:.8,trapL:.45},sc_retr:{serr:.75,pecMin:.7,pecMaj:.5,delA:.2},
  el_flex:{tri:.75},fa_pron:{supi:.7,bic:.5},fa_sup:{pron:.8},wr_ext:{wflex:.8},wr_flex:{wext:.8},wr_rad:{wext:.35,wflex:.35},wr_uln:{thL:.55,wext:.35,wflex:.3},grip:{wext:.6},
  nk_ext:{nkExt:.75,semisp:.7,splen:.65,subocc:.6,trapU:.45,lev:.45},nk_flex:{hyo:.65,scm:.6,longC:.6,scal:.5},nk_prot:{longC:.5,hyo:.4},nk_side:{scal:.75,trapU:.65,lev:.65,scm:.55,splen:.45},nk_rot:{scm:.6,'splen@x':.6,'lev@x':.5,trapU:.4,'subocc@x':.4,semisp:.3},
  tr_ext:{erL:.8,erT:.7,lumbD:.6,ql:.4,lat:.3},hp_hinge:{ham:.9,gmax:.6,addH:.45,pir:.3,calf:.25},tr_flex:{recAbd:.8,obl:.6,ilio:.55,rf:.3},tr_side:{ql:.8,obl:.7,trunk:.7,erL:.5,lat:.5,tfl:.25},tr_rot:{obl:.55,erT:.35,lumbD:.3,ql:.25},
  pv_ant:{recAbd:.6,ham:.6,gmax:.5,obl:.4},pv_post:{erL:.6,ilio:.6,lumbD:.5,rf:.5,ql:.3,tfl:.3},
  hp_flex:{gmax:.7,ham:.6,pir:.4,rotH:.3,addH:.3},hp_ext:{ilio:.9,rf:.7,tfl:.5,addH:.45,pes:.4},hp_abd:{addH:.9,pes:.55},hp_add:{gmed:.7,tfl:.7,gmin:.6,pir:.4,gmax:.3},hp_er:{gmin:.7,tfl:.7,gmed:.5,addH:.3},hp_ir:{pir:.85,rotH:.8,gmax:.5,pes:.3},
  kn_ext:{ham:.7,bfem:.7,calf:.4,pes:.4,pop:.3},kn_flex:{rf:.9,quad:.75,vmo:.75},an_df:{calf:.9,tibP:.5,toeF:.5,per:.4},an_pf:{tibA:.9,toeE:.7},
  br_chest:{icI:.5,recAbd:.35,obl:.35},br_belly:{trAbd:.6,recAbd:.5,obl:.5},br_out:{diaph:.7,icE:.5}};
/* текст «растянуты» собирается из той же таблицы, чтобы подпись и цвет не расходились */
for(const k of FM_ORD){const x=FMV[k].x=FMX[k]||{};FMV[k].st=Object.keys(x).sort((a,b)=>x[b]-x[a]).map(q=>MK[q.split('@')[0]].n.toLowerCase()).join(', ')}
const STRC=[[0,136,82,78],[.12,124,112,150],[.35,120,196,226],[.65,56,170,244],[1,52,104,250]],STRX=[44,198,188],
  strCol=x=>{if(x<.12)return MVGRAY;for(let i=1;i<STRC.length;i++)if(x<=STRC[i][0]){const a=STRC[i-1],b=STRC[i],t=(x-a[0])/(b[0]-a[0]);return[a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t]}return STRC[STRC.length-1].slice(1)},stName=x=>x<.35?'слегка':x<.65?'заметно':'сильно';
/* растяжение в сцене: в фазах оно записано шестым полем и меняется вместе с движением */
function stAt(V,k,pi,f){const i=Math.max(0,pi==null?mv.phase[0]:pi),b=(V.ph[i][5]||{})[k]||0,a=i?(V.ph[i-1][5]||{})[k]||0:b;return a+(b-a)*(f==null?mv.f:f)}
function stHas(){const sc=SCN[mv.sc];return sc.kind==='free'||!!sc.abc||!!sc.stx}
function stOver(cb){const sc=SCN[mv.sc];if(sc.kind==='free'){freeModel().sm.forEach((a,j)=>cb(j,a[2]));return}const V=curVar(),i=Math.max(0,mv.phase[0]),ph=V.ph[i];if(!ph)return;const ks=new Set(Object.keys(ph[5]||{}));if(i)Object.keys(V.ph[i-1][5]||{}).forEach(k=>ks.add(k));if(!ks.size)return;
  const sd=V.both?0:mv.side,best=new Map();ks.forEach(k=>{const x=stAt(V,k);if(x<=0)return;mkParts(k,sd).forEach(j=>{if((best.get(j)||0)<x)best.set(j,x)})});best.forEach((x,j)=>cb(j,x))}
/* направление руки отсчитывается от свободно висящего положения: при наклоне корпуса рука с ползунком «0» висит по отвесу, а не прижата к корпусу.
   Чем выше поднята рука, тем меньше поправка – над головой рука идёт по линии корпуса. Возвращает подъём и плоскость относительно корпуса */
function frArm(F,sx,e,plS,sxS0){const sxS=sxS0||(mv.side===1?1:-1),th=((F.fwd||0)+(F.hg||0))*D2R,a=(F.lean||0)*D2R*sxS,tz=(F.tw||0)*D2R*sxS,er=e*D2R,pr=plS*D2R;
  let gx=-Math.cos(th)*Math.sin(a),gy=-Math.cos(th)*Math.cos(a),gz=Math.sin(th);{const x=gx*Math.cos(tz)-gz*Math.sin(tz),z=gx*Math.sin(tz)+gz*Math.cos(tz);gx=x;gz=z}
  if(gx*sx<0)gx*=-.45;/* к корпусу рука не падает – она на него опирается; небольшой отступ, чтобы локоть не входил в бок */{const L=Math.hypot(gx,gy,gz)||1;gx/=L;gy/=L;gz/=L}
  let d=[sx*Math.sin(er)*Math.cos(pr),-Math.cos(er),Math.sin(er)*Math.sin(pr)];const sn=Math.hypot(gz,gx),g=Math.atan2(sn,-gy)*(e>=0?Math.cos(er/2)**2:1);
  if(sn>1e-5&&Math.abs(g)>1e-5){const n=[-gz/sn,0,gx/sn],c=Math.cos(g),si=Math.sin(g),dt=n[0]*d[0]+n[2]*d[2],cr=[n[1]*d[2]-n[2]*d[1],n[2]*d[0]-n[0]*d[2],n[0]*d[1]-n[1]*d[0]];d=d.map((v,k)=>v*c+cr[k]*si+n[k]*dt*(1-c))}
  let el=Math.acos(Math.max(-1,Math.min(1,-d[1])))/D2R,pl=el<.5?plS:Math.atan2(d[2],sx*d[0])/D2R;const f=Math.sin(pl*D2R);el=Math.min(el,f<0?178+118*f:178)+(F._del||0);
  const k=THREE.MathUtils.smoothstep(Math.cos((pl-45)*D2R),-.6,.2),/* лопатка поворачивается только на ту часть подъёма, которую задал ползунок: у свободно висящей руки она не работает */su=Math.max(0,Math.min(55,e/3,el/3))*k;return{el,pl,su,f,a:Math.cos(pl*D2R)}}
const _aR=[null,null],erLift2=(el,pl)=>Math.max(-.3,Math.min(1.2,1-(pl||0)/95))*113*THREE.MathUtils.smoothstep(Math.max(0,el),100,150);
/* поворот руки из положения покоя, после которого плечевая кость направлена по подъёму el в плоскости pl от отвеса */
function armAim(sd,el,pl,ir,sl,ce,cp){if(!M||!M.rig)return{el,pl,ir};const R=M.rig[sd],sx=sd===1?1:-1,S3=THREE.MathUtils.smoothstep;let r0=_aR[sd-1];if(!r0){const x=R.el[0]-R.gh[0],y=R.el[1]-R.gh[1],z=R.el[2]-R.gh[2],l=Math.hypot(x,y,z);r0=_aR[sd-1]=[x/l,y/l,z/l]}
  /* sl – значение ползунка подъёма: при подъёме назад (sl<0) поза остаётся прежней; точное наведение включается от 4° к 30° ползунка – рука, которая просто висит, остаётся в своём естественном положении */
  const kb=S3(sl||0,-12,0);if(kb<=0)return{el,pl,ir};const k=S3(sl||0,4,30),h=R.ha,w0=(ir||0)*D2R*sx,e=el*D2R,p=pl*D2R,a0=[-Math.sin(p),0,sx*Math.cos(p)],
    rot=(v,a,w)=>{const c=Math.cos(w),s=Math.sin(w),d=a[0]*v[0]+a[1]*v[1]+a[2]*v[2];return[v[0]*c+(a[1]*v[2]-a[2]*v[1])*s+a[0]*d*(1-c),v[1]*c+(a[2]*v[0]-a[0]*v[2])*s+a[1]*d*(1-c),v[2]*c+(a[0]*v[1]-a[1]*v[0])*s+a[2]*d*(1-c)]},nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  /* прежнее направление плеча o и точное t; цель T – между ними по доле k. Поправка – наименьший поворот, который переводит o в T: вращение плеча вокруг своей оси при этом не меняется */
  const o=rot(rot(r0,h,w0),a0,e),t=[sx*Math.sin(e)*Math.cos(p),-Math.cos(e),Math.sin(e)*Math.sin(p)],T=nrm([o[0]+(t[0]-o[0])*k,o[1]+(t[1]-o[1])*k,o[2]+(t[2]-o[2])*k]);let c=crs(o,T);const cl=Math.hypot(c[0],c[1],c[2]),th=Math.atan2(cl,dot(o,T));c=cl>1e-9?[c[0]/cl,c[1]/cl,c[2]/cl]:[0,0,1];
  /* подъём надплечья и движение лопатки вперёд-назад двигают сустав, но не уводят руку: вся ориентация поворачивается обратно на эти углы */
  const cz=-(ce||0)*D2R*sx*kb,cy=(cp||0)*D2R*sx*kb,O=v=>{let q=rot(rot(v,h,w0),a0,e);if(th>1e-9)q=rot(q,c,th);if(cz)q=rot(q,[0,0,1],cz);if(cy)q=rot(q,[0,1,0],cy);return q};
  /* та же ориентация записывается так, как её строит движок: поворот вокруг оси кости, затем подъём вокруг горизонтальной оси */
  const h1=O(h),dx=h[0]-h1[0],dz=h[2]-h1[2];let q=p,ang=0;if(Math.hypot(dx,dz)>1e-6){q=Math.atan2(sx*dz,dx);let d=q-p;d-=Math.round(d/Math.PI)*Math.PI;q=p+d;const a=[-Math.sin(q),0,sx*Math.cos(q)],ar=a[0]*h[0]+a[2]*h[2],at=a[0]*h1[0]+a[2]*h1[2],rp=[h[0]-a[0]*ar,h[1],h[2]-a[2]*ar],tp=[h1[0]-a[0]*at,h1[1],h1[2]-a[2]*at];ang=Math.atan2(dot(a,crs(rp,tp)),dot(rp,tp))}
  const v0=nrm(crs(h,[1,0,0])),u=rot(O(v0),[-Math.sin(q),0,sx*Math.cos(q)],-ang);return{el:ang/D2R,pl:q/D2R,ir:Math.atan2(dot(h,crs(v0,u)),dot(v0,u))/D2R*sx}}
const erLift=(el,pl,fx)=>{const S3=THREE.MathUtils.smoothstep,w=1-S3(fx||0,15,45),e=Math.max(0,el);return Math.max(-.3,Math.min(1.2,1-(pl||0)/95))*(w*.75*e+(1-w)*113*S3(e,100,150))};
function freePoseOf(F,sd0){/* опора: стоя, на стуле (бедро и колено от 86°) или на полу (бедро от 86°, колено от прямого) */const fl=!!F.floor,cK=v=>Math.max(0,Math.min(150,v)),kn=fl?cK(F.knee||0):F.sit?cK(86+(F.knee||0)):cK(F.knee||0),hp=fl?Math.min(125,86+(F.hip||0)):F.sit?Math.min(125,86+Math.max(0,F.hip||0)):Math.min(125,F.hip||0),oL=F.oL||{},hpO=F.legs?Math.min(125,hp+(oL.hip||0)):fl||F.sit?86:0,knO=F.legs?cK(kn+(oL.knee||0)):fl?0:F.sit?86:0,sx=(sd0||mv.side)===1?1:-1,A=frArm(F,sx,F.el||0,F.pl,sx),/* ползунки бедра анатомические: отведение и поворот считаются от оси бедра. В модели же оси привязаны к тазу, поэтому при согнутом бедре они пересчитываются */hphi=Math.max(0,Math.min(90,hp))*D2R,hc=Math.cos(hphi),hs=Math.sin(hphi),hphO=Math.max(0,Math.min(90,hpO))*D2R,hcO=Math.cos(hphO),hsO=Math.sin(hphO),
  sdA=sd0||mv.side,cl2=F.tru>=2,bkA=F.el||0,irA=(F.ir||0)-(F.tru===3?erLift(A.el,A.pl,F.fx):erLift2(A.el,A.pl)),CA=cl2?armAim(sdA,A.el,A.pl,irA,bkA,F.ce,F.cp):A,P={ce:F.ce,cp:F.cp,su:F.tru?0:A.su,el:F.tru?CA.el:A.el-A.su,pl:CA.pl,ir:F.tru?(cl2?CA.ir:(F.ir||0)-erLift(A.el,A.pl,F.fx)):F.ir,fx:F.fx,pr:F.pr,wf:F.wf,wd:F.wd,fc:F.fc,nf:F.nf,np:F.np,nt:F.nt,ny:F.ny,fwd:F.fwd,lean:F.lean,hg:F.hg,pt:F.pt,tw:F.tw,hip:hp,knee:kn,ank:F.ank||0,hipO:hpO,kneeO:knO,ankO:F.legs?F.ank||0:0,hab:(F.hab||0)*hc-(F.hro||0)*hs,habO:F.legs?((F.hab||0)+(oL.hab||0))*hcO-((F.hro||0)+(oL.hro||0))*hsO:0,hro:(F.hab||0)*hs+(F.hro||0)*hc,hroO:F.legs?((F.hab||0)+(oL.hab||0))*hsO+((F.hro||0)+(oL.hro||0))*hcO:0,br:F.br||0,bb:F.bb||0,ty0:F.ty0||.95,ty1:F.ty1||1.3};
  if(F.both){const B=frArm({...F,_del:0},-sx,F.el||0,F.pl,sx),irB=(F.ir||0)-(F.tru===3?erLift(B.el,B.pl,F.fx):erLift2(B.el,B.pl)),CB=cl2?armAim(3-sdA,B.el,B.pl,irB,bkA,F.ce,F.cp):B;P.o={...P,su:F.tru?0:B.su,el:F.tru?CB.el:B.el-B.su,pl:CB.pl,ir:F.tru?(cl2?CB.ir:(F.ir||0)-erLift(B.el,B.pl,F.fx)):F.ir}}else if(F.sit)P.o=LAP;else{const B=frArm({...F,_del:0},-sx,0,60,sx);P.o={...P0,su:0,el:B.el,pl:B.pl}}/* обе ноги стоя: стопы остаются на полу, таз опускается вместе с ними */if(F.legs&&!F.sit&&!fl){P.flat=1;P.legs2=1}if(fl)P.floorSit=1;return P}
let _frS=null;const _frC={k:'',r:null},_frRef={},FR_Z={el:0,pl:60,ir:0,fx:0,ce:0,cp:0,nf:0,np:0,nt:0,ny:0,fwd:0,lean:0,hg:0,pt:0,tw:0,pr:90,wf:0,wd:0,fc:0,hip:0,knee:0,hab:0,hro:0,ank:0,br:0,bb:0,sit:false,both:false,legs:false};
/* сидя с бедром выше горизонтали поворот бедра наружу уводит колено в сторону: отведение считается по тому, куда на самом деле смотрит бедро */
function frHab(F){const hb=F.hab||0;if(!(F.sit||F.floor))return hb;const th=Math.min(125,86+(F.floor?F.hip||0:Math.max(0,F.hip||0)));if(th<=90)return hb;const t=th*D2R,r=(F.hro||0)*D2R,b=hb*D2R,l0=-Math.cos(t)*Math.sin(r),z0=Math.sin(t);return Math.atan2(l0*Math.cos(b)+z0*Math.sin(b),z0*Math.cos(b)-l0*Math.sin(b))/D2R}
function freeModel(){const F=mv.free,SIT=F.sit||F.floor,sd=mv.side,ot=3-sd,key=sd+JSON.stringify(F);if(_frC.k===key)return _frC.r;const S=_frS||(_frS=mkSt()),cl=x=>Math.max(0,Math.min(1,x));
  /* потенциальная энергия частей тела: производная по углу сустава – момент силы тяжести, который должны уравновесить мышцы */
  const en=G=>{applyPose(S,freePoseOf({...G,tru:2}));const g=bodySegs(S),y=k=>g[k][0].y*g[k][1],arm=y('ua'+sd)+y('fa'+sd)+y('ha'+sd),armO=y('ua'+ot)+y('fa'+ot)+y('ha'+ot),head=y('head'),R=M.rig[sd];
    /* момент силы тяжести руки в плечевом суставе. Рука в покое считается висящей точно вдоль корпуса: небольшое отведение исходной модели убрано поворотом Q.
       Момент вдоль оси плеча – вращение; поперёк оси – куда мышцы должны тянуть локоть (вектор pull в осях корпуса: наружу, вверх, вперёд) */
    const W=p=>p.applyMatrix4(S.root),gh=W(posePoint(sd,2,R.gh,S)),hc=W(posePoint(sd,3,[R.gh[0],R.gh[1]-.3,R.gh[2]],S)).sub(gh).normalize(),hr=W(posePoint(sd,3,R.el,S)).sub(gh).normalize(),_kb=THREE.MathUtils.smoothstep(G.el||0,-12,0),Q=new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(hr,hc),(1-_kb)*(1-THREE.MathUtils.smoothstep(Math.abs(G.el||0),10,50))+_kb*(1-THREE.MathUtils.smoothstep(G.el||0,4,30))),
      o0=W(trunkPt(_v3(0,1.25,0),S,9)),yt=W(trunkPt(_v3(0,1.45,0),S,9)).sub(o0).normalize(),zt=W(trunkPt(_v3(0,1.25,.2),S,9)).sub(o0);zt.addScaledVector(yt,-zt.dot(yt)).normalize();const xt=new THREE.Vector3().crossVectors(yt,zt),Mv=new THREE.Vector3(),sxS=sd===1?1:-1;
    hc.copy(hr).applyQuaternion(Q);for(const k of['ua'+sd,'fa'+sd,'ha'+sd]){const r=g[k][0].clone().sub(gh).applyQuaternion(Q);Mv.x+=g[k][1]*r.z;Mv.z-=g[k][1]*r.x}
    const Mp=Mv.clone().addScaledVector(hc,-Mv.dot(hc)),pull=new THREE.Vector3().crossVectors(hc,Mp),sh={o:pull.dot(xt)*sxS,u:pull.dot(yt),f:pull.dot(zt),ho:hc.dot(xt)*sxS,hu:hc.dot(yt),hf:hc.dot(zt),hr:[hr.dot(xt)*sxS,hr.dot(yt),hr.dot(zt)]};
    let mkS=0,mkM=0,maS=0,maM=0,cS=0,cM=0;for(const k in g){const z=g[k][0].z,m=g[k][1];cS+=m*z;cM+=m;if(!/^ft/.test(k)){maS+=m*z;maM+=m;if(!/^sh/.test(k)){mkS+=m*z;mkM+=m}}}
    const ft=dz=>W(legPoint(sd,[R.ank[0],M.min[1],R.ank[2]+dz],S,false,true)).z,cc={mk:mkS/mkM-W(legPoint(sd,R.kn,S,true)).z,mkM,ma:maS/maM-W(legPoint(sd,R.ank,S)).z,com:cS/cM,hz:ft(-.05),tz:ft(.15)};
    return{cc,arm,leg:y('th'+sd)+y('sh'+sd)+y('ft'+sd),head,up:head+y('thx')+y('abd')+arm+armO,hx:g.head[0].x,hand:y('ha'+sd),shank:y('sh'+sd)+y('ft'+sd),foot:y('ft'+sd),thx:g.thx[0].x,sh,nose:neckPoint([0,1.62,.12],S).x-neckPoint([0,1.62,0],S).x,toe:legPoint(sd,[R.ank[0],M.min[1],R.ank[2]+.15],S,false,true).x,gh:gh.z}};
  const gr=(k,set,d,B)=>{d=d||4;B=B||F;const a={...B,[k]:(B[k]||0)+d},b={...B,[k]:(B[k]||0)-d};return(en(a)[set]-en(b)[set])/(2*d*D2R)};
  /* опорные величины: рука, предплечье, нога и голень, вытянутые горизонтально; корпус в наклоне на 90°; голова */
  let Rf=_frRef[sd];if(!Rf){const R=M.rig[sd],L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),La=L(R.gh,R.el),Lf=L(R.el,R.wr),Lh=L(R.el,R.hand),Lt=L(R.hip,R.kn),Ls=L(R.kn,R.ank),Z=FR_Z;
    const two=(k,d)=>[en({...Z,[k]:d}),en({...Z,[k]:-d})],sx=sd===1?1:-1,lt=two('lean',10),ny=two('ny',20),hr=two('hro',15),cpv=two('cp',10),ntv=two('nt',15);
    Rf=_frRef[sd]={A0:.0271*.577*La+.0162*(La+.457*Lf)+.0061*(La+Lh),F0:.0162*.457*Lf+.0061*Lh,H0:.0061*L(R.wr,R.hand),N0:Math.hypot(gr('nf','head',4,Z),gr('nf','head',4,{...Z,nf:90})),TH:Math.abs(gr('hg','up',4,{...Z,hg:90})),Lt,L0:.1416*.41*Lt+.0433*(Lt+.446*Ls)+.0137*(Lt+Ls),K0:.0433*.446*Ls+.0137*(Ls+.03),
      leanTo:(lt[0].thx-lt[1].thx)>0?1:2,nyTo:(ny[0].nose-ny[1].nose)>0?1:2,erSign:((hr[0].toe-hr[1].toe)*sx>0)?1:-1,cpSign:(cpv[0].gh-cpv[1].gh)>0?1:-1,ntTo:(ntv[0].hx-ntv[1].hx)>0?1:2}}
  /* кисть за спиной: плечо отведено назад и повёрнуто внутрь; уровень кисти поднимает в основном сгибание локтя */const hbb=F.el<-5?cl(-F.el/25)*cl((F.ir-15)/40):0,hbL=cl((F.fx||0)/120);
  const d={},/* кисть за спиной опирается на спину или ягодицу: руку назад мышцы держат меньше */hbE=1-.4*hbb,/* рука лежит на опоре (колено, бедро): её вес мышцы почти не держат */aR=F.arest?/^(sh_(flex|abd|ext|add|hadd|habd|er|ir)|el_|wr_)/:null,put=(k,v)=>{if(aR&&aR.test(k))v*=.2;if(v>.03)d[k]=Math.max(d[k]||0,cl(v))},dz=x=>Math.max(0,x-.06)/.94,AR=frArm(F,sd===1?1:-1,F.el||0,F.pl),eT=AR.el,pT=AR.pl,sE=Math.sin(Math.min(90,eT)*D2R),fxS=.3+.7*Math.sin(Math.min(90,F.fx||0)*D2R);
  /* плечо: момент считается по настоящему углу между рукой и корпусом; подъём надплечья сам по себе руку не нагружает */
  let _frDbg=null,_frBal=null;{const Fs={...F,ce:0},gR=gr('ir','arm',4,Fs)/Rf.F0*fxS,q=en(Fs).sh,e=Math.acos(Math.max(-1,Math.min(1,-q.hu))),ph=Math.atan2(q.hf,q.ho),se=Math.sin(e),ce=Math.cos(e),sp=Math.sin(ph),cp=Math.cos(ph),A0=Rf.A0,
      aEl=(q.o*ce*cp+q.u*se+q.f*ce*sp)/A0,aPl=(-q.o*sp+q.f*cp)/A0,t=THREE.MathUtils.smoothstep(e/D2R,18,45),fF=Math.max(0,sp)**2,fB=Math.max(0,-sp)**2,cA=Math.abs(ph)>Math.PI/2?0:cp*cp,w=(fF+fB+cA)||1,
      /* рука у корпуса опирается на него: держать её мышцами не нужно */nearB=cl(Math.abs(F.el||0)/8),up=Math.max(0,aEl),dn=Math.max(0,-aEl),over=eT>90&&fB<.3&&aEl>-.05?(eT-90)/75*.35:0,fade=cl((70+pT)/30),
      mix=(L,H)=>dz((1-t)*L/A0+t*H);_frDbg={e:e/D2R,ph:ph/D2R,aEl,aPl,o:q.o/A0,u:q.u/A0,f:q.f/A0,hr:q.hr};
    put('sh_flex',mix(Math.max(0,q.f),(up*fF+dn*fB)/w));put('sh_flex',over*fF/w);put('sh_abd',mix(Math.max(0,q.o)*nearB,up*cA/w));put('sh_abd',over*cA/w);put('sh_ext',(mix(Math.max(0,-q.f),(dn*fF+up*fB)/w)+fB*Math.min(1,eT/50)*.2)*hbE);put('sh_add',mix(Math.max(0,-q.o),dn*cA/w));
    put('sh_hadd',dz(t*Math.max(0,aPl))+(pT>95&&eT>30?(pT-95)/25*.32*sE:0));put('sh_habd',dz(t*Math.max(0,-aPl))+(pT<-2&&eT>30?Math.min(25,-pT)/20*.38*sE*fade:0));
    /* за спиной поворот внутрь держит в основном подлопаточная, большая грудная почти не участвует (Greis 1996): эту работу показывает пункт «кисть заведена за спину» */put('sh_ir',(dz(gR)+(F.ir>12?(F.ir-12)/68*.42:0))*(1-hbb));/* тыл кисти лежит на спине – это опора, поэтому напряжение умеренное; отрыв кисти от спины его резко повышает (Greis 1996) */put('sh_hbb',hbb*(.3+.3*hbL));put('sh_er',dz(-gR)+(F.ir<-12?(-F.ir-12)/48*.45:0));
    const tot=Math.max(d.sh_flex||0,d.sh_abd||0,d.sh_ext||0,d.sh_hadd||0,d.sh_habd||0);
    put('sc_elev',F.ce/25*.95);put('sc_hang',.13+.3*tot);const scp=F.cp*Rf.cpSign;put('sc_prot',scp>2?scp/15*.65:0);put('sc_retr',scp<-2?-scp/15*.7:0)}
  /* локоть, предплечье, кисть: полностью разогнутый локоть держит сам сустав, сгибатели не нужны */
  {const gX=gr('fx','arm')/Rf.F0,gW=gr('wf','hand',6)/Rf.H0;/* предплечье за спиной лежит на ней */const hS=1-.7*hbb;put('el_flex',Math.max(0,gX)*cl((F.fx||0)/15)*hS);put('el_ext',Math.max(0,-gX)*hS);
    put('fa_pron',F.pr>100?(F.pr-100)/80*.5:0);put('fa_sup',F.pr<80?(80-F.pr)/80*.5:0);
    put('wr_flex',Math.max(0,gW-.25)*.3+(F.wf>4?F.wf/80*.5:0));put('wr_ext',Math.max(0,-gW-.25)*.3+(F.wf<-4?-F.wf/70*.6:0));put('wr_rad',F.wd<-3?-F.wd/20*.38:0);put('wr_uln',F.wd>3?F.wd/35*.38:0);put('grip',F.fc/100*.75)}
  /* шея */
  let nkSide=0,nkRot=0;{const gN=gr('nf','head')/Rf.N0,gT=gr('nt','head',5)/Rf.N0;put('nk_ext',Math.max(0,-gN)*.9+F.np/7*.45);put('nk_flex',Math.max(0,gN)*1.3);put('nk_prot',F.np>.5?F.np/6*.7:0);
    if(Math.abs(gT)>.08){put('nk_side',Math.abs(gT)*1.5);/* голова падает туда, где ниже; держит противоположная сторона */nkSide=3-(gT<0?Rf.ntTo:3-Rf.ntTo)}
    if(Math.abs(F.ny)>8){put('nk_rot',(Math.abs(F.ny)-8)/62*.55);nkRot=F.ny>0?Rf.nyTo:3-Rf.nyTo}}
  /* корпус и таз */
  let trSide=0;{const gF=gr('fwd','up')/Rf.TH,gH=gr('hg','up')/Rf.TH,gL=gr('lean','up')/Rf.TH,fr=F.fwd>38&&F.hg>40?.45:1,ext=Math.max(0,-gF,-gH);
    put('tr_ext',ext*1.15*fr+(SIT?.2:.1)+(F.pt>4?F.pt/20*.25:0));put('hp_hinge',Math.max(0,-gH)*(SIT?.6:1));put('tr_flex',Math.max(0,gF,gH)*1.9);
    if(Math.abs(gL)>.04){put('tr_side',Math.abs(gL)*2);trSide=3-(gL<0?Rf.leanTo:3-Rf.leanTo)}
    put('tr_rot',Math.abs(F.tw)>4?(Math.abs(F.tw)-4)/41*.7:0);put('pv_ant',F.pt>3?(F.pt-3)/17*.55:0);put('pv_post',F.pt<-3?(-F.pt-3)/17*.55:0)}
  /* нога: стоя нога считается оторванной от пола, если бедро, колено или отведение не в нуле; сидя бедро лежит на сиденье, пока его не подняли */
  {const hp=F.hip||0,kn=F.knee||0,hb=frHab(F),hr=(F.hro||0)*Rf.erSign,closed=!SIT&&!!F.legs,lifted=closed||F.floor||F.lrest?false:F.sit?hp>1:(Math.abs(hp)>2||kn>3||Math.abs(hb)>2),kneeFree=F.floor||F.lrest?false:F.sit?(hp>1||kn<-10):lifted,knA=F.floor?Math.max(0,kn):F.sit?86+kn:Math.max(0,kn);
    if(lifted){const gHf=gr('hip','leg')/Rf.L0,gHa=gr('hab','leg')/Rf.L0,gHr=gr('hro','leg')/Rf.K0*Rf.erSign;put('hp_flex',Math.max(0,gHf));put('hp_ext',Math.max(0,-gHf)+(hp<-2&&!F.sit?-hp/20*.25:0));put('hp_abd',Math.max(0,gHa));put('hp_add',Math.max(0,-gHa));put('hp_er',Math.max(0,gHr));put('hp_ir',Math.max(0,-gHr));put('an_hold',.2)}
    else if(F.floor){/* на полу ноги лежат на опоре: работа мышц – только удержание положения */put('hp_abd',hb>5?hb/50*.3:0);put('hp_add',hb<-5?-hb/25*.3:0)}
    else if(F.sit){put('hp_abd',hb>5?hb/50*.35:0);put('hp_add',hb<-5?-hb/25*.35:0);/* сидя бедро лежит на сиденье, но голень при повороте бедра поднимается против силы тяжести */const gHr=F.lrest?0:gr('hro','leg')/Rf.K0*Rf.erSign;put('hp_er',Math.max(0,gHr-.15));put('hp_ir',Math.max(0,-gHr-.15))}
    {/* на полу ноги лежат на опоре: положение держит она, мышцам остаётся малая часть */const kF=F.floor?.3:1;put('hp_er',hr>8?cl((hr-8)/37)*.5*kF:0);put('hp_ir',hr<-8?cl((-hr-8)/37)*.5*kF:0)}
    if(kneeFree){const gK=gr('knee','shank')/Rf.K0;put('kn_flex',Math.max(0,gK)*cl(knA/10));put('kn_ext',Math.max(0,-gK))}
    /* обе стопы на полу: моменты в колене и голеностопе создаёт вес всего, что выше сустава */
    if(closed){const c=en(F).cc;put('sq_knee',cl(knA/12)*Math.max(0,-c.mk)/(Rf.Lt*.8));put('sq_fwd',Math.max(0,c.ma-.075)/.1*.8);put('sq_back',Math.max(0,-c.ma)/.06*.8);put('hp_abd',hb>5?hb/50*.35:0);put('hp_add',hb<-5?-hb/25*.35:0);_frBal=c.com<c.hz-.01?'back':c.com>c.tz+.01?'fwd':null}
    const an=F.ank||0;put('an_df',an<-2?-an/25*.5:0);put('an_pf',an>2?an/45*(closed?1.4:.6):0);
    if(!SIT&&lifted)put('st_leg',.6+.3*(d.hp_abd||0));if(!SIT&&!lifted)put('stand',.16)}
  /* дыхание */
  put('br_chest',F.br>3?F.br/100*.9:0);put('br_belly',F.bb>3?F.bb/100*.8:0);put('br_out',Math.max(-F.br,-F.bb)>3?Math.max(-F.br,-F.bb)/36*.7:0);
  /* мышцы: уровень = нагрузка движения × доля мышцы; несколько движений складываются */
  const arm=F.both?0:sd,leg=F.legs?0:sd,acc=new Map(),items=[],sideOf2=(m,id)=>m.s==='a'?arm:m.s==='l'?leg:m.s==='o'?ot:m.s==='h'?(id==='nk_side'?nkSide:id==='nk_rot'?nkRot:trSide):0,
    bicW=1-.45*cl((F.pr-60)/120),brW=.75+.25*cl(F.pr/90),hipA=F.floor?86+(F.hip||0):F.sit?86+Math.max(0,F.hip||0):(F.hip||0),e90=cl(Math.abs(eT)/90);
  for(const id of FM_ORD){const dm=d[id];if(!dm)continue;const m=FMV[id],s0=sideOf2(m,id),rows=[];
    for(const kk in m.r){const at=kk.indexOf('@'),k=at<0?kk:kk.slice(0,at),fl=at<0?'':kk.slice(at+1),v=m.r[kk],role=v[0];let w=v.length>1?+v.slice(1):(role==='A'?1:role==='S'?.6:.45);
      /* поправки по положению сустава */
      if(id==='el_flex'){if(k==='bic')w*=bicW;if(k==='brach')w*=brW}
      if(id==='sh_flex'||id==='sh_abd'){if(k==='supra')w*=1.1-.3*cl((eT-30)/90);if(k==='serr'||k==='trapU')w*=.45+.55*e90;if(k==='trapL')w*=.3+.7*cl((eT-30)/90);if(k==='pecMaj'&&eT>100)w*=.5}
      if(id==='fa_sup'&&k==='bic')w*=.55+.45*cl((F.fx||0)/90);
      if(id==='hp_flex'&&k==='rf'&&hipA>80)w*=.75;if(id==='kn_ext'&&k==='rf'&&hipA>60)w*=.75;
      const lv=cl(dm*Math.min(1,w)*.82);if(lv<.04)continue;const sdK=fl==='b'?0:fl==='x'?(s0?3-s0:0):s0;rows.push([k,role,lv,sdK]);
      for(const q of(sdK?[sdK]:[1,2])){const ck=k+'|'+q,o=acc.get(ck);if(!o)acc.set(ck,{k,sd:q,lv,role,id,top:lv});else{o.lv=1-(1-o.lv)*(1-lv);if(lv>o.top){o.top=lv;o.role=role;o.id=id}}}}
    rows.sort((a,b)=>b[2]-a[2]);items.push({id,j:m.j,n:m.n,d:dm,side:s0,rows,how:m.how,st:m.st,comp:m.comp,cp:m.cp,src:m.src||[],grav:!/^(sh_hbb|sc_elev|sc_prot|sc_retr|fa_|wr_rad|wr_uln|grip|nk_rot|nk_prot|tr_rot|pv_|br_|an_df|an_pf)/.test(id)})}
  items.sort((a,b)=>b.d-a.d);const list=[...acc.values()].map(o=>[o.k,o.sd,cl(o.lv),o.role,o.id]).sort((a,b)=>b[2]-a[2]);
  /* цвет по частям: если одна часть входит в две группы, берётся большая нагрузка */
  const pm=new Map();for(const a of list){const K=MK[a[0]];if(!K)continue;const ids=mkParts(K.both?MKS(a[0]):a[0],a[1]);for(const j of ids){const o=pm.get(j);if(!o||a[2]>o[2])pm.set(j,a)}}
  /* что растянуто: насколько сустав уведён в сторону движения × доля мышцы-антагониста */
  const sm=new Map(),sl=[];{const hp=F.hip||0,kn=F.knee||0,hb=frHab(F),hr=(F.hro||0)*Rf.erSign,an=F.ank||0,knA=F.floor?Math.max(0,kn):F.sit?86+kn:Math.max(0,kn),hA=F.floor?86+hp:F.sit?86+Math.max(0,hp):hp,fF=Math.max(0,AR.f)**2,fB=Math.max(0,-AR.f)**2,cA=Math.abs(pT)>90?0:AR.a*AR.a,w=(fF+fB+cA)||1,scp=F.cp*Rf.cpSign,
      q={sh_flex:cl(eT/165)*fF/w,sh_abd:cl(eT/165)*cA/w,sh_ext:cl(eT/55)*fB/w,sh_hadd:eT>25?cl((pT-90)/32)*sE:0,sh_habd:eT>25?cl((5-pT)/25)*sE*cl((70+pT)/30):0,sh_er:cl(-F.ir/60),sh_ir:cl(F.ir/80),sh_hbb:hbb*(.5+.5*hbL),sc_elev:cl(F.ce/25),sc_prot:cl(scp/15),sc_retr:cl(-scp/15),
        el_flex:cl((F.fx||0)/145),fa_pron:cl((F.pr-90)/90),fa_sup:cl((90-F.pr)/90),wr_ext:cl(-F.wf/70),wr_flex:cl(F.wf/80),wr_rad:cl(-F.wd/20),wr_uln:cl(F.wd/35),grip:cl(F.fc/100),
        nk_ext:cl(F.nf/45),nk_flex:cl(-F.nf/20),nk_prot:cl(F.np/6),nk_side:cl(Math.abs(F.nt)/30),nk_rot:cl(Math.abs(F.ny)/70),tr_ext:cl(F.fwd/45),hp_hinge:cl(F.hg/(SIT?60:90))*(1-.6*cl((F.sit?0:knA)/90)),tr_flex:cl(-F.fwd/25),tr_side:cl(Math.abs(F.lean)/25),tr_rot:cl(Math.abs(F.tw)/45),pv_ant:cl(F.pt/20),pv_post:cl(-F.pt/20),
        hp_flex:cl(hA/120),hp_ext:SIT?0:cl(-hp/20),hp_abd:cl(hb/50),hp_add:cl(-hb/25),hp_er:cl(hr/45),hp_ir:cl(-hr/45),kn_flex:cl(knA/140),an_df:cl(-an/25),an_pf:cl(an/45),br_chest:cl(F.br/100),br_belly:cl(F.bb/100),br_out:cl(Math.max(-F.br,-F.bb)/36)},
      sT={nk_side:nkSide,nk_rot:nkRot,tr_side:trSide},acs=new Map();
    for(const id in q){const qv=q[id];if(qv<.08)continue;const m=FMV[id],s0=m.s==='a'?arm:m.s==='l'?leg:m.s==='o'?ot:m.s==='h'?sT[id]:0;
      for(const kk in m.x){const at=kk.indexOf('@'),k=at<0?kk:kk.slice(0,at),fl=at<0?'':kk.slice(at+1);let wv=m.x[kk];
        /* двусуставные мышцы: задняя группа бедра натянута сильнее при прямом колене, прямая мышца бедра – при разогнутом бедре */
        if(id==='hp_flex'&&k==='ham')wv=Math.min(1,wv*(1.5-1.05*cl(knA/90)));if(id==='kn_flex'&&k==='rf')wv*=1-.6*cl(hA/90);
        const x=cl(qv*wv);if(x<.1)continue;const sdK=fl==='b'?0:fl==='x'?(s0?3-s0:0):s0;for(const qs of(sdK?[sdK]:[1,2])){const ck=k+'|'+qs,o=acs.get(ck);if(!o||o[2]<x)acs.set(ck,[k,qs,x,id])}}}
    acs.forEach(a=>{sl.push(a);const K=MK[a[0]];if(!K)return;for(const j of mkParts(K.both?MKS(a[0]):a[0],a[1])){const o=sm.get(j);if(!o||o[2]<a[2])sm.set(j,a)}});sl.sort((a,b)=>b[2]-a[2])}
  _frC.k=key;_frC.r={d,items,list,pm,Rf,AR,sm,sl,bal:_frBal,dbg:_frDbg};return _frC.r}
function freeLevels(){return freeModel().list}
/* в неподвижной позе мышца не «создаёт движение», а держит положение: свои названия ролей */const FR_ROLE={A:'Главная: держит положение',S:'Помогает',T:'Стабилизирует'},FR_SIDE=s=>s===1?' · слева':s===2?' · справа':'',FR_QUIET=/^(sc_hang|stand|an_hold)$/;
function freeCaption(){const R=freeModel(),all=R.items.filter(x=>!FR_QUIET.test(x.id)&&x.d>.12&&!(x.id==='tr_ext'&&x.d<.26)&&!(x.id==='nk_ext'&&x.d<.22));if(!all.length)return'Спокойная поза: работают только мышцы осанки. Двигайте ползунки – цвет покажет, какие мышцы держат новое положение.';
  const it=all.slice(0,2),t=it.map(x=>x.n+' ('+lvName(x.d*.82)+')').join('; ');return t[0].toUpperCase()+t.slice(1)+(all.length>2?' и ещё '+(all.length-2)+' – см. «Мышцы по ролям».':'.')+(R.bal?' Центр тяжести '+(R.bal==='back'?'позади пяток':'впереди носков')+': так не устоять, поправьте наклон корпуса.':'')}
function freeNote(i){const a=freeModel().pm.get(i);if(!a)return'В этой позе: минимальное участие. ';const m=FMV[a[4]];return'В этой позе: '+{A:'главная мышца',S:'помогает',T:'стабилизирует'}[a[3]]+' ('+m.n+'). Напряжение '+lvName(a[2])+' – оценка по силе тяжести и положению сустава. '}
/* показать подмену: поза сдвигается так, как обычно компенсируют это движение, и расчёт показывает, какие мышцы включились */
function freeComp(id){const F=mv.free,cp=FMV[id].cp;if(!cp)return;const base=mv.freeUndo||{...F};mv.freeUndo={...base};Object.assign(F,base);const R=freeModel().Rf,away=R.leanTo===mv.side?-1:1;
  for(const k in cp){const kk=k==='hroER'?'hro':k,v=k==='hroER'?cp[k]*R.erSign:k==='lean'?cp[k]*away:cp[k],f=FREE.find(x=>x[0]===kk);F[kk]=Math.max(f[2],Math.min(f[3],(F[kk]||0)+v))}mvRefresh()}
function freeSheet(el,srcLine){const R=freeModel(),F=mv.free;$('mvSheetT').textContent='Работа мышц в этой позе';
  el('p','cap','Для каждого сустава: какие мышцы держат положение, кто помогает, кто стабилизирует, что при этом растянуто и чем движение обычно подменяют. Напряжение – оценка по силе тяжести и положению сустава для '+(F.sit?'положения сидя на стуле без опоры спиной':F.floor?'положения сидя на полу':'положения стоя')+'.');
  if(mv.freeUndo){const b=el('button','btn','Вернуть позу до подмены');b.type='button';b.addEventListener('click',()=>{Object.assign(mv.free,mv.freeUndo);mv.freeUndo=null;mvRefresh();mvSheet('roles')})}
  const stSec=()=>{const L=R.sl.filter(a=>a[2]>=.15);if(!L.length)return;const h=el('h3','','Растянуты в этой позе');h.style.marginTop='16px';el('p','cap','Антагонисты: мышцы противоположного действия и соседние с ними. Степень – оценка по положению сустава относительно стойки, не измерение.');
    const seen=new Set();L.forEach(a=>{const both=L.some(b=>b[0]===a[0]&&b[1]!==a[1]&&Math.abs(b[2]-a[2])<.02),id=a[0]+(both?'':a[1]);if(seen.has(id))return;seen.add(id);const act=R.list.find(b=>b[0]===a[0]&&b[1]===a[1]&&b[2]>=.12),b=el('button','mvrow');b.type='button';const t=document.createElement('span');t.textContent=MK[a[0]].n+(both?'':FR_SIDE(a[1]));const sm2=document.createElement('small');sm2.textContent='Растянута '+stName(a[2])+' · '+FMV[a[3]].n+(act?' · при этом работает':'');b.append(t,sm2);
      b.addEventListener('click',()=>{$('mvSheet').hidden=true;const K=MK[a[0]],ids=mkParts(K.both&&!both?MKS(a[0]):a[0],both?0:a[1]);if(ids.length){isolated=false;selectSet(ids,ids[0],K.n)}})})};
  const its=R.items.filter(x=>x.d>.1);if(!its.length){el('p','','В этой позе заметной работы мышц нет.');stSec();return}
  its.forEach(it=>{const h=el('h3','',it.j+': '+it.n+(it.side&&/^(nk_side|tr_side)$/.test(it.id)?' – держит '+(it.side===1?'левая':'правая')+' сторона':it.id==='nk_rot'?(it.side===1?' влево':' вправо'):''));h.style.marginTop='16px';
    el('p','cap',(it.grav?'Против силы тяжести':'Удержание положения')+' · напряжение '+lvName(it.d*.82));if(it.how)el('p','',it.how);
    it.rows.forEach(r=>{const b=el('button','mvrow');b.type='button';const t=document.createElement('span');t.textContent=MK[r[0]].n+FR_SIDE(r[3]);const s=document.createElement('small');s.textContent=FR_ROLE[r[1]]+' · напряжение '+lvName(r[2]);b.append(t,s);
      b.addEventListener('click',()=>{$('mvSheet').hidden=true;const K=MK[r[0]],ids=mkParts(K.both&&r[3]?MKS(r[0]):r[0],r[3]);if(ids.length){isolated=false;selectSet(ids,ids[0],K.n)}})});
    if(it.st)el('p','cap','Растянуто в этом положении: '+it.st+'.');
    if(it.comp){el('p','cap','Чем обычно подменяют (версия для проверки, не вывод): '+it.comp);if(it.cp){const b=el('button','btn','Показать подмену на модели');b.type='button';b.addEventListener('click',()=>{$('mvSheet').hidden=true;freeComp(it.id)})}}
    if(it.src.length)srcLine(it.src.filter(n=>n>0))});stSec()}
{const fs=SCN.find(a=>a.id==='free');if(fs){fs.balW=()=>0;/* обе ноги стоя: стопа остаётся на полу; если носок или пятка уходят ниже пола (подъём на носки или на пятки), тело поднимается на эту высоту */
  fs.pf=(S,c,show)=>{if(mv.free.floor)flr(show,.25,1.6,1.9)};
  fs.rootFn=(S,P,c,V)=>{if(P&&P.floorSit){/* сидя на полу: самая низкая точка таза или ног стоит на полу */let lo=1e9;for(const q of[1,2]){const R=M.rig[q];[[legPoint(q,R.kn,S,true),.055],[legPoint(q,R.ank,S),.04],...[[0,-.05],[0,.15],[.04,.08],[-.04,.08],[0,.05]].map(d=>[legPoint(q,[R.ank[0]+d[0],M.min[1],R.ank[2]+d[1]],S,false,true),0]),[trunkPt(_v3(R.hip[0],R.hip[1]-.1,R.hip[2]-.03),S),0]].forEach(a=>{lo=Math.min(lo,a[0].y-a[1])})}S.root.makeTranslation(0,M.min[1]-lo,0);return}
    if(!(P&&P.legs2))return;footRoot(S,P,c,V);const sd=mv.side,R=M.rig[sd],lo=Math.min(...[-.05,.03,.15].map(dz=>legPoint(sd,[R.ank[0],M.min[1],R.ank[2]+dz],S,false,true).applyMatrix4(S.root).y));if(lo<M.min[1]-.002)S.root.premultiply(_m.makeTranslation(0,M.min[1]-lo,0))};
  Object.defineProperty(fs.vars[0],'cam',{get(){return mv.free.floor?{loc:[0,1.2,.18],r:.62,rh:.66,az:.8,pol:1.25}:mv.free.legs?{loc:[0,.9,.1],r:.6,rh:1.02,az:.9,pol:1.42}:undefined}});fs.src=[S_ACK,S_ACK2,S_PHA,S_LUD,S_NEU,S_FRX,S_FAL,S_DTR,S_MAL,S_WAK,S_GRE,S_SEG].filter(n=>n>0);
  fs.lim='В конструкторе цвет – оценка, а не измерение. Она складывается из двух частей: момент силы тяжести в каждом суставе (чем дальше рука, голова, корпус или нога вынесены от опоры, тем выше уровень) и удержание сустава в крайнем положении там, где сила тяжести не мешает – повороты, кисть, лопатка, дыхание. Уровень – доля от наибольшего момента силы тяжести в этом суставе, а не процент от максимальной силы мышцы. Рука отсчитывается от свободно висящего положения: при наклоне корпуса она висит по отвесу, а не прижата к нему. Роли мышц – по анатомии и плечам сил из источников ниже. Опора (стол, спинка), груз в руке, скорость и привычка в расчёт не входят. Компенсации – известные закономерности мышечного тестирования; это версии для проверки, а не вывод о конкретном человеке.';
  fs.vars[0].ph[0][3]='Двигайте ползунки, чтобы повторить позу клиента.'}}
/* ===== Азбука движений по всем суставам. Каждая сцена собрана из библиотеки движений конструктора (FMV): те же роли, антагонисты, подмены и источники.
   Уровни напряжения внутри сцены – распределение работы между мышцами в этом движении без груза: у главной мышцы максимальный. ===== */
const ABC_G=['Азбука: плечо','Азбука: лопатка','Азбука: локоть и кисть','Азбука: шея','Азбука: корпус и таз','Азбука: бедро','Азбука: колено и стопа','Азбука: дыхание'],
  ABC_LIM='Азбука показывает движение без груза. Уровень напряжения – распределение работы между мышцами внутри этого движения: у главной мышцы он максимальный, у помощников и стабилизаторов ниже. Это не процент от максимальной силы. Растянутые мышцы – антагонисты движения и соседние с ними; степень оценена по положению сустава, не измерена. Роли – по функциональной анатомии; там, где указан источник, сверены с публикацией. Проверку выполнил ИИ-ассистент по литературе, практикующий специалист по биомеханике её не подтверждал.';
function abKeys(kk,sel,both){const at=kk.indexOf('@'),k=at<0?kk:kk.slice(0,at),fl=at<0?'':kk.slice(at+1),K=MK[k];if(!K)return[];if(both)return[k];const w=fl==='b'?'b':fl==='x'?(sel==='s'?'o':sel==='o'?'s':'b'):sel;return w==='b'?(K.both?[k]:[k,MKO(k)]):w==='s'?[K.both?MKS(k):k]:[MKO(k)]}
let _abA=false;function abAim(){if(_abA)return;_abA=true;SCN.forEach(sc=>{const e=sc._ab;if(!e)return;const Z={...FR_Z,...(e.F0||{}),sit:!!e.sit,both:!!e.both,tru:3},R=freePoseOf(Z,2),W=freePoseOf({...Z,...e.F1},2);sc.vars[0].K=kf(R,W,.1,.45,.6);delete sc.vars[0]._mov})}
function abMake(e){const m=FMV[e.fm],Z={...FR_Z,...(e.F0||{}),sit:!!e.sit,both:!!e.both,tru:3},R=freePoseOf(Z,2),W=freePoseOf({...Z,...e.F1},2),both=!!e.both,
    sel=m.s==='o'?'o':m.s==='h'?(e.hs||'o'):m.s==='b'?'b':'s',wOf=v=>v.length>1?+v.slice(1):(v[0]==='A'?1:v[0]==='S'?.6:.45),
    put=(map,kk,s,r,w)=>{for(const k of abKeys(kk,s,both)){const c=map[k];if(!c||c[1]<w)map[k]=[r,w]}},
    fromFm=(map,fm,s,sc,force)=>{const r=FMV[fm].r;for(const kk in r)put(map,kk,s,force||r[kk][0],wOf(r[kk])*sc)},
    xMap=(src,s,sc)=>{const o={};for(const kk in src)for(const k of abKeys(kk,s,both)){const v=Math.min(1,src[kk]*(sc||1));if((o[k]||0)<v)o[k]=v}return o},
    str=map=>Object.fromEntries(Object.entries(map).map(([k,v])=>[k,v[0]+Math.max(.1,Math.min(1,v[1])).toFixed(2)]));
  /* фон: мышцы, которые держат исходное положение или опорную ногу */
  const B={};for(const kk in(e.base||{}))put(B,kk,'s','T',wOf(e.base[kk]));(e.add||[]).forEach(a=>fromFm(B,a[0],a[1],a[2],'T'));
  const Mv={...B};fromFm(Mv,e.fm,sel,1,null);if(e.ecc)for(const k in Mv)if(Mv[k][0]==='A'||Mv[k][0]==='S')Mv[k]=['C',Mv[k][1]];
  const H=Object.fromEntries(Object.entries(Mv).map(([k,v])=>[k,['T',v[1]]])),Rt={...B};
  if(e.ret)for(const kk in e.ret)put(Rt,kk,'s',e.ret[kk][0],wOf(e.ret[kk]));else if(e.ecc)fromFm(Rt,e.fm,sel,.9,null);else if(e.grav)fromFm(Rt,e.fm,sel,.6,'C');else{const x=m.x;for(const kk in x)if(x[kk]>=.45)put(Rt,kk,sel,'A',x[kk]*.6)}
  const X1={...xMap(m.x,sel),...xMap(e.x1||{},'s')},X0=xMap(e.x0||{},'s'),S0={};for(const kk in(e.base0||e.base||{}))put(S0,kk,'s','T',wOf((e.base0||e.base)[kk]));(e.add||[]).forEach(a=>fromFm(S0,a[0],a[1],a[2]*.6,'T'));
  const tMove=(e.txt?e.txt+' ':'')+m.how,stN=Object.keys(m.x).sort((a,b)=>m.x[b]-m.x[a]).map(q=>MK[q.split('@')[0]].n.toLowerCase()),tHold='Конечное положение удерживают те же мышцы.'+(stN.length?' Растянуты: '+stN.slice(0,e.ecc?3:4).join(', ')+(stN.length>(e.ecc?3:4)?' и другие':'')+(e.ecc?' – они же и работают.':'.'):''),
    tRet=e.ecc?'Возврат: те же мышцы сокращаются и поднимают вес обратно против силы тяжести.':e.grav?'Возврат: те же мышцы уступают силе тяжести и тормозят движение, растянутые антагонисты возвращаются к обычной длине.':'Возврат: растянутые антагонисты сокращаются и возвращают сустав, мышцы движения расслабляются.';
  return{id:e.id,abc:e.fm,_ab:e,g:e.g,n:e.n,t:e.t,dur:e.dur||6,ld:.97,src:(m.src||[]).filter(n=>n>0),q:[],lim:ABC_LIM,cam:e.cam,seat:e.sit?1:0,hide:e.hide,vars:[{n:'Движение',both,K:kf(R,W,.1,.45,.6),ph:[
    ['Исходное положение',.1,str(S0),e.t0||'Исходное положение.',null,X0],[e.ecc?'Движение под контролем':'Движение',.45,str(Mv),tMove,null,X1],['Удержание',.6,str(H),tHold,null,X1],['Возврат',1,str(Rt),tRet,null,X0]]}]}}
{const G=ABC_G,CA={y:-.02,z:.05,r:.55,rh:.52,az:.6},CAB={y:-.02,z:0,r:.55,rh:.52,az:2.5},CE={y:-.2,z:.12,r:.46,rh:.4,az:1.0},CN={loc:[0,1.52,.02],r:.36,rh:.4,az:.7,pol:1.4},CNB={loc:[0,1.5,0],r:.38,rh:.42,az:2.5,pol:1.4},
   CT={loc:[0,1.0,.08],r:.5,rh:.92,az:1.25,pol:1.42},CTB={loc:[0,1.05,0],r:.5,rh:.9,az:2.6,pol:1.42},CTF={loc:[0,1.1,.05],r:.5,rh:.72,az:.25,pol:1.42},CL={loc:[0,.8,.15],r:.55,rh:.9,az:1.25,pol:1.42},CLB={loc:[0,.8,0],r:.5,rh:.9,az:2.7,pol:1.42},
   CLF={loc:[0,.8,.05],r:.5,rh:.9,az:.35,pol:1.42},CK={loc:[0,.5,.15],r:.7,rh:.7,az:1.3,pol:1.42},CS={loc:[0,.62,.2],r:.75,rh:.75,az:1.0,pol:1.4},CB={loc:[0,1.2,.05],r:.5,rh:.55,az:.5,pol:1.42},
   EL={bic:'T.35',brach:'T.4'},UP={delM:'T.45',supra:'T.4',trapU:'T.35'},ST=[['st_leg','o',.6]];
 const L=[
  {id:'a_flex',fm:'sh_flex',g:G[0],n:'Сгибание плеча',t:'Поднять руку вперёд и вверх',F1:{el:150,pl:85},grav:1,cam:{...CA,y:.12,rh:.62}},
  {id:'a_abd',fm:'sh_abd',g:G[0],n:'Отведение плеча',t:'Поднять руку в сторону и вверх',F1:{el:150,pl:5},grav:1,cam:{...CA,y:.12,r:.62,rh:.62,az:.35}},
  {id:'a_ext',fm:'sh_ext',g:G[0],n:'Разгибание плеча',t:'Отвести руку назад',F1:{el:-45,pl:90},grav:1,cam:{...CAB,az:2.2}},
  {id:'a_add',fm:'sh_add',g:G[0],n:'Приведение плеча',t:'Прижать руку к корпусу против сопротивления',F0:{el:80,pl:5},F1:{el:0},base0:{delM:'T.6',supra:'T.5',trapU:'T.35',serr:'T.3'},x0:{lat:.4,tmaj:.38,pecMaj:.33},ret:{delM:'A.6',supra:'A.5',serr:'S.3',trapU:'S.3'},cam:{...CA,r:.75,az:.35},
    t0:'Рука отведена в сторону: её держат средняя часть дельтовидной и надостная, приводящие мышцы растянуты.',txt:'Стоя без сопротивления руку опускает сила тяжести, а отводящие мышцы тормозят движение. Приводящие включаются, когда руку тянут вниз против сопротивления – подтягивание, тяга блока, прижатие локтя к корпусу. Здесь показан этот случай.'},
  {id:'a_hadd',fm:'sh_hadd',g:G[0],n:'Горизонтальное приведение',t:'Привести поднятую руку к груди',F0:{el:90,pl:0},F1:{el:90,pl:118},base:UP,x0:{pecMaj:.35,lat:.4,tmaj:.4},x1:{lat:.3},cam:{...CA,r:.75,az:.5},t0:'Рука отведена в сторону на уровне плеча: её держат средняя часть дельтовидной и надостная.'},
  {id:'a_habd',fm:'sh_habd',g:G[0],n:'Горизонтальное отведение',t:'Отвести поднятую руку назад',F0:{el:90,pl:85},F1:{el:90,pl:-18},base:UP,base0:{delA:'T.5',supra:'T.4',trapU:'T.35'},x0:{delP:.3,lat:.4,tmaj:.4},x1:{lat:.35,tmaj:.35},cam:{...CAB,r:.75,az:2.7},t0:'Рука вытянута вперёд на уровне плеча: её держит передняя часть дельтовидной.'},
  {id:'a_er',fm:'sh_er',g:G[0],n:'Наружная ротация плеча',t:'Повернуть плечо наружу при согнутом локте',F0:{fx:90},F1:{fx:90,ir:-55},base:EL,cam:{...CA,az:.2},t0:'Локоть согнут под прямым углом и прижат к корпусу: предплечье держат сгибатели локтя.'},
  {id:'a_ir',fm:'sh_ir',g:G[0],n:'Внутренняя ротация плеча',t:'Повернуть плечо внутрь при согнутом локте',F0:{fx:90,ir:-30,el:8,pl:84},F1:{fx:90,ir:52,el:8,pl:84},base:EL,x0:{subsc:.4,pecMaj:.35},cam:{...CA,az:.2},t0:'Локоть согнут, предплечье слегка отведено наружу.'},
  {id:'a_shrug',fm:'sc_elev',g:G[1],n:'Подъём надплечий',t:'Поднять плечи к ушам',F1:{ce:25},both:1,grav:1,cam:{loc:[0,1.42,0],r:.5,rh:.45,az:2.9,pol:1.4}},
  {id:'a_retr',fm:'sc_retr',g:G[1],n:'Сведение лопаток',t:'Свести лопатки к позвоночнику',F1:{cp:-15},both:1,cam:{loc:[0,1.35,0],r:.5,rh:.45,az:2.9,pol:1.4}},
  {id:'a_prot',fm:'sc_prot',g:G[1],n:'Разведение лопаток',t:'Вывести плечи вперёд',F1:{cp:15},both:1,cam:{loc:[0,1.35,0],r:.5,rh:.45,az:.9,pol:1.4}},
  {id:'a_elb',fm:'el_flex',g:G[2],n:'Сгибание локтя',t:'Согнуть руку в локте',F1:{fx:140},grav:1,cam:CE},
  {id:'a_elbx',fm:'el_ext',g:G[2],n:'Разгибание локтя',t:'Выпрямить руку над головой',F0:{el:165,pl:85,fx:130},F1:{el:165,pl:85,fx:0},grav:1,base:{delA:'T.4',supra:'T.3',serr:'T.35',trapU:'T.3',trapL:'T.3'},x0:{tri:.85,lat:.7,tmaj:.6},x1:{lat:.7,tmaj:.6,bic:.2,brach:.2},cam:{...CA,y:.18,r:.5,rh:.6,az:1.1},
    t0:'Рука поднята, локоть согнут за головой: трёхглавая растянута, руку наверху держат дельтовидная и мышцы лопатки.'},
  {id:'a_pron',fm:'fa_pron',g:G[2],n:'Пронация предплечья',t:'Повернуть ладонь вниз',F0:{fx:90},F1:{fx:90,pr:170},base:EL,cam:CE},
  {id:'a_sup',fm:'fa_sup',g:G[2],n:'Супинация предплечья',t:'Повернуть ладонь вверх',F0:{fx:90},F1:{fx:90,pr:2},base:{brach:'T.4'},cam:CE},
  {id:'a_wext',fm:'wr_ext',g:G[2],n:'Разгибание кисти',t:'Поднять кисть тыльной стороной вверх',F0:{fx:90,pr:170},F1:{fx:90,pr:170,wf:-65},grav:1,base:{...EL,pron:'T.3'},cam:CE},
  {id:'a_wflex',fm:'wr_flex',g:G[2],n:'Сгибание кисти',t:'Согнуть кисть ладонью вверх',F0:{fx:90,pr:10},F1:{fx:90,pr:10,wf:75},grav:1,base:{...EL,supi:'T.3'},cam:CE},
  {id:'a_wrad',fm:'wr_rad',g:G[2],n:'Отведение кисти к большому пальцу',t:'Поднять кисть ребром вверх',F0:{fx:90},F1:{fx:90,wd:-20},grav:1,base:EL,cam:CE},
  {id:'a_wuln',fm:'wr_uln',g:G[2],n:'Отведение кисти к мизинцу',t:'Опустить кисть в сторону мизинца',F0:{fx:90},F1:{fx:90,wd:35},base:EL,cam:CE},
  {id:'a_grip',fm:'grip',g:G[2],n:'Сжатие кисти',t:'Сжать кисть в кулак',F0:{fx:90},F1:{fx:90,fc:100},base:EL,cam:CE},
  {id:'a_nflex',fm:'nk_ext',g:G[3],n:'Наклон головы вперёд',t:'Опустить голову к груди',F1:{nf:45},both:1,ecc:1,cam:{...CNB,az:2.1},txt:'Голову вниз ведёт сила тяжести, поэтому работают не сгибатели, а разгибатели шеи: они растягиваются и тормозят движение.'},
  {id:'a_next',fm:'nk_flex',g:G[3],n:'Разгибание шеи',t:'Отвести голову назад',F1:{nf:-20},both:1,ecc:1,cam:{...CN,az:.9},txt:'Когда голова пошла назад, её тянет сила тяжести: движение тормозят сгибатели шеи, они при этом растягиваются.'},
  {id:'a_nprot',fm:'nk_prot',g:G[3],n:'Выдвижение головы вперёд',t:'Выдвинуть подбородок вперёд',F1:{np:6},both:1,cam:{...CN,az:1.3}},
  {id:'a_nside',fm:'nk_side',g:G[3],n:'Наклон головы к плечу',t:'Наклонить голову к плечу',F1:{nt:25},ecc:1,hs:'o',cam:{...CN,az:-.15},txt:'Голову вбок ведёт сила тяжести: её держат и тормозят мышцы противоположной стороны шеи, они же растягиваются.'},
  {id:'a_nrot',fm:'nk_rot',g:G[3],n:'Поворот головы',t:'Повернуть голову в сторону',F1:{ny:65},hs:'s',cam:{...CN,az:.1}},
  {id:'a_tflex',fm:'tr_ext',g:G[4],n:'Сгибание корпуса',t:'Наклониться вперёд, округляя спину',F1:{fwd:45},both:1,ecc:1,add:[['hp_hinge','b',.35]],cam:{...CT,loc:[0,.95,.25],r:.62,az:2.0},txt:'Корпус вперёд ведёт сила тяжести: разгибатели спины растягиваются и тормозят наклон.'},
  {id:'a_hinge',fm:'hp_hinge',g:G[4],n:'Наклон от бёдер',t:'Наклониться вперёд с прямой спиной',F1:{hg:80},both:1,ecc:1,add:[['tr_ext','b',.85]],cam:{...CT,loc:[0,.9,.3],r:.72,az:2.0},txt:'Наклон идёт в тазобедренных суставах: ягодичные и задняя группа бедра растягиваются и тормозят движение, разгибатели спины держат её прямой.'},
  {id:'a_text',fm:'tr_flex',g:G[4],n:'Разгибание корпуса',t:'Прогнуться назад стоя',F1:{fwd:-25},both:1,ecc:1,cam:{...CT,az:.9},txt:'Движение начинают разгибатели спины, дальше корпус назад тянет сила тяжести: его тормозят мышцы живота, они при этом растягиваются.'},
  {id:'a_tside',fm:'tr_side',g:G[4],n:'Наклон корпуса вбок',t:'Наклониться в сторону',F1:{lean:-22},ecc:1,hs:'o',cam:CTF,txt:'Корпус вбок ведёт сила тяжести: его держат и тормозят мышцы противоположной стороны, они же растягиваются.'},
  {id:'a_trot',fm:'tr_rot',g:G[4],n:'Поворот корпуса',t:'Повернуть корпус в сторону',F1:{tw:33},cam:CTF},
  {id:'a_pant',fm:'pv_ant',g:G[4],n:'Наклон таза вперёд',t:'Увеличить прогиб в пояснице',F1:{pt:18},both:1,cam:{...CT,loc:[0,.95,.05],r:.6,rh:.65}},
  {id:'a_ppost',fm:'pv_post',g:G[4],n:'Наклон таза назад',t:'Подкрутить таз и уплощить поясницу',F1:{pt:-18},both:1,cam:{...CT,loc:[0,.95,.05],r:.6,rh:.65}},
  {id:'a_hflex',fm:'hp_flex',g:G[5],n:'Сгибание бедра',t:'Поднять колено вперёд',F1:{hip:95,knee:95},grav:1,add:ST,cam:CL},
  {id:'a_hext',fm:'hp_ext',g:G[5],n:'Разгибание бедра',t:'Отвести прямую ногу назад',F1:{hip:-20},grav:1,add:ST,cam:{...CLB,az:2.1}},
  {id:'a_habdh',fm:'hp_abd',g:G[5],n:'Отведение бедра',t:'Отвести ногу в сторону',F1:{hab:42},grav:1,add:ST,cam:CLB},
  {id:'a_haddh',fm:'hp_add',g:G[5],n:'Приведение бедра',t:'Завести ногу перед опорной',F0:{hip:18},F1:{hip:18,hab:-22},grav:1,add:ST,base:{ilio:'T.35',rf:'T.3'},cam:CLF},
  {id:'a_her',fm:'hp_er',g:G[5],n:'Наружная ротация бедра',t:'Сидя повернуть бедро наружу: стопа идёт внутрь',sit:1,F0:{hab:22},F1:{hab:22,hro:28},grav:1,hide:/gluteus maximus$/i,cam:{loc:[0,.72,.1],r:.6,rh:.7,az:2.35,pol:1.35},t0:'Исходное положение сидя. Большая ягодичная скрыта, чтобы были видны глубокие вращатели бедра.'},
  {id:'a_hir',fm:'hp_ir',g:G[5],n:'Внутренняя ротация бедра',t:'Сидя повернуть бедро внутрь: стопа идёт наружу',sit:1,F1:{hro:-35},grav:1,hide:/gluteus maximus$/i,cam:{loc:[0,.72,.1],r:.6,rh:.7,az:2.35,pol:1.35},t0:'Исходное положение сидя. Большая ягодичная скрыта, чтобы были видны глубокие вращатели бедра.'},
  {id:'a_one',fm:'st_leg',g:G[5],n:'Опора на одну ногу',t:'Перенести вес на одну ногу',F1:{hip:35,knee:45},add:[['hp_flex','s',.5]],cam:{...CLB,az:2.9}},
  {id:'a_kext',fm:'kn_ext',g:G[6],n:'Разгибание колена',t:'Сидя выпрямить ногу в колене',sit:1,F1:{knee:-82},grav:1,cam:CS},
  {id:'a_kflex',fm:'kn_flex',g:G[6],n:'Сгибание колена',t:'Стоя согнуть ногу, пятка к ягодице',F1:{knee:110},grav:1,add:ST,cam:{...CK,loc:[0,.6,0],r:.8,rh:.85,az:2.0}},
  {id:'a_adf',fm:'an_df',g:G[6],n:'Тыльное сгибание стопы',t:'Потянуть носок на себя',sit:1,F0:{knee:-45},F1:{knee:-45,ank:-22},grav:1,base:{quad:'T.5',rf:'T.4'},cam:CK},
  {id:'a_apf',fm:'an_pf',g:G[6],n:'Подошвенное сгибание стопы',t:'Потянуть носок от себя',sit:1,F0:{knee:-45},F1:{knee:-45,ank:38},base:{quad:'T.5',rf:'T.4'},cam:CK},
  {id:'a_brc',fm:'br_chest',g:G[7],n:'Вдох грудью',t:'Глубоко вдохнуть грудью',F1:{br:85},both:1,hide:/pectoralis major$/,cam:CB,t0:'Исходное положение. Большая грудная скрыта, чтобы были видны межрёберные и малая грудная.'},
  {id:'a_brb',fm:'br_belly',g:G[7],n:'Вдох животом',t:'Вдохнуть животом',F1:{bb:60},both:1,cam:CB},
  {id:'a_bro',fm:'br_out',g:G[7],n:'Усиленный выдох',t:'Резко и полностью выдохнуть',F1:{br:-34,bb:-35},both:1,cam:CB}];
 for(let i=SCN.length-1;i>=0;i--)if(SCN[i].g==='Азбука движений')SCN.splice(i,1);
 const at=SCN.findIndex(s=>s.kind==='free');SCN.splice(at<0?SCN.length:at,0,...L.map(abMake))}
/* лист азбуки: мышцы по уровням напряжения, антагонисты, подмены */
function abcSheet(el,srcLine){const sc=SCN[mv.sc],m=FMV[sc.abc]||{},V=curVar(),pi=Math.max(0,mv.phase[0]),ph=V.ph[pi]||V.ph[0],sd=V.both?0:mv.side;$('mvSheetT').textContent=sc.n+': '+ph[0].toLowerCase();
  el('p','cap',sc.t+' · '+(V.both?'обе стороны':(mv.side===2?'правая':'левая')+' сторона')+'. '+(sc.abc?'Уровень – распределение работы между мышцами в этом движении без груза, не процент от силы.':(sc.sideNote==null?'Сторона опоры или груза – выбранная. ':sc.sideNote)+'Уровень – условная оценка по позе, не процент от силы.'));el('p','',ph[3]);
  const row=(k,sub)=>{const b=el('button','mvrow');b.type='button';const t=document.createElement('span');t.textContent=MK[k].n;const s=document.createElement('small');s.textContent=sub;b.append(t,s);b.addEventListener('click',()=>{$('mvSheet').hidden=true;const ids=mkParts(k,sd);if(ids.length){isolated=false;selectSet(ids,ids[0],MK[k].n);$('cFact').textContent=moveNote(ids[0])}})};
  const L0=Object.keys(ph[2]).map(k=>[k,lvEnd(V,mv.v,pi,k)]).sort((a,b)=>b[1]-a[1]),RN={A:'создаёт движение',S:'помогает',T:'удерживает положение',C:'тормозит движение, удлиняясь'},
   X0=Object.entries(ph[5]||{}).filter(a=>a[1]>=.15).sort((a,b)=>b[1]-a[1]),AL=sc.armLab&&!V.both?sc.armLab:null,isO=k=>/_o$/.test(k);
  /* сцены с двумя руками в разных ролях (тест Эпли): отдельный список для каждой руки и кнопка «выделить на модели» */
  const AK=k=>/^(trap|lev|rhom|serr|del|supra|infra|tmin|tmaj|subsc|pecMaj|pecMin|lat|cbr|bic|brach|tri|wext|wflex)/.test(k),
   grp=AL?[[AL[0]+' – '+(mv.side===2?'правая':'левая'),k=>AK(k)&&!isO(k)],[AL[1]+' – '+(mv.side===2?'левая':'правая'),k=>AK(k)&&isO(k)],['Корпус',k=>!AK(k),1]]:[[null,()=>true]];
  for(const G of grp){const L=L0.filter(a=>G[1](a[0])),X=X0.filter(a=>G[1](a[0]));
   if(G[2]&&!L0.some(a=>G[1](a[0]))&&!X0.some(a=>G[1](a[0])))continue;
   if(G[0]){el('h2','mvh2',G[0]);const ks=[...new Set([...L,...X].map(a=>a[0]))],ids=[...new Set(ks.flatMap(k=>mkParts(k,sd)))];
    if(ids.length){const b=el('button','mvarm',G[2]?'Выделить на модели':'Выделить мышцы этой руки на модели');b.type='button';b.addEventListener('click',()=>{$('mvSheet').hidden=true;isolated=false;selectSet(ids,ids[0],G[0])})}}
   const row2=(k,sub)=>{if(!G[0]||G[2])return row(k,sub);const n0=MK[k].n;MK[k].n=n0.replace(/ – другая сторона$/,'');try{row(k,sub)}finally{MK[k].n=n0}};
   for(const g of[[.8,9,'Напряжение максимальное',1],[.55,.8,'Напряжение высокое',.7],[.3,.55,'Напряжение умеренное',.45],[0,.3,'Напряжение низкое',.2]]){const ks=L.filter(a=>a[1]>=g[0]&&a[1]<g[1]);if(!ks.length)continue;const h=el('h3','mvh',g[2]);h.style.setProperty('--c','rgb('+heat(g[3]).map(Math.round).join(',')+')');ks.forEach(a=>row2(a[0],RN[ph[2][a[0]]]+(ph[5]&&ph[5][a[0]]>=.15?' · работает в удлинённом положении':'')))}
   if(!L.length)el('p','cap',G[0]?'Заметной работы мышц этой руки нет.':'В этой фазе заметной работы мышц нет.');
   if(X.length){const h=el('h3','mvh',G[0]?'Растянуты':'Растянуты – антагонисты и соседние мышцы');h.style.setProperty('--c','rgb('+strCol(.6).map(Math.round).join(',')+')');X.forEach(a=>row2(a[0],'растянута '+stName(a[1])+(ph[2][a[0]]?' · при этом работает':'')))}}
  if(X0.length)el('p','cap','Степень растяжения – оценка по положению сустава в конце движения. Если растянутая мышца укорочена или болезненна, она может ограничивать это движение – это версия для проверки, не вывод.');
  if(m.comp)el('p','cap','Чем обычно подменяют (версия для проверки, не вывод): '+m.comp);
  el('p','cap','Остальные мышцы приглушённо-красные: их участие в этом движении минимально или не описано.');if(sc.src.length)srcLine(sc.src)}
/* ===== Вторая рука в сидячих сценах: варианты положения. Поза второй руки подгоняется под опору для каждого варианта сцены;
   если вариант наклоняет корпус, рабочая рука подгоняется заново, чтобы кисть осталась на своём месте ===== */
const OLAB={desk:'на столе',lap:'на бедре',phone:'телефон у уха',head:'подпирает голову',elbow:'опора на локоть',two:'тоже держит телефон',cup:'поддерживает локоть',low:'внизу руля'},
 OTXT={desk:'',lap:'',phone:' Вторая рука держит телефон у уха – её плечо в статике.',head:' Вторая рука подпирает голову – вес уходит в локоть.',elbow:' Корпус опирается на локоть второй руки.',two:' Телефон держат обе руки.',cup:' Вторая рука поддерживает локоть.',low:' Вторая рука лежит внизу руля.'},
 OT0={desk:'Модель сидит: рабочая рука на бедре, вторая лежит на столе.',phone:'Вторая рука держит телефон у уха: дельтовидная, сгибатели локтя и верхняя часть трапециевидной этой стороны работают в статике всё время разговора.',head:'Вторая рука подпирает голову: вес головы и часть веса корпуса уходят в локоть, надплечье этой стороны выталкивается вверх, шея наклонена. Это версия по позе, измерений нет.',elbow:'Корпус опирается на локоть второй руки: вес уходит в локоть, надплечье этой стороны выталкивается вверх, корпус наклонён вбок. Это версия по позе, измерений нет.',low:'Водитель сидит: рабочая рука на бедре, вторая лежит на нижней части руля.'},
 /* мышцы второй стороны: удерживают положение. Уровень задан так, чтобы после поправки сцены он был низким или умеренным */
 OROL={phone:{bic:.6,brach:.6,delA:.55,delM:.55,supra:.55,trapU:.6,wflex:.4,infra:.35,tmin:.35,subsc:.35},head:{serr:.6,trapL:.5,pecMin:.5,lat:.4,tri:.3,wflex:.3},elbow:{serr:.7,trapL:.6,pecMin:.6,lat:.5,tri:.35,delA:.3},cup:{bic:.6,brach:.6,delA:.35,wflex:.35},low:{wflex:.4,bic:.35,delA:.3}},
 OBODY={head:{fwd:10,lean:6,nt:-10,nf:4},elbow:{fwd:9,lean:9}},
 OARM={desk:{modes:['desk','lap','phone','head','elbow'],def:'desk',ok:V=>!V.both&&!V.nodesk},phone:{modes:['lap','two','cup'],def:'lap',ok:V=>!V.both},drive:{modes:['lap','low'],def:'lap',ok:V=>!V.both&&!V.door}};
function oMode(sc){const A=OARM[sc.id];if(!A)return null;const m=(mv.oA||(mv.oA={}))[sc.id];return A.modes.includes(m)?m:A.def}
function oArmNext(){const sc=SCN[mv.sc],A=OARM[sc.id];if(!A)return;const m=oMode(sc);mv.oA[sc.id]=A.modes[(A.modes.indexOf(m)+1)%A.modes.length];oArmRoles(sc);mvRefresh()}
/* роли мышц второй стороны записываются в фазы сцены и убираются при смене варианта */
function oArmRoles(sc){const A=OARM[sc.id],m=oMode(sc);sc.vars.forEach(V=>{if(!V.K||!A.ok(V))return;(V._oK||[]).forEach(a=>{delete V.ph[a[0]][2][a[1]];delete V.ph[a[0]][4][a[1]]});V._oK=[];
    let R=OROL[m];if(m==='two'){R={};const w=V.ph[2]||V.ph[1];for(const k in w[2])if(!MK[k].both&&!MK[k].opp&&!MK[k].alt)R[k]=w[4][k]}
    if(!R)return;const dyn=m==='two'||m==='cup';V.ph.forEach((p,i)=>{if(dyn&&(i===0||i===V.ph.length-1))return;for(const k in R){const o=MKO(k);if(p[2][o])continue;p[2][o]='T';p[4][o]=R[k];V._oK.push([i,o])}})})}
function oArmPrep(c,S){const sc=c.sc,A=OARM[sc.id],sd=mv.side,ot=3-sd,so=-c.sg,E=c.eyeR,R=M.rig[sd],arm=B=>{const O={};for(const k of ARMK)O[k]=k in B?B[k]:(k==='pr'?PR0:0);return O},
    body=B=>{S.bones.forEach(m=>m.identity());S.pr.set(0,0);bodyState(S,B)},rc=(O,t,k,b,p)=>reach(ot,O,t,S,k,b,p);
  sc.vars.forEach(V=>{if(!V.K||!A.ok(V))return;const W=workPose(V),R0=V.K[0][1],dy=V.dy||0,D=V._oM={};
    /* кисть и локоть рабочей руки в рабочей позе – опора для вариантов «вместе» и «поддерживает локоть» */
    body(W);setPose(sd,W,S.bones,S.pr,S.hd);const hS=posePoint(sd,5,R.hand,S),eS=posePoint(sd,3,R.el,S);
    for(const m of A.modes){if(m==='lap')continue;const B=OBODY[m]||null,add=P=>{if(!B)return P;const Q={...P};for(const k in B)Q[k]=(Q[k]||0)+B[k];return Q},
        fit=P=>{const Q=add(P);body(Q);let O;
          if(m==='desk'){O=arm(W);const t=new THREE.Vector3(-c.H0.x*.92,c.H0.y-.012+dy,c.H0.z+.02);rc(O,t,['el','fx']);rc(O,t,['el','fx','pl'])}
          else if(m==='phone'){O=arm(E_HAND);const ear=neckPoint([so*.074,E[1]-.012,E[2]-.088],S),t=ear.add(_v.set(so*.045,-.03,.035));rc(O,t,['fx','ir','pl']);rc(O,t,['el','fx','ir','pl'])}
          else if(m==='head'){O=arm({ce:8,su:8,el:40,pl:62,fx:126,pr:70,ir:18,wf:-25,fc:35});const el=new THREE.Vector3(so*.2,c.deskY+dy+.035,c.deskZ+.1),jaw=neckPoint([so*.062,E[1]-.1,E[2]-.03],S);for(let i=0;i<3;i++){rc(O,el,['el','pl','ce'],3,'el');rc(O,jaw,['fx','ir'])}}
          else if(m==='elbow'){O=arm({ce:12,su:6,el:44,pl:78,fx:96,pr:150,ir:32});const el=new THREE.Vector3(so*.225,c.deskY+dy+.032,c.deskZ+.07),h=new THREE.Vector3(so*.07,c.deskY+dy+.05,c.deskZ+.27);for(let i=0;i<3;i++){rc(O,el,['el','pl','ce'],3,'el');rc(O,h,['fx','ir'])}}
          else if(m==='two'){O=arm(W);const t=new THREE.Vector3(-hS.x,hS.y,hS.z);rc(O,t,['el','fx','pl']);rc(O,t,['el','fx','pl','ir'])}
          else if(m==='cup'){O=arm({ce:0,su:0,el:20,pl:118,fx:94,pr:165,ir:38,fc:30});const t=new THREE.Vector3(eS.x-so*.01,eS.y-.04,eS.z+.01);rc(O,t,['el','pl','fx']);rc(O,t,['el','pl','fx','ir'])}
          else if(m==='low'){O=arm(W);O.fc=40;const p=c.rim(150,0),t=new THREE.Vector3(-p.x,p.y,p.z);rc(O,t,['el','fx','pl']);rc(O,t,['el','fx','pl','ir'])}
          return O};
      const d=D[m]={o:[fit(R0),fit(W)],f:[R0.fwd||0,W.fwd||0],B,dyn:m==='two'||m==='cup',dR:null,dW:null};
      /* корпус наклонён – рабочая рука подгоняется заново и в покое, и в работе */
      if(B){const Rs=arm(R0),Ws=arm(W);body(add(R0));if(c.lapT)reach(sd,Rs,c.lapT,S,['el','fx']);body(add(W));/* поправка малая: меняются только подъём плеча и локоть, чтобы рука не перескочила в другую позу */(V.solve||[]).forEach(s=>reach(sd,Ws,s.t(c),S,s.p==='el'?s.k:s.k.filter(k=>k==='el'||k==='fx'),s.b,s.p));d.dR={};d.dW={};for(const k of ARMK){d.dR[k]=Rs[k]-(k in R0?R0[k]:(k==='pr'?PR0:0));d.dW[k]=Ws[k]-(k in W?W[k]:(k==='pr'?PR0:0))}}}
    if(!V._oH){V._oH=1;V.K.forEach((q,i)=>{const h0=q[2],nx=V.K[Math.min(i+1,V.K.length-1)];q[2]=(P,e)=>{if(h0)h0(P,e);const m=oMode(sc),d=V._oM&&V._oM[m];if(!d)return;const Wp=workPose(V),ta=q[1]===Wp?1:0,tb=nx[1]===Wp?1:0,ts=ta+(tb-ta)*e;
          if(d.dyn){for(const k of ARMK)P.o[k]+=(d.o[1][k]-P.o[k])*ts}
          else{const f=d.f,t=f[1]!==f[0]?Math.max(0,Math.min(1,((P.fwd||0)-f[0])/(f[1]-f[0]))):1;for(const k of ARMK)P.o[k]=d.o[0][k]+(d.o[1][k]-d.o[0][k])*t}
          if(d.B){for(const k in d.B)P[k]=(P[k]||0)+d.B[k];for(const k of ARMK)P[k]+=d.dR[k]*(1-ts)+d.dW[k]*ts}}});
      const p0=V.ph[0],t0=p0[3];Object.defineProperty(p0,3,{get(){return OT0[oMode(sc)]||t0}});
      const wi=V.ph.length>2?V.ph.length-2:V.ph.length-1,pw=V.ph[wi],tw=pw[3];Object.defineProperty(pw,3,{get(){return tw+(OTXT[oMode(sc)]||'')}})}});
  oArmRoles(sc)}
/* ===== Плечи на разной высоте: позы, в которых одно плечо стоит выше, ниже или впереди другого.
   Выбранная сторона – рабочая: на ней опора, груз или инструмент. Позы собраны из ползунков конструктора, вторая рука задаётся отдельно. ===== */
const S_AS0=SRC.length;SRC.push(
 {t:'J Hum Kinet, 2015. Сумка с грузом 10 % веса тела: рюкзак на двух лямках, на одной лямке, сумка на плече. При одной лямке активность трапециевидной на стороне лямки была выше, чем на другой стороне.',u:'https://doi.org/10.1515/hukin-2015-0005',chk:'сверено по резюме публикации'},
 {t:'Pascoe и соавт., 1997. Рюкзак на одной лямке: плечо под лямкой поднято, корпус отклонён вбок.',u:'https://ojs.ub.uni-konstanz.de/cpa/article/view/805/714',chk:'по ссылке в другой публикации, первоисточник не сверял'},
 {t:'Oyama и соавт., 2008, J Athl Train. Положение лопатки в покое у здоровых спортсменов (бейсбол, волейбол, теннис): на стороне ведущей руки лопатка сильнее развёрнута внутрь и наклонена вперёд.',u:'https://chs.uky.edu/sites/default/files/2023-12/Oyama_2008_JAT_Asymmetric%20resting%20scapular%20posture%20in%20healthy%20overhead%20athletes%281%29.pdf',chk:'сверено по резюме публикации'},
 {t:'Cook, Kothiyal, 1998, Appl Ergon 29(6):439–443. Положение мыши относительно клавиатуры, 10 человек: когда мышь ближе к середине, активность передней и средней частей дельтовидной ниже; у трапециевидной различий не нашли.',u:'https://pubmed.ncbi.nlm.nih.gov/9796789/',chk:'сверено по резюме публикации'},
 {t:'Scand J Work Environ Health, 1998;24(1):62–73. Работа с мышью: опора под руку заметно снижала нагрузку на мышцы шеи и плеча; при мыши сбоку от клавиатуры невысокие и узкоплечие операторы сильнее отводили плечо.',u:'https://www.sjweh.fi/article/279',chk:'сверено по резюме публикации'},
 {t:'Сумка на одном плече и рюкзак при ходьбе: с сумкой активность верхней трапециевидной и разгибателей спины с обеих сторон была выше, чем с рюкзаком.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4273062',chk:'сверено по резюме публикации'});
const S_HAR=S_AS0,S_PAS=S_AS0+1,S_OYA=S_AS0+2,S_COO=S_AS0+3,S_KAR=S_AS0+4,S_BAG=S_AS0+5,AS_G='Плечи на разной высоте',
 AS_LIM='Разница в высоте плеч у здоровых людей встречается часто и сама по себе не диагноз. Позы здесь – типичные ситуации, в которых одно плечо подолгу стоит выше, ниже или впереди другого. Там, где нет номера источника, роли мышц – версия по позе, а не измерение. Связь таких поз с болью атлас не оценивает. Если плечи разной высоты из-за строения – сколиоза, разной длины ног, старого перелома ключицы – массаж положение не исправит, нужен врач.',
 AS_Q=[{q:'В какой позе вы проводите больше всего времени? Какая рука при этом работает, а какая на опоре?',f:'Подолгу в позе с опорой или грузом на одной стороне'},{q:'С какой стороны вы носите сумку, держите телефон, опираетесь на подлокотник? Меняете сторону?',f:'Всегда нагружает одну и ту же сторону'},{q:'Когда вы заметили, что плечи разной высоты? Это появилось постепенно или после травмы?',f:'Разная высота плеч появилась недавно или после травмы'}],
 AS_ARM={el:8,pl:85,fx:62,pr:150,ir:12};
function asPose(F,Fo,car){const G={...FR_Z,...F},P=freePoseOf(G,2);if(Fo&&!G.both){const H={...FR_Z,sit:G.sit,fwd:G.fwd,lean:G.lean,hg:G.hg,tw:G.tw,...Fo,_del:0},B=frArm(H,1,H.el||0,H.pl,-1);P.o={ce:H.ce,cp:H.cp,su:B.su,el:B.el-B.su,pl:B.pl,ir:H.ir,fx:H.fx,pr:H.pr,wf:H.wf,wd:H.wd,fc:H.fc}}
  if(car){P.hip=P.hipO=76;P.knee=P.kneeO=42}return P}
function asVar(e,sc){const sit=!!sc.seat,R0=asPose({sit,...(sit?AS_ARM:{}),both:sit},null,sc.seat===2),W=asPose({sit,...e.F},e.Fo,sc.seat===2),both=!!(e.F&&e.F.both),
    map=(o,scale)=>{const m={};for(const side of['sel','oth','mid'])for(const kk in(o&&o[side])||{}){const v=o[side][kk],w=typeof v==='number'?v:(v.length>1?+v.slice(1):.45),r=typeof v==='number'?null:v[0];for(const k of abKeys(kk,side==='sel'?'s':side==='oth'?'o':'b',both))m[k]=r?r+Math.max(.1,Math.min(1,w*(scale||1))).toFixed(2):Math.min(1,w)}return m};
  /* подпись над моделью короткая; полный текст и «что проверить» – в листе «Мышцы по ролям» */const cap=e.txt.split(/(?<=[.!?])\s/)[0]+(e.chk?' Подробности и что проверить – в «Мышцах по ролям».':'');
  return{n:e.n,both,K:hold(R0,W),solve:e.solve,cam:e.cam,asProp:e.prop,asO:e.oT,ph:[['Исходное положение',.12,{},sit?'Модель сидит, руки на бёдрах.':'Модель стоит, руки опущены.',null,{}],['Переход в позу',.38,map(e.r,.7),e.txt,null,map(e.x),cap],['Поза',1,map(e.r),e.txt+(e.chk?' Что проверить: '+e.chk:''),null,map(e.x),cap]]}}
function asMake(sc){const o={id:sc.id,stx:1,g:sc.g||AS_G,n:sc.n,t:sc.t,dur:6,ld:.62,src:(sc.src||[]).filter(n=>n>=0),q:sc.q||AS_Q,lim:sc.g?sc.lim:AS_LIM+(sc.lim?' '+sc.lim:''),sideNote:sc.sideNote,cam:sc.cam,seat:sc.seat||0,pf:asProps,asPrep:sc.seat===2?asCarPrep:null};o.vars=sc.vars.map(e=>asVar(e,sc));return o}
/* авто: вторая рука держит руль */
function asCarPrep(c,S){const sc=c.sc,ot=3-mv.side;sc.vars.forEach(V=>{const W=workPose(V);if(!W.o||V.both)return;S.bones.forEach(m=>m.identity());S.pr.set(0,0);bodyState(S,W);const p=c.rim(62,0),t=new THREE.Vector3(-p.x,p.y,p.z);reach(ot,W.o,t,S,['el','fx','pl']);reach(ot,W.o,t,S,['el','fx','pl','ir'])})}
/* опоры и предметы рисуются по рабочей позе, чтобы они не ездили вместе с рукой */
let _asT=null;
function asProps(S,c,show,V){const sd=mv.side,R=M.rig[sd],ot=3-sd,k=mv.sc+'|'+S.vi+'|'+sd;if(!V._pp||V._pp.k!==k){const T=_asT||(_asT=mkSt());applyPose(T,workPose(V),V);const W=p=>p.applyMatrix4(T.root);
      V._pp={k,h:W(posePoint(sd,5,R.hand,T)),e:W(posePoint(sd,3,R.el,T)),w:W(posePoint(sd,4,R.wr,T)),ho:W(posePoint(ot,5,M.rig[ot].hand,T)),ac:W(posePoint(sd,2,R.gh,T))}}
  const q=V._pp,p=V.asProp,sg=c.sg;if(!p)return;
  if(p.desk){const y=Math.min(q.h.y,q.w.y)-.04+(p.deskDy||0),z0=R.gh[2]+.17,z1=q.h.z+.3;show('desk',0,y,(z0+z1)/2).scale.set(1.0,.022,z1-z0)}
  if(p.rest)show('sill',q.e.x+sg*(p.rest===2?.03:0),q.e.y-.05,q.e.z+.08).scale.set(.09,.04,p.rest===2?.5:.34);
  if(p.wheel)show('wheel',c.wheelC.x,c.wheelC.y,c.wheelC.z);
  if(p.pack)show('pack',p.pack===2?0:sg*.07,q.ac.y-.24,R.gh[2]-.2).scale.set(.3,.42,.14);
  if(p.bag)show('bagA',q.h.x,q.h.y-.19,q.h.z).scale.set(.12,.3,.3);
  if(p.cane){const fy=M.min[1],L=q.h.y-fy,m=show('stick',q.h.x,fy+L/2+.02,q.h.z+.01);m.scale.y=L+.06;m.rotation.set(0,0,0);m.quaternion.identity()}
  if(p.tray)show('wA',q.h.x,q.h.y+.03,q.h.z).scale.set(.3,.012,.3)}
{const UP={trapU:'T.8',lev:'T.7'},mk=asMake,CS={y:-.22,z:.18,r:.62,rh:.5,az:.35},CSB={y:-.22,z:.1,r:.62,rh:.5,az:2.85},CF={loc:[0,1.2,.05],r:.5,rh:.6,az:.15,pol:1.42},CFB={loc:[0,1.2,0],r:.5,rh:.6,az:3.0,pol:1.42},CW={loc:[0,.95,.05],r:.55,rh:.98,az:.25,pol:1.42},
   WH={el:52,pl:95,fx:38,pr:120,fc:58,ce:3},LP={...AS_ARM},HYP=' Это версия по позе: измерений активности мышц для неё в сверенных источниках нет.';
 const L=[
  mk({id:'as_check',n:'Осмотр: как сравнить плечи',t:'Сравнить высоту плеч у клиента стоя',cam:CFB,
    lim:'Порядок осмотра. 1. Клиент стоит босиком, руки свободно опущены; смотреть сзади и спереди. 2. Сравнить парные ориентиры: надплечья, нижние углы лопаток, ключицы, мочки ушей, треугольники талии, гребни таза. 3. Посадить клиента: если сидя плечи выравниваются, причину ищут ниже – таз, длина ног, стопы. 4. Попросить наклониться вперёд с опущенными руками и посмотреть вдоль спины: если одна сторона грудной клетки или поясницы выше другой, это признак искривления позвоночника. 5. Спросить про ведущую руку, спорт, работу, сумку, сон. Когда направить к врачу: валик на одной стороне при наклоне вперёд; асимметрия у ребёнка или подростка, особенно если она растёт; плечи стали разными после травмы; появились ночная боль, онемение или слабость руки; лопатка отстаёт от грудной клетки «крылом»; асимметрия возникла внезапно.',
    q:[{q:'Какая рука ведущая? Занимаетесь ли вы спортом на одну сторону – теннис, метания, гольф?',f:'Ведущая рука и односторонний спорт'},{q:'Были ли переломы ключицы, травмы плеча, операции? Ставили ли сколиоз?',f:'Травма плеча или ключицы, сколиоз в анамнезе'},...AS_Q],src:[S_OYA],
    vars:[{n:'Плечи на одной высоте',F:{},r:{},x:{},txt:'Ориентир для сравнения: надплечья, ключицы и нижние углы лопаток на одной высоте. В жизни небольшая разница встречается и у здоровых людей.'},
      {n:'Одно надплечье выше',F:{ce:13,cp:3,nt:-4},Fo:{ce:-3},r:{sel:{...UP,rhom:'T.4'},oth:{}},x:{sel:{trapL:.6,pecMin:.35,lat:.3},oth:{trapU:.45,lev:.4}},txt:'Надплечье приподнято: на этой стороне верхняя часть трапециевидной и мышца, поднимающая лопатку, укорочены и напряжены, нижняя часть трапециевидной растянута. На другой стороне те же подниматели растянуты.',chk:'опускается ли надплечье, если клиент расслабит руку на опоре; одинаково ли оно стоит сидя и стоя.'},
      {n:'Плечо вынесено вперёд',F:{cp:13,ir:14,ce:2},r:{sel:{pecMin:'T.6',serr:'T.5',pecMaj:'T.4'}},x:{sel:{rhom:.7,trapM:.65,trapL:.4,infra:.3}},txt:'Плечо вынесено вперёд, лопатка отошла от позвоночника: малая грудная и передняя зубчатая укорочены, ромбовидные и средняя часть трапециевидной растянуты. У спортсменов односторонних видов на стороне ведущей руки лопатка в покое чаще наклонена вперёд и развёрнута внутрь – это описано и у здоровых ['+S_OYA+'].',chk:'ложится ли плечо на стол, когда клиент лежит на спине; есть ли односторонний спорт или работа.'},
      {n:'Корпус наклонён вбок',F:{lean:9,nt:7},Fo:{},r:{sel:{ql:'T.6',obl:'T.5',erL:'T.4'}},x:{sel:{ql:.6,obl:.5,lat:.4}},txt:'Плечи разной высоты из-за наклона корпуса: надплечья относительно грудной клетки стоят ровно, но вся грудная клетка наклонена. Наклон удерживают мышцы выпуклой стороны поясницы, они же растянуты. Причину ищут в пояснице, тазе, длине ног. При искривлении позвоночника массаж положение плеч не исправит.',chk:'выравниваются ли плечи сидя; есть ли валик на одной стороне при наклоне вперёд – тогда к врачу.'}]}),
  mk({id:'as_school',n:'Школьник за партой',t:'Писать за партой, вторая рука под партой',seat:1,cam:CS,src:[],
    vars:[{n:'Вторая рука под партой',F:{el:40,pl:66,fx:84,ir:20,pr:150,ce:11,cp:9,fwd:15,lean:-6,tw:7,nf:22,nt:6,fc:55},Fo:{...LP,ce:-3},prop:{desk:1},r:{sel:{trapU:'T.7',lev:'T.6',delA:'T.5',supra:'T.4',serr:'T.45',wflex:'T.6',wext:'T.35',brach:'T.3'},oth:{ql:'T.45',obl:'T.35'},mid:{nkExt:'T.7',erT:'T.5',erL:'T.5'}},x:{sel:{rhom:.55,trapM:.5},oth:{trapU:.45,lev:.4},mid:{nkExt:.5}},
        txt:'Пишущая рука лежит на парте, вторая опущена под парту. Корпус наклонён и повёрнут к пишущей руке: её надплечье приподнято и выдвинуто вперёд, второе плечо опущено, голова наклонена к тетради.'+HYP,chk:'лежит ли вторая рука на парте; не развёрнута ли тетрадь слишком сильно; хватает ли высоты стула.'},
      {n:'Парта слишком высокая',F:{el:44,pl:60,fx:96,ir:20,pr:150,ce:21,cp:5,fwd:8,nf:18,fc:55},Fo:{el:32,pl:68,fx:92,ir:22,pr:150,ce:12},prop:{desk:1},r:{sel:{trapU:'T.9',lev:'T.8',delM:'T.5',supra:'T.5',delA:'T.4',wflex:'T.6'},oth:{trapU:'T.6',lev:'T.5',delM:'T.35'},mid:{nkExt:'T.6',erT:'T.4'}},x:{sel:{trapL:.6,lat:.35},oth:{trapL:.35}},
        txt:'Столешница выше локтя: чтобы положить руки, ребёнок поднимает надплечья, пишущее – сильнее. Локти уходят в стороны.'+HYP,chk:'сидя с опущенными руками локоть должен быть на уровне столешницы или чуть ниже.'},
      {n:'Обе руки на парте',F:{el:30,pl:72,fx:86,ir:18,pr:150,ce:2,fwd:10,nf:20,both:true,fc:40},prop:{desk:1},r:{mid:{nkExt:'T.6',erT:'T.4',erL:'T.4',trapU:'T.3'}},x:{mid:{nkExt:.45}},txt:'Для сравнения: оба предплечья лежат на парте, надплечья на одной высоте. Нагрузка остаётся на разгибателях шеи – голова наклонена к тетради.'}]}),
  mk({id:'as_desk',n:'Стол: мышь сбоку, подлокотник',t:'Работать за столом с опорой или мышью на одной стороне',seat:1,cam:CS,src:[S_COO,S_KAR],
    vars:[{n:'Мышь далеко сбоку',F:{el:44,pl:34,fx:58,ir:4,pr:160,ce:8,fwd:6,nf:6},Fo:{el:22,pl:72,fx:76,ir:20,pr:150},prop:{desk:1},r:{sel:{delM:'T.7',delA:'T.6',supra:'T.55',trapU:'T.6',infra:'T.35',tmin:'T.35',wext:'T.5'},mid:{erL:'T.4',erT:'T.4'}},x:{sel:{lat:.3,tmaj:.3}},
        txt:'Мышь лежит далеко сбоку: плечо отведено и вынесено вперёд, рука на весу. Когда мышь ближе к середине, активность передней и средней частей дельтовидной ниже ['+S_COO+']; опора под руку заметно снижает нагрузку на шею и плечо ['+S_KAR+'].',chk:'где лежит мышь относительно плеча; есть ли опора под предплечье.'},
      {n:'Один подлокотник выше',F:{el:24,pl:28,fx:88,ir:10,pr:120,ce:18,lean:5},Fo:{...LP},prop:{rest:1},r:{sel:{trapU:'T.35',lev:'T.3',ql:'T.35',obl:'T.3'},mid:{erL:'T.4'}},x:{sel:{trapL:.6,lat:.4,pecMin:.35},oth:{}},
        txt:'Локоть лежит на высоком подлокотнике: опора выталкивает надплечье вверх. Подниматели лопатки при этом не работают, а подолгу стоят укороченными; нижняя часть трапециевидной и широчайшая растянуты.'+HYP,chk:'высоту подлокотника: локоть должен лежать без подъёма надплечья.'},
      {n:'Подлокотник низкий, наклон к нему',F:{el:14,pl:20,fx:80,pr:120,ce:0,lean:-11,nt:-8},Fo:{...LP},prop:{rest:1},r:{oth:{ql:'T.65',obl:'T.5',erL:'T.5'},sel:{scal:'T.4',trapU:'T.4',lev:'T.35'}},x:{oth:{ql:.6,obl:.55,lat:.4,trunk:.5},sel:{}},
        txt:'Подлокотник ниже локтя: чтобы опереться, корпус наклоняется вбок. Плечо на стороне опоры опускается, противоположная сторона корпуса растягивается и удерживает наклон, голова выравнивается обратным наклоном.'+HYP,chk:'сидит ли клиент ровно без опоры; одинакова ли высота подлокотников.'}]}),
  mk({id:'as_car',n:'Авто: подлокотник и дверь',t:'Вести машину с опорой локтя',seat:2,cam:{y:-.3,z:.26,r:.72,rh:.52,az:.5},src:[],
    vars:[{n:'Высокий подлокотник',F:{el:24,pl:26,fx:88,pr:120,ce:17,lean:6},Fo:{...WH},prop:{rest:1,wheel:1},r:{sel:{trapU:'T.35',lev:'T.3',ql:'T.35'},oth:{delA:'T.5',trapU:'T.45',bic:'T.3',wflex:'T.4'}},x:{sel:{trapL:.6,lat:.4,pecMin:.35}},
        txt:'Локоть лежит на высоком подлокотнике: опора выталкивает надплечье вверх, корпус отклоняется от неё. Руль держит вторая рука.'+HYP,chk:'высоту подлокотника и посадки; с какой стороны клиент опирается в долгой дороге.'},
      {n:'Низкий подлокотник',F:{el:12,pl:18,fx:78,pr:120,ce:0,lean:-11,nt:-8},Fo:{...WH},prop:{rest:1,wheel:1},r:{oth:{ql:'T.65',obl:'T.5',erL:'T.5',delA:'T.5',trapU:'T.5',wflex:'T.4'},sel:{scal:'T.4',trapU:'T.35'}},x:{oth:{ql:.6,obl:.55,lat:.4}},
        txt:'Подлокотник ниже локтя: водитель наклоняется к нему всем корпусом. Плечо на стороне опоры опущено, противоположная сторона корпуса растянута и держит наклон.'+HYP,chk:'сидит ли клиент за рулём с наклоном в одну сторону; меняет ли он опору.'},
      {n:'Локоть на двери',F:{el:72,pl:12,fx:76,pr:120,ce:10},Fo:{...WH},prop:{rest:2,wheel:1},r:{sel:{trapU:'T.6',lev:'T.5',delM:'T.4',supra:'T.4'},oth:{delA:'T.5',trapU:'T.45',wflex:'T.4'}},x:{sel:{lat:.5,tmaj:.45,pecMaj:.35,trapL:.4}},
        txt:'Локоть лежит на двери или на кромке окна: плечо отведено и приподнято на всё время поездки, широчайшая и большая круглая растянуты.'+HYP,chk:'сколько часов в день клиент ездит так; болит ли надплечье именно с этой стороны.'}]}),
  mk({id:'as_pack',n:'Рюкзак на одной лямке, чемодан',t:'Нести груз на одной стороне',cam:CFB,src:[S_HAR,S_PAS,S_BAG],
    vars:[{n:'Рюкзак на одной лямке',F:{ce:14,cp:2,lean:6,el:14,pl:70,fx:112,ir:28,pr:120,fc:70,nt:-4},Fo:{},prop:{pack:1},r:{sel:{trapU:'T.95',lev:'T.85',rhom:'T.45',wflex:'T.5',bic:'T.4'},oth:{ql:'T.6',erL:'T.6',obl:'T.45'}},x:{sel:{trapL:.4},oth:{}},
        txt:'Лямка на одном плече: это плечо поднято, чтобы лямка не съезжала, корпус отклонён в другую сторону ['+S_PAS+']. Активность трапециевидной на стороне лямки выше, чем на свободной ['+S_HAR+'].',chk:'на каком плече клиент носит рюкзак или сумку и меняет ли сторону.'},
      {n:'Чемодан или тяжёлая сумка в руке',F:{ce:-5,lean:8,el:3,pl:20,fc:95,nt:-5},Fo:{el:14,pl:10},prop:{bag:1},r:{sel:{trapU:'T1',lev:'T.9',wflex:'T1',supra:'T.6',delM:'T.5'},oth:{ql:'T.7',erL:'T.65',obl:'T.5',gmed:'T.4'}},x:{sel:{},oth:{}},
        txt:'Груз в одной руке тянет плечо вниз: верхняя часть трапециевидной и мышца, поднимающая лопатку, удерживают его в растянутом положении. Корпус отклоняется в другую сторону, его держат мышцы противоположной стороны поясницы.'+HYP,chk:'какой рукой клиент носит тяжёлое и как долго; меняет ли руку.'},
      {n:'Рюкзак на двух лямках',F:{fwd:5,both:true},prop:{pack:2},r:{mid:{trapU:'T.4',recAbd:'T.3',erL:'T.3'}},x:{},txt:'Для сравнения: груз на обоих плечах, надплечья на одной высоте, корпус слегка наклонён вперёд.'}]}),
  mk({id:'as_prof',n:'Профессии на одну сторону',t:'Работать с инструментом на одной стороне',cam:CF,src:[],
    vars:[{n:'Скрипач',F:{ce:14,cp:6,el:52,pl:78,fx:112,ir:-38,pr:12,fc:45,nt:13,ny:22,nf:6},Fo:{el:58,pl:52,fx:84,ir:24,pr:150,fc:50,ce:5},r:{sel:{trapU:'T.8',lev:'T.7',scal:'T.55',delA:'T.6',bic:'T.6',infra:'T.5',supra:'T.5',wflex:'T.6'},oth:{delM:'T.6',delA:'T.5',supra:'T.5',trapU:'T.5',wext:'T.5',scm:'T.45'}},x:{sel:{subsc:.5,pecMaj:.4},oth:{scal:.4,lev:.4}},
        txt:'Скрипка лежит на надплечье: оно приподнято, голова наклонена и повёрнута к инструменту, рука под грифом развёрнута наружу. Вторая рука со смычком держится на весу.'+HYP,chk:'сколько часов в день клиент играет; есть ли мостик или подбородник нужной высоты.'},
      {n:'Маляр: рука над головой',F:{el:152,pl:62,fx:28,ce:16,nf:-16,lean:4,fc:60},Fo:{},r:{sel:{delA:'T.9',delM:'T.7',supra:'T.7',serr:'T.7',trapU:'T.9',trapL:'T.6',infra:'T.45',tmin:'T.45',subsc:'T.45',wflex:'T.5'},mid:{nkExt:'T.5'}},x:{sel:{lat:.75,tmaj:.7,pecMaj:.4,tri:.4}},
        txt:'Рабочая рука подолгу над головой: надплечье поднято, лопатка развёрнута вверх, широчайшая и большая круглая растянуты. Вторая рука опущена.'+HYP,chk:'какой рукой клиент работает наверху и сколько часов; может ли он поднять руку без подъёма надплечья.'},
      {n:'Официант с подносом',F:{el:46,pl:42,fx:132,ir:-52,pr:8,wf:-55,ce:9,lean:5},Fo:{},prop:{tray:1},r:{sel:{bic:'T.8',brach:'T.7',delA:'T.7',delM:'T.6',infra:'T.5',supra:'T.5',wflex:'T.6',trapU:'T.7',lev:'T.5'},oth:{ql:'T.5',obl:'T.4',erL:'T.4'}},x:{sel:{subsc:.5,pecMaj:.45,wflex:.5}},
        txt:'Поднос на ладони у плеча: рука согнута и развёрнута наружу, надплечье приподнято, корпус отклонён от груза.'+HYP,chk:'на какой руке клиент носит поднос; болит ли запястье.'}]}),
  mk({id:'as_sport',n:'Спорт на одну сторону',t:'Ведущая рука в теннисе, метаниях, гольфе',cam:CFB,src:[S_OYA],
    vars:[{n:'Ведущее плечо в покое',F:{cp:10,ce:-4,ir:12},Fo:{},r:{sel:{pecMin:'T.5',serr:'T.35'}},x:{sel:{rhom:.6,trapM:.55,trapL:.45,infra:.35,tmin:.3},oth:{}},
        txt:'У здоровых спортсменов односторонних видов лопатка на стороне ведущей руки в покое сильнее наклонена вперёд и развёрнута внутрь, у теннисистов она ещё и дальше отстоит от позвоночника ['+S_OYA+']. Сама по себе такая разница не признак болезни. Здесь плечо показано слегка опущенным – это версия по позе.',chk:'какой вид спорта и сколько лет; есть ли боль или только разница в положении.'},
      {n:'Замах для удара или броска',F:{el:100,pl:-6,fx:96,ir:-60,ce:6,tw:-14,nt:0,fc:60},Fo:{el:40,pl:80,fx:40},cam:CF,r:{sel:{infra:'A',tmin:'A.85',delP:'S.6',delM:'T.7',supra:'T.6',trapM:'S.6',rhom:'S.55',serr:'T.5',trapU:'T.5'},mid:{obl:'S.5'}},x:{sel:{pecMaj:.85,subsc:.85,delA:.6,lat:.5,tmaj:.5}},
        txt:'Замах: плечо отведено и развёрнуто наружу до предела. Подостная и малая круглая работают, большая грудная, подлопаточная и передняя часть дельтовидной сильно растянуты – тысячи повторений и дают разницу между плечами.'+HYP,chk:'объём поворота плеча внутрь на ведущей стороне по сравнению с другой.'}]}),
  mk({id:'as_sofa',n:'Диван: опора на подлокотник',t:'Сидеть, опираясь на подлокотник дивана',seat:1,cam:CS,src:[],lim:'Сон на боку с рукой под подушкой показан в разделе «Сон».',
    vars:[{n:'Локоть на подлокотнике',F:{el:38,pl:8,fx:104,pr:120,ce:19,lean:-15,nt:-9,fwd:-4},Fo:{...LP},prop:{rest:1},r:{sel:{trapU:'T.3',lev:'T.3'},oth:{ql:'T.5',obl:'T.45'}},x:{oth:{ql:.7,obl:.6,lat:.5,trunk:.6},sel:{trapL:.55,lat:.3}},
        txt:'Корпус лежит на локте: надплечье этой стороны вытолкнуто вверх, противоположная сторона корпуса растянута. Мышцы почти не работают – тело висит на связках и на опоре, поэтому поза кажется отдыхом, но одна сторона подолгу укорочена, другая растянута.'+HYP,chk:'на какую сторону клиент обычно ложится на диване и сколько часов в день.'},
      {n:'Голова на руке',F:{el:42,pl:10,fx:138,ir:20,pr:60,wf:-30,ce:16,lean:-12,nt:16,fwd:-2,fc:30},Fo:{...LP},prop:{rest:1},solve:[{t:c=>c.ear.clone().add(_v.set(c.sg*.025,-.075,.045)),k:['fx','ir','pl']}],r:{sel:{trapU:'T.3',lev:'T.3'},oth:{ql:'T.45',obl:'T.4'}},x:{oth:{ql:.6,obl:.5,scal:.6,trapU:.55,lev:.5,scm:.4},sel:{trapL:.5}},
        txt:'Голова лежит на ладони, локоть на подлокотнике: шея наклонена к опоре, мышцы противоположной стороны шеи и корпуса растянуты.'+HYP,chk:'в какую сторону клиент наклоняет голову, когда смотрит телевизор или читает.'}]}),
  mk({id:'as_cane',n:'Трость или костыль',t:'Ходить с опорой на одну руку',cam:CW,src:[],
    vars:[{n:'Трость по росту',F:{el:10,pl:50,fx:22,pr:100,wf:-32,fc:85,ce:3,lean:-4},Fo:{},prop:{cane:1},r:{sel:{tri:'T.7',lat:'T.65',pecMaj:'T.45',trapL:'T.55',serr:'T.5',wflex:'T.8',wext:'T.5',delA:'T.35'},oth:{gmed:'T.4'}},x:{},
        txt:'Рука давит на трость: трёхглавая держит локоть, широчайшая и нижняя часть трапециевидной опускают плечо, кисть сжимает рукоять. Надплечья остаются на одной высоте.'+HYP,chk:'рукоять трости должна быть на уровне лучезапястного сустава опущенной руки.'},
      {n:'Трость слишком высокая',F:{el:18,pl:48,fx:52,pr:100,wf:-25,fc:85,ce:19,lean:5,nt:-5},Fo:{},prop:{cane:1},r:{sel:{trapU:'T.6',lev:'T.5',tri:'T.5',delA:'T.5',wflex:'T.8',bic:'T.3'},oth:{ql:'T.4'}},x:{sel:{trapL:.6,lat:.4}},
        txt:'Рукоять выше нужного: при каждом шаге опора выталкивает надплечье вверх, локоть сильно согнут. Через месяцы плечо со стороны трости стоит заметно выше.'+HYP,chk:'высоту трости или костыля; с какой стороны клиент её держит.'},
      {n:'Трость слишком низкая',F:{el:6,pl:40,fx:4,pr:100,wf:-30,fc:85,ce:-4,lean:-12,nt:-8},Fo:{},prop:{cane:1},r:{sel:{tri:'T.5',wflex:'T.8',scal:'T.35'},oth:{ql:'T.65',obl:'T.5',erL:'T.5'}},x:{oth:{ql:.6,obl:.5,lat:.4}},
        txt:'Рукоять ниже нужного: чтобы опереться, человек наклоняется к трости всем корпусом. Плечо на её стороне опущено, противоположная сторона корпуса растянута и держит наклон.'+HYP,chk:'высоту трости; наклоняется ли клиент к ней при ходьбе.'}]})];
 const at=SCN.findIndex(s=>/^Азбука/.test(s.g));SCN.splice(at<0?SCN.length:at,0,...L)}
/* ===== Готовые позы конструктора и раздел про осанку: кифоз, лордоз, сколиоз ===== */
const FPRE=[
 {g:'Стоя',n:'Стойка',F:{}},{g:'Стоя',n:'Руки в стороны',F:{both:true,el:90,pl:0}},{g:'Стоя',n:'Руки над головой',F:{both:true,el:165,pl:75}},{g:'Стоя',n:'Наклон вперёд с прямой спиной',F:{hg:70,both:true}},
 {g:'Стоя',n:'Присед',F:{legs:true,hip:78,knee:112,hg:40,both:true,el:80,pl:90}},{g:'Стоя',n:'На корточках',F:{legs:true,hip:112,knee:140,hg:22,fwd:12,nf:18,both:true,el:58,pl:90,fx:22}},{g:'Стоя',n:'Широкая стойка',F:{legs:true,hab:25,hro:15}},{g:'Стоя',n:'На носках',F:{legs:true,ank:35}},
 {g:'Руки за спиной',n:'Кисть на ягодице',F:{el:-25,pl:90,ir:35,fx:20}},{g:'Руки за спиной',n:'Кисть на крестце',F:{el:-35,pl:90,ir:50,fx:45}},{g:'Руки за спиной',n:'Кисть на пояснице (тест отрыва)',F:{el:-45,pl:90,ir:50,fx:70}},{g:'Руки за спиной',n:'Кисть к нижнему углу лопатки',F:{el:-45,pl:110,ir:65,fx:95}},{g:'Руки за спиной',n:'Кисть между лопаток',F:{el:-55,pl:110,ir:80,fx:120}},
 {g:'Руки за спиной',n:'Обе кисти на пояснице',F:{both:true,el:-55,pl:110,ir:50,fx:95}},{g:'Руки за спиной',n:'Замок за спиной',F:{both:true,el:-35,pl:80,ir:30,fx:30,fc:60}},{g:'Руки за спиной',n:'Прямые руки назад, грудь раскрыта',F:{both:true,el:-45,pl:90,ir:-20,cp:-8}},
 {g:'Сидя',n:'На стуле',F:{sit:true}},{g:'Сидя',n:'На стуле, нога на ногу',F:{sit:true,hip:18,hab:-24,hro:8,knee:-6,lrest:1}},
 {g:'Сидя',n:'По-турецки',F:{floor:true,legs:true,hip:27,hab:12,hro:75,knee:140,ank:25,pt:-10,fwd:8,both:true,el:25,pl:4,fx:50,ir:-3,arest:1,oL:{hip:6,hab:-2,knee:-6}}},
 {g:'Сидя',n:'На полу, ноги вытянуты',F:{floor:true,legs:true,pt:-8,fwd:6,both:true}},{g:'Сидя',n:'На полу, ноги врозь',F:{floor:true,legs:true,hab:36,pt:-6,fwd:4,both:true}},
 {g:'Осанка',n:'Сутулая спина (кифоз)',F:{fwd:22,ty0:1.12,ty1:1.46,nf:-12,np:5,cp:9,both:true,ir:12}},{g:'Осанка',n:'Усиленный прогиб поясницы (лордоз)',F:{pt:16,fwd:-4,both:true}},{g:'Осанка',n:'Плоская спина',F:{pt:-12,fwd:6,both:true}},{g:'Осанка',n:'Сколиоз: дуга в грудном отделе',F:{lean:9,ty0:.98,ty1:1.4,tw:7,ce:7,nt:8}}];
function freePreset(i){const F=mv.free,p=FPRE[i];if(!p)return;for(const k in F)if(!(k in FR_Z))delete F[k];Object.assign(F,FR_Z,JSON.parse(JSON.stringify(p.F)));mv.freeUndo=null;mv.freeP=i;mvRefresh();mvCam()}
const S_PO0=SRC.length;SRC.push(
 {t:'Katzman, Wanek, Shepherd, Sellmeyer, 2010, J Orthop Sports Phys Ther 40:352–360. Возрастной гиперкифоз: причины, последствия, ведение.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2907357',chk:'сверено по резюме и фрагментам публикации'},
 {t:'Roghani и соавт., 2017, Aging Clin Exp Res 29(4):567–577. Возрастной гиперкифоз: возможные причины и последствия, обзор 77 исследований.',u:'https://pubmed.ncbi.nlm.nih.gov/27538834/',chk:'сверено по резюме публикации'},
 {t:'Weinstein и соавт., 2003, JAMA 289(5):559–567. Нелеченый идиопатический сколиоз: 50 лет наблюдения, 117 пациентов и 62 человека для сравнения.',u:'https://pubmed.ncbi.nlm.nih.gov/12578488/',chk:'сверено по резюме публикации'},
 {t:'Asher, Burton, 2006, Scoliosis 1:2. Подростковый идиопатический сколиоз: естественное течение и отдалённые результаты лечения.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC1475645',chk:'сверено по тексту публикации'},
 {t:'Chun и соавт., 2017, Spine J 17(8):1180–1191. Боль в пояснице и поясничный лордоз: систематический обзор и метаанализ 13 исследований.',u:'https://pubmed.ncbi.nlm.nih.gov/28476690/',chk:'сверено по резюме публикации'});
const S_KAT=S_PO0,S_ROG=S_PO0+1,S_WEI=S_PO0+2,S_ASH=S_PO0+3,S_CHU=S_PO0+4,PO_G='Осанка: кифоз, лордоз, сколиоз';
{const CSD={loc:[0,.95,.05],r:.5,rh:1.0,az:1.4,pol:1.45},CBK={loc:[0,1.05,0],r:.5,rh:.85,az:3.05,pol:1.42},
   PO_LIM='Модель показывает форму осанки условно: углы подобраны на глаз, а не по рентгену. Схемы «какие мышцы укорочены, какие растянуты» – клинические модели, а не измерения у конкретного человека. Атлас не рассматривает массаж как способ исправить форму позвоночника: его задача – работа с напряжением мышц и самочувствием. Диагноз и лечение искривлений – дело врача.',
   PO_Q=[{q:'Когда вы или близкие заметили изменение осанки? Оно нарастает?',f:'Изменение осанки нарастает'},{q:'Уменьшился ли рост за последние годы? Были ли переломы?',f:'Потеря роста или переломы'},{q:'Есть ли боль ночью, онемение, слабость в ногах, одышка?',f:'Ночная боль, онемение, слабость или одышка'},{q:'Ставили ли вам сколиоз, носили ли корсет?',f:'Сколиоз в анамнезе'}],
   KY={fwd:22,hg:-5,ty0:1.12,ty1:1.46,nf:-12,np:5,cp:9,both:true,ir:12},SC={lean:9,ty0:.98,ty1:1.4,tw:7,ce:7,nt:8};
 const L=[
  asMake({id:'po_kyph',g:PO_G,sideNote:'',n:'Кифоз: сутулая спина',t:'Усиленный изгиб грудного отдела',cam:CSD,src:[S_KAT,S_ROG],q:PO_Q,lim:PO_LIM,
    vars:[{n:'Обычная осанка',F:{both:true},r:{},x:{},txt:'Ориентир для сравнения: ухо, плечо, тазобедренный сустав и лодыжка примерно на одной вертикали. Усиленным грудной кифоз считают при угле больше 40° ['+S_ROG+'].'},
      {n:'Усиленный грудной кифоз',F:KY,r:{mid:{erT:'T.6',nkExt:'T.6',subocc:'T.6',trapU:'T.4',lev:'T.4',pecMin:'T.35',pecMaj:'T.3'}},x:{mid:{erT:.6,rhom:.65,trapM:.6,trapL:.55,longC:.5}},
        txt:'Грудной отдел согнут сильнее обычного: плечи выдвинуты вперёд, голова вынесена вперёд, шея переразогнута, чтобы взгляд оставался горизонтальным. По клинической схеме разгибатели грудного отдела, ромбовидные и средняя с нижней частью трапециевидной подолгу растянуты, а грудные и подзатылочные мышцы укорочены. Это модель, не измерение.',chk:'выпрямляется ли спина, когда клиент ложится на спину или тянется вверх: гибкая сутулость и жёсткая дуга – разные случаи.'},
      {n:'Что меняется за годы',F:{fwd:32,ty0:1.1,ty1:1.48,nf:-18,np:6,cp:12,pt:-6,hg:4,both:true,ir:16,knee:6,legs:true},r:{mid:{erT:'T.7',nkExt:'T.7',subocc:'T.7',erL:'T.5',trapU:'T.45',lev:'T.45',pecMin:'T.4',pecMaj:'T.35',quad:'T.3'}},x:{mid:{erT:.75,rhom:.75,trapM:.7,trapL:.65,longC:.6}},
        txt:'Выраженный кифоз в пожилом возрасте встречается у 20–40 % людей ['+S_KAT+']. Он связан с худшей физической функцией, нарушением дыхания, падениями и переломами ['+S_KAT+']. Примерно у 60–70 % людей с самой сильной дугой переломов позвонков нет: среди причин называют также изменения дисков и слабость разгибателей спины ['+S_ROG+']. По клиническим описаниям тело подстраивается: голова уходит вперёд, таз подкручивается, колени слегка согнуты.',chk:'быстро ли нарастает дуга, уменьшился ли рост, есть ли боль – при любом из этих признаков сначала к врачу.'}]}),
  asMake({id:'po_lord',g:PO_G,sideNote:'',n:'Лордоз: прогиб в пояснице',t:'Наклон таза и поясничный прогиб',cam:CSD,src:[S_CHU],q:PO_Q,lim:PO_LIM,
    vars:[{n:'Обычная осанка',F:{both:true},r:{},x:{},txt:'Ориентир для сравнения: таз в среднем положении, умеренный прогиб в пояснице.'},
      {n:'Усиленный лордоз, таз вперёд',F:{pt:16,fwd:-3,both:true},r:{mid:{erL:'T.6',ilio:'T.5',rf:'T.4',tfl:'T.35',lumbD:'T.4'}},x:{mid:{recAbd:.6,obl:.4,gmax:.5,ham:.55}},
        txt:'Таз наклонён вперёд, поясничный прогиб увеличен. По клинической схеме разгибатели поясницы и сгибатели бедра укорочены, мышцы живота, ягодичные и задняя группа бедра растянуты. Сам по себе усиленный прогиб не доказан как причина боли: в обзоре 13 исследований у людей с болью в пояснице прогиб в среднем был меньше, чем у здоровых ['+S_CHU+'].',chk:'меняется ли прогиб, когда клиент подкручивает таз; укорочены ли сгибатели бедра.'},
      {n:'Плоская спина, таз назад',F:{pt:-12,fwd:6,nf:-4,both:true},r:{mid:{recAbd:'T.4',ham:'T.5',gmax:'T.4',nkExt:'T.4'}},x:{mid:{erL:.55,ilio:.5,rf:.4,lumbD:.45}},
        txt:'Таз подкручен назад, поясничный прогиб сглажен. По клинической схеме задняя группа бедра и мышцы живота укорочены, разгибатели поясницы и сгибатели бедра растянуты. В обзоре исследований боль в пояснице чаще сочеталась именно с уменьшенным прогибом ['+S_CHU+'], но причина это или следствие боли – данные не показывают.',chk:'длину задней группы бедра; как клиент сидит – на седалищных буграх или на крестце.'}]}),
  asMake({id:'po_scol',g:PO_G,sideNote:'Выпуклая сторона дуги – выбранная. ',n:'Сколиоз: боковая дуга',t:'Боковое искривление со скручиванием',cam:CBK,src:[S_WEI,S_ASH],q:PO_Q,lim:PO_LIM,
    vars:[{n:'Дуга в грудном отделе',F:SC,Fo:{ce:-3},r:{sel:{trapU:'T.4',lev:'T.35'},mid:{erT:'T.4',erL:'T.35'}},x:{sel:{ql:.5,obl:.5,lat:.45,rhom:.35}},
        txt:'Позвоночник изогнут дугой и скручен. На выпуклой стороне – она здесь выбранная – плечо и лопатка выше, рёбра выступают назад, боковые мышцы корпуса растянуты; на вогнутой стороне они укорочены, талия глубже. Разгибатели спины напряжены с обеих сторон – это клиническая схема, не измерение. Модель показывает одну простую дугу, в жизни их часто две.',chk:'сравнить надплечья, лопатки и треугольники талии; попросить наклониться вперёд – см. следующий вариант.'},
      {n:'Проверка в наклоне вперёд',F:{lean:7,ty0:.98,ty1:1.4,tw:10,hg:82,both:true},cam:{loc:[0,.95,.3],r:.7,rh:.8,az:3.14,pol:1.15},r:{mid:{erL:'C.6',erT:'C.6',gmax:'C.6',ham:'C.7'}},x:{mid:{ham:.8,erL:.6,erT:.5,gmax:.5}},
        txt:'Клиент наклоняется вперёд с опущенными руками, смотреть вдоль спины сзади. Если одна сторона грудной клетки или поясницы выше другой, это признак скручивания позвоночника и повод показать клиента ортопеду.',chk:'есть ли валик на одной стороне; если есть – к ортопеду, особенно если это ребёнок или подросток.'},
      {n:'Что меняется за годы',F:{lean:14,ty0:.98,ty1:1.4,tw:10,ce:9,nt:12},Fo:{ce:-4},r:{sel:{trapU:'T.5',lev:'T.45'},mid:{erT:'T.55',erL:'T.5'}},x:{sel:{ql:.65,obl:.6,lat:.55,rhom:.45}},
        txt:'Сколиоз, возникший в подростковом возрасте, остаётся на всю жизнь, но большинство людей с ним живут и работают как обычно ['+S_ASH+']. Через 50 лет наблюдения хроническую боль в спине отмечали 61 % нелеченых пациентов против 35 % в группе сравнения, при этом у большинства боль была слабой или умеренной ['+S_WEI+']. Смертность не выше обычной; риск одышки повышен при дугах от 50° к концу роста или 80° у взрослого ['+S_ASH+']. За 40 лет после окончания роста увеличились 68 % дуг: дуги до 30° обычно не росли, а грудные дуги 50–75° прибавляли в среднем около 0,7° в год ['+S_ASH+'].',chk:'наблюдается ли клиент у ортопеда; у подростка в период роста дуга может увеличиваться, и тактику (наблюдение, корсет) выбирает врач.'}]})];
 const at=SCN.findIndex(s=>s.g===AS_G);SCN.splice(at<0?SCN.length:at,0,...L)}
/* ===== Тесты движения: плечо, шея, таз и бедро, колено и стопа, корпус ===== */
const S_TE0=SRC.length;SRC.push(
 {t:'McClure, Tate, Kareha, Irwin, Zlupko, 2009, J Athl Train 44(2):160–164. Клинический тест дискинезии лопатки, часть 1: надёжность.',u:'https://crin.sluhn.org/crms_ap/9',chk:'сверено по резюме публикации'},
 {t:'Tate, McClure, Kareha, Irwin, Barbe, 2009, J Athl Train 44(2):165–173. Клинический тест дискинезии лопатки, часть 2: валидность.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2657032',chk:'сверено по резюме публикации'},
 {t:'Ludewig, Hoff, Osowski и соавт., 2004, Am J Sports Med 32(2):484–493. Баланс активности передней зубчатой и верхней трапециевидной в разных отжиманиях.',u:'https://pubmed.ncbi.nlm.nih.gov/14977678/',chk:'сверено по резюме публикации'},
 {t:'Lohre, Elhassan, 2022, JSES Int 6(5):859–866. Отжимание от стены или сопротивление сгибанию плеча для проверки передней зубчатой.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9446051',chk:'сверено по резюме публикации'},
 {t:'Lewis, Valentine, 2007, BMC Musculoskelet Disord 8:64. Тест длины малой грудной: надёжность и диагностическая точность.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC1934353',chk:'сверено по резюме публикации'},
 {t:'Thoomes-de Graaf и соавт., 2020. Нормы объёма движений шеи у детей и взрослых: систематический обзор.',u:'https://epublications.regis.edu/facultypubs/98',chk:'сверено по резюме публикации'},
 {t:'Domenech, Sizer, Dedrick, McGalliard, Brismée, 2011, PM&R 3(2):105–110. Тест выносливости глубоких сгибателей шеи: нормы у здоровых взрослых.',u:'https://pubmed.ncbi.nlm.nih.gov/21333948/',chk:'сверено по резюме публикации'},
 {t:'Harvey, 1998, Br J Sports Med 32(1):68–70. Гибкость элитных спортсменов по модифицированному тесту Томаса.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC1756061',chk:'сверено по резюме публикации'},
 {t:'Vigotsky и соавт., 2016, PeerJ 4:e2325. Модифицированный тест Томаса не измеряет разгибание бедра, если не контролировать наклон таза.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4991856',chk:'сверено по резюме публикации'},
 {t:'Front Physiol, 2022, 13:911240. Психометрические свойства четырёх тестов гибкости задней группы бедра у молодых взрослых.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9240627',chk:'сверено по резюме публикации'},
 {t:'Ferber, Kendall, McElroy, 2010, J Athl Train. Нормы и критерии гибкости подвздошно-большеберцового тракта и подвздошно-поясничной мышцы (тесты Обера и Томаса).',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2902027',chk:'сверено по резюме публикации'},
 {t:'Willett и соавт., 2016, Am J Sports Med. Анатомическое исследование теста Обера на телах.',u:'https://pubmed.ncbi.nlm.nih.gov/26755689/',chk:'сверено по резюме публикации'},
 {t:'Hardcastle, Nade, 1985, J Bone Joint Surg Br 67(5):741–746. Значение теста Тренделенбурга.',u:'https://boneandjoint.org.uk/Article/10.1302/0301-620X.67B5.4055873',chk:'сверено по резюме публикации'},
 {t:'DiMattia, Livengood, Uhl, Mattacola, 2005, J Sport Rehabil. Валидность приседа на одной ноге и связь с силой отведения бедра.',u:'https://scholars.uky.edu/en/publications/what-are-the-validity-of-the-single-leg-squat-test-and-its-relati/',chk:'сверено по резюме публикации'},
 {t:'Crossley, Zhang, Schache, Bryant, Cowan, 2011, Am J Sports Med 39(4):866–873. Присед на одной ноге отражает функцию отводящих мышц бедра.',u:'https://findanexpert.unimelb.edu.au/scholarlywork/332507-performance-on-the-single-leg-squat-task-indicates-hip-abductor-muscle-function',chk:'сверено по резюме публикации'},
 {t:'Freckleton, Cook, Pizzari, 2014, Br J Sports Med 48:713–717. Мостик на одной ноге как предиктор травм задней поверхности бедра.',u:'https://oliverfinlay.com/assets/pdf/freckleton%20et%20al%20(2013)%20the%20predictive%20validity%20of%20a%20single%20leg%20bridge%20test%20for%20hamstring%20injuries%20in%20australian%20rules%20football%20players.pdf',chk:'сверено по тексту публикации'},
 {t:'Bennell, Talbot, Wajswelner и соавт., 1998, Aust J Physiother 44(3):175–180. Надёжность выпада к стене как меры тыльного сгибания стопы.',u:'https://pubmed.ncbi.nlm.nih.gov/11676731/',chk:'сверено по резюме публикации'},
 {t:'Hébert-Losier, Wessman, Alricsson, Svantesson, 2017, Physiotherapy 103(4):446–452. Надёжность и нормы теста подъёмов на носок.',u:'https://pubmed.ncbi.nlm.nih.gov/28886865/',chk:'сверено по резюме публикации'},
 {t:'McGill, Childs, Liebenson, 1999, Arch Phys Med Rehabil 80(8):941–944. Время удержания упражнений для мышц корпуса: нормы у здоровых.',u:'https://pubmed.ncbi.nlm.nih.gov/10453772/',chk:'сверено по резюме публикации'},
 {t:'Johnson, Kim, Yu и соавт., 2012, J Athl Train 47(1):52–60. Надёжность измерения поворота грудного отдела у здоровых взрослых.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3418115',chk:'сверено по резюме публикации'},
 {t:'Ichikawa и соавт., 2024, J Phys Ther Sci 36(3). Поворот грудного отдела: сравнение клинических тестов с МРТ.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10904216',chk:'сверено по резюме публикации'},
 {t:'StatPearls: признак Тренделенбурга (NBK555987).',u:'https://www.ncbi.nlm.nih.gov/books/NBK555987/',chk:'сверено по тексту страницы'});
const T_MCL=S_TE0,T_TAT=S_TE0+1,T_LUD=S_TE0+2,T_LOH=S_TE0+3,T_LEW=S_TE0+4,T_CRM=S_TE0+5,T_DOM=S_TE0+6,T_HAR=S_TE0+7,T_VIG=S_TE0+8,T_FPH=S_TE0+9,T_FER=S_TE0+10,T_WIL=S_TE0+11,T_HN=S_TE0+12,T_DIM=S_TE0+13,T_CRO=S_TE0+14,T_FRE=S_TE0+15,T_BEN=S_TE0+16,T_HEB=S_TE0+17,T_MCG=S_TE0+18,T_JOH=S_TE0+19,T_ICH=S_TE0+20,T_STP=S_TE0+21;
const TE_G='Тесты движения',TE_SUP={el:6,pl:20,fx:6,pr:150,sym:true},TE_BRA={su:9.4,el:30.6,pl:140,ir:60,fx:100,pr:90,o:{su:7.5,el:24.5,pl:140,ir:60,fx:100,pr:90}};
/* точки тела, по которым ставят модель на пол или на стол: поверхность корпуса, суставы конечностей, голова */
function tePts(S){const a=[],V=(x,y,z)=>new THREE.Vector3(x,y,z);for(const y of[.86,.98,1.1,1.22,1.34,1.46])for(const x of[-.15,0,.15])for(const z of[-.115,.1])a.push([trunkPt(V(x,y,z),S),0]);
  for(const q of[1,2]){const R=M.rig[q];a.push([legPoint(q,R.kn,S,true),.05],[legPoint(q,R.ank,S),.04],[legPoint(q,[R.ank[0],M.min[1],R.ank[2]-.05],S,false,true),0],[legPoint(q,[R.ank[0],M.min[1],R.ank[2]+.15],S,false,true),0],[posePoint(q,3,R.el,S),.04],[posePoint(q,4,R.wr,S),.03]);
   a.push([trunkPt(V(R.hip[0]*1.25,R.hip[1]-.02,R.hip[2]),S),0])}
  a.push([trunkPt(V(0,1.63,-.1),S),0],[trunkPt(V(.08,1.63,0),S),0],[trunkPt(V(-.08,1.63,0),S),0]);return a}
/* лёжа на боку: вниз – невыбранная сторона, выбранная нога сверху */
const teSide=(S,P,c)=>{const ot=3-mv.side,th=(M.rig[ot].hip[0]>0?-1:1)*Math.PI/2,Rm=new THREE.Matrix4().makeRotationZ(th);let lo=1e9;for(const[p,r]of tePts(S))lo=Math.min(lo,p.clone().applyMatrix4(Rm).y-r);S.root.makeTranslation(0,-lo,0).multiply(Rm)};
/* лёжа на спине на столе высотой 74 см, таз у края */
const teTable=lieRoot(S=>bpt(0,.92,-.108)(S),S=>bpt(0,1.36,-.128)(S),.74,.74,true);
/* мостик на одной ноге: пятка выбранной ноги на опоре 60 см, лопатки на полу */
const teHeel=S=>{const R=M.rig[mv.side];return legPoint(mv.side,[R.ank[0],M.min[1]+.02,R.ank[2]-.05],S,false,true)};
const teBridge=lieRoot(teHeel,S=>bpt(0,1.38,-.128)(S),.6,0,true,1);
/* отжимание от стены: стопы на полу, корпус наклонён так, что ладони касаются стены */
const TE_WALL=.88,teWallRoot=(S,P,c,V)=>{footRoot(S,P,c,V);const sd=mv.side,R=M.rig[sd],a0=legPoint(sd,R.ank,S).applyMatrix4(S.root),h=posePoint(sd,5,R.hand,S).applyMatrix4(S.root),dy=h.y-a0.y,dz=h.z-a0.z,r=Math.hypot(dy,dz),ph=Math.atan2(dz,dy),a=Math.asin(Math.max(-1,Math.min(1,TE_WALL/r)))-ph;
  S.root.premultiply(new THREE.Matrix4().makeTranslation(0,a0.y,a0.z).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(0,-a0.y,-a0.z)))};
const teW=(S,v)=>v.applyMatrix4(S.root);
function tePose(e,base){if(e.F){const P=asPose({...(base||{}),...e.F},e.Fo);return Object.assign(P,e.P||{})}return{...(e.W||{})}}
function teVar(e,sc){const R0=e.R0?{...e.R0}:sc.R0F?tePose({F:sc.R0F,Fo:sc.R0Fo,P:sc.R0P}):{...(sc.R0||{})},W=tePose(e,sc.base),both=!!e.both,
    map=(o,scale)=>{const m={};for(const side of['sel','oth','mid'])for(const kk in(o&&o[side])||{}){const v=o[side][kk],w=typeof v==='number'?v:(v.length>1?+v.slice(1):.45),r=typeof v==='number'?null:v[0];for(const k of abKeys(kk,side==='sel'?'s':side==='oth'?'o':'b',both))m[k]=r?r+Math.max(.1,Math.min(1,w*(scale||1))).toFixed(2):Math.min(1,w)}return m};
  const cap=e.txt.split(/(?<=[.!?])\s/)[0]+' Подробнее – в «Мышцах по ролям».';
  return{n:e.n,both,K:e.K||(e.mid?[[0,R0],[.12,R0],[.26,tePose(e.mid,sc.base)],[.38,W],[1,W]]:hold(R0,W)),rootFn:e.rootFn,cam:e.cam,pinX:e.pinX,pinO:e.pinO,teBox:e.box,
    ph:[['Исходное положение',.12,{},e.st0||sc.st0,null,{}],[sc.ph1||'Выполнение',.38,map(e.r,.7),e.txt,null,map(e.x,.7),cap],[sc.ph2||'Конечное положение',1,map(e.r),e.txt+(e.chk?' Что смотреть: '+e.chk:''),null,map(e.x),cap]]}}
function teMake(sc){const o={id:sc.id,stx:1,g:TE_G,n:sc.n,t:sc.t,dur:6,ld:sc.ld||.7,nofind:1,src:sc.src||[],q:sc.q||[],lim:TE_LIM+(sc.lim?' '+sc.lim:''),sideNote:sc.sideNote==null?'Проверяемая сторона – выбранная. ':sc.sideNote,cam:sc.cam,seat:sc.seat||0,lie:sc.lie||0,rootFn:sc.rootFn,pf:sc.pf,armLab:sc.armLab};o.vars=sc.vars.map(e=>teVar(e,sc));return o}
const teKZ={},tePF={floor:(S,c,show)=>flr(show),mat:(S,c,show)=>pfMat(show,.2),
  table:(S,c,show)=>{show('wA',0,.71,-.45).scale.set(.62,.06,1.15);show('pfloor',0,-.012,-.2).scale.set(1.4,.02,2.6)},
  bridge:(S,c,show)=>{const h=teW(S,teHeel(S));show('wA',h.x,.3,h.z+.04).scale.set(.4,.6,.4);pfMat(show,-.15,3.2)},
  wall:(S,c,show)=>{const a=teW(S,legPoint(mv.side,M.rig[mv.side].ank,S));show('wB',0,M.min[1]+1.1,a.z+TE_WALL+.03).scale.set(1.6,2.2,.05);flr(show)},
  knee:(S,c,show)=>{/* стена стоит там, где колено в конце выпада, и не едет вместе с коленом */const key=SCN[mv.sc].id+':'+S.vi+':'+mv.side;let z=teKZ[key];if(z==null){const T=mv.st[2];if(T&&T!==S){mvState(2,S.vi,.6);z=teKZ[key]=teW(T,legPoint(mv.side,M.rig[mv.side].kn,T,true)).z+.07}else z=teW(S,legPoint(mv.side,M.rig[mv.side].kn,S,true)).z+.07}show('wB',0,M.min[1]+1.1,z).scale.set(1.6,2.2,.05);flr(show)}};
const TE_Q=(q,f)=>[{q,f}],TE_AM={F:{el:-35,pl:90,ir:20,fx:15},Fo:{el:120,pl:10,ir:-40,fx:30}};
{const CB={loc:[0,1.25,0],r:.62,rh:.85,az:3.05,pol:1.42},CBF={loc:[0,1.0,0],r:.95,rh:.95,az:3.05,pol:1.42},CS={loc:[0,1.0,.1],r:.95,rh:.9,az:1.4,pol:1.42},CN={loc:[0,1.45,.05],r:.4,rh:.9,az:.6,pol:1.4};
 const L=[
 /* ---------- плечо и лопатка ---------- */
 teMake({id:'te_apley',n:'Тест Эпли: руки за спиной',t:'Тест: одна рука тянется к лопаткам сверху, другая снизу',cam:CB,src:[S_MAL,S_WAK],q:TE_Q('Сколько сантиметров между пальцами? Одинаково ли с обеих сторон?','Пальцы за спиной не сходятся'),
  st0:'Стоит прямо, руки опущены.',ph1:'Руки заводятся за спину',ph2:'Руки за спиной',sideNote:'Выбранная рука – нижняя, другая – верхняя; в «Мышцах по ролям» у каждой руки свой список. ',armLab:['Нижняя рука','Верхняя рука'],lim:'Тест показывает сумму движений плеча, лопатки, локтя и грудного отдела; какое звено ограничивает, он не говорит.',
  vars:[{n:'Пальцы сходятся',mid:TE_AM,F:{el:-55,pl:110,ir:80,fx:120},Fo:{el:170,pl:40,ir:-60,fx:135},
     r:{sel:{subsc:'A.6',delP:'S.4',lat:'S.4',tmaj:'S.4',brach:'A.5',bic:'S.3',rhom:'S.4',pecMin:'S.35'},oth:{delA:'A.6',delM:'S.5',supra:'S.4',serr:'A.6',trapL:'S.5',trapU:'S.4',infra:'A.5',tmin:'S.45',tri:'C.3'}},
     x:{sel:{delA:.85,infra:.75,tmin:.65,pecMaj:.6,cbr:.6,supra:.55},oth:{lat:.75,tmaj:.7,pecMaj:.55,tri:.75,subsc:.55}},
     txt:'Нижняя рука поворачивается внутрь и уходит назад, верхняя поднимается и поворачивается наружу; пальцы почти сходятся между лопатками. Нижней рукой выше крестца кисть поднимает в основном сгибание локтя ['+S_WAK+'], а заметную часть движения даёт лопатка ['+S_MAL+'].',chk:'расстояние между пальцами и разницу сторон; поднимается ли надплечье, наклоняется ли корпус.'},
   {n:'Нижняя рука не идёт выше крестца',mid:TE_AM,F:{el:-35,pl:90,ir:50,fx:45},Fo:{el:170,pl:40,ir:-60,fx:135},
     r:{sel:{subsc:'A.7',delP:'S.5',lat:'S.4',brach:'A.4',pecMin:'S.5',lev:'S.4'},oth:{delA:'A.6',supra:'S.4',serr:'A.6',trapL:'S.5',infra:'A.5',tmin:'S.45',tri:'C.3'}},
     x:{sel:{delA:.95,infra:.9,tmin:.85,supra:.7,pecMaj:.6},oth:{lat:.75,tmaj:.7,tri:.75}},
     txt:'Кисть нижней руки останавливается у крестца. Версия: не хватает поворота плеча внутрь, разгибания или приведения; ограничивать могут задние отделы плеча (подостная, малая круглая, задняя часть дельтовидной, капсула) – это нужно проверять отдельно.',chk:'поворот плеча внутрь лёжа на спине с плечом в сторону; не наклоняется ли корпус вперёд, чтобы «дотянуться».'},
   {n:'Верхняя рука не опускается за голову',mid:TE_AM,F:{el:-55,pl:110,ir:80,fx:120,lean:-6},Fo:{el:148,pl:40,ir:-25,fx:120},
     r:{sel:{subsc:'A.6',delP:'S.4',brach:'A.5',ql:'S.4',obl:'S.4'},oth:{delA:'A.7',supra:'S.5',serr:'A.7',trapU:'S.6',infra:'A.6',tmin:'S.5',tri:'C.3'}},
     x:{sel:{delA:.85,infra:.75,tmin:.65},oth:{lat:.95,tmaj:.9,pecMaj:.7,tri:.85,subsc:.75}},
     txt:'Локоть верхней руки смотрит вперёд, а не вверх, кисть остаётся у затылка; корпус уходит в сторону. Версия: подъём руки ограничивают широчайшая, большая круглая, большая грудная или нехватка разгибания грудного отдела.',chk:'подъём прямых рук лёжа на спине: ложится ли рука на пол без прогиба поясницы.'}]}),
 teMake({id:'te_wall',n:'Отжимание от стены: лопатка',t:'Тест: отжаться от стены и посмотреть, прижата ли лопатка',cam:{loc:[0,1.2,.25],r:.8,rh:.75,az:2.5,pol:1.35},rootFn:teWallRoot,pf:tePF.wall,src:[T_LUD,T_LOH],sideNote:'',ph1:'Опускание к стене',ph2:'Локти согнуты',
  q:TE_Q('Отходит ли внутренний край или нижний угол лопатки от рёбер? С какой стороны больше?','Лопатка отходит от рёбер при отжимании'),
  R0F:{both:true,el:72,pl:90,fx:4},st0:'Ладони на стене на уровне плеч, руки прямые, корпус наклонён.',lim:'Модель не умеет показывать отход лопатки от рёбер – его описывает текст. Отход лопатки при этом тесте бывает и без поражения нерва передней зубчатой.',
  vars:[{n:'Лопатки прижаты',both:1,F:{both:true,el:62,pl:90,fx:85},
     r:{mid:{pecMaj:'C.6',delA:'C.5',tri:'C.6',serr:'T.6',trapU:'S.3',trAbd:'T.4',gmax:'T.3'}},x:{mid:{pecMaj:.45,bic:.2}},
     txt:'Корпус опускается к стене, лопатки скользят по рёбрам и остаются прижатыми: их держит передняя зубчатая. Обычное отжимание с выталкиванием лопаток в конце включает её сильнее, чем отжимание от стены ['+T_LUD+'].',chk:'внутренние края и нижние углы лопаток – одинаково ли они прилегают к рёбрам.'},
   {n:'Лопатка отходит от рёбер',both:1,F:{both:true,el:62,pl:90,fx:85,cp:-10,ce:6},
     r:{mid:{pecMaj:'C.6',tri:'C.6',delA:'C.5',serr:'T.3',trapU:'S.6',rhom:'T.5',pecMin:'T.5'}},x:{mid:{pecMaj:.4,serr:.45}},
     txt:'Внутренний край лопатки приподнимается над рёбрами, надплечье тянется вверх. Версия: передняя зубчатая не удерживает лопатку. В исследовании на 50 пациентах тест был положителен у всех, но паралич передней зубчатой подтвердился только у 5 – отход лопатки дают и другие причины ['+T_LOH+'].',chk:'с какой стороны и на какой фазе отходит лопатка; при выраженном отходе или слабости руки – к врачу.'}]}),
 teMake({id:'te_scap',n:'Лопатка при подъёме рук',t:'Тест: несколько раз поднять руки вперёд и в стороны и посмотреть на лопатки',cam:CB,src:[T_MCL,T_TAT],sideNote:'',ph1:'Подъём',ph2:'Руки вверху',
  q:TE_Q('Двигаются ли лопатки одинаково? Есть ли рывок, отход края лопатки или раннее поднятие надплечья?','Лопатки двигаются несимметрично при подъёме рук'),
  st0:'Стоит прямо, руки опущены.',lim:'В исследованиях смотрели 5 повторов с гантелями 1,4–2,3 кг; модель показывает только итоговое положение.',
  vars:[{n:'Подъём вперёд',both:1,F:{both:true,el:150,pl:75,fx:4,tru:1},
     r:{mid:{delA:'A.7',supra:'S.5',serr:'A.7',trapU:'S.5',trapL:'S.55',infra:'T.4',subsc:'T.4'}},x:{mid:{lat:.55,tmaj:.5,pecMaj:.35,rhom:.35}},
     txt:'Лопатка поворачивается вверх и скользит по рёбрам: передняя зубчатая и трапециевидная работают парой. Тест на дискинезию: 5 подъёмов вперёд и в стороны с лёгкими гантелями, оценка «норма – лёгкая – явная» ['+T_MCL+'].',chk:'отход края лопатки и неровность хода (рывок, раннее поднятие надплечья, асимметрию).'},
   {n:'Подъём в стороны',both:1,F:{both:true,el:150,pl:0,fx:4,tru:1},
     r:{mid:{delM:'A.7',supra:'S.5',serr:'A.6',trapU:'S.55',trapL:'S.55',infra:'T.45',tmin:'T.4'}},x:{mid:{lat:.55,tmaj:.5,pecMaj:.45,addH:0}},
     txt:'Руки поднимаются через стороны, лопатки поворачиваются вверх. Совпадение оценок двух наблюдателей – 75–82 % ['+T_MCL+'].',chk:'то же, что при подъёме вперёд, и обратный ход: на опускании дискинезия часто заметнее.'},
   {n:'Надплечье поднимается раньше времени',both:1,F:{both:true,el:140,pl:0,fx:4,ce:16,tru:1},
     r:{mid:{delM:'A.7',trapU:'A.7',lev:'S.6',serr:'S.4',trapL:'S.3'}},x:{mid:{lat:.5,pecMaj:.4,trapL:.3}},
     txt:'Плечевой пояс подтягивается вверх уже в начале подъёма. Версия: верхняя трапециевидная берёт на себя работу передней зубчатой и нижней трапециевидной. У людей с явной дискинезией лопатка поворачивалась вверх меньше, но связи с жалобами у спортсменов не нашли ['+T_TAT+'].',chk:'с какой стороны и на каком угле; сравнить с подъёмом без груза.'}]}),
 teMake({id:'te_pmin',n:'Длина малой грудной',t:'Тест: лёжа на спине оценить, насколько плечо приподнято над столом',cam:{loc:[0,1.38,0],r:.6,rh:.3,az:1.2,pol:1.3},rootFn:supRoot,pf:tePF.mat,lie:1,src:[T_LEW],ph1:'Расслабление',ph2:'Лёжа на спине',
  q:TE_Q('На каком расстоянии от стола задний край акромиона? Есть ли разница сторон?','Плечо приподнято над столом'),
  R0:{...TE_SUP},st0:'Лежит на спине, руки вдоль тела, расслаблен.',lim:'Тест пассивный: мышцы не работают, смотрят положение плеча.',
  vars:[{n:'Плечо лежит',W:{...TE_SUP},r:{},x:{},txt:'Задний край акромиона почти касается стола. По предложенному критерию расстояние не должно превышать 2,5 см ['+T_LEW+'].',chk:'расстояние линейкой с обеих сторон.'},
   {n:'Плечо приподнято',W:{...TE_SUP,cp:12},r:{},x:{sel:{rhom:.4,trapM:.4,trapL:.35}},
     txt:'Плечо выдвинуто вперёд и приподнято над столом. Версия: укорочена малая грудная. Тест надёжен при повторе, но специфичность низкая: приподнятое плечо бывает и без укорочения мышцы, поэтому выводы по нему делают осторожно ['+T_LEW+'].',chk:'пальпаторно малую грудную под клювовидным отростком; сравнить стороны.'}]}),
 /* ---------- шея ---------- */
 teMake({id:'te_neck',n:'Объём движений шеи',t:'Тест: сидя повернуть, наклонить, опустить и запрокинуть голову',cam:{loc:[0,1.15,.05],r:.5,rh:.9,az:.6,pol:1.4},seat:1,src:[T_CRM],sideNote:'Повороты и наклоны – в выбранную сторону. ',ph1:'Движение',ph2:'Конечное положение',
  q:TE_Q('В какую сторону движение меньше? Где тянет или болит?','Ограничен поворот или наклон головы'),base:{sit:true,...AS_ARM,both:true},R0F:{sit:true,...AS_ARM,both:true},st0:'Сидит прямо, взгляд вперёд, руки на бёдрах.',
  lim:'Нормы объёма зависят от возраста и прибора; единого числа нет. С возрастом повороты уменьшаются на несколько градусов за десятилетие ['+T_CRM+'].',
  vars:[{n:'Поворот',F:{ny:70},r:{sel:{splen:'A.6',semisp:'S.4',lev:'S.35'},oth:{scm:'A.6',trapU:'S.3'}},x:{sel:{scm:.7},oth:{splen:.65,lev:.5,trapU:.4,semisp:.4}},
     txt:'Голову поворачивают ременная мышца своей стороны и грудино-ключично-сосцевидная противоположной. Растягиваются их пары с другой стороны.',chk:'разницу сторон и момент, когда к повороту подключаются плечи или корпус.'},
   {n:'Наклон в сторону',F:{nt:40},r:{sel:{scal:'A.6',scm:'S.5',trapU:'S.5',lev:'S.45',splen:'S.4'}},x:{oth:{scal:.75,trapU:.7,lev:.65,scm:.5}},
     txt:'Ухо идёт к плечу: работают лестничные, верхняя трапециевидная и мышца, поднимающая лопатку, своей стороны; те же мышцы другой стороны растягиваются.',chk:'не поднимается ли плечо навстречу уху, не поворачивается ли голова.'},
   {n:'Наклон вперёд',F:{nf:50},both:1,r:{mid:{longC:'A.5',scm:'S.4',hyo:'S.3',nkExt:'C.5',splen:'C.4'}},x:{mid:{nkExt:.8,subocc:.65,semisp:.7,splen:.6,trapU:.45,lev:.4}},
     txt:'Подбородок к груди: движение начинают глубокие сгибатели шеи, дальше голову опускает вес, а разгибатели его тормозят.',chk:'расстояние от подбородка до груди; не округляется ли грудной отдел.'},
   {n:'Запрокидывание',F:{nf:-55},both:1,r:{mid:{nkExt:'A.5',splen:'S.45',semisp:'S.45',subocc:'S.4',longC:'C.4',scm:'C.3'}},x:{mid:{longC:.75,scm:.55,hyo:.6,scal:.45}},
     txt:'Голова запрокидывается: работают разгибатели шеи и подзатылочные, глубокие сгибатели тормозят движение.',chk:'головокружение, шум в ушах, онемение – повод прекратить тест и обратиться к врачу.'}]}),
 teMake({id:'te_dnf',n:'Кивок лёжа: глубокие сгибатели шеи',t:'Тест: лёжа на спине прижать подбородок и приподнять голову на 2–3 см',cam:{loc:[0,1.45,0],r:.7,rh:.4,az:1.4,pol:1.3},rootFn:supRoot,pf:tePF.mat,lie:1,src:[T_DOM],sideNote:'',ph1:'Кивок и подъём головы',ph2:'Удержание',
  q:TE_Q('Сколько секунд удерживается кивок? Что происходит к концу – выдвигается подбородок, дрожит голова?','Кивок лёжа удерживается мало'),
  R0:{...TE_SUP,hip:45,knee:90,hipO:45,kneeO:90},st0:'Лежит на спине, колени согнуты, руки вдоль тела.',
  vars:[{n:'Подбородок прижат',both:1,W:{...TE_SUP,hip:45,knee:90,hipO:45,kneeO:90,nf:18,np:-4},
     r:{mid:{longC:'T.7',hyo:'S.4',scm:'S.4',scal:'S.3',recAbd:'T.2'}},x:{mid:{subocc:.6,nkExt:.4,semisp:.4}},
     txt:'Подбородок прижат, голова висит над полом: удерживают глубокие сгибатели шеи, поверхностные помогают. В исследовании на 126 здоровых взрослых среднее время удержания – около 39 с у мужчин и 29 с у женщин ['+T_DOM+'].',chk:'время до момента, когда подбородок уходит вперёд или голова опускается.'},
   {n:'Подбородок выдвигается',both:1,W:{...TE_SUP,hip:45,knee:90,hipO:45,kneeO:90,nf:22,np:7},
     r:{mid:{scm:'T.7',scal:'T.6',longC:'T.3',hyo:'S.3'}},x:{mid:{longC:.3}},
     txt:'Голову держат грудино-ключично-сосцевидные и лестничные, подбородок уходит вверх и вперёд. Версия: не хватает выносливости глубоких сгибателей. Совпадение оценок разных специалистов в исследовании умеренное (ICC 0,66) ['+T_DOM+'].',chk:'на какой секунде подбородок «выезжает» – тест останавливают в этот момент.'}]}),
 /* ---------- таз и бедро ---------- */
 teMake({id:'te_thomas',n:'Тест Томаса',t:'Тест: лёжа на краю стола прижать одно колено к груди, другая нога свисает',cam:{loc:[0,.95,.1],r:1.35,rh:.6,az:1.57,pol:1.35},rootFn:teTable,pf:tePF.table,lie:1,src:[T_HAR,T_VIG,T_FER],ph1:'Колено к груди',ph2:'Нога свисает',
  q:TE_Q('Лежит ли бедро на столе? Свисает ли голень под прямым углом? Уходит ли бедро в сторону?','Бедро приподнято в тесте Томаса'),
  R0:{hip:0,knee:0,hipO:0,kneeO:0,...TE_SUP},st0:'Лежит на спине, таз у края стола.',lim:'Тест пассивный. Без контроля наклона таза он плохо отражает настоящее разгибание бедра ['+T_VIG+'].',
  vars:[{n:'Бедро на столе',W:{hip:-6,knee:82,hipO:125,kneeO:130,el:40,pl:80,fx:105,sym:true},r:{oth:{bic:'T.3',brach:'T.3'}},x:{sel:{ilio:.55,rf:.6,quad:.45,tfl:.35}},
     txt:'Другое колено прижато к груди – поясница прижата, таз не наклоняется. Бедро проверяемой ноги лежит на столе, голень свисает примерно под прямым углом.',chk:'угол бедра к столу и угол в колене, разницу сторон.'},
   {n:'Бедро приподнято',W:{hip:22,knee:82,hipO:125,kneeO:130,el:40,pl:80,fx:105,sym:true},r:{oth:{bic:'T.3',brach:'T.3'}},x:{sel:{ilio:.9,rf:.75,addH:.4}},
     txt:'Бедро не опускается на стол. Версия: укорочены односуставные сгибатели бедра (подвздошно-поясничная) или передняя капсула. Тест использовали, чтобы оценить гибкость подвздошно-поясничной, четырёхглавой и напрягателя широкой фасции у спортсменов ['+T_HAR+'].',chk:'опускается ли бедро, если выпрямить колено (тогда версия о прямой мышце бедра).'},
   {n:'Голень выпрямляется',W:{hip:-4,knee:45,hipO:125,kneeO:130,el:40,pl:80,fx:105,sym:true},r:{oth:{bic:'T.3',brach:'T.3'}},x:{sel:{rf:.95,ilio:.5,quad:.6}},
     txt:'Бедро на столе, но голень не свисает вниз, а уходит вперёд. Версия: укорочена прямая мышца бедра – она проходит через два сустава.',chk:'изменится ли угол в колене, если приподнять бедро.'},
   {n:'Бедро уходит в сторону',W:{hip:4,knee:78,hab:16,hipO:125,kneeO:130,el:40,pl:80,fx:105,sym:true},r:{oth:{bic:'T.3',brach:'T.3'}},x:{sel:{tfl:.9,ilio:.5,rf:.55,gmed:.35}},
     txt:'Бедро отклоняется наружу. Версия: укорочен напрягатель широкой фасции.',chk:'тест Обера на этой стороне.'}]}),
 teMake({id:'te_slr',n:'Подъём прямой ноги лёжа',t:'Тест длины задней группы бедра: прямую ногу поднимают лёжа на спине',cam:{loc:[0,.8,.1],r:1.35,rh:.5,az:1.57,pol:1.3},rootFn:supRoot,pf:tePF.mat,lie:1,src:[T_FPH],ph1:'Подъём ноги',ph2:'Конечное положение',
  q:TE_Q('До какого угла поднимается прямая нога? Где тянет – под коленом, в ягодице, в пояснице?','Прямая нога поднимается невысоко'),
  R0:{...TE_SUP},st0:'Лежит на спине, ноги прямые.',lim:'Тест пассивный: ногу поднимает специалист. Боль, отдающая в ногу, онемение или жжение – признак не мышечный, тест прекращают и направляют к врачу.',
  vars:[{n:'Свободный подъём',W:{...TE_SUP,hip:80,knee:0},r:{oth:{quad:'T.2'}},x:{sel:{ham:.75,gmax:.45,calf:.3}},
     txt:'Ногу поднимают с прямым коленом, пока не появится натяжение. Угол подъёма надёжно повторяется разными специалистами, но с риском травмы задней поверхности бедра лучше связан другой тест – разгибание колена при согнутом бедре ['+T_FPH+'].',chk:'угол подъёма и разницу сторон; другая нога и таз лежат на столе.'},
   {n:'Нога поднимается невысоко',W:{...TE_SUP,hip:50,knee:0},r:{oth:{quad:'T.2'}},x:{sel:{ham:.95,gmax:.5,calf:.35}},
     txt:'Натяжение появляется уже около 50°. Версия: укорочены мышцы задней поверхности бедра или снижена их растяжимость.',chk:'меняется ли угол при тыльном сгибании стопы и наклоне головы – если меняется, ограничивают не только мышцы, это повод к осторожности.'},
   {n:'Таз подкручивается, другая нога сгибается',W:{...TE_SUP,hip:65,knee:0,hipO:18,kneeO:20},r:{oth:{ilio:'S.3'}},x:{sel:{ham:.85,gmax:.45}},
     txt:'Чтобы поднять ногу выше, таз поворачивается назад, а другое бедро отрывается от стола – угол завышается. Версия: подмена движения в тазобедренном суставе движением таза.',chk:'зафиксировать другую ногу и повторить.'}]}),
 teMake({id:'te_ober',n:'Тест Обера',t:'Тест: лёжа на боку опустить верхнюю прямую ногу назад и вниз',cam:{loc:[0,.9,0],r:1.45,rh:.5,az:0,pol:1.25},rootFn:teSide,pf:(S,c,show)=>show('pfloor',(M.rig[3-mv.side].hip[0]>0?-1:1)*.75,-.012,0).scale.set(2.8,.02,1.0),lie:1,src:[T_FER,T_WIL],sideNote:'Проверяемая нога – выбранная, она сверху. ',ph1:'Нога отведена назад',ph2:'Нога опускается',
  q:TE_Q('Опускается ли верхняя нога ниже горизонтали? Где тянет?','Нога не опускается в тесте Обера'),
  R0:{hip:-8,knee:0,hab:20,hipO:40,kneeO:60,el:20,pl:60,fx:30,sym:true},st0:'Лежит на боку, нижняя нога согнута, таз вертикально.',lim:'Тест пассивный.',
  vars:[{n:'Нога опускается',W:{hip:-8,knee:0,hab:-20,hipO:40,kneeO:60,el:20,pl:60,fx:30,sym:true},r:{},x:{sel:{tfl:.75,gmed:.65,gmin:.55}},
     txt:'Прямая нога опускается ниже горизонтали. В исследовании модифицированного теста среднее положение бедра у здоровых – около 25° ниже горизонтали ['+T_FER+'].',chk:'угол бедра к горизонтали; таз не должен поворачиваться назад.'},
   {n:'Нога зависает',W:{hip:-8,knee:0,hab:4,hipO:40,kneeO:60,el:20,pl:60,fx:30,sym:true},r:{},x:{sel:{tfl:.95,gmed:.85,gmin:.75}},
     txt:'Бедро остаётся выше горизонтали. Тест принято связывать с подвздошно-большеберцовым трактом, но на телах его пересечение не меняло результат, а пересечение средней и малой ягодичных и капсулы меняло ['+T_WIL+']. Версия: ограничивают средняя и малая ягодичные, капсула или напрягатель широкой фасции.',chk:'пальпаторно эти мышцы; не уходит ли таз назад.'}]}),
 teMake({id:'te_bridge',n:'Мостик на одной ноге',t:'Тест: пятка на опоре 60 см, поднимать таз одной ногой до отказа',cam:{loc:[0,.95,0],r:1.45,rh:.5,az:1.57,pol:1.3},rootFn:teBridge,pf:tePF.bridge,lie:1,src:[T_FRE],sideNote:'Опорная нога – выбранная. ',ph1:'Подъём таза',ph2:'Таз вверху',
  q:TE_Q('Сколько повторов на каждой ноге? Есть ли разница сторон?','Мостик на одной ноге: мало повторов'),
  R0:{...TE_BRA,hip:45,knee:20,hipO:90,kneeO:90},st0:'Лежит на спине, руки скрещены на груди, пятка на опоре, другая нога согнута и поднята.',
  vars:[{n:'Таз поднят',W:{...TE_BRA,hip:0,knee:20,hipO:90,kneeO:90,nf:40},r:{sel:{ham:'A.8',gmax:'A.7',gmed:'S.4',addH:'S.3'},mid:{erL:'T.5',obl:'T.4'}},x:{sel:{ilio:.45,rf:.4}},
     txt:'Таз поднимается до прямой линии плечо – колено при колене, согнутом примерно на 20°: работают задняя группа бедра и большая ягодичная. У футболистов с будущей травмой правой задней поверхности бедра результат правой ноги до сезона был ниже: около 20 повторов против 26 ['+T_FRE+'].',chk:'число повторов до отказа и разницу сторон.'},
   {n:'Таз проседает',W:{...TE_BRA,hip:28,knee:20,hipO:90,kneeO:90,lean:5,nf:14},r:{sel:{ham:'A.7',gmax:'A.4',gmed:'S.3'},mid:{erL:'T.6',ql:'T.4'}},x:{sel:{ilio:.2}},
     txt:'Таз не доходит до прямой линии и перекашивается. Версия: устают задняя группа бедра и большая ягодичная; поясница пытается доделать движение.',chk:'на каком повторе таз начинает проседать.'}]}),
 /* ---------- колено и стопа ---------- */
 teMake({id:'te_sls',n:'Присед на одной ноге',t:'Тест: стоя на одной ноге медленно присесть и встать',cam:{loc:[0,.85,.1],r:.95,rh:.85,az:.25,pol:1.42},rootFn:stepRoot,pf:tePF.floor,src:[T_CRO,T_DIM],sideNote:'Опорная нога – выбранная. ',ph1:'Опускание',ph2:'Нижняя точка',
  q:TE_Q('Уходит ли колено внутрь? Опускается ли таз, наклоняется ли корпус?','В приседе на одной ноге колено уходит внутрь'),
  R0F:{both:true,el:80,pl:90,fx:4},R0P:{hipO:40,kneeO:30},st0:'Стоит на одной ноге, руки вперёд.',
  vars:[{n:'Колено над стопой',pinX:1,F:{both:true,el:80,pl:90,fx:4,hip:62,knee:72,hg:20},P:{hipO:63,kneeO:25,flat:1},
     r:{sel:{quad:'C.8',gmax:'C.6',gmed:'T.6',gmin:'T.5',ham:'S.3',calf:'T.4',tibP:'T.4',per:'T.4'},mid:{erL:'T.4'}},x:{sel:{rf:.3,calf:.35}},
     txt:'Колено идёт над вторым пальцем стопы, таз горизонтален, корпус прямой. Хорошо выполняющие присед на одной ноге имели большую силу отведения бедра и боковых мышц корпуса ['+T_CRO+'].',chk:'колено, таз и корпус – оценка «хорошо, удовлетворительно, плохо».'},
   {n:'Колено внутрь, таз опускается',pinX:1,F:{both:true,el:80,pl:90,fx:4,hip:58,knee:72,hg:20,hab:-10,hro:-12,lean:-6},P:{hipO:63,kneeO:25,flat:1,roll:6,kv:3},
     r:{sel:{quad:'C.8',gmax:'C.4',gmed:'T.4',tfl:'T.6',addH:'T.6',calf:'T.4'},mid:{ql:'T.5',obl:'T.4'}},x:{sel:{gmed:.45,gmin:.4,rotH:.45,pir:.4}},
     txt:'Колено уходит внутрь, таз на стороне поднятой ноги опускается, корпус наклоняется к опорной ноге. Версия: слабость отводящих и наружных вращателей бедра. Связь теста с силой отведения у здоровых активных людей слабая, поэтому его дополняют прямой проверкой силы ['+T_DIM+'].',chk:'силу отведения бедра лёжа на боку; стопу – не заваливается ли свод.'}]}),
 teMake({id:'te_lunge',n:'Колено к стене',t:'Тест тыльного сгибания стопы: выпад коленом к стене, пятка на полу',cam:{loc:[0,.6,.1],r:1.1,rh:.6,az:2.2,pol:1.35},rootFn:plantRoot,pf:tePF.knee,src:[T_BEN],sideNote:'Проверяемая нога – выбранная, она впереди. ',ph1:'Выпад',ph2:'Колено у стены',
  q:TE_Q('На каком расстоянии от стены стоят пальцы, когда колено ещё касается стены без отрыва пятки?','Колено не достаёт до стены без отрыва пятки'),
  R0:{hipO:-12,kneeO:8,flatO:0,flat:1},st0:'Стоит лицом к стене, проверяемая стопа впереди.',
  vars:[{n:'Пятка на полу',pinX:1,W:{hip:30,knee:70,ank:0,flat:1,hipO:-15,kneeO:30,ankO:-25,toeO:20,flatO:0,fwd:6},r:{sel:{quad:'C.6',tibA:'S.4',gmax:'T.3',calf:'C.4'}},x:{sel:{calf:.9,toeF:.35,tibP:.3}},
     txt:'Колено касается стены, пятка прижата: голень наклоняется вперёд за счёт тыльного сгибания в голеностопе. Расстояние от большого пальца до стены и угол голени измеряются с отличной надёжностью ['+T_BEN+'].',chk:'расстояние палец – стена или угол голени, разницу сторон; колено идёт по линии стопы.'},
   {n:'Пятка отрывается',pinX:1,W:{hip:30,knee:68,ank:-18,toe:22,flat:0,hipO:-15,kneeO:30,flatO:0,fwd:6},r:{sel:{quad:'C.6',calf:'T.5',tibA:'S.3'}},x:{sel:{calf:.98,toeF:.4}},
     txt:'Чтобы колено достало стены, пятка отрывается. Версия: не хватает тыльного сгибания – из-за икроножной и камбаловидной или самого голеностопного сустава.',chk:'где тянет – в икре или спереди в суставе (тогда версия о суставе, а не о мышцах).'}]}),
 teMake({id:'te_heel',n:'Подъёмы на носок на одной ноге',t:'Тест: стоя на одной ноге подниматься на носок до отказа',cam:{loc:[0,.75,.05],r:1.0,rh:.6,az:1.45,pol:1.42},rootFn:plantRoot,pf:tePF.floor,src:[T_HEB],sideNote:'Опорная нога – выбранная. ',ph1:'Подъём',ph2:'На носке',
  q:TE_Q('Сколько полных подъёмов на каждой ноге? Снижается ли высота подъёма?','Мало подъёмов на носок на одной ноге'),
  R0F:{el:70,pl:90,fx:20},R0P:{hipO:10,kneeO:70,flat:1,flatO:0,ankO:15},st0:'Стоит на одной ноге, рука вытянута вперёд; в тесте можно касаться стены пальцами для равновесия.',
  vars:[{n:'Полный подъём',pinX:1,F:{el:70,pl:90,fx:20},P:{hipO:10,kneeO:70,ank:38,toe:38,flat:0,flatO:0,ankO:15,toeO:0},r:{sel:{calf:'A.9',per:'S.5',tibP:'S.5',toeF:'S.5',footI:'T.5'}},x:{sel:{tibA:.35,toeE:.35}},
     txt:'Пятка поднимается как можно выше: работают икроножная и камбаловидная, стопу стабилизируют малоберцовые и задняя большеберцовая. Число подъёмов зависит от пола, возраста и активности: больше всего у молодых активных мужчин; тест хорошо повторяется ['+T_HEB+'].',chk:'число полных подъёмов в ровном темпе и разницу сторон.'},
   {n:'Подъём становится ниже',pinX:1,F:{el:70,pl:90,fx:20,lean:-4},P:{hipO:10,kneeO:70,ank:16,toe:18,flat:0,flatO:0,ankO:15,toeO:0},r:{sel:{calf:'A.9',per:'S.6',tibP:'S.4',toeF:'S.6'}},x:{sel:{tibA:.2}},
     txt:'К концу подхода пятка поднимается всё ниже, корпус наклоняется вперёд, пальцы цепляются за пол. Версия: снижена выносливость трёхглавой мышцы голени; повтор засчитывают только при полной высоте.',chk:'на каком повторе падает высота; боль в ахилловом сухожилии – повод остановиться.'}]}),
 /* ---------- корпус ---------- */
 teMake({id:'te_rot',n:'Повороты корпуса сидя',t:'Тест: сидя, руки скрещены на груди, повернуть корпус в стороны',cam:{loc:[0,1.15,0],r:.8,rh:1.1,az:.3,pol:.75},seat:1,src:[T_JOH,T_ICH],sideNote:'Поворот – в выбранную сторону. ',ph1:'Поворот',ph2:'Конечное положение',
  q:TE_Q('В какую сторону поворот меньше? Поворачивается ли таз или наклоняется корпус?','Поворот корпуса ограничен в одну сторону'),
  base:{sit:true},R0F:{sit:true,el:40,pl:140,ir:60,fx:100},R0Fo:{sit:true,el:32,pl:140,ir:60,fx:100},st0:'Сидит прямо, бёдра и колени под прямым углом, руки скрещены на груди.',
  lim:'Сидя движение складывается из грудного отдела и подвижности соседних звеньев; с МРТ такие клинические тесты согласуются ограниченно ['+T_ICH+'].',
  vars:[{n:'Свободный поворот',both:1,F:{sit:true,el:40,pl:140,ir:60,fx:100,tw:34},Fo:{sit:true,el:32,pl:140,ir:60,fx:100},r:{mid:{obl:'A.6',erT:'S.4',lumbD:'S.35',trAbd:'T.3'}},x:{mid:{obl:.55,lat:.35,erT:.3}},
     txt:'Корпус поворачивается вокруг вертикали, таз неподвижен: работают косые мышцы живота – наружная противоположной и внутренняя своей стороны. Поворот сидя надёжно измеряется: ошибка измерения около 1,5–2° ['+T_JOH+'].',chk:'угол поворота и разницу сторон.'},
   {n:'Поворот с наклоном',both:1,F:{sit:true,el:40,pl:140,ir:60,fx:100,tw:22,lean:9,fwd:10},Fo:{sit:true,el:32,pl:140,ir:60,fx:100},r:{mid:{obl:'A.6',ql:'S.45',erL:'T.4',erT:'S.3'}},x:{mid:{obl:.45}},
     txt:'Поворот добирается наклоном в сторону и вперёд. Версия: ограничен поворот в грудном отделе; амплитуду ищут в соседних звеньях.',chk:'повторить с палкой за спиной или в позиции с зафиксированной поясницей.'}]})];
 /* планки: позы взяты из сцен «Планка» и «Боковая планка» */
 {const pk=SCN.find(s=>s.id==='plank'),sb=SCN.find(s=>s.id==='x_side');if(pk&&sb){L.push(teMake({id:'te_core',n:'Планка и боковая планка на время',t:'Тест выносливости мышц корпуса: удерживать планку до отказа',lie:1,src:[T_MCG],sideNote:'В боковой планке опорная сторона – выбранная. ',ph1:'Выход в планку',ph2:'Удержание',pf:(S,c,show,V)=>{const f=(V&&/Боковая/.test(V.n)?sb.pf:pk.pf);if(f)f(S,c,show,V);else pfMat(show,.2)},
   q:TE_Q('Сколько секунд держится каждая планка? Есть ли разница между правой и левой боковой?','Планка или боковая планка удерживается мало'),
   vars:[{n:'Планка на предплечьях',st0:'Лежит на животе, опора на предплечья и носки.',both:1,K:pk.vars[0].K,rootFn:pk.rootFn,cam:pk.cam,r:{mid:{recAbd:'T.7',obl:'T.6',trAbd:'T.5',quad:'T.4',serr:'T.5',delA:'T.4',pecMaj:'T.3',gmax:'T.3'}},x:{mid:{erL:.15}},
      txt:'Тело прямой линией от затылка до пяток: прогибу поясницы сопротивляются мышцы живота, лопатки держит передняя зубчатая.',chk:'время до момента, когда таз провисает или поднимается.'},
    {n:'Боковая планка',st0:'Лежит на боку, опора на предплечье, ноги вытянуты.',K:sb.vars[0].K,rootFn:sb.rootFn,cam:sb.cam,r:{sel:{obl:'T.7',ql:'T.6',gmed:'T.6',gmin:'T.5',addH:'T.3',delM:'T.4',serr:'T.4'},oth:{gmed:'T.4',obl:'T.4'},mid:{erL:'T.4'}},x:{},
      txt:'Корпус держат боковые мышцы опорной стороны: косые, квадратная мышца поясницы, средняя ягодичная. В норме мужчины держали боковую планку примерно 65 % времени удержания разгибателей спины, женщины – 39 % ['+T_MCG+'].',chk:'время с каждой стороны и разницу между ними; для оценки полезны и соотношения времени удержания разных групп мышц ['+T_MCG+'].'}]}))}}
 SCN.push(...L);
 /* стойка на одной ноге – это и есть проба Тренделенбурга: добавляю источники и уточняю название */
 const t1=SCN.find(s=>s.id==='te_one');if(t1){t1.n='Стойка на одной ноге (Тренделенбург)';t1.src=[...(t1.src||[]),T_HN,T_STP,T_DIM];t1.lim+=' Единого критерия «положительной» пробы нет; ложные результаты дают боль, лишний вес и плохое равновесие ['+T_STP+']. Стандартный способ выполнения и толкование пробы описаны в ['+T_HN+'].'}}
/* ===== Тренировка: косые мышцы живота стоя на коленях с гимнастической палкой (по видео «Side belly fat workout for beginners», tallest.ezemba) ===== */
{
const S_WK0=SRC.length;SRC.push(
 {t:'McGill, 1991, J Orthop Res 9(1):91–103. Активность мышц живота и спины при повороте корпуса: статика и движение со скоростью 30 и 60°/с.',u:'https://doi.org/10.1002/jor.1100090112',chk:'сверено по резюме публикации'},
 {t:'McGill, Juker, Kropf, 1996, Clin Biomech 11(3):170–172. Активность квадратной мышцы поясницы по внутримышечным электродам в разных заданиях, включая наклоны и повороты.',u:'https://doi.org/10.1016/0268-0033(95)00056-9',chk:'сверено по резюме публикации'},
 {t:'Vispute, Smith, LeCheminant, Hurley, 2011, J Strength Cond Res 25(9):2559–2564. Шесть недель упражнений на пресс не уменьшили жир на животе.',u:'https://doi.org/10.1519/JSC.0b013e3181fb4a46',chk:'сверено по резюме публикации'},
 {t:'Ramirez-Campillo, Andrade, Clemente и соавт., 2022, Hum Mov 23(3):1–14. Систематический обзор и метаанализ: локальная тренировка не уменьшает жир в зоне тренировки.',u:'https://doi.org/10.5114/hm.2022.110373',chk:'сверено по резюме публикации'},
 {t:'Рандомизированное исследование, 2023: «Abdominal aerobic endurance exercise reveals spot reduction exists». Длительная выносливостная работа мышц живота у мужчин уменьшила местный жир сильнее бега.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10680576',chk:'сверено по резюме публикации'});
const s=i=>S_WK0+i;
/* наружная и внутренняя косая – отдельно и по сторонам: в повороте они работают крест-накрест */
MK.oblE={n:'Наружная косая мышца живота',rx:/^External abdominal oblique muscle$/};
MK.oblI={n:'Внутренняя косая мышца живота',rx:/^Internal abdominal oblique muscle$/};
const WK_G='Тренировка',
 /* знаки: tw > 0 – поворот к выбранной стороне, lean < 0 – наклон к выбранной стороне (проверено по положению головы) */
 /* стойка на коленях: бёдра вертикально, колени разведены, голени на полу, пальцы стоп подогнуты */
 LEGK={hip:0,knee:90,hipO:0,kneeO:90,hab:16,habO:16,ank:0,ankO:0,flat:0,flatO:0,hg:0,hro:0,hroO:0},
 KP=(Fs,Fo,T)=>{const P=asPose({...Fs,...(T||{})},Fo?{...Fo}:undefined);return Object.assign(P,LEGK)},
 KPB=(F,T)=>{const P=asPose({...F,...(T||{}),both:true});return Object.assign(P,LEGK)},
 flip=r=>({sel:r.oth||{},oth:r.sel||{},mid:r.mid||{}}),
 map=(o,both)=>{const m={};for(const side of['sel','oth','mid'])for(const kk in(o&&o[side])||{}){const v=o[side][kk],w=typeof v==='number'?v:(v.length>1?+v.slice(1):.45),r=typeof v==='number'?null:v[0];for(const k of abKeys(kk,side==='sel'?'s':side==='oth'?'o':'b',both))m[k]=r?r+Math.max(.1,Math.min(1,w)).toFixed(2):Math.min(1,w)}return m},
 /* общая поддержка стойки на коленях */
 KNEEL={gmax:'T.3',gmed:'T.3',trAbd:'S.4',erL:'T.3'},
 /* поворот к выбранной стороне: внутренняя косая своей стороны и наружная косая противоположной работают в паре [McGill 1991] */
 ROT={sel:{oblI:'A.6',lat:'S.4'},oth:{oblE:'A.7'},mid:{...KNEEL,lumbD:'S.3'}},ROTx={sel:{oblE:.45},oth:{oblI:.45,lat:.3}},
 RET={sel:{oblE:'A.5'},oth:{oblI:'A.5'},mid:{...KNEEL,lumbD:'S.3'}},
 /* наклон к выбранной стороне: дальше от вертикали корпус тянет сила тяжести, его тормозят мышцы противоположного бока */
 LEAN={oth:{ql:'C.7',oblE:'C.6',oblI:'C.6',erL:'C.4'},mid:{gmax:'T.3',gmed:'T.3',trAbd:'S.4'}},LEANx={oth:{ql:.6,oblE:.55,oblI:.55,lat:.5}},
 BACK={oth:{ql:'A.7',oblE:'A.6',oblI:'A.6',erL:'A.4'},mid:{gmax:'T.3',gmed:'T.3',trAbd:'S.4'}},
 /* руки над головой держат дельтовидные, верхняя трапециевидная и передняя зубчатая; широчайшая растянута */
 OVER={delM:'T.5',delA:'T.4',supra:'T.4',trapU:'T.5',serr:'T.5'},
 FRONT={delA:'T.5',serr:'T.4',pecMaj:'S.3',supra:'S.3'},
 add=(r,side,o)=>{const q={sel:{...(r.sel||{})},oth:{...(r.oth||{})},mid:{...(r.mid||{})}};Object.assign(q[side],o);return q},
 cap1=t=>t.split(/(?<=[.!?])\s/)[0]+' Подробнее – в «Мышцах по ролям».',
 /* фазы: каждая – [название, конец фазы, роли, текст, растяжение] */
 mkPh=(st0,L,both)=>[['Исходное положение',.1,{},st0,null,{}],...L.map(p=>[p[0],p[1],map(p[2],both),p[3],null,map(p[4]||{},both),cap1(p[3])])];
/* руки: найдены перебором углов по положению кистей на модели */
const A_SH={el:45,pl:-40,ir:-90,fx:90},           /* палка на плечах за шеей, хват широкий */
 A_UP={el:175,pl:20,ir:30,fx:0},                   /* палка над головой, руки прямые */
 A_FR={el:80,pl:100,ir:40,fx:30},                  /* руки вперёд, кисти вместе на уровне груди */
 B_HS={el:120,pl:20,ir:-20,fx:70},B_HO={el:140,pl:100,ir:0,fx:45},   /* замах: кисти над плечом выбранной стороны */
 B_LS={el:60,pl:140,ir:60,fx:0},B_LO={el:20,pl:140,ir:-20,fx:0},     /* рубка: кисти у противоположного колена */
 E_ST={el:0,pl:-20,ir:-80,fx:20},E_OV={el:175,pl:0,ir:0,fx:30};       /* опора на палку сбоку и рука над головой */
const P0sh=KPB(A_SH),P0up=KPB(A_UP),P0fr=KPB(A_FR),
 cyc=(P0,P1,P2)=>[[0,P0],[.1,P0],[.3,P1],[.45,P0],[.65,P2],[.8,P0],[1,P0]],
 BH=(P=>{const o=P.o;o.el+=.75;o.pl+=7.5;o.ir=(o.ir||0)-8.25;o.fx+=10.25;return P})(KP(B_HS,B_HO,{tw:22,lean:-8,fwd:-4})),BL=KP(B_LS,B_LO,{tw:-34,lean:16,fwd:22}),
 E0=KP(E_ST,E_OV),E1=KP(E_ST,E_OV,{lean:-30});
const CAM={loc:[0,.95,0],r:1.55,rh:.62,az:.55,pol:1.38,cmp:1.5},CAMB={loc:[0,.95,0],r:1.55,rh:.62,az:2.7,pol:1.38,cmp:1.5};
const sc={id:'wk_obl',stx:1,g:WK_G,n:'Косые мышцы: палка, стоя на коленях',t:'Упражнения на «бока» из видео: повороты, наклоны и рубки с гимнастической палкой стоя на коленях',dur:7,ld:.55,nofind:1,
  src:[s(0),s(1),s(2),s(3),s(4)],sideNote:'Выбранная сторона – та, к которой поворот или наклон идёт первым. ',
  lim:'Сцена собрана по кадрам видео: углы суставов подобраны на модели и не измерены у автора ролика. Уровни напряжения – оценка по механике и по исследованиям активности мышц при поворотах и наклонах корпуса [McGill 1991; McGill 1996]; с палкой без веса нагрузка небольшая, растёт она от скорости и амплитуды. Подпись к видео обещает убрать жир на боках, но тренировка мышц живота сама по себе не убирает жир именно там: в исследовании шесть недель упражнений на пресс не изменили ни жир на животе, ни окружность талии, а метаанализ локальных тренировок не нашёл местного уменьшения жира [Vispute 2011; Ramirez-Campillo 2022]. Есть и одно исследование 2023 года, где длительная выносливостная работа мышц живота уменьшила местный жир сильнее бега, – вопрос не закрыт. Жир уходит при общем дефиците энергии, а эти упражнения укрепляют и развивают выносливость мышц.',
  q:[{q:'Делаете упражнения «на бока» – повороты, наклоны, рубки? С весом или без?',f:'Делает упражнения на косые мышцы живота'},{q:'При поворотах или наклонах бывает боль в пояснице или в коленях, на которых стоите?',f:'При поворотах корпуса или стойке на коленях появляется боль'}],
  cam:CAM,rootFn:kneelRoot,
  pf:(S,c,show,V)=>{pfMat(show,0,2.2);const m=V&&V.stick;if(!m)return;const a=palmFrame(1,S).c,b=palmFrame(2,S).c;
    if(m==='hands'){const d=b.clone().sub(a),L=d.length(),mid=a.clone().add(b).multiplyScalar(.5),p=show('stick',mid.x,mid.y,mid.z);p.scale.y=Math.max(1.2,L+.3);p.quaternion.setFromUnitVectors(_v.set(0,1,0),d.normalize())}
    else{const sd=mv.side,h=(sd===1?a:b).clone(),hw=h.clone().applyMatrix4(S.root),fw=new THREE.Vector3(hw.x+(hw.x>0?.06:-.06),M.min[1]+.01,hw.z+.03),f=fw.applyMatrix4(new THREE.Matrix4().copy(S.root).invert()),d=h.clone().sub(f),L=d.length(),p=show('stick',(h.x+f.x)/2+d.x/L*.04,(h.y+f.y)/2+d.y/L*.04,(h.z+f.z)/2+d.z/L*.04);p.scale.y=L+.08;p.quaternion.setFromUnitVectors(_v.set(0,1,0),d.normalize())}},
  vars:[
   {n:'Повороты, палка на плечах',both:0,stick:'hands',K:cyc(P0sh,KPB(A_SH,{tw:40}),KPB(A_SH,{tw:-40})),cam:CAMB,
    ph:mkPh('Стоит на коленях, колени шире таза, голени на полу. Палка лежит на плечах за шеей, хват широкий.',[
     ['Поворот к выбранной стороне',.3,ROT,'Таз стоит, плечи с палкой поворачиваются: поворот создают внутренняя косая мышца своей стороны и наружная косая противоположной. В измерениях при повороте корпуса вместе с наружной косой сильно включалась и широчайшая, а мышцы живота и спины работали одновременно – они больше держат позвоночник, чем крутят его [McGill 1991].',ROTx],
     ['Возврат',.45,RET,'Корпус возвращается к центру: теперь работает обратная пара – наружная косая выбранной стороны и внутренняя другой.'],
     ['Поворот к другой стороне',.65,flip(ROT),'То же в другую сторону: пара косых мышц меняется.',flip(ROTx)],
     ['Возврат',.8,flip(RET),'Возврат к центру.'],['Пауза',1,{mid:KNEEL},'Стойка на коленях: таз держат ягодичные мышцы, поясницу – мышцы живота и разгибатели спины.']])},
   {n:'Рубки по диагонали',both:0,stick:'hands',K:[[0,BH],[.1,BH],[.32,BL],[.55,BH],[.77,BL],[1,BH]],
    ph:mkPh('Стоит на коленях, палка в обеих руках поднята над головой, корпус чуть повёрнут и наклонён к выбранной стороне.',[
     ['Рубка вниз',.32,{sel:{oblE:'A.7',lat:'A.6',pecMaj:'S.5',tri:'S.3'},oth:{oblI:'A.6',lat:'S.4'},mid:{recAbd:'S.5',trAbd:'S.4',gmax:'T.3',gmed:'T.3'}},'Палка идёт по диагонали к противоположному колену: корпус поворачивается и наклоняется в ту сторону. Поворот делают наружная косая выбранной стороны и внутренняя косая другой, руки тянут вниз широчайшая и большая грудная, корпус сгибает прямая мышца живота.',{sel:{oblI:.4,delP:.3},oth:{oblE:.4}}],
     ['Возврат вверх',.55,{sel:{oblI:'A.5',delA:'A.5',delM:'S.5',trapU:'S.5',serr:'S.5'},oth:{oblE:'A.6',delA:'S.4',serr:'S.4'},mid:{erT:'A.4',erL:'A.5',gmax:'T.4',gmed:'T.3'}},'Корпус разгибается и поворачивается обратно, руки поднимают палку над головой: работают разгибатели спины, обратная пара косых мышц, дельтовидные и передняя зубчатая.',{sel:{lat:.45,pecMaj:.3}}],
     ['Рубка вниз',.77,{sel:{oblE:'A.7',lat:'A.6',pecMaj:'S.5',tri:'S.3'},oth:{oblI:'A.6',lat:'S.4'},mid:{recAbd:'S.5',trAbd:'S.4',gmax:'T.3',gmed:'T.3'}},'Повтор: тяжелее всего мышцам в конце рубки, когда корпус скручен и наклонён одновременно. Если поясница болит, амплитуду уменьшают.',{sel:{oblI:.4,delP:.3},oth:{oblE:.4}}],
     ['Возврат вверх',1,{sel:{oblI:'A.5',delA:'A.5',delM:'S.5',trapU:'S.5',serr:'S.5'},oth:{oblE:'A.6',delA:'S.4',serr:'S.4'},mid:{erT:'A.4',erL:'A.5',gmax:'T.4',gmed:'T.3'}},'Палка снова над головой. После серии рубки делают в другую сторону.',{sel:{lat:.45,pecMaj:.3}}]])},
   {n:'Наклоны, палка над головой',both:0,stick:'hands',K:cyc(P0up,KPB(A_UP,{lean:-26}),KPB(A_UP,{lean:26})),cam:CAMB,
    ph:mkPh('Стоит на коленях, прямые руки держат палку над головой.',[
     ['Наклон к выбранной стороне',.3,add(LEAN,'mid',OVER),'Корпус наклоняется вбок. Как только он уходит от вертикали, его тянет вниз сила тяжести, а держат и тормозят мышцы противоположного бока: квадратная мышца поясницы и обе косые. Руки над головой удлиняют рычаг, поэтому нагрузка выше, чем с руками на поясе. Квадратная мышца поясницы в измерениях включалась и при наклонах, и при поворотах [McGill 1996].',add(LEANx,'oth',{lat:.85,serr:.3})],
     ['Возврат',.45,add(BACK,'mid',OVER),'Корпус выпрямляют мышцы противоположного бока, теперь укорачиваясь.'],
     ['Наклон к другой стороне',.65,add(flip(LEAN),'mid',OVER),'То же в другую сторону: тормозят мышцы выбранного бока.',flip(add(LEANx,'oth',{lat:.85,serr:.3}))],
     ['Возврат',.8,add(flip(BACK),'mid',OVER),'Возврат к вертикали.'],['Пауза',1,{mid:{...KNEEL,...OVER}},'Руки над головой держат дельтовидные, верхняя трапециевидная и передняя зубчатая.']])},
   {n:'Повороты, руки перед собой',both:0,stick:'hands',K:cyc(P0fr,KPB(A_FR,{tw:45}),KPB(A_FR,{tw:-45})),
    ph:mkPh('Стоит на коленях, руки вытянуты вперёд на уровне груди и держат палку.',[
     ['Поворот к выбранной стороне',.3,add(ROT,'mid',FRONT),'Руки и плечи поворачиваются вместе с грудной клеткой, таз неподвижен: работают косые мышцы крест-накрест, руки перед собой держат передние пучки дельтовидных и передняя зубчатая. Вытянутые руки увеличивают инерцию, поэтому в крайней точке косые мышцы сильнее тормозят поворот.',ROTx],
     ['Возврат',.45,add(RET,'mid',FRONT),'Обратная пара косых мышц возвращает корпус.'],
     ['Поворот к другой стороне',.65,add(flip(ROT),'mid',FRONT),'То же в другую сторону.',flip(ROTx)],
     ['Возврат',.8,add(flip(RET),'mid',FRONT),'Возврат к центру.'],['Пауза',1,{mid:{...KNEEL,...FRONT}},'Руки впереди.']])},
   {n:'Наклон с опорой на палку',both:0,stick:'plant',K:[[0,E0],[.1,E0],[.35,E1],[.55,E0],[.8,E1],[1,E0]],
    ph:mkPh('Стоит на коленях. Рука выбранной стороны опирается на палку, поставленную на пол сбоку, другая рука поднята над головой.',[
     ['Наклон к палке',.35,{sel:{tri:'T.5',delM:'T.3'},oth:{ql:'C.6',oblE:'C.5',oblI:'C.5',delM:'T.5',trapU:'T.4',serr:'T.5'},mid:{gmax:'T.3',gmed:'T.3',trAbd:'S.4'}},'Корпус наклоняется к палке. Часть веса принимает опорная рука – трёхглавая держит локоть, поэтому мышцам противоположного бока тормозить легче, чем без опоры. Поднятая рука тянет широчайшую своей стороны, бок растягивается.',{oth:{lat:.85,ql:.6,oblE:.5,oblI:.5,serr:.35}}],
     ['Возврат',.55,{sel:{tri:'A.4'},oth:{ql:'A.6',oblE:'A.5',oblI:'A.5',delM:'T.5',serr:'T.4'},mid:{gmax:'T.3',gmed:'T.3',trAbd:'S.4'}},'Корпус выпрямляют мышцы противоположного бока, опорная рука отталкивается от палки.'],
     ['Наклон к палке',.8,{sel:{tri:'T.5',delM:'T.3'},oth:{ql:'C.6',oblE:'C.5',oblI:'C.5',delM:'T.5',trapU:'T.4',serr:'T.5'},mid:{gmax:'T.3',gmed:'T.3',trAbd:'S.4'}},'Повтор. Затем палку перекладывают в другую руку и делают в другую сторону.',{oth:{lat:.85,ql:.6,oblE:.5,oblI:.5,serr:.35}}],
     ['Возврат',1,{sel:{tri:'A.4'},oth:{ql:'A.6',oblE:'A.5',oblI:'A.5',delM:'T.5',serr:'T.4'},mid:{gmax:'T.3',gmed:'T.3',trAbd:'S.4'}},'Корпус снова вертикален.']])}]};
/* ссылки в текстах – номерами списка источников, как в остальных сценах */
const RF=t=>t.replace(/\[McGill 1991; McGill 1996\]/g,'['+S_WK0+', '+(S_WK0+1)+']').replace(/\[McGill 1991\]/g,'['+S_WK0+']').replace(/\[McGill 1996\]/g,'['+(S_WK0+1)+']').replace(/\[Vispute 2011; Ramirez-Campillo 2022\]/g,'['+(S_WK0+2)+', '+(S_WK0+3)+']').replace(/исследование 2023 года,/,'исследование 2023 года ['+(S_WK0+4)+'],');
sc.lim=RF(sc.lim);for(const V of sc.vars)for(const p of V.ph){p[3]=RF(p[3]);if(p[6])p[6]=RF(p[6])}
SCN.push(sc);
}
/*MOVE6-END*/
/* прямая мышца живота лежит под апоневрозами косых мышц: там, где у неё есть роль, апоневрозы скрываются */
/* источники, по которым настроена кинематика модели */
const S_RHY=SRC.length;SRC.push(
 {t:'Ludewig и соавт., 2009, J Bone Joint Surg Am 91(2):378–389. Движение ключицы, лопатки и плечевой кости при подъёме руки: 12 здоровых участников, датчики на костных штифтах.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2657311/',chk:true},
 {t:'Ordway и соавт., 1999, Spine 24(3):240–247. Сгибание, разгибание, выдвижение и втягивание головы: рентгенограммы 20 здоровых добровольцев, вклад каждого шейного сегмента.',u:'https://doi.org/10.1097/00007632-199902010-00008',chk:'сверено по резюме публикации'},
 {t:'Fujii и соавт., 2007, Eur Spine J 16(11):1867–1874. Поворот корпуса: МРТ поясничного отдела у 10 здоровых добровольцев, поворот каждого сегмента.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2223353/',chk:true},
 {t:'Fujimori и соавт., 2012, Spine 37(21):E1318–E1325. Поворот корпуса: компьютерная томография грудного отдела у 13 здоровых добровольцев.',u:'https://doi.org/10.1097/BRS.0b013e318267254b',chk:false},
 {t:'Amis и соавт., 2006, J Orthop Res. Движение надколенника при сгибании и разгибании колена: опыт на препаратах коленного сустава.',u:'https://doi.org/10.1002/jor.20268',chk:'сверено по резюме публикации'},
 {t:'DeFrate и соавт., 2007, J Biomech. Связка надколенника при сгибании колена под нагрузкой: МРТ 11 здоровых участников.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC1945121/',chk:'сверено по резюме публикации'},
 {t:'Van Roy и соавт., 2005, Ergonomics 48(11):1645–1656. Отклонение предплечья в локте при сгибании: 20 здоровых добровольцев, электромагнитные датчики.',u:'https://doi.org/10.1080/00140130500101361',chk:'сверено по резюме публикации'});
{const add=(ids,src,txt)=>SCN.forEach(sc=>{if(ids.includes(sc.id)){sc.src=[...new Set([...(sc.src||[]),...src])].sort((a,b)=>a-b);sc.lim=(sc.lim||'')+txt}});
 add(['a_flex','a_abd'],[S_RHY],' Лопатка и ключица на модели сопровождают подъём руки по средним измерениям у здоровых людей ['+S_RHY+']: к 120° подъёма лопатка повёрнута вверх примерно на 40° и наклонена назад примерно на 20°.');
 add(['a_abd'],[],' При подъёме через сторону плечевая кость поворачивается наружу – иначе её большой бугорок упирается в акромион; на модели этот поворот добавлен к подъёму прямой руки, в суставе он доходит примерно до 50° ['+S_RHY+'].');
 add(['a_nprot'],[S_RHY+1],' Выдвижение головы показано так, как его описывают рентгеновские измерения ['+(S_RHY+1)+']: нижние шейные позвонки сгибаются, верхние разгибаются до предела.');
 add(['a_trot'],[S_RHY+2,S_RHY+3],' Поворот распределён между позвонками по измерениям у здоровых людей: в поясничном отделе – около 1–2° на сегмент ['+(S_RHY+2)+'], основная часть – в грудном отделе ['+(S_RHY+3)+'].');
 add(['a_elb','a_elbx'],[S_RHY+6],' Центр сгибания локтя на модели стоит по суставным поверхностям костей, а ось направлена так, что согнутое предплечье ложится на плечо без отклонения в сторону. В измерениях отклонение предплечья наружу – в среднем 11,6° у мужчин и 16,7° у женщин при прямом локте и развёрнутой вверх ладони – уменьшалось по мере сгибания и к концу сменялось на 1,6–1,8° внутрь ['+(S_RHY+6)+'].');
 add(['a_kflex','a_kext'],[S_RHY+4,S_RHY+5],' Надколенник на модели наклоняется на 0,6–0,8 угла сгибания колена до прямого угла и до 0,9 в глубоком сгибании; в измерениях – около 0,7 ['+(S_RHY+4)+']. Длина его связки при сгибании почти не меняется ['+(S_RHY+5)+'].')}
/* азбука движений и осанка стоя, тесты на одной ноге, приседы и подъёмы на носки: тело держит равновесие над стопами */
SCN.forEach(sc=>{if(sc.kind||sc.seat||sc.lie)return;const wrap=f=>(S,P,c,V)=>{f(S,P,c,V);balPost(S,P,c,V)};
  if(!sc.rootFn&&!sc.vars.some(V=>V.rootFn)&&(sc.abc||/^(po_|te_apley|te_scap)/.test(sc.id)))sc.rootFn=balPost;
  else if(/^(te_one|te_heel|te_sls|f_raise|f_heels|k_squat|k_deep|te_squat)$/.test(sc.id)){if(sc.rootFn)sc.rootFn=wrap(sc.rootFn);sc.vars.forEach(V=>{if(V.rootFn)V.rootFn=wrap(V.rootFn)})}});
SCN.forEach(sc=>sc.vars.forEach(V=>{if(V.ph.some(p=>p[2]&&p[2].recAbd))V.hide=new RegExp((V.hide?V.hide.source+'|':'')+'^Aponeurosis of (external|internal) abdominal oblique')}));
SCN.forEach(sc=>sc.vars.forEach(V=>V.ph.forEach(p=>{const L={},R={};for(const k in p[2]){const v=p[2][k];R[k]=v[0];L[k]=v.length>1?+v.slice(1):LV[v[0]]}p[2]=R;p[4]=L})));
const mkSt=()=>({clr:[0,0],bones:Array.from({length:11},()=>new THREE.Matrix4()),pr:new THREE.Vector2(),tr:new THREE.Vector4(0,0,.95,1.3),leg:new THREE.Vector4(),nk:new THREE.Vector4(),root:new THREE.Matrix4(),tw:0,pv:new THREE.Vector2(),ank:new THREE.Vector2(),ks:new THREE.Vector2(),arch:new THREE.Vector2(),toe:new THREE.Vector2(),hab:new THREE.Vector4(),kv:new THREE.Vector2(),fev:new THREE.Vector2(),br:new THREE.Vector2(),hd:[new THREE.Vector4(),new THREE.Vector4()],hand:new THREE.Vector3(),hand2:new THREE.Vector3()});
const mv={on:false,mode:'act',side:2,sc:0,v:0,cmp:false,u:0,play:false,speed:1,phase:[-1,-1],colA:new Map(),colB:new Map(),marks:new Set(),ans:{},notes:{},seat:false,col:'load',colU:'load',f:1,f2:1,lq:-1,cv:0,gapsOn:false,free:{el:60,pl:60,ir:0,fx:40,ce:0,cp:0,nf:0,np:0,nt:0,ny:0,fwd:0,lean:0,hg:0,pt:0,tw:0,pr:90,wf:0,wd:0,fc:0,hip:0,knee:0,hab:0,hro:0,ank:0,br:0,bb:0,sit:false,both:false,legs:false},client:{name:'',note:''},ctx:{},st:[mkSt(),mkSt(),mkSt()]};
mv.mk={1:new Set(),2:new Set()};Object.defineProperty(mv,'marks',{get(){return mv.mk[mv.side]},set(v){mv.mk[mv.side]=v}});
const SIDEN={1:'левая',2:'правая'},mkTotal=()=>mv.mk[1].size+mv.mk[2].size;
const colDataB=new Uint8Array(NT),tColB=new THREE.DataTexture(colDataB,TW,TW,THREE.RGBAFormat,THREE.UnsignedByteType);
const sideOf=p=>p.c[0]>0?1:2;
const mkCache=new Map();
function mkParts(k,sd){const K=MK[k];if(K.opp&&sd)sd=3-sd;const ck=k+(K.both?0:sd||0);if(loaded&&mkCache.has(ck))return mkCache.get(ck);const out=[];parts.forEach((p,i)=>{if(p.loaded&&p.layer.id==='muscle'&&K.rx.test(p.en)&&(K.both||!sd||sideOf(p)===sd))out.push(i)});if(loaded)mkCache.set(ck,out);return out}
function curVar(){const sc=SCN[mv.sc];return sc.vars[mv.cmp?mv.cv:mv.v]}
const seatOf=sc=>sc.kind==='free'?(mv.free.sit?1:0):(sc.seat||0);
function freePose(){return freePoseOf({...mv.free,tru:2})}
function keyOfPart(i){const p=parts[i];if(!p||p.layer.id!=='muscle')return null;let first=null;const V=mv.on&&mv.mode==='act'?curVar():null,ph=V?(V.ph[mv.phase[0]]||V.ph[0])[2]:null,X=V?(V.ph[mv.phase[0]]||V.ph[0])[5]:null,D=V?SCN[mv.sc].vars[mv.v].diff:null;
  const os=!!(V&&!V.both&&sideOf(p)!==mv.side);let hit=null;for(const k in MK){const K=MK[k];if(!K.rx.test(p.en))continue;if(!first&&!K.opp&&!K.alt)first=k;if((ph&&ph[k])||(D&&D[k])||(X&&X[k])){if(K.both||!!K.opp===os)return k;if(!hit&&!K.opp)hit=k}}return hit||first}
const ARMK=['ce','cp','su','el','pl','ir','fx','pr','wf','wd','fc'],BODK=['lean','fwd','hip','knee','nf','nt','np','ny','tw','hg','pt','ank','flat','yaw','toe','hab','hro','kv','fev','br','bb','up','roll','pvr','pvo'],LEGO=['hipO','kneeO','ankO','flatO','toeO','habO','hroO','kvO','fevO'];
const PR0=90;/* поворот предплечья по умолчанию: ладонь к бедру */
function lerpArm(A,B,e,P){for(const f of ARMK){const d=f==='pr'?PR0:0,x=A[f]==null?d:A[f],y=B[f]==null?d:B[f];P[f]=x+(y-x)*e}if(!A.el&&!A.fx)P.pl=B.pl||0;if(!B.el&&!B.fx)P.pl=A.pl||0;return P}
function poseAt(K,u){let a=K[0],b=K[K.length-1];for(let i=0;i<K.length-1;i++)if(u>=K[i][0]&&u<=K[i+1][0]){a=K[i];b=K[i+1];break}
  const e0=b[0]>a[0]?(u-a[0])/(b[0]-a[0]):0,e=K.lin?e0:sm(e0),P=lerpArm(a[1],b[1],e,{});for(const f of BODK){const x=a[1][f]||0,y=b[1][f]||0;P[f]=x+(y-x)*e}for(const f of LEGO){const g=f.slice(0,-1),x=a[1][f]==null?a[1][g]||0:a[1][f],y=b[1][f]==null?b[1][g]||0:b[1][f];P[f]=x+(y-x)*e}for(const f of['ty0','ty1']){const d=f==='ty0'?.95:1.3,x=a[1][f]||d,y=b[1][f]||d;P[f]=x+(y-x)*e}
  {const fa=a[1].flat,fb=b[1].flat;if(fa==null&&fb!=null)P.flat=fb;else if(fb==null&&fa!=null)P.flat=fa;const ga=a[1].flatO==null?fa:a[1].flatO,gb=b[1].flatO==null?fb:b[1].flatO;if(ga==null&&gb!=null)P.flatO=gb;else if(gb==null&&ga!=null)P.flatO=ga}P.u=u;
  P.o=lerpArm(a[1].sym?a[1]:(a[1].o||P0),b[1].sym?b[1]:(b[1].o||P0),e,{});if(a[2])a[2](P,e);return P}
function phaseAt(V,u){for(let i=0;i<V.ph.length;i++)if(u<=V.ph[i][1])return i;return V.ph.length-1}
function bodyState(S,P){S.ks.set(0,0);const sx=mv.side===1?1:-1,h=-(P.hip||0)*D2R,k=(P.knee||0)*D2R,h2=-(P.hipO==null?P.hip||0:P.hipO)*D2R,k2=(P.kneeO==null?P.knee||0:P.kneeO)*D2R,fl=P.flat||0,fl2=P.flatO==null?fl:P.flatO,g=(P.ank||0)*D2R-fl*(h+k),g2=(P.ankO==null?P.ank||0:P.ankO)*D2R-fl2*(h2+k2);
  S.tr.set((P.lean||0)*D2R*sx,(P.fwd||0)*D2R,P.ty0||.95,P.ty1||1.3);if(mv.side===1){S.leg.set(h,k,h2,k2);S.ank.set(g,g2)}else{S.leg.set(h2,k2,h,k);S.ank.set(g2,g)}S.tw=(P.tw||0)*D2R*sx;S.pv.set((P.hg||0)*D2R,(P.pt||0)*D2R);{const t0=((P.toe||0)+(SCN[mv.sc].toe||0))*D2R,t1=P.toeO==null?t0:(P.toeO+(SCN[mv.sc].toe||0))*D2R;if(mv.side===1)S.toe.set(t0,t1);else S.toe.set(t1,t0)}S.nk.set((P.nf||0)*D2R,-(P.nt||0)*D2R*sx,(P.np||0)/100,(P.ny||0)*D2R*sx);
  {const o=(k)=>P[k+'O']==null?P[k]||0:P[k+'O'],A=[(P.hab||0),(P.hro||0),(P.kv||0),(P.fev||0)-fl*(P.hab||0)],B=[o('hab'),o('hro'),o('kv'),o('fev')-fl2*o('hab')],L=mv.side===1?A:B,Rr=mv.side===1?B:A;
   S.hab.set(L[0]*D2R,L[1]*D2R,-Rr[0]*D2R,-Rr[1]*D2R);S.kv.set(L[2]*D2R,-Rr[2]*D2R);S.fev.set(L[3]*D2R,-Rr[3]*D2R);S.br.set((P.br||0)/100,(P.bb||0)/100);_brG=S.br.x}}
function applyPose(S,P,V){const ot=3-mv.side;S.ks.set(0,0);S.bones.forEach(m=>m.identity());S.pr.set(0,0);bodyState(S,P);setPose(mv.side,P,S.bones,S.pr,S.hd);setPose(ot,P.o||P0,S.bones,S.pr,S.hd);
  S.clr[0]=_clr[0];S.clr[1]=_clr[1];S.hand.copy(posePoint(mv.side,5,M.rig[mv.side].hand,S));S.hand2.copy(posePoint(ot,5,M.rig[ot].hand,S));S.P=P;S.root.identity();S.bal=0;const sc=SCN[mv.sc],rf=(V&&V.rootFn)||sc.rootFn;if(rf&&mv.ctx.sc===sc)rf(S,P,mv.ctx,V);kneeFree(S)}
function mvState(k,vi,u){const S=mv.st[k],sc=SCN[mv.sc],V=sc.vars[vi];if(sc.kind==='free'){applyPose(S,freePose());S.vi=0;return 0}applyPose(S,poseAt(V.K,u),V);S.vi=vi;return phaseAt(V,u)}
/* ---------- кисть на опоре: положение и разворот ладони ---------- */
const RNGH={el:[-60,175],pl:[-30,135],fx:[0,150],ir:[-85,95],pr:[0,180],wf:[-80,80],wd:[-25,35]};
/* рамка ладони в координатах тела: c – середина ладонной поверхности, n – из ладони наружу, f – к пальцам, t – поперёк ладони */
function palmFrame(sd,S){/* рамка ладони не зависит от того, согнуты ли пальцы: в кулаке точки ладони уезжают и нормаль получается с наклоном */const hdv=(S&&S.hd?S.hd:U.uHd.value)[sd-1],z0=hdv.z;hdv.z=0;const R=M.rig[sd],w=R.wr,fa=R.fa,pn=R.pn,h=R.hand,a=[w[0]+fa[0]*.03,w[1]+fa[1]*.03,w[2]+fa[2]*.03],c0=posePoint(sd,5,a,S),
  f=posePoint(sd,5,[a[0]+fa[0]*.02,a[1]+fa[1]*.02,a[2]+fa[2]*.02],S).sub(c0).normalize(),n=posePoint(sd,5,[a[0]+pn[0]*.02,a[1]+pn[1]*.02,a[2]+pn[2]*.02],S).sub(c0).normalize();
  const out={c:posePoint(sd,5,[h[0]+pn[0]*.014,h[1]+pn[1]*.014,h[2]+pn[2]*.014],S),heel:posePoint(sd,5,[w[0]+fa[0]*.025+pn[0]*.014,w[1]+fa[1]*.025+pn[1]*.014,w[2]+fa[2]*.025+pn[2]*.014],S),n,f,t:new THREE.Vector3().crossVectors(f,n).normalize()};hdv.z=z0;return out}
/* подбор руки: sp.p – куда прийти ладонью, sp.n – куда смотрит ладонь, sp.ax – ось рукоятки в кулаке, sp.f – куда направлены пальцы; всё в координатах тела */
function aimHand(sd,P,S,sp){const TR0=trunkPt(new THREE.Vector3(0,.98,-.02),S),TR1=trunkPt(new THREE.Vector3(0,1.3,-.02),S),TRL=Math.max(.05,TR1.y-TR0.y);const g=k=>P[k]==null?(k==='pr'?PR0:0):P[k],pr0=sp.pr0==null?110:sp.pr0,RK=['el','pl','fx','ir'],v0={};for(const k of RK)v0[k]=g(k);const dirOf=(el,pl)=>{const a=el*D2R,b=pl*D2R;return[Math.cos(b)*Math.sin(a),-Math.cos(a),Math.sin(b)*Math.sin(a)]},d0=dirOf(v0.el,v0.pl);const lim=k=>k==='wf'&&(sp.wfMin!=null||sp.wfMax!=null)?[sp.wfMin==null?-80:sp.wfMin,sp.wfMax==null?80:sp.wfMax]:RNGH[k];
  const cost=(ori)=>{setPose(sd,P,S.bones,S.pr,S.hd);const F=palmFrame(sd,S);let e=0;if(sp.p){const dv=(sp.heel?F.heel:F.c).clone().sub(sp.p);let d2=dv.lengthSq();if(sp.tw!=null&&sp.n){const dn=dv.dot(sp.n);d2=dn*dn+sp.tw*(d2-dn*dn)}e+=(sp.wp==null?1:sp.wp)*d2*1e4}
    if(ori){if(sp.n)e+=(sp.wn==null?3:sp.wn)*(1-F.n.dot(sp.n));if(sp.ax)e+=(sp.wa==null?3:sp.wa)*(1-Math.abs(F.t.dot(sp.ax)));if(sp.f)e+=(sp.wf==null?.8:sp.wf)*(1-F.f.dot(sp.f))}
    const a=(g('pr')-pr0)/90,b=g('wf')/70,d2=g('wd')/30,i=g('ir')/80;e+=.25*a*a+.5*b*b+.4*d2*d2+.2*i*i;{const E=posePoint(sd,3,M.rig[sd].el,S),t=Math.max(0,Math.min(1,(E.y-TR0.y)/TRL)),cx=TR0.x+(TR1.x-TR0.x)*t,cz=TR0.z+(TR1.z-TR0.z)*t,q=Math.hypot((E.x-cx)/(.2+.02*t),(E.z-cz)/.15);if(E.y>TR0.y-.08&&E.y<TR1.y+.1&&q<1)e+=120*(1-q)*(1-q);/* локоть не уходит под опору, на которой лежит кисть */if(sp.upv&&sp.p){const hE=E.clone().sub(sp.p).dot(sp.upv);if(hE<.03)e+=2e4*(.03-hE)*(.03-hE)}}/* близость к исходной позе: плечо – по углу между направлениями (одна и та же поза записывается разными парами углов), локоть и поворот – по разнице углов */
    {const rg=sp.reg==null?.3:sp.reg,d1=dirOf(g('el'),g('pl')),an=Math.acos(Math.max(-1,Math.min(1,d1[0]*d0[0]+d1[1]*d0[1]+d1[2]*d0[2])))/D2R/50;e+=rg*1.5*an*an;for(const k of['fx','ir']){const q=(g(k)-v0[k])/50;e+=rg*q*q}}return e};
  const run=(keys,ori,step)=>{const dg=keys.includes('ir')&&keys.includes('pr');let best=cost(ori);for(let it=0;it<120&&step>.2;it++){let imp=false;const x0=keys.map(g);for(const k of keys)for(const d of[step,-step]){const o=g(k),L=lim(k),n=Math.max(L[0],Math.min(L[1],o+d));if(n===o)continue;P[k]=n;const e=cost(ori);if(e<best-1e-6){best=e;imp=true}else P[k]=o}/* поворот плеча и поворот предплечья при прямой руке дают одно и то же: спуск по одной оси в такой «долине» застревает */if(dg)for(const d of[step,-step]){const o1=g('ir'),o2=g('pr'),L1=lim('ir'),L2=lim('pr'),n1=Math.max(L1[0],Math.min(L1[1],o1-d)),n2=Math.max(L2[0],Math.min(L2[1],o2+d));if(n1===o1||n2===o2)continue;P.ir=n1;P.pr=n2;const e=cost(ori);if(e<best-1e-6){best=e;imp=true}else{P.ir=o1;P.pr=o2}}/* шаг по найденному направлению: вдоль «долины», где одна ось сама по себе не даёт выигрыша */
      if(imp){const x1=keys.map(g);keys.forEach((k,i)=>{const L=lim(k);P[k]=Math.max(L[0],Math.min(L[1],x1[i]+(x1[i]-x0[i])))});const e=cost(ori);if(e<best-1e-6)best=e;else keys.forEach((k,i)=>{P[k]=x1[i]})}else step*=.5}return best};
  const keys=sp.keys||['el','pl','fx','ir','pr','wf'];if(sp.p)run(['el','pl','fx'].filter(k=>keys.includes(k)),false,10);
  /* несколько стартов по повороту предплечья: спуск по координатам застревает в «вывернутой» руке */
  const base={};for(const k of keys)base[k]=g(k);let bestE=1e9,bestP=null;for(const st of(sp.one?[null]:[null,[90,0],[170,0],[170,-70],[30,0],[pr0,-25,25],[pr0,-10,-10]])){for(const k of keys)P[k]=base[k];if(st!=null){if(!keys.includes('pr'))continue;if(st[2]!=null&&!keys.includes('ir'))continue;P.pr=st[0];if(keys.includes('wf'))P.wf=Math.max(lim('wf')[0],Math.min(lim('wf')[1],st[1]));if(st[2]!=null)P.ir=st[2]}const e=run(keys,true,sp.step||12);if(e<bestE-1e-4){bestE=e;bestP={};for(const k of keys)bestP[k]=P[k]}}
  for(const k of keys)P[k]=Math.round(bestP[k]*10)/10;if(keys.includes('pl')&&keys.includes('el')){/* одна и та же поза плеча записывается двумя способами; берётся запись ближе к исходной, чтобы переход между позами не шёл через корпус */const el=g('el'),pl=g('pl'),alt=pl+(pl<0?180:-180);if(Math.abs(alt-v0.pl)+Math.abs(-el-v0.el)<Math.abs(pl-v0.pl)+Math.abs(el-v0.el)-15){P.el=-el;P.pl=alt}}setPose(sd,P,S.bones,S.pr,S.hd);return bestE}
/* точка и нормаль передней поверхности бедра на доле t от таза к колену */
function thighSpot(q,t,S,dx){const R=M.rig[q],h=R.hip,k=R.kn,a=[h[0]+(k[0]-h[0])*t+(dx||0),h[1]+(k[1]-h[1])*t,h[2]+(k[2]-h[2])*t],c=legPoint(q,a,S,true),n=legPoint(q,[a[0],a[1],a[2]+.05],S,true).sub(c).normalize(),d=legPoint(q,k,S,true).sub(legPoint(q,h,S,true)).normalize(),r=.092-.036*Math.min(1,t);return{p:c.clone().addScaledVector(n,r+.006),n,d}}
const _hpi=new THREE.Matrix4();
/* проход по ключевым позам сцены: кисти, которые лежат на опоре или держат рукоятку, доворачиваются ладонью */
function handPass(sc,c,S){const H=typeof HSPEC!=='undefined'&&HSPEC[sc.id];if(!H)return;const sd=mv.side,ot=3-sd,done=new Set();
  const snap=P=>P._a0||(P._a0=ARMK.reduce((r,k)=>{if(P[k]!=null)r[k]=P[k];return r},{})),AK=['el','pl','fx','ir','pr','wf'];
  sc.vars.forEach((V,vi)=>{V.K.forEach((kf,ki)=>{const Q=kf[1];if(Q===P0||done.has(Q))return;done.add(Q);const sp=H(V,vi,Q,ki,c);if(!sp)return;snap(Q);
    const symB=!(Q.tw||Q.lean||Q.yaw||Q.roll||Q.ny||Q.nt)&&LEGO.every(k=>Q[k]==null||Q[k]===(Q[k.slice(0,-1)]||0));
    for(const [who,q] of[['M',sd],['O',ot]]){let s0=sp[who];if(!s0)continue;if(who==='O'&&Q.sym&&sp.O===sp.M&&symB)continue;/* симметричная поза: вторая рука – зеркало первой */if(who==='O'){if(Q.sym){/* руки решаются по отдельности: при повороте корпуса или разных ногах зеркало не годится */Q.sym=false;Q.o={...Q._a0};Q._oc=1}else if(!Q.o||Q.o===P0||!Q._oc){Q.o={...(Q.o||{})};Q._oc=1}}const P=who==='M'?Q:Q.o,a0=snap(P),rst=()=>{for(const k of AK)if(a0[k]==null)delete P[k];else P[k]=a0[k]};
      /* подбор – один раз на позу и сторону; дальше найденные значения просто возвращаются на место */
      if(P._sv&&P._sv.sd===sd){for(const k of AK)if(P._sv.v[k]==null)delete P[k];else P[k]=P._sv.v[k];continue}rst();
      let tUse=s0.thigh;const thT=(o,t)=>{const T=thighSpot(s0.leg==='X'?3-q:q,t,S,(s0.dx||0)*(q===1?1:-1)*(s0.leg==='X'?-1:1));o.p=T.p;o.n=T.n.clone().negate();o.f=s0.fx?T.d.clone().multiplyScalar(-1):T.d};
      for(let pass=0;pass<2;pass++){applyPose(S,{...Q,o:Q.sym?Q:(Q.o||P0)},V);_hpi.copy(S.root).invert();const F=palmFrame(q,S),wd=a=>new THREE.Vector3(a[0],a[1],a[2]).transformDirection(_hpi).normalize(),sgq=q===1?1:-1,o={keys:s0.keys,pr0:s0.pr0,wn:s0.wn!=null?s0.wn:(s0.fit?40:undefined),wa:s0.wa,wf:s0.wf,wp:s0.wp,heel:s0.heel,wfMin:s0.wfMin!=null?s0.wfMin:(s0.flat||s0.thigh!=null?-85:null),wfMax:s0.wfMax!=null?s0.wfMax:(s0.flat||s0.thigh!=null?10:null),reg:s0.reg,tw:s0.tw!=null?s0.tw:(s0.flat&&s0.y!=null?.08:null)};
        if(s0.pt){const t=s0.pt(S,q,c);o.p=t.p;if(t.n)o.n=t.n;if(t.f)o.f=t.f}
        else if(s0.thigh!=null)thT(o,tUse);
        else{if(s0.flat){const up=s0.flat<0;o.n=wd([0,up?1:-1,0]);if(s0.y!=null)o.upv=wd([0,1,0]);if(up){o.wfMin=-30;o.wfMax=30}if(s0.y!=null){const cw=(s0.heel?F.heel:F.c).clone().applyMatrix4(S.root);cw.y=s0.y+(up?.03:.004);o.p=cw.applyMatrix4(_hpi)}else o.p=(s0.heel?F.heel:F.c).clone();const f0=s0.fd?wd(s0.fd):F.f.clone().addScaledVector(o.n,-F.f.dot(o.n));if(f0.lengthSq()>.04)o.f=f0.normalize()}
          else{o.p=F.c.clone();if(s0.n)o.n=s0.b?new THREE.Vector3(s0.n[0]*(s0.mir?sgq:1),s0.n[1],s0.n[2]).normalize():wd([s0.n[0]*(s0.mir?sgq:1),s0.n[1],s0.n[2]]);if(s0.grip)o.ax=s0.b?new THREE.Vector3(s0.grip[0],s0.grip[1],s0.grip[2]).normalize():wd(s0.grip);if(s0.f)o.f=s0.b?new THREE.Vector3(s0.f[0]*(s0.mir?sgq:1),s0.f[1],s0.f[2]).normalize():wd([s0.f[0]*(s0.mir?sgq:1),s0.f[1],s0.f[2]])}}
        aimHand(q,P,S,o);
        /* рука не дотягивается до заданного места на бедре – ладонь ложится ближе к тазу: иначе подбор жертвует разворотом кисти */
        if(s0.thigh!=null)for(let tr=0;tr<5&&tUse>.26&&palmFrame(q,S).c.distanceTo(o.p)>.018;tr++){tUse-=.06;thT(o,tUse);rst();aimHand(q,P,S,o)}
        /* не достаёт до опоры – доворачивается корпус (s0.fit=[ключ позы, шаг, предел]) */
        if(pass===1&&s0.fit&&s0.flat&&s0.y!=null){const gapY=()=>{applyPose(S,{...Q,o:Q.sym?Q:(Q.o||P0)},V);const F3=palmFrame(q,S);return Math.abs((s0.heel?F3.heel:F3.c).applyMatrix4(S.root).y-s0.y-.004)},again=()=>{rst();applyPose(S,{...Q,o:Q.sym?Q:(Q.o||P0)},V);_hpi.copy(S.root).invert();const F2=palmFrame(q,S),cw=(s0.heel?F2.heel:F2.c).clone().applyMatrix4(S.root);cw.y=s0.y+.004;o.p=cw.applyMatrix4(_hpi);o.n=wd([0,-1,0]);aimHand(q,P,S,o);return gapY()};
          let e=gapY();const k=s0.fit[0],v0=Q[k]||0;for(let d=s0.fit[1];Math.abs(d)<=s0.fit[2]&&e>.012;d+=s0.fit[1]){Q[k]=v0+d;const e2=again();if(e2>e-.0005){Q[k]=v0+d-s0.fit[1];again();break}e=e2}}}P._sv={sd,v:AK.reduce((r,k)=>{if(P[k]!=null)r[k]=P[k];return r},{})}}})})}
/* подбор позы руки: точка кости должна прийти в цель */
const RNG={el:[0,160],pl:[-20,130],fx:[0,150],ir:[-70,90],ce:[0,28]};
function reach(sd,P,tgt,S,keys,bone,pt){if(pt==='el')keys=keys.filter(k=>k!=='fx');const R=M.rig[sd],p=pt==='el'?R.el:R.hand,f=()=>{setPose(sd,P,S.bones,S.pr,S.hd);return posePoint(sd,bone||5,p,S).distanceTo(tgt)};let best=f(),step=10;
  for(let it=0;it<60&&best>.003&&step>.15;it++){let imp=false;for(const k of keys)for(const d of[step,-step]){const o=P[k]||0,n=Math.max(RNG[k][0],Math.min(RNG[k][1],o+d));if(n===o)continue;P[k]=n;const e=f();if(e<best-1e-5){best=e;imp=true}else P[k]=o}if(!imp)step*=.5}
  setPose(sd,P,S.bones,S.pr,S.hd);return best}
/* рабочая поза варианта – та, что удерживается; промежуточные позы шага не в счёт */
function workPose(V){const K=V.K;for(let i=1;i<K.length-1;i++)if(K[i][1]===K[i+1][1]&&K[i][1]!==K[0][1])return K[i][1];return K[Math.min(2,K.length-1)][1]}
function mvPrep(){/* опорные точки сцены и подгонка поз под реквизит */
  const sc=SCN[mv.sc],R=M.rig[mv.side],sg=mv.side===1?1:-1,S=mv.st[2],E=M.eye&&M.eye[1]?M.eye[1].c:[.03,1.62,.07],c=mv.ctx={sg,R,sc,eyeR:E};
  S.tw=0;S.pv.set(0,0);S.ank.set(0,0);S.toe.set(0,0);const seat=seatOf(sc);mv.seat=!!(seat||sc.lie);const leg0=seat===2?CAR:SIT;c.toe=new THREE.Vector3(0,M.min[1],R.kn[2]+.13);c.toeR=[R.kn[0],M.min[1]+.004,R.ank[2]+.1];
  c.wheelC=new THREE.Vector3(0,R.gh[1]-.13,R.gh[2]+.5);c.rim=(deg,dz)=>{const t=deg*D2R,r=.185;return new THREE.Vector3(sg*r*Math.sin(t),c.wheelC.y+r*Math.cos(t)*Math.cos(25*D2R),c.wheelC.z+(dz||0)+r*Math.cos(t)*Math.sin(25*D2R)-.012)};
  if(seat){const h=-(leg0.hip)*D2R,k=leg0.knee*D2R;S.bones.forEach(m=>m.identity());S.pr.set(0,0);S.tr.set(0,0,.95,1.3);S.leg.set(h,k,h,k);S.nk.set(0,0,0,0);
    const f=.62,T=legPoint(mv.side,[R.hip[0]+(R.kn[0]-R.hip[0])*f+sg*.02,R.hip[1]+(R.kn[1]-R.hip[1])*f,R.hip[2]+.118],S,true);c.lapT=T.clone();reach(mv.side,LAP,T,S,['el','fx']);
    sc.vars.forEach(V=>V.K&&V.K.forEach(q=>{if(q[1].lap)for(const a of ARMK)if(a in LAP)q[1][a]=LAP[a]}))}
  if(!sc.kind)sc.vars.forEach((V,vi)=>{const W=workPose(V);S.bones.forEach(m=>m.identity());S.pr.set(0,0);bodyState(S,W);c.W=W;c.V=V;
    c.eye=neckPoint([0,E[1],E[2]],S);c.ear=neckPoint([sg*.074,E[1]-.012,E[2]-.088],S);
    /* если рукой до цели не достать – корпус наклоняется сильнее и ноги сгибаются глубже, пока кисть не дотянется */
    const fitE=s=>{const t=s.t(c);reach(mv.side,W,t,S,s.k,s.b,s.p);const h=posePoint(mv.side,s.b||5,s.p==='el'?R.el:R.hand,S);return Math.hypot(h.y-t.y,h.z-t.z)};
    if(V.fit&&V.solve){const s=V.solve[0];let e=fitE(s);for(const f of V.fit){const key=f[0],v0=W[key]||0,h0=W.hip||0;for(let d=f[1];d<=f[2]&&e>.012;d+=f[1]){W[key]=v0+d;if(f[3])W.hip=h0+d*f[3];const e2=fitE(s);if(e2>e-.0005){W[key]=v0+d-f[1];if(f[3])W.hip=h0+(d-f[1])*f[3];fitE(s);break}e=e2}}}
    if(V.solve)V.solve.forEach(s=>{V._res=fitE(s)});
    if(sc.id==='shelf'&&vi===1){let lo=0,hi=22;for(let it=0;it<14;it++){const l=(lo+hi)/2;W.lean=l;applyPose(S,{...W,o:P0},V);if(S.hand.y<c.H0.y)lo=l;else hi=l}}
    if(vi===0){applyPose(S,{...W,o:W.sym?W:(W.o||P0)},V);c.H0=S.hand.clone();c.elb0=posePoint(mv.side,3,R.el,S);c.deskY=c.H0.y-.045;c.deskZ=R.gh[2]+.2}});
  if(sc.prep)sc.prep(c,S);
  if(!sc.kind)handPass(sc,c,S);if(OARM[sc.id])oArmPrep(c,S);if(sc.asPrep)sc.asPrep(c,S);
  if(seat){const h=-(leg0.hip)*D2R,k=leg0.knee*D2R;S.leg.set(h,k,h,k);c.floorY=Math.min(legPoint(mv.side,[R.kn[0],M.min[1],R.kn[2]+.08],S).y,legPoint(mv.side,[R.ank[0],M.min[1],R.ank[2]-.045],S).y);c.footZ=legPoint(mv.side,[R.kn[0],M.min[1],R.kn[2]+.08],S).z;c.seatY=R.hip[1]-.1}}
/* реквизит */
const props={},propG=new THREE.Group();propG.matrixAutoUpdate=false;scene.add(propG);const WORLD_PROPS={bed:1,pillow:1,bar:1,bench:1,pfloor:1,water:1,wA:1,wB:1,wC:1,wD:1,wE:1,wF:1,wR:1,wS:1};
function mkProps(){if(props.shelf)return;const mat=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o||.9}),box=(c,o)=>new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat(c,o));
  props.shelf=box(0x566a82);props.shelf.scale.set(.46,.014,.2);props.desk=box(0x4a5c72,.82);props.seat=box(0x39475a);props.back=box(0x39475a,.75);props.lumb=box(0x6f86a3);props.floor=box(0x2a3442,.8);
  props.tool=new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,.17,14),mat(0xd0a24a));props.tool.rotation.x=Math.PI/2;
  props.wheel=new THREE.Mesh(new THREE.TorusGeometry(.185,.013,10,40),mat(0x6f86a3));props.wheel.rotation.x=25*D2R;
  props.phone=box(0x9fb3c8);props.phone.scale.set(.07,.14,.009);props.bag=box(0xa8743c);props.bag.scale.set(.08,.2,.26);
  props.strap=new THREE.Mesh(new THREE.TorusGeometry(.1,.008,8,32),mat(0xa8743c));props.strap.rotation.y=Math.PI/2;props.ceil=box(0x566a82,.8);props.ceil.scale.set(.9,.014,.5);
  const cyl=(c,r)=>new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,12),mat(c)),sph=(c,r)=>new THREE.Mesh(new THREE.SphereGeometry(r,18,14),mat(c));
  props.bed=box(0x3a4a5e,.9);props.pillow=box(0x8fa3b8,.9);props.pfloor=box(0x2a3442,.85);props.bench=box(0x39475a,.9);props.water=box(0x3f8fd0,.28);
  props.bar=cyl(0x9fb3c8,.016);props.bar.rotation.z=Math.PI/2;props.bar.scale.y=1.3;props.barbell=cyl(0x9fb3c8,.014);props.barbell.rotation.z=Math.PI/2;props.barbell.scale.y=1.5;
  props.bagA=box(0xa8743c);props.bagB=box(0xa8743c);props.child=new THREE.Group();{const b=sph(0xd9a98a,.13);b.scale.set(1,1.5,.9);const h=sph(0xd9a98a,.085);h.position.set(0,.27,0);props.child.add(b,h)}
  props.stick=cyl(0xd0a24a,.012);props.laptop=new THREE.Group();{const b=box(0x9fb3c8);b.scale.set(.32,.012,.22);const l=box(0x566a82);l.scale.set(.32,.2,.01);l.position.set(0,.1,.115);l.rotation.x=.3;props.laptop.add(b,l)}
  props.sill=box(0x39475a,.85);props.ball=sph(0xcdb9a6,.095);props.table=box(0x4a5c72,.85);props.pack=box(0xa8743c);props.strap2=new THREE.Mesh(new THREE.TorusGeometry(.1,.008,8,32),mat(0xa8743c));props.strap2.rotation.y=Math.PI/2;
  props.wA=box(0x39475a,.9);props.wB=box(0x39475a,.9);props.wC=box(0x4a5c72,.85);props.wD=box(0x4a5c72,.85);props.wE=box(0x8fa3b8,.9);props.wF=box(0x8fa3b8,.9);props.wR=cyl(0x8fa3b8,.5);props.wR.rotation.z=Math.PI/2;props.wS=cyl(0x8fa3b8,.5);props.wS.rotation.z=Math.PI/2;props.load=box(0xa8743c);props.cush=box(0x8fa3b8,.9);props.roll=cyl(0x8fa3b8,.07);props.roll.rotation.z=Math.PI/2;props.shaft=cyl(0xd0a24a,.013);props.blade=box(0x9fb3c8);props.plA=cyl(0x566a82,.2);props.plA.rotation.z=Math.PI/2;props.plA.scale.y=.04;props.plB=cyl(0x566a82,.2);props.plB.rotation.z=Math.PI/2;props.plB.scale.y=.04;
  for(const k in props){props[k].visible=false;props[k].renderOrder=1;props[k].userData.q0=props[k].quaternion.clone();(WORLD_PROPS[k]?scene:propG).add(props[k])}}
/* реквизит, который держат в руках, не наклоняется вместе с телом, когда оно ищет равновесие */
const PROP_UP=['load','table','child','cush'],_pq=new THREE.Quaternion(),_px=new THREE.Vector3(1,0,0);
/* пол и коврик подгоняются под тело: по всему движению варианта собираются нижние точки тела, и плоскость растягивается так, чтобы под ними был пол */
const _ffC={};
function fitFloor(S){const p=props.pfloor;if(!p||!p.visible||!mv.st[2]||S===mv.st[2])return;const sc=SCN[mv.sc];if(!sc||sc.kind)return;const key=sc.id+':'+S.vi+':'+mv.side;let b=_ffC[key];
  if(!b){const top=p.position.y+p.scale.y/2,T=mv.st[2],w=v=>v.applyMatrix4(T.root);b=[1e9,-1e9,1e9,-1e9];
    try{for(let i=0;i<=10;i++){mvState(2,S.vi,i/10);const pts=[];for(const q of[1,2]){const R=M.rig[q];pts.push(w(posePoint(q,3,R.gh,T)),w(posePoint(q,3,R.el,T)),palmFrame(q,T).c.clone().applyMatrix4(T.root),w(legPoint(q,R.hip,T,true)),w(legPoint(q,R.kn,T,true)),w(legPoint(q,R.ank,T)),w(legPoint(q,[R.ank[0],R.ank[1]-.04,R.ank[2]+.16],T)))}
      pts.push(w(neckPoint([0,1.6,-.02],T)),w(neckPoint([0,1.72,-.03],T)));for(const v of pts)if(v.y<top+.45){b[0]=Math.min(b[0],v.x);b[1]=Math.max(b[1],v.x);b[2]=Math.min(b[2],v.z);b[3]=Math.max(b[3],v.z)}}}catch(e){b=null}
    _ffC[key]=b||[0,0,0,0];b=_ffC[key]}
  if(b[1]<b[0])return;const m=.16,x0=p.position.x-p.scale.x/2,x1=p.position.x+p.scale.x/2,z0=p.position.z-p.scale.z/2,z1=p.position.z+p.scale.z/2,
    nx0=Math.min(x0,b[0]-m),nx1=Math.max(x1,b[1]+m),nz0=Math.min(z0,b[2]-m),nz1=Math.max(z1,b[3]+m);
  if(nx0<x0||nx1>x1||nz0<z0||nz1>z1){p.position.x=(nx0+nx1)/2;p.position.z=(nz0+nz1)/2;p.scale.x=nx1-nx0;p.scale.z=nz1-nz0}}
function mvProps(S){for(const k of PROP_UP)if(props[k]&&props[k].userData.q0)props[k].quaternion.copy(props[k].userData.q0);for(const k in WORLD_PROPS)if(/^w[A-Z]$/.test(k)&&props[k]&&props[k].userData.q0)props[k].quaternion.copy(props[k].userData.q0);mvProps0(S);fitFloor(S);if(S.bal){_pq.setFromAxisAngle(_px,-S.bal);for(const k of PROP_UP)if(props[k]&&props[k].visible)props[k].quaternion.premultiply(_pq)}gnMarks(S)}
const _pm=new THREE.Matrix4(),_py=new THREE.Vector3(0,1,0);
/* плоский предмет лежит в ладони: длинной стороной к пальцам, лицевой – от ладони */
function palmProp(p,S,sd,df,dn){const F=palmFrame(sd,S);p.position.copy(F.c).addScaledVector(F.n,dn==null?.012:dn).addScaledVector(F.f,df==null?.03:df);_pm.makeBasis(F.t,F.f,F.n);p.quaternion.setFromRotationMatrix(_pm);return p}
/* рукоятка в кулаке: вдоль поперечной оси ладони */
function gripProp(p,S,sd,dn){const F=palmFrame(sd,S);p.position.copy(F.c).addScaledVector(F.n,dn==null?.026:dn);p.quaternion.setFromUnitVectors(_py,F.t);return p}
function mvProps0(S){for(const k in props)props[k].visible=false;if(!(mv.on&&mv.mode==='act'))return;const sc=SCN[mv.sc],id=sc.id,c=mv.ctx,R=c.R,V=sc.vars[S.vi]||sc.vars[0],show=(k,x,y,z)=>{const p=props[k];p.visible=true;p.position.set(x,y,z);return p};
  if(id==='shelf')show('shelf',c.H0.x,c.H0.y-.05,c.H0.z+.15);
  if(id==='tool')gripProp(show('tool',0,0,0),S,mv.side);
  if(seatOf(sc)){const car=sc.seat===2,sy=c.seatY;props.back.rotation.set(0,0,0);show('floor',0,c.floorY-.012,c.footZ-.05).scale.set(.6,.012,.6);
    if(V.rec){const bz=trunkPt(new THREE.Vector3(0,1.34,-.135),S).z-.03,z1=R.hip[2]+.13;show('seat',0,sy-.025,(bz+z1)/2).scale.set(.46,.05,z1-bz);show('back',0,sy+.36,bz-.015).scale.set(.44,.72,.03)}
    else{show('seat',0,sy-.025,R.hip[2]+.1).scale.set(.46,.05,.5);
    if(car||V.back){show('back',0,sy+.3,R.hip[2]-.165).scale.set(.44,.62,.03);if(V.back)show('lumb',0,R.hip[1]+.2,R.hip[2]-.135).scale.set(.3,.11,.05)}}}
  if(id==='desk'&&!V.nodesk){const dy=V.dy||0,z0=c.deskZ,z1=c.H0.z+.42;show('desk',0,c.deskY+dy-.011,(z0+z1)/2).scale.set(1.0,.022,z1-z0)}
  const sg=c.sg,O3=(x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(S.root);
  if(V.laptop)show('laptop',0,c.lapT.y-.015,c.lapT.z+.05);
  if(V.door){const e=posePoint(mv.side,3,R.el,S);show('sill',e.x+sg*.06,e.y-.045,e.z+.1).scale.set(.1,.03,.5)}
  if(V.bags){show('bagA',S.hand.x,S.hand.y-.19,S.hand.z).scale.set(.1,.24,.24);if(V.bags>1)show('bagB',S.hand2.x,S.hand2.y-.19,S.hand2.z).scale.set(.1,.24,.24)}
  if(V.child){const e=posePoint(mv.side,3,R.el,S),w=sm((mv.u-.12)/.26),p=show('child',(e.x+S.hand.x)/2+sg*.03,(e.y+S.hand.y)/2+.15,(e.z+S.hand.z)/2+.05);p.scale.setScalar(.66*(.2+.8*w))}
  if(V.pack){const w=sm((mv.u-.12)/.26);[[1,'strap'],[2,'strap2']].forEach(a=>{const ac=posePoint(a[0],2,M.rig[a[0]].ac,S),st=show(a[1],ac.x,ac.y-.16,ac.z-.02);st.scale.set(.9,1.75,1);st.material.opacity=.9*w});show('pack',0,R.gh[1]-.2,R.gh[2]-.2).scale.set(.3,.42,.14);props.pack.material.opacity=.9*w}
  if(id==='mop'){const a=S.hand.clone(),b=new THREE.Vector3(a.x,.02,a.z+.8),d=b.clone().sub(a),L=d.length(),p=show('stick',(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);p.scale.y=L+.3;p.quaternion.setFromUnitVectors(_v.set(0,1,0),d.normalize())}
  if(V.ball){const m=S.hand.clone().add(S.hand2).multiplyScalar(.5);show('ball',0,m.y-(V.ball>1?.1:.02),m.z+(V.ball>1?.02:.1))}
  if(V.table){const m=S.hand.clone().add(S.hand2).multiplyScalar(.5);show('table',0,m.y-.07,m.z+.18).scale.set(.75,.06,.7)}
  if(id==='sl_side'){const lo=.785;show('bed',0,lo-.03,.2).scale.set(2.3,.06,1.5);show('pillow',sg*.62,lo+.07,-.02).scale.set(.44,.13,.4)}
  if(id==='sl_prone'){show('bed',0,.83,.1).scale.set(1.0,.06,2.3);show('pillow',0,.875,.68).scale.set(.5,.05,.36)}
  if(id==='pushup'||id==='plank')show('pfloor',0,-.012,.75).scale.set(1.1,.02,2.3);
  if(id==='bench'){show('bench',0,.83,-.1).scale.set(.3,.06,1.25);show('pfloor',0,.5,.3).scale.set(1.1,.02,2.0);const m=S.hand.clone().add(S.hand2).multiplyScalar(.5);show('barbell',0,m.y,m.z+.03)}
  if(id==='pullup')show('bar',0,2.2+.02,0);
  if(id==='swim')show('water',0,1.05,.2).scale.set(1.6,.01,3.0);
  if(id==='drive')show('wheel',c.wheelC.x,c.wheelC.y,c.wheelC.z+(V.dz||0));
  if(id==='phone')palmProp(show('phone',0,0,0),S,mv.side,.045);
  if(id==='desk'&&oMode(sc)==='phone'&&OARM.desk.ok(V)){const ear=neckPoint([-c.sg*.074,c.eyeR[1]-.012,c.eyeR[2]-.088],S),p=show('phone',ear.x-c.sg*.02,ear.y-.04,ear.z+.022);p.rotation.order='ZXY';p.rotation.set(-.4,Math.PI/2,S.nk.y)}
  if(id==='ear'){const ear=neckPoint([c.sg*.074,c.eyeR[1]-.012,c.eyeR[2]-.088],S),p=show('phone',ear.x+c.sg*.02,ear.y-.04,ear.z+.022);p.rotation.order='ZXY';p.rotation.set(-.4,Math.PI/2,S.nk.y)}
  if(id==='over'){const a=palmFrame(mv.side,S),b=palmFrame(3-mv.side,S),m=a.c.clone().addScaledVector(a.n,.026).add(b.c.clone().addScaledVector(b.n,.026)).multiplyScalar(.5),d=b.c.clone().sub(a.c),p=show('stick',m.x,m.y,m.z);p.scale.y=d.length()+.24;p.quaternion.setFromUnitVectors(_py,d.normalize());if(V.ceil)show('ceil',0,Math.max(S.hand.y,S.hand2.y)+.12,S.hand.z+.05)}
  if(id==='bag'&&V.bag){const ac=posePoint(mv.side,2,R.ac,S),w=sm((mv.u-.12)/.26),by=R.hip[1]+.02;show('bag',ac.x+c.sg*.075,by,ac.z+.02).material.opacity=.9*w;const st=show('strap',ac.x-c.sg*.005,(ac.y+.012+by+.1)/2,ac.z+.01);st.scale.set(.62,(ac.y+.012-by-.1)/.2,1);st.material.opacity=.9*w}
  const pf=V.pf||sc.pf;if(pf)pf(S,c,show,V)}
function mvApply(k){const S=mv.st[k];U.tSp.value=spGet(S).t;U.uBone.value=S.bones;U.uPr.value.copy(S.pr);U.uTr.value.copy(S.tr);U.uLeg.value.copy(S.leg);U.uKs.value.copy(S.ks);U.uArch.value.copy(S.arch);U.uNk.value.copy(S.nk);U.uTw.value=S.tw||0;U.uPv.value.copy(S.pv);U.uAnk.value.copy(S.ank);U.uToe.value.copy(S.toe);U.uHab.value.copy(S.hab);U.uKv.value.copy(S.kv);U.uFev.value.copy(S.fev);U.uBr.value.copy(S.br);U.uClr.value.set(S.clr[0],S.clr[1]);stLv();U.uRoot.value.copy(S.root);U.uHd.value[0].copy(S.hd[0]);U.uHd.value[1].copy(S.hd[1]);propG.matrix.copy(S.root);U.tCol.value=k?tColB:tCol;mvProps(S)}
function lvEnd(V,vi,i,k){const p=V.ph[i],r=p[2][k];if(!r)return 0;if(r==='C')return Math.max(.1,Math.min(1,p[4][k]*(V.ld||SCN[mv.sc].ld||1)));let x=p[4][k]*(V.ld||SCN[mv.sc].ld||1);const d=vi>0&&V.diff&&V.diff[k];if(d)x+=DMOD[d[0]]||0;return Math.max(.1,Math.min(1,x))}
function lvAt(V,vi,k,pi,f){const i=Math.max(0,pi==null?mv.phase[0]:pi),b=lvEnd(V,vi,i,k),a=i?lvEnd(V,vi,i-1,k):b;return a+(b-a)*(f==null?mv.f:f)}
function phaseF(V,i,u){if(!V.K)return 1;const a=i?V.ph[i-1][1]:0,b=V.ph[i][1];if(!V._mov)V._mov=V.ph.map((p,j)=>{const A=poseAt(V.K,(j?V.ph[j-1][1]:0)+1e-4),B=poseAt(V.K,p[1]);let d=0;for(const f of ARMK)d+=Math.abs(A[f]-B[f])+Math.abs(A.o[f]-B.o[f]);for(const f of BODK)d+=Math.abs(A[f]-B[f]);return d>4});
  return sm(Math.min(1,(u-a)/Math.max(1e-4,(b-a)*(V._mov[i]?1:.35))))}
function mvColors(){mv.colA.clear();mv.colB.clear();if(!mv.on||mv.mode!=='act'||mv.gapsOn)return;const sc=SCN[mv.sc],V=curVar(),vi=mv.cmp?mv.cv:mv.v,i=Math.max(0,mv.phase[0]),ph=V.ph[i],sd=V.both?0:mv.side;
  if(mv.col==='len'){parts.forEach((p,j)=>{if(!p.ends||!p.loaded||p.layer.id!=='muscle')return;const a=lenCol(lenRatio(j,mv.st[0]));if(a!==MVGRAY)mv.colA.set(j,a);if(mv.cmp){const b=lenCol(lenRatio(j,mv.st[1]));if(b!==MVGRAY)mv.colB.set(j,b)}});
    /* антагонисты из таблицы движений: расстояние между концами мышцы не ловит растяжение при поворотах */stOver((j,x)=>{if(x>=.12&&!mv.colA.has(j))mv.colA.set(j,lenCol(1.04+x*.18))});return}
  if(sc.kind==='free'){const pm=freeModel().pm;pm.forEach((a,j)=>mv.colA.set(j,mv.col==='role'?ROLE[a[3]].c:heat(a[2])));stOver((j,x)=>{const a=pm.get(j);if(x>=.12&&(!a||a[2]<.12))mv.colA.set(j,mv.col==='role'?STRX:strCol(x))});return}
  if(mv.col==='load'){const ks=new Set(Object.keys(ph[2])),tl=new Map();if(i)Object.keys(V.ph[i-1][2]).forEach(k=>ks.add(k));ks.forEach(k=>{const l=lvAt(V,vi,k),c=heat(l);mkParts(k,sd).forEach(j=>{if((tl.get(j)||0)<=l){tl.set(j,l);mv.colA.set(j,c)}})});
    stOver((j,x)=>{if(x>=.12&&(tl.get(j)||0)<.12)mv.colA.set(j,strCol(x))})}
  else{for(const k in ph[2])mkParts(k,sd).forEach(j=>mv.colA.set(j,ROLE[ph[2][k]].c));stOver((j,x)=>{if(x>=.12&&!mv.colA.has(j))mv.colA.set(j,STRX)})}
  if(mv.cmp){const VB=sc.vars[mv.v],D=VB.diff||{},sb=VB.both?0:mv.side;
    if(mv.cv===0&&Object.keys(D).length)for(const k in D)mkParts(k,sb).forEach(j=>mv.colB.set(j,DIFF[D[k][0]].c));
    else{const pi=Math.max(0,mv.phase[1]),pb=VB.ph[pi],ks=new Set(Object.keys(pb[2]));if(pi)Object.keys(VB.ph[pi-1][2]).forEach(k=>ks.add(k));ks.forEach(k=>{const c=heat(lvAt(VB,mv.v,k,pi,mv.f2));mkParts(k,sb).forEach(j=>mv.colB.set(j,c))})}}}
function mvCaption(){mvCaption0();gonCap()}
function mvCaption0(){const sc=SCN[mv.sc],C=$('legcap');C.textContent='';const st=document.createElement('strong');
  if(mv.mode==='mus'){st.textContent='От мышцы к движению. ';C.append(st,mkTotal()?'Отмечено: справа – '+mv.mk[2].size+', слева – '+mv.mk[1].size+'. Версии строятся для стороны, выбранной кнопкой.'+(mv.last&&mv.marks.has(mv.last)&&PALP[mv.last]?' '+MK[mv.last].n+': '+PALP[mv.last]:''):'Нажимайте на мышцы на модели с любой стороны – отмеченные подсветятся зелёным.');return}
  const V=curVar(),ph=V.ph[mv.phase[0]]||V.ph[0];
  if(mv.cmp&&(mv.cv!==0||mv.col==='len'||!Object.keys(sc.vars[mv.v].diff||{}).length)){const VB=sc.vars[mv.v];st.textContent='Слева: '+V.n.toLowerCase()+'. Справа: '+VB.n.toLowerCase()+'. ';C.append(st,mv.col==='len'?'Оба варианта показаны в режиме «Длина мышц».':'Оба варианта показаны по условной шкале напряжения. Измеренные различия описаны только относительно первого варианта сцены.');return}
  if(mv.cmp){const VB=sc.vars[mv.v],pb=VB.ph[mv.phase[1]]||VB.ph[0];st.textContent='Слева: '+V.n.toLowerCase()+'. Справа: '+VB.n.toLowerCase()+'. ';const D=VB.diff||{},no=Object.keys(D).length&&Object.values(D).every(d=>d[0]==='nd');C.append(st,pb[3]+(no?' Измерений для этой пары нет: мышцы справа отмечены «нет данных», порядок по нагрузке не строится.':' Цвет справа – изменение относительно левого варианта.'))}
  else if(sc.kind==='free'){st.textContent='Своя поза. ';C.append(st,mv.col==='len'?'Цвет: фиолетовый – мышца укорочена, бирюзовый – растянута.':freeCaption())}
  else{const w=ph[6]||ph[3];st.textContent=ph[0]+'. ';C.append(st,(w===ph[0]+'.'?'':w)+(mv.col==='len'&&!sc.kind?' Цвет: фиолетовый – мышца укорочена, бирюзовый – растянута.':''))}}
function mvLegend(){const L=$('legend');L.textContent='';L.dataset.k='move';const chip=(n,c,fn)=>{const b=document.createElement('button');b.type='button';b.innerHTML='<i></i>';b.append(n);b.style.setProperty('--c','rgb('+c.join(',')+')');b.addEventListener('click',fn);L.appendChild(b)};
  if(mv.mode==='mus'){chip('Отмечено',[90,200,140],()=>mvSheet('find'));return}
  if(mv.gapsOn){chip('Отмечено в этом месте',[90,200,140],()=>mvSheet('src'));return}
  if(mv.cmp&&mv.col!=='len'&&mv.cv===0&&Object.keys(SCN[mv.sc].vars[mv.v].diff||{}).length){const D=SCN[mv.sc].vars[mv.v].diff||{},used=new Set(Object.values(D).map(d=>d[0]));for(const k in DIFF)if(used.has(k))chip(DIFF[k].n,DIFF[k].c,()=>mvSheet('roles'))}
  else if(mv.col==='len'){chip('Укорочена',LEN_S,()=>mvSheet('src'));chip('Растянута',LEN_L,()=>mvSheet('src'))}
  else if(mv.col==='load'){const sh=stHas();/* с растянутыми мышцами подписи короче, чтобы вся шкала помещалась в одну строку */[[sh?'Низкое':'Напряжение низкое',.2],['умеренное',.45],['высокое',.7],[sh||!wide()?'макс.':'максимальное',1]].forEach(l=>chip(l[0],heat(l[1]).map(Math.round),()=>mvSheet('roles')));if(sh)chip('Растянута',strCol(.7).map(Math.round),()=>mvSheet('roles'))}
  else{if(SCN[mv.sc].kind==='free')for(const k of['A','S','T'])chip(FR_ROLE[k],ROLE[k].c,()=>mvSheet('roles'));else for(const k in ROLE)chip(ROLE[k].n,ROLE[k].c,()=>mvSheet('roles'));if(stHas())chip('Растянута',STRX,()=>mvSheet('roles'))}}
function mvUI(){const sc=SCN[mv.sc],box=$('mvScenes');box.textContent='';const kind=sc.kind||'';
  /* стол: куда положить вторую руку. Кнопка стоит сразу за списком сцен, вне ряда вариантов */
  {let ob=$('mvOArm');if(!ob){ob=document.createElement('button');ob.type='button';ob.className='btn';ob.id='mvOArm';ob.addEventListener('click',oArmNext)}
   const V0=sc.vars[mv.v],A=OARM[sc.id],show=!!(A&&V0&&V0.K&&A.ok(V0));ob.style.display=show?'':'none';mvUI.ob=show?ob:null;if(show)ob.textContent='Вторая рука: '+OLAB[oMode(sc)]}
  const add=(t,on,fn,cls)=>{const b=document.createElement('button');b.type='button';b.className='btn'+(cls||'');b.textContent=t;b.setAttribute('aria-pressed',on);b.addEventListener('click',fn);box.appendChild(b)};
  if(kind==='free'){const F=mv.free;
    add(F.floor?'На полу':F.sit?'На стуле':'Стоя',!!(F.sit||F.floor),()=>{if(F.floor){F.floor=false;F.sit=false}else if(F.sit){F.sit=false;F.floor=true}else F.sit=true;mv.freeP=null;delete F.lrest;delete F.arest;delete F.oL;mvRefresh();mvCam()});
    add('Обе руки',F.both,()=>{F.both=!F.both;mvRefresh()});add('Обе ноги',F.legs,()=>{F.legs=!F.legs;mvRefresh();mvCam()});
    add('Сброс',false,()=>{mv.freeUndo=null;mv.freeP=null;for(const k in F)if(!(k in FR_Z)&&k!=='floor')delete F[k];Object.assign(F,{el:0,pl:60,ir:0,fx:0,ce:0,cp:0,nf:0,np:0,nt:0,ny:0,fwd:0,lean:0,hg:0,pt:0,tw:0,pr:90,wf:0,wd:0,fc:0,hip:0,knee:0,hab:0,hro:0,ank:0,br:0,bb:0});mvRefresh()})}
  else{sc.vars.forEach((v,i)=>add(v.n,i===mv.v,()=>{const c=mv.cmp,k=sc.vars[mv.v].cam;mv.v=i;if(mv.cmp&&i===mv.cv){if(i===0)mv.cmp=false;else mv.cv=0}mvRefresh();if(c!==mv.cmp||k!==v.cam||kind)mvCam()}));
    if(!kind&&sc.vars.length>1){add('Сравнить',mv.cmp,()=>{mv.cmp=!mv.cmp;if(mv.cmp&&mv.v===mv.cv){if(mv.cv===0)mv.v=1;else mv.cv=0}mvRefresh();mvCam()});
      if(mv.cmp&&sc.vars.length>2){const sl=document.createElement('select');sl.id='mvCmpSel';sl.setAttribute('aria-label','С каким вариантом сравнить');sc.vars.forEach((v,i)=>{if(i===mv.v)return;const o=document.createElement('option');o.value=i;o.textContent='с: '+v.n;sl.appendChild(o)});sl.value=mv.cv;sl.addEventListener('change',()=>{mv.cv=+sl.value;mvRefresh()});box.appendChild(sl)}}}
  if(mvUI.ob)box.appendChild(mvUI.ob);box.hidden=!box.childElementCount||(!kind&&sc.vars.length<2&&!mvUI.ob);
  $('mvSld').hidden=!!kind;$('mvFree').hidden=kind!=='free';
  if(kind==='free'&&!$('mvFree').children.length){/* готовые позы – первой строкой над ползунками */const l=document.createElement('label');l.className='cap';l.style.gridColumn='1/-1';const ps=document.createElement('select');ps.id='mvPreset';ps.setAttribute('aria-label','Готовая поза');ps.style.cssText='width:100%;border:1px solid var(--line);background:var(--panel);color:var(--text);border-radius:9px;padding:6px 8px;font:inherit;font-size:13.5px;margin-bottom:4px';const o0=document.createElement('option');o0.value='';o0.textContent='Готовые позы – выберите или настройте ползунками';ps.appendChild(o0);const G={};FPRE.forEach((p,i)=>{const g=G[p.g]||(G[p.g]=ps.appendChild(Object.assign(document.createElement('optgroup'),{label:p.g})));const o=document.createElement('option');o.value=i;o.textContent=p.n;g.appendChild(o)});ps.addEventListener('change',()=>{if(ps.value!=='')freePreset(+ps.value)});l.appendChild(ps);$('mvFree').appendChild(l)}
  if(kind==='free'&&$('mvFree').children.length<2)FREE.forEach(f=>{const l=document.createElement('label');l.className='cap';const t=document.createElement('span');t.textContent=f[1]+' ';const sv=document.createElement('b');sv.style.fontWeight='600';t.appendChild(sv);const i=document.createElement('input');i.type='range';i.min=f[2];i.max=f[3];i.step=1;i.dataset.k=f[0];i.addEventListener('input',()=>{const F=mv.free;F[f[0]]=+i.value;sv.textContent=frFmt(f[0],+i.value);/* опора руки или ноги из готовой позы снимается, когда эту конечность двигают */if(/^(el|pl|ir|fx)$/.test(f[0]))delete F.arest;if(/^(hip|knee|hab|hro)$/.test(f[0]))delete F.lrest;if(mv.freeP!=null){mv.freeP=null;$('mvPreset').value=''}mvTick(0,true);dirty=true});l.append(t,i);$('mvFree').appendChild(l)});
  if(kind==='free'){[...$('mvFree').querySelectorAll('input')].forEach(i=>{i.value=mv.free[i.dataset.k];const b=i.parentNode.querySelector('b');if(b)b.textContent=frFmt(i.dataset.k,+i.value)});gonBtn();$('mvPreset').value=mv.freeP==null?'':mv.freeP}
  $('mvSides').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===mv.side));{const t=mvTitle();$('mvPickT').textContent=t[0];$('mvPickS').textContent=t[1]}$('mvInfo').hidden=kind==='gaps';$('mvPh').hidden=!!kind||curVar().ph.length<2;
  $('mvAct').hidden=mv.mode!=='act';$('mvMus').hidden=mv.mode!=='mus';$('mvPlay').textContent=mv.play?'Пауза':'Пуск';$('mvSpeed').textContent=mv.speed===1?'1×':mv.speed===.5?'0,5×':'0,25×';
  $('cmpLab').hidden=!(mv.on&&mv.mode==='act'&&mv.cmp);if(mv.cmp){const s=$('cmpLab').children;s[0].textContent=sc.vars[mv.cv].n;s[1].textContent=sc.vars[mv.v].n}
  const pb=$('mvPh'),V=curVar();pb.textContent='';V.ph.forEach((p,i)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=p[0];b.setAttribute('aria-pressed',i===mv.phase[0]);
    b.addEventListener('click',()=>{const a=i?V.ph[i-1][1]:0;mv.play=false;mv.u=Math.min(.999,a+(p[1]-a)*(i===0?0:i===V.ph.length-1?.5:.85));$('mvT').value=Math.round(mv.u*1000);mvTick(0);mvUI();dirty=true});pb.appendChild(b)});
  const mk=$('mvMarks');mk.textContent='';[2,1].forEach(sd=>[...mv.mk[sd]].forEach(k=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=MK[k].n+(MK[k].both?'':sd===2?' · прав.':' · лев.')+' ×';b.addEventListener('click',()=>{mv.mk[sd].delete(k);if(MK[k].both)mv.mk[3-sd].delete(k);mvRefresh()});if(!(MK[k].both&&sd===1&&mv.mk[2].has(k)))mk.appendChild(b)}));
  if(!mkTotal()){const s=document.createElement('span');s.className='cap';s.textContent='Пока ничего не отмечено';mk.appendChild(s)}}
function mvRest(){const S=mv.st[0];S.hab.set(0,0,0,0);S.kv.set(0,0);S.fev.set(0,0);S.ks.set(0,0);U.uKs.value.set(0,0);S.arch.set(0,0);U.uArch.value.set(0,0);S.br.set(0,0);_brG=0;S.clr[0]=S.clr[1]=0;U.uClr.value.set(0,0);U.uHab.value.set(0,0,0,0);U.uKv.value.set(0,0);U.uFev.value.set(0,0);U.uBr.value.set(0,0);S.tw=0;S.pv.set(0,0);S.ank.set(0,0);S.toe.set(0,0);U.uTw.value=0;U.uPv.value.set(0,0);U.uAnk.value.set(0,0);U.uToe.value.set(0,0);S.bones.forEach(m=>m.identity());S.pr.set(0,0);S.tr.set(0,0,.95,1.3);S.leg.set(0,0,0,0);S.nk.set(0,0,0,0);U.uBone.value=S.bones;U.uPr.value.set(0,0);U.uTr.value.copy(S.tr);U.uLeg.value.set(0,0,0,0);U.uNk.value.set(0,0,0,0);U.uRoot.value.identity();S.root.identity();U.tSp.value=spGet(S).t;S.hd.forEach(v=>v.set(0,0,0,0));U.uHd.value.forEach(v=>v.set(0,0,0,0));U.tCol.value=tCol;for(const k in props)props[k].visible=false}
function mvRefresh(){if(!mv.on)return;const sc=SCN[mv.sc],gaps=mv.mode==='act'&&sc.kind==='gaps';if(mv.v>=sc.vars.length)mv.v=0;if(mv.cv>=sc.vars.length||mv.cv===mv.v)mv.cv=0;if(sc.kind||sc.vars.length<2)mv.cmp=false;
  if(gaps!==mv.gapsOn){mv.gapsOn=gaps;LAYERS.forEach(l=>setLayer(l,gaps?['muscle','bone','nerves','art','ven'].includes(l.id):(l.id==='muscle'||l.id==='bone')))}
  U.uMove.value=mv.mode==='act'&&!gaps?1:0;mv.phase=[-1,-1];if(mv.mode==='act'&&!gaps)mvPrep();else{mv.seat=false;mvRest()}mvTick(0,true);
  marks.clear();if(mv.mode==='mus')[1,2].forEach(sd=>mv.mk[sd].forEach(k=>mkParts(k,sd).forEach(i=>marks.set(i,179))));
  tourHide.clear();if(mv.mode==='act'){const V=sc.vars[mv.v],ot=3-mv.side,rs=[[sc.hide,0],[sc.hideO,ot],[V.hide,0],[V.hideO,ot]];parts.forEach((p,i)=>{if(p.layer.id!=='muscle')return;for(const r of rs)if(r[0]&&r[0].test(p.en)&&(!r[1]||sideOf(p)===r[1])){tourHide.add(i);break}})}
  if(gaps){const V=sc.vars[mv.v];mv.gapIds=[];parts.forEach((p,i)=>{if(p.loaded&&V.rx.test(p.en)&&!tourHide.has(i)&&(sideOf(p)===mv.side||Math.abs(p.c[0])<.02)){marks.set(i,179);mv.gapIds.push(i)}})}
  mvUI();mvLegend();legendKind='move';$('legend').hidden=false;$('legcap').hidden=false;hint.hidden=true;hintDone=true;mvCaption();recolor();paint()}
function mvScene(i){if(!mv.on)return;mv.sc=i;mv.v=0;mv.cv=0;mv.cmp=false;mv.u=0;mv.play=true;const c=SCN[i].col||mv.colU;if(c!==mv.col){mv.col=c;$('mvCol').textContent=COLN[c]}mvRefresh();mvCam()}
function mvCam(){const R=M.rig[mv.side],sx=mv.side===1?1:-1,act=mv.mode==='act',sc=SCN[mv.sc];
  if(act&&mv.gapsOn){const ids=mv.gapIds||[];if(!ids.length)return;const c=new THREE.Vector3();ids.forEach(i=>c.add(_v.fromArray(parts[i].c)));c.multiplyScalar(1/ids.length);let r=.06;ids.forEach(i=>{r=Math.max(r,Math.min(.2,_v.fromArray(parts[i].c).distanceTo(c)+.03))});flyTo(c,fitDist(r*1.25,r*1.25),sx*(sc.vars[mv.v].az||.5),1.35);return}
  const c=act?(sc.vars[mv.v].cam||sc.cam):{y:-.08,z:.05,r:.46,rh:.36,az:.45},k=mv.cmp&&act?(c.cmp||1.9):1;
  const t=c.hand?mv.st[0].hand.clone().add(new THREE.Vector3(0,c.hand[0]||0,c.hand[1]||0)).applyMatrix4(mv.st[0].root):c.loc?new THREE.Vector3(c.loc[0],c.loc[1],c.loc[2]).applyMatrix4(mv.st[0].root):new THREE.Vector3(R.gh[0]*.85,R.gh[1]+c.y,c.z);
  flyTo(t,fitDist(c.r,c.rh*k),sx*c.az,c.pol||1.45)}
function mvQuiet(){if(!mv.on)return;mv.on=false;stage.dataset.mv='';mv.cmp=false;mv.play=false;mv.seat=false;U.uMove.value=0;mvRest();
  mv.colA.clear();mv.colB.clear();marks.clear();tourHide.clear();mv.gapsOn=false;$('cmpLab').hidden=true;LAYERS.forEach(l=>setLayer(l,l.id!=='skin'));legendShow(null);recolor();dirty=true}
function moveSet(on){if(!loaded){mv.want=!!on;return}if(!M.rig||!M.rig[1])return;if(!on){if(mv.on){mvQuiet();resetAll()}return}
  resetAll();mkProps();abAim();mv.on=true;stage.dataset.mv='1';LAYERS.forEach(l=>setLayer(l,l.id==='muscle'||l.id==='bone'));mv.u=0;mv.play=mv.mode==='act';mvRefresh();mvCam()}
function mvTick(dt,force){if(!mv.on||mv.mode!=='act'||mv.gapsOn)return;const sc=SCN[mv.sc];if(mv.play&&dt>0){mv.u+=dt*mv.speed/sc.dur;if(mv.u>=1)mv.u-=1;$('mvT').value=Math.round(mv.u*1000);dirty=true}
  const p0=mvState(0,mv.cmp?mv.cv:mv.v,mv.u),p1=mv.cmp?mvState(1,mv.v,mv.u):-1;if(mv.cmp)mv.f2=phaseF(sc.vars[mv.v],p1,mv.u);if(sc.kind==='free'&&force){mv.phase=[0,-1];mvColors();recolor();mvCaption();if(primary>=0&&!$('card').hidden)showCard();mvApply(0);return}
  mv.f=phaseF(curVar(),p0,mv.u);const q=Math.round(mv.f*20);
  if(force||p0!==mv.phase[0]||p1!==mv.phase[1]){mv.phase=[p0,p1];mv.lq=q;[...$('mvPh').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===p0));mvColors();recolor();mvCaption();if(primary>=0&&!$('card').hidden)showCard()}
  else if(mv.col==='len'){const t=performance.now();if(t-(mv.lt||0)>70&&mv.u!==mv.lu){mv.lt=t;mv.lu=mv.u;mvColors();recolor()}}
  else if(q!==mv.lq){mv.lq=q;if(mv.col==='load'||mv.cmp){mvColors();recolor()}}
  if(!mv.cmp)mvApply(0)}
function renderCompare(){const w=stage.clientWidth,h=stage.clientHeight,asp=camera.aspect,hw=Math.floor(w/2);renderer.setScissorTest(true);camera.aspect=hw/h;
  if(Math.abs(vShift)<.5)camera.clearViewOffset();else camera.setViewOffset(hw,h,0,vShift,hw,h);camera.updateProjectionMatrix();
  for(let k=0;k<2;k++){mvApply(k);renderer.setViewport(k*hw,0,hw,h);renderer.setScissor(k*hw,0,hw,h);renderer.render(scene,camera)}
  renderer.setViewport(0,0,w,h);renderer.setScissorTest(false);camera.aspect=asp;camera.clearViewOffset();applyShift();camera.updateProjectionMatrix();mvApply(0)}
function draw(){if(mv.on&&mv.mode==='act'&&mv.cmp)renderCompare();else renderer.render(scene,camera)}
function moveNote(i){if(!mv.on||mv.mode!=='act'||mv.gapsOn)return'';const k=keyOfPart(i),sc=SCN[mv.sc],V=curVar();if(sc.kind==='free'){let s='';if(k)s=freeNote(i);const sx=freeModel().sm.get(i);if(sx&&sx[2]>=.12)s+='Растянута '+stName(sx[2])+' ('+FMV[sx[3]].n+') – оценка по положению сустава. ';else if(parts[i].ends)s+='Длина в этой позе: '+lenName(lenRatio(i,mv.st[0]))+' (по геометрии модели). ';return s}if(!k||(!MK[k].both&&!V.both&&sideOf(parts[i])!==mv.side))return'';const ph=V.ph[mv.phase[0]]||V.ph[0],r=ph[2][k]||'N';
  /* роль описана в сцене – по описанию фаз и источникам; напряжение – условная оценка модели; отличия вариантов – с пометкой, измерено это или выведено */
  const used=sc.vars.some(W=>W.ph.some(q=>q[2]&&q[2][k]));if(!used){let s='Роль этой мышцы в сцене не описана. ';if(parts[i].ends)s+='Длина в этой позе: '+lenName(lenRatio(i,mv.st[0]))+' (по геометрии модели). ';return s}
  let s='В фазе «'+ph[0].toLowerCase()+'»: '+ROLE[r].n.toLowerCase()+' (по описанию фазы и источникам сцены)'+(r!=='N'?'. Напряжение '+lvName(lvAt(V,mv.cmp?mv.cv:mv.v,k))+' – условная оценка модели, не измерение':'')+'. ';{const x=ph[5]&&ph[5][k]?stAt(V,k):0;if(x>=.12)s+='Растянута '+stName(x)+': это антагонист движения'+(r!=='N'?' и одновременно работает в удлинённом положении':'')+' (оценка по положению сустава). ';else if(parts[i].ends)s+='Длина в этой позе: '+lenName(lenRatio(i,mv.st[0]))+' (по геометрии модели). '}const D=sc.vars[mv.v].diff;if(mv.v>0&&D){const d=D[k];s+='Вариант «'+sc.vars[mv.v].n.toLowerCase()+'» относительно первого: '+(d?DIFF[d[0]].n.toLowerCase()+'. '+d[1]:'нет данных.')+' '}return s}
function mvMark(id){const k=id>=0?keyOfPart(id):null;if(!k){$('legcap').textContent='Для этой структуры нет сценариев движения.';return}
  if(MK[k].both){const on=mv.mk[1].has(k)||mv.mk[2].has(k);[1,2].forEach(sd=>on?mv.mk[sd].delete(k):mv.mk[sd].add(k));if(!on)mv.last=k}else{mv.side=sideOf(parts[id]);if(mv.marks.has(k))mv.marks.delete(k);else{mv.marks.add(k);mv.last=k}}mvRefresh()}
/* листы с подробностями */
function mvSheet(kind){const sc=SCN[mv.sc],B=$('mvBody');B.textContent='';sheetsOff('mvSheet');$('mvSheet').hidden=false;
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;B.appendChild(e);return e};
  const srcLine=ids=>{ids.forEach(n=>{const p=el('p','mvsrc');p.append('['+n+'] ');const a=document.createElement('a');a.href=SRC[n].u;a.target='_blank';a.rel='noopener';a.textContent=SRC[n].t;p.append(a,SRC[n].chk===true?' – сверено с публикацией.':SRC[n].chk?' – '+SRC[n].chk+'.':' – из задания, с публикацией не сверял.')})};
  const showBtn=(k,sd)=>{const b=el('button','btn','Показать на модели');b.type='button';b.addEventListener('click',()=>{$('mvSheet').hidden=true;const ids=mkParts(k,sd);if(ids.length){isolated=false;selectSet(ids,ids[0],MK[k].n)}})};
  if(kind==='palp'){$('mvSheetT').textContent='Как найти мышцу руками';let ks=[];if(mv.mode==='mus')ks=[...new Set([...mv.mk[2],...mv.mk[1]])];else if(!sc.kind){const V=curVar(),ph=V.ph[Math.max(0,mv.phase[0])];ks=Object.keys(ph[2])}if(!ks.length)ks=Object.keys(PALP);
    el('p','cap',mv.mode==='mus'?'Отмеченные мышцы':ks.length===Object.keys(PALP).length?'Все мышцы, описанные в атласе':'Мышцы текущей фазы: '+sc.t.toLowerCase());
    ks.filter(k=>PALP[k]).forEach(k=>{el('h3','mvh',MK[k].n);el('p','',PALP[k]);showBtn(k,MK[k].both?0:mv.side)});el('p','cap','Ориентиры – по общей анатомии. Глубокие мышцы прощупываются только через лежащие сверху.');return}
  if(kind==='client'){mvClientSheet(B,el);return}
  if(kind==='load'){loadSheet(B,el);return}
  if(kind==='geo'){geoSheet(B,el);return}
  if(kind==='gon'){gonSheet(B,el,srcLine);return}
  if(sc.kind==='gaps'&&kind!=='src')kind='src';
  if(sc.kind==='free'&&kind==='roles'){freeSheet(el,srcLine);return}
  if((sc.abc||sc.stx)&&kind==='roles'){abcSheet(el,srcLine);return}
  if(kind==='roles'){const V=curVar(),ph=V.ph[mv.phase[0]]||V.ph[0];$('mvSheetT').textContent='Мышцы: '+ph[0].toLowerCase();el('p','cap',sc.t+' · '+sc.vars[mv.v].n+' · '+(sc.vars[mv.v].both?'обе стороны':(mv.side===2?'правая':'левая')+' рука'));
    const D=mv.v>0?sc.vars[mv.v].diff:null,seen=new Set();
    const row=(k)=>{seen.add(k);const b=el('button','mvrow');b.type='button';const t=document.createElement('span');t.textContent=MK[k].n+(ph[2][k]?' · напряжение '+lvName(lvEnd(V,mv.cmp?mv.cv:mv.v,Math.max(0,mv.phase[0]),k)):'');b.appendChild(t);if(D){const d=D[k],s=document.createElement('small');s.textContent=d?DIFF[d[0]].n+(d[1]?'. '+d[1]:''):'Нет данных';b.appendChild(s)}
        b.addEventListener('click',()=>{$('mvSheet').hidden=true;const ids=mkParts(k,V.both?0:mv.side);if(ids.length){isolated=false;selectSet(ids,ids[0],MK[k].n);$('cFact').textContent=moveNote(ids[0])}})};
    for(const r of['A','S','T','C']){const ks=Object.keys(ph[2]).filter(k=>ph[2][k]===r);if(!ks.length)continue;const h=el('h3','mvh',ROLE[r].n);h.style.setProperty('--c','rgb('+ROLE[r].c.join(',')+')');ks.forEach(row)}
    if(D){const rest=Object.keys(D).filter(k=>!seen.has(k)&&D[k][0]!=='nd');if(rest.length){el('h3','mvh','Изменилось в этом варианте');rest.forEach(row)}}
    if(!Object.keys(ph[2]).length)el('p','',ph[3]);el('p','cap','Остальные мышцы приглушённо-красные: в этой фазе их участие минимально или не описано. Роли записаны по заданию и источникам; в декабре 2026 их сверил по литературе ИИ-ассистент, практикующий специалист по биомеханике проверку не подтверждал. Шкала напряжения условная: уровень задан по роли мышцы и характеру задачи и поправлен там, где есть измерения; это не проценты от максимального усилия.');if(sc.src.length)srcLine(sc.src)}
  else if(kind==='q'){$('mvSheetT').textContent='Что уточнить у клиента';el('p','cap',sc.t);sc.q.forEach((q,i)=>{el('p','mvq','«'+q.q+'»');if(q.e)el('p','',q.e);mvAnswer(B,sc.id+i,q.f)});
    el('p','cap','Ответы используются в поиске «От мышцы»: версии, с которыми совпало больше сведений, поднимаются выше.')}
  else if(kind==='time'){$('mvSheetT').textContent='Что меняется со временем';el('p','cap',sc.t+' · '+sc.vars[mv.v].n);
    [['Момент включения мышцы','Привязан к фазе движения. «Раньше» или «позже» атлас покажет только при данных о времени активации – в прототипе их нет.'],
     ['Ощущение усталости','Со слов клиента: когда появляется тяжесть. Это не то же самое, что снижение силы.'],
     ['Снижение силы','Измеряется приборами. Для сравнения нужны нагрузка, темп, время, число повторений и отдых. [2]'],
     ['Изменение техники',sc.id==='shelf'?'Видно по движению: после утомляющей нагрузки корпус и ключица двигались больше, плечевой сустав – меньше. [4]':'Видно по движению и позе: меняется положение плеча, локтя, головы или корпуса. Для этой сцены измерений изменений во времени в прототипе нет.']].forEach(r=>{el('h3','mvh',r[0]);el('p','',r[1])});
    el('h3','mvh','Запись со слов клиента');[['load','Нагрузка: вес, высота'],['dur','Сколько длится или сколько повторений'],['heavy','Когда появляется тяжесть'],['rest','Перерывы и отдых']].forEach(f=>{const i=el('input','mvin');i.placeholder=f[1];i.value=mv.notes[sc.id+f[0]]||'';i.addEventListener('input',()=>mv.notes[sc.id+f[0]]=i.value)});
    el('p','cap','Записи хранятся только до закрытия страницы. Скорость утомления мышц атлас не вычисляет.')}
  else if(kind==='src'){$('mvSheetT').textContent='Источники и ограничения';el('p','',sc.lim);srcLine([...new Set([...sc.src,1])].sort((a,b)=>a-b));el('p','cap','Ощущение напряжения при пальпации – исходное наблюдение. По нему нельзя достоверно восстановить действие или назвать мышцу, которая «не справилась». [1] Позы модели приближённые: показывают положение, а не точные углы в суставах. Цвет мышц – условная шкала напряжения, а не измеренная активность. Режим «Длина мышц» показывает длину относительно положения стоя: для мышц ног, локтя и предплечья – по углам в суставах и округлённым типичным плечам сил, для остальных – по расстоянию между местами начала и прикрепления, которые движутся вместе со своими костями. Это расчёт, а не измерение у клиента; для мышц, огибающих сустав или грудную клетку, оценка грубая.')}
  else{$('mvSheetT').textContent='Версии для проверки';el('p','cap','По одной пальпации первопричину определить нельзя [1]. Ниже – действия, в которых отмеченные мышцы работают вместе. Это версии, а не вывод.');
    if(!mv.marks.size){el('p','',mkTotal()?'Для этой стороны ('+SIDEN[mv.side]+') мышцы не отмечены. Переключите сторону кнопкой «Правая рука» или «Левая рука».':'Сначала отметьте одну или несколько мышц на модели.');return}
    el('p','cap','Сторона: '+SIDEN[mv.side]+'.'+(mv.mk[3-mv.side].size?' Для другой стороны отмечено мышц: '+mv.mk[3-mv.side].size+' – переключите сторону, чтобы увидеть её версии.':''));
    const rows=mvRank();
    if(!rows.length)el('p','','Отмеченные мышцы ни в одной сцене движения не описаны как участвующие.');
    rows.forEach(r=>{el('h3','mvh',r.s.t);el('p','','Участвуют '+r.inv.length+' из '+mv.marks.size+': '+r.inv.map(x=>MK[x[0]].n.toLowerCase()+' ('+x[1].join(', ')+')').join('; ')+'.');
      if(r.not.length)el('p','cap','Не описаны в этой сцене: '+r.not.map(x=>MK[x[0]].n.toLowerCase()).join(', ')+'.');
      el('p','cap','Сведения клиента: совпало – '+r.yes+', не совпало – '+r.no+', не уточнено – '+r.unk+'.');r.s.q.forEach((q,i)=>{el('p','mvq','«'+q.q+'»');mvAnswer(B,r.s.id+i,q.f,()=>mvSheet('find'))});
      const b=el('button','btn','Показать движение');b.type='button';b.addEventListener('click',()=>{$('mvSheet').hidden=true;mv.mode='act';mvScene(r.si)})});stretchFind(B,el)}}
const _alias={};function aliasKeys(k){if(_alias[k])return _alias[k];const mine=new Set();parts.forEach((p,i)=>{if(p.layer.id==='muscle'&&MK[k].rx.test(p.en))mine.add(i)});const out=[k];for(const q in MK){if(q===k)continue;const rx=MK[q].rx;for(const i of mine)if(rx.test(parts[i].en)){out.push(q);break}}return _alias[k]=out}
function mvRank(){return SCN.map((s,si)=>{if(s.kind||s.nofind||/^Азбука/.test(s.g))return{inv:[]};const inv=[],not=[];mv.marks.forEach(k=>{const rs=new Set(),ak=aliasKeys(k);s.vars.forEach(v=>v.ph.forEach(p=>ak.forEach(a=>{if(p[2][a])rs.add(ROLE[p[2][a]].n.toLowerCase())})));(rs.size?inv:not).push([k,[...rs]])});
  let yes=0,no=0,unk=0;s.q.forEach((q,i)=>{const a=mv.ans[s.id+i];if(a==='y')yes++;else if(a==='n')no++;else unk++});return{s,si,inv,not,yes,no,unk}}).filter(r=>r.inv.length).sort((a,b)=>(b.yes-b.no)-(a.yes-a.no)||b.inv.length-a.inv.length)}
function clientText(){const L=[],C=mv.client;L.push('Карта клиента: '+(C.name||'без имени'));L.push('Дата: '+new Date().toLocaleDateString('ru-RU'));L.push('');
  const nm=k=>MK[k].n,R2=[...mv.mk[2]],L1=[...mv.mk[1]],bo=R2.filter(k=>mv.mk[1].has(k)),oR=R2.filter(k=>!mv.mk[1].has(k)),oL=L1.filter(k=>!mv.mk[2].has(k));
  L.push('Отмеченные при осмотре мышцы');L.push('Правая сторона:');L.push(...(R2.length?R2.map(k=>'– '+nm(k)):['– не отмечены']));L.push('Левая сторона:');L.push(...(L1.length?L1.map(k=>'– '+nm(k)):['– не отмечены']));
  if(R2.length||L1.length){L.push('Сравнение сторон:');if(bo.length)L.push('– с обеих сторон: '+bo.map(nm).join(', ').toLowerCase());if(oR.length)L.push('– только справа: '+oR.map(nm).join(', ').toLowerCase());if(oL.length)L.push('– только слева: '+oL.map(nm).join(', ').toLowerCase());if(!oR.length&&!oL.length)L.push('– отметки справа и слева совпадают')}L.push('');
  const A=[];SCN.forEach(s=>s.q.forEach((q,i)=>{const a=mv.ans[s.id+i];if(a)A.push('– '+q.f+': '+(a==='y'?'да':'нет'))}));L.push('Сведения со слов клиента:');L.push(...(A.length?A:['– не записаны']));L.push('');
  const N=[];SCN.forEach(s=>[['load','нагрузка'],['dur','длительность'],['heavy','когда появляется тяжесть'],['rest','перерывы']].forEach(f=>{const v=mv.notes[s.id+f[0]];if(v)N.push('– '+s.n+', '+f[1]+': '+v)}));if(N.length){L.push('Записи по сценам:');L.push(...N);L.push('')}
  {const sd0=mv.side;[2,1].forEach(sd=>{if(!mv.mk[sd].size)return;mv.side=sd;L.push('Версии для проверки – '+SIDEN[sd]+' сторона (действия, где отмеченные мышцы работают вместе):');mvRank().slice(0,6).forEach(r=>L.push('– '+r.s.t+': участвуют '+r.inv.length+' из '+mv.marks.size+'; совпало сведений – '+r.yes+', не совпало – '+r.no));L.push('')});mv.side=sd0}
  if(C.note){L.push('Заметки: '+C.note);L.push('')}L.push('Версии – не диагноз: по пальпации нельзя установить причину напряжения, их нужно проверять расспросом и наблюдением.');return L.join('\n')}
function clientStore(v){try{if(v===undefined)return JSON.parse(localStorage.getItem('atlas.clients.v1')||'[]');localStorage.setItem('atlas.clients.v1',JSON.stringify(v));return true}catch(e){return v===undefined?[]:false}}
function mvClientSheet(B,el){$('mvSheetT').textContent='Карта клиента';const C=mv.client,msg=t=>{st.textContent=t};
  const nm=el('input','mvin');nm.placeholder='Имя или номер клиента';nm.value=C.name;nm.addEventListener('input',()=>{C.name=nm.value;pre.textContent=clientText()});
  const nt=el('input','mvin');nt.placeholder='Заметки';nt.value=C.note;nt.addEventListener('input',()=>{C.note=nt.value;pre.textContent=clientText()});
  const pre=el('p','mvpre',clientText());const row=el('div','mvans');const btn=(t,fn)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=t;b.addEventListener('click',fn);row.appendChild(b)};
  btn('Сохранить в браузере',()=>{const L=clientStore().filter(x=>x.name!==C.name);L.unshift({name:C.name||'без имени',date:new Date().toLocaleDateString('ru-RU'),side:mv.side,marks:{1:[...mv.mk[1]],2:[...mv.mk[2]]},ans:mv.ans,notes:mv.notes,note:C.note});msg(clientStore(L.slice(0,60))?'Сохранено в этом браузере.':'Браузер не дал сохранить – скопируйте текст.');list()});
  btn('Скачать .txt',()=>{try{const u=URL.createObjectURL(new Blob([clientText()],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='Карта клиента '+(C.name||'без имени')+'.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);msg('Файл отправлен на скачивание. Если он не появился, скопируйте текст.')}catch(e){msg('Скачать не удалось – скопируйте текст.')}});
  btn('Копировать текст',()=>{const t=clientText(),ok=()=>msg('Текст скопирован.'),fb=()=>{try{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();ok()}catch(e){msg('Скопировать не удалось.')}};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,fb);else fb()});
  const st=el('p','cap','Карта хранится только в этом браузере на этом устройстве.');const box=el('div','');
  function list(){box.textContent='';const L=clientStore();if(!L.length)return;const h=document.createElement('h3');h.className='mvh';h.textContent='Сохранённые карты';box.appendChild(h);L.forEach((x,i)=>{const d=document.createElement('div');d.className='mvans';const sp=document.createElement('span');sp.textContent=x.name+' · '+x.date;d.appendChild(sp);
    [['Открыть',()=>{C.name=x.name;C.note=x.note||'';mv.side=x.side||2;if(Array.isArray(x.marks)){mv.mk={1:new Set(),2:new Set()};mv.mk[mv.side]=new Set(x.marks)}else mv.mk={1:new Set((x.marks||{})[1]||[]),2:new Set((x.marks||{})[2]||[])};mv.ans=x.ans||{};mv.notes=x.notes||{};mvRefresh();mvSheet('client')}],['Удалить',()=>{const M2=clientStore();M2.splice(i,1);clientStore(M2);list()}]].forEach(o=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=o[0];b.addEventListener('click',o[1]);d.appendChild(b)});box.appendChild(d)})}
  list()}
function mvAnswer(B,id,label,after){const d=document.createElement('div');d.className='mvans';const s=document.createElement('span');s.textContent=label+':';d.appendChild(s);
  [['y','Да'],['n','Нет'],['','Не знаю']].forEach(o=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=o[1];b.setAttribute('aria-pressed',(mv.ans[id]||'')===o[0]);
    b.addEventListener('click',()=>{mv.ans[id]=o[0];if(after)after();else d.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))});d.appendChild(b)});B.appendChild(d)}
const COLN={load:'Цвет: напряжение',role:'Цвет: роли',len:'Цвет: длина мышц'};
function mvColSet(c){mv.col=c;$('mvCol').textContent=COLN[c];if(mv.on){mvLegend();mvColors();recolor();mvCaption();paint()}}
$('mvCol').addEventListener('click',()=>{const c=mv.col==='load'?'len':mv.col==='len'?'role':'load';mv.colU=c;mvColSet(c)});
$('mvSides').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(!mv.on)moveSet(true);mv.side=+b.dataset.s;mvRefresh();mvCam()});
$('mvPlay').addEventListener('click',()=>{if(!mv.on)moveSet(true);else{mv.play=!mv.play;mvUI()}});
$('mvT').addEventListener('input',()=>{if(!mv.on)return;mv.play=false;mv.u=Math.min(.999,$('mvT').value/1000);mvTick(0);mvUI();dirty=true});
$('mvSpeed').addEventListener('click',()=>{mv.speed=mv.speed===1?.5:mv.speed===.5?.25:1;mvUI()});
{const b=document.createElement('button');b.className='btn';b.type='button';b.dataset.k='load';b.textContent='Нагрузка на суставы';b.classList.add('x');$('mvCol').after(b)}
{const b=document.createElement('button');b.className='btn x';b.type='button';b.id='mvGon';b.dataset.k='gon';b.textContent='Углы суставов';$('mvMore').before(b)}
$('mvInfo').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b){if(!mv.on)moveSet(true);mvSheet(b.dataset.k)}});
$('mvFind').addEventListener('click',()=>mvSheet('find'));$('mvCard').addEventListener('click',()=>mvSheet('client'));$('mvPalp').addEventListener('click',()=>mvSheet('palp'));$('mvClear').addEventListener('click',()=>{mv.mk[1].clear();mv.mk[2].clear();mvRefresh()});
$('mvSheetClose').addEventListener('click',()=>{$('mvSheet').hidden=true});

/* ---------- горизонтальные ряды кнопок ----------
   в приложении Claude горизонтальный свайп по ряду может забирать окно приложения – тогда ряд не листается.
   поэтому ряды листаются своим обработчиком касаний (он помечает жест как обработанный, и окно его не забирает),
   а у краёв, где есть скрытые кнопки, появляются стрелки ‹ › – они листают нажатием, свайп для них не нужен */
function hsEnhance(el){if(el.dataset.hs||!el.parentNode)return;el.dataset.hs='1';
  const cs=getComputedStyle(el),w=document.createElement('div');w.className='hsw';w.style.margin=[cs.marginTop,cs.marginRight,cs.marginBottom,cs.marginLeft].join(' ');
  el.parentNode.insertBefore(w,el);w.appendChild(el);el.style.margin='0';
  const arrow=(c,t,d)=>{const b=document.createElement('button');b.type='button';b.className='hsa '+c;b.textContent=t;b.hidden=true;b.setAttribute('aria-label',d<0?'Прокрутить ряд влево':'Прокрутить ряд вправо');
    b.addEventListener('click',e=>{e.stopPropagation();if(!b._off)el.scrollBy({left:d*Math.max(140,el.clientWidth*.7),behavior:'smooth'})});w.appendChild(b);return b};
  /* исчезающая стрелка ещё полсекунды ловит нажатия – повторное касание не попадёт в кнопку под ней */
  const vis=(b,on)=>{if(on){clearTimeout(b._t);b._off=0;b.hidden=false;b.style.opacity=''}else if(!b.hidden&&!b._off){b._off=1;b.style.opacity='0';b._t=setTimeout(()=>{b.hidden=true;b._off=0;b.style.opacity=''},450)}};
  const A=arrow('l','‹',-1),B=arrow('r','›',1),upd=()=>{if(w.hidden!==el.hidden)w.hidden=el.hidden;const m=el.scrollWidth-el.clientWidth;vis(A,m>4&&el.scrollLeft>4);vis(B,m>4&&el.scrollLeft<m-4)};
  el.addEventListener('scroll',upd,{passive:true});new ResizeObserver(upd).observe(el);new MutationObserver(upd).observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});requestAnimationFrame(upd);
  let x0=0,y0=0,s0=0,dr=0,vx=0,lx=0,lt=0,raf=0,blockUntil=0;
  el.addEventListener('touchstart',e=>{cancelAnimationFrame(raf);if(e.touches.length!==1){dr=-1;return}const t=e.touches[0];x0=lx=t.clientX;y0=t.clientY;s0=el.scrollLeft;dr=0;vx=0;lt=performance.now()},{passive:true});
  el.addEventListener('touchmove',e=>{if(dr<0||e.touches.length!==1)return;const t=e.touches[0],dx=t.clientX-x0,dy=t.clientY-y0;
    if(!dr){if(Math.abs(dx)>6&&Math.abs(dx)>Math.abs(dy))dr=1;else{if(Math.abs(dy)>8)dr=-1;return}}
    if(!e.cancelable){dr=-1;return}e.preventDefault();el.scrollLeft=s0-dx;const n=performance.now();vx=.7*vx+.3*(t.clientX-lx)/Math.max(1,n-lt);lx=t.clientX;lt=n},{passive:false});
  el.addEventListener('touchend',()=>{if(dr===1){blockUntil=performance.now()+350;let v=-vx*16;const step=()=>{if(Math.abs(v)<.6)return;el.scrollLeft+=v;v*=.93;raf=requestAnimationFrame(step)};if(performance.now()-lt<80)raf=requestAnimationFrame(step)}dr=0},{passive:true});
  el.addEventListener('touchcancel',()=>{dr=0},{passive:true});
  el.addEventListener('click',e=>{if(performance.now()<blockUntil){e.preventDefault();e.stopPropagation()}},true)}
let hsQ=0;function hsAll(){hsQ=0;document.querySelectorAll('.scroll').forEach(hsEnhance)}
hsAll();new MutationObserver(()=>{if(!hsQ)hsQ=requestAnimationFrame(hsAll)}).observe(document.body,{childList:true,subtree:true});
/* верхние чипы переносятся на вторую строку – подпись под ними опускается на их высоту */
new ResizeObserver(()=>{const L=$('legend'),C=$('legcap'),t=(L.hidden||!L.offsetHeight?8:L.offsetTop+L.offsetHeight+6)+'px';if(C.style.top!==t){C.style.top=t;layoutFree()}}).observe($('legend'));
/* ================= СЕАНС: справочные данные ================= */
/* источники: n – как показать, u – ссылка */
const SSRC={
 abmp:{n:'Р. Вернер, «Опасные зоны без опасности», журнал ABMP, 2020',u:'https://www-b.abmp.com/massage-and-bodywork-magazine/issues/mayjune-2020/take-the-danger-out-of-endangerment-sites'},
 ny:{n:'Штат Нью-Йорк, управление профессий: меры предосторожности в массаже',u:'https://www.op.nysed.gov/professions/massage-therapy/precautions-massagebodywork-therapy'},
 nccih:{n:'NCCIH (США): массаж – что нужно знать',u:'https://www.nccih.nih.gov/health/massage-therapy-what-you-need-to-know'},
 yin:{n:'Yin и соавт., 2014: нежелательные события при массаже, обзор',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4145795/'},
 dvt:{n:'NHS: тромбоз глубоких вен',u:'https://www.nhs.uk/conditions/deep-vein-thrombosis-dvt/'},
 mi:{n:'NHS: признаки инфаркта',u:'https://www.nhs.uk/conditions/heart-attack/symptoms/'},
 cad:{n:'Chaibi, Russell: расслоение артерий шеи, обзор',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7857472/'},
 ces:{n:'NHS, памятка: синдром конского хвоста',u:'https://royalfree.nhs.uk/patients-and-visitors/patient-information-leaflets/cauda-equina-syndrome'},
 trunk:{n:'Pastore, Katzman, 2012: мышечная боль туловища и таза, таблица 2',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3492521/'},
 fpn:{n:'Family Practice Notebook: расположение триггерных точек',u:'https://fpnotebook.com/Rheum/Exam/TrgrPntLctn.htm'},
 zhai:{n:'Zhai и соавт., 2024: триггерные точки и отражённая боль',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11266154/'},
 bron:{n:'Bron и соавт., 2007: мышцы плеча, таблица 1',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2565638/'},
 tth:{n:'Мышцы, связанные с головной болью напряжения, обзор',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5380302/'},
 rel:{n:'Rathbone и соавт., 2017: точность поиска триггерных точек руками, метаанализ',u:'https://pubmed.ncbi.nlm.nih.gov/28098584/'},
 derm:{n:'StatPearls: дерматомы',u:'https://www.ncbi.nlm.nih.gov/books/NBK535401/'}
};
/* области кожи: группа, название, направление наружу, точки внутри тела (левая сторона), радиус; одна точка – круг, две – полоса */
const F_=[0,0,1],B_=[0,0,-1],L_=[1,0,0],M_=[-1,0,0],T_=[0,1,0],D_=[0,-1,0];
const ZN={
 fore:['head','Лоб',F_,[[.018,1.668,.03],[.03,1.66,.03]],.02],
 temp:['head','Висок',L_,[[.03,1.622,.015]],.021],
 eye:['head','Вокруг глаза',F_,[[.031,1.604,.03]],.021],
 cheek:['head','Щека и челюсть',[.75,0,.65],[[.03,1.558,.03],[.032,1.535,.022]],.021],
 ear:['head','Ухо',L_,[[.045,1.59,-.012]],.02],
 bear:['head','За ухом',[.75,0,-.65],[[.035,1.573,-.04]],.017],
 occ:['head','Затылок',[.2,.1,-1],[[.022,1.6,-.05],[.03,1.58,-.045]],.024],
 vert:['head','Темя',T_,[[.02,1.66,-.03]],.035],
 nf:['neck','Шея спереди',[.45,0,.9],[[.018,1.475,-.01],[.018,1.505,-.01]],.021],
 nl:['neck','Шея сбоку',[1,0,-.1],[[.025,1.505,-.025],[.03,1.465,-.025]],.021],
 nb:['neck','Шея сзади',[.25,0,-1],[[.015,1.535,-.035],[.018,1.465,-.04]],.024],
 st:['sh','Надплечье',[.05,1,-.35],[[.065,1.40,-.045],[.105,1.39,-.035]],.026],
 sf:['sh','Плечевой сустав спереди',[.25,0,1],[[.155,1.385,-.02],[.158,1.35,-.02]],.028],
 sl:['sh','Плечевой сустав сбоку',[1,.1,0],[[.165,1.375,-.025],[.175,1.32,-.027]],.03],
 sb:['sh','Плечевой сустав сзади',[.2,0,-1],[[.15,1.385,-.04],[.155,1.345,-.04]],.03],
 im:['th','Между лопаткой и позвоночником',B_,[[.034,1.40,-.055],[.036,1.29,-.065]],.02],
 sc:['th','Лопатка',B_,[[.1,1.37,-.055],[.1,1.31,-.055]],.03],
 mb:['th','Спина ниже лопаток',B_,[[.045,1.235,-.055],[.045,1.17,-.05]],.032],
 cu:['ch','Грудь под ключицей',[.15,.25,1],[[.06,1.375,.02],[.105,1.37,.01]],.02],
 cp:['ch','Грудь',F_,[[.075,1.31,.03],[.075,1.275,.03]],.036],
 cs:['ch','Грудина',F_,[[0,1.37,.03],[0,1.275,.05]],.018],
 sd:['ch','Боковая поверхность груди',[1,0,.15],[[.08,1.25,.01],[.08,1.18,.01]],.034],
 ax:['sh','Подмышка',D_,[[.153,1.235,-.028]],.026],
 uf:['arm','Рука выше локтя спереди',F_,[[.185,1.27,-.02],[.2,1.18,-.02]],.024],
 ub:['arm','Рука выше локтя сзади',B_,[[.185,1.27,-.03],[.2,1.17,-.035]],.026],
 um_:['arm','Рука выше локтя изнутри',[-1,0,.1],[[.178,1.195,-.022],[.198,1.15,-.022]],.02],
 ul:['arm','Рука выше локтя снаружи',L_,[[.185,1.26,-.025],[.205,1.17,-.025]],.022],
 ef:['arm','Локтевой сгиб',F_,[[.213,1.12,-.02]],.022],
 el:['arm','Локоть снаружи',[1,0,-.15],[[.222,1.115,-.03]],.019],
 em:['arm','Локоть изнутри',[-1,0,-.1],[[.205,1.12,-.032]],.017],
 eb:['arm','Локоть сзади',B_,[[.212,1.12,-.035]],.02],
 ff_:['arm','Предплечье, сторона ладони',F_,[[.226,1.06,-.015],[.242,.95,0]],.023],
 fb:['arm','Предплечье, тыльная сторона',B_,[[.23,1.06,-.02],[.246,.95,-.002]],.023],
 fl_:['arm','Предплечье со стороны большого пальца',L_,[[.24,1.06,-.015],[.255,.95,.005]],.019],
 fm:['arm','Предплечье со стороны мизинца',M_,[[.22,1.06,-.02],[.235,.95,0]],.019],
 wf:['hand','Запястье, сторона ладони',F_,[[.247,.89,.02]],.018],
 wb:['hand','Запястье, тыльная сторона',B_,[[.247,.89,.015]],.018],
 wl:['hand','Запястье у большого пальца',[1,0,.2],[[.262,.892,.018]],.014],
 hp:['hand','Ладонь',[-.05,0,1],[[.252,.84,.035]],.024],
 hb:['hand','Тыл кисти',[0,0,-1],[[.252,.835,.03]],.026],
 h1:['hand','Большой палец',[.6,0,.8],[[.303,.838,.05],[.317,.808,.064]],.015],
 h2:['hand','Указательный и средний пальцы',[0,-.1,1],[[.292,.783,.044],[.268,.783,.049]],.019],
 h4:['hand','Безымянный палец',[0,-.2,1],[[.247,.786,.049],[.249,.75,.082]],.011],
 h5:['hand','Мизинец',[-.4,-.2,1],[[.229,.797,.049],[.224,.763,.073]],.012],
 lb:['low','Поясница',B_,[[.036,1.105,-.04],[.038,1.03,-.045]],.03],
 si:['low','Крестцово-подвздошная область',B_,[[.043,.985,-.06]],.024],
 sa:['low','Крестец',B_,[[0,.975,-.06],[0,.925,-.07]],.022],
 bu:['hip','Ягодица, верхняя часть',[.35,.15,-1],[[.085,.965,-.04]],.034],
 bl:['hip','Ягодица, нижняя часть',[.15,0,-1],[[.075,.885,-.05]],.036],
 is:['hip','Седалищный бугор',[0,-.45,-1],[[.058,.835,-.06]],.02],
 gt:['hip','Наружная поверхность таза',[1,0,-.1],[[.12,.925,-.02],[.13,.89,-.02]],.028],
 ic:['hip','Передний край таза',[.55,.1,1],[[.095,.985,0]],.022],
 gr:['hip','Пах',[.2,0,1],[[.055,.9,.01],[.075,.92,.01]],.02],
 pu:['abd','Лобок',F_,[[0,.9,.01]],.018],
 ep:['abd','Под грудиной',F_,[[0,1.215,.04]],.026],
 hy:['abd','Подреберье',[.35,0,1],[[.07,1.165,.03]],.03],
 um:['abd','Живот вокруг пупка',F_,[[0,1.05,.02]],.034],
 fl:['abd','Бок',[1,0,.1],[[.08,1.09,0],[.08,1.05,0]],.03],
 la:['abd','Низ живота',F_,[[.05,.985,.01],[.035,.96,.01]],.028],
 tf:['leg','Бедро спереди',F_,[[.085,.8,-.01],[.075,.6,-.01]],.036],
 tl:['leg','Бедро снаружи',L_,[[.105,.79,-.02],[.09,.59,-.02]],.03],
 tm:['leg','Бедро изнутри',M_,[[.065,.78,-.01],[.06,.6,-.015]],.03],
 tb:['leg','Бедро сзади',B_,[[.078,.77,-.03],[.073,.6,-.03]],.036],
 kf:['knee','Колено спереди',F_,[[.08,.46,-.01]],.03],
 km:['knee','Колено изнутри',M_,[[.06,.455,-.02]],.024],
 kl:['knee','Колено снаружи',L_,[[.09,.455,-.02]],.022],
 pop:['knee','Под коленом',B_,[[.073,.462,-.03]],.028],
 sf_:['sin','Голень спереди',[.1,0,1],[[.075,.38,-.02],[.073,.19,-.02]],.022],
 sl_:['sin','Голень снаружи',[1,0,.1],[[.09,.37,-.03],[.085,.17,-.025]],.024],
 cf:['sin','Икра',B_,[[.072,.37,-.045],[.07,.27,-.045]],.034],
 sm:['sin','Голень изнутри',M_,[[.062,.36,-.025],[.06,.17,-.022]],.022],
 ac:['foot','Ахиллово сухожилие',B_,[[.073,.15,-.04],[.073,.09,-.045]],.014],
 am:['foot','Внутренняя лодыжка',M_,[[.06,.07,-.018]],.018],
 al:['foot','Наружная лодыжка',L_,[[.09,.065,-.03]],.018],
 he:['foot','Пятка',[0,-.35,-1],[[.07,.03,-.05]],.022],
 so:['foot','Подошва, свод',D_,[[.072,.035,.01],[.085,.03,.045]],.02],
 fo:['foot','Подошва под пальцами',D_,[[.097,.022,.078],[.135,.018,.06]],.018],
 df:['foot','Тыл стопы',T_,[[.085,.04,.03],[.1,.022,.07]],.022],
 t1:['foot','Большой палец стопы',[-.1,1,.2],[[.105,.014,.105],[.113,.012,.12]],.011],
 t2:['foot','Остальные пальцы стопы',[.1,1,.2],[[.1275,.0145,.106],[.1575,.0115,.0755]],.013]
};
/* корешки по ключевым точкам дерматомов */
const ROOT={occ:'C2',bear:'C2–C3',nl:'C3',cu:'C3–C4',st:'C4',sl:'C5',ul:'C5',ef:'C5',fl_:'C6',h1:'C6',h2:'C7',h4:'C7–C8',h5:'C8',fm:'T1',um_:'T1–T2',ax:'T2',cp:'T4',ep:'T6–T7',um:'T10',la:'T11–T12',gr:'T12–L1',tf:'L2–L3',km:'L3',kf:'L3–L4',sm:'L4',am:'L4',sl_:'L5',df:'L5',t1:'L5',t2:'L5',al:'S1',he:'S1',so:'S1',fo:'L5–S1',pop:'S2',tb:'S2',is:'S3'};
/* нервы: n, зоны, поиск в модели, где чаще бывает тесно */
const NRV=[
 {n:'Срединный нерв',z:['h1','h2','h4','hp'],rx:/median nerve/i,w:'Проходит через канал на запястье и между головками круглого пронатора.'},
 {n:'Локтевой нерв',z:['h5','h4','em'],rx:/ulnar nerve/i,w:'Лежит почти под кожей в борозде за внутренней стороной локтя.'},
 {n:'Лучевой нерв',z:['hb','fb','wl','el'],rx:/radial nerve/i,w:'Огибает плечевую кость сзади и проходит через супинатор под локтем.'},
 {n:'Подмышечный нерв',z:['sl'],rx:/axillary nerve/i,w:'Огибает шейку плечевой кости под дельтовидной мышцей.'},
 {n:'Плечевое сплетение',z:['st','sl','ul','fl_','h1','h2','h5','fm','um_'],rx:/brachial plexus/i,w:'Выходит между лестничными мышцами, идёт под ключицей и под малой грудной.'},
 {n:'Большой затылочный нерв',z:['occ','vert','eye'],rx:/greater occipital nerve/i,w:'Огибает нижнюю косую мышцу головы и проходит через полуостистую к краю затылка.'},
 {n:'Малый затылочный и большой ушной нервы',z:['bear','ear','cheek'],rx:/(lesser occipital|great auricular) nerve/i,w:'Огибают задний край кивательной мышцы посередине шеи и поднимаются к уху и затылку.'},
 {n:'Надключичные нервы',z:['cu','st','sf'],rx:/supraclavicular nerves/i,w:'Выходят из-под заднего края кивательной мышцы и спускаются через ключицу.'},
 {n:'Тройничный нерв',z:['fore','eye','cheek','temp'],rx:/^(maxillary nerve|mental nerve|infra-?orbital|.*supra-?orbital nerve|mandibular nerve|ophthalmic nerve)/i,w:'Ветви выходят на лицо над глазом, под глазом и на подбородке.'},
 {n:'Межрёберные нервы',z:['cp','sd','ep','hy','mb','um'],rx:/intercostal nerve/i,w:'Идут вдоль нижнего края рёбер и дальше в стенку живота.'},
 {n:'Наружный кожный нерв бедра',z:['tl'],rx:/lateral femoral cutaneous nerve/i,w:'Проходит у передней верхней ости таза, под поясом брюк.'},
 {n:'Бедренный нерв и его кожная ветвь',z:['tf','kf','km','sm'],rx:/(^femoral nerve$|saphenous nerve)/i,w:'Выходит на бедро под паховой связкой рядом с артерией.'},
 {n:'Запирательный нерв',z:['tm','km'],rx:/obturator nerve/i,w:'Идёт из таза к приводящим мышцам.'},
 {n:'Седалищный нерв',z:['bl','tb','pop','cf','sl_','so'],rx:/^(sciatic nerve|tibial nerve|common fibular nerve)$/i,w:'Выходит из таза под грушевидной мышцей; похожую боль даёт и корешок в пояснице.'},
 {n:'Общий малоберцовый нерв',z:['sl_','df','t1','t2'],rx:/(common|deep|superficial) (fibular|peroneal) nerve/i,w:'Огибает малоберцовую кость сразу под её головкой, прямо под кожей.'},
 {n:'Большеберцовый нерв',z:['so','fo','he','am'],rx:/(^tibial nerve$|plantar nerve)/i,w:'Проходит за внутренней лодыжкой вместе с артерией.'}
];
/* куда может отдавать мышца: зоны и источники */
const REF={
 trapU:[['nl','nb','temp','fore'],['fpn']],lev:[['nb','im'],['fpn']],scm:[['ear','bear','fore','occ','cheek','eye'],['fpn','zhai']],splen:[['temp','eye','vert'],['fpn']],
 nkExt:[['occ','eye'],['fpn']],semisp:[['occ','eye'],['fpn']],jaw:[['cheek','temp','eye'],['fpn','tth']],serr:[['sd','im'],['fpn']],
 pecMaj:[['cp','um_','fm'],['fpn']],pecMin:[['cp','sf','um_','fm'],['fpn','bron']],infra:[['sf','sl','uf','ul'],['fpn','zhai']],supra:[['sl','el'],['fpn']],
 rhom:[['im'],['zhai']],tri:[['sl','sb'],['zhai']],tmin:[['sl','sb'],['zhai']],tmaj:[['sl','sb'],['zhai']],subsc:[['wb'],['zhai']],scal:[['cp','im','h1','h5'],['zhai']],
 delA:[['sf','sl'],['bron']],delM:[['sf','sl'],['bron']],bic:[['sf'],['bron']],cbr:[['sf'],['bron']],lat:[['sf'],['bron']],
 wext:[['el'],['zhai']],supi:[['el'],['zhai']],thL:[['wl'],['zhai']],
 recAbd:[['mb','lb','cs'],['trunk']],obl:[['ep','gr','la'],['trunk']],trAbd:[['gr','la'],['trunk']],ilio:[['mb','lb','si','bu','tf','gr'],['trunk']],
 ql:[['lb','si','bl','ic','la','gr','gt'],['trunk','fpn']],erL:[['la','bu'],['fpn']],gmax:[['bu','bl','sa','tb'],['trunk','fpn']],gmed:[['bu','sa','gt'],['trunk']],
 gmin:[['bl','tl','sl_','al'],['trunk','zhai']],addH:[['gr','tm','km','sf_'],['trunk']],ham:[['bl','is','tb','pop','cf'],['trunk']],bfem:[['cf','pop'],['fpn','trunk']],
 rf:[['kf','tf'],['fpn']],vmo:[['km'],['fpn']],quad:[['kf','tf','km'],['fpn','zhai']],calf:[['cf','so','he','si'],['fpn']],tibP:[['am'],['zhai']],toeF:[['am'],['zhai']],
 pir:[['sl_'],['zhai']],rotH:[['tm'],['zhai']]
};
/* когда боль в этом месте – не к массажисту */
const FLAG={
 heart:{n:'Боль или давление в груди',t:'Отдаёт в руку, шею, челюсть, спину или живот, есть одышка, холодный пот, тошнота – вызвать скорую (103 или 112). Массаж не начинать.',s:'mi'},
 neck:{n:'Внезапная необычная боль в шее или голове',t:'Особенно с одной стороны, не меняется от движений головы, с головокружением, двоением, нарушением речи или глотания, слабостью или онемением – шею не трогать, скорая (103 или 112).',s:'cad'},
 ces:{n:'Онемение в промежности, проблемы с мочой или стулом',t:'Вместе с болью в пояснице или слабостью в обеих ногах – срочно в больницу (103 или 112).',s:'ces'},
 dvt:{n:'Одна нога или рука опухла, болит, горячая',t:'Кожа покраснела или потемнела, видны вздутые вены – возможен тромб. Не массировать, срочно к врачу. При одышке или боли в груди – скорая.',s:'dvt'},
 aor:{n:'Заметная пульсация в животе',t:'Живот не продавливать, направить к врачу.',s:'abmp'},
 joint:{n:'Сустав горячий, красный, опухший',t:'Сам сустав не трогать. Если есть температура или боль сильная – к врачу.',s:'ny'},
 num:{n:'Онемение или слабость нарастают',t:'Рука или нога слабеет, немеет всё сильнее – сначала к врачу.',s:'ny'}
};
const FLAGS={head:['neck','heart'],neck:['neck','heart','num'],sh:['heart','num','joint'],th:['heart'],ch:['heart'],arm:['heart','dvt','num'],hand:['num','joint'],low:['ces','num'],hip:['ces','num'],abd:['heart','aor'],leg:['dvt','num'],knee:['dvt','joint'],sin:['dvt','num'],foot:['dvt','joint']};
/* какими движениями проверить: сцены «Движения» */
const TST={head:['te_neck','te_dnf'],neck:['te_neck','te_dnf','te_arm'],sh:['te_arm','te_scap','te_apley','te_pmin'],th:['te_rot','te_arm','te_scap'],ch:['te_pmin','te_rot'],arm:['te_arm','te_neck'],hand:['te_neck'],low:['te_bend','te_slr','te_thomas','te_bridge'],hip:['te_one','te_thomas','te_ober','te_bridge'],abd:['te_core','te_rot'],leg:['te_slr','te_thomas','te_sls'],knee:['te_squat','te_sls','te_lunge'],sin:['te_heel','te_lunge'],foot:['te_lunge','te_heel','te_one']};
/* ---------- опасные зоны ---------- lvl 2 – не давить, 1 – плоско и мягко; mid – одна по средней линии */
const DZ=[
 {id:'eye',n:'Глаза',l:2,d:F_,p:[[.031,1.604,.03]],r:.017,w:'Глазное яблоко не защищено.',h:'С контактными линзами лицом вниз не укладывать.',rx:/^$/},
 {id:'fac',n:'За мочкой уха',l:2,d:[1,0,-.25],p:[[.035,1.563,-.02]],r:.013,w:'Здесь выходит лицевой нерв, рядом шиловидный отросток.',h:'Обойти, не заводить пальцы за угол челюсти.',rx:/^Facial nerve|styloid process|external carotid/i},
 {id:'gon',n:'Край затылка',l:1,d:[.2,0,-1],p:[[.024,1.568,-.045]],r:.016,w:'Через мышцы к коже выходит большой затылочный нерв, рядом затылочная артерия.',h:'Работать можно, но не держать давление долго в одной точке: может начаться головная боль.',rx:/occipital nerve|occipital artery/i},
 {id:'ant',n:'Шея спереди',l:2,d:[.45,0,.9],p:[[.02,1.465,-.01],[.024,1.515,-.01]],r:.019,w:'Сонная артерия, яремная вена, блуждающий нерв, гортань, щитовидная железа, лимфатические узлы.',h:'Без отдельного обучения не работать. Почувствовали пульс – сразу убрать руку: давление на сонную артерию вызывает головокружение и обморок.',rx:/(common|internal|external) carotid artery|internal jugular vein|vagus nerve|thyroid gland|hyoid bone|thyroid cartilage/i},
 {id:'pos',n:'Боковой треугольник шеи',l:2,d:[.75,.45,.1],p:[[.04,1.44,-.018]],r:.019,w:'Над ключицей лежат плечевое сплетение, наружная яремная вена, добавочный нерв, подключичная артерия, на передней лестничной мышце – диафрагмальный нерв.',h:'Плоскими пальцами, без нажима вниз под ключицу. Прострел или мурашки в руке – сразу сменить давление.',rx:/(trunk|roots|division).*brachial plexus|external jugular vein|accessory nerve|phrenic nerve|supraclavicular nerves|subclavian (artery|vein)/i},
 {id:'cla',n:'Под ключицей',l:1,d:[.1,.1,1],p:[[.1,1.372,0],[.126,1.366,-.005]],v:[.35,.12,1],r:.014,w:'Под ключицей и малой грудной мышцей идут сосуды и нервы руки.',h:'Без нажима пальцем в глубину.',rx:/cord of brachial plexus|axillary (artery|vein)$|subclavian (artery|vein)|cephalic vein/i},
 {id:'bre',n:'Молочная железа',l:1,d:[.1,0,1],p:[[.075,1.285,.03]],r:.042,w:'Железистая ткань и лимфатические сосуды.',h:'Обходить. Грудную мышцу прорабатывать от ключицы, грудины и подмышки, заранее объяснив клиенту.',rx:/pectoralis major$|mammary gland/i},
 {id:'xip',n:'Мечевидный отросток',l:2,mid:1,d:F_,p:[[0,1.247,.05]],r:.014,w:'Тонкий отросток над печенью.',h:'Особенно опасен резкий нажим вниз.',rx:/xiphoid process|left lobe of liver|^liver/i},
 {id:'liv',n:'Подреберье',l:1,d:[.35,0,1],p:[[.07,1.155,.03]],r:.032,w:'Справа печень, слева селезёнка и желудок. Увеличенные органы выходят из-под рёбер.',h:'Глубоко под рёбра не давить.',rx:/^spleen$|segment|gallbladder|^liver|^stomach/i},
 {id:'aor',n:'Середина живота',l:2,mid:1,d:F_,p:[[0,1.12,.02],[0,1.035,.02]],r:.02,w:'У позвоночника лежит брюшная аорта.',h:'Почувствовали пульс – убрать руку и переставить. Если пульсация видна снаружи – живот не трогать, к врачу.',rx:/abdominal aorta|inferior vena cava/i},
 {id:'kid',n:'Почки и нижние рёбра',l:1,d:B_,p:[[.06,1.135,-.04],[.065,1.105,-.035]],r:.026,w:'Почки прикрыты только мышцами, концы двух нижних рёбер ни к чему не прикреплены.',h:'Без ударных приёмов и без сильного нажима на концы рёбер.',rx:/kidney$|(eleventh|twelfth) rib$/i},
 {id:'spi',n:'Остистые отростки',l:1,mid:1,d:B_,p:[[0,1.42,-.05],[0,1.22,-.05],[0,1.02,-.05]],r:.009,w:'Кость прямо под кожей.',h:'Работать по мышцам сбоку, не по самим отросткам.',rx:/vertebra$/i},
 {id:'axi',n:'Подмышка',l:2,d:D_,p:[[.153,1.235,-.028]],r:.022,w:'Подмышечные артерия и вена, пучки сплетения, лимфатические узлы.',h:'К подлопаточной – только медленно и плоско, прижимаясь к лопатке. Пульс или мурашки – убрать руку.',rx:/axillary (artery|vein|nerve|nodes)|cord of brachial plexus|brachial (artery)$|axillary nodes/i},
 {id:'bra',n:'Внутренняя сторона руки выше локтя',l:1,d:[-1,0,.15],p:[[.178,1.195,-.02],[.194,1.15,-.018]],r:.013,w:'Плечевая артерия, вены, срединный и локтевой нервы лежат между двуглавой и трёхглавой.',h:'Широко и мягко, без продольного нажима в борозду.',rx:/brachial artery$|basilic vein|median nerve$|ulnar nerve$|musculocutaneous nerve/i},
 {id:'rad',n:'Рука выше локтя сзади-снаружи',l:1,d:[.75,0,-.65],p:[[.182,1.205,-.032]],r:.016,w:'Лучевой нерв прижат к кости.',h:'Не давить поперёк кости; мурашки в кисти – сменить место.',rx:/^radial nerve$|deep brachial artery$/i},
 {id:'cub',n:'Локтевой сгиб',l:2,d:F_,p:[[.208,1.125,-.02]],r:.017,w:'Плечевая артерия, срединный нерв и подкожные вены.',h:'Обойти.',rx:/brachial artery$|median nerve$|median cubital vein|(basilic|cephalic) vein$/i},
 {id:'uln',n:'Борозда за внутренней стороной локтя',l:2,d:[-.75,0,-.65],p:[[.2,1.122,-.036]],r:.011,w:'Локтевой нерв лежит почти под кожей.',h:'При нажиме отдаёт в мизинец.',rx:/^ulnar nerve$/i},
 {id:'car',n:'Запястье',l:1,d:F_,p:[[.247,.888,.02]],r:.014,w:'Срединный нерв и сухожилия в узком канале.',h:'Если у клиента немеют пальцы – сюда не давить.',rx:/^median nerve$|flexor retinaculum/i},
 {id:'fem',n:'Пах',l:2,d:[.1,0,1],p:[[.058,.885,.005],[.064,.845,.005]],r:.021,w:'Бедренные артерия, вена и нерв, паховые лимфатические узлы.',h:'Приводящие прорабатывать ниже, на верхнюю треть с нажимом не заходить.',rx:/^(left|right)? ?femoral (artery|vein|nerve)$|inguinal node/i},
 {id:'sci',n:'Ниже грушевидной мышцы',l:1,d:[.1,0,-1],p:[[.072,.885,-.05]],r:.02,w:'Из таза выходит седалищный нерв.',h:'Плоской ладонью или предплечьем. Прострел в ногу – сразу сместиться.',rx:/^sciatic nerve$|piriformis$/i},
 {id:'pop',n:'Подколенная ямка',l:2,d:B_,p:[[.075,.475,-.03],[.072,.445,-.03]],r:.022,w:'Подколенные артерия и вена, большеберцовый и малоберцовый нервы, малая подкожная вена.',h:'Проходить лёгким поглаживанием.',rx:/popliteal (artery|vein)$|^(tibial|common fibular) nerve$|small saphenous vein/i},
 {id:'fib',n:'Под головкой малоберцовой кости',l:2,d:[1,0,-.35],p:[[.1,.425,-.035]],r:.012,w:'Общий малоберцовый нерв огибает кость под кожей.',h:'Начинать на ладонь ниже: давление на нерв ослабляет подъём стопы.',rx:/common fibular nerve$/i},
 {id:'gsv',n:'Большая подкожная вена',l:1,d:[-1,0,.25],p:[[.05,.361,-.012],[.071,.243,-.007],[.065,.142,-.009],[.064,.105,0]],r:.009,w:'Крупная вена сразу под кожей.',h:'Лёгкие поглаживания вверх. Вздутые узлы обходить.',rx:/great saphenous vein$/i},
 {id:'ssv',n:'Малая подкожная вена',l:1,d:B_,p:[[.068,.37,-.045],[.075,.1,-.04]],r:.008,w:'Идёт по середине икры под кожей.',h:'Вздутые узлы обходить; при боли и отёке одной ноги не массировать.',rx:/small saphenous vein$/i},
 {id:'tar',n:'За внутренней лодыжкой',l:1,d:[-1,0,-.5],p:[[.06,.065,-.035]],r:.012,w:'Большеберцовый нерв и артерия у самой кожи.',h:'Плоским пальцем, без точечного нажима.',rx:/^tibial nerve$|posterior tibial artery$/i}
];
/* важные структуры, о которых предупреждаем в столбике под рукой */
const DNG=[[/carotid artery$/i,2],[/internal jugular vein/i,2],[/external jugular vein/i,1],[/vagus nerve/i,2],[/subclavian (artery|vein)$/i,2],[/axillary (artery|vein)$/i,2],[/axillary nerve$/i,1],[/brachial artery$/i,2],[/^(median|ulnar|radial) nerve$/i,2],[/musculocutaneous nerve/i,1],[/femoral (artery|vein)$/i,2],[/^femoral nerve$/i,2],[/popliteal (artery|vein)$/i,2],[/^(tibial|common fibular|sciatic) nerve$/i,2],[/posterior tibial artery$/i,1],[/abdominal aorta$|inferior vena cava$/i,2],[/vertebral artery$/i,2],[/^facial nerve/i,2],[/occipital nerve$/i,1],[/accessory nerve/i,1],[/(trunk|cord|roots|division).*brachial plexus/i,2],[/saphenous vein$/i,1],[/thyroid gland/i,2],[/kidney$/i,1],[/(cervical|axillary|inguinal).*node/i,1],[/^facial artery|facial vein$/i,1],[/radial artery$|ulnar artery$/i,1],[/deep branch of radial nerve/i,1],[/xiphoid process/i,1]];
/* ---------- опрос перед сеансом ---------- */
const ASK=[
 {id:'mi',t:'Боль в груди',g:2,q:'Сейчас есть боль или давление в груди, одышка, холодный пот?',a:'Вызвать скорую: 103 или 112. Сеанс не начинать.',s:['mi']},
 {id:'cad',t:'Внезапная боль в шее или голове',g:2,q:'Недавно внезапно появилась сильная необычная боль в шее или голове, головокружение, двоение, трудно говорить или глотать?',a:'Шею не трогать, вызвать скорую: 103 или 112.',s:['cad']},
 {id:'ces',t:'Онемение в промежности или слабость ног',g:2,q:'Онемели промежность или внутренняя сторона бёдер, появились проблемы с мочеиспусканием или стулом, слабеют обе ноги?',a:'Срочно в больницу: 103 или 112.',s:['ces']},
 {id:'dvt',t:'Отёк и боль одной ноги или руки',g:2,q:'Одна нога или рука опухла, болит, горячая или покраснела?',a:'Не массировать: возможен тромб. Срочно к врачу, при одышке – скорая.',s:['dvt','ny']},
 {id:'fev',t:'Температура или инфекция',g:2,q:'Температура 38 °C и выше, острая инфекция?',a:'Перенести сеанс.',s:['ny']},
 {id:'tra',t:'Травма или операция',g:2,q:'Свежая травма, подозрение на перелом, недавняя операция?',a:'Перенести до разрешения врача.',s:['ny']},
 {id:'alc',t:'Притуплённые ощущения',g:2,q:'Алкоголь или другие вещества, из-за которых притуплены ощущения?',a:'Сеанс не проводить.',s:['ny']},
 {id:'bl',t:'Лекарства, разжижающие кровь',g:1,q:'Принимает лекарства, разжижающие кровь, или легко появляются синяки?',a:'Глубокое давление не применять.',s:['ny','nccih']},
 {id:'thr',t:'Тромбоз в прошлом',g:1,q:'Был тромбоз или воспаление вен?',a:'До ответа врача ноги не массировать.',s:['ny','dvt']},
 {id:'ht',t:'Сердце, давление, отёки',g:1,q:'Болезнь сердца, высокое давление, которое не удаётся держать, отёки из-за сердца или почек?',a:'По отёкам не работать.',s:['ny']},
 {id:'onc',t:'Онкология',g:1,q:'Онкологическое заболевание сейчас или идёт лечение?',a:'Место опухоли не трогать.',s:['ny']},
 {id:'ost',t:'Хрупкие кости',g:1,q:'Остеопороз или долгий приём гормонов, от которых слабеют кости?',a:'Без сильного нажима и рывков: возможен перелом.',s:['ny','nccih']},
 {id:'pre',t:'Беременность',g:1,q:'Беременность?',a:'В первые три месяца живот и крестец глубоко не прорабатывать, на позднем сроке на спину не укладывать.',s:['ny','abmp']},
 {id:'dia',t:'Сниженная чувствительность',g:1,q:'Диабет или места с плохой чувствительностью?',a:'Давить легче обычного: клиент может не почувствовать боль.',s:['ny']},
 {id:'ner',t:'Нервы, паралич, травма головы',g:1,q:'Повреждение нерва, паралич, недавняя травма головы?',a:'Без разрешения врача не начинать.',s:['ny','yin']},
 {id:'aor',t:'Аорта',g:1,q:'Врач говорил про расширение аорты или в животе видна пульсация?',a:'Живот не трогать.',s:['abmp']},
 {id:'var',t:'Варикоз',g:0,q:'Варикозные узлы?',a:'Узлы обходить, вокруг – лёгкие поглаживания.',s:['ny']},
 {id:'ski',t:'Кожа',g:0,q:'Раны, ожоги, свежие рубцы, синяки, сыпь, кожная инфекция?',a:'Эти места обойти. Если сыпь заразная – перенести сеанс.',s:['ny']},
 {id:'imp',t:'Протез или имплант',g:0,q:'Протез, пластины, имплант?',a:'Место обойти, давление рядом уменьшить.',s:['ny']},
 {id:'joi',t:'Горячий сустав',g:0,q:'Есть горячий опухший сустав?',a:'Сам сустав не трогать, работать только с мышцами вокруг.',s:['ny']},
 {id:'alg',t:'Аллергия',g:0,q:'Аллергия на масла, кремы, запахи?',a:'Взять средство без запаха, проверить на небольшом участке кожи.',s:[]},
 {id:'len',t:'Линзы',g:0,q:'Контактные линзы?',a:'Попросить снять или не укладывать лицом вниз.',s:['abmp']}
];
const ASKG=['Обойти место или изменить приём','Сначала согласовать с врачом','Сеанс не начинать'],ONE=/^te_(bend|squat|dnf|core|wall|scap)$/;
/* ---------- приёмы: положение клиента, рука, движение для проверки, простые слова для клиента ---------- */
/* p: pr – на животе, su – на спине, si – на боку, se – сидя; h: th большие пальцы, fi пальцы, pa ладонь, fo предплечье, pi щипок; no – руками не достать, adv – только после отдельного обучения */
const TPOS={pr:'На животе',su:'На спине',si:'На боку',se:'Сидя'},THND={th:'Большой палец',fi:'Подушечки пальцев',pa:'Ладонь',fo:'Предплечье',pi:'Щипковый захват'};
const TECH={
 trapU:{p:['se','pr'],h:'pi',d:'Захватите валик между шеей и плечом и отведите его от шеи. Вглубь, к ключице, не давить.',c:'Попросите приподнять плечо к уху.',m:'Мышца от шеи к плечу',s:'Поднимает плечо и держит его, когда вы несёте сумку.'},
 trapM:{p:['pr'],h:'pa',d:'Ладонь между лопаткой и позвоночником, движение от позвоночника к лопатке и обратно.',c:'Попросите свести лопатки.',m:'Мышца между лопатками',s:'Сводит лопатки и не даёт плечам уходить вперёд.'},
 trapL:{p:['pr'],h:'pa',d:'От нижних грудных позвонков вверх и наружу, к лопатке.',c:'Лёжа на животе попросите поднять вытянутую вперёд руку.',m:'Нижняя мышца лопатки',s:'Тянет лопатку вниз и помогает поднять руку над головой.'},
 lev:{p:['pr','se'],h:'th',d:'Палец у верхнего угла лопатки, движение поперёк тяжа. На шее – мягче.',c:'Попросите приподнять плечо и чуть повернуть голову в эту же сторону.',m:'Мышца от шеи к лопатке',s:'Поднимает лопатку, помогает наклонять и поворачивать шею.'},
 rhom:{p:['pr'],h:'th',d:'Рука клиента свешена – лопатка отходит, и мышца открывается. От позвоночника косо вниз к краю лопатки.',c:'Кисть за поясницей: попросите оторвать её от спины.',m:'Мышца между лопаткой и позвоночником',s:'Притягивает лопатку к позвоночнику.'},
 serr:{p:['si'],h:'fi',d:'Рука клиента вытянута вперёд. Плоскими пальцами по зубцам на рёбрах, не вдавливая между рёбрами.',c:'Попросите потянуться вытянутой рукой вперёд.',m:'Мышца на рёбрах под рукой',s:'Прижимает лопатку к рёбрам и выводит руку вперёд, когда вы толкаете.'},
 delA:{p:['su'],h:'pa',d:'Ладонью или плоскими пальцами от ключицы вниз по плечу.',c:'Попросите поднять прямую руку вперёд.',m:'Плечо спереди',s:'Поднимает руку вперёд.'},
 delM:{p:['se','si'],h:'pa',d:'От края плеча вниз, до середины плечевой кости.',c:'Попросите отвести руку в сторону.',m:'Плечо сбоку',s:'Поднимает руку в сторону.'},
 delP:{p:['pr'],h:'pa',d:'От ости лопатки вниз и наружу.',c:'Попросите отвести руку назад.',m:'Плечо сзади',s:'Отводит руку назад.'},
 supra:{p:['pr','se'],h:'th',d:'Через трапециевидную, вдоль верхнего края ости лопатки – от позвоночника к плечу.',c:'Попросите начать отводить руку в сторону.',m:'Мышца над лопаткой',s:'Помогает начать подъём руки и удерживает плечо в суставе.'},
 infra:{p:['pr'],h:'th',d:'Ниже ости лопатки, движение вдоль волокон – к плечевому суставу.',c:'Локоть согнут: попросите повернуть предплечье наружу.',m:'Мышца на лопатке',s:'Поворачивает плечо наружу и удерживает сустав.'},
 tmin:{p:['pr'],h:'th',d:'Узкая полоса по наружному краю лопатки, над большой круглой.',c:'Локоть согнут: попросите повернуть предплечье наружу.',m:'Маленькая мышца у края лопатки',s:'Поворачивает плечо наружу.'},
 subsc:{p:['su'],h:'fi',d:'Рука отведена. Пальцы медленно скользят по задней стенке подмышки к передней поверхности лопатки. Мурашки в руке – сразу убрать давление.',c:'Попросите прижать ладонь к животу.',m:'Мышца под лопаткой',s:'Поворачивает плечо внутрь.'},
 pecMaj:{p:['su'],h:'pa',d:'От грудины и ключицы к плечу. Ткань молочной железы обходят.',c:'Попросите прижать ладони одну к другой перед собой.',m:'Грудная мышца',s:'Сводит руки перед собой и толкает.'},
 pecMin:{p:['su'],h:'fi',d:'Через большую грудную, ниже ключицы и ближе к плечу, плоскими пальцами к рёбрам. Мурашки в руке – сразу убрать давление.',c:'Попросите оторвать плечо от стола вперёд.',m:'Маленькая мышца под грудной',s:'Тянет плечо вперёд и вниз.'},
 lat:{p:['pr','si'],h:'pi',d:'Край у подмышки – щипком, широкую часть – ладонью от поясницы к подмышке.',c:'Попросите прижать руку к телу и потянуть назад.',m:'Широкая мышца спины',s:'Тянет руку вниз и назад, как при подтягивании.'},
 tmaj:{p:['pr'],h:'pi',d:'Вместе с широчайшей, щипком за заднюю стенку подмышки.',c:'Попросите прижать руку к телу и повернуть её внутрь.',m:'Мышца от лопатки к руке',s:'Тянет руку назад и поворачивает внутрь.'},
 bic:{p:['su'],h:'pi',d:'Щипком или ладонью от локтя к плечу. Внутренний край не продавливать.',c:'Попросите согнуть локоть ладонью вверх.',m:'Бицепс',s:'Сгибает локоть и поворачивает ладонь вверх.'},
 brach:{p:['su'],h:'th',d:'С наружной стороны, под двуглавой. С внутренней стороны проходят сосуды и нервы.',c:'Попросите согнуть локоть ладонью вниз.',m:'Мышца под бицепсом',s:'Сгибает локоть.'},
 cbr:{p:['su'],h:'fi',d:'Рука отведена. Плоскими пальцами под короткой головкой двуглавой; рядом артерия и нервы.',c:'Попросите прижать плечо к телу и чуть вперёд.',m:'Мышца на внутренней стороне плеча',s:'Приводит руку к телу.'},
 tri:{p:['pr'],h:'pa',d:'Рука свешена с края стола. Ладонью или щипком от локтя к плечу.',c:'Попросите разогнуть локоть против вашей руки.',m:'Трицепс',s:'Разгибает локоть, когда вы отталкиваетесь.'},
 wext:{p:['su','se'],h:'th',d:'Предплечье лежит ладонью вниз. От запястья к локтю вдоль мышц.',c:'Попросите поднять кисть вверх.',m:'Мышцы предплечья сверху',s:'Поднимают кисть и выпрямляют пальцы.'},
 wflex:{p:['su'],h:'pa',d:'Предплечье лежит ладонью вверх. От запястья к локтю вдоль мышц.',c:'Попросите согнуть кисть и сжать пальцы.',m:'Мышцы предплечья со стороны ладони',s:'Сгибают кисть и сжимают пальцы.'},
 pron:{p:['su'],h:'th',d:'Косой валик ниже локтевого сгиба. Под ним проходит срединный нерв – давить мягко.',c:'Попросите повернуть ладонь вниз.',m:'Мышца, поворачивающая ладонь вниз',s:'Поворачивает ладонь вниз.'},
 supi:{p:['su','se'],h:'th',d:'Через разгибатели, снаружи под локтем. Сквозь мышцу проходит ветвь лучевого нерва – давить мягко.',c:'Попросите повернуть ладонь вверх.',m:'Мышца, поворачивающая ладонь вверх',s:'Поворачивает ладонь вверх.'},
 then:{p:['su','se'],h:'th',d:'Возвышение у основания большого пальца, от запястья к пальцу.',c:'Попросите прижать большой палец к мизинцу.',m:'Мышцы у основания большого пальца',s:'Двигают большой палец.'},
 thL:{p:['su','se'],h:'th',d:'Вдоль предплечья к основанию большого пальца.',c:'Попросите отвести большой палец.',m:'Длинные мышцы большого пальца',s:'Отводят и сгибают большой палец.'},
 handI:{p:['su','se'],h:'fi',d:'Между пястными костями с тыльной стороны кисти.',c:'Попросите развести пальцы.',m:'Маленькие мышцы между костями кисти',s:'Разводят и сводят пальцы.'},
 hypo:{p:['su','se'],h:'th',d:'Мягкое возвышение со стороны мизинца.',c:'Попросите отвести мизинец.',m:'Мышцы у основания мизинца',s:'Двигают мизинец.'},
 scm:{p:['su'],h:'pi',d:'Мягким щипком приподнимают мышцу от шеи. Внутрь от её переднего края не заходить: там сонная артерия.',c:'Попросите повернуть голову в другую сторону.',m:'Косая мышца спереди шеи',s:'Поворачивает и наклоняет голову.'},
 scal:{p:['su'],h:'fi',d:'Плоскими пальцами сзади от косой мышцы шеи, без нажима вниз под ключицу. Мурашки в руке – сразу убрать давление.',c:'Попросите глубоко вдохнуть.',m:'Боковые мышцы шеи',s:'Наклоняют шею вбок и помогают вдоху.'},
 nkExt:{p:['pr','su'],h:'th',d:'По бокам от позвонков, от основания шеи к затылку.',c:'Попросите чуть приподнять голову от подголовника.',m:'Мышцы шеи сзади',s:'Держат голову и разгибают шею.'},
 splen:{p:['pr','su'],h:'th',d:'Косо от нижних шейных позвонков вверх, к кости за ухом.',c:'Попросите повернуть голову в эту же сторону.',m:'Мышцы шеи сзади и сбоку',s:'Поворачивают и запрокидывают голову.'},
 semisp:{p:['pr','su'],h:'th',d:'Продольный валик рядом с позвонками.',c:'Попросите прижать затылок к вашей руке.',m:'Длинные мышцы шеи сзади',s:'Удерживают и запрокидывают голову.'},
 subocc:{p:['su'],h:'fi',d:'Голова лежит на ладонях, пальцы под краем затылка: давит вес самой головы. Долго в одной точке не держать.',c:'Попросите посмотреть одними глазами вверх.',m:'Маленькие мышцы под затылком',s:'Делают точные движения головой.'},
 longC:{no:1,c:'Попросите кивнуть, втянув подбородок.',m:'Глубокие мышцы спереди шеи',s:'Удерживают шею и помогают кивнуть.'},
 hyo:{adv:1,p:['su'],h:'fi',d:'Рядом гортань, щитовидная железа и сонные артерии: без отдельного обучения не массируют.',c:'Попросите глотнуть.',m:'Мышцы под подбородком',s:'Помогают глотать и открывать рот.'},
 jaw:{p:['su'],h:'fi',d:'Плоскими пальцами от скулы к углу челюсти. За мочку уха не заходить.',c:'Попросите сжать зубы.',m:'Жевательные мышцы',s:'Сжимают челюсти.'},
 face:{p:['su'],h:'fi',d:'Лёгкими движениями пальцев, глаза обходить.',c:'Попросите поднять брови или улыбнуться.',m:'Мышцы лица',s:'Двигают лицо: улыбка, брови, губы.'},
 eye:{no:1,c:'Попросите посмотреть в стороны.',m:'Мышцы глаза',s:'Поворачивают глаз и поднимают веко.'},
 phar:{no:1,c:'Попросите глотнуть.',m:'Мышцы горла и языка',s:'Помогают глотать и говорить.'},
 erT:{p:['pr'],h:'fo',d:'Вдоль позвоночника, отступив от него на ширину пальца.',c:'Попросите приподнять голову и грудь от стола.',m:'Длинные мышцы вдоль спины',s:'Держат спину прямо.'},
 erL:{p:['pr'],h:'fo',d:'Вдоль позвоночника от таза к рёбрам. На концы нижних рёбер не давить.',c:'Попросите приподнять ногу от стола.',m:'Мышцы поясницы',s:'Разгибают поясницу и держат корпус при наклоне.'},
 lumbD:{p:['pr'],h:'th',d:'Отдельно руками не выделяются: работают через длинные мышцы рядом с позвонками.',c:'Попросите слегка приподнять ногу.',m:'Короткие мышцы поясницы',s:'Удерживают соседние позвонки.'},
 ql:{p:['si'],h:'th',d:'На боку, рука над головой. Сбоку от длинных мышц спины, между ребром и гребнем таза, к позвоночнику. Не на самое нижнее ребро.',c:'Попросите подтянуть таз к рёбрам.',m:'Глубокая мышца поясницы сбоку',s:'Наклоняет корпус вбок и держит таз.'},
 serrP:{no:1,c:'Попросите глубоко вдохнуть.',m:'Тонкие мышцы под лопаткой и у нижних рёбер',s:'Помогают движению рёбер при дыхании.'},
 obl:{p:['si','su'],h:'pa',d:'Плоской ладонью по боку между рёбрами и тазом.',c:'Попросите потянуться плечом к противоположному колену.',m:'Косые мышцы живота',s:'Поворачивают и наклоняют корпус.'},
 trunk:{p:['si'],h:'pa',d:'Плоской ладонью по боку между рёбрами и тазом.',c:'Попросите наклониться вбок.',m:'Мышцы бока',s:'Наклоняют корпус вбок.'},
 recAbd:{p:['su'],h:'pa',d:'Колени согнуты. Мягко ладонью вдоль, середину живота не продавливать.',c:'Попросите приподнять голову и лопатки.',m:'Пресс',s:'Сгибает корпус и держит живот.'},
 trAbd:{no:1,c:'Попросите мягко втянуть низ живота.',m:'Глубокая мышца живота',s:'Подтягивает живот, как пояс.'},
 ilio:{adv:1,p:['su'],h:'fi',d:'Лежит за органами живота, рядом крупные сосуды: руками – только после отдельного обучения. Безопаснее растяжка и движение.',c:'Попросите приподнять колено к животу.',m:'Глубокая мышца от поясницы к бедру',s:'Поднимает бедро и наклоняет корпус вперёд.'},
 diaph:{adv:1,p:['su'],h:'fi',d:'Доступен только край под рёбрами на выдохе; мечевидный отросток не трогать.',c:'Попросите вдохнуть животом.',m:'Дыхательная мышца',s:'Главная мышца вдоха.'},
 icE:{p:['si'],h:'fi',d:'Плоским пальцем вдоль промежутка между рёбрами, на само ребро не давить.',c:'Попросите глубоко вдохнуть.',m:'Мышцы между рёбрами',s:'Поднимают рёбра на вдохе.'},
 icI:{no:1,c:'Попросите сильно выдохнуть.',m:'Внутренние мышцы между рёбрами',s:'Опускают рёбра при сильном выдохе.'},
 pfl:{no:1,c:'Проверяет врач или специалист по тазовому дну.',m:'Мышцы тазового дна',s:'Поддерживают органы таза.'},
 gmax:{p:['pr'],h:'fo',d:'Предплечьем или ладонью от крестца косо вниз и наружу.',c:'Попросите сжать ягодицы.',m:'Большая мышца ягодицы',s:'Разгибает бедро: помогает вставать и подниматься по лестнице.'},
 gmed:{p:['si'],h:'th',d:'Между ног подушка. Ниже гребня таза, веером к кости сбоку бедра.',c:'Попросите приподнять верхнюю ногу.',m:'Боковая мышца ягодицы',s:'Держит таз ровно, когда вы идёте и стоите на одной ноге.'},
 gmin:{p:['si'],h:'th',d:'Через среднюю ягодичную, чуть кпереди.',c:'Попросите приподнять верхнюю ногу и повернуть её внутрь.',m:'Глубокая боковая мышца ягодицы',s:'Держит таз при ходьбе.'},
 pir:{p:['pr'],h:'pa',d:'Через расслабленную ягодицу, посередине между крестцом и костью сбоку бедра. Прострел в ногу – сразу сместиться.',c:'Лёжа на животе, колено согнуто: попросите увести стопу внутрь против вашей руки.',m:'Глубокая мышца ягодицы',s:'Поворачивает бедро наружу.'},
 rotH:{p:['pr'],h:'pa',d:'Глубоко под ягодичной, ниже грушевидной; рядом седалищный нерв – плоско и мягко.',c:'Лёжа на животе, колено согнуто: попросите увести стопу внутрь против вашей руки.',m:'Глубокие мышцы тазобедренного сустава',s:'Поворачивают бедро наружу.'},
 tfl:{p:['si','su'],h:'th',d:'Короткое брюшко сразу ниже передней ости таза, вниз к наружной стороне бедра.',c:'Попросите приподнять ногу вперёд и в сторону.',m:'Мышца сбоку таза',s:'Помогает поднять ногу вперёд и в сторону.'},
 addH:{p:['su'],h:'pa',d:'Нога согнута и отведена, колено на подушке. Ладонью от колена вверх, не доходя до паха. Объясните и получите согласие.',c:'Попросите сжать колени.',m:'Внутренняя сторона бедра',s:'Сводит ноги вместе.'},
 quad:{p:['su'],h:'fo',d:'Ладонью или предплечьем от колена вверх.',c:'Попросите прижать колено к столу.',m:'Передняя сторона бедра',s:'Разгибает колено.'},
 rf:{p:['su'],h:'pa',d:'По середине бедра от колена вверх.',c:'Попросите поднять прямую ногу.',m:'Средняя мышца спереди бедра',s:'Разгибает колено и поднимает бедро.'},
 vmo:{p:['su'],h:'th',d:'Мягкая «капля» над внутренним краем коленной чашечки.',c:'Попросите полностью выпрямить колено.',m:'Мышца над коленом изнутри',s:'Помогает выпрямить колено.'},
 ham:{p:['pr'],h:'fo',d:'Под голенями валик. От колена к ягодице; подколенную ямку обходить.',c:'Попросите согнуть колено против вашей руки.',m:'Задняя сторона бедра',s:'Сгибает колено и отводит бедро назад.'},
 bfem:{p:['pr'],h:'pa',d:'Наружная часть задней стороны бедра, от колена вверх.',c:'Попросите согнуть колено, повернув голень наружу.',m:'Наружная мышца сзади бедра',s:'Сгибает колено.'},
 pes:{p:['su','pr'],h:'pa',d:'Плоской ладонью от внутренней стороны колена вверх.',c:'Попросите согнуть колено, повернув голень внутрь.',m:'Мышцы от таза к внутренней стороне колена',s:'Сгибают колено и поворачивают голень внутрь.'},
 pop:{adv:1,p:['pr'],h:'th',d:'Лежит в подколенной ямке рядом с артерией и нервом: в ямку не давят.',c:'Колено согнуто: попросите повернуть голень внутрь.',m:'Маленькая мышца под коленом',s:'Помогает начать сгибание колена.'},
 calf:{p:['pr'],h:'pa',d:'Стопа свешена или на валике. От ахиллова сухожилия вверх, подколенную ямку обходить.',c:'Попросите потянуть носок от себя.',m:'Икра',s:'Поднимает на носки и толкает вперёд при ходьбе.'},
 tibA:{p:['su'],h:'th',d:'Сразу снаружи от края большеберцовой кости, вдоль голени.',c:'Попросите потянуть носок на себя.',m:'Мышца спереди голени',s:'Поднимает носок, чтобы стопа не цеплялась за пол.'},
 tibP:{adv:1,p:['pr','si'],h:'fi',d:'Сама мышца глубоко за икрой. Доступно сухожилие за внутренней лодыжкой, рядом нерв и артерия.',c:'Попросите повернуть стопу подошвой внутрь.',m:'Глубокая мышца голени',s:'Поддерживает свод стопы.'},
 per:{p:['si','su'],h:'th',d:'По наружной стороне голени. Начинать на ладонь ниже головки малоберцовой кости: там проходит нерв.',c:'Попросите приподнять наружный край стопы.',m:'Мышцы сбоку голени',s:'Удерживают стопу, чтобы она не подворачивалась.'},
 toeF:{p:['pr'],h:'pa',d:'Глубоко под икрой: работают через неё или по сухожилиям за лодыжкой.',c:'Попросите согнуть пальцы стопы.',m:'Мышцы, сгибающие пальцы стопы',s:'Прижимают пальцы к полу.'},
 toeE:{p:['su'],h:'th',d:'Рядом с мышцей спереди голени, чуть наружу.',c:'Попросите поднять пальцы стопы.',m:'Мышцы, поднимающие пальцы стопы',s:'Поднимают пальцы стопы.'},
 footI:{p:['pr','su'],h:'th',d:'Вдоль свода от пятки к пальцам, большим пальцем или кулаком.',c:'Попросите приподнять свод стопы, не поджимая пальцы.',m:'Маленькие мышцы подошвы',s:'Поддерживают свод стопы.'},
 footD:{p:['su'],h:'th',d:'На тыле стопы ближе к наружной лодыжке, лёгким движением.',c:'Попросите поднять пальцы стопы.',m:'Мышцы на тыле стопы',s:'Помогают поднять пальцы.'}
};
const MGR=[['Шея и голова',['scm','scal','splen','semisp','nkExt','subocc','longC','hyo','jaw','face']],['Плечевой пояс',['trapU','trapM','trapL','lev','rhom','serr','supra','infra','tmin','tmaj','subsc','pecMaj','pecMin','lat']],['Рука',['delA','delM','delP','bic','brach','cbr','tri','wext','wflex','pron','supi','thL','then','hypo','handI']],['Спина и живот',['erT','erL','lumbD','ql','serrP','obl','trunk','recAbd','trAbd','ilio','diaph','icE','icI']],['Таз и бедро',['gmax','gmed','gmin','pir','rotH','tfl','addH','quad','rf','vmo','ham','bfem','pes','pfl']],['Голень и стопа',['calf','pop','tibA','tibP','per','toeF','toeE','footI','footD']]];

/* ================= СЕАНС: рабочий режим массажиста ================= */
var SES={on:false,tool:null,pt:null,R:.011,dz:false,dzCur:-1,col:null,dep:0,mk:null,sd:2,q:'',cur:-1,ver:null,step:0,S:null,tm:null,cli:null,ready:false,muscOnly:false};
const SE=(tag,cls,txt,par,fn)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(tag==='button'){e.type='button';if(fn)e.addEventListener('click',fn)}if(par)par.appendChild(e);return e};
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),v3a=a=>new THREE.Vector3(a[0],a[1],a[2]);
const sideTx=s=>s===1?', слева':s===2?', справа':'';
/* ---------- геометрия: кожа и границы структур на процессоре ---------- */
let SKN=null,PBX=null;
/* фигура сеанса – та же кожа, что в слое «Кожа»: одна поверхность, посаженная на мышцы; к ней – карта кожи (развёртка, затенение складок, бельё) и текстура */
let sesBuf=null,sesWait=null;
function sesLoad(){return sesWait||(sesWait=(async()=>{const V=M.skm[0],b=new Uint8Array(await loadChk('data/skinmap.png'+AV,M.skm[1],M.fh&&M.fh.skinmap)),uv=new Uint16Array(V*2),s=new Uint8Array(V*4);let o=0;
  for(let k=0;k<2;k++){let a=0;for(let i=0;i<V;i++){const z=b[o+i]|b[o+V+i]<<8;a=a+(z&1?-(z+1>>1):z>>1)&65535;uv[i*2+k]=a}o+=2*V}
  for(let k=0;k<4;k++){let a=0;for(let i=0;i<V;i++){a=a+b[o+i]&255;s[i*4+k]=a}o+=V}
  skinTexLoad();const g=meshes.integumentary.geometry;g.setAttribute('uv',new THREE.BufferAttribute(uv,2,true));g.setAttribute('aS',new THREE.BufferAttribute(s,4,true));SKU.uSkM.value=1;sesBuf={uv,s};dirty=true})().catch(e=>{sesWait=null;if(e&&e.stale)relFix(e.message);throw e}))}
function skinTexLoad(){if(SKU.tSkin.value)return;new THREE.TextureLoader().load('data/skin.jpg'+AV,t=>{t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());SKU.tSkin.value=t;SKU.uTx.value=1;dirty=true},undefined,()=>{})}
function skinData(){if(SKN)return SKN;const g=meshes.integumentary.geometry,Q=g.attributes.position.array,N8=g.attributes.normal.array,ia=g.index.array,s4=sesBuf.s,idx=(()=>{let n=0;const o=new Uint32Array(ia.length);for(let k=0;k<ia.length;k+=3)if(s4[ia[k]*4+3]){o[n]=ia[k];o[n+1]=ia[k+1];o[n+2]=ia[k+2];n+=3}return o.slice(0,n)})(),nv=Q.length/3,pos=new Float32Array(nv*3),nor=new Float32Array(nv*3);
  for(let j=0;j<nv*3;j++){pos[j]=Q[j]/65535*M.ext[j%3]+M.min[j%3];nor[j]=N8[j]/127}
  /* пачки треугольников с описанными шарами: луч проверяет только те, мимо которых проходит */
  const CN=192,nc=Math.ceil(idx.length/CN),ch=new Float32Array(nc*4);for(let c=0;c<nc;c++){const a=c*CN,z=Math.min(idx.length,a+CN);let x=0,y=0,w=0;for(let k=a;k<z;k++){const v=idx[k]*3;x+=pos[v];y+=pos[v+1];w+=pos[v+2]}const n=z-a;x/=n;y/=n;w/=n;let r=0;for(let k=a;k<z;k++){const v=idx[k]*3;r=Math.max(r,(pos[v]-x)**2+(pos[v+1]-y)**2+(pos[v+2]-w)**2)}ch[c*4]=x;ch[c*4+1]=y;ch[c*4+2]=w;ch[c*4+3]=Math.sqrt(r)+1e-5}
  /* сетка для поиска ближайшей точки кожи */
  const cs=.02,grid=new Map(),key=(x,y,z)=>Math.floor(x/cs)*73856093^Math.floor(y/cs)*19349663^Math.floor(z/cs)*83492791;
  for(let j=0;j<nv;j++){const q=key(pos[j*3],pos[j*3+1],pos[j*3+2]);let L=grid.get(q);if(!L)grid.set(q,L=[]);L.push(j)}
  SKN={pos,nor,idx,nv,cs,grid,key,ch,CN};return SKN}
function skinNear(x,y,z,max){const S=skinData(),c=S.cs,R=Math.ceil((max||.06)/c);let bd=1e9,bj=-1;for(let r=0;r<=R;r++){for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let d=-r;d<=r;d++){if(Math.max(Math.abs(a),Math.abs(b),Math.abs(d))!==r)continue;const L=S.grid.get(S.key(x+a*c,y+b*c,z+d*c));if(L)for(const j of L){const q=(S.pos[j*3]-x)**2+(S.pos[j*3+1]-y)**2+(S.pos[j*3+2]-z)**2;if(q<bd){bd=q;bj=j}}}if(bj>=0&&Math.sqrt(bd)<=r*c)break}return bj<0?null:[bj,Math.sqrt(bd)]}
/* луч по коже: out – ищем выход изнутри наружу, иначе первое попадание снаружи */
function skinRay(o,d,out){const S=skinData(),P=S.pos,I=S.idx,ox=o.x,oy=o.y,oz=o.z,dx=d.x,dy=d.y,dz=d.z;let bt=1e9,bi=-1,bu=0,bv=0;
  const C=S.ch,CN=S.CN;for(let q0=0;q0<C.length;q0+=4){const cx=C[q0]-ox,cy=C[q0+1]-oy,cz=C[q0+2]-oz,r=C[q0+3],tc=cx*dx+cy*dy+cz*dz;if(tc<-r||tc-r>bt||cx*cx+cy*cy+cz*cz-tc*tc>r*r)continue;
  for(let k=(q0>>2)*CN,kz=Math.min(I.length,k+CN);k<kz;k+=3){const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3,ax=P[a],ay=P[a+1],az=P[a+2],e1x=P[b]-ax,e1y=P[b+1]-ay,e1z=P[b+2]-az,e2x=P[c]-ax,e2y=P[c+1]-ay,e2z=P[c+2]-az,px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x,det=e1x*px+e1y*py+e1z*pz;if(det>-1e-12&&det<1e-12)continue;
    const q=1/det,tx=ox-ax,ty=oy-ay,tz=oz-az,u=(tx*px+ty*py+tz*pz)*q;if(u<0||u>1)continue;const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(dx*qx+dy*qy+dz*qz)*q;if(v<0||u+v>1)continue;const t=(e2x*qx+e2y*qy+e2z*qz)*q;if(t>1e-5&&t<bt){bt=t;bi=k;bu=u;bv=v}}}
  if(bi<0)return null;const p=V3(ox+dx*bt,oy+dy*bt,oz+dz*bt);const a=I[bi]*3,b=I[bi+1]*3,c=I[bi+2]*3,x1=P[b]-P[a],y1=P[b+1]-P[a+1],z1=P[b+2]-P[a+2],x2=P[c]-P[a],y2=P[c+1]-P[a+1],z2=P[c+2]-P[a+2],nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;return{p,n:skinNormal(p,d,out?1:-1),t:bt,rn:(nx*dx+ny*dy+nz*dz)/(Math.hypot(nx,ny,nz)||1)}}
/* сглаженная нормаль: среднее по коже вокруг точки */
function skinNormal(p,d,s){const S=skinData(),n=V3(0,0,0),R=.016,c=S.cs;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let e=-1;e<=1;e++){const L=S.grid.get(S.key(p.x+a*c,p.y+b*c,p.z+e*c));if(L)for(const j of L){const x=S.pos[j*3]-p.x,y=S.pos[j*3+1]-p.y,z=S.pos[j*3+2]-p.z,q=x*x+y*y+z*z;if(q>R*R)continue;const nx=S.nor[j*3],ny=S.nor[j*3+1],nz=S.nor[j*3+2];if(d&&(nx*d.x+ny*d.y+nz*d.z)*s<-.2)continue;const w=1-Math.sqrt(q)/R;n.x+=nx*w;n.y+=ny*w;n.z+=nz*w}}
  if(n.lengthSq()<1e-8){if(d)n.copy(d).multiplyScalar(s);else n.set(0,0,1)}return n.normalize()}
function partBoxes(){if(PBX)return PBX;const B=new Float32Array(parts.length*6),vo=new Int32Array(parts.length),io=new Int32Array(parts.length),cv={},ci={};
  parts.forEach((p,i)=>{p._i=i;const s=p.sysId,m=meshes[s];cv[s]=cv[s]||0;ci[s]=ci[s]||0;vo[i]=cv[s];io[i]=ci[s];if(m){const P=m.geometry.attributes.position.array;let a=65535,b=65535,c=65535,d=0,e=0,f=0;for(let j=cv[s]*3,z=(cv[s]+p.v)*3;j<z;j+=3){const x=P[j],y=P[j+1],w=P[j+2];if(x<a)a=x;if(x>d)d=x;if(y<b)b=y;if(y>e)e=y;if(w<c)c=w;if(w>f)f=w}
      [a,b,c,d,e,f].forEach((v,k)=>{B[i*6+k]=v/65535*M.ext[k%3]+M.min[k%3]})}cv[s]+=p.v;ci[s]+=p.n});PBX={B,vo,io};return PBX}
const COLSYS=/^(muscular|skeletal|arterial|venous|nerves|lymphnodes|connective|joints|fascia|cardiac|respiratory|digestive|urinary|endocrine|lymphatic)$/,THIN=/^(arterial|venous|nerves|lymphnodes)$/;
const FASOK=/iliotibial|plantar (aponeurosis|fascia)|palmar aponeurosis|posterior layer of thoracolumbar/i,ORG={test:p=>/^(cardiac|respiratory|digestive|urinary|lymphatic|reproductive)$/.test(p.sysId)&&/lung|liver|hepat|stomach|gastric|colon|jejun|ileum|duoden|caecum|rectum|kidney|spleen|bladder|pancrea|ventricle|atrium|heart|thymus|trachea|oesophag|esophag/i.test(p.en)};
const colPart=p=>p.loaded&&COLSYS.test(p.sysId)&&!(p.sx&&p.sx!==SEX)&&!(p.sysId==='fascia'&&!FASOK.test(p.en))&&!(p.sysId==='lymphnodes'&&!/node/i.test(p.en))&&!/bursa|synovial|membrane of/i.test(p.en);
function nearParts(a,b,pad){const {B}=partBoxes(),lo=[Math.min(a.x,b.x)-pad,Math.min(a.y,b.y)-pad,Math.min(a.z,b.z)-pad],hi=[Math.max(a.x,b.x)+pad,Math.max(a.y,b.y)+pad,Math.max(a.z,b.z)+pad],out=[];for(let i=0;i<parts.length;i++){const k=i*6;if(B[k]>hi[0]||B[k+3]<lo[0]||B[k+1]>hi[1]||B[k+4]<lo[1]||B[k+2]>hi[2]||B[k+5]<lo[2])continue;if(colPart(parts[i]))out.push(i)}return out}
let _lb=new Float32Array(3000);
function toLocal(i,o,u,v,w){const p=parts[i],P=meshes[p.sysId].geometry.attributes.position.array,{vo}=partBoxes(),n=p.v*3;if(_lb.length<n)_lb=new Float32Array(n*1.3|0);const ex=M.ext[0]/65535,ey=M.ext[1]/65535,ez=M.ext[2]/65535,mx=M.min[0]-o.x,my=M.min[1]-o.y,mz=M.min[2]-o.z;for(let j=0,k=vo[i]*3;j<n;j+=3,k+=3){const x=P[k]*ex+mx,y=P[k+1]*ey+my,z=P[k+2]*ez+mz;_lb[j]=x*u.x+y*u.y+z*u.z;_lb[j+1]=x*v.x+y*v.y+z*v.z;_lb[j+2]=x*w.x+y*w.y+z*w.z}return _lb}
function frameAt(h){const w=h.n.clone().negate(),u=Math.abs(w.y)>.86?V3(1,0,0):V3(0,1,0).cross(w);u.addScaledVector(w,-u.dot(w)).normalize();if(u.x<0&&Math.abs(u.x)>.3||Math.abs(u.x)<=.3&&u.z<0)u.negate();return{w,u,v:w.clone().cross(u).normalize()}}
/* столбик тканей под рукой: лучи внутрь по нормали кожи в пределах площадки */
function columnAt(h,R,D){D=D||.13;const F=frameAt(h),O=h.p,end=O.clone().addScaledVector(F.w,D),ids=nearParts(O,end,R),{vo,io}=partBoxes(),rays=[[0,0]];for(let k=0;k<8;k++){const a=k*Math.PI/4;rays.push([Math.cos(a)*R*.8,Math.sin(a)*R*.8]);if(R>.02)rays.push([Math.cos(a+.39)*R*.42,Math.sin(a+.39)*R*.42])}
  const nr=rays.length,bw=new Float32Array(nr).fill(9),out=[];
  for(const i of ids){const p=parts[i],L=toLocal(i,O,F.u,F.v,F.w),I=meshes[p.sysId].geometry.index.array,i0=io[i],v0=vo[i],hits=[],thin=THIN.test(p.sysId);
    for(let k=i0,z=i0+p.n;k<z;k+=3){const a=(I[k]-v0)*3,b=(I[k+1]-v0)*3,c=(I[k+2]-v0)*3,ax=L[a],ay=L[a+1],bx=L[b],by=L[b+1],cx=L[c],cy=L[c+1];if(Math.min(ax,bx,cx)>R||Math.max(ax,bx,cx)<-R||Math.min(ay,by,cy)>R||Math.max(ay,by,cy)<-R)continue;const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-14)continue;
      for(let r=0;r<nr;r++){const x=rays[r][0],y=rays[r][1],s=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den;if(s<0||s>1)continue;const t=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den;if(t<0||s+t>1)continue;const w=s*L[a+2]+t*L[b+2]+(1-s-t)*L[c+2];if(w>-.012&&w<D+.03)(hits[r]=hits[r]||[]).push(w)}}
    let near=null;if(thin){for(let j=0,z=p.v*3;j<z;j+=3){const q=L[j]*L[j]+L[j+1]*L[j+1];if(q<R*R&&L[j+2]>-.004&&L[j+2]<D){let rb=0,rd=9;for(let r=0;r<nr;r++){const e=(L[j]-rays[r][0])**2+(L[j+1]-rays[r][1])**2;if(e<rd){rd=e;rb=r}}if(!near||L[j+2]<near[0])near=[L[j+2],rb,near?Math.max(near[2],L[j+2]):L[j+2]];else if(L[j+2]>near[2])near[2]=L[j+2]}}}
    if(!hits.length&&!near)continue;hits.forEach(x=>x&&x.sort((a,b)=>a-b));
    if(p.sysId==='skeletal')hits.forEach((x,r)=>{if(x&&x[0]<bw[r])bw[r]=Math.max(0,x[0])});out.push({i,p,hits,near})}
  const G=new Map(),deep=new Map();
  for(const e of out){let w0=9,w1=0,vis=false;e.hits.forEach((x,r)=>{if(!x)return;const a=Math.max(0,x[0]);if(e.p.sysId==='skeletal'||a<=bw[r]+.0015){vis=true;if(a<w0)w0=a;}const bz=x.length>1?x[1]:x[0];if(vis&&bz>w1&&a<=bw[r]+.0015)w1=bz});
    if(e.hits[0]&&e.hits[0].length>1&&e.hits[0][0]<=bw[0]+.0015)w1=e.hits[0][1];
    if(e.near&&e.near[0]<=bw[e.near[1]]+.002){vis=true;w0=Math.min(w0,Math.max(0,e.near[0]));w1=Math.max(w1,Math.min(e.near[2],w0+.012))}
    const T=vis?G:deep,nm=e.p.ru||e.p.en,k=e.p.sysId+'|'+nm;let g=T.get(k);if(!g){g={n:nm,sys:e.p.sysId,ids:[],w0:9,w1:0,c0:!!e.hits[0],p:e.p,dg:0};T.set(k,g)}g.ids.push(e.i);g.w0=Math.min(g.w0,vis?w0:e.near?e.near[0]:Math.min(...e.hits.flat()));g.w1=Math.max(g.w1,w1);g.c0=g.c0||!!e.hits[0];for(const d of DNG)if(d[0].test(e.p.en))g.dg=Math.max(g.dg,d[1])}
  let L=[...G.values()].sort((a,b)=>a.w0-b.w0);const og=L.find(g=>ORG.test(g.p)&&!/trachea/i.test(g.p.en)),cutW=Math.min(.075,og?og.w0-.0005:9);L.filter(g=>g.w0>cutW).forEach(g=>{if(ORG.test(g.p)||g.dg===2)deep.set(g.sys+'|'+g.n,g)});L=L.filter(g=>g.w0<=cutW);const mb=L.find(g=>g.sys==='skeletal');
  return{h,R,F,L,deep:[...deep.values()].filter(g=>(ORG.test(g.p)||g.dg===2)&&g.w0<.11&&!/(artery|vein|duct|calyx|pelvis of|ureter|mesentery|mesocolon|parenchyma)/i.test(g.dg===2?'':g.p.en)).sort((a,b)=>a.w0-b.w0),bone:mb?mb.w0:null}}
const ORGN=[[/lung|bronch/i,'лёгкое'],[/liver|hepat/i,'печень'],[/gallbladder/i,'желчный пузырь'],[/ventricle|atrium|heart/i,'сердце'],[/duoden/i,'двенадцатиперстная кишка'],[/stomach|gastric/i,'желудок'],[/colon|caecum|rectum/i,'толстая кишка'],[/jejun|ileum/i,'тонкая кишка'],[/kidney/i,'почка'],[/spleen/i,'селезёнка'],[/pancrea/i,'поджелудочная железа'],[/bladder/i,'мочевой пузырь'],[/thymus/i,'тимус'],[/trachea/i,'трахея'],[/oesophag|esophag/i,'пищевод']],orgN=g=>{if(g.dg===2)return g.n.toLowerCase();const q=ORGN.find(o=>o[0].test(g.p.en));return q?q[1]:g.n.toLowerCase()};
/* цвет структуры на срезе */
function secCol(p){const s=p.sysId;if(s==='muscular'){let h=0;const n=(p.ru||p.en);for(let i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))>>>0;const t=h%7;return['#a8443b','#c0574a','#8f3a36','#b76a54','#9c4d46','#c9705c','#84403a'][t]}
  return{skeletal:'#e6dcc0',arterial:'#ff5b4d',venous:'#5f9be0',nerves:'#ffe06a',lymphnodes:'#7fd08a',connective:'#cfdcd6',joints:'#bfd0cc',fascia:'#ddd3bf',cardiac:'#b5544d',respiratory:'#d9a4ae',digestive:'#c79f73',urinary:'#b57a60',endocrine:'#c9ab66',lymphatic:'#8a5a78'}[s]||'#999'}
/* срез под точкой: плоскость через нормаль кожи; заливка по чётности пересечений в каждом столбце */
function sectionDraw(cv,C,sel,depth){const W2=.05,dpr=Math.min(2,window.devicePixelRatio||1),cw=cv.clientWidth||220,ch=cv.clientHeight||200;cv.width=cw*dpr;cv.height=ch*dpr;const g=cv.getContext('2d'),top=.012,sc=dpr*Math.min(Math.max(cw/(2*W2),ch/.105),ch/.07),X=x=>cw*dpr/2+x*sc,Y=w=>(w+top)*sc,hw=cw*dpr/2/sc,hh=ch*dpr/sc-top;
  g.fillStyle='#0d141d';g.fillRect(0,0,cv.width,cv.height);const F=C.F,O=C.h.p,NX=Math.min(260,Math.round(cw)),dx=2*hw/NX;
  const cut=(get,nI,I,i0,v0,L)=>{const cols=new Array(NX),seg=[];for(let k=i0,z=i0+nI;k<z;k+=3){const q=[(I[k]-v0)*3,(I[k+1]-v0)*3,(I[k+2]-v0)*3],s=[L[q[0]+1],L[q[1]+1],L[q[2]+1]];if(s[0]>0===s[1]>0&&s[1]>0===s[2]>0)continue;const P=[];for(let e=0;e<3;e++){const a=e,b=(e+1)%3;if(s[a]>0===s[b]>0)continue;const t=s[a]/(s[a]-s[b]);P.push([L[q[a]]+(L[q[b]]-L[q[a]])*t,L[q[a]+2]+(L[q[b]+2]-L[q[a]+2])*t])}if(P.length<2)continue;let[A,B]=P;if(A[0]>B[0])[A,B]=[B,A];if(B[0]<-hw||A[0]>hw)continue;seg.push([A,B]);const c0=Math.max(0,Math.ceil((A[0]+hw)/dx-.5)),c1=Math.min(NX-1,Math.floor((B[0]+hw)/dx-.5));for(let c=c0;c<=c1;c++){const x=(c+.5)*dx-hw,t=(x-A[0])/Math.max(1e-9,B[0]-A[0]);(cols[c]=cols[c]||[]).push(A[1]+(B[1]-A[1])*t)}}return{cols,seg}};
  const fill=(R,col,al)=>{g.fillStyle=col;g.globalAlpha=al==null?1:al;const wpx=dx*sc+.7;for(let c=0;c<NX;c++){const a=R.cols[c];if(!a)continue;a.sort((x,y)=>x-y);for(let j=0;j+1<a.length;j+=2){if(a[j]>hh)break;g.fillRect(X(c*dx-hw),Y(a[j]),wpx,Math.max(1,(a[j+1]-a[j])*sc))}}g.globalAlpha=1},
   line=(R,col,lw)=>{g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';g.beginPath();R.seg.forEach(([A,B])=>{g.moveTo(X(A[0]),Y(A[1]));g.lineTo(X(B[0]),Y(B[1]))});g.stroke()};
  /* кожа и подкожный слой */
  const S=skinData(),L=new Float32Array(S.nv*3);for(let j=0;j<S.nv*3;j+=3){const x=S.pos[j]-O.x,y=S.pos[j+1]-O.y,z=S.pos[j+2]-O.z;L[j]=x*F.u.x+y*F.u.y+z*F.u.z;L[j+1]=x*F.v.x+y*F.v.y+z*F.v.z;L[j+2]=x*F.w.x+y*F.w.y+z*F.w.z}
  const sk=cut(0,S.idx.length,S.idx,0,0,L);fill(sk,'#6d5140');
  const a=O.clone().addScaledVector(F.u,-hw),b=O.clone().addScaledVector(F.u,hw).addScaledVector(F.w,hh),c2=O.clone().addScaledVector(F.u,hw),d2=O.clone().addScaledVector(F.u,-hw).addScaledVector(F.w,hh);
  const lo=a.clone().min(b).min(c2).min(d2),hi=a.clone().max(b).max(c2).max(d2),ids=nearParts(lo,hi,.001),{vo,io}=partBoxes(),ord={muscular:0,fascia:1,digestive:1,respiratory:1,urinary:1,lymphatic:1,cardiac:1,endocrine:2,connective:2,joints:2,skeletal:3,venous:4,arterial:5,nerves:6,lymphnodes:4};
  ids.sort((x,y)=>(ord[parts[x].sysId]||0)-(ord[parts[y].sysId]||0));const hot=[];
  for(const i of ids){const p=parts[i];if(p.sysId==='fascia')continue;const Lc=toLocal(i,O,F.u,F.v,F.w),R=cut(0,p.n,meshes[p.sysId].geometry.index.array,io[i],vo[i],Lc);if(!R.seg.length)continue;const col=secCol(p),thin=THIN.test(p.sysId);fill(R,col);line(R,thin?col:'rgba(10,14,20,.55)',thin?2.2*dpr:.8*dpr);if(sel&&sel.has(i))hot.push(R)}
  line(sk,'#e9c4a2',2.4*dpr);hot.forEach(R=>line(R,'#4fd1c5',2.2*dpr));
  /* палец или ладонь сверху и ось давления */
  g.fillStyle='rgba(79,209,197,.95)';const rp=C.R*sc;g.beginPath();g.roundRect?g.roundRect(X(0)-rp,Y(-.0105),rp*2,.0075*sc,3*dpr):g.rect(X(0)-rp,Y(-.0105),rp*2,.0075*sc);g.fill();
  g.strokeStyle='rgba(79,209,197,.55)';g.lineWidth=dpr;g.setLineDash([4*dpr,4*dpr]);g.beginPath();[-rp,rp].forEach(q=>{g.moveTo(X(0)+q,Y(-.003));g.lineTo(X(0)+q,cv.height)});g.stroke();g.setLineDash([]);
  if(depth>0){g.strokeStyle='#fff';g.lineWidth=1.6*dpr;g.beginPath();g.moveTo(X(0)-rp*1.5-6*dpr,Y(depth));g.lineTo(X(0)+rp*1.5+6*dpr,Y(depth));g.stroke()}
  /* шкала */
  g.fillStyle='rgba(233,238,245,.8)';g.font=10*dpr+'px sans-serif';g.textAlign='left';g.strokeStyle='rgba(233,238,245,.5)';g.lineWidth=dpr;for(let k=0;k<=6;k++){const y=Y(k*.01);if(y>cv.height-2)break;g.beginPath();g.moveTo(0,y);g.lineTo((k%2?4:8)*dpr,y);g.stroke();if(k&&k%2===0)g.fillText(k+' см',10*dpr,y+3.5*dpr)}}
/* ---------- кожа сеанса, пятна на коже, стрелки ---------- */
const SVS='attribute vec4 aA,aB,aC,aN;varying vec4 kA,kB,kC,kN;varying vec3 vN,vV,vP,vM;void main(){kA=aA;kB=aB;kC=aC;kN=aN;vP=position;vM=normal;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}';
const SKG=`
float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
/* кожа: цвет с текстуры, рельеф пор и складок, мягкое рассеивание света, лёгкий блик; бельё – ткань в рубчик */
vec3 skinLit(vec3 n,vec3 v,vec3 P,vec2 uvq,vec4 s,float shOn,float dist){
 vec3 t=mix(vec3(.80,.64,.55),texture2D(tSkin,uvq).rgb,uTx);float lum=dot(t,vec3(.3,.5,.2)),near=smoothstep(2.2,.5,dist),ao=s.x;
 float cl=smoothstep(-.0004,.0004,s.y)*shOn;
 float h=lum*.0016*smoothstep(3.6,1.6,dist)+near*(ns(P*900.)*.00016+ns(P*2100.)*.00009)*(1.-cl)+cl*(ns(vec3(P.x*700.,P.y*2400.,P.z*700.))*.00030+ns(P*1700.)*.00016)*near;
 vec3 sx=dFdx(-v*dist),sy=dFdy(-v*dist),r1=cross(sy,n),r2=cross(n,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);vec3 nb=normalize(abs(dt)*n-gr);nb=normalize(mix(n,nb,.85));
 vec3 base=pow(t,vec3(1.12))*vec3(1.03,.97,.95);base*=1.+.06*(ns(P*38.)-.5)+.04*(ns(P*150.)-.5);base=mix(vec3(dot(base,vec3(.33))),base,.94);
 float band=smoothstep(.0150,.0146,s.z)*step(0.,s.z),hem=smoothstep(.0052,.0049,s.w);
 vec3 fab=mix(vec3(.17,.23,.31),vec3(.12,.165,.225),band)*(1.+.10*(ns(P*420.)-.5));fab*=1.-.35*smoothstep(.0009,.0003,abs(s.w-.0055))-.35*smoothstep(.0009,.0003,abs(s.z-.0155));
 base=mix(base,fab,cl);
 vec3 L=normalize(vec3(.42,.58,.70)),F=normalize(vec3(-.75,.12,.35)),B=normalize(vec3(.35,.35,-.85));
 float nl=dot(nb,L),ng=dot(n,L);vec3 w=mix(vec3(.42,.24,.17),vec3(.12),cl);vec3 df=pow(max((mix(vec3(nl),vec3(ng),vec3(.55,.25,.15))+w)/(1.+w),0.),vec3(1.25));
 vec3 aoc=mix(pow(vec3(ao),vec3(.62,.95,1.08)),vec3(ao),cl);
 float up=n.y*.5+.5,nv=max(dot(n,v),0.),fr=pow(1.-nv,3.2);
 vec3 amb=mix(vec3(.20,.17,.165),vec3(.27,.31,.36),up);
 vec3 c=base*(amb*aoc+vec3(1.02,.96,.88)*.78*df*mix(vec3(1.),aoc,.55)+vec3(.55,.68,.85)*.16*max(dot(nb,F),0.)*aoc);
 vec3 H=normalize(L+v);float nh=max(dot(nb,H),0.),sp=mix(pow(nh,22.)*.085+pow(nh,70.)*.05*near,pow(nh,10.)*.03,cl);c+=vec3(1.,.96,.9)*sp*ao*(.7+.6*ns(P*600.)*near)*smoothstep(-.1,.3,ng);
 c+=(vec3(.34,.44,.58)*.30*(.35+.65*max(dot(n,B)+.35,0.))+base*.10)*fr*ao;
 c*=1.-.45*(1.-cl)*shOn*smoothstep(-.0045,0.,s.y);
 return c;}
`;
const SKU={tSkin:{value:null},uTx:{value:0},uSkM:{value:0}},SKH='uniform sampler2D tSkin;uniform float uTx,uSkM;varying vec2 vU;varying vec4 kS;',SKD='vec4(kS.x,(kS.yzw*255.-128.)*.00025)';
const SFV='attribute vec4 aS;uniform float uSh;varying vec3 vN,vV,vP;varying vec2 vU;varying vec4 kS;void main(){vU=uv;kS=aS;vP=position;vec4 m=modelViewMatrix*vec4(position+normal*.0012*uSh*smoothstep(0.,.0016,(aS.y*255.-128.)*.00025),1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}';
const SFS='precision highp float;uniform float uA,uSh;uniform vec2 uH;varying vec3 vN,vV,vP;'+SKH+SKG+'void main(){if(uH.x>.5&&kS.y<.002&&vP.y<1.24)discard;if(vP.y<.80&&vP.x*uH.y<-.002)discard;vec3 n=normalize(vN),v=normalize(vV);bool bk=!gl_FrontFacing;if(bk)n=-n;float fr=pow(1.-max(dot(n,v),0.),2.5);vec3 c=skinLit(n,v,vP,vU,'+SKD+',uSh,length(vV));if(bk&&uA>.9)c*=vec3(.32,.2,.18);gl_FragColor=vec4(c,clamp(uA+(1.-uA)*fr*.35*step(uA,.98)*min(1.,uA*4.),0.,1.));}';
const DFS='precision highp float;varying vec4 kA,kB,kC,kN;varying vec3 vP,vM,vN,vV;void main(){vec3 a=kA.xyz,ab=kB.xyz-a;float t=dot(vP-a,ab)/max(dot(ab,ab),1e-9);float jn=floor(kB.w+.5);if((t<0.&&(jn==1.||jn==3.))||(t>=1.&&jn>1.5))discard;t=clamp(t,0.,1.);float d=distance(vP,a+ab*t)/kA.w;if(d>1.)discard;float nf=smoothstep(-.1,.25,dot(normalize(vM),normalize(kN.xyz)));float e=1.-smoothstep(.95,1.,d),k=kN.w,al;if(k<.5)al=kC.a*(.62+.38*smoothstep(.78,.9,d));else if(k<1.5){vec3 g=fract(vP*150.)-.5;al=min(1.,kC.a*max(.42,1.1*smoothstep(.48,.38,length(g)))*(1.-.25*smoothstep(.4,1.,d)));}else al=max(kC.a*.35,kC.a*smoothstep(.8,.88,d));float w=.72+.28*max(dot(normalize(vN),normalize(vec3(.35,.55,.75))),0.);gl_FragColor=vec4(kC.rgb*w,al*e*nf);if(gl_FragColor.a<.01)discard;}';
let sesClo=false,sesSkin=null,sesPre=null,sesDec=null,sesArr=null;
function sesMeshes(){if(sesSkin)return;const S=skinData(),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(S.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(S.nor,3));g.setAttribute('uv',new THREE.BufferAttribute(sesBuf.uv,2,true));g.setAttribute('aS',new THREE.BufferAttribute(sesBuf.s,4,true));g.setIndex(new THREE.BufferAttribute(S.idx,1));
  const mk=(o,cw)=>new THREE.ShaderMaterial({uniforms:Object.assign({uA:{value:o},uSh:{value:0},uH:{value:new THREE.Vector2()}},SKU),vertexShader:SFV,fragmentShader:SFS,extensions:{derivatives:true},transparent:true,side:THREE.DoubleSide,depthWrite:!cw?true:false});
  sesPre=new THREE.Mesh(g,mk(1,0));sesPre.material.colorWrite=false;sesPre.renderOrder=4.5;sesSkin=new THREE.Mesh(g,mk(.3,1));sesSkin.renderOrder=5;
  sesDec=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({vertexShader:SVS,fragmentShader:DFS,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}));sesDec.renderOrder=6;
  sesArr=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:.96,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-12}));sesArr.renderOrder=7;
  [sesPre,sesSkin,sesDec,sesArr].forEach(m=>{m.frustumCulled=false;m.visible=false;scene.add(m)})}
/* пятно: a, b – концы полосы, r, c – цвет 0..1, al, n – куда смотрит, k: 0 заливка с ободком, 1 точки, 2 кольцо */
function sesDecals(L){sesMeshes();const S=skinData(),P=S.pos,I=S.idx,o={p:[],n:[],A:[],B:[],C:[],N:[]},near=new Uint8Array(S.nv);
  for(const q of L){const a=q.a,b=q.b||q.a,ab=b.clone().sub(a),l2=Math.max(ab.lengthSq(),1e-9),lim=(q.r+.016)**2;for(let j=0;j<S.nv;j++){const x=P[j*3]-a.x,y=P[j*3+1]-a.y,z=P[j*3+2]-a.z;const t=Math.max(0,Math.min(1,(x*ab.x+y*ab.y+z*ab.z)/l2)),d=(x-ab.x*t)**2+(y-ab.y*t)**2+(z-ab.z*t)**2;near[j]=d<lim?1:0}
    for(let k=0;k<I.length;k+=3){if(!(near[I[k]]||near[I[k+1]]||near[I[k+2]]))continue;for(let e=0;e<3;e++){const j=I[k+e]*3;const up=sesClo&&sesBuf.s[I[k+e]*4+1]>128?.0013:0;o.p.push(P[j]+S.nor[j]*up,P[j+1]+S.nor[j+1]*up,P[j+2]+S.nor[j+2]*up);o.n.push(S.nor[j],S.nor[j+1],S.nor[j+2]);o.A.push(a.x,a.y,a.z,q.r);o.B.push(b.x,b.y,b.z,q.j||0);o.C.push(q.c[0],q.c[1],q.c[2],q.al==null?.75:q.al);o.N.push(q.n.x,q.n.y,q.n.z,q.k||0)}}}
  const g=new THREE.BufferGeometry(),at=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));at('position',o.p,3);at('normal',o.n,3);at('aA',o.A,4);at('aB',o.B,4);at('aC',o.C,4);at('aN',o.N,4);sesDec.geometry.dispose();sesDec.geometry=g;sesDec.visible=o.p.length>0&&SES.on;dirty=true}
/* стрелки вдоль волокон: лента по коже */
function sesArrows(L){sesMeshes();const p=[],c=[];
  for(const q of L){const ax=q.ax.clone().addScaledVector(q.n,-q.ax.dot(q.n));if(ax.lengthSq()<1e-6)continue;ax.normalize();const sd=q.n.clone().cross(ax).normalize(),rows=q.rows||[0];
    for(const off of rows){const pts=[],st=.005,N=Math.round(q.len*(off?.72:1)/st);for(let s=-N;s<=N;s++){const o=q.p.clone().addScaledVector(ax,s*st).addScaledVector(sd,off).addScaledVector(q.n,.06),h=skinRay(o,q.n.clone().negate());if(h&&h.t<.11&&h.n.dot(q.n)>.05){pts.push({p:h.p.clone().addScaledVector(h.n,sesClo?.0028:.0016),n:h.n,s})}else if(pts.length&&s>0)break;else pts.length=0}
      if(pts.length<5)continue;const wd=off?.0011:.0017,col=q.c,push=(A,B,C)=>{p.push(A.x,A.y,A.z,B.x,B.y,B.z,C.x,C.y,C.z);for(let k=0;k<3;k++)c.push(col[0],col[1],col[2])},hd=off?0:3;
      const T=i=>{const A=pts[Math.max(0,i-1)].p,B=pts[Math.min(pts.length-1,i+1)].p,t=B.clone().sub(A).normalize();return[t,pts[i].n.clone().cross(t).normalize()]};
      for(let i=hd;i+1<pts.length-hd;i++){const a=pts[i].p,b=pts[i+1].p,na=T(i)[1].multiplyScalar(wd),nb=T(i+1)[1].multiplyScalar(wd),a1=a.clone().add(na),a2=a.clone().sub(na),b1=b.clone().add(nb),b2=b.clone().sub(nb);push(a1,b1,a2);push(b1,b2,a2)}
      if(hd)for(const e of[0,pts.length-1]){const i=e?pts.length-1-hd:hd,s=T(i)[1].multiplyScalar(.0055);push(pts[e].p,pts[i].p.clone().add(s),pts[i].p.clone().sub(s))}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));sesArr.geometry.dispose();sesArr.geometry=g;sesArr.visible=p.length>0&&SES.on;dirty=true}
/* ---------- области кожи ---------- */
const znC=new Map();
function snapZone(d,pts,r,sd){const f=sd===2?-1:1,dir=V3(d[0]*f,d[1],d[2]).normalize(),H=[],Q=[];pts.forEach((q,i)=>{if(i){const a=pts[i-1],m=Math.ceil(Math.hypot(q[0]-a[0],q[1]-a[1],q[2]-a[2])/.035);for(let k=1;k<m;k++)Q.push([0,1,2].map(j=>a[j]+(q[j]-a[j])*k/m))}Q.push(q)});for(const q of Q){const o=V3(q[0]*f,q[1],q[2]);let h=skinRay(o,dir,true);
    /* точка оказалась вне тела (между пальцами, в подмышке) – берём кожу снаружи, навстречу */
    if(!h||h.t>.13||h.rn<.05){const g=skinRay(o.clone().addScaledVector(dir,.07),dir.clone().negate(),false);if(g&&g.t<.12)h=g}if(h)H.push(h)}return H.length?{H,r,n:H.reduce((a,h)=>a.add(h.n),V3(0,0,0)).normalize()}:null}
function zone(id,sd){const k=id+sd;if(znC.has(k))return znC.get(k);const z=ZN[id],q=snapZone(z[2],z[3],z[4],sd);znC.set(k,q);return q}
function dzone(j,sd){const k='dz'+j+'_'+sd;if(znC.has(k))return znC.get(k);const z=DZ[j],q=snapZone(z.d,z.p,z.r,sd);znC.set(k,q);return q}
const segD=(p,a,b)=>{const ab=b.clone().sub(a),t=Math.max(0,Math.min(1,p.clone().sub(a).dot(ab)/Math.max(ab.lengthSq(),1e-9)));return p.distanceTo(a.clone().addScaledVector(ab,t))};
const zoneD=(z,p)=>{let m=9;for(let i=0;i<z.H.length;i++)m=Math.min(m,z.H.length===1?p.distanceTo(z.H[0].p):i+1<z.H.length?segD(p,z.H[i].p,z.H[i+1].p):9);return m};
const zoneDec=(z,c,al,k)=>z.H.length<2?[{a:z.H[0].p,r:z.r,c,al,n:z.n,k}]:z.H.slice(1).map((h,i,A)=>({a:z.H[i].p,b:h.p,r:z.r,c,al,n:z.n,k,j:(i?1:0)+(i<A.length-1?2:0)}));
const sideAt=p=>p.x>.006?1:p.x<-.006?2:0;
function zoneAt(h){let b=null;for(const id in ZN)for(const sd of[1,2]){const z=zone(id,sd);if(!z||z.n.dot(h.n)<-.1)continue;const d=zoneD(z,h.p)-z.r*.6+(1-z.n.dot(h.n))*.012;if(!b||d<b.d)b={id,sd,d}}if(!b)return null;const mid=Math.abs(ZN[b.id][3][0][0])<.004;b.sd=mid?0:b.sd;b.n=ZN[b.id][1]+sideTx(b.sd);b.g=ZN[b.id][0];return b}
const dzAt=h=>{const o=[];DZ.forEach((z,j)=>{for(const sd of z.mid?[1]:[1,2]){const q=dzone(j,sd);if(q&&q.n.dot(h.n)>-.1&&zoneD(q,h.p)<q.r+.004)o.push(j)}});return o};
/* ---------- мышца: место руки и ход волокон ---------- */
const msC=new Map(),MIDK=new Set(['diaph','pfl','phar']),bothK=k=>MIDK.has(k),XTR={erT:/longissimus thoracis/i},spC=new Map();
/* части мышцы одной стороны; в «Движении» часть ключей двусторонняя, в сеансе сторона нужна всегда */
function sesParts(k,sd){const ck=k+sd;if(spC.has(ck))return spC.get(ck);let L=mkParts(k,0).slice();if(XTR[k])parts.forEach((p,i)=>{if(p.loaded&&p.sysId==='muscular'&&XTR[k].test(p.en)&&!L.includes(i))L.push(i)});if(!bothK(k)&&sd)L=L.filter(i=>Math.abs(parts[i].c[0])<.004||sideOf(parts[i])===sd);spC.set(ck,L);return L}
const armB=p=>p.sysId==='skeletal'&&Math.abs(p.c[0])>.17&&p.c[1]>.7&&p.c[1]<1.42&&!/scapula|clavicle|rib/i.test(p.en),MGI={};MGR.forEach((g,j)=>g[1].forEach(k=>{MGI[k]=j}));
/* что мешает смотреть: руки перед туловищем и ногами, вторая нога, рёбра над подлопаточной и диафрагмой */
const hideB=(p,k,sd)=>{const g=MGI[k];if(g>=3&&armB(p))return true;return g>=4&&!bothK(k)&&p.sysId==='skeletal'&&p.c[1]<.84&&Math.abs(p.c[0])>.012&&sideOf(p)!==sd},GHB={subsc:/rib$|costal|humerus$|clavicle$|sternum|manubrium|radius$|ulna$|xiphoid/i,diaph:/rib$|costal|sternum|manubrium|xiphoid/i,longC:/mandible|maxilla|hyoid|clavicle$/i},ghB=(p,k)=>!!GHB[k]&&p.sysId==='skeletal'&&GHB[k].test(p.en);
/* где автоматический выбор неудобен для руки – место задано областью */
const SP=(p,d,ax,v)=>({p,d,ax,v}),SPOT={scm:SP([.03,1.5,0],[.9,0,.5]),scal:SP([.04,1.455,-.012],[.8,.4,.25]),splen:SP([.03,1.5,-.045],[.6,0,-.8]),semisp:SP([.018,1.515,-.045],[.2,0,-1]),nkExt:SP([.02,1.485,-.045],[.3,0,-1]),subocc:SP([.022,1.548,-.05],[.25,-.15,-1]),jaw:SP([.042,1.55,.022],[1,0,.35]),hyo:SP([.01,1.48,0],[.35,0,1]),face:SP([.035,1.56,.03],[.5,0,.9]),
 trapU:SP([.075,1.4,-.035],[0,1,-.25]),trapM:SP([.06,1.42,-.05],B_),trapL:SP([.04,1.27,-.06],B_),lev:SP([.055,1.41,-.05],[0,.6,-.8]),rhom:SP([.045,1.335,-.06],B_),serr:SP([.1,1.22,.01],[1,0,.3],[0,.35,-1]),supra:SP([.095,1.39,-.05],[0,.7,-.7]),infra:SP([.1,1.34,-.06],B_),tmin:SP([.135,1.33,-.05],[.35,0,-1]),tmaj:SP([.13,1.29,-.05],[.4,0,-1]),subsc:{z:'ax',v:[.35,-.15,1]},pecMaj:SP([.09,1.34,.02],[.1,.2,1]),pecMin:SP([.11,1.355,0],[.1,0,1]),lat:SP([.105,1.24,-.045],[.6,0,-.8]),
 delA:SP([.16,1.375,0],[.3,0,1]),delM:{z:'sl'},delP:{z:'sb'},bic:SP([.19,1.235,-.01],F_),brach:SP([.205,1.165,-.02],[.8,0,.6]),cbr:SP([.181,1.285,-.012],[-.15,0,1]),tri:SP([.185,1.24,-.04],B_),wext:SP([.235,1.05,-.03],[.5,0,-.85]),wflex:SP([.225,1.04,-.01],[-.5,0,.85]),pron:SP([.222,1.075,-.01],F_),supi:SP([.24,1.085,-.025],[.8,0,-.5]),thL:SP([.257,.935,0],[.7,0,-.7]),then:SP([.285,.855,.04],[.1,0,1]),hypo:SP([.235,.84,.03],F_),handI:SP([.262,.835,.03],B_),
 erT:SP([.034,1.25,-.06],B_),erL:SP([.035,1.08,-.05],B_),lumbD:SP([.02,1.05,-.05],B_),ql:SP([.075,1.07,-.03],[.7,0,-.7]),obl:SP([.09,1.075,.02],[.8,0,.6],[-.3,-.75,.6]),longC:SP([.02,1.5,0],[.3,0,1]),trunk:SP([.085,1.085,0],[1,0,-.1],[0,1,0]),recAbd:SP([.035,1.12,.03],F_),ilio:SP([.07,.985,.01],[.3,0,1]),icE:SP([.1,1.2,.01],L_,[0,-.75,.65]),
 gmax:SP([.07,.9,-.05],B_,[.75,-.66,0]),gmed:SP([.11,.965,-.02],[.85,.2,-.5]),gmin:SP([.115,.945,-.022],[1,.1,-.12]),pir:SP([.07,.925,-.05],B_),rotH:SP([.085,.875,-.05],[.2,0,-1]),tfl:SP([.11,.94,.02],[.8,0,.6]),addH:SP([.055,.73,-.005],[-.8,0,.5]),quad:SP([.09,.66,-.01],[.2,0,1]),rf:SP([.085,.72,0],F_),vmo:SP([.06,.515,-.01],[-.4,0,.9]),ham:SP([.07,.68,-.03],B_),bfem:SP([.09,.62,-.03],[.45,0,-1]),pes:SP([.06,.5,-.02],[-1,0,-.1],null,[-.75,.1,.66]),pop:{z:'pop'},
 calf:SP([.07,.33,-.045],B_),tibA:SP([.085,.32,-.02],[.5,0,.85]),tibP:SP([.065,.09,-.03],[-1,0,-.4],null,[-.8,.1,-.6]),per:SP([.1,.28,-.035],[1,0,-.1]),toeF:SP([.065,.17,-.035],[-.7,0,-.7],null,[-.7,.1,-.7]),toeE:SP([.085,.22,-.025],[.96,0,.28]),footI:SP([.08,.03,.03],D_),footD:SP([.105,.04,.02],[.3,1,.1])};
function musSpot(k,sd){const ck=k+sd;if(msC.has(ck))return msC.get(ck);const ids=sesParts(k,sd);let best=null;if(ids.length){const {vo}=partBoxes(),T=TECH[k]||{},ov=SPOT[k];let c=V3(0,0,0),tot=0;
    const use=bothK(k)?ids.filter(i=>sd===0||parts[i].side===sd||!parts[i].side):ids,L=use.length?use:ids;L.forEach(i=>{c.addScaledVector(v3a(parts[i].c),parts[i].v);tot+=parts[i].v});c.multiplyScalar(1/tot);
    if(ov){const z=ov.z?zone(ov.z,sd||2):snapZone(ov.d,[ov.p],.02,sd||2);if(z){const h=z.H[0],q=ov.z?z.H[z.H.length>>1]:h;let bi=L[0],bd=9;L.forEach(i=>{const d=v3a(parts[i].c).distanceTo(q.p)-parts[i].r*.7;if(d<bd){bd=d;bi=i}});best={p:q.p,n:q.n,i:bi,v:ov.v?V3(ov.v[0]*(sd===2?-1:1),ov.v[1],ov.v[2]).normalize():null}}}
    if(!best){let bs=9;for(const i of L){const p=parts[i],P=meshes[p.sysId].geometry.attributes.position.array,st=Math.max(1,Math.floor(p.v/420)),a=v3a(p.ax&&p.ax.length?p.ax:[0,1,0]),w=p.v/tot;let lo=9,hi=-9;const Q=[];for(let j=0;j<p.v;j+=st){const q=(vo[i]+j)*3,x=P[q]/65535*M.ext[0]+M.min[0],y=P[q+1]/65535*M.ext[1]+M.min[1],z=P[q+2]/65535*M.ext[2]+M.min[2],t=x*a.x+y*a.y+z*a.z;lo=Math.min(lo,t);hi=Math.max(hi,t);Q.push([x,y,z,t])}
        for(const q of Q){const t=(q[3]-lo)/(hi-lo||1);if(t<.25||t>.75)continue;if(bothK(k)&&sd&&(sd===1?q[0]<.01:q[0]>-.01))continue;const s=skinNear(q[0],q[1],q[2],.08);if(!s)continue;const e=s[1]+Math.abs(t-.5)*.03+Math.hypot(q[0]-c.x,q[1]-c.y,q[2]-c.z)*.12-Math.min(.012,w*.012);if(e<bs){bs=e;best={v:V3(q[0],q[1],q[2]),j:s[0],i}}}}
      if(best){const S=skinData(),q=V3(S.pos[best.j*3],S.pos[best.j*3+1],S.pos[best.j*3+2]);best.p=q;best.n=skinNormal(q)}}
    if(best){const p=parts[best.i];best.ax=v3a(ov&&ov.ax?(sd===2?[-ov.ax[0],ov.ax[1],ov.ax[2]]:ov.ax):p.ax&&p.ax.length?p.ax:[0,1,0]);best.k=k;best.sd=sd;const C=columnAt(best,T.h==='pa'||T.h==='fo'?.026:.014),own=g=>g.sys==='muscular'&&(g.ids.some(i=>ids.includes(i))||/^er[TL]$/.test(k)&&/longissimus thoracis|iliocostalis|spinalis thoracis/i.test(g.p.en)),mine=C.L.filter(own);best.dep=mine.length?mine[0].w0:null;if(mine.length){const j=mine[0].ids.find(i=>ids.includes(i))||mine[0].ids[0],a=parts[j].ax;if(a&&a.length&&!(ov&&ov.ax)){best.i=j;best.ax=v3a(a)}}best.end=mine.length?Math.max(...mine.map(g=>g.w1)):null;best.over=C.L.filter(g=>g.sys==='muscular'&&!own(g)&&best.dep!=null&&g.w0<best.dep-.001).map(g=>g.n);
      const lim=(best.end==null?.03:Math.min(best.end,best.dep+.025))+.012;best.risk=C.L.filter(g=>g.dg===2&&g.w0<lim).map(g=>g.n);if(best.risk.includes('Седалищный нерв'))best.risk=best.risk.filter(n=>!/^(Большеберцовый|Общий малоберцовый) нерв$/.test(n));best.dz=[];const pr=T.h==='pa'||T.h==='fo'?.02:.01;DZ.forEach((z,j)=>{for(const s of z.mid?[1]:[1,2]){const q=dzone(j,s);if(q&&q.n.dot(best.n)>-.1&&zoneD(q,best.p)<q.r+pr&&!best.dz.includes(j))best.dz.push(j)}})}}
  msC.set(ck,best);return best}
const keyTitle=(k,sd)=>MK[k].n+(bothK(k)?'':sideTx(sd));
const SCM={scm:'a_nrot',splen:'a_nrot',scal:'a_nside',lev:'a_shrug',pecMin:'a_prot',serr:'a_prot',supra:'a_abd',trapL:'a_abd',delA:'a_flex',cbr:'a_flex',delP:'a_habd',lat:'a_ext',tmaj:'a_ext',infra:'a_er',tmin:'a_er',subsc:'a_ir',pecMaj:'a_hadd',ilio:'a_hflex',tfl:'a_habdh',obl:'a_trot',recAbd:'a_ppost',trAbd:'a_bro',erT:'a_tflex',erL:'a_tflex',lumbD:'a_tflex',ql:'a_tside',trunk:'a_tside',thL:'a_grip',then:'a_grip',handI:'a_grip',diaph:'a_brb',pes:'a_kflex',pop:'a_kflex',per:'a_apf',tibP:'a_apf',toeF:'a_apf',footI:'f_raise',longC:'n_tuck'};
/* движение, в котором мышца главная */
function sceneFor(k){if(SCM[k]){const i=scnById(SCM[k]);if(i>=0)return i}for(const[q,lv]of[[k+'S','A'],[k,'A'],[k+'S','S'],[k,'S']])for(let i=0;i<SCN.length;i++){const s=SCN[i];if(!s.abc)continue;for(const v of s.vars)for(const f of v.ph)if(f[2]&&f[2][q]===lv)return i}return -1}
const scnById=id=>SCN.findIndex(s=>s.id===id);
/* ---------- вид модели ---------- */
const EYEV=/^(Sclera|Cornea|Iris|Pupil)$/,OPQ={L:['sens'],skin:1,show:p=>p.sysId==='sensory'&&EYEV.test(p.en)};
const CR=[.93,.33,.29],CA=[.96,.68,.25],CV=[.74,.52,1],CT=[.31,.82,.77];
function sesView(o){sel.clear();marks.clear();hidden.clear();tourHide.clear();(o.sel||[]).forEach(i=>sel.add(i));(o.mk||[]).forEach(i=>marks.set(i,179));primary=-1;isolated=false;xraySel=false;LAYERS.forEach(l=>setLayer(l,o.L.includes(l.id)));focus=o.show?p=>o.show(p,p._i):null;ghostFn=o.ghost||null;sesMeshes();const a=o.skin;sesSkin.visible=a>0;sesPre.visible=a>0;sesSkin.material.uniforms.uA.value=a;sesSkin.material.depthWrite=a>.98;sesClo=a>.9;[sesSkin,sesPre].forEach(q=>q.material.uniforms.uSh.value=sesClo?1:0);[sesSkin,sesPre].forEach(q=>q.material.uniforms.uH.value.set(o.arm?1:0,o.leg||0));showCard();paint()}
function sesFly(p,n,r){const az=Math.atan2(n.x,n.z),pol=Math.max(.75,Math.min(2.25,Math.acos(Math.max(-1,Math.min(1,n.y)))));flyTo(p.clone().addScaledVector(n,-.03),fitDist(r,r),az,pol)}
const isLeg=p=>p.y<.85;
function sesPaint(){if(!SES.on)return;const T=SES.tool,S=SES.S,D=[],A=[];let V={L:['muscle','bone'],skin:.34};
  const mark=(h,r,c)=>{D.push({a:h.p,r,c,al:.85,n:h.n,k:0})};
  if(T==='hand'){if(SES.dz){V=OPQ;DZ.forEach((z,j)=>{if(SES.dzCur>=0&&j!==SES.dzCur)return;for(const sd of z.mid?[1]:[1,2]){const q=dzone(j,sd);if(q)D.push(...zoneDec(q,j===SES.dzCur?[1,.95,.85]:z.l===2?CR:CA,j===SES.dzCur?.95:.72,0))}});
      if(SES.dzCur>=0){const z=DZ[SES.dzCur],q=[];parts.forEach((p,i)=>{if(p.loaded&&z.rx.test(p.en)&&/^(arterial|venous|nerves|lymphnodes|skeletal|muscular|endocrine|urinary|digestive|lymphatic|connective|reproductive)$/.test(p.sysId)&&!(p.sx&&p.sx!==SEX)&&(!SES.dzSd||!p.side||p.side===SES.dzSd))q.push(i)});const Q=new Set(q);V={L:['muscle','bone','art','ven','nerves','lymph','endo','dig','uro','conn'],skin:.16,sel:q.filter(i=>/^(muscular|skeletal|digestive|urinary|endocrine|lymphatic)$/.test(parts[i].sysId)),show:(p,i)=>Q.has(i),ghost:(p,i)=>p.sysId==='skeletal'&&!Q.has(i)}}}
    else if(SES.col){const C=SES.col;D.push({a:C.h.p,r:C.R,c:CT,al:.9,n:C.h.n,k:2});const hot=SES.hot;if(hot&&hot.ids.length){const up=new Set();C.L.forEach(g=>{if(g.w0<hot.w0-.0005&&g!==hot)g.ids.forEach(i=>up.add(i))});const mine=new Set(hot.ids),lay=parts[hot.ids[0]].layer.id,L=['muscle','bone'];if(!L.includes(lay))L.push(lay);
        V={L,skin:.12,sel:hot.ids,show:(p,i)=>mine.has(i)||(p.layer.id==='bone')||(p.layer.id==='muscle'&&!up.has(i)&&!(p.sysId==='muscular'&&up.size&&lay!=='muscle')),ghost:(p,i)=>up.has(i)||(p.layer.id==='muscle'&&lay!=='muscle')}}}}
  else if(T==='pain'){V=OPQ;S.marks.forEach((m,i)=>{const h={p:v3a(m.p),n:v3a(m.n)},t=(m.i||0)/10;D.push({a:h.p,r:.016+.006*t,c:[1,.42-.3*t,.2-.05*t],al:i===SES.cur?.95:.6,n:h.n,k:i===SES.cur?0:2})});
    if(SES.ver&&SES.cur>=0){const v=SES.ver;let ids=[];if(v.k)ids=sesParts(v.k,v.sd);else if(v.rx)parts.forEach((p,i)=>{if(p.loaded&&p.sysId==='nerves'&&v.rx.test(p.en)&&(!v.sd||!p.side||p.side===v.sd))ids.push(i)});const Q=new Set(ids);V={L:['muscle','bone','nerves'],skin:.2,sel:ids,show:(p,i)=>Q.has(i)||p.layer.id==='bone',ghost:(p,i)=>p.sysId==='muscular'&&!Q.has(i)};(v.z||[]).forEach(id=>{const z=zone(id,v.sd||2);if(z)D.unshift(...zoneDec(z,CV,.8,1))})}}
  else if(T==='mus'){if(SES.mk){const k=SES.mk,sd=SES.sd,ids=sesParts(k,sd),Q=new Set(ids),m=musSpot(k,sd),t=TECH[k]||{};V={L:['muscle','bone','attach'],skin:.13,sel:ids,show:(p,i)=>Q.has(i)||(p.layer.id==='bone'&&!hideB(p,k,sd)&&!ghB(p,k))||(p.sysId==='attach'&&(p.links||[]).some(j=>Q.has(j))),ghost:(p,i)=>(p.sysId==='muscular'&&!Q.has(i)&&!(MGI[k]>=3&&Math.abs(p.c[0])>.185&&p.c[1]<1.36&&p.c[1]>.7)&&!(MGI[k]>=4&&p.c[1]<.8&&sideOf(p)!==sd))||ghB(p,k),arm:MGI[k]>=3,leg:MGI[k]>=4&&!bothK(k)?(sd===1?1:-1):0};
      if(m&&!t.no){const big=t.h==='pa'||t.h==='fo';D.push({a:m.p,r:big?.03:.014,c:CT,al:.8,n:m.n,k:2});if(k!=='diaph'&&k!=='subsc')A.push({p:m.p,n:m.n,ax:m.ax,len:big?.055:.04,rows:big?[-.016,0,.016]:[-.011,0,.011],c:[1,1,1]})}
      if(SES.ref&&REF[k])REF[k][0].forEach(id=>{const z=zone(id,sd||2);if(z)D.push(...zoneDec(z,CV,.85,1))})}
    else V={L:['muscle','bone'],skin:0}}
  else if(T==='cli'){const P=S.plan;if(SES.step===3&&P.length){const ids=[],now=SES.tm?P[SES.tm.i]:null,hot=[];P.forEach(x=>{const q=sesParts(x.k,x.sd);(now===x?hot:ids).push(...q)});const Q=new Set([...ids,...hot]),low=P.every(x=>MGI[x.k]>=3);V={L:['muscle','bone'],skin:.15,arm:low,sel:now?hot:[],mk:ids,show:(p,i)=>Q.has(i)||(p.layer.id==='bone'&&!(low&&armB(p))),ghost:(p,i)=>p.sysId==='muscular'&&!Q.has(i)}}else{V=OPQ;S.marks.forEach(m=>{const t=((SES.step>=4?m.i2:m.i)||0)/10;D.push({a:v3a(m.p),r:.016+.006*t,c:[1,.42-.3*t,.2],al:.9,n:v3a(m.n),k:0})})}}
  else V={L:['muscle','bone'],skin:.34};
  sesView(V);sesDecals(D);sesArrows(A)}

/* ================= СЕАНС: экран ================= */
const SKEY='atlas.session.v2',newS=()=>({v:2,id:Date.now(),name:'',date:new Date().toISOString(),ask:{},marks:[],note:'',t0:{},t1:{},plan:[],after:''});
SES.S=(()=>{const s=store(SKEY+'.cur');return s&&s.v===2&&Array.isArray(s.marks)&&Array.isArray(s.plan)?Object.assign(newS(),s):newS()})();
const sesSave=()=>{store(SKEY+'.cur',SES.S)},sesList=()=>{const l=store(SKEY+'.list');return Array.isArray(l)?l:[]};
const ICO={hand:'<path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10m0-.5V3.5a1.5 1.5 0 0 1 3 0V10m0 .2V5.5a1.5 1.5 0 0 1 3 0V14c0 4-2.4 7-6.3 7-2.6 0-4-1-5.2-3L4.300 14.200a1.500 1.500 0 0 1 2.500-1.600L9 15"/>',pain:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8" fill="currentColor"/>',mus:'<path d="M3 12c3.500-6 14.500-6 18 0-3.500 6-14.500 6-18 0Z"/><path d="M6 12c3-2.700 9-2.700 12 0M6 12c3 2.700 9 2.700 12 0"/>',cli:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.500 10h7M8.500 14h7M8.500 18h4"/>'};
const TLN=[['hand','Под рукой','Что лежит под пальцем и на какой глубине'],['pain','Где болит','Версии: мышцы, нервы, когда к врачу'],['mus','Мышца','Где, как взять, куда вести, чем проверить'],['cli','Клиент','Опрос, план, до и после']];
const sesT=$('sesTools'),sesB=$('sesBody');
TLN.forEach(t=>{const b=SE('button','',null,sesT,()=>sesTool(SES.tool===t[0]?null:t[0]));b.dataset.t=t[0];b.setAttribute('role','tab');b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICO[t[0]]+'</svg><b></b><small></small>';b.querySelector('b').textContent=t[1];b.querySelector('small').textContent=t[2]});
function sesSet(on){if(on===SES.on)return;if(on){if(!loaded||!sesBuf){SES.want=true;if(loaded){hint.hidden=false;hint.textContent='Готовлю режим сеанса…';sesLoad().then(()=>{hint.hidden=true;if(SES.want&&!$('p-ses').hidden)sesSet(true)}).catch(()=>{hint.textContent='Не удалось загрузить данные сеанса. Проверьте соединение и нажмите «Сеанс» ещё раз.'})}return}SES.want=false;if(mv.on)mvQuiet();if(quiz)$('qStop').click();SES.on=false;resetAll();SES.on=true;stage.dataset.ses='1';document.body.classList.add('ses');hint.hidden=true;hintDone=true;partBoxes();sesMeshes();sesTool(SES.tool,true)}
  else{SES.on=false;SES.want=false;delete stage.dataset.ses;document.body.classList.remove('ses');[sesPre,sesSkin,sesDec,sesArr].forEach(m=>{if(m)m.visible=false});focus=null;ghostFn=null;sel.clear();marks.clear();tmStop();resetAll()}}
function sesTab(p){if(p==='ses'){if(!SES.on)sesSet(true)}else if(p&&SES.on)sesSet(false)}
function sesTool(t,keep){SES.tool=t;SES.ver=null;if(t!=='cli')tmStop();sesT.classList.toggle('mini',!!t);sesT.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));if(!t){sesPaint();flyTo(HOME,bodyDist(),0)}else if(t==='mus'){if(SES.mk)sesMus(SES.mk,SES.sd,true);else{sesPaint();if(!keep)flyTo(HOME,bodyDist(),0)}}else{sesPaint();if(t==='hand'&&SES.col&&!SES.dz)sesFly(SES.col.h.p,SES.col.h.n,SES.R>.02?.17:.13);else if(t==='cli'&&!(SES.step===3))flyTo(HOME,bodyDist(),0)}sesRender();sesB.scrollTop=0}
function sesReady(){SES.ready=true;offlineInit();if(SES.want){SES.want=false;sesSet(true)}}
/* касание модели */
function sesTap(x,y){const T=SES.tool;if(T==='mus'){const id=pick(x,y),k=id>=0?keyOfPart(id):null;if(k)sesMus(k,sideOf(parts[id])||SES.sd,false,true);return}
  if(T==='cli'&&SES.step!==1)return;
  const w=stage.clientWidth,h=stage.clientHeight,nd=V3(x/w*2-1,1-y/h*2,.5).applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld),o=camera.position.clone(),d=nd.sub(o).normalize(),hit=skinRay(o,d);if(!hit)return;
  if(hit.n.dot(d)>0)hit.n=skinNormal(hit.p,d,-1);
  if(!T){SES.tool='hand';sesT.classList.add('mini');sesT.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t==='hand'))}
  if(SES.tool==='hand'){if(SES.dz){const J=[];DZ.forEach((z,j)=>{for(const sd of z.mid?[1]:[1,2]){const q=dzone(j,sd);if(q&&q.n.dot(hit.n)>-.2){const e=zoneD(q,hit.p)-q.r;if(e<.012)J.push([e,j,z.mid?0:sd])}}});if(J.length){J.sort((a,b)=>a[0]-b[0]);sesDz(J[0][1],J[0][2])}return}sesHand(hit)}
  else sesMark(hit)}
function sesMark(hit){const S=SES.S,m={p:hit.p.toArray(),n:hit.n.toArray(),i:5,t:''},z=zoneAt(hit);m.z=z?z.id:'';m.sd=z?z.sd:sideAt(hit.p);const near=S.marks.findIndex(q=>v3a(q.p).distanceTo(hit.p)<.03);if(near>=0)SES.cur=near;else if(S.marks.length>=5){m.i=S.marks[SES.cur>=0?SES.cur:0].i;S.marks[SES.cur>=0?SES.cur:0]=m}else{S.marks.push(m);SES.cur=S.marks.length-1}SES.ver=null;sesSave();sesPaint();sesRender()}
/* ---------- общие куски ---------- */
const mm=w=>w<.0015?'сразу под кожей':w<.0095?'с '+Math.round(w*1000)+' мм':'с '+(w*100).toFixed(1).replace('.',',')+' см';
const noteBox=(cls,t,par,b)=>{const d=SE('div','snote '+cls,null,par);if(b)SE('b','',b,d);SE('span','',t,d);return d};
const srcP=(ids,par,pre)=>{const p=SE('p','src',pre||'Источники: ',par);[...new Set(ids)].filter(k=>SSRC[k]).forEach((k,i)=>{if(i)p.append('; ');const a=SE('a','',SSRC[k].n,p);a.href=SSRC[k].u;a.target='_blank';a.rel='noopener'});return p};
const btnR=(par,L)=>{const r=SE('div','srow',null,par);L.forEach(b=>{if(!b)return;const e=SE('button','btn'+(b[2]?' '+b[2]:''),b[0],r,b[1]);if(b[3]!=null)e.setAttribute('aria-pressed',b[3])});return r};
const inPlan=(k,sd)=>SES.S.plan.findIndex(x=>x.k===k&&(bothK(k)||x.sd===sd));
function planAdd(k,sd){const j=inPlan(k,sd);if(j>=0)SES.S.plan.splice(j,1);else SES.S.plan.push({k,sd:bothK(k)?0:sd,m:3});sesSave()}
const goMove=(i,sd)=>{if(i<0)return;const sc=SCN[i];showPane('move');sesTab('move');if(sd)mv.side=sd;mv.mode='act';if(!mv.on)moveSet(true);mvScene(i);return sc};
function sesRender(){const T=SES.tool;sesB.textContent='';sesB.hidden=!T;if(!T)return;({hand:rHand,pain:rPain,mus:rMus,cli:rCli})[T](sesB)}
const soft=t=>{const y=sesB.scrollTop;t();sesB.scrollTop=y};
/* ---------- под рукой ---------- */
function sesHand(h){SES.dzCur=-1;SES.col=columnAt(h,SES.R);SES.zn=zoneAt(h);SES.dep=0;SES.hot=null;sesPaint();sesRender();sesB.scrollTop=0}
function sesDep(w){SES.dep=w;const C=SES.col;let b=null;if(w>0)for(const g of C.L){if(g.w0<=w+.0004&&g.w1>=w-.0004&&(!b||(g.c0&&!b.c0)||(g.c0===b.c0&&g.w0>b.w0)))b=g}if(!b&&w>0)b=[...C.L].reverse().find(g=>g.w0<=w)||null;const ch=b!==SES.hot;SES.hot=b;return ch}
function rHand(B){const C=SES.col;
  const top=btnR(B,[['Палец',()=>{SES.R=.011;SES.dz=false;if(C)sesHand(C.h);else{sesPaint();sesRender()}},'',!SES.dz&&SES.R<.02],['Ладонь',()=>{SES.R=.036;SES.dz=false;if(C)sesHand(C.h);else{sesPaint();sesRender()}},'',!SES.dz&&SES.R>.02],['Опасные зоны',()=>{SES.dz=!SES.dz;SES.dzCur=-1;if(SES.dz)flyTo(HOME,bodyDist());sesPaint();sesRender()},'',SES.dz]]);
  if(SES.dz){rDz(B);return}
  if(!C){SE('p','slead','Коснитесь места на теле – покажу, что под ним лежит и на какой глубине.',B);return}
  SE('h3','sh',SES.zn?SES.zn.n:'Выбранное место',B);
  const dz=dzAt(C.h),dl=C.L.filter(g=>g.dg===2);
  dz.forEach(j=>{const z=DZ[j];noteBox(z.l===2?'red':'amb',z.h,B,(z.l===2?'Не давить: ':'Мягко: ')+z.n.toLowerCase()+'. ')});
  if(!dz.length&&dl.length)noteBox('amb','Под рукой '+dl.map(g=>g.n.toLowerCase()).slice(0,4).join(', ')+'. Давите плоско, при пульсе под пальцем или мурашках сместитесь.',B,'Рядом крупные сосуды или нервы. ');
  const row=SE('div','scol',null,B),cv=SE('canvas','scut',null,row);cv.setAttribute('role','img');cv.setAttribute('aria-label','Срез тканей под рукой. Нажмите, чтобы увеличить');row.classList.toggle('big',!!SES.big);cv.addEventListener('click',()=>{SES.big=!SES.big;row.classList.toggle('big',SES.big);requestAnimationFrame(()=>cv._draw())});const ls=SE('div','slist',null,row);
  const mx=Math.max(.02,Math.min(.09,C.L.length?Math.max(...C.L.slice(0,16).map(g=>Math.min(g.w1,.09))):.03));
  const rows=[],hotF=()=>{rows.forEach(([g,e])=>e.setAttribute('aria-pressed',g===SES.hot));sectionDraw(cv,C,SES.hot?new Set(SES.hot.ids):null,SES.dep)};
  const big=C.L.filter(g=>!(THIN.test(g.sys)&&!g.dg)),small=C.L.filter(g=>THIN.test(g.sys)&&!g.dg);
  const add=(g,par)=>{const e=SE('button','sit',null,par,()=>{const same=SES.hot===g;SES.hot=same?null:g;SES.dep=same?0:Math.min(mx,(g.w0+Math.min(g.w1,mx))/2);sl.value=SES.dep/mx*1000;out();sesPaint();hotF()});e.setAttribute('aria-pressed',false);const i=SE('i','',null,e);i.style.background=secCol(g.p);const t=SE('span','',null,e);SE('b','',g.n+(g.dg?' ⚠':''),t);SE('small','',mm(g.w0),t);const bar=SE('u','',null,e),q=SE('s','',null,bar);q.style.left=Math.min(96,g.w0/mx*100)+'%';q.style.width=Math.max(4,Math.min(100-g.w0/mx*100,(g.w1-g.w0)/mx*100))+'%';q.style.background=secCol(g.p);rows.push([g,e])};
  big.slice(0,14).forEach(g=>add(g,ls));if(!big.length)SE('p','cap','В модели здесь нет отдельных структур до кости.',ls);
  if(small.length||big.length>14){const rest=big.slice(14).concat(small),b=SE('button','btn sm','Ещё мелкие ветви: '+rest.length,ls,()=>{b.remove();rest.forEach(g=>add(g,ls));hotF()})}
  if(C.deep.length)SE('p','cap','Глубже: '+[...new Set(C.deep.map(orgN))].slice(0,6).join(', ')+'.',ls);
  const sd=SE('div','sld',null,B);const lb=SE('label','','Глубина',sd);lb.htmlFor='sesDep';const sl=SE('input','',null,sd);sl.type='range';sl.id='sesDep';sl.min=0;sl.max=1000;sl.value=SES.dep/mx*1000;const o=SE('output','','',sd);
  const out=()=>{o.textContent=SES.dep?(SES.dep*100).toFixed(1).replace('.',',')+' см':'–'};out();let raf=0;sl.addEventListener('input',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{const ch=sesDep(sl.value/1000*mx);out();if(ch)sesPaint();hotF()})});
  const ks=[];C.L.forEach(g=>{if(g.sys==='muscular')g.ids.forEach(i=>{const k=keyOfPart(i);if(k&&!ks.some(q=>q[0]===k))ks.push([k,sideOf(parts[i])||SES.sd])})});
  if(ks.length){SE('p','cap','Открыть карточку мышцы:',B);const r=SE('div','scroll',null,B);ks.slice(0,8).forEach(([k,s])=>SE('button','btn',MK[k].n,r,()=>sesMus(k,s)))}
  SE('p','src','Глубина измерена по модели худощавого человека: слой кожи и клетчатки около 4–8 мм. Если слой у клиента толще, всё лежит глубже. Мелкие сосуды и нервы у людей проходят по-разному.',B);
  requestAnimationFrame(()=>{hotF()});cv._draw=hotF}
function sesDz(j,sd){SES.dzCur=j;SES.dzSd=sd;sesPaint();const q=dzone(j,sd||1);if(q){const c=q.H.reduce((a,h)=>a.add(h.p),V3(0,0,0)).multiplyScalar(1/q.H.length);const v=DZ[j].v;sesFly(c,v?V3(v[0]*(sd===2?-1:1),v[1],v[2]).normalize():q.n,Math.max(.12,q.r*3.2,q.H.length>1?q.H[0].p.distanceTo(q.H[q.H.length-1].p)*.75:0))}sesRender();sesB.scrollTop=0}
function rDz(B){const j=SES.dzCur;if(j<0){SE('p','slead','Коснитесь отмеченного места или выберите из списка.',B);const lg=SE('p','cap slg',null,B);lg.innerHTML='<i style="background:rgb(237,84,74)"></i>не давить <i style="background:rgb(245,173,64)"></i>плоско и мягко';const r=SE('div','chw',null,B);DZ.forEach((z,q)=>{const b=SE('button','btn',z.n,r,()=>sesDz(q,z.mid?0:(SES.dzSd||1)));b.style.borderColor=z.l===2?'#8a3f3b':'#7a5c2c'})}
  else{const z=DZ[j];SE('h3','sh',z.n,B);noteBox(z.l===2?'red':'amb',z.h,B,z.l===2?'Не давить. ':'Плоско и мягко. ');SE('p','stx',z.w,B);btnR(B,[['‹ Все зоны',()=>{SES.dzCur=-1;sesPaint();flyTo(HOME,bodyDist());sesRender()}],z.mid?null:[SES.dzSd===2?'Показать слева':'Показать справа',()=>sesDz(j,SES.dzSd===2?1:2)]])}
  SE('p','src','Опасная зона – не запрет касаться: широкое мягкое давление обычно допустимо. Описания составлены по источнику и анатомии модели, врач их не проверял.',B);srcP(['abmp','ny'],B)}
/* ---------- где болит ---------- */
const PKIND=['ноет','острая','жжёт','немеет, мурашки','отдаёт'];
const SUBK={rf:'quad',vmo:'quad',bfem:'ham',semisp:'nkExt',splen:'nkExt'};
function painVers(m){const h={p:v3a(m.p),n:v3a(m.n)},C=columnAt(h,.022),sd=m.sd||sideAt(h.p)||SES.sd,loc=[],o={loc,ref:[],nrv:[],root:ROOT[m.z]||''};
  C.L.filter(g=>g.sys==='muscular').forEach(g=>g.ids.forEach(i=>{const k=keyOfPart(i);if(k&&!loc.some(q=>q.k===k)&&loc.length<5&&g.w0<.034)loc.push({k,sd:sideOf(parts[i])||sd,w:g.w0})}));
  for(const k in REF)if(REF[k][0].includes(m.z))o.ref.push({k,sd,both:loc.some(q=>q.k===k||SUBK[k]===q.k),s:REF[k][1]});o.ref.sort((a,b)=>b.both-a.both);
  NRV.forEach(n=>{if(n.z.includes(m.z))o.nrv.push(n)});return o}
function rPain(B){const S=SES.S;if(!S.marks.length){SES.cur=-1;SE('p','slead','Пусть клиент покажет место – коснитесь его на модели. Можно отметить до пяти мест.',B);return}
  if(SES.cur<0||SES.cur>=S.marks.length)SES.cur=S.marks.length-1;const r=SE('div','scroll',null,B);S.marks.forEach((m,i)=>{const b=SE('button','btn',(m.z?ZN[m.z][1]:'Место')+sideTx(m.sd),r,()=>{SES.cur=i;SES.ver=null;sesPaint();sesFly(v3a(m.p),v3a(m.n),.3);sesRender()});b.setAttribute('aria-pressed',i===SES.cur)});
  const m=S.marks[SES.cur],sl=SE('div','sld',null,B),lb=SE('label','','Сила',sl);lb.htmlFor='sesInt';const s=SE('input','',null,sl);s.type='range';s.id='sesInt';s.min=0;s.max=10;s.step=1;s.value=m.i;const o=SE('output','',m.i+' из 10',sl);s.addEventListener('input',()=>{m.i=+s.value;o.textContent=m.i+' из 10';sesSave();sesPaint()});
  const kr=SE('div','scroll',null,B);PKIND.forEach(k=>{const b=SE('button','btn',k,kr,()=>{m.t=m.t===k?'':k;sesSave();soft(sesRender)});b.setAttribute('aria-pressed',m.t===k)});SE('button','btn','Убрать место',kr,()=>{S.marks.splice(SES.cur,1);SES.cur=S.marks.length-1;SES.ver=null;sesSave();sesPaint();sesRender()});
  const V=painVers(m),g=m.z?ZN[m.z][0]:'',fl=(FLAGS[g]||[]);
  if(fl.length){const d=SE('details','sdet red',null,B);SE('summary','','Сначала исключить: '+fl.map(f=>FLAG[f].n.toLowerCase()).join('; '),d);fl.forEach(f=>{const p=SE('p','stx',null,d);SE('b','',FLAG[f].n+'. ',p);p.append(FLAG[f].t)});srcP(fl.map(f=>FLAG[f].s),d);d.addEventListener('toggle',()=>{SES.fl=d.open});d.open=!!SES.fl}
  const sect=(t,L,cap)=>{if(!L.length)return;SE('h3','sh2',t,B);if(cap)SE('p','cap',cap,B);L.forEach(x=>{const on=SES.ver&&(x.k?SES.ver.k===x.k:SES.ver.n===x.n),d=SE('div','sver'+(on?' on':''),null,B),b=SE('button','svb',null,d,()=>{SES.ver=on?null:x.k?{k:x.k,sd:x.sd,z:REF[x.k]?REF[x.k][0]:[]}:{n:x.n,rx:x.rx,sd:m.sd,z:x.z};sesPaint();if(SES.ver){const mk=x.k?musSpot(x.k,x.sd):null;if(mk){const a=v3a(m.p),c=mk.p.clone().add(a).multiplyScalar(.5),nn=mk.n.clone().add(v3a(m.n));sesFly(c,nn.lengthSq()>.15?nn.normalize():mk.n,Math.max(.22,a.distanceTo(mk.p)*.75))}}soft(sesRender)});SE('b','',x.k?MK[x.k].n:x.n,b);SE('small','',x.k?(x.w!=null?mm(x.w):'')+(x.both?'лежит здесь же':'')||'лежит в другом месте':x.w,b);if(on&&x.k){btnR(d,[['Как работать',()=>sesMus(x.k,x.sd)],[inPlan(x.k,x.sd)>=0?'В плане ✓':'В план',()=>{planAdd(x.k,x.sd);soft(sesRender)}]])}})};
  const nerve=()=>{if(V.nrv.length||V.root){sect('Нервы',V.nrv.map(n=>({n:n.n,w:n.w,rx:n.rx,z:n.z})));if(V.root)SE('p','stx','Кожа здесь обычно связана с корешком '+V.root+'. У людей границы отличаются.',B)}},num=m.t===PKIND[3]||m.t===PKIND[2];
  if(num){noteBox('amb','При онемении и жжении сначала проверяют нерв. Если онемение или слабость нарастают – к врачу.',B);nerve()}
  sect('Мышцы в этом месте',V.loc);sect('Мышцы, которые могут отдавать сюда',V.ref.slice(0,12),'Фиолетовым на модели – куда обычно отдаёт выбранная мышца.');if(!num)nerve();
  const ts=(TST[g]||[]).map(t=>scnById(t)).filter(i=>i>=0);if(ts.length){SE('h3','sh2','Чем проверить',B);const q=SE('div','scroll',null,B);ts.forEach(i=>SE('button','btn',SCN[i].n,q,()=>goMove(i,m.sd||2)))}
  SE('p','src','Это версии для проверки, не диагноз. Карты отражённой боли составлены по наблюдениям, а поиск болезненных точек руками разные специалисты повторяют плохо.',B);srcP([...new Set(V.ref.flatMap(x=>x.s))].concat(V.root?['derm']:[],['rel']),B)}
/* ---------- мышца ---------- */
const POSI={pr:'<path d="M2 17h20M4 17v3M20 17v3"/><path d="M8 13.500h12.500l1 2"/><circle cx="5" cy="13.700" r="2"/>',su:'<path d="M2 17h20M4 17v3M20 17v3"/><path d="M8 13.500h12.500V11"/><circle cx="5" cy="13.200" r="2"/>',si:'<path d="M2 17h20M4 17v3M20 17v3"/><path d="M8 13c2-2.500 5-2.500 7 0l2.500-1.500L21 14"/><circle cx="5" cy="12.500" r="2"/>',se:'<circle cx="11" cy="5" r="2"/><path d="M11 8.500v6h5.500V20M8 14.500h3M8 20v-5.500"/>'};
function sesMus(k,sd,quiet,stay){if(!MK[k])return;SES.mk=k;SES.sd=sd||SES.sd||2;SES.ref=SES.ref&&!!REF[k];if(SES.tool!=='mus'){SES.tool='mus';sesT.classList.add('mini');sesT.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t==='mus'))}
  const m=musSpot(k,SES.sd);sesPaint();if(m&&!stay){const ids=sesParts(k,SES.sd),b=new THREE.Box3();const {B}=partBoxes();ids.forEach(i=>{const q=i*6;b.expandByPoint(V3(B[q],B[q+1],B[q+2]));b.expandByPoint(V3(B[q+3],B[q+4],B[q+5]))});const s=b.getSize(V3(0,0,0)).length()*.42;sesFly(b.getCenter(V3(0,0,0)).lerp(m.p,m.v?.12:.5),m.v||m.n,Math.max(.12,Math.min(.42,s)))}
  sesRender();sesB.scrollTop=0}
function rMus(B){if(!SES.mk){const q=SE('input','sq',null,B);q.type='search';q.placeholder='Название мышцы';q.autocomplete='off';q.value=SES.q;const L=SE('div','',null,B),draw=()=>{L.textContent='';const s=SES.q.trim().toLowerCase();MGR.forEach(([n,ks])=>{const f=ks.filter(k=>MK[k]&&(!s||(MK[k].n+' '+((TECH[k]||{}).m||'')).toLowerCase().includes(s)));if(!f.length)return;SE('h3','sh2',n,L);const w=SE('div','chw',null,L);f.forEach(k=>SE('button','btn',MK[k].n,w,()=>sesMus(k,SES.sd)))});if(!L.childElementCount)SE('p','cap','Такой мышцы нет в списке.',L)};q.addEventListener('input',()=>{SES.q=q.value;draw()});draw();SE('p','cap','Можно коснуться мышцы на модели.',B);return}
  const k=SES.mk,sd=SES.sd,t=TECH[k]||{},m=musSpot(k,sd),both=bothK(k);
  btnR(B,[['‹ Список',()=>{SES.mk=null;SES.ref=false;sesPaint();flyTo(HOME,bodyDist());sesRender()}],both?null:['Справа',()=>sesMus(k,2),'',sd===2],both?null:['Слева',()=>sesMus(k,1),'',sd===1]]);
  SE('h3','sh',MK[k].n,B);
  if(t.no)noteBox('gry','Руками отдельно не прорабатывается. Работают движением и дыханием.',B);else if(t.adv)noteBox('red',t.d,B,'Только после отдельного обучения. ');
  if(t.p){const r=SE('div','sps',null,B);t.p.forEach(p=>{const e=SE('span','',null,r);e.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+POSI[p]+'</svg>';e.append(TPOS[p])});if(t.h)SE('span','hnd',THND[t.h],r)}
  const it=(h,x)=>{if(!x)return;const p=SE('p','stx',null,B);SE('b','',h+' ',p);p.append(x)};
  if(!t.no&&m&&(m.dz.length||m.risk.length)){const z=m.dz.map(j=>DZ[j]);noteBox(z.some(q=>q.l===2)?'red':'amb',(m.risk.length?'Близко: '+[...new Set(m.risk)].slice(0,5).join(', ').toLowerCase()+'. ':'')+z.map(q=>q.n+': '+q.h.charAt(0).toLowerCase()+q.h.slice(1)).join(' '),B,'Осторожно. ')}
  if(!t.no&&!t.adv)it('Как.',t.d);
  it('Проверить себя.',t.c);
  const sc=sceneFor(k);
  btnR(B,[[inPlan(k,sd)>=0?'В плане ✓':'В план',()=>{planAdd(k,sd);soft(sesRender)},inPlan(k,sd)>=0?'':'pri'],REF[k]?[SES.ref?'Скрыть зоны боли':'Куда отдаёт',()=>{SES.ref=!SES.ref;sesPaint();if(SES.ref){const Z=REF[k][0].map(id=>zone(id,sd)).filter(Boolean),b=new THREE.Box3().expandByPoint(m.p);let n=m.n.clone();Z.forEach(z=>{z.H.forEach(h=>b.expandByPoint(h.p));n.add(z.n)});sesFly(b.getCenter(V3(0,0,0)),n.lengthSq()>.2?n.normalize():m.n,Math.max(.2,b.getSize(V3(0,0,0)).length()*.6))}soft(sesRender)},'',SES.ref]:null,sc>=0?['Показать движение',()=>goMove(sc,sd)]:null,['Показать клиенту',()=>cliOpen([[k,sd]],0)]]);
  if(SES.ref&&REF[k]){SE('p','stx','Фиолетовым – куда чаще отдаёт: '+REF[k][0].map(id=>ZN[id][1].toLowerCase()).join(', ')+'.',B);srcP(REF[k][1],B)}
  if(m&&m.dep!=null&&!t.no)it('Глубина.',(m.dep<.004?'Почти сразу под кожей':'Начинается '+mm(m.dep))+(m.over.length?', сверху '+[...new Set(m.over)].slice(0,3).join(', ').toLowerCase():'')+'. По модели худощавого человека.');
  it('Где лежит.',PALP[k]);
  SE('p','src','Белые стрелки – ход волокон, кольцо – удобное место для руки: оба посчитаны по модели. Положение и приём – обычная практика массажа, не лечебное назначение; врач тексты не проверял.',B)}
/* ---------- клиент ---------- */
const STEPN=['Опрос','Жалоба','До','План','После','Итог'];
const askRes=S=>{let g=-1;const L=[[],[],[]];ASK.forEach(q=>{if(S.ask[q.id]===1){L[q.g].push(q);g=Math.max(g,q.g)}});return{g,L,left:ASK.filter(q=>S.ask[q.id]==null).length}};
function rCli(B){const S=SES.S,st=SE('div','scroll sst',null,B);STEPN.forEach((n,i)=>{const b=SE('button','btn',(i+1)+'. '+n,st,()=>sesStep(i));b.setAttribute('aria-pressed',i===SES.step);if(i===SES.step)setTimeout(()=>{st.scrollLeft=b.offsetLeft-st.clientWidth/2+b.offsetWidth/2},40)});[cAsk,cPain,()=>cTest(B,'t0'),cPlan,cAfter,cSum][SES.step](B)}
function sesStep(i){SES.step=i;if(i!==3)tmStop();sesPaint();if(i!==3)flyTo(HOME,bodyDist(),S0az());else if(SES.S.plan.length)planFly();sesRender();sesB.scrollTop=0}
const S0az=()=>{const m=SES.S.marks;let z=0;m.forEach(q=>z+=q.n[2]);return z<0?Math.PI:0};
const nextB=(B,i,t)=>btnR(B,[i>0?['‹ '+STEPN[i-1],()=>sesStep(i-1)]:null,i<5?[t||STEPN[i+1]+' ›',()=>sesStep(i+1),'pri']:null]);
function field(B,ph,v,fn,area){const e=SE(area?'textarea':'input','sq',null,B);e.placeholder=ph;e.value=v||'';if(area)e.rows=2;e.setAttribute('aria-label',ph);e.addEventListener('input',()=>fn(e.value));return e}
function cAsk(B){const S=SES.S;field(B,'Имя или номер клиента',S.name,v=>{S.name=v;sesSave()});
  const L=sesList(),old=L.length?[['Прошлые сеансы: '+L.length,()=>rOld()]]:[];btnR(B,[...old,['Новый сеанс',()=>{SES.S=newS();SES.cur=-1;SES.step=0;sesSave();sesPaint();sesRender()}]]);
  const R=askRes(S);if(R.g>=0){for(let g=2;g>=0;g--)if(R.L[g].length){const d=SE('div','snote '+['gry','amb','red'][g],null,B);SE('b','',ASKG[g]+'. ',d);R.L[g].forEach(q=>SE('span','sbl',q.t+' – '+q.a.charAt(0).toLowerCase()+q.a.slice(1),d))}}else if(!R.left)noteBox('grn','Причин отложить сеанс по ответам не видно. Опрос не заменяет врача.',B);
  [2,1,0].forEach(g=>{SE('h3','sh2',['Мелочи, важные для приёма','Здоровье','Сегодня'][g],B);ASK.filter(q=>q.g===g).forEach(q=>{const r=SE('div','sask',null,B);SE('span','',q.q,r);const s=SE('div','seg',null,r);[['Нет',0],['Да',1]].forEach(([n,v])=>{const b=SE('button',v?'y':'',n,s,()=>{S.ask[q.id]=v;sesSave();soft(sesRender)});b.setAttribute('aria-pressed',S.ask[q.id]===v)})})});
  if(R.left)btnR(B,[['Остальное – «нет»',()=>{ASK.forEach(q=>{if(S.ask[q.id]==null)S.ask[q.id]=0});sesSave();sesRender();sesB.scrollTop=0}]]);
  nextB(B,0);SE('p','src','Данные о здоровье хранятся только в этом браузере и никуда не отправляются. Вместо имени лучше номер. Чтобы вести такие записи, нужно согласие клиента.',B);srcP(ASK.flatMap(q=>q.s),B)}
function rOld(){const B=sesB;B.textContent='';btnR(B,[['‹ К опросу',()=>sesRender()],['Сохранить копию в файл',()=>dl('atlas-seansy.json',JSON.stringify({v:2,list:sesList()}))]]);const fi=SE('input','',null,B);fi.type='file';fi.accept='.json,application/json';fi.hidden=true;fi.addEventListener('change',()=>{const f=fi.files[0];if(!f)return;f.text().then(t=>{const d=JSON.parse(t),A=Array.isArray(d.list)?d.list.filter(x=>x&&x.v===2&&x.id&&Array.isArray(x.marks)&&Array.isArray(x.plan)):[],L=sesList(),have=new Set(L.map(x=>x.id));A.forEach(x=>{if(!have.has(x.id))L.push(Object.assign(newS(),x))});L.sort((a,b)=>b.id-a.id);store(SKEY+'.list',L);rOld()}).catch(()=>noteBox('red','Файл не подошёл.',B))});btnR(B,[['Загрузить копию',()=>fi.click()]]);
  sesList().forEach((x,i)=>{const d=SE('details','sdet',null,B);SE('summary','',(x.name||'Без имени')+' · '+dt(x)+' · '+painTx(x),d);SE('pre','spre',sumText(x),d);btnR(d,[['Повторить план',()=>{const S=SES.S;S.name=x.name;S.plan=x.plan.map(p=>({k:p.k,sd:p.sd,m:p.m})).filter(p=>MK[p.k]);sesSave();sesStep(3)}],['Удалить',()=>{const L=sesList();L.splice(i,1);store(SKEY+'.list',L);rOld()}]])});B.scrollTop=0}
const dt=x=>new Date(x.date).toLocaleDateString('ru-RU'),mxI=(x,f)=>x.marks.length?Math.max(...x.marks.map(m=>m[f]==null?-1:m[f])):-1,painTx=x=>{const a=mxI(x,'i'),b=mxI(x,'i2');return a<0?'без жалоб':'боль '+a+(b>=0?' → '+b:'')+' из 10'};
function cPain(B){const S=SES.S;SE('p','slead',S.marks.length?'Коснитесь модели, чтобы добавить место.':'Коснитесь на модели места, где болит.',B);S.marks.forEach((m,i)=>{const r=SE('div','sln',null,B);SE('span','',(m.z?ZN[m.z][1]:'Место')+sideTx(m.sd)+' – '+m.i+' из 10'+(m.t?', '+m.t:''),r);SE('button','btn sm','Разобрать',r,()=>{SES.cur=i;sesTool('pain');sesFly(v3a(m.p),v3a(m.n),.3)});SE('button','btn sm','×',r,()=>{S.marks.splice(i,1);sesSave();sesPaint();soft(sesRender)}).setAttribute('aria-label','Убрать')});field(B,'Со слов клиента: когда началось, что усиливает',S.note,v=>{S.note=v;sesSave()},true);nextB(B,1)}
const TRES=['свободно','ограничено','больно'];
function cTest(B,f){const S=SES.S,g=[...new Set(S.marks.map(m=>m.z?ZN[m.z][0]:''))],sug=[...new Set(g.flatMap(x=>TST[x]||[]))],used=Object.keys(f==='t1'?S.t0:Object.assign({},S.t0)),ids=[...new Set(used.concat(f==='t1'?[]:sug))];
  if(f==='t0')SE('p','slead',ids.length?'Попросите сделать движение и отметьте, как получилось.':'Отметьте место боли – предложу движения для проверки, или добавьте их сами.',B);
  ids.forEach(id=>{const i=scnById(id);if(i<0)return;const d=SE('div','stst',null,B),h=SE('div','sln',null,d);SE('b','',SCN[i].n,h);SE('button','btn sm','Как делать',h,()=>goMove(i,2));(ONE.test(id)?[0]:[2,1]).forEach(sd=>{const r=SE('div','sln',null,d);SE('span','cap',sd===2?'Правая':sd?'Левая':'Получилось',r);const s=SE('div','seg',null,r);TRES.forEach((n,v)=>{const cur=(S[f][id]||{})[sd],b=SE('button',v?'y':'g',n,s,()=>{const o=S[f][id]=S[f][id]||{};if(o[sd]===v)delete o[sd];else o[sd]=v;if(!Object.keys(o).length)delete S[f][id];sesSave();soft(sesRender)});b.setAttribute('aria-pressed',cur===v);if(f==='t1'&&(S.t0[id]||{})[sd]===v)b.classList.add('was')})})});
  if(f==='t0'){const all=SCN.map((s,i)=>[s,i]).filter(([s])=>/^te_/.test(s.id||'')&&!ids.includes(s.id)),sl=SE('select','sq',null,B);sl.setAttribute('aria-label','Добавить движение');SE('option','','Добавить движение…',sl).value='';all.forEach(([s])=>{SE('option','',s.n,sl).value=s.id});sl.addEventListener('change',()=>{if(sl.value){S.t0[sl.value]=S.t0[sl.value]||{[ONE.test(sl.value)?0:2]:0};sesSave();soft(sesRender)}});nextB(B,2)}}
const tmF=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
function planFly(){const P=SES.S.plan,L=SES.tm?[P[SES.tm.i]]:P,b=new THREE.Box3(),n=V3(0,0,0);L.forEach(x=>{const m=x&&musSpot(x.k,x.sd||2);if(m){b.expandByPoint(m.p);n.add(m.n)}});if(!b.isEmpty())sesFly(b.getCenter(V3(0,0,0)),n.lengthSq()>.1?n.normalize():V3(0,0,1),Math.max(.26,b.getSize(V3(0,0,0)).length()*.8))}
let tmH=0,tmA=null;function tmStop(){if(tmH)clearInterval(tmH);tmH=0;SES.tm=null}
function tmGo(i){const P=SES.S.plan;if(!P[i]){tmStop();sesPaint();sesRender();return}SES.tm={i,left:P[i].m*60,run:true};if(!tmH)tmH=setInterval(()=>{const T=SES.tm;if(!T||!T.run)return;T.left--;const e=$('sesTm');if(e)e.textContent=tmF(Math.max(0,T.left));if(T.left<=0){SES.S.plan[T.i].d=1;sesSave();tmBeep();tmGo(T.i+1)}},1000);sesPaint();planFly();sesRender()}
function tmBeep(){try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}try{tmA=tmA||new(window.AudioContext||window.webkitAudioContext)();const o=tmA.createOscillator(),g=tmA.createGain();o.frequency.value=660;g.gain.value=.12;o.connect(g);g.connect(tmA.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,tmA.currentTime+.5);o.stop(tmA.currentTime+.5)}catch(e){}}
function cPlan(B){const S=SES.S,P=S.plan,T=SES.tm,R=askRes(S);if(R.g===2)noteBox('red','По ответам опроса сеанс начинать нельзя. Вернитесь к первому шагу.',B,'Стоп. ');else if(R.g===1)noteBox('amb',R.L[1].map(q=>q.t+': '+q.a.charAt(0).toLowerCase()+q.a.slice(1)).join(' '),B,'Сначала согласовать с врачом. ');
  if(T){const x=P[T.i],d=SE('div','stm',null,B);SE('b','',keyTitle(x.k,x.sd),d);const e=SE('span','',tmF(Math.max(0,T.left)),d);e.id='sesTm';btnR(d,[[T.run?'Пауза':'Дальше',()=>{T.run=!T.run;soft(sesRender)}],[T.i+1<P.length?'Следующая':'Закончить',()=>{P[T.i].d=1;sesSave();tmGo(T.i+1)},'pri'],['Стоп',()=>{tmStop();sesPaint();sesRender()}]]);const t=TECH[x.k]||{};if(t.d)SE('p','stx',t.d,B)}
  if(!P.length)SE('p','slead','Добавьте мышцы: из версий «Где болит» или из списка.',B);
  P.forEach((x,i)=>{const r=SE('div','sln'+(T&&T.i===i?' cur':''),null,B),b=SE('button','slk',keyTitle(x.k,x.sd)+(x.d?' ✓':''),r,()=>sesMus(x.k,x.sd||2));b.title='Как работать';const s=SE('div','seg',null,r);SE('button','','–',s,()=>{x.m=Math.max(1,x.m-1);sesSave();soft(sesRender)}).setAttribute('aria-label','Меньше');SE('span','',x.m+' мин',s);SE('button','','+',s,()=>{x.m=Math.min(30,x.m+1);sesSave();soft(sesRender)}).setAttribute('aria-label','Больше');SE('button','btn sm','↑',r,()=>{if(i){P.splice(i-1,0,P.splice(i,1)[0]);if(T)tmStop();sesSave();sesPaint();soft(sesRender)}}).setAttribute('aria-label','Выше');SE('button','btn sm','×',r,()=>{P.splice(i,1);if(T)tmStop();sesSave();sesPaint();soft(sesRender)}).setAttribute('aria-label','Убрать')});
  if(P.length)SE('p','cap','Всего '+P.reduce((a,x)=>a+x.m,0)+' мин',B);
  btnR(B,[['Добавить мышцу',()=>{SES.mk=null;sesTool('mus')}],P.length&&!T&&R.g!==2?['Начать',()=>{P.forEach(x=>{delete x.d});tmGo(0)},'pri']:null,P.length?['Показать клиенту',()=>cliOpen(P.map(x=>[x.k,x.sd||2]),0)]:null]);nextB(B,3)}
function cAfter(B){const S=SES.S;if(S.marks.length)SE('p','slead','Сколько боли осталось?',B);S.marks.forEach(m=>{if(m.i2==null)m.i2=m.i;const s=SE('div','sld',null,B);SE('label','',(m.z?ZN[m.z][1]:'Место')+sideTx(m.sd),s).style.gridColumn='1 / -1';SE('span','cap','было '+m.i,s);const r=SE('input','',null,s),o=SE('output','','стало '+m.i2,s);r.type='range';r.min=0;r.max=10;r.value=m.i2;r.setAttribute('aria-label','Боль после');r.addEventListener('input',()=>{m.i2=+r.value;o.textContent='стало '+m.i2;sesSave();sesPaint()})});sesSave();
  if(Object.keys(S.t0).length){SE('h3','sh2','Повторите движения',B);SE('p','cap','Рамкой отмечено, как было до сеанса.',B);cTest(B,'t1')}
  field(B,'Заметка: реакция, что дать домой',S.after,v=>{S.after=v;sesSave()},true);nextB(B,4)}
function sumText(S){const L=[],R=askRes(S);L.push('Клиент: '+(S.name||'без имени'),'Дата: '+dt(S));for(let g=2;g>=0;g--)if(R.L[g].length){L.push(ASKG[g]+':');R.L[g].forEach(q=>L.push('– '+q.t+': '+q.a))};
  if(S.marks.length){L.push('','Боль:');S.marks.forEach(m=>L.push('– '+(m.z&&ZN[m.z]?ZN[m.z][1]:'место')+sideTx(m.sd)+': '+m.i+(m.i2!=null?' → '+m.i2:'')+' из 10'+(m.t?', '+m.t:'')))}if(S.note)L.push('Со слов клиента: '+S.note);
  const T=Object.keys(S.t0);if(T.length){L.push('','Движения:');T.forEach(id=>{const i=scnById(id);if(i<0)return;const q=[0,2,1].map(sd=>{const a=(S.t0[id]||{})[sd],b=(S.t1[id]||{})[sd];return a==null&&b==null?'':(sd===2?'справа ':sd?'слева ':'')+(a==null?'–':TRES[a])+(b==null?'':' → '+TRES[b])}).filter(Boolean).join('; ');if(q)L.push('– '+SCN[i].n+': '+q)})}
  if(S.plan.length){L.push('','Работа:');S.plan.forEach(x=>{if(MK[x.k])L.push('– '+keyTitle(x.k,x.sd)+', '+x.m+' мин')})}if(S.after)L.push('','Заметка: '+S.after);return L.join('\n')}
function dl(n,t){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:/json$/.test(n)?'application/json':'text/plain;charset=utf-8'}));a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}catch(e){}}
function cSum(B){const S=SES.S,L=sesList(),nm=(S.name||'').trim().toLowerCase(),prev=nm?L.filter(x=>(x.name||'').trim().toLowerCase()===nm&&x.id!==S.id):[];
  if(prev.length){SE('h3','sh2','Динамика',B);const t=SE('table','stb',null,B),r0=SE('tr','',null,t);['Дата','До','После','Работа'].forEach(x=>SE('th','',x,r0));[S,...prev.slice(0,5)].forEach(x=>{const r=SE('tr','',null,t);SE('td','',x===S?'сегодня':dt(x),r);const a=mxI(x,'i'),b=mxI(x,'i2');SE('td','',a<0?'–':a,r);SE('td','',b<0?'–':b,r);SE('td','',x.plan.filter(p=>MK[p.k]).map(p=>MK[p.k].n).slice(0,3).join(', ')||'–',r)})}
  SE('pre','spre',sumText(S),B);const msg=SE('p','cap','',B);msg.setAttribute('aria-live','polite');
  btnR(B,[['Сохранить сеанс',()=>{const A=sesList().filter(x=>x.id!==S.id);A.unshift(JSON.parse(JSON.stringify(S)));store(SKEY+'.list',A.slice(0,300));msg.textContent=sesList().some(x=>x.id===S.id)?'Сохранено в этом браузере.':'Браузер не дал сохранить – скопируйте текст.'},'pri'],['Скопировать',()=>{const t=sumText(S),ok=()=>{msg.textContent='Скопировано.'};(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(ok).catch(()=>{const a=SE('textarea','',t,document.body);a.select();try{document.execCommand('copy');ok()}catch(e){msg.textContent='Выделите текст и скопируйте вручную.'}a.remove()})}],['Файл',()=>dl('seans-'+S.date.slice(0,10)+'.txt',sumText(S))]]);
  btnR(B,[['‹ '+STEPN[4],()=>sesStep(4)],['Новый сеанс',()=>{SES.S=newS();SES.cur=-1;SES.step=0;sesSave();sesPaint();sesRender()}]]);SE('p','src','Отметки субъективны: их сравнивают у одного и того же человека.',B)}
/* ---------- экран для клиента ---------- */
const cliE=$('cliScr');
function cliOpen(L,i){SES.cli={L,i};document.body.classList.add('cli');cliE.hidden=false;cliShow()}
function cliShow(){const c=SES.cli,[k,sd]=c.L[c.i],t=TECH[k]||{};if(!SES.on){showPane('ses');sesSet(true)}SES.ref=false;SES.mk=k;SES.sd=sd;SES.tool='mus';cliE.textContent='';sesPaint();sesArrows([]);sesDecals([]);const m=musSpot(k,sd);if(m)sesFly(m.p.clone().addScaledVector(m.n,-.02),m.v||m.n,.34);
  SE('h2','',t.m||MK[k].n,cliE);SE('p','',t.s||'',cliE);const sc=sceneFor(k);btnR(cliE,[c.L.length>1?['‹',()=>{c.i=(c.i+c.L.length-1)%c.L.length;cliShow()}]:null,c.L.length>1?['›',()=>{c.i=(c.i+1)%c.L.length;cliShow()}]:null,sc>=0?['Показать движение',()=>cliMove(sc,sd),'pri']:null,['Закрыть',cliClose]])}
function cliMove(i,sd){const c=SES.cli,k=c.L[c.i][0],t=TECH[k]||{};SES.tool='mus';goMove(i,sd);cliE.textContent='';SE('h2','',SCN[i].n,cliE);SE('p','','Ярким выделены мышцы, которые работают.',cliE);btnR(cliE,[['Показать мышцу',()=>{showPane('ses');sesTab('ses');cliShow()},'pri'],['Закрыть',cliClose]])}
function cliClose(){document.body.classList.remove('cli');cliE.hidden=true;SES.cli=null;if(!SES.on){showPane('ses');sesTab('ses')}else{sesT.classList.add('mini');sesPaint();sesRender()}}
new ResizeObserver(()=>{const c=sesB.querySelector('canvas');if(c&&c._draw&&SES.col)c._draw()}).observe(sesB);

/* ================= работа без интернета (только на сайте) ================= */
/* на сервере выпуск новее открытого (страница пришла из сохранённой копии, потому что сеть не ответила вовремя) – предлагаем обновить */
function updBar(){if($('upd'))return;const b=SE('button','btn','Вышла новая версия атласа – обновить',document.body);b.id='upd';b.type='button';
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 62px);z-index:80;background:var(--accent);color:#06221f;border:0;border-radius:999px;padding:9px 16px;font-weight:600;box-shadow:0 6px 22px rgba(0,0,0,.45);max-width:92vw;white-space:normal';
  b.addEventListener('click',()=>{b.disabled=true;b.textContent='Обновляю…';location.replace(location.pathname+'?fresh='+Date.now())})}
function offlineInit(){const v=window.ATLAS_V,B=$('offl');if(!v||!B)return;B.hidden=false;const p=SE('p','cap','',B),say=t=>{p.textContent='Версия '+v+'. '+t};
  if(/[?&]fresh=/.test(location.search)){try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}}
  if(location.protocol!=='https:'&&!/^(localhost|127\.)/.test(location.hostname)){p.textContent='Без интернета атлас работает, если открыть его по защищённому адресу: ';const a=SE('a','','https://'+location.host,p);a.href='https://'+location.host+location.pathname;a.style.color='var(--accent)';return}
  if(!('serviceWorker'in navigator)||!window.caches){say('Этот браузер не умеет хранить атлас для работы без интернета.');return}
  say('Сохраняю атлас для работы без интернета…');
  const list=()=>{const L=['manifest.webmanifest','icon-192.png','icon-512.png','app.js'+AV,'lib/three.min.js','lib/OrbitControls.js','data/manifest.json'+AV,'data/vcap.png'+AV,'data/lyr.png'+AV,'data/tw.png'+AV,'data/skinmap.png'+AV,'data/skin.jpg'+AV];M.systems.forEach(s=>L.push('data/'+s[0]+'.png'+AV));try{catBuild().forEach(P=>L.push('data/thumbs/'+P.id+'.jpg'+AV))}catch(e){}return L};
  const newer=t=>{if(t&&t!==v){say('Открыта сохранённая копия (выпуск '+v+'), на сервере уже выпуск '+t+'.');updBar()}};
  navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};
    if(d.t==='fresh')newer(d.v);
    else if(d.t==='saved'){if(d.bad<0){if(d.newer)newer(d.newer);else say('Нет связи с сервером: открыта сохранённая копия, обновление проверю при следующем входе.')}else say(d.bad?'Не всё сохранилось ('+d.bad+' файлов): откройте атлас ещё раз с интернетом.':'Готово: атлас откроется и без интернета. Чтобы держать под рукой, добавьте страницу на главный экран.')}});
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(async r=>{
    try{const c=await caches.open('atlas-meta'),q=await c.match('latest');if(q)newer(await q.text())}catch(e){}
    const w=r.active;if(w)w.postMessage({t:'save',v:AV,list:list()});if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}).catch(()=>say('Этот браузер не дал сохранить атлас для работы без интернета. Откройте сайт в Chrome, Edge или Safari.'))}

/* ================= НАВИГАЦИЯ: где я, куда идти, назад, поиск, главный экран =================
   место – это раздел + область/вид + выбранная структура (или инструмент сеанса, движение, тема).
   Место определяется по состоянию атласа раз в кадр: так история «назад» верна, какой бы кнопкой ни пришли. */
const NAV={mode:'body',home:true,stack:[],cur:null,key:'home',lock:0,tap:false,want:null,mem:null,sp:null,reg:0,rs:-1,rf:null,rec:store('atlas.rec.v1')||[],stk:'',wk:'',t:0,first:0,lastSide:2,guard:0};
if(!Array.isArray(NAV.rec))NAV.rec=[];
const BODYP=['view','layers','clip','spread','cam'],PANES=['ses',...BODYP,'move','quiz'],SHEETS=['find','catSheet','scnSheet','mvSheet','chat'];
const wide=()=>window.innerWidth>=700,navCover=()=>!wide()&&(NAV.home||SHEETS.some(s=>!$(s).hidden));
const SVGX='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const NI=t=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+t+'</svg>';
const btn=(par,t,fn,cls)=>{const b=document.createElement('button');b.type='button';b.className='btn'+(cls?' '+cls:'');b.textContent=t;b.addEventListener('click',fn);par.appendChild(b);return b};
/* ---------- разделы и панели ---------- */
function sheetsOff(but){SHEETS.forEach(s=>{if(s!==but)$(s).hidden=true})}
function showPane(p){if(p==='more'){homeSet(true);return}if(p!=null){homeSet(false);sheetsOff()}
  const m=p==null?NAV.mode:p==='body'||BODYP.includes(p)?'body':p;NAV.mode=m;if(p==='body')p=null;
  if(p==null&&wide())p=m==='body'?'view':m;/* на широком экране правая колонка не пустует */
  openPane=p;PANES.forEach(x=>{$('p-'+x).hidden=x!==p});
  $('tabs').querySelectorAll('button').forEach(x=>{const on=x.dataset.p===m;x.setAttribute('aria-selected',on)});
  $('tools').querySelectorAll('button[data-t]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.t===p));
  const C=document.body.classList;C.toggle('m-body',m==='body');C.toggle('mv',m==='move');if(p==='view')areaMark();if(p==='layers')preMark();if(p==='clip')clipMark();phShow()}
/* ---------- размер панели: ручка сверху (на широком экране – слева) ----------
   На телефоне панель тянут вниз и вверх за ручку или за само содержимое, когда оно прокручено до начала. Нажатие на ручку сворачивает и возвращает.
   Высота своя у каждого раздела, хранится долей экрана: 0 – свёрнута. */
const PH={h:store('atlas.ph.v1')||{},l:{},g:null,def:()=>NAV.mode==='ses'?.43:NAV.mode==='move'?.27:.32,mini:62};if(typeof PH.h!=='object')PH.h={};
const phPane=()=>openPane?$('p-'+openPane):null,phVal=()=>{const v=PH.h[NAV.mode];return v==null?PH.def():v},phMax=()=>Math.max(120,window.innerHeight-$('hdr').offsetHeight-$('tabs').offsetHeight-(NAV.mode==='body'?$('tools').offsetHeight:0)-26-150);
function phShow(){const P=$('panel').classList,w=wide(),v=phVal();P.toggle('np',!openPane);
  if(!w&&openPane&&v===0&&PH.m===NAV.mode&&PH.p!==openPane){PH.h[NAV.mode]=PH.l[NAV.mode]||PH.def();PH.p=openPane;return phShow()}/* другой инструмент открывается развёрнутым */
  PH.m=NAV.mode;PH.p=openPane;P.toggle('z',!w&&v===0);P.toggle('c',!w&&v>0&&NAV.mode==='move'&&v*window.innerHeight<118);
  if(w||PH.h[NAV.mode]==null)$('panel').style.removeProperty('--ph');else $('panel').style.setProperty('--ph',Math.round(Math.min(v*window.innerHeight,phMax()))+'px');
  if(w&&PH.h.w)document.documentElement.style.setProperty('--pw',Math.round(Math.max(280,Math.min(PH.h.w*window.innerWidth,window.innerWidth*.6)))+'px');else document.documentElement.style.removeProperty('--pw');
  const g=$('grip');g.setAttribute('aria-expanded',v>0);g.querySelector('span').textContent=NAV.mode==='body'?'Показать кнопки':'Развернуть'}
function phTo(px){PH.h[NAV.mode]=Math.max(0,Math.min(px,phMax()))/window.innerHeight;phShow()}
function phEnd(){const m=NAV.mode,P=phPane();if(!P)return;let px=phVal()*window.innerHeight;
  if(px<(m==='move'?34:52))px=0;else if(m==='move'&&mv.mode==='act'&&!$('mvSld').hidden&&px<118)px=PH.mini;else px=Math.min(px,Math.max(120,P.scrollHeight));
  if(px>0)PH.l[m]=px/window.innerHeight;phTo(px);store('atlas.ph.v1',PH.h)}
function phTap(){const m=NAV.mode;if(wide()){delete PH.h.w;phShow();store('atlas.ph.v1',PH.h);return}if(phVal()===0||$('panel').classList.contains('c')){const l=PH.l[m];phTo((l&&l*window.innerHeight>118?l:PH.def())*window.innerHeight)}else{PH.l[m]=phVal();phTo(0)}store('atlas.ph.v1',PH.h)}
function phStart(x,y,el){const P=phPane();PH.g={x,y,h:!P||$('panel').classList.contains('z')?0:P.offsetHeight,w:$('panel').offsetWidth,mv:false,el};}
function phMove(x,y){const G=PH.g;if(!G)return;if(!G.mv){if(Math.hypot(x-G.x,y-G.y)<5)return;G.mv=true;phDrag=true;document.body.classList.add('pdrag');$('grip').classList.add('dr')}
  if(wide()){PH.h.w=(G.w-(x-G.x))/window.innerWidth;phShow()}else phTo(G.h-(y-G.y))}
function phStop(){const G=PH.g;PH.g=null;if(!G)return;if(G.mv){if(wide())store('atlas.ph.v1',PH.h);else phEnd();document.body.classList.remove('pdrag');$('grip').classList.remove('dr');PH.t=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>{phDrag=false}))}else phTap()}
{const g=$('grip');g.addEventListener('pointerdown',e=>{if(e.button)return;g.setPointerCapture(e.pointerId);phStart(e.clientX,e.clientY);e.preventDefault()});g.addEventListener('pointermove',e=>phMove(e.clientX,e.clientY));g.addEventListener('pointerup',phStop);g.addEventListener('pointercancel',()=>{if(PH.g&&PH.g.mv)phStop();else PH.g=null});
  g.addEventListener('keydown',e=>{const k=e.key,d=k==='ArrowUp'||k==='ArrowLeft'?1:k==='ArrowDown'||k==='ArrowRight'?-1:0;if(k==='Enter'||k===' '){e.preventDefault();phTap()}else if(d){e.preventDefault();if(wide()){PH.h.w=($('panel').offsetWidth+d*24)/window.innerWidth;phShow();store('atlas.ph.v1',PH.h)}else{const P=phPane();phTo(($('panel').classList.contains('z')?0:P?P.offsetHeight:0)+d*32);phEnd()}}});
  /* потянуть вниз за содержимое, прокрученное до начала */
  let T=null;const top=e=>{for(let n=e;n&&n!==$('panel');n=n.parentElement)if(n.scrollTop>0)return false;return true};
  $('panel').addEventListener('touchstart',e=>{T=null;if(wide()||e.touches.length>1||!e.target.closest('.pane')||e.target.closest('input[type=range],canvas,textarea,input'))return;const t=e.touches[0];if(top(e.target))T={x:t.clientX,y:t.clientY,on:false}},{passive:true});
  $('panel').addEventListener('touchmove',e=>{if(!T)return;const t=e.touches[0],dx=t.clientX-T.x,dy=t.clientY-T.y;if(!T.on){if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)||dy<-6){T=null;return}if(dy<9)return;T.on=true;phStart(t.clientX,t.clientY);PH.g.mv=true;phDrag=true;document.body.classList.add('pdrag')}if(e.cancelable)e.preventDefault();phMove(t.clientX,t.clientY)},{passive:false});
  const end=()=>{if(T&&T.on)phStop();T=null};$('panel').addEventListener('touchend',end);$('panel').addEventListener('touchcancel',end)}
/* пока модель грузится, выбор запоминается и открывается сам */
function ready(fn,name){if(loaded){NAV.want=null;$('hWait').textContent='';fn();return}NAV.want=fn;$('hWait').textContent='Модель загружается. '+(name?'«'+name+'» откроется сразу, как она будет готова.':'Откроется сразу, как она будет готова.');$('home').querySelector('.bd').scrollTop=0}
function modeOff(){/* выйти из любого раздела с чистой моделью */
  if(NAV.mode==='body'&&!NAV.lock&&!NAV.home&&NAV.cur&&NAV.cur.m==='body')NAV.mem=placeNow();
  SES.want=false;mv.want=false;if(quiz)quizStop();if(SES.on)sesSet(false);if(mv.on){mvQuiet();resetAll()}}
function goBody(fn,name){ready(()=>{const was=NAV.mode;if(was!=='body'||SES.on||mv.on||quiz){modeOff();NAV.mode='body';resetAll()}homeSet(false);sheetsOff();showPane(BODYP.includes(openPane)&&wide()?openPane:'body');fn()},name)}
function goSes(fn,name){ready(()=>{if(NAV.mode!=='ses'){modeOff();if(!SES.on)resetAll()}showPane('ses');if(SES.on)fn();else{NAV.sesDo=fn;sesSet(true)}},name)}
function goTab(t){if(t===NAV.mode&&!NAV.home){if(SHEETS.some(s=>!$(s).hidden)){sheetsOff();return}if(!wide()){if(t==='body')showPane(null);else showPane(openPane?null:t)}else if(t==='body')showPane('view');return}
  if(t===NAV.mode&&NAV.home&&loaded&&NAV.key0&&NAV.key0!=='home'){homeSet(false);return}
  if(t==='body')goBody(()=>{const m=NAV.mem;if(m){NAV.mem=null;placeGo(m,true)}else resetAll()},'Тело');
  else if(t==='ses')goSes(()=>{},'Сеанс');
  else if(t==='move')ready(()=>{modeOff();showPane('move');if(!NAV.first){NAV.first=1;moveSet(true);mv.play=false;mvUI();scnOpen()}else moveSet(true)},'Движение');
  else ready(()=>{modeOff();resetAll();showPane('quiz')},'Учёба')}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)goTab(b.dataset.p)});
$('tools').addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b)return;const t=b.dataset.t;showPane(openPane===t&&!wide()?null:t);if(t==='spread'&&openPane==='spread'&&spread===0&&loaded)setSpread(.25)});
$('spFast').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&loaded){setSpread(+b.dataset.v/100);if(+b.dataset.v>60)setView(0)}});
$('flip').addEventListener('click',()=>{const d=camera.position.clone().sub(controls.target),h=d.length(),a=Math.atan2(d.x,d.z)+Math.PI;flyTo(null,null,a,Math.acos(Math.max(-1,Math.min(1,d.y/h))));const k=Math.round(((a%(2*Math.PI)+2*Math.PI)%(2*Math.PI))/(Math.PI/2))%4;setView([0,2,1,3][k])});
$('mvMore').addEventListener('click',()=>{const o=$('mvInfo').classList.toggle('open');$('mvMore').setAttribute('aria-expanded',o);$('mvMore').textContent=o?'Свернуть':'Ещё'});
/* ---------- сторона тела: одна на весь атлас ---------- */
function sideChip(){const b=document.createElement('button');b.type='button';b.className='sd';b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7L3 11l4 4M3 11h13M17 9l4 4-4 4M21 13H8"/></svg>';b.append(RSD===2?'Правая сторона':'Левая сторона');b.setAttribute('aria-label',(RSD===2?'Сейчас правая':'Сейчас левая')+' сторона. Показать другую');
  b.addEventListener('click',()=>{RSD=3-RSD;NAV.lastSide=RSD;if(catCur)catApply(catCur.id);else if(REGIONS[region]){const s=regStep;goRegion(region);if(s>=0&&s!==regStep)regStepGo(s)}else if(regNow().i>0){const g=regNow();goRegion(g.i);if(g.s>=0&&g.s!==regStep)regStepGo(g.s)}});return b}
/* ---------- главный экран ---------- */
function homeSet(on){if(NAV.home===on&&$('home').hidden===!on)return;NAV.home=on;$('home').hidden=!on;$('bHome').setAttribute('aria-pressed',on);document.body.classList.toggle('hm',on);if(on){NAV.key0=NAV.pk;sheetsOff();homeFill();$('home').querySelector('.bd').scrollTop=0}else dirty=true}
$('bHome').addEventListener('click',()=>{if(NAV.home){if(loaded&&NAV.key0&&NAV.key0!=='home')homeSet(false)}else homeSet(true)});
$('hQ').addEventListener('click',()=>openFind(true));
$('hTasks').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const n=b.querySelector('b').textContent;
  ({area:()=>{if(wide())goBody(()=>showPane('view'),n);else ready(()=>openCat(true),n)},mus:()=>goSes(()=>{SES.mk=null;sesTool('mus')},n),pain:()=>goSes(()=>sesTool('pain'),n),hand:()=>goSes(()=>{SES.dz=false;sesTool('hand')},n),
    danger:()=>goSes(()=>{SES.dz=true;SES.dzCur=-1;sesTool('hand');flyTo(HOME,bodyDist())},n),cli:()=>goSes(()=>sesTool('cli'),n),move:()=>ready(()=>{if(NAV.mode!=='move'||!mv.on){modeOff();showPane('move');moveSet(true)}else showPane('move');NAV.first=1;mv.play=false;mvUI();scnOpen()},n),quiz:()=>goTab2('quiz')})[b.dataset.go]()});
const goTab2=t=>{if(NAV.mode===t&&loaded){homeSet(false);return}goTab(t)};
/* быстрые области: готовая область с шагами или вид каталога */
const FAST=[['Всё тело','r','Всё тело'],['Голова','r','Голова'],['Шея','c','hn_mneck'],['Плечо','r','Плечо'],['Лопатка и спина','c','bk_top'],['Поясница','c','bk_low'],['Грудь','r','Грудная клетка'],['Живот','r','Живот и таз'],['Пресс','r','Мышцы живота'],['Таз','c','pv_top'],['Ягодицы','c','ll_glut'],['Рука','c','ul_top'],['Предплечье','c','ul_fore'],['Кисть','r','Кисть'],['Нога','c','ll_top'],['Колено','r','Колено'],['Стопа','r','Стопа']];
const PRE=[['Скелет','bone'],['Суставы','bone conn'],['Мышцы','muscle bone'],['Фасции','fas muscle bone'],['Сосуды','art ven heart bone'],['Нервы','nerves brain bone','Нервы'],['Лимфа','lymph bone','Лимфа'],['Органы','heart resp dig uro endo bone'],['Мозг','brain','Мозг'],['Сердце','heart','Сердце'],['Глаз','sens','Глаз'],['Железы','endo','Железы']];
const regIdx=n=>REGIONS.findIndex(r=>r.name===n);
const goFast=f=>goBody(()=>{if(f[1]==='r')goRegion(Math.max(0,regIdx(f[2])));else catApply(f[2])},f[0]);
const goSys=p=>goBody(()=>{if(p[2])goRegion(regIdx(p[2]));else{resetAll();presetLayers(p)}},p[0]);
FAST.forEach(f=>['hFast','aFast'].forEach(id=>{btn($(id),f[0],()=>goFast(f)).dataset.k=f[1]+f[2]}));
PRE.forEach(p=>['hSys','aSys'].forEach(id=>{btn($(id),p[0],()=>goSys(p)).dataset.k=p[0]}));
[['Все слои',null],...PRE.filter(p=>!/Глаз|Железы/.test(p[0]))].forEach(p=>{const b=btn($('lPre'),p[0],()=>{if(loaded)presetLayers(p)});b.dataset.k=p[0]});
/* «показать только» – внутри той области, где человек сейчас находится */
function spaceNow(){const P=catCur,ri=regNow().i,R=REGIONS[ri];let f=null,n='',ref=null;
  if(NAV.sp&&focus===NAV.sp.f){f=NAV.sp.sf;n=NAV.sp.n;ref=NAV.sp.ref}
  else if(P){const b=P.box.clone().expandByScalar(.02),s=P.side,lim=/^(ul|ll)$/.test(P.reg)?P.reg:'';n=P.n;ref={cat:P.id};f=q=>q.layer.id==='skin'||(!s||q.side===s||q.side===0)&&(b.containsPoint(_v.fromArray(q.c))?!lim||catReg(q)===lim:q.layer.id==='bone'&&boneIn(q,b))}
  else if(ri>0&&R&&!R.body&&!R.glob){const near=rgNear(rgCen(R),(R.r||.2)*1.12),sd=rgSide(R.side&&!R.eye?RSD:R.side||0);n=R.name;ref={region:ri};f=q=>q.layer.id==='skin'||near(q)&&sd(q)}
  return{f,n,ref}}
function presetLayers(p){const L=p[1]?p[1].split(' '):LDEF,{f,n,ref}=spaceNow();
  isolated=false;xraySel=false;if(sel.size)select(-1);if(peel)setPeel(0);U.uDim.value=0;lymphFocus=false;U.uInfl.value=.0008;U.uInflN.value=.0003;ghostFn=null;
  LAYERS.forEach(l=>setLayer(l,L.includes(l.id)));
  if(f){const g=q=>f(q);focus=g;NAV.sp={f:g,sf:f,n,ref,p:p[0]};catClear();legendShow(null);markRegion(-1)}
  else{focus=null;NAV.sp=null;if(REGIONS[region]&&region>0){legendShow(null);markRegion(0)}NAV.reg=0;NAV.rf=null}
  paint();preMark()}
/* кость относится к виду и тогда, когда её середина лежит за рамкой, но заметная часть – внутри */
function boneIn(q,b){if(!q.loaded)return false;const B=partBB(parts.indexOf(q)),lo=[b.min.x,b.min.y,b.min.z],hi=[b.max.x,b.max.y,b.max.z];for(let k=0;k<3;k++){const o=Math.min(B[k+3],hi[k])-Math.max(B[k],lo[k]);if(o<(B[k+3]-B[k])*.3)return false}return true}
/* какие слои на самом деле есть в этом месте: проверяем точки поверхности, а не только центр структуры */
let POF=null;
function partOff(){if(POF)return POF;const o={};POF=new Uint32Array(parts.length);parts.forEach((p,i)=>{POF[i]=o[p.sysId]||0;o[p.sysId]=POF[i]+p.v});return POF}
function partPts(i,cb,st){const p=parts[i],me=meshes[p.sysId];if(!me)return;const a=me.geometry.attributes.position.array,o=partOff()[i];for(let j=0;j<p.v;j+=st||1){const k=(o+j)*3;if(cb(a[k]/65535*M.ext[0]+M.min[0],a[k+1]/65535*M.ext[1]+M.min[1],a[k+2]/65535*M.ext[2]+M.min[2]))return true}return false}
function partBB(i){const p=parts[i];if(p.bb)return p.bb;const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];partPts(i,(x,y,z)=>{if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(z<b[2])b[2]=z;if(x>b[3])b[3]=x;if(y>b[4])b[4]=y;if(z>b[5])b[5]=z});return p.bb=b}
const refReg=()=>{const s=spaceNow();return s.ref&&s.ref.region>0?REGIONS[s.ref.region]:null},eyeHere=()=>{const s=spaceNow(),R=refReg();return!!(R&&R.eye||s.ref&&/^hn_(meye|eyev)$/.test(s.ref.cat||'')||REGIONS[regNow().i]&&REGIONS[regNow().i].eye||sel.size&&primary>=0&&parts[primary].eo>0)};
let HERE={k:'',v:null};const isLobe=p=>p.lobe>0&&!/spinal|cauda|medulla|filum/i.test(p.en),ORGL=new Set(['heart','resp','dig','uro','endo','brain','sens']);
function hereNow(){const s=spaceNow(),R=refReg(),k=s.ref?JSON.stringify(s.ref)+RSD:'';if(!s.f)return null;if(HERE.k===k)return HERE.v;
  const v={L:new Set(),lobe:false,sx:false,lung:false},c=R?rgCen(R):null,P0=!R&&catBuild().find(x=>x.id===s.ref.cat),bx=P0?catMir(P0).box:new THREE.Box3(_v.clone().set(-9,-9,-9),_v.clone().set(9,9,9)),r2=R?Math.pow(R.r||.2,2):0;
  const limb=R?!!R.side&&!R.eye:!!P0&&/^(ul|ll)$/.test(P0.reg),head=R?/^(Голова|Глаз|Мозг)$/.test(R.name):!!P0&&P0.reg==='hn',sxOk=R?!R.side&&!head:!!P0&&/^(th|ab|pv)$/.test(P0.reg);
  parts.forEach((p,i)=>{if(!p.loaded||p.layer.id==='skin'||!s.f(p))return;if(ORGL.has(p.layer.id)&&(limb||p.layer.id==='sens'&&!head))return;if(v.L.has(p.layer.id)&&(!isLobe(p)||v.lobe)&&(!p.sx||v.sx)&&(p.layer.id!=='resp'||v.lung))return;
    /* орган считается «здесь», если в области лежит заметная его часть; длинным структурам (сосуды, нервы, мышцы) достаточно пройти через неё */
    let ins=0,all=0;const org=ORGL.has(p.layer.id);partPts(i,(x,y,z)=>{all++;const X=x-(c?c.x:0),Y=y-(c?c.y:0),Z=z-(c?c.z:0);if(c?X*X+Y*Y+Z*Z<(org?r2*.6:r2):bx.containsPoint(_v.set(x,y,z)))ins++;return!org&&ins>0},Math.max(1,p.v>>7));if(!ins||org&&ins<all*.5)return;
    v.L.add(p.layer.id);if(isLobe(p))v.lobe=true;if(p.layer.id==='resp'&&/lung/i.test(p.en))v.lung=true;if(p.sx&&sxOk)v.sx=true});
  v.L.add('skin');HERE={k,v};return v}
function preMark(){const on=LAYERS.filter(l=>l.on).map(l=>l.id),eq=L=>L.length===on.length&&L.every(x=>on.includes(x)),H=hereNow(),has=id=>!H||H.L.has(id),show=(e,v)=>{$(e).hidden=!v};
  $('lPre').querySelectorAll('button').forEach(b=>{const k=b.dataset.k,p=k==='Все слои'?LDEF:PRE.find(x=>x[0]===k)[1].split(' ');b.setAttribute('aria-pressed',eq(p));
    b.hidden=k==='Все слои'?false:k==='Мозг'?!!H&&!H.lobe:k==='Органы'?!p.some(x=>x!=='bone'&&has(x)):!has(p[0])});
  LAYERS.forEach(l=>{l.btn.hidden=!has(l.id)});
  const mus=has('muscle')||peel>0,sx=!H||H.sx||SEX===2;show('hPeel',mus);show('peel',mus);show('hSex',sx);$('sexSel').parentNode.hidden=!sx;
  show('tBlood',has('art')||has('ven')||bloodT);show('tLive',has('heart')||!H||H.lung||live);show('tLobes',(!H||H.lobe)&&layerById.brain.on)}
/* слой, включённый внутри области, добавляется к показанному здесь же, а не ко всему телу */
function layerHere(l){const s=spaceNow(),was=focus;if(!s.f||!was||mv.on||SES.on)return false;const on=!l.on;setLayer(l,on);isolated=false;
  if(on&&!parts.some(p=>p.loaded&&p.layer===l&&was(p))){const pt=placeText(),n0=NAV.sp&&focus===NAV.sp.f?NAV.sp.p:pt[1].split(' · ').slice(0,-1).join(' · '),f=s.f,g=q=>was(q)||q.layer===l&&f(q),o=NAV.sp&&was===NAV.sp.f?NAV.sp:null;focus=g;NAV.sp={f:g,sf:f,n:s.n,ref:s.ref,add:[...(o&&o.add||[]),l.id],b:o?o.b!==undefined?o.b:o.p:null,p:(n0||'Свой набор')+' + '+l.name.toLowerCase()}}
  else if(!on&&sel.size&&[...sel].some(i=>parts[i].layer===l))select(-1);
  paint();preMark();return true}
/* ---------- срез ---------- */
function clipRng(ax){if(!M)return[0,1];const lim=[M.min[ax],M.min[ax]+M.ext[ax]],iso=isolated&&sel.size>0,mov=shown>.02,s=spaceNow(),R=refReg();let a=1e9,b=-1e9;
  if(iso||s.f)for(let i=0;i<parts.length;i++){const p=parts[i];if(!p.loaded||p.layer.id==='skin'&&!iso||colData[i*4+3]<=100||!(p.layer.on||iso))continue;const q=partBB(i),d=mov?partPos(i).getComponent(ax)-p.c[ax]:0;if(q[ax]+d<a)a=q[ax]+d;if(q[ax+3]+d>b)b=q[ax+3]+d}
  if(b<=a){a=lim[0];b=lim[1]}
  if(!iso&&!mov&&s.f){let lo=-1e9,hi=1e9;if(R){const c=rgCen(R).getComponent(ax),r=(R.r||.2)*1.1;lo=c-r;hi=c+r}else if(s.ref&&s.ref.cat){const P=catBuild().find(x=>x.id===s.ref.cat),Q=P&&catMir(P);if(Q){lo=Q.box.min.getComponent(ax)-.01;hi=Q.box.max.getComponent(ax)+.01}}
    const A=Math.max(a,lo),B=Math.min(b,hi);if(B-A>.004){a=A;b=B}}
  return[a,b]}
/* первый срез – через середину области (сустав), а не через середину всего видимого */
function clipMid(ax){const g=clipRng(ax),R=refReg(),m=(g[0]+g[1])/2;if(!R||shown>.02||isolated&&sel.size)return m;const c=rgCen(R).getComponent(ax),w=(g[1]-g[0])*.15;return Math.max(g[0]+w,Math.min(g[1]-w,c))}
function clipBack(c){clipSign=c[1]||1;if(c[0]>=0)setClip(c[0],c[3]!=null?c[3]:M.min[c[0]]+M.ext[c[0]]*c[2]/100);else setClip(-1)}
/* выбор плоскости: убираем ближнюю к нам половину и, если разрез виден с ребра, поворачиваем модель к нему */
function clipGo(ax){if(ax<0){setClip(-1);return}const d=camera.position.clone().sub(controls.target),h=d.length();d.multiplyScalar(1/(h||1));const v=d.getComponent(ax);clipSign=ax===1?(v<-.35?-1:1):v<0?-1:1;if(ax!==clipAx)setClip(-1);setClip(ax);
  if(Math.abs(v)<.5){const az=Math.atan2(d.x,d.z);if(ax===1)flyTo(controls.target.clone(),h,az,v<-.35?2.2:.8);else if(ax===0)flyTo(controls.target.clone(),h,clipSign*(Math.cos(az)<0?2.1:1.05),Math.acos(Math.max(-1,Math.min(1,d.y))));else flyTo(controls.target.clone(),h,clipSign>0?.45:Math.PI-.45,Math.acos(Math.max(-1,Math.min(1,d.y))))}}
/* «Ракурс»: отмечаем сторону, с которой модель видна на самом деле */
function camMark(){const d=camera.position.clone().sub(controls.target),h=d.length()||1,az=Math.atan2(d.x,d.z),pol=Math.acos(Math.max(-1,Math.min(1,d.y/h)));$('views').querySelectorAll('button').forEach(b=>{const P=b.dataset.pol?+b.dataset.pol:null,a=+b.dataset.a,da=Math.abs(Math.atan2(Math.sin(az-a),Math.cos(az-a)));b.setAttribute('aria-pressed',P!=null?Math.abs(pol-P)<.3:da<.3&&Math.abs(pol-1.5708)<.5)})}
function clipMark(){$('clipEye').hidden=!eyeHere()}
/* ---------- мои виды: помнят область ---------- */
function viewNow(){const v=snapshot(),p=placeNow();v.nav={sd:p.sd,cat:p.cat,r:p.r,s:p.s,sp:p.sp?{ref:p.sp.ref,p:p.sp.p,add:p.sp.add,b:p.sp.b}:null};return v}
function viewGo(v){const n=v.nav;if(!n&&!(v.region>0)){focus=null;resetAll();applyView(v);return}
  if(NAV.cur&&NAV.key&&NAV.key!=='home')NAV.stack.push(Object.assign({k:NAV.key},NAV.cur));
  const sp=n&&n.sp,add=sp&&sp.add||null,w=Object.assign({},v,{hidden:(v.mver||1)===(M.ver||1)?v.hidden||[]:[],sex:v.sex||1});
  placeGo({m:'body',sd:n&&n.sd,cat:n&&(n.cat||add&&!sp.b&&sp.ref.cat)||null,r:n?n.r:v.region,s:n?n.s:-1,sp:add?(sp.b?{ref:sp.ref,p:sp.b}:null):sp,v:w,sel:[],pr:-1,gn:'',iso:false,xr:false});
  if(add){NAV.lock++;add.forEach(id=>{const l=layerById[id];if(!l)return;setLayer(l,false);layerHere(l);if(!v.layers.includes(id)){setLayer(l,false);paint()}});NAV.lock--;NAV.cur=placeNow();NAV.pk=NAV.key=placeKey();NAV.wk=''}
  if(openPane==='view')areaMark();if(openPane==='layers')preMark();navGuard()}
function areaMark(){const g=regNow(),k=catCur?'c'+catCur.id:NAV.sp&&focus===NAV.sp.f?(NAV.sp.ref.cat?'c'+NAV.sp.ref.cat:'r'+REGIONS[NAV.sp.ref.region].name):REGIONS[g.i]?'r'+REGIONS[g.i].name:'';$('aFast').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k))}
/* ---------- где я ---------- */
function regNow(){if(region>=0)return{i:region,s:regStep};return NAV.reg>0&&focus&&focus===NAV.rf?{i:NAV.reg,s:NAV.rs}:{i:0,s:-1}}
function mvTitle(){const sc=SCN[mv.sc];return mv.mode==='mus'?['От мышцы к движению','Отметьте мышцы на модели']:sc.kind==='free'?['Своя поза','Ползунки для каждого сустава']:[sc.n,sc.g]}
function placeText(){const m=NAV.mode;
  if(m==='ses'){const T=SES.tool;if(!SES.on)return['Сеанс','Готовлю модель…'];if(!T)return['Сеанс','Выберите, что нужно'];if(T==='mus')return SES.mk?[MK[SES.mk].n,'Сеанс › Мышца']:['Выберите мышцу','Сеанс › Мышца'];
    if(T==='hand')return SES.dz?[SES.dzCur>=0?DZ[SES.dzCur].n:'Опасные зоны','Сеанс › Под рукой']:[SES.col&&SES.zn?SES.zn.n:'Под рукой','Сеанс › Под рукой'];if(T==='pain')return['Где болит','Сеанс › Боль'];return[STEPN[SES.step]||'Клиент','Сеанс › Клиент · шаг '+(SES.step+1)+' из '+STEPN.length]}
  if(m==='move'){const t=mvTitle();return[t[0],'Движение › '+(mv.mode==='mus'||SCN[mv.sc].kind==='free'?'своё':t[1])]}
  if(m==='quiz')return tour?['Тур: '+tour.def.name,'Учёба']:quiz?[quiz.topic?quiz.topic.name:'Вопросы','Учёба › вопросы']:['Учёба','Выберите тему'];
  const n=$('count').textContent,cnt=/\d/.test(n)?n+' '+plural(+n,'структура','структуры','структур'):'';
  if(sel.size&&(xraySel||isolated)){const w=isolated?'показано отдельно':'видно сквозь тело',g=regNow();return[catCur?catCur.n:NAV.sp&&focus===NAV.sp.f?NAV.sp.n:g.i>0?REGIONS[g.i].name:'Всё тело',w]}
  if(catCur)return[catCur.n,CAT_REG.find(r=>r[0]===catCur.reg)[1]+' · '+cnt];
  if(NAV.sp&&focus===NAV.sp.f)return[NAV.sp.n,NAV.sp.p+' · '+cnt];
  const g=regNow(),R=REGIONS[g.i];if(R&&g.i>0)return[R.name,(R.steps&&R.steps[g.s]?R.steps[g.s].n+' · ':'')+cnt];
  const on=LAYERS.filter(l=>l.on).map(l=>l.id),p=PRE.find(x=>{const L=x[1].split(' ');return L.length===on.length&&L.every(q=>on.includes(q))});
  return[p?p[0]:'Всё тело',(p?'Всё тело · ':'')+cnt]}
function placeKey(){const m=NAV.mode;
  if(m==='ses')return'ses|'+(SES.on?(SES.tool||'')+'|'+(SES.tool==='mus'?SES.mk||'':SES.tool==='cli'?SES.step:SES.tool==='hand'?(SES.dz?'dz'+SES.dzCur:SES.col?'c':''):SES.tool==='pain'&&SES.S.marks.length?'m':''):'…');
  if(m==='move')return'move|'+(mv.mode==='mus'?'mus':mv.sc);if(m==='quiz')return'quiz|'+(quiz?1:0);
  const g=regNow();return'body|'+(catCur?'c'+catCur.id:NAV.sp&&focus===NAV.sp.f?'p'+NAV.sp.n+NAV.sp.p:'r'+g.i+'.'+g.s)+'|'+(sel.size?primary+'.'+sel.size:'')}
function placeNow(){const m=NAV.mode;
  if(m==='ses')return{m,tool:SES.tool,mk:SES.mk,sd:SES.sd,step:SES.step,dz:!!SES.dz,dc:SES.dzCur,ds:SES.dzSd,h:SES.col?SES.col.h:null};
  if(m==='move')return{m,sc:mv.sc,v:mv.v,mode:mv.mode,side:mv.side};if(m==='quiz')return{m};
  const g=regNow(),sp=NAV.sp&&focus===NAV.sp.f?Object.assign({},NAV.sp):null;
  return{m:'body',sd:RSD,cat:catCur?catCur.id:null,r:g.i,s:g.s,sp,v:snapshot(),sel:[...sel],pr:primary,gn:primary>=0?parts[primary].gname:'',iso:isolated,xr:xraySel}}
function placeGo(p,tab){NAV.lock++;try{homeSet(false);sheetsOff();
  if(p.m==='ses'){if(NAV.mode!=='ses'){modeOff();resetAll()}showPane('ses');const go=()=>{SES.dz=p.dz;SES.dzCur=p.dc;SES.dzSd=p.ds;SES.step=p.step;if(p.tool==='mus'&&p.mk)sesMus(p.mk,p.sd);else{if(p.tool==='mus')SES.mk=null;sesTool(p.tool);if(p.tool==='hand'&&p.dz&&p.dc>=0)sesDz(p.dc,p.ds);else if(p.tool==='hand'&&p.h&&!p.dz)sesHand(p.h)}};if(SES.on)go();else{NAV.sesDo=go;sesSet(true)}}
  else if(p.m==='move'){if(NAV.mode!=='move'){modeOff()}showPane('move');mv.side=p.side;mv.mode=p.mode;if(!mv.on){mv.sc=p.sc;mv.v=p.v;moveSet(true)}else{mvScene(p.sc);mv.v=p.v;mvRefresh();mvCam()}}
  else if(p.m==='quiz'){modeOff();resetAll();showPane('quiz')}
  else{if(NAV.mode!=='body'||SES.on||mv.on||quiz){modeOff();NAV.mode='body';resetAll()}showPane(wide()&&BODYP.includes(openPane)?openPane:'body');
    const R=p.sp?p.sp.ref:null;NAV.sp=null;if(p.sd)RSD=NAV.lastSide=p.sd;if(R&&R.cat||p.cat)catApply(R&&R.cat||p.cat);else if(R&&R.region>0||p.r>0){goRegion(R?R.region:p.r);if(!R&&p.s>=0&&p.s!==regStep)regStepGo(p.s)}else resetAll();
    if(p.sp){presetLayers([p.sp.p,(PRE.find(x=>x[0]===p.sp.p)||[])[1]]);if(p.sp.f){NAV.sp=Object.assign({},p.sp);focus=p.sp.f}}
    const v=p.v;if(v.sex!==SEX)sexSet(v.sex,true);LAYERS.forEach(l=>setLayer(l,v.layers.includes(l.id)));if(peel!==v.peel)setPeel(v.peel||0);hidden.clear();v.hidden.forEach(i=>hidden.add(i));
    clipBack(v.clip);if(v.spread>0||spread>0)setSpread(v.spread);
    sel.clear();p.sel.forEach(i=>sel.add(i));primary=p.sel.length?p.pr:-1;if(primary>=0)parts[primary].gname=p.gn;isolated=p.iso;xraySel=p.xr;showCard();
    const t=new THREE.Vector3().fromArray(v.tg),d=new THREE.Vector3().fromArray(v.cam).sub(t),h=d.length();flyTo(t,h,Math.atan2(d.x,d.z),Math.acos(Math.max(-1,Math.min(1,d.y/h))));paint()}}
  finally{NAV.lock--}NAV.cur=p;NAV.pk=placeKey();NAV.key=NAV.pk;NAV.wk='';if(openPane==='view')areaMark();if(openPane==='layers')preMark();if(openPane==='clip')clipMark();navSave(p)}
const SHT=[['find','Поиск','По всему атласу'],['scnSheet','Выберите движение','Движения, тесты, упражнения'],['catSheet','Выберите вид','Готовые виды с картинками']];
/* ---------- раз в кадр: следим, не сменилось ли место ---------- */
function navTick(now){if(!NAV.up)return;
  if(NAV.sesDo&&SES.on){const f=NAV.sesDo;NAV.sesDo=null;f()}
  if(NAV.lock)return;
  {const s=mv.on?mv.side:SES.on?SES.sd:sel.size===1&&primary>=0?parts[primary].side:0;if(s&&s!==NAV.lastSide){NAV.lastSide=s;if(NAV.mode!=='body'||region<=0&&!catCur)RSD=s}}
  if(legendKind==='steps'&&region<0&&regNow().i<=0)legendShow(null);
  if(region>=0&&loaded&&NAV.mode==='body'){NAV.reg=region;NAV.rs=regStep;NAV.rf=focus}
  const pk=loaded?placeKey():'load',key=NAV.home?'home':pk;
  if(key!==NAV.key){const old=NAV.cur,ok=NAV.key,a=ok.split('|'),b=pk.split('|');let push=!!old&&loaded&&ok!=='load';
    /* закрыли карточку или перевели касание на соседнюю структуру – это не новое место */
    if(push&&ok!=='home'&&key!=='home'&&a[0]==='body'&&b[0]==='body'&&(a[2]&&!b[2]||a[2]&&b[2]&&NAV.tap&&a[1]===b[1]))push=false;
    if(push&&ok.endsWith('…'))push=false;if(push&&key==='home'&&(!old||old.m==='home'))push=false;
    if(push&&a[0]==='quiz'&&b[0]==='quiz')push=false;
    if(push){const top=NAV.stack[NAV.stack.length-1];if(!(top&&top.k===ok))NAV.stack.push(Object.assign({k:ok},old));if(NAV.stack.length>40)NAV.stack.shift();navGuard()}
    NAV.key=key;NAV.pk=pk;NAV.cur=NAV.home?{m:'home'}:placeNow();NAV.t=now;NAV.tap=false;if(!NAV.home&&loaded&&$('scnSheet').hidden)navSave(NAV.cur);if(openPane==='view')areaMark();if(openPane==='layers')preMark();if(openPane==='clip')clipMark()}
  else if(now-NAV.t>300&&!anim&&!NAV.home&&loaded){NAV.t=now;NAV.cur=placeNow();NAV.tap=false}
  if(openPane==='cam'&&loaded&&!anim&&now-(NAV.cm||0)>250){NAV.cm=now;camMark()}
  /* шапка */
  const sh=SHT.find(x=>!$(x[0]).hidden),T=sh&&loaded&&!wide()?[sh[1],sh[2]]:!loaded&&!NAV.home?['Загрузка модели…','']:NAV.home?['Атлас тела',loaded?'Выберите задачу или найдите структуру':'Модель загружается, можно выбирать']:placeText(),wk=T.join('|');if(wk!==NAV.wk){NAV.wk=wk;$('wT').textContent=T[0];$('wS').textContent=T[1]}
  $('bBack').disabled=!NAV.stack.length&&!sheetOpen();
  /* что изменено на модели */
  const C=[];if(loaded&&!NAV.home&&NAV.mode==='body'&&!reel){let nh=0;hideHist.forEach(h=>nh+=h.ids.length);
    if(clipAx>=0)C.push(['clip','Срез',()=>setClip(-1)]);if(peel)C.push(['peel','Снято слоёв: '+peel,()=>setPeel(0)]);if(spread>.02)C.push(['spr','Раздвинуто '+Math.round(spread*100)+'%',()=>{setSpread(0);if(regNow().i===0&&!sel.size)flyTo(HOME,bodyDist(0),0)}]);
    if(nh)C.push(['hid','Скрыто: '+nh,hideUndo]);if(SEX===2)C.push(['sex','Женская анатомия',()=>sexSet(1)]);if(bloodT)C.push(['bld','Ток крови',()=>$('tBlood').click()]);if(live)C.push(['liv','Пульс и дыхание',()=>$('tLive').click()])}
  const ck=C.map(c=>c[1]).join('|');if(ck!==NAV.stk){NAV.stk=ck;const S=$('stat');S.textContent='';C.forEach(c=>{const b=document.createElement('button');b.type='button';b.append(c[1]);b.insertAdjacentHTML('beforeend',SVGX);b.setAttribute('aria-label',c[0]==='hid'?'Вернуть последнее скрытое':'Убрать: '+c[1]);if(c[0]==='hid')b.title='Вернуть последнее скрытое';b.addEventListener('click',c[2]);S.appendChild(b)});
    if(C.length>1){const b=document.createElement('button');b.type='button';b.className='all';b.textContent='Вернуть всё';b.addEventListener('click',()=>{C.forEach(c=>{if(c[0]!=='hid')c[2]()});if(hideHist.length)hideAllBack()});S.appendChild(b)}}}
$('legcap').addEventListener('click',()=>{$('legcap').classList.toggle('open');requestAnimationFrame(layoutFree)});
const sheetOpen=()=>SHEETS.find(s=>!$(s).hidden);
function navBack(){const s=sheetOpen();if(s){$(s).hidden=true;return true}
  if(!wide()&&NAV.mode==='body'&&!NAV.home&&BODYP.includes(openPane)){showPane(null);return true}
  while(NAV.stack.length){const p=NAV.stack.pop();if(p.k===NAV.key)continue;if(p.m==='home'){NAV.lock++;homeSet(true);NAV.lock--;NAV.key='home';NAV.cur={m:'home'}}else placeGo(p);return true}return false}
$('bBack').addEventListener('click',navBack);
/* системная кнопка «назад» (телефон, браузер) – только на сайте: внутри Claude страница живёт в чужом окне */
function navGuard(){if(window.top!==window||NAV.guard)return;try{history.pushState({atlas:1},'');NAV.guard=1}catch(e){}}
addEventListener('popstate',()=>{if(!NAV.guard)return;NAV.guard=0;if(navBack()&&(NAV.stack.length||sheetOpen()))navGuard()});
/* ---------- недавнее ---------- */
function recOf(p){if(p.m==='ses')return p.tool==='mus'&&p.mk?{k:'mus',v:p.mk,s:p.sd,t:MK[p.mk].n,d:'Как работать'}:null;
  if(p.m==='move')return p.mode==='mus'?null:{k:'scn',v:SCN[p.sc].id,s:p.side,t:SCN[p.sc].n,d:'Движение'};
  if(p.m!=='body')return null;if(p.sel&&p.sel.length===1&&p.pr>=0){const q=parts[p.pr];return{k:'part',v:q.en,s:q.side,t:q.ru||q.en,d:q.layer.name}}
  if(p.cat){const P=catBuild().find(x=>x.id===p.cat);return P?{k:'cat',v:p.cat,t:P.n,d:'Область'}:null}if(p.r>0)return{k:'reg',v:REGIONS[p.r].name,t:REGIONS[p.r].name,d:'Область'};return null}
function navSave(p){const r=recOf(p);if(!r)return;NAV.rec=[r,...NAV.rec.filter(x=>x&&!(x.k===r.k&&(x.v===r.v||x.t===r.t)))].slice(0,9);store('atlas.rec.v1',NAV.rec)}
function recGo(r){if(r.k==='mus')goSes(()=>sesMus(MK[r.v]?r.v:null,r.s||2),r.t);else if(r.k==='scn'){ready(()=>{const i=SCN.findIndex(s=>s.id===r.v);if(i<0)return;scnGo(i,r.s)},r.t)}
  else if(r.k==='part')goBody(()=>{const i=parts.findIndex(q=>q.en===r.v&&q.side===r.s&&q.loaded);if(i>=0)partGo(i)},r.t);else if(r.k==='cat')goBody(()=>catApply(r.v),r.t);else if(r.k==='reg')goBody(()=>goRegion(Math.max(0,regIdx(r.v))),r.t)}
function homeFill(){const L=NAV.rec.filter(r=>r&&r.t),a=L[0],H=$('hLast');H.textContent='';if(a){const b=document.createElement('button');b.type='button';b.innerHTML='<span><b></b><small></small></span>'+NI('<path d="M15 5l-7 7 7 7"/>');b.querySelector('b').textContent='Продолжить: '+a.t;b.querySelector('small').textContent=a.d;b.addEventListener('click',()=>recGo(a));H.appendChild(b)}
  const R=$('hRec');R.textContent='';if(L.length>1){const h=document.createElement('h3');h.className='sh3';h.textContent='Недавнее';const w=document.createElement('div');w.className='wrap';L.slice(1,9).forEach(r=>btn(w,r.t,()=>recGo(r)));R.append(h,w)}
  const S=SES.S,c=$('hTasks').querySelector('[data-go=cli] small'),on=S&&(S.name||S.marks.length||S.plan.length||Object.keys(S.ask).length);c.textContent=on?'Есть начатый сеанс'+(S.name?': '+S.name:''):'Опрос, план, до и после'}
/* ---------- карточка структуры: стороны и главные действия ---------- */
let PAIR=null;const pkOf=p=>p.sysId+'|'+p.en.replace(/\b(left|right)\b ?/ig,'');
function pairOf(i){if(!PAIR){PAIR=new Map();parts.forEach((p,j)=>{if(!p.side)return;const k=pkOf(p);if(!PAIR.has(k))PAIR.set(k,[[],[],[]]);PAIR.get(k)[p.side].push(j)})}const p=parts[i],g=p.side?PAIR.get(pkOf(p)):null;return g&&g[1].length&&g[2].length?g:null}
function regOfPart(p){if(!REGIONS.length)return-1;const c=p.c,x=Math.abs(c[0]),y=c[1];const near=(n)=>{const R=REGIONS[regIdx(n)],t=R.c?R.c():R.t();return Math.hypot(x-Math.abs(t.x),y-t.y,c[2]-t.z)<(R.r||.12)*1.25};for(const n of['Кисть','Стопа','Колено','Плечо'])if(near(n))return regIdx(n);const r=catReg(p);return r==='hn'&&y>1.5?regIdx('Голова'):r==='th'?regIdx('Грудная клетка'):r==='ab'||r==='pv'?regIdx('Живот и таз'):-1}
function cardExtra(p,multi){const S=$('cSide'),A=$('cMain');S.textContent='';A.textContent='';const g=pairOf(primary),ids=[...sel];
  if(g&&(!multi||ids.every(i=>g[1].includes(i)||g[2].includes(i)))){const w=document.createElement('div');w.className='sgm';const both=multi&&g[1].some(i=>sel.has(i))&&g[2].some(i=>sel.has(i));
    [['Справа',2],['Слева',1],['Обе',0]].forEach(([t,s])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',s===0?both:!both&&p.side===s);b.addEventListener('click',()=>{const x=xraySel,o=isolated;NAV.tap=true;if(s===0)selectSet([...g[1],...g[2]],g[2][0],parts[g[2][0]].ru||parts[g[2][0]].en);else if(g[s].length>1)selectSet(g[s],g[s][0],title(parts[g[s][0]]));else select(g[s][0],true);isolated=o;xraySel=x;NAV.lastSide=s||NAV.lastSide;showCard();paint()});w.appendChild(b)});S.appendChild(w)}
  const k=p.layer.id==='muscle'?keyOfPart(primary):p.host>=0&&p.links.length?keyOfPart(p.links[0]):null,sd=sideOf(p)||NAV.lastSide;
  if(k&&MK[k]){btn(A,'Как работать',()=>goSes(()=>sesMus(k,sd)),'pri');if(!mv.on){const sc=sceneFor(k);if(sc>=0)btn(A,'Движение',()=>scnGo(sc,sd))}if(REF[k])btn(A,'Куда отдаёт',()=>goSes(()=>{sesMus(k,sd);SES.ref=true;sesPaint();sesRender()}))}
  if(!mv.on&&!multi){const r=regOfPart(p);if(r>0&&r!==regNow().i&&!(k&&MK[k]))btn(A,'Область: '+REGIONS[r].name,()=>goBody(()=>goRegion(r)))}
  $('cMore').hidden=!$('cGrp').childElementCount&&$('bNrg').hidden}
/* ---------- выбор движения ---------- */
const SCG=[['Движения суставов',/^Азбука/],['Быт и работа',/^(Работа|Быт|Ноша|Сон|Профессии|Ходьба и бег|Поясница: быт)$/],['Упражнения',/^(Спорт|Тренировка|Растяжка|Поясница: упражнения)$/],['Тесты и осанка',/^(Тесты движения|Осанка|Плечи на разной|Клиент на столе)/],['По месту',/^(Шея|Дыхание|Таз и бедро|Колено|Голень и стопа|Предплечье и кисть|Справка)/]];
let scnF=-1;
function scnGo(i,sd){ready(()=>{if(NAV.mode!=='move'||!mv.on)modeOff();NAV.first=1;showPane('move');if(sd)mv.side=sd;mv.mode='act';if(!mv.on){mv.sc=i;moveSet(true)}mvScene(i)})}
function scnMode(m){ready(()=>{if(NAV.mode!=='move'||!mv.on){modeOff();showPane('move');moveSet(true)}showPane('move');NAV.first=1;if(m==='free'){mv.mode='act';mvScene(SCN.findIndex(s=>s.kind==='free'))}else{mv.mode='mus';mv.cmp=false;mv.play=false;if(SCN[mv.sc].kind)mv.sc=0;if(sel.size)select(-1);mvRefresh();mvCam()}})}
function scnRender(){const B=$('scnBody'),q=norm($('scnQ').value);B.textContent='';
  if(!q){const w=document.createElement('div');w.className='modes';[['Своя поза','Ползунки для каждого сустава','free'],['От мышцы','Отметить на модели – найти движение','mus']].forEach(m=>{const b=document.createElement('button');b.type='button';b.innerHTML='<b></b><small></small>';b.firstChild.textContent=m[0];b.lastChild.textContent=m[1];b.addEventListener('click',()=>scnMode(m[2]));w.appendChild(b)});w.style.gridTemplateColumns='1fr 1fr';B.appendChild(w);
    const f=document.createElement('div');f.className='wrap';f.style.marginTop='12px';[['Все',-1],...SCG.map((g,i)=>[g[0],i])].forEach(([t,i])=>btn(f,t,()=>{scnF=i;scnRender()}).setAttribute('aria-pressed',scnF===i));B.appendChild(f)}
  let n=0;SCG.forEach((G,gi)=>{if(!q&&scnF>=0&&scnF!==gi)return;const by=new Map();SCN.forEach((s,i)=>{if(s.kind==='free'||!G[1].test(s.g))return;if(q&&!hit(norm(s.n+' '+s.g+' '+(s.t||'')),q))return;if(!by.has(s.g))by.set(s.g,[]);by.get(s.g).push([s,i])});
    by.forEach((L,g)=>{const h=document.createElement('h3');h.className='sh3';h.textContent=g.replace(/^Азбука: /,'').replace(/^./,c=>c.toUpperCase());B.appendChild(h);const w=document.createElement('div');w.className='wrap';L.forEach(([s,i])=>{n++;btn(w,s.n,()=>scnGo(i)).setAttribute('aria-pressed',mv.on&&mv.sc===i&&mv.mode==='act')});B.appendChild(w)})});
  if(!n)B.insertAdjacentHTML('beforeend','<p class="cap">Такого движения нет. Попробуйте короче: «наклон», «присед», «плечо».</p>')}
function scnOpen(){sheetsOff('scnSheet');$('scnQ').value='';scnRender();$('scnSheet').hidden=false;$('scnBody').scrollTop=0}
$('mvPick').addEventListener('click',()=>ready(scnOpen));$('scnClose').addEventListener('click',()=>{$('scnSheet').hidden=true});$('scnQ').addEventListener('input',scnRender);
$('where').addEventListener('click',()=>{if(NAV.home||!loaded)return;const m=NAV.mode;if(m==='move')scnOpen();else if(m==='ses'){if(SES.on)sesTool(null)}else if(m==='body')showPane(openPane==='view'&&!wide()?null:'view')});
/* ---------- поиск по всему атласу ---------- */
const norm=t=>(t||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const STOPW=new Set(['в','во','на','и','с','со','у','к','по','от','где','как','что','при','мышца','мышцы']);
const stem=w=>w.length>4&&/[а-я]/.test(w)?w.replace(/(ами|ями|ого|его|ому|ему|ыми|ими|ая|яя|ое|ее|ые|ие|ый|ий|ой|ей|ую|юю|ах|ях|ам|ям|ов|ев|ом|ем|а|я|ы|и|у|ю|е|о|ь)$/,''):w;
/* каждое слово запроса должно начинать какое-нибудь слово названия (окончания не важны) */
function hit(t,q,any){const W=q.split(' ').filter(Boolean),K=W.filter(w=>!STOPW.has(w));const U=K.length?K:W,T=' '+t+' ';let s=0,c=0;for(const w of U){const k=stem(w);if(!T.includes(' '+k)){if(any)continue;return 0}c++;s+=T.includes(' '+w+' ')?3:T.includes(' '+w)?2.6:2.3}return c?s/U.length:0}
const KI={mus:'<path d="M3 12c3.500-6 14.500-6 18 0-3.500 6-14.500 6-18 0Z"/><path d="M6 12c3-2.700 9-2.700 12 0M6 12c3 2.700 9 2.700 12 0"/>',part:'<path d="M12 3.500l7.500 4.200v8.600L12 20.500l-7.500-4.200V7.700ZM4.500 7.700L12 12l7.500-4.300M12 12v8.500"/>',area:'<path d="M4 7.500L9 5l6 2.500L20 5v11.500L15 19l-6-2.500L4 19ZM9 5v11.500M15 7.500V19"/>',scn:'<circle cx="14.500" cy="4.500" r="2"/><path d="M13.500 8.500l-4 3.500 3.500 3-1 5.500M13.500 8.500l3 3.500h3M9.500 12L6 11M12.500 15.500L8 19.500"/>',pain:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/>',dz:'<path d="M12 4L2.800 19.500h18.400ZM12 10v4.500M12 17v.2"/>',act:'<path d="M5 12h14M13 6l6 6-6 6"/>'};
/* бытовые названия → то, что есть в атласе */
const SYN={trapU:'верхняя трапеция',rhom:'межлопаточная область',lev:'леватор',scm:'кивательная гскм',quad:'квадрицепс четырехглавая',bfem:'хамстринги бицепс бедра',pir:'грушевидная',tfl:'напрягатель тензор',glm:'ягодицы',ilps:'илиопсоас подвздошно поясничная',gas:'икры икроножная',sol:'камбаловидная икры'};
const ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
function vertQ(p){const m=/(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth) (cervical|thoracic|lumbar) vertebra/i.exec(p.en);if(/^Atlas$/.test(p.en))return' c1';if(/^Axis$/.test(p.en))return' c2';if(/brachial plexus/i.test(p.en)&&/roots/i.test(p.en))return' c5 c6 c7 c8 t1';if(/greater occipital/i.test(p.en))return' c2';if(!m)return'';const k=ORD.indexOf(m[1].toLowerCase());return m[2]==='cervical'?' c'+k+' с'+k:m[2]==='thoracic'?' t'+k+' th'+k:' l'+k}
let IDX=null;
function findBuild(){if(IDX)return IDX;const L=[],add=(k,t,s,q,w,go,acts)=>L.push({k,t,s,q:norm(t+' '+q),n:norm(t),w,go,acts});
  for(const k in MK){const m=MK[k];if(!m.opp&&(TECH[k]||mkParts(k,0).length))add('mus',m.n,'Мышца',((TECH[k]||{}).m||'')+' '+(SYN[k]||''),40,()=>goSes(()=>sesMus(k,NAV.lastSide)),[['На модели',()=>goBody(()=>{const ids=mkParts(k,m.both?0:NAV.lastSide);if(ids.length){xraySel=true;isolated=false;selectSet(ids,ids[0],m.n);xraySel=true;showCard();paint()}})]])}
  const S=new Map(),mk=new Set(L.map(x=>x.n));parts.forEach((p,i)=>{if(!p.loaded||p.host>=0)return;const k=p.layer.id+'|'+(p.ru||p.en);let g=S.get(k);if(!g){g={i,ids:[],p};S.set(k,g)}g.ids.push(i);if(p.side===2&&parts[g.i].side!==2)g.i=i});
  S.forEach(g=>{const p=g.p,sx=p.sx===2?' · женская анатомия':p.sx===1?' · мужская анатомия':'';add('part',p.ru||p.en,p.layer.name+(p.la?' · '+p.la:'')+sx,p.en.replace(/\b(left|right|of|the)\b/gi,'')+' '+p.la+vertQ(p),20-Math.min(8,(p.ru||p.en).length/9),()=>goBody(()=>partGo(partSide(g))))});
  groups.forEach((G,gi)=>{if(!G[1]||G[3].length<2)return;const t=gTitle(G);if(G[2]===1||S.has('x|'+t))return;const n=norm(G[1]);if(L.some(x=>x.k==='part'&&x.n===n)&&G[2]!==0)return;add('part',G[1],'Группа · '+G[3].length+' '+plural(G[3].length,'структура','структуры','структур'),G[0],14,()=>goBody(()=>{const k=G[3].find(i=>parts[i].loaded&&!(parts[i].sx&&parts[i].sx!==SEX));if(k!==undefined){selectGroup(gi,k);xraySel=true;showCard();paint()}}))});
  FAST.forEach(f=>add('area',f[0],'Область','',34,()=>goFast(f)));catBuild().forEach(P=>add('area',P.n,'Готовый вид · '+CAT_REG.find(r=>r[0]===P.reg)[1],'вид',24,()=>goBody(()=>catApply(P.id))));REGIONS.forEach((R,i)=>{if(R.steps)R.steps.forEach((s,j)=>add('area',R.name+': '+s.n.toLowerCase(),'Область','',22,()=>goBody(()=>{goRegion(i);regStepGo(j)})))});
  PRE.forEach(p=>add('area',p[0],'Одна система по всему телу','система',33,()=>goSys(p)));
  SCN.forEach((s,i)=>add('scn',s.n,(/^Тест/.test(s.g)?'Тест':'Движение')+' · '+s.g.replace(/^Азбука: /,''),(s.t||'')+' '+s.g,26,()=>s.kind==='free'?scnMode('free'):scnGo(i)));
  DZ.forEach((z,j)=>add('dz','Опасная зона: '+z.n.toLowerCase(),z.l===2?'Не давить':'Мягко и плоско',z.n+' нельзя давить осторожно',25,()=>goSes(()=>{SES.dz=true;sesTool('hand');sesDz(j,z.mid?0:NAV.lastSide)})));
  for(const id in ZN)add('pain','Болит: '+ZN[id][1].toLowerCase(),'Возможные мышцы и нервы','боль болит немеет онемение тянет '+ZN[id][1],28,()=>goSes(()=>painAt(id)));
  [['Опрос перед сеансом','Сеанс','анкета противопоказания клиент',()=>goSes(()=>{SES.step=0;sesTool('cli')})],['План сеанса','Сеанс','клиент',()=>goSes(()=>{SES.step=3;sesTool('cli')})],['Опасные зоны','Сеанс','нельзя давить',()=>goSes(()=>{SES.dz=true;SES.dzCur=-1;sesTool('hand')})],['Что под рукой','Сеанс','глубина слои',()=>goSes(()=>{SES.dz=false;sesTool('hand')})],
   ['Срез тела','Инструмент','разрез сечение',()=>goBody(()=>{showPane('clip');clipGo(1)})],['Раздвинуть модель','Инструмент','разобрать взрыв разложить',()=>goBody(()=>{showPane('spread');setSpread(.35)})],['Снять мышцы слоями','Инструмент','глубокие слои',()=>goBody(()=>{showPane('layers');setPeel(1)})],['Подписи на модели','Инструмент','названия',()=>goBody(()=>{if(!labelsOn)$('tLabels').click()})],['Женская анатомия','Инструмент','матка яичники молочная железа',()=>goBody(()=>sexSet(2))],['Разрез глаза','Инструмент','срез глазное яблоко хрусталик сетчатка',()=>goBody(()=>{showPane('clip');eyeCut();clipMark()})],['Ток крови','Инструмент','кровообращение',()=>goBody(()=>{if(!bloodT)$('tBlood').click()})],['Режим съёмки','Инструмент','видео рилс вращение',()=>$('bReel').click()],['Викторина: найти на модели','Учёба','тест вопросы экзамен',()=>goTab2('quiz')],['Тур: путь крови через сердце','Учёба','сердце кровообращение',()=>ready(()=>{modeOff();showPane('quiz');tourStart('heart')})],['Тур: путь света в глазу','Учёба','глаз зрение',()=>ready(()=>{modeOff();showPane('quiz');tourStart('eye')})]].forEach(a=>add('act',a[0],a[1],a[2],23,a[3]));
  return IDX=L}
const partSide=g=>{const w=g.ids.find(i=>parts[i].side===NAV.lastSide);return w!==undefined?w:g.i};
function partGo(i){const p=parts[i];if(p.sx&&p.sx!==SEX)sexSet(p.sx,true);NAV.tap=false;xraySel=true;isolated=false;select(i,true);xraySel=true;showCard();paint()}
function painAt(id){const z=zone(id,NAV.lastSide)||zone(id,1);if(!z||!z.H.length){sesTool('pain');return}const c=z.H.reduce((a,h)=>a.add(h.p),V3(0,0,0)).multiplyScalar(1/z.H.length);let h=z.H[0];z.H.forEach(q=>{if(q.p.distanceTo(c)<h.p.distanceTo(c))h=q});SES.tool='pain';sesMark(h);const m=SES.S.marks[SES.cur];if(m)sesFly(v3a(m.p),v3a(m.n),.34);sesT.classList.add('mini');sesT.querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t==='pain'));sesRender();sesB.scrollTop=0}
function openFind(o){if(!o){$('find').hidden=true;return}sheetsOff('find');$('find').hidden=false;$('q').value='';renderFound('');$('q').focus()}
function renderFound(q0){const ul=$('found');ul.textContent='';const q=norm(q0);
  const row=x=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className='fr';b.innerHTML=NI(KI[x.k])+'<b></b><small></small>';b.querySelector('b').textContent=x.t;b.querySelector('small').textContent=x.s;b.addEventListener('click',()=>{$('find').hidden=true;x.go()});li.appendChild(b);(x.acts||[]).forEach(a=>{const c=document.createElement('button');c.type='button';c.className='fa';c.textContent=a[0];c.addEventListener('click',()=>{$('find').hidden=true;a[1]()});li.appendChild(c)});ul.appendChild(li)};
  const say=t=>{const li=document.createElement('li');li.className='none';li.textContent=t;ul.appendChild(li)};
  if(!loaded){say('Модель ещё загружается. Поиск заработает через несколько секунд.');NAV.findWait=true;return}
  const L=findBuild();
  if(q.length<2){const R=NAV.rec.filter(r=>r&&r.t).slice(0,6);if(R.length)R.forEach(r=>row({k:r.k==='mus'?'mus':r.k==='scn'?'scn':r.k==='part'?'part':'area',t:r.t,s:'Недавнее · '+r.d,go:()=>recGo(r)}));say('Ищите мышцу, сустав, сосуд, движение, тест или место боли: «грушевидная», «присед», «болит плечо», «C5», «aorta».');return}
  const F=[];for(const x of L){const s=hit(x.q,q);if(s)F.push([s*10+x.w+(x.n===q?40:hit(x.n,q)*8+(x.n.startsWith(q)?5:0)),x])}if(F.length<6&&q.includes(' ')){const W=q.split(' ').filter(w=>w.length>3&&!STOPW.has(w)&&!/^(бол|нем|тян)/.test(w)).join(' ');if(W)for(const x of L){if(F.some(f=>f[1]===x))continue;const s=hit(x.q,W,true);if(s)F.push([s*4+x.w-60,x])}}F.sort((a,b)=>b[0]-a[0]);const seen=new Set();let n=0;for(const [,x] of F){const k=x.k+x.n;if(seen.has(k))continue;seen.add(k);row(x);if(++n>=50)break}
  if(!n)say('Ничего не нашлось. Попробуйте одно слово, часть слова или латинское название.')}
$('bFind').addEventListener('click',()=>openFind(true));$('bFindClose').addEventListener('click',()=>openFind(false));$('q').addEventListener('input',e=>renderFound(e.target.value));
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'){const b=$('found').querySelector('.fr');if(b){$('q').blur();b.click()}}else if(e.key==='Escape')openFind(false)});
/* ---------- запуск ---------- */
function navReady(){if(NAV.findWait&&!$('find').hidden){NAV.findWait=false;renderFound($('q').value)}const f=NAV.want;NAV.want=null;$('hWait').textContent='';if(f)f();sesLoad().catch(()=>{});setTimeout(()=>{try{findBuild()}catch(e){console.warn('find',e)}},1500)}
new ResizeObserver(()=>document.documentElement.style.setProperty('--tb',$('tabs').offsetHeight+'px')).observe($('tabs'));
NAV.up=true;NAV.cur={m:'home'};homeFill();$('home').hidden=false;document.body.classList.add('hm');$('bHome').setAttribute('aria-pressed',true);showPane(null);
let _w=wide();addEventListener('resize',()=>{phShow();const w=wide();if(w!==_w){_w=w;const h=NAV.home;if(w||openPane==='view')showPane(null);if(h!==NAV.home)homeSet(h)}});

/* ===== гониометр: углы суставов сняты с костей модели – так их мерил бы угломер; рядом средняя норма у здоровых взрослых ===== */
const GN_S=SRC.length;SRC.push(
 {t:'Soucie и соавт., 2011, Haemophilia 17(3):500–507. Объём движений в суставах у 674 здоровых людей 2–69 лет; справочные значения опубликованы Центрами по контролю заболеваний США.',u:'https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html',chk:'сверено по таблице справочных значений'},
 {t:'Департамент по делам ветеранов Австралии, руководство GARP, таблица 3.5.1. Средние объёмы движений в суставах и отделах позвоночника.',u:'https://clik.dva.gov.au/revocation-garp-4/medical-impairment/part-system-specific-assessment/chapter-3-impairment-spine-and-limbs/part-35-ranges-joint-movement/table-351-average-ranges-joint-movements',chk:'сверено по таблице'},
 {t:'J Sci Med Sport, 2017, 20(7):618–621. Выпад с опорой на стопу у 50 участников: наклон голени над стопой 44,9±5,5°.',u:'https://pubmed.ncbi.nlm.nih.gov/28108266/',chk:'сверено по резюме публикации; авторы не уточнены'},
 {t:'Sports Med Arthrosc Rehabil Ther Technol, 2012, 4:32, таблица 2. Принятые значения объёма движений плеча по данным Американской академии хирургов-ортопедов и других руководств.',u:'https://bmcsportsscimedrehabil.biomedcentral.com/articles/10.1186/1758-2555-4-32/tables/2',chk:'сверено по таблице публикации'},
 {t:'WikEM. Объём движений по суставам: таблица по учебнику Luttgens, Hamilton, 1997, Kinesiology: Scientific Basis of Human Motion.',u:'https://wikem.org/wiki/Joint_ROM_(Table)',chk:'сверено по таблице; сам учебник не сверялся'});
const S_CDC=GN_S,S_DVA=GN_S+1,S_WBL=GN_S+2,S_AAO=GN_S+3,S_WKM=GN_S+4,
 /* [движение, средняя норма в градусах, источник, область] */
 GN={nk_fl:['Шея: наклон вперёд',60,S_WKM,0,5],nk_ex:['Шея: наклон назад',75,S_WKM,0,5],nk_la:['Шея: наклон вбок',45,S_DVA,0,5],nk_ro:['Шея: поворот',80,S_DVA,0,5],
  tr_fl:['Позвоночник: сгибание',90,S_DVA,1,5],tr_ex:['Позвоночник: разгибание',30,S_DVA,1,5],tr_la:['Позвоночник: наклон вбок',30,S_DVA,1,5],tr_ro:['Позвоночник: поворот',30,S_DVA,1,5],
  sh_up:['Плечо: подъём руки',180,S_AAO,2,15],sh_ex:['Плечо: рука назад',60,S_AAO,2,15],el_fl:['Локоть: сгибание',150,S_DVA,2,5],fa_pr:['Предплечье: ладонью вниз',82,S_CDC,2,10],fa_su:['Предплечье: ладонью вверх',91,S_CDC,2,10],
  wr_fl:['Кисть: сгибание',70,S_DVA,2,5],wr_ex:['Кисть: разгибание',60,S_DVA,2,5],wr_ul:['Кисть: к мизинцу',30,S_DVA,2,5],wr_ra:['Кисть: к большому пальцу',20,S_DVA,2,5],
  hp_fl:['Бедро: сгибание',134,S_CDC,3,5],hp_ex:['Бедро: разгибание',30,S_DVA,3,5],hp_ab:['Бедро: отведение',40,S_DVA,3,5],hp_ad:['Бедро: приведение',20,S_DVA,3,5],kn_fl:['Колено: сгибание',150,S_DVA,3,5],
  an_df:['Стопа: на себя, без опоры',20,S_DVA,3,5],an_dw:['Стопа под весом: голень вперёд',45,S_WBL,3,5],an_pf:['Стопа: от себя',62,S_CDC,3,5]},
 GN_TOL=5,GN_SL={el:/^sh_/,fx:/^el_/,pr:/^fa_/,wf:/^wr_(fl|ex)/,wd:/^wr_(ul|ra)/,hip:/^hp_(fl|ex)/,hab:/^hp_(ab|ad)/,knee:/^kn_/,ank:/^an_/,nf:/^nk_(fl|ex)/,nt:/^nk_la/,ny:/^nk_ro/,fwd:/^tr_(fl|ex)/,lean:/^tr_la/,tw:/^tr_ro/};
function gnPts(S){const V=(x,y,z)=>new THREE.Vector3(x,y,z),A=a=>new THREE.Vector3(a[0],a[1],a[2]),fr=(o,py,pz)=>{const y=py.sub(o).normalize(),z=pz.sub(o);z.addScaledVector(y,-z.dot(y)).normalize();return[new THREE.Vector3().crossVectors(y,z),y,z]};
  const q={th:S?fr(trunkPt(V(0,1.25,0),S,9),trunkPt(V(0,1.45,0),S,9),trunkPt(V(0,1.25,.2),S,9)):fr(V(0,1.25,0),V(0,1.45,0),V(0,1.25,.2)),
    pv:S?fr(trunkPt(V(0,.9,0),S),trunkPt(V(0,.96,0),S),trunkPt(V(0,.9,.1),S)):fr(V(0,.9,0),V(0,.96,0),V(0,.9,.1)),
    hd:S?fr(neckPoint([0,1.6,0],S),neckPoint([0,1.68,0],S),neckPoint([0,1.6,.1],S)):fr(V(0,1.6,0),V(0,1.68,0),V(0,1.6,.1)),
    nk:S?neckPoint([0,1.5,-.02],S):V(0,1.5,-.02),lb:S?trunkPt(V(0,1.12,-.03),S):V(0,1.12,-.03),s:[]};
  for(const sd of[1,2]){const R=M.rig[sd],hl=[R.ank[0],M.min[1],R.ank[2]-.05],to=[R.ank[0],M.min[1],R.ank[2]+.15];
    q.s[sd]=S?{gh:posePoint(sd,3,R.gh,S),el:posePoint(sd,3,R.el,S),el2:trunkPt(A(R.el).applyMatrix4(S.bones[4+(sd===1?0:5)]),S,9),wu:trunkPt(A(R.wr).applyMatrix4(S.bones[4+(sd===1?0:5)]),S,9),wr:posePoint(sd,4,R.wr,S),hip:legPoint(sd,R.hip,S,true),kn:legPoint(sd,R.kn,S,true),kx:legPoint(sd,[R.kn[0]+.05,R.kn[1],R.kn[2]],S,true),kn2:legPoint(sd,R.kn,S),ank:legPoint(sd,R.ank,S),ax:legPoint(sd,[R.ank[0]+.05,R.ank[1],R.ank[2]],S),hl:legPoint(sd,hl,S,false,true),to:legPoint(sd,to,S,false,true)}
      :{gh:A(R.gh),el:A(R.el),el2:A(R.el),wu:A(R.wr),wr:A(R.wr),hip:A(R.hip),kn:A(R.kn),kx:V(R.kn[0]+.05,R.kn[1],R.kn[2]),kn2:A(R.kn),ank:A(R.ank),ax:V(R.ank[0]+.05,R.ank[1],R.ank[2]),hl:A(hl),to:A(to)}}
  return q}
function gnRaw(q){const D=180/Math.PI,cl=v=>Math.max(-1,Math.min(1,v)),/* угол между двумя направлениями в плоскости, перпендикулярной оси сустава */pj=(a,b,k)=>{const a1=a.clone().addScaledVector(k,-a.dot(k)),b1=b.clone().addScaledVector(k,-b.dot(k));return Math.atan2(new THREE.Vector3().crossVectors(a1,b1).dot(k),a1.dot(b1))*D},car=(A,B)=>[Math.atan2(A[2].dot(B[1]),A[1].dot(B[1]))*D,Math.asin(cl(A[0].dot(B[1])))*D,Math.atan2(A[0].dot(B[2]),A[0].dot(B[0]))*D],o={nk:car(q.th,q.hd),tr:car(q.pv,q.th),s:[]};
  for(const sd of[1,2]){const p=q.s[sd],out=M.rig[sd].gh[0]>0?1:-1,h=p.el.clone().sub(p.gh).normalize(),fa=p.wu.clone().sub(p.el2).normalize(),f=p.kn.clone().sub(p.hip).normalize(),t=p.ank.clone().sub(p.kn2).normalize(),u=p.to.clone().sub(p.hl).normalize();
    o.s[sd]={sh:Math.acos(cl(-h.dot(q.th[1])))*D,shp:Math.atan2(h.dot(q.th[2]),h.dot(q.th[0])*out)*D,el:Math.acos(cl(h.dot(fa)))*D,hf:Math.atan2(f.dot(q.pv[2]),-f.dot(q.pv[1]))*D,ha:Math.asin(cl(f.dot(q.pv[0])*out))*D,kn:pj(f,t,p.kx.clone().sub(p.kn).normalize()),an:-pj(t,u,p.ax.clone().sub(p.ank).normalize())}}
  return o}
let _gn0=null;
/* список углов: {k – движение, sd – сторона (0 – середина), v – угол, ref – средняя норма, over – больше нормы, pos – место сустава} */
function gonList(S){if(!_gn0)_gn0=gnRaw(gnPts(null));const q=gnPts(S),a=gnRaw(q),z=_gn0,L=[],flo=M.min[1],
    put=(k,sd,v,pos,r)=>{const g=GN[k];L.push({k,sd,n:g[0],v,ref:g[1],src:g[2],g:g[3],show:v>=g[4],over:v>g[1]+GN_TOL+.5,pos,r})},two=(v,kp,kn,sd,pos,r)=>put(v>=0?kp:kn,sd,Math.abs(v),pos,r);
  two(a.nk[0]-z.nk[0],'nk_fl','nk_ex',0,q.nk,.15);put('nk_la',0,Math.abs(a.nk[1]-z.nk[1]),q.nk,.15);put('nk_ro',0,Math.abs(a.nk[2]-z.nk[2]),q.nk,.15);
  two(a.tr[0]-z.tr[0],'tr_fl','tr_ex',0,q.lb,.22);put('tr_la',0,Math.abs(a.tr[1]-z.tr[1]),q.lb,.22);put('tr_ro',0,Math.abs(a.tr[2]-z.tr[2]),q.lb,.22);
  for(const sd of[1,2]){const p=q.s[sd],b=a.s[sd],c=z.s[sd],R=M.rig[sd],sx=sd===1?1:-1,back=b.shp<-30&&b.shp>-150&&b.sh>12&&b.sh<100;
    put(back?'sh_ex':'sh_up',sd,b.sh,p.gh,.17);put('el_fl',sd,Math.max(0,b.el-c.el),p.el,.14);
    if(S.pr){const pr=(sd===1?S.pr.x:S.pr.y)/D2R*sx-90;if(Math.abs(pr)<=90.5)two(pr,'fa_pr','fa_su',sd,p.wr.clone().lerp(p.el2,.3),.12)}
    if(S.hd&&S.hd[sd-1]){const hd=S.hd[sd-1];two(hd.x/D2R,'wr_fl','wr_ex',sd,p.wr,.11);two(-hd.y/D2R/(R.rad||1),'wr_ul','wr_ra',sd,p.wr,.11)}
    const fl=b.hf-c.hf;two(fl,'hp_fl','hp_ex',sd,p.hip,.18);if(Math.abs(fl)<40)two(b.ha-c.ha,'hp_ab','hp_ad',sd,p.hip,.18);
    put('kn_fl',sd,Math.max(0,b.kn-c.kn),p.kn,.15);
    /* стопа под весом: носок на полу либо подошва почти горизонтальна (ступенька, сиденье) и колено выше стопы */const df=b.an-c.an,w=(v)=>v.clone().applyMatrix4(S.root).y,yh=w(p.hl),yt=w(p.to),load=yt<flo+.035||(Math.abs(yt-yh)<.052&&w(p.kn2)>yh+.1);if(df>=0)put(load?'an_dw':'an_df',sd,df,p.ank,.14);else put('an_pf',sd,-df,p.ank,.14)}
  return L}
const gonio=S=>{const o={};for(const a of gonList(S||mv.st[0]))o[a.k+(a.sd?'|'+a.sd:'')]=+a.v.toFixed(1);return o},
  gnScope=sc=>sc.kind==='free'||!!sc.abc||/^te_/.test(sc.id);
/* подсветка на модели: кольцо на суставе, угол в котором больше средней нормы */
let _gnSp=null,_gnN=-1,_gnK='';
function gnMarks(S){const sc=SCN[mv.sc],on=!!(mv.on&&mv.mode==='act'&&!mv.gapsOn&&sc&&gnScope(sc));if(!_gnSp&&!on)return;
  if(!_gnSp){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.beginPath();g.arc(64,64,52,0,6.2832);g.fillStyle='rgba(255,176,32,.2)';g.fill();g.lineWidth=9;g.strokeStyle='#ffb020';g.stroke();
    const tex=new THREE.CanvasTexture(c);_gnSp=[];for(let i=0;i<12;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,depthWrite:false,transparent:true}));s.renderOrder=60;s.visible=false;propG.add(s);_gnSp.push(s)}}
  let n=0,key='';if(on){const seen=new Set();for(const a of gonList(S)){if(!a.over)continue;key+=a.k+a.sd+';';const id=a.k.slice(0,2)+a.sd;if(seen.has(id)||n>=_gnSp.length)continue;seen.add(id);const s=_gnSp[n++];s.visible=true;s.position.copy(a.pos);s.scale.set(a.r,a.r,1)}}
  for(let i=n;i<_gnSp.length;i++)_gnSp[i].visible=false;if(S===mv.st[0]&&key!==_gnK){_gnK=key;gonBtn()}}
function gonCap(){const C=$('legcap');if(!C)return;const o=C.querySelector('.gnc');if(o)o.remove();const sc=SCN[mv.sc];if(!(mv.on&&mv.mode==='act'&&sc&&gnScope(sc))||mv.cmp)return;const L=gonList(mv.st[0]).filter(a=>a.over);if(!L.length)return;
  const seen=new Set(),t=[];for(const a of L){if(seen.has(a.k))continue;seen.add(a.k);t.push(a.n.toLowerCase().replace(': ',' – ')+' '+Math.round(a.v)+'° при норме до '+a.ref+'°')}
  const s=document.createElement('span');s.className='gnc';s.style.color='#ffb020';s.textContent='Больше нормы: '+t.slice(0,2).join('; ')+(t.length>2?' и ещё '+(t.length-2):'')+'. ';const st=C.querySelector('strong');if(st)st.after(s);else C.prepend(s)}
function gonBtn(){gonCap();const b=$('mvGon');if(!b)return;const sc=SCN[mv.sc],on=mv.on&&mv.mode==='act'&&sc&&gnScope(sc),L=on?gonList(mv.st[0]).filter(a=>a.over):[],n=L.length;
  b.textContent=n?'Углы: '+n+' больше нормы':'Углы суставов';b.classList.toggle('x',!n);b.style.borderColor=n?'#ffb020':'';b.style.color=n?'#ffb020':'';
  if(sc&&sc.kind==='free')[...$('mvFree').querySelectorAll('input')].forEach(i=>{const r=GN_SL[i.dataset.k],v=i.parentNode.querySelector('b');if(v)v.style.color=r&&L.some(a=>r.test(a.k)&&(!a.sd||a.sd===mv.side||mv.free.both||mv.free.legs))?'#ffb020':''})}
const frFmt=(k,v)=>k==='fc'||k==='br'||k==='bb'?v+' %':k==='np'?''+v:(v<0?'−':'')+Math.abs(v)+'°';
function gonSheet(B,el,srcLine){const sc=SCN[mv.sc],S=mv.st[0],L=gonList(S).filter(a=>a.over||a.show),GR=['Шея','Позвоночник','Рука','Нога'],sdn=s=>s===1?'слева':s===2?'справа':'';$('mvSheetT').textContent='Углы суставов';
  el('p','cap','Углы сняты с костей модели в текущем положении – так, как их измеряют угломером: подъём руки – от отвеса корпуса, бедро – относительно таза, позвоночник – грудная клетка относительно таза (без тазобедренных суставов). Полоса – шкала от нуля; зелёная часть – до нормы с запасом на погрешность измерения, жёлтая – больше. Такое положение доступно не каждому, и само по себе это не нарушение.');
  if(sc.kind==='free')el('p','cap','В конструкторе углы руки точные: «подъём» – угол между плечевой костью и отвесом корпуса, «в сторону ↔ вперёд» – плоскость подъёма (0° – в сторону, 90° – вперёд). В покое рука модели висит с отведением 10°, поэтому до 30° подъёма положение плавно переходит от покоя к заданному. Подъём надплечья и движение лопатки сдвигают сустав, но руку не уводят.');
  if(!L.length)el('p','','Все суставы близко к исходному положению.');
  for(let g=0;g<4;g++){const rows=L.filter(a=>a.g===g);if(!rows.length)continue;el('h3','mvh',GR[g]);
    for(const a of rows){const p=el('p','');p.style.cssText='margin:6px 0 2px;display:flex;justify-content:space-between;gap:8px;align-items:baseline';const t=document.createElement('span');{const nm=a.n.replace(/^[^:]+: /,'');t.textContent=g>1?a.n.split(':')[0]+(a.sd?', '+sdn(a.sd):'')+': '+nm:nm[0].toUpperCase()+nm.slice(1)}const v=document.createElement('b');v.textContent=Math.round(a.v)+'°';if(a.over)v.style.color='#ffb020';
      const r=document.createElement('small');r.className='cap';r.textContent=' норма до '+a.ref+'° ['+a.src+']';const w=document.createElement('span');w.append(v,r);p.append(t,w);
      const mx=Math.max((a.ref+GN_TOL)*1.25,a.v*1.06),bar=el('div','');bar.style.cssText='position:relative;height:7px;border-radius:4px;margin:0 0 8px;background:linear-gradient(90deg,#3fa66a 0 '+((a.ref+GN_TOL)/mx*100).toFixed(1)+'%,#b9862a '+((a.ref+GN_TOL)/mx*100).toFixed(1)+'% 100%)';
      const m=document.createElement('i');m.style.cssText='position:absolute;top:-3px;width:3px;height:13px;border-radius:2px;background:var(--text);left:calc('+(Math.min(a.v,mx)/mx*100).toFixed(1)+'% - 1px)';bar.appendChild(m)}}
  el('p','cap','Норма здесь – справочная величина для здоровых взрослых; там, где источники расходятся, взята большая. Поворот предплечья, сгибание бедра, стопа от себя – по измерениям у здоровых людей 20–44 лет, большее из средних значений у мужчин и женщин ['+S_CDC+']; подъём руки и рука назад ['+S_AAO+']; наклон шеи вперёд и назад ['+S_WKM+']; стопа под весом тела – наклон голени в выпаде ['+S_WBL+']; остальное – по справочной таблице ['+S_DVA+']. Кольцо на модели появляется, когда угол больше нормы более чем на '+GN_TOL+'° – это погрешность самого измерения угломером'+(gnScope(sc)?'':' (кольца показываются в конструкторе позы, азбуке движений и тестах)')+'. Отведение и приведение бедра сравниваются с нормой только при почти прямом бедре. Вращение плеча и бедра вокруг оси кости не оценивается: в сложных положениях его нельзя честно сравнить с нормой, снятой в одном стандартном положении.');
  srcLine([S_CDC,S_DVA,S_WBL,S_AAO,S_WKM])}
/* источники второй очереди биомеханики: колено, стопа, позвоночник, дыхание, шаг */
const S_V22=SRC.length;SRC.push(
 {t:'Johal, Williams, Wragg, Hunt, Gedroyc, 2005, J Biomech 38(2):269–276. Движение бедра по голени в живом колене: МРТ под нагрузкой и без неё.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Johal+Williams+Wragg+Hunt+Gedroyc+tibio-femoral+movement+living+knee',chk:'сверено по резюме публикации'},
 {t:'Sheehan, 2010, J Foot Ankle Res 3:13. Оси голеностопного и подтаранного суставов у живого человека; сводка прежних измерений осей.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2912255/',chk:'сверено по тексту публикации'},
 {t:'McPoil и соавт., 2008, J Foot Ankle Res 1:3. Изменение высоты свода стопы при переходе от положения сидя к стойке.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2553777/',chk:'сверено по тексту публикации'},
 {t:'Ishii и соавт., 2006, Spine 31(2):155–160. Шейный отдел при наклоне головы вбок: МРТ у 12 здоровых добровольцев, движение каждого сегмента.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Ishii+kinematics+cervical+spine+lateral+bending+in+vivo+three-dimensional+analysis',chk:'сверено по резюме публикации'},
 {t:'Ishii и соавт., 2004, Spine (две работы). Верхний и нижний шейный отдел при повороте головы: МРТ у здоровых добровольцев.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Ishii+kinematics+cervical+spine+rotation+in+vivo+three-dimensional+analysis+2004',chk:'сверено по резюме публикаций'},
 {t:'Shin и соавт., 2013, Eur Spine J 22(12):2671–2677. Поворот корпуса стоя: движение поясничных сегментов у 8 здоровых взрослых.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3843802/',chk:'сверено по тексту публикации'},
 {t:'Pearcy, Tibrewal, 1984, Spine 9(6):582–587. Поворот и наклон вбок в поясничном отделе: трёхмерная рентгенография.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Pearcy+Tibrewal+axial+rotation+lateral+bending+normal+lumbar+spine',chk:'сверено по резюме публикации'},
 {t:'Panjabi и соавт., 1989, Spine. Сопряжённые движения поясничных сегментов: опыт на препаратах.',u:'https://pubmed.ncbi.nlm.nih.gov/2781406/',chk:'сверено по резюме публикации'},
 {t:'Fujimori и соавт., 2014, Spine J 14(9). Грудной отдел при наклоне корпуса вбок: компьютерная томография у 15 здоровых мужчин.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Fujimori+kinematics+thoracic+spine+trunk+lateral+bending+in+vivo+three-dimensional',chk:'сверено по резюме публикации'},
 {t:'Esola, McClure, Fitzgerald, Siegler, 1996, Spine 21(1):71–78. Поясница и тазобедренные суставы в наклоне вперёд.',u:'https://pubmed.ncbi.nlm.nih.gov/?term=Esola+McClure+Fitzgerald+Siegler+lumbar+spine+hip+motion+forward+bending',chk:'сверено по резюме публикации'},
 {t:'Wilson и соавт., 2001, J Physiol 530(2):319–330. Движение рёбер от спокойного выдоха до полного вдоха: компьютерная томография у 5 здоровых людей.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2278403/',chk:'сверено по тексту публикации'},
 {t:'Boussuges и соавт., 2021, ERJ Open Res 7(1):00714-2020. Ход диафрагмы по ультразвуку у 410 здоровых взрослых.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7983192/',chk:'сверено по тексту публикации'},
 {t:'Gil-Agudo и соавт., 2011, J Neuroeng Rehabil 8:7. Таз и ноги при ходьбе: группа сравнения из 20 здоровых взрослых.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC3040131/',chk:'сверено по тексту публикации'},
 {t:'J Neuroeng Rehabil, 2010, 7:9. Движение грудной клетки относительно таза при ходьбе у 20 взрослых.',u:'https://pmc.ncbi.nlm.nih.gov/articles/PMC2843703/',chk:'сверено по тексту публикации; авторы не уточнены'},
 {t:'Udochkina, Vorontsova, Mazin и соавт., 2018, Neurosci Behav Physiol 48:903–907. Мах рук при ходьбе у 10 мужчин.',u:'https://link.springer.com/search?query=Udochkina+Vorontsova+Mazin+arm+swing+walking',chk:'сверено по резюме публикации'});
{const S_JOH=S_V22,S_SHE=S_V22+1,S_MCP=S_V22+2,S_I06=S_V22+3,S_I04=S_V22+4,S_SHI=S_V22+5,S_PEA=S_V22+6,S_PAN=S_V22+7,S_F14=S_V22+8,S_ESO=S_V22+9,S_WIL=S_V22+10,S_BOU=S_V22+11,S_GIL=S_V22+12,S_TRK=S_V22+13,S_UDO=S_V22+14;
 if(SRC[S_RHY+3])SRC[S_RHY+3].chk='сверено по резюме публикации';
 const add=(ids,src,txt)=>SCN.forEach(sc=>{if(ids.includes(sc.id)){sc.src=[...new Set([...(sc.src||[]),...src])].sort((a,b)=>a-b);sc.lim=(sc.lim||'')+txt}});
 add(['a_kflex','a_kext','k_squat','k_deep'],[S_JOH],' При сгибании колена голень поворачивается внутрь относительно бедра, а наружный мыщелок бедра откатывается по ней назад; в конце разгибания голень доворачивается наружу и колено «замыкается». По МРТ под нагрузкой к 120° сгибания поворот – около 20°, наружный мыщелок уходит назад на 22 мм, внутренний почти не смещается ['+S_JOH+']. На модели поворот виден, когда стопа свободна; у стопы на опоре показан только откат бедра.');
 add(['a_flex','a_abd'],[S_RHY],' Ключица при подъёме руки ещё и поворачивается вокруг своей оси верхним краем назад – к 120° подъёма примерно на 30° ['+S_RHY+']; на модели поворачивается кость, начала мышц на ней идут за ней, а кожа и подкожная мышца шеи приподнимаются вместе с изгибом ключицы. Угол подъёма в азбуке точный: 150° – это 150° между плечевой костью и отвесом корпуса.');
 add(['a_shrug','a_retr','a_prot'],[],' Рука при этом остаётся висеть вдоль корпуса: поднимается и смещается сустав, а не рука.');
 add(['a_adf','a_apf'],[S_SHE],' Ось голеностопного сустава идёт через лодыжки: наружный её конец лежит ниже и позади внутреннего, ось стоит примерно под 82° к голени (по сводке измерений ['+S_SHE+']); ось подтаранного сустава – около 41° вверх от подошвы и 23° внутрь от оси стопы (классические измерения Isman и Inman, 1969). Свободная стопа на модели движется вокруг этих осей, поэтому подошва при сгибании слегка поворачивается.');
 add(['f_stand','f_raise','f_heels'],[S_MCP],' Свод стопы под весом тела опускается: ладьевидная кость – в среднем на 7 мм, по разным работам на 6–9 мм ['+S_MCP+']; на модели внутренний край стопы опускается по доле веса на этой ноге.');
 add(['a_nside'],[S_I06],' Нижние шейные позвонки не умеют наклоняться вбок отдельно: наклон идёт вместе с поворотом в ту же сторону (на модели 2–3,5° в сегменте). Чтобы лицо осталось прямо, первый шейный позвонок поворачивается на втором в обратную сторону – на модели на 14° при наклоне 25°; в измерениях при предельном наклоне – 17° ['+S_I06+'].');
 add(['a_nrot'],[S_I04],' Больше половины поворота головы даёт сустав между первым и вторым шейными позвонками – в измерениях 36° в одну сторону; нижние шейные позвонки при этом слегка наклоняются в сторону поворота, а два верхних сустава – в обратную, примерно на 4° каждый ['+S_I04+'].');
 add(['a_tside'],[S_PEA,S_PAN,S_F14],' Наклон вбок идёт вместе с небольшим поворотом позвонков: верхние поясничные поворачиваются в противоположную сторону ['+S_PEA+'], ['+S_PAN+'], пояснично-крестцовый сустав – в сторону наклона ['+S_PEA+'], грудные – в сторону наклона, в сумме около 6° при наклоне грудного отдела на 16° ['+S_F14+']. Плечи при этом остаются во фронтальной плоскости.');
 add(['a_trot','te_rot'],[S_SHI,S_RHY+2,S_RHY+3,S_DVA],' При повороте стоя верхние поясничные сегменты наклоняются в противоположную сторону, нижние (L4–L5 и L5–S1) – в сторону поворота ['+S_SHI+']. Размах поворота на модели – от таза до первого грудного позвонка: сумма измеренных поворотов сегментов грудного отдела – 24,9±4,9° ['+(S_RHY+3)+'], поясничного – около 7° ['+(S_RHY+2)+'], справочная норма – 30° ['+S_DVA+'].');
 add(['te_bend','a_tflex','a_hinge'],[S_ESO],' В свободном наклоне вперёд поясница сгибается первой: на первых 30° наклона она даёт почти вдвое больше тазобедренных суставов, с 60° до 90° – в два с половиной раза меньше; на полный наклон в среднем 111° приходится 42° поясницы и 69° тазобедренных суставов ['+S_ESO+'].');
 add(['b_breath','b_cough','a_brc','a_brb','a_bro'],[S_WIL,S_BOU],' Рёбра на полном вдохе стоят так, как на компьютерной томографии у здоровых людей: от спокойного выдоха до полного вдоха второе ребро поворачивается вверх на 14° и в сторону на 14°, девятое – на 6° и 6° ['+S_WIL+']; грудина на модели поднимается на 36 мм и выходит вперёд на 15 мм. Купол диафрагмы опускается на 1,7–1,9 см при спокойном вдохе и на 5,4–6,6 см при глубоком ['+S_BOU+'].');
 add(['g_walk','g_run'],[S_GIL,S_TRK,S_UDO],' Таз при ходьбе поворачивается вокруг вертикали примерно на 4,6° в каждую сторону и наклоняется во фронтальной плоскости примерно на 4° ['+S_GIL+']; грудная клетка поворачивается навстречу тазу – относительно таза размах около 14°, относительно пола – 7° ['+S_TRK+']; рука идёт вперёд вместе с противоположной ногой, размах маха – около 25° ['+S_UDO+'].')}
window.__atlas={gonio,gonList,GN,NAV,zoneDec,sesDecals,skinData,SES,sesSet,sesTool,sesTap,sesHand,sesMus,sesDz,sesStep,sesPaint,sesRender,columnAt,musSpot,zone,dzone,zoneAt,ZN,DZ,TECH,REF,NRV,ASK,MGR,sceneFor,painVers,cliOpen,cliClose,showPane,sesTab,skinRay,get M(){return M},vcap:()=>VCAP&&VCAP.t,vcapOn:v=>{if(VCAP){VCAP.off=!v}},vcapDump:()=>{const o={};for(const id of FLD_SYS){const m=meshes[id];if(m&&m.geometry.attributes.fz){const a=m.geometry.attributes.fz.array;let b='';for(let i=0;i<a.length;i+=8192)b+=String.fromCharCode.apply(null,a.subarray(i,i+8192));o[id]=btoa(b)}}return o},mvApply:k=>mvApply(k),get parts0(){return parts},catBuild:()=>catBuild().map(P=>P.id+':'+P.ids.length),catApply:id=>{catApply(id);snap()},catIds:()=>catBuild().map(P=>P.id),sk2Rebuild:it=>{SK2IT=it;SK2=null;sk2Build();dirty=true},layers:ids=>{LAYERS.forEach(l=>setLayer(l,ids.includes(l.id)));focus=null;paint()},fly:(t,d,az,pol)=>{flyTo(new THREE.Vector3(t[0],t[1],t[2]),d,az,pol);snap()},ghost:on=>{ghostFn=on&&catCur?catCur.gf:null;paint()},setSk2:v=>{U.uSk2.value=v?1:0;dirty=true},get meshes(){return meshes},get U(){return U},setSUV:v=>{SUV=v},select,selectSet,applyPose,asPose,tePts,teSide,FPRE,freePreset,posePoint,FR_Z,oArmRoles,oMode,mkParts,moveNote,stOver,stAt,strCol,freeComp,freeModel,freePoseOf,FMV,mvRefresh,mvColSet,workPose,palmProp,gripProp,palmFrame,aimHand,thighSpot,pronPt,geoList,mvRank,skinPoint,hipX,jointLoads,bodySegs,statSet,flyTo,trunkPt,mvState,poseAt,lvEnd,phaseAt,MK,THREE,SCN,handPt,freeLevels,clientText,mvSheet,lenRatio,skinPoint,posePoint,neckPoint,legPoint,mvScene,props,setPose,restPose,partPos,mv,moveSet,parts:()=>parts,meshes,camera,controls,renderer,pickPass,pick,hidden,paint,LAYERS,setLayer,stage,U};
})();
