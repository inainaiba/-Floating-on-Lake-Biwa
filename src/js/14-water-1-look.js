/* ---------- 水②：水面の色と反射（波の法線・水の色・空と日と月の照り返し）。続きは 14-water-2-blend.js ---------- */
// 水深テクスチャ（浅い所の色に使う）
const dtex = new Uint8Array(GW * GH * 4);
for (let i = 0; i < GW * GH; i++) {
  const v = Math.min(255, depthG[i] * 6);
  dtex[i * 4] = v;
  dtex[i * 4 + 3] = 255;
}
const depthTex = new THREE.DataTexture(dtex, GW, GH);
depthTex.magFilter = depthTex.minFilter = THREE.LinearFilter;
depthTex.needsUpdate = true;

const waterU = {
  uT: { value: 0 },
  uW: { value: Array.from({ length: NW }, () => new THREE.Vector4()) },
  uA: { value: Array.from({ length: NW }, () => new THREE.Vector2()) },
  uSky: { value: new THREE.Color() },
  uTop: skyU.uTop, // 映る空の色は、空のドームと同じ式・同じ値で（skyC）
  uHor: skyU.uHor,
  uSunD: skyU.uSunD,
  uDark: skyU.uDark,
  uTw: skyU.uTw,
  uHzS: skyU.uHzS,
  uDeep: { value: new THREE.Color(PALETTE.waterDeep) },
  uShal: { value: new THREE.Color(PALETTE.waterShallow) },
  uSun: { value: new THREE.Vector3() },
  uSunC: { value: new THREE.Color() },
  uDepth: { value: depthTex },
  uShT: { value: null }, // 水際の深さの絵と、その範囲（16-terrain-5-shore.js が入れる）
  uShB: { value: new THREE.Vector3() },
  ...NZ_U,
  uReedC: { value: new THREE.DataTexture(new Uint8Array(4), 1, 1) }, // ヨシ原の近さ（43e-reed-near.js が作る。水が澄んで見える）
  uBox: {
    value: new THREE.Vector4(minX * S, minY * S, (maxX - minX) * S + CELL * S, (maxY - minY) * S + CELL * S),
  },
  uFogC: { value: new THREE.Color() },
  uFog: { value: new THREE.Vector2(800, 5000) },
  uFoam: { value: 0 },
  uT2: { value: 0 },
  uHouse: { value: new THREE.Vector3(0, 0, 8) },
  uHV: { value: new THREE.Vector3(1, 0, 0) }, // 建物の進む向き x, z と速さ（0〜1）。八の字の航跡に使う
  uHW: { value: new THREE.Vector4(0, 0, 8, 0) }, // 漂う水上建築（カメラに近い1つ）：位置 x, z・大きさ・航跡の強さ（44c-halls-*.js）
  uHD: { value: new THREE.Vector2(1, 0) }, // その進む向き
  uWd: { value: new THREE.Vector2(1, 0) }, // 波の進む向き（風にゆっくり従う。14-water-0-waves.js の WV）
  uWO: { value: new THREE.Vector2() }, // 向きが変わった分の、模様の位置の補い
  uWs: { value: 3 }, // 風の速さ（m/s）
  uWA: { value: WVF.A }, // さざ波の絵（長い波・短い波）
  uWB: { value: WVF.B },
  uRefl: { value: null },
  uRfS: { value: new THREE.Vector4(1, 1, 1, 1) }, // 映り込みの画像のうち、使っている範囲（52a-post.js の fitRT）
  uRfP: { value: 256 }, // 映り込みの画像の高さ（画素）
  uTM: { value: new THREE.Matrix4() },
  uWy: { value: 0 },
  uRfT: { value: new THREE.Vector2() }, // 前のコマの映り込みを使い回すコマで、岸や山までの見立ての距離（描きたてのコマは 0）と、描いてから視点の動いた距離
  uCalm: { value: 1 },
  uSD: { value: 0 },
  uMist: { value: 0 },
  uGap: { value: 0 },
  uLowSun: { value: 0 },
  uSV: { value: new THREE.Vector4(1, 1, 1, 1) }, // 太陽（夜は月）が山に隠れずに見えるか：カメラから太陽の方へ4か所（14-water-4-ridge.js）
  uSVd: { value: new THREE.Vector2(1, 0) },
  uMp2: { value: 0.5 },
  uCSh: { value: 1 },
  uCl: { value: 0 },
  uMoonD: { value: new THREE.Vector3(0, 1, 0) },
  uMnt: { value: 0 }, // 夜の暗さ（日が沈んでから 0→1）：月の照り返し・灯りの映り込み・星や茜の照り返しなど、夜の水面の判定に使う（uSun は影のために高さを 0.05 より下げないので、夜の判定には使えない）
  uLead: { value: 0 },
  uBr: { value: new THREE.Vector4(0, 0, 0, 0) }, // びわ湖の深呼吸：始まる所 x, z・始まってからの秒・強さ（43w-lake-breath.js）
  uTr: { value: Array.from({ length: 40 }, () => new THREE.Vector4(0, 0, 99, 0)) },
  uTrB: { value: new THREE.Vector3() }, // 残っている航跡の輪をすべて囲む円（中心 x, z・半径。0 は輪なし）。この外の画素は、輪の計算をしない
  uHL: { value: new THREE.Vector4() },
  uHLc: { value: new THREE.Vector3() },
  uFW: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
  uFWc: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) },
  uMouth: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) },
  uRainR: { value: 0 },
  uMurk: { value: 0 },
};
/* 水面の描画（フラグメント）：処理の順に区切った部品。上から順に一つの main の中でつながる。
   どの部品も前の部品で作った値（V, dc, N, body, skyR, foam, c など）を使うので、順番は入れ替えない。 */
const BREATH_SPEED = 900; // 深呼吸の光が広がる速さ（作品の単位／秒）
const W_FS_HEAD = `uniform vec3 uSky,uDeep,uShal,uSun,uSunC,uFogC;
uniform sampler2D uDepth,uShT;uniform vec3 uShB;
uniform sampler2D uReedC;
uniform vec4 uBox;
uniform vec2 uFog;
uniform float uMurk;
uniform float uFoam;
uniform vec4 uMouth[16];
uniform vec4 uFW[8];
uniform vec3 uFWc[8];
uniform vec4 uHL;
uniform vec3 uHLc;
uniform float uRainR;
uniform float uT2;
uniform vec3 uHouse;
uniform vec3 uHV;
uniform vec4 uHW;uniform vec2 uHD;
float WKE; // 八の字の航跡の波頭の明るさ（下の合成で使う）
uniform vec2 uWd,uWO;uniform float uWs;uniform sampler2D uWA,uWB;
uniform sampler2D uRefl;
uniform vec4 uRfS;uniform float uRfP;
uniform float uCalm;
uniform float uSD;
uniform float uMist;uniform float uGap;uniform float uLowSun;uniform vec4 uSV;uniform vec2 uSVd;
uniform float uMp2;
uniform vec4 uBr;
uniform float uCSh;uniform float uCl,uLead;uniform vec3 uMoonD;uniform float uMnt;
${GLSL_NOISE}
${FOG_LOW}vec4 rfT(vec2 u){return texture2D(uRefl,min(u*uRfS.xy,uRfS.zw));}
// 浅瀬の光の網目（波が湖底に集める光）：雑音の等しい高さの線を2枚重ね、ゆっくりゆがめる。細く、所々で途切れる（0〜1）
float netL(vec2 p){
vec2 q=p+(vec2(nzN(p*.7+uT2*.16),nzN(p*.7+vec2(7.3,2.1)-uT2*.13))-.5)*1.5;
float a=max(1.-abs(nzN(q+uT2*.12)-.5)*2.8,0.),b=max(1.-abs(nzN(q*1.7+vec2(3.7,9.2)-uT2*.15)-.5)*2.8,0.);
return (a*a*a*a*.62+b*b*b*b*.38)*(.3+.95*nzN(p*.13+3.));}
// きらめきの粒：水面の升ごとに1粒。粒の場所・またたく時刻は乱数（tNz）で決め、画面で1〜2点の丸いにじみとして描く（升の形は見えない）。
// 升の大きさは、画面でいつも8〜16点ほどになるように選び、2段を混ぜて切り替える（近くで大きな四角に、遠くでちらつきにならないよう）。dn：光る粒の割合 0〜1
float spk(vec2 p,float dn){
vec2 jx=dFdx(p),jy=dFdy(p);float dt=jx.x*jy.y-jx.y*jy.x;dt=abs(dt)<1e-7?1e-7:dt;
float L=log2(max(sqrt(abs(dt))*7.,.05)),l=floor(L),s=0.;
for(int i=0;i<2;i++){float cs=exp2(l+float(i));vec2 q=p/cs,id=floor(q);vec4 h=textureLod(tNz,(id+.5+float(i)*37.)*.00390625,0.);
vec2 d=(q-id-.25-.5*h.xy)*cs,o=vec2(d.x*jy.y-d.y*jy.x,d.y*jx.x-d.x*jx.y)/dt;
s+=(i==0?1.-L+l:L-l)*exp(-dot(o,o)*1.5)*smoothstep(1.-dn,1.2-dn,fract(h.z*5.3+h.w*9.7))*pow(.5+.5*sin(uT2*(1.4+2.6*h.w)+h.z*43.),4.);}
return s;}
// 白波：升ごとに、くずれる波を1つ。風と直角にのびた波頭の前の縁がいちばん白く、くずれた泡はレースのように破れながら、後ろ（風上）へ残って薄れる。
// q：風下を x とした座標、cs：升の大きさ、dn：荒れ具合。波はそれぞれの間合いで立ち、少し進んで消える
float wcap(vec2 q,float cs,float sd,float dn,float px){px=px*.5+.05;vec2 p=q/cs,id=floor(p);vec4 h=textureLod(tNz,(id+.5+sd)*.00390625,0.);
float ft=uT2*(.16+.1*h.w)+h.z*7.,n=floor(ft),t=ft-n,k=fract(h.x*7.7+h.y*3.1+n*.618);if(k>.2+.62*dn)return 0.;
vec2 d=(p-id-.5-(h.xy-.5)*vec2(.3,.34)-vec2((t-.4)*.26,0.))*cs;float w=cs*(.1+.24*fract(h.w*5.3+n*.37)),v=d.y/w;if(abs(v)>1.)return 0.;
float b=-d.x-v*v*w*(.04+.1*h.z)+v*w*(h.x-.5)*.35+(nzN(vec2(q.y*.45,id.x+sd))-.5)*1.7+(nzN(vec2(q.y*2.1,id.x+3.))-.5)*.6, // 前の縁から後ろへの距離
L=.35+cs*.13*t*(1.-v*v*.6);
float en=(1.-v*v)*smoothstep(0.,.14,t)*smoothstep(1.,.45,t),lc=mix(nzF4(vec2(q.x*1.1+uT2*.25,q.y*1.5)),.5,smoothstep(.25,1.1,px));
float bp=max(b,0.);return smoothstep(-px,px,b)*(exp(-bp/(.22+px*.7))*.95+exp(-bp/L)*smoothstep(.3+.12*bp/L,.62+.12*bp/L,lc)*.9)*en;}
uniform mat4 uTM;
uniform float uWy;
uniform vec2 uRfT;
uniform vec4 uTr[40];
uniform vec3 uTrB;
uniform float uT;
${GLSL_SWELL}uniform vec3 uTop,uHor,uSunD;uniform float uDark,uHzS,uTw;
varying vec3 vP;
varying vec3 vP0;
// 空の色：空のドーム（13-sky-0-colors.js）と同じ式
vec3 skyC(vec3 vD){${SKY_FS_BASE}${SKY_FS_TWILIGHT}${SKY_FS_FINISH}return c;}
// 光（太陽・月・灯り）の照り返し：波の傾きのばらつき vr のうち、ちょうど光を目へ返す傾きの波がどれだけあるか。
// 静かな水では小さくくっきり、波があると手前へ長くのびた光の道になる
float glint(vec3 L,vec3 V,vec2 sl,float vr){vec3 H=normalize(V+L);float hy=max(H.y,.05);vec2 d=-H.xz/hy-sl;
return (.02+.98*pow(1.-max(dot(V,H),0.),5.))*exp(-.5*dot(d,d)/vr)/(vr*hy*hy*hy*hy*max(V.y,.06));}
float sunSeen(vec2 p){float s=max(dot(p-cameraPosition.xz,uSVd),0.);return s<90.?mix(uSV.x,uSV.y,s/90.):s<240.?mix(uSV.y,uSV.z,(s-90.)/150.):mix(uSV.z,uSV.w,min((s-240.)/320.,1.));}
// 八の字の航跡：中心 c、進む向き dv、幅 W0、強さ st。約20°で開く斜めの波（縁）と内側の横波。形は置かず、水面の計算だけで描く
void wake(vec2 c,vec2 dv,float W0,float st,inout vec2 g){if(st<.01)return;vec2 pv=vec2(-dv.y,dv.x),rel=vP.xz-c;float s_=-dot(rel,dv),l_=dot(rel,pv);
 if(s_<=0.)return;float al=abs(l_),edge=s_*.354+W0*.45,k_=6.2832/(W0*.8),
  fade=exp(-s_/(W0*14.))*smoothstep(0.,W0*.8,s_)*st;
  if(fade<.002)return;
  float ed=exp(-pow((al-edge)/(W0*.4+s_*.05),2.)),ins=smoothstep(edge,edge*.55,al)*smoothstep(0.,W0*.3,al+W0*.3);
  float phd=k_*(s_*.94+al*.34)-uT2*3.,pht=k_*1.15*s_-uT2*2.4;
  g+=normalize(-dv*.94+pv*sign(l_)*.34)*sin(phd)*.45*fade*ed+(-dv)*sin(pht)*.15*fade*ins;
  WKE+=fade*(ed*smoothstep(.3,1.,sin(phd))+ins*.35*smoothstep(.5,1.,sin(pht)));} // 波頭がうっすら光る`;
// 波の傾き：うねり・さざ波の絵・航跡
const W_FS_NORMAL = `vec3 V=normalize(cameraPosition-vP);
float dc=length(cameraPosition-vP);
vec2 rp=vP0.xz,jx=dFdx(rp),jy=dFdy(rp);
// 画面の1点にあたる水面の広さ（遠くほど広い）
float fwR=length(abs(jx)+abs(jy)),t2=uT2;
// 風下を x、横を y とした座標。風に流れる模様（風の足・白波・さざ波）は、みなこの座標で描く
vec2 wd=uWd,wx_=vec2(-wd.y,wd.x),wq=vec2(dot(rp,wd),dot(rp,wx_))+uWO;
vec2 uv=(vP.xz-uBox.xy)/uBox.zw;
float dg_=texture2D(uDepth,uv).r*255./6.,dep=max(dg_,2.6); // 水深（m）。データは200m間隔なので、岸のごく近くは下の細かい深さで補う（遠くの岸では、浅瀬の帯は見えない）
// 水際：底までの深さ dz（作品の単位。波で水面が上下する分も入る）と、底の傾き ds_
float dz=9.,ds_=.1;vec2 sd_=vec2(0.);{vec2 su=(vP.xz-uShB.xy)*uShB.z;float e=max(abs(su.x),abs(su.y));if(e<.49){su+=.5;float h=.0035,a=texture2D(uShT,su).r;dep=mix(dep,max(dg_,a*7.3),smoothstep(.49,.36,e));
if(a<.4){vec2 q=vec2(texture2D(uShT,su+vec2(h,0.)).r-texture2D(uShT,su-vec2(h,0.)).r,texture2D(uShT,su+vec2(0.,h)).r-texture2D(uShT,su-vec2(0.,h)).r);ds_=clamp(length(q)*4.*uShB.z/(2.*h),.03,.5);sd_=q/(length(q)+1e-5);
dz=mix(max(a*4.+vP.y-uWy,0.),9.,smoothstep(.42,.49,e));}}}
float sh=exp(-dep/1.6); // 湖底が透けるのは、ごく浅い所だけ（空から見ると、岸のすぐ先から濃い青緑になる）
vec2 sl=vec2(0.),fin_=vec2(0.);float vr=0.,cre=0.,brk=0.; // sl：波の傾き（fin_ はそのうち、短いさざ波の分）、vr：1点の中に隠れて見分けられない波の傾きのばらつき（＝水面の粗さ）、cre：うねりの高さ（-1〜1）
for(int i=0;i<${NW};i++){float A,f;swell(i,rp,A,f);vec2 d=uW[i].xy;float k=uW[i].z,s=k*A*1.3*(.5+nzN(rp*(.034+.009*float(i))+float(i)*7.3)),at=1.-smoothstep(.2,.6,(abs(dot(d,jx))+abs(dot(d,jy)))*k*.159);
sl+=d*(s*cos(f)*at);vr+=s*s*.25*(1.-at*at);cre+=sin(f)*at*(i==0?.5:.25);}
// 風の足：風の当たる所だけさざ波が立ち、間には鏡のような凪の面が残る。まだらは風下へ流れる
float gu_;{float a=nzF4(vec2(wq.x*.0042-t2*.02,wq.y*.0027)),b=nzN(vec2(wq.x*.021-t2*.06,wq.y*.013)+9.);gu_=smoothstep(.36,.6,a+(b-.5)*.2);
wq+=(vec2(nzN(wq*.0061+3.),nzN(wq.yx*.0073+17.))-.5)*46.;} // 波の列をゆるく曲げる（同じ絵のくり返しが、上から見て格子に見えないように）
// 波は群れになって進む：強い所と弱い所を短く入れ替え、1本の波頭が長くつながらないように（つながると、視線の方へのびる波が放射状の筋に見える）
{float ga=mix(mix(.62,.14,uCalm),1.15,gu_)*(.35+1.3*nzN(vec2(wq.x*.11-t2*.3,wq.y*.19)))*mix(.45,1.,smoothstep(0.,3.,dep))*(1.-.35*uMnt)*${glf(LOOK.waterWave)},sA=sqrt(.0011*uWs)*ga,sB=sqrt(.0005+.0021*uWs)*ga;
// 遠くや高い所からは、1つ1つの波は見えない。画面の1点が大きくなるほど傾きを薄め、その分を粗さ vr へ回す（同じ絵のくり返しが格子に見えるのを防ぐ）
float mn=min(length(jx),length(jy)),fA=1.-smoothstep(.006,.03,mn/${glf(WVF.tile.A)}),fB=1.-smoothstep(.005,.02,mn/${glf(WVF.tile.B)}),fC=1.-smoothstep(.006,.03,mn/${glf(WVF.tile.A * 3.3)});
vec4 a=texture2D(uWA,wq/${glf(WVF.tile.A)}),b=texture2D(uWB,wq/${glf(WVF.tile.B)}+a.xy*.014),c=texture2D(uWA,vec2(wq.x*.5+wq.y*.866+t2*3.,wq.y*.5-wq.x*.866)/${glf(WVF.tile.A * 3.3)}); // c：同じ絵を大きく、向きを60°変えて重ねる。くり返しと、長くそろった波頭を目立たなくする
// 近くの短い波：場所ごとに強さを変え、斜めに回した同じ絵と入れ替える（1枚の絵のくり返しが、布の編み目に見えないように）
if(fB>.01){sB*=.4+1.2*nzN(wq*.12+5.);vec4 h_=texture2D(uWB,vec2(wq.x+wq.y,wq.y-wq.x)*${glf(0.587 / WVF.tile.B)}+.37);h_.xy=vec2(h_.x-h_.y,h_.x+h_.y)*.707;b=mix(b,h_,smoothstep(.36,.64,nzN(wq*.055+31.)));}
vec2 s=a.xy*sA*fA+b.xy*sB*fB+vec2(c.x*.5-c.y*.866,c.x*.866+c.y*.5)*sA*.6*fC;
// ごく近くだけの、指ほどの長さのさざ波（短い波の絵を、小さく・斜めに）
float nr_=smoothstep(70.,12.,dc);if(nr_>0.){vec4 e=texture2D(uWB,vec2(wq.x*.82-wq.y*.57,wq.y*.82+wq.x*.57)*3.1/${glf(WVF.tile.B)}+a.xy*.02);s+=vec2(e.x*.82+e.y*.57,e.y*.82-e.x*.57)*sB*.55*nr_;vr+=.5*max(dot(e.zw-e.xy*e.xy,vec2(1.)),0.)*sB*sB*.3*nr_;}
sl+=wd*s.x+wx_*s.y;fin_=(wd*b.x+wx_*b.y)*sB*fB;brk=-a.x*fA; // brk：波の前の面（白波は、ここからくずれる）
vr+=.5*max(dot(a.zw-a.xy*a.xy*fA*fA,vec2(1.)),0.)*sA*sA+.5*max(dot(b.zw-b.xy*b.xy*fB*fB,vec2(1.)),0.)*sB*sB+.5*max(dot(c.zw-c.xy*c.xy*fC*fC,vec2(1.)),0.)*sA*sA*.36+.0002+.0001*uWs*ga*ga;}
// 岸へ寄せる波：浅い所ほど波は遅くなるので、どの向きから来た波も、岸に沿うように向きを変えて寄せてくる（波の列は、底の深さの等しい線に沿う）
float swp=0.,swa=0.;if(dz<1.6){float q=sqrt(max(dz,.004));swp=q*19.+t2*1.5+nzN(rp*.045)*6.9+nzN(rp*.17+3.)*2.6;
swa=smoothstep(1.6,.8,dz)*smoothstep(.0,.12,dz)*(1.-.8*uCalm)*(1.-.75*texture2D(uReedC,uv).r)*(1.-smoothstep(.8,2.2,fwR*9.5*ds_/q));sl+=sd_*cos(swp)*swa*.1;}
// 航跡
vec2 g=vec2(0.);
float wf=0.;
if(uTrB.z>0.&&length(rp-uTrB.xy)<uTrB.z)for(int i=0;
i<40;
i++){vec4 tr=uTr[i];
if(tr.z>14.)continue;
vec2 d=rp-tr.xy;
float dd=length(d),r=tr.z*1.6+.5;
float env=exp(-pow((dd-r)/(1.2+tr.z*.35),2.))*exp(-tr.z*.22)*tr.w;
  float ph=(dd-r)*2.4;
g+=d/(dd+1e-3)*cos(ph)*env*.55;
wf+=exp(-dd*dd/(.5+tr.z*.9))*exp(-tr.z*.28)*tr.w*.55;
}
// 八の字の航跡：建物が進むと、後ろに約20°の角度で開く斜めの波（縁）と、その内側の横波が残る。形は置かず、水面の計算だけで描く
WKE=0.;wake(uHouse.xy,uHV.xy,max(uHouse.z,2.),uHV.z*(1.-smoothstep(.2,.5,fwR/(max(uHouse.z,2.)*.8))),g);
if(uHW.w>.01)wake(uHW.xy,uHD,uHW.z,uHW.w*(1.-smoothstep(.2,.5,fwR/(uHW.z*.8))),g); // 漂う水上建築の航跡（うっすら）
sl+=g*(.65-.25*uCalm)*(1.-.5*uMnt);
// 低い角度で見るとき、視線に対して横を向いた傾きは、映り込みをほとんど変えない（弱めないと、視線の方へのびる波の列が、放射状の筋に見える）
vec2 vg_=V.xz/max(length(V.xz),1e-4),sn_=vg_*dot(sl,vg_);sn_+=(sl-sn_)*mix(.15,.6,smoothstep(.3,.95,V.y));
vec3 N=normalize(vec3(-sn_.x,1.,-sn_.y));
// 映り込みの強さ（フレネル）：真下を見ると水の中の色、低い角度ほど空と山を強く映す。粗い水面ほど、低い角度でも映り込みが弱く、水の色が残る
float sv=sqrt(vr),fr=.02+.98*pow(1.-clamp(dot(N,V),0.,1.),5.*exp(-2.69*sv))/(1.+22.7*pow(sv,1.5));`;
// 水の色の重なり
const W_FS_COLOR = `// ── 水の色の重なり（上から順に塗り重ねる）──
// ① 沖と浅い水の基本色（PALETTE.waterDeep / waterShallow）　② 風の足で暗く
// ③ 浅瀬：湖底が透ける（lakeBedSand/Light）　④ 浅瀬と沖の間の青緑（shoalTeal）　⑤ 浅瀬の光の網目
// ⑥ 深い所の青（waterOffshore）　⑦ 河口の濁り（riverSilt）
vec3 body=mix(uDeep,uShal,sh*.8);
// 湖面の色のまだら：場所ごとに青寄り・緑寄りに分かれる
{float pt=nzF4(vP0.xz*.0007+vec2(uT2*.002,0.));body*=mix(vec3(.93,1.05,.98),vec3(1.03,.98,1.05),smoothstep(.3,.7,pt));}
// 冬の曇りの日は、灰色がかった重い青
body=mix(body,body*vec3(.52,.57,.62)+vec3(.02,.024,.028),uLead*.9);
// 風の足の当たる所は、わずかに暗い
body*=1.-gu_*(.04+.08*uCalm);
float net_=0.;{float sb=smoothstep(2.4,.2,dep);
vec3 bed=mix(${v3(PALETTE.lakeBedSand)},${v3(PALETTE.lakeBedLight)},nzN(vP0.xz*.08)*.6);
body=mix(body,bed,sb*.5);
{float nl=smoothstep(130.,10.,dc)*clamp(uSun.y*3.,0.,1.);
if(nl>.01&&dep<8.)net_=netL(vP0.xz*1.5)*nl*smoothstep(8.,6.,dep);
body+=vec3(.09,.1,.07)*net_*sb;
}body=mix(body,${v3(PALETTE.shoalTeal)},smoothstep(12.,3.,dep)*(1.-sb)*.42);
}body=mix(body,${v3(PALETTE.waterOffshore)},smoothstep(10.,60.,dep)*.68);
if(uMurk>0.){float tb=0.;
// 川の水は、きれいな丸ではなく、渦を巻くように湖の水へ溶けていく（縁は不ぞろいで、所々に筋がのびる）
vec2 rw=vec2(nzF4(rp*.011+uT2*.004),nzF4(rp*.011+vec2(31.,7.)-uT2*.003))-.5;
for(int i=0;i<16;i++){if(uMouth[i].w<.004)break;vec2 d=(vP.xz-uMouth[i].xy)/uMouth[i].z+rw*1.5;
tb+=uMouth[i].w*exp(-dot(d,d)*1.1);
}tb*=.72+.56*nzF4(rp*.035+rw*3.);body=mix(body,${v3(PALETTE.riverSilt)},clamp(tb,0.,.85));}
// ヨシ原のそばの水：ヨシが水をきれいにするので、わずかに澄んで、明るい青緑に（言葉ではなく見た目で）
{float rc=texture2D(uReedC,uv).r;body=mix(body,body*vec3(.94,1.04,1.06)+vec3(.0,.02,.025),rc*.55);}`;
// 反射：空・太陽・月
const W_FS_REFLECT = `// ── 反射：空の色・太陽のきらめき・月の照り返し ──
// 粗い水面では、こちらを向いた波の面が多く見える。その分だけ面を手前へ傾ける（遠くの水ほど高い空を映し、空との境が残る）
float vh_=length(V.xz);vec2 vd_=V.xz/max(vh_,1e-4);
vec3 R=reflect(-V,normalize(N+vec3(vd_.x,0.,vd_.y)*(vr*vh_/(V.y+.8*sv+.02))));
R.y=sqrt(R.y*R.y+.0002+.4*vr+.25*dot(sl,sl));R=normalize(R); // 急な面では、映る向きが水平より下になる。そこはとなりの波が映るので、低い空の色でなめらかにつなぐ
float rs=max(dot(R,uSun),0.);
float mb_=.25+.75*(1.-abs(uMp2-.5)*2.); // 月の明るさ（満ち欠け）
// 太陽の道・月の道：波の傾きから出す（glint）。その中で、向きの合った波がきらめく（spk）。
// 曇りの日（uLead）は、雲の向こうの日が広くにじむので、道もぼけて広がり、きらめきの粒は出ない
// 太陽のきらめきは、日が沈んだら消す（uSun は影のために高さを 0.05 より下げない）
// 高い所から見下ろすとき、1つの波の面ごとに光らせると、白い染みが散ったように見える。ならして広い照りにし、粒のきらめき（spk）を残す
float hi_=smoothstep(.22,.5,V.y)*smoothstep(50.,200.,dc),sp=0.;if(uMnt<1.)sp=glint(uSun,V,sl*(1.-.45*hi_),vr+.0012+uLead*.05+.008*hi_)*mix(.32,.12,smoothstep(.3,.02,uSun.y))*(1.-uMnt);
if(uMnt>0.&&uMoonD.y>0.)sp+=glint(uMoonD,V,sl,vr*.7+.0009)*.05*mb_*uMnt*smoothstep(0.,.1,uMoonD.y);
sp*=${glf(LOOK.waterGlitter)}*(1.-.35*V.y)*sunSeen(vP.xz); // 太陽が山に隠れていれば、光の道も無い
{float dn=1.-exp(-sp*1.3),gk=dn>.02&&uLead<.95?spk(rp,dn*.8)*(1.-uLead):0.,cr_=clamp(.5+dot(sl,-normalize((uMnt<.5?uSun:uMoonD).xz+1e-4))*mix(3.,5.,uMnt),0.,1.);
// 道の中でも、日の側を向いた波の面だけを明るく（一面の白に塗りつぶさず、波の形を残す）
float cap_=mix(.74,.56,uMnt);sp=cap_*(1.-exp(-sp/cap_))*mix(1.,.55,smoothstep(20.,120.,dc))*mix(mix(.25,.3,uMnt),1.,cr_)+gk*2.4*dn*smoothstep(3200.,300.,dc);}
vec3 skyR=mix(uMnt<1.?skyC(R):vec3(0.),mix(uSky*1.12,uSky*.78,pow(clamp(R.y,0.,1.),.5)),uMnt)+vec3(1.,.6,.35)*exp(-max(R.y,0.)*12.)*uMnt*.3+vec3(.8,.85,1.)*step(.996,fract(sin(dot(floor(R.xz/(R.y+.25)*300.),vec2(12.9,78.2)))*43758.5))*uMnt*smoothstep(.05,.25,R.y)*.6+vec3(.02,.03,.05)*uMnt;
float lowR=smoothstep(.09,.0,R.y);
skyR+=vec3(.25,.16,.06)*lowR*uMnt*.25*(.5+.5*sin(vP.x*.9+sin(vP.z*.3)*3.));
skyR*=1.+.1*(nzF4((vP.xz+R.xz*200.)*.01)-.5)*(1.-lowR);`;
