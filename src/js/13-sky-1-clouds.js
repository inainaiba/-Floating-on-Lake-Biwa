/* ---------- 空②：雲（巻雲・層雲・積雲・立体の入道雲と、それを描きためるパノラマ） ---------- */
// 巻雲・層雲・街明かり・雲の銀の縁
const SKY_FS_CLOUDS = ` vec2 cp=vD.xz/(vD.y+.08)*1.4+vec2(uT*.004,uT*.002);
cp+=vec2(nzF5(cp*.35+1.3),nzF5(cp*.35+7.1))*1.1-.55;
float ci=(smoothstep(.55,.9,nzF5(vec2(cp.x*.6,cp.y*3.)+3.))+smoothstep(.6,.85,nzF5(cp*6.+9.))*smoothstep(.45,.7,nzF5(cp*.8+2.))*.8)*uCi*smoothstep(.05,.3,vD.y);
float dw_=smoothstep(.1,.4,uSunD.y);/* 昼：仕上げで白く飛ばないよう、雲の白を少し控える（空の色の値で0.85より上は、画面では真っ白になる） */
c=mix(c,mix(vec3(1.),vec3(.86,.9,.95),dw_),ci*(1.-uDark));
float cl=max(smoothstep(.5-uCloud*.3,1.,nzF5(cp)),smoothstep(.62-uCloud*.15,.95,nzF5(vec2(cp.x*.35,cp.y*1.6)+7.))*.9)*smoothstep(0.,.12,vD.y);
if(cl>0.){float cb=nzF5(cp+vec2(.05,.03));
float cb2=nzF5(cp-uSunD.xz*.06);
cl*=1.-.45*uCu*dw_;/* 積雲の出る昼は、空の青が見えるよう、薄雲を控える */vec3 cc=(1.-mix(.42,.2,dw_)*smoothstep(.45,.9,cb)+.18*smoothstep(.0,.3,cb-cb2))*mix(mix(vec3(1.),uTop*1.6,smoothstep(.25,0.,uSunD.y+.1)),uHor*.9,.35)*mix(vec3(1.),mix(vec3(1.,.52,.38),vec3(1.,.72,.55),smoothstep(-.05,.12,uSunD.y)),smoothstep(.35,.05,uSunD.y)*uTw)*(1.+.35*smoothstep(.3,.0,uSunD.y)*smoothstep(-.12,.0,uSunD.y))*(1.-uDark*.6)*mix(vec3(1.),vec3(.8,.83,.87),dw_*(1.-uDark))+uSunC2*pow(sd,4.)*mix(.4,.15,dw_);
c=mix(c,cc,cl*.85);}
// 雲の銀の縁：太陽の近くの雲の輪郭が白く光る
// 雲に映る街明かり：夜、街のある方角の雲の底が橙に照らされる
{float ntc=smoothstep(.05,-.15,uSunD.y);float dir=pow(max(dot(normalize(vec3(vD.x,0.,vD.z)),uCity),0.),3.);c+=vec3(1.,.58,.3)*cl*dir*ntc*.16*smoothstep(.45,.0,y)*(.5+uCloud);}
{float edge=smoothstep(.0,.25,cl)*smoothstep(.75,.2,cl);c+=uSunC2*edge*(1.-.6*dw_)*(pow(sd,10.)*1.4+pow(sd,60.)*1.2)*smoothstep(-.02,.1,uSunD.y)*(1.-uDark*.8);}
`;
// 積雲（入道雲）
const SKY_FS_CUMULUS_FLAT = `if(uCu>.01){
// 方位角は真西で +π と -π が入れ替わるので、そのあたりでは反対側の値と混ぜて継ぎ目を消す
float az=atan(vD.z,vD.x),az2=az-sign(az)*6.2832,ww=smoothstep(2.5,3.1416,abs(az))*.5;
vec2 q=vec2(az*3.2+uT*.0015,vD.y*9.),q2=vec2(az2*3.2+uT*.0015,vD.y*9.);
float hgt=mix(nzF5(vec2(q.x*1.3,1.7)),nzF5(vec2(q2.x*1.3,1.7)),ww)*.55+.12;
float base=.035;
float m_=smoothstep(.0,.04,vD.y-base)*smoothstep(hgt+.02,hgt-.06,vD.y)*smoothstep(.42,.62,mix(nzF5(q*vec2(1.6,1.)+5.),nzF5(q2*vec2(1.6,1.)+5.),ww));
float sh_=smoothstep(base+.2,base,vD.y)*.55+(1.-smoothstep(.0,.5,mix(nzF5(q*2.3+2.),nzF5(q2*2.3+2.),ww)))*.3-smoothstep(.45,.9,mix(nzF5(q*1.7+vec2(uSunD.x,uSunD.z)*2.),nzF5(q2*1.7+vec2(uSunD.x,uSunD.z)*2.),ww))*.2;
float dw2_=smoothstep(.1,.4,uSunD.y);vec3 cu=mix(mix(vec3(1.),vec3(.78,.81,.85),dw2_),mix(vec3(.52,.57,.68),vec3(.44,.51,.62),dw2_),sh_);
{float hv=clamp((vD.y-base)/max(hgt-base,.02),0.,1.);float dusk=smoothstep(.35,.0,uSunD.y)*smoothstep(-.14,-.02,uSunD.y+.0)*1.;vec3 top=mix(vec3(1.,.55,.42),vec3(1.,.74,.5),smoothstep(-.05,.1,uSunD.y));vec3 bot=vec3(.62,.56,.74);vec3 dc=mix(bot,top,smoothstep(.15,.85,hv))*(1.+.25*pow(max(dot(normalize(vec3(vD.x,0.,vD.z)),normalize(vec3(uSunD.x,0.,uSunD.z))),0.),2.));cu=mix(cu,dc,max(dusk,smoothstep(.35,.0,uSunD.y)*.85));cu*=1.-uDark*.6;}
c=mix(c,cu,m_*uCu);
}
`;
// 立体的な入道雲：空の中の雲の層（高さ1〜2.6）を視線に沿って何段か進み、雲の濃さと、
// 太陽へ向けた数段で光の届き方を求めて重ねる。歩幅は画質で変える（QUALITY.cloudSteps：多いほど細かく）。
// 歩幅をそろえるので、地平近くの遠い雲（雲の層の中を長く進む）ほど段が多い。粗い歩幅では薄い縁をまたいでしまい、点や縞に見えるため
const CU_HI = QUALITY.cloudSteps >= 32,
  CU_PW = CU_HI ? 3072 : 2048, // 雲のパノラマの幅（一周。下の G.skyCu）
  CU_MAX = CU_HI ? 80 : 60, // 段の上限（地平近く）
  CU_MIN = CU_HI ? 24 : 16; // 段の下限（天頂近く）
const SKY_FS_CUMULUS_VOL = `if(uCu>.01&&vD.y>.012){
const int CSMAX=${CU_MAX};
float H0=1.,H1=4.2,t0=H0/vD.y,t1=min(H1/vD.y,t0+20.);/* 雲の層を厚く：遠くの雲も高く立ち上がって見える */
int CS=int(clamp(ceil((t1-t0)/${CU_HI ? "0.25" : "0.35"}),${CU_MIN}.,float(CSMAX)));
float dtt=(t1-t0)/float(CS),T=1.;vec3 acc=vec3(0.),accS=vec3(0.);
float cov=1.-uCu*.55,tall=.35+.65*smoothstep(.2,.85,uCu);/* 春と秋は低く平らな綿雲、夏は高く立つ入道雲 */
vec2 wnd=vec2(uT*.004,uT*.0015);const float FQ=.27;/* 雲の大きさ（大きいほど小ぶり）。底の高さに対して横に広すぎると、平らな白い面に見える */vec2 ww_=wnd*RM/FQ;vec3 wo=vec3(ww_.x,0.,ww_.y);/* 瘤の模様も雲と一緒に流れる */
vec3 sD=normalize(vec3(uSunD.x,max(uSunD.y,.03),uSunD.z));
vec2 jb_=mod(floor(gl_FragCoord.xy),2.);float jit=mix(jb_.x,2.+jb_.y,abs(jb_.x-jb_.y))*.25+.125;/* 歩き始めを、2×2の点で4通りにずらす。ドームで読むときに4か所をならすので、4通りがちょうど打ち消し合い、縞もざらつきも残らない */
vec3 sunCol=mix(vec3(1.,.62,.42),vec3(1.,.97,.92),smoothstep(.0,.35,uSunD.y))*smoothstep(-.12,.02,uSunD.y)*(1.-uDark*.7);
/* 低い日に向かって見る雲（逆光）：見えるのは日の当たらない側。日の光は視線とほぼ同じ道で雲を通ってくるので、
   その道の厚さ（下の al_）で加減する：厚い本体は少し沈み、薄い縁は光を透して明るむ。日が高いときは変えない */
float bk_=smoothstep(.3,.92,dot(vD,sD))*smoothstep(.5,.12,uSunD.y),day_=smoothstep(.08,.32,uSunD.y);
for(int i=0;i<CSMAX;i++){if(i>=CS)break;
 float tt=t0+dtt*(float(i)+jit);vec3 p=vD*tt;
 float hy=(p.y-H0)/(H1-H0);vec2 q=RM*p.xz*FQ+wnd;
 vec2 wq=vec2(nzN(q*1.3+7.),nzN(q*1.3+1.7))*.35;q+=wq;
 float F=cuF(q);
 if(F<cov+hy*hy*.32-.15)continue;/* 雲から離れた所は、先へ */
 float top=(.15+.85*pow(nzN(RM*q*.55+3.1)*.62+nzN(q*.93+8.4)*.38,1.6))*tall;/* 塔の高さの差を大きく */
 // 高いところほど雲が細り、頭が丸くなる。底は平ら
 float th=cov+cuT(hy,top);
 if(F<th-.15)continue;/* 瘤を求めずに先へ */
 // 瘤：雲の面に小さなふくらみを重ね、上ほど大きく（頭はカリフラワーのよう）。なめらかな半球に見えないように
 if(F<th+.2)F+=cuLb(p+wo)*(.12+.12*smoothstep(.0,.6,hy));
 float d=smoothstep(th,th+.05,F)*smoothstep(.0,.04,hy);
 if(d<.01)continue;
 // 縁を細かい凹凸で削って、もくもくした輪郭に（濃い芯は残す）
 d=clamp(d-(1.-d)*nzN(p.xz*2.6+vec2(hy*6.,-hy*3.)+wnd*2.)*.85-nzN(p.xz*6.+hy*9.)*.12,0.,1.);
 // 日の光の届き方：日へ向けて3段。近い段は瘤ごとの陰、遠い段は雲の塊の陰。形は見ている所と同じ求め方で（陰と形がずれないように）
 float ld=0.;for(int k=1;k<=3;k++){vec3 lp=p+sD*(float(k*k)*.13);float hl=(lp.y-H0)/(H1-H0);if(hl>1.)break;vec2 lq=RM*lp.xz*FQ+wnd+wq;float thl=cov+cuT(hl,top),Fl=cuF(lq);
  if(k<3&&Fl>thl-.15&&Fl<thl+.2)Fl+=cuLb(lp+wo)*(.12+.12*smoothstep(.0,.6,hl));/* 瘤は、縁の近くでだけ求める（中や外では答えが変わらない。遠い段は塊の陰だけ） */
  ld+=smoothstep(thl,thl+.05,Fl)*float(2*k-1)*.13;}
 // 日が沈むと、地球の影が雲の下から上へ上っていく（頭だけが最後まで染まる）。影の側も真っ暗にはしない（雲の中で散る光）
 float Ls=max(exp(-ld*2.6),.25*exp(-ld*.7))*smoothstep(-.012,.02,uSunD.y+.05*hy),pw=mix(1.-exp(-d*5.),1.,max(bk_,.7*day_));
 vec3 amb=mix(mix(mix(uHor*.62+uTop*.28,uTop*1.15+.06,hy),vec3(.39,.36,.49),.66*smoothstep(-.1,.04,uSunD.y)),mix(vec3(dot(uHor,vec3(.12,.24,.04))+dot(uTop,vec3(.1,.18,.02)))*vec3(.9,1.,1.14)+uHor*.03,uHor*.4+uTop*.36+.05,smoothstep(.0,.45,hy))*(.88+.24*nzN(p.xz*1.3+4.)),day_)*(1.-uDark*.6);/* 影の側は、空の上の青みを受ける */
 float hiS=smoothstep(.15,.6,uSunD.y),gS=mix(mix(1.,.4+.6*smoothstep(.0,.4,hy),hiS)*(.85-.35*hiS),.5+.24*smoothstep(.0,.5,hy),day_);/* 昼の雲は白く飛びやすい（画面の仕上げで明るくなる）ので、日の光を控えて陰を残す */
 vec3 col=amb*mix((.42+.58*smoothstep(.0,.5,hy))*(1.-.3*hiS),.86+.06*smoothstep(.0,.6,hy),day_);/* 底は暗く、日の当たる頭は明るく（底の縁が黒い線に見えない程度に） */
 float a=d*dtt*16.,aw=(1.-exp(-a))*mix(1.5,1.,day_);acc+=T*col*aw;accS+=T*sunCol*Ls*pw*gS*aw;T*=exp(-a);/* aw：この段の分の重み。昼は、さえぎった分だけを足す（a のままだと濃い所ほど何倍にも明るくなり、陰が白く飛ぶ）。朝夕は、染まった雲の明るさを残す *//* 雲は光をよく遮る：見えるのは表面に近い明るい所（細かい歩幅でも灰色に沈まない）。日の光は、瘤の陰が白く飛ばない強さに。日が高いときは、雲の下ほど上の雲の陰になる（gS） */
 if(T<.03)break;
}
{float al_=1.-T;acc=acc*mix(1.,mix(.85,1.12,day_),bk_)+accS*mix(1.,mix(.55+3.4*pow(1.-al_,1.3),.35+2.*pow(1.-al_,1.5),day_),bk_);}
float fade=smoothstep(.012,.07,vD.y)*smoothstep(70.,22.,t0);
c=mix(c,acc/max(1.-T,1e-3),(1.-T)*fade*min(1.,uCu*1.6));
}
`;
// 画質で、立体的な雲かこれまでの雲かを選ぶ
// 立体的な雲は重い（画面の点ごとに何段も進む）。雲は見る向きと時刻だけで決まる（カメラがどこにいても同じ）ので、
// 空全体を「向きのパノラマ」（横：方位、縦：地平から天頂までの高さ）の画に描きためて、ここではその向きの所を読む（下の G.skyCu）。
// 星・月・太陽・巻雲などは、これまでどおり元の細かさで描く
const SKY_FS_CUMULUS =
  QUALITY.cloudSteps > 0 ? `if(uCuOn>.5&&vD.y>.005){vec2 u_=vec2(atan(vD.z,vD.x)*.1591549+.5,asin(min(vD.y,1.))*.6366198),e_=vec2(.5/${CU_PW}.,.5/${CU_PW / 4}.);vec4 q_=(texture2D(tCu,u_+e_)+texture2D(tCu,u_-e_)+texture2D(tCu,u_+vec2(e_.x,-e_.y))+texture2D(tCu,u_+vec2(-e_.x,e_.y)))*.25;float qk_=1.-.9*nt;c=c*(1.-q_.a*qk_)+q_.rgb*qk_;}` : SKY_FS_CUMULUS_FLAT;
// 立体的な入道雲のパノラマ：横は方位（一周）、縦は地平（0）から天頂（1）までの高さ。雲の色と濃さ（a）を書く。
// 毎コマ描き直すのは縦の短冊ひとつだけ（52-frame-render.js）。画面の大きさによらず重さが一定で、
// 浮いた分で、地平近くの遠い雲の段を増やす（粗い段のせいで点の格子に見えないように。上の SKY_FS_CUMULUS_VOL）
if (QUALITY.cloudSteps > 0) {
  const fin = "c=mix(c,acc/max(1.-T,1e-3),(1.-T)*fade*min(1.,uCu*1.6));";
  if (!SKY_FS_CUMULUS_VOL.includes(fin)) throw new Error("sky cumulus");
  const hi = QUALITY.cloudSteps >= 32,
    PW = CU_PW, // パノラマの幅（一周）
    PH = PW / 4, // 高さ（地平から天頂まで。横と同じ角度の細かさ）
    NS = 32; // 何コマで一回りするか（約0.5秒。雲はその間に画面の1点も動かない）
  const mat = new THREE.ShaderMaterial({
    uniforms: skyU,
    depthWrite: false,
    depthTest: false,
    fog: false,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    // cuLb：雲の瘤の模様（立体の値ノイズ2段。-0.5〜0.5）。SKY_FS_CUMULUS_VOL で使う
    fragmentShader: `${SKY_FS_HEAD.replace("varying vec3 vD;", "varying vec2 vUv;vec3 vD;")}
float cuH(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
float cuN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(cuH(i),cuH(i+vec3(1,0,0)),f.x),mix(cuH(i+vec3(0,1,0)),cuH(i+vec3(1,1,0)),f.x),f.y),mix(mix(cuH(i+vec3(0,0,1)),cuH(i+vec3(1,0,1)),f.x),mix(cuH(i+vec3(0,1,1)),cuH(i+1.),f.x),f.y),f.z);}
const mat2 RM=mat2(.819,.574,-.574,.819);/* 雑音の升目を、東西南北からずらす */
float cuF(vec2 q){return nzF4(q)+.38*(nzN(RM*q*1.17+5.7)-.5)-.24*(nzN(q)-.5)+.2*(nzN(RM*q*.37+2.9)-.5);}/* 雲のある所：向きの違う雑音を2つ重ねる（1つだと、升目の形が出て、雲が四角ばる） */
/* 雲の輪郭：上へいくほど細り、頭は丸くまとまる（高さを一律に切ると、上も横もまっすぐな積み木の形になる） */
float cuT(float h,float t){return h*h*.1+.26*pow(h/t,1.7);}
float cuLb(vec3 p){return (cuN(p*2.2)*.67+cuN(p*5.1+9.)*.33)-.5;}
void main(){
float az=(vUv.x-.5)*6.2831853,el=vUv.y*1.5707963;vD=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
vec3 cuC=vec3(0.);float cuA=0.;
${SKY_FS_CUMULUS_VOL.replace(fin, `{float y=vD.y;vec3 hz_=mix(uHor,vec3(1.12,.82,.56),.85*smoothstep(.34,.1,uSunD.y)*smoothstep(-.1,.03,uSunD.y)*(1.-uDark));/* 朝夕、低い雲がかすむ先は、地平の淡い金 */cuC=mix(mix(acc/max(1.-T,1e-3),hz_,smoothstep(12.,60.,t0)*.5),hz_,${SKY_HAZE}*mix(1.,.45,day_));}cuA=(1.-T)*fade*min(1.,uCu*1.6);cuC*=cuA;/* 遠い雲ほど地平の霞に溶ける。色には濃さを掛けておく（掛けないと、雲のない所の黒が、なめらかに読むときに縁へにじんで線になる） */`)}
gl_FragColor=vec4(cuC,cuA);
}`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  const sc = new THREE.Scene();
  sc.add(mesh);
  const rt = new THREE.WebGLRenderTarget(PW, PH, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, generateMipmaps: false });
  skyU.tCu.value = rt.texture;
  G.skyCu = { scene: sc, rt, PW, PH, NS, k: 0, sig: null };
}
