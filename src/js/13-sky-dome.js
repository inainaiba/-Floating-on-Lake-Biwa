// 空のドーム：天頂から地平へのグラデーションと、地平のかすみ、太陽
const skyU = {
  uTop: { value: new THREE.Color() },
  uHor: { value: new THREE.Color() },
  uSunD: { value: new THREE.Vector3(0, 1, 0) },
  uSunC2: { value: new THREE.Color() },
  uT: { value: 0 },
  uCloud: { value: 0.4 },
  uCu: { value: 0 },
  ...NZ_U,
  uDark: { value: 0 },
  uTw: { value: 1 }, // 朝夕の色の層の強さ：曇りや雨の日は淡く
  uMp: { value: 0.5 },
  uMoonL: { value: 1 },
  uCi: { value: 0.25 },
  uRay: { value: 0 },
  uLt: { value: 0 },
  uLd: { value: new THREE.Vector3(1, 0, 0) },
  uRb: { value: 0 },
  uStar: { value: 1 },
  uShaft: { value: 0 },
  uSnowCap: { value: 0 },
  // 立体的な入道雲は、空全体のパノラマの画に描きためて（G.skyCu）、ここで重ねる。tCu：そのパノラマ、uCuOn：重ねるか
  tCu: { value: null },
  uCuOn: { value: 0 },
  uMet: { value: new THREE.Vector4(0, 0, 0, 0) },
  uCon: { value: new THREE.Vector4(0, 0, 0, 0) },
  uVenus: { value: 0 },
  uHzS: { value: 0 },
  uOb: { value: 0 }, // 朧月：春の霞の夜、月の縁がにじむ強さ（49-frame-sky-light.js）
  uMw: { value: 1 },
  uMwA: { value: 0 }, // 天の川が北極星のまわりを回る角度（時刻と季節から）
  uMoonD: { value: new THREE.Vector3(0, 1, 0) },
  uVeil: { value: 0 },
  uWin: { value: 0 },
  uCity: { value: new THREE.Vector3(0, 0, 1) },
};
/* 空の描画（フラグメント）：処理の順に区切った部品。一つの main の中で上から順につながる。
   前の部品で作った値（y, sd, cp, cl, nt など）を後の部品が使うので、順番は入れ替えない。 */
const SKY_FS_HEAD = `uniform vec3 uTop,uHor,uSunD,uSunC2;
uniform float uT,uCloud,uDark,uTw,uCu,uMp,uCi,uRay,uLt,uRb,uStar,uHzS,uShaft,uSnowCap;uniform vec4 uMet;uniform vec4 uCon;uniform float uVenus;uniform float uMw;uniform float uMwA;uniform vec3 uMoonD;uniform float uVeil,uWin,uOb;uniform vec3 uCity;uniform float uMoonL;
uniform vec3 uLd;
uniform sampler2D tCu;uniform float uCuOn;
varying vec3 vD;
${GLSL_NOISE}
 `;
// 地平から天頂へのグラデーション
const SKY_FS_BASE = `float y=max(vD.y,0.);
vec3 c=mix(uHor,uTop,pow(y,.45));
float sd=max(dot(vD,uSunD),0.);
float md=max(dot(vD,-uSunD),0.);
`;
// 月：満ち欠け・低い月の色・月のかさ
const SKY_FS_MOON = `{vec3 c0_=c,md0=uMoonD,vn_=normalize(vD);/* 月の向き（天文の計算）。空の向き vD は補間で長さが1より少し短くなるので、円盤の判定のために長さをそろえる */float mlow=1.-smoothstep(.02,.22,md0.y);
float a0=dot(vn_,md0);
vec3 dv_=vn_-md0;float R_=mix(.0175,.021,mlow)*${glf(LOOK.moonSize)},ld_=length(dv_),disc=smoothstep(R_*(1.06+.35*uOb),R_*(.94-.25*uOb),ld_);/* 朧月：春の霞の夜は、縁がにじむ */
/* 満ち欠け：照らされた割合 k（新月0→満月1）。太陽の側から照らし、明暗の境は楕円（u > (1-2k)√(1-v²)） */
float k_=.5-.5*cos(uMp*6.2832);
vec3 su_=normalize(uSunD-md0*dot(uSunD,md0)+vec3(0.,1e-4,0.)),sv_=cross(md0,su_);
float mu_=dot(dv_,su_)/R_,mv_=dot(dv_,sv_)/R_;
float lit=disc*smoothstep(-.08,.08,mu_-(1.-2.*k_)*sqrt(max(0.,1.-mv_*mv_)));
float fullness=1.-abs(uMp-.5)*2.;
c+=mix(vec3(.95,.95,.88),vec3(1.,.66,.4),mlow*.85)*max(lit,disc*.06)*smoothstep(.05,-.1,uSunD.y);c+=vec3(1.,.6,.35)*pow(max(a0,0.),${glf(900 / LOOK.moonSize ** 1.5)})*.35*mlow*smoothstep(.05,-.1,uSunD.y);
c+=vec3(.5,.55,.7)*pow(max(a0,0.),${glf(300 / LOOK.moonSize ** 1.5)})*.25*fullness*smoothstep(.05,-.1,uSunD.y);
c+=vec3(1.,.93,.8)*exp(-ld_/(R_*2.2))*.22*uOb*(.3+.7*fullness)*smoothstep(.05,-.1,uSunD.y);/* 朧月：霞に月の光が広がる、ほの白いにじみ */
c+=vec3(.3,.31,.33)*lit*(1.-smoothstep(.05,-.1,uSunD.y))*(1.-.7*mlow);/* 昼の月：明るい空に、薄く白く */
c=c0_+(c-c0_)*(1.-cl*.7);/* 薄雲がかかると、星と同じだけ霞む */
}`;
// 太陽：円盤・薄雲越しのにじみ・地平の茜
const SKY_FS_SUN = `c+=uSunC2*uVeil*(pow(sd,250.)*1.1+pow(sd,25.)*.35)*smoothstep(-.02,.08,uSunD.y);
c+=uSunC2*(1.-uVeil*.85)*(mix(pow(sd,1500.)*3.5,pow(sd,380.)*1.6,uHzS)+vec3(.35,-.15,-.3)*pow(sd,380.)*uHzS*.8+pow(sd,40.)*.2+pow(sd,6.)*.08+pow(sd,14.)*.22*uCloud);
c+=vec3(1.,.55,.3)*pow(max(dot(normalize(vec3(vD.x,0.,vD.z)),normalize(vec3(uSunD.x,0.,uSunD.z))),0.),6.)*smoothstep(.35,0.,y)*smoothstep(.35,0.,abs(uSunD.y))*.6;
`;
// 巻雲・層雲・街明かり・雲の銀の縁
const SKY_FS_CLOUDS = ` vec2 cp=vD.xz/(vD.y+.08)*1.4+vec2(uT*.004,uT*.002);
cp+=vec2(nzF5(cp*.35+1.3),nzF5(cp*.35+7.1))*1.1-.55;
float ci=(smoothstep(.55,.9,nzF5(vec2(cp.x*.6,cp.y*3.)+3.))+smoothstep(.6,.85,nzF5(cp*6.+9.))*smoothstep(.45,.7,nzF5(cp*.8+2.))*.8)*uCi*smoothstep(.05,.3,vD.y);
float dw_=smoothstep(.1,.4,uSunD.y);/* 昼：仕上げで白く飛ばないよう、雲の白を少し控える（空の色の値で0.85より上は、画面では真っ白になる） */
c=mix(c,mix(vec3(1.),vec3(.86,.9,.95),dw_),ci*(1.-uDark));
float cl=max(smoothstep(.5-uCloud*.3,1.,nzF5(cp)),smoothstep(.62-uCloud*.15,.95,nzF5(vec2(cp.x*.35,cp.y*1.6)+7.))*.9)*smoothstep(0.,.12,vD.y);
if(cl>0.){float cb=nzF5(cp+vec2(.05,.03));
float cb2=nzF5(cp-uSunD.xz*.06);
cl*=1.-.45*uCu*dw_;/* 積雲の出る昼は、空の青が見えるよう、薄雲を控える */vec3 cc=(1.-mix(.42,.2,dw_)*smoothstep(.45,.9,cb)+.18*smoothstep(.0,.3,cb-cb2))*mix(mix(vec3(1.),uTop*1.6,smoothstep(.25,0.,uSunD.y+.1)),uHor*.9,.35)*mix(mix(vec3(1.,.52,.38),vec3(1.,.72,.55),smoothstep(-.05,.12,uSunD.y)),vec3(1.),smoothstep(.05,.35,uSunD.y))*(1.+.35*smoothstep(.3,.0,uSunD.y)*smoothstep(-.12,.0,uSunD.y))*(1.-uDark*.6)*mix(vec3(1.),vec3(.8,.83,.87),dw_*(1.-uDark))+uSunC2*pow(sd,4.)*mix(.4,.15,dw_);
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
// 光芒：反薄明光線・薄明光線・稲光
const SKY_FS_RAYS = ` // 反薄明光線：夕方、太陽の反対側の空へ影の筋が集まる
 {float lw2=smoothstep(.18,.0,abs(uSunD.y+.02))*(1.-uDark)*clamp(uCu*1.5+uCloud*.6,0.,1.);if(lw2>.01){vec3 an_=-uSunD;vec3 sp2=normalize(vD-an_*dot(vD,an_));float a2=atan(dot(sp2,normalize(cross(an_,vec3(0.,1.,0.)))),sp2.y);float st2=smoothstep(.45,.75,nzF5(vec2(a2*7.,uT*.008)));c=mix(c,c*vec3(.8,.78,.88),st2*lw2*.35*smoothstep(.0,.08,vD.y)*smoothstep(.7,.1,vD.y));}}
 if(uRay>.01){vec3 sp=normalize(vD-uSunD*dot(vD,uSunD));
float an=atan(dot(sp,normalize(cross(uSunD,vec3(0.,1.,0.)))),sp.y);
float rays=smoothstep(.55,.9,nzF5(vec2(an*8.,uT*.01)))*pow(max(dot(vD,uSunD),0.),3.)*smoothstep(-.02,.15,vD.y);
c+=vec3(1.,.86,.62)*rays*uRay*.5*(1.+1.4*smoothstep(.0,-.15,vD.y-uSunD.y)*smoothstep(.15,.4,uSunD.y));
}if(uLt>.01){float lg=pow(max(dot(vD,normalize(uLd)),0.),18.)*smoothstep(.0,.04,vD.y)*smoothstep(.3,.06,vD.y);
c+=vec3(.85,.85,1.)*lg*uLt*1.4;
}
`;
// 虹
const SKY_FS_RAINBOW = ` if(uRb>.01){vec3 anti=normalize(-uSunD);
float ang=acos(clamp(dot(vD,anti),-1.,1.));
float band=(ang-.70)/.035;
vec3 rb=clamp(vec3(1.-abs(band-1.),1.-abs(band),1.-abs(band+1.)),0.,1.);
c+=rb*.22*uRb*smoothstep(.0,.05,vD.y)*smoothstep(-.4,.6,band+1.6)*(1.-smoothstep(1.6,2.2,abs(band)));
}
`;
// 夕焼け・明け方の色の層・地平のにじみ
const SKY_FS_TWILIGHT = ` float lw_=smoothstep(.34,.08,uSunD.y)*smoothstep(-.16,.0,uSunD.y)*uTw;
 /* 朝夕の色の層：太陽の側は地平の淡い金から桃、紫、青へ。反対の側は青みの影の上に、うすい桃の帯。
    空の地の色（橙と青）をそのまま混ぜると灰桃色に濁るので、間の色を層として決めて重ねる。日が高いほど層は地平に寄る（2026年12月） */
 if(lw_>.0){float s_=.5+.5*dot(normalize(vec3(vD.x,0.,vD.z)+1e-5),normalize(vec3(uSunD.x,0.,uSunD.z)+1e-5));s_=s_*s_*(3.-2.*s_);
 float y_=y*(1.45+1.6*smoothstep(.03,.25,uSunD.y));
 vec3 ly=mix(mix(vec3(.6,.52,.64),vec3(1.,.74,.44),s_),mix(vec3(.8,.56,.62),vec3(1.,.69,.52),s_),smoothstep(.0,.13,y_));
 ly=mix(ly,mix(vec3(.58,.54,.72),vec3(.82,.68,.72),s_),smoothstep(.09,.26,y_));
 ly=mix(ly,mix(vec3(.32,.44,.72),vec3(.44,.56,.78),s_),smoothstep(.2,.48,y_));
 ly=mix(ly,vec3(.2,.31,.6),smoothstep(.45,1.,y_));
 ly=mix(ly,vec3(.92,.76,.72),.3*uHzS*smoothstep(.5,.0,y_));/* 春の霞：淡く */
 c=mix(c,ly*mix(.42,1.,smoothstep(-.12,.05,uSunD.y)),lw_*.82);
 c+=vec3(1.,.8,.5)*(pow(sd,10.)*.2+pow(sd,60.)*.24)*lw_*smoothstep(-.06,.02,uSunD.y);}
 c+=uHor*.22*exp(-y*45.)*(1.-uDark)*smoothstep(-.1,.15,uSunD.y);
 // 明け方の色の層：地平の橙から桃、紫、藍へ細かく重なる
 {float dw=smoothstep(-.32,-.08,uSunD.y)*smoothstep(.06,-.02,uSunD.y)*uTw*mix(.5,1.,smoothstep(-.3,.6,dot(normalize(vec3(vD.x,0.,vD.z)),normalize(vec3(uSunD.x,0.,uSunD.z)+1e-4))));
 vec3 l1=vec3(1.,.55,.28),l2=vec3(.98,.62,.6),l3=vec3(.62,.52,.78),l4=vec3(.2,.24,.48);
 vec3 dc2=mix(l1,l2,smoothstep(.0,.05,y));dc2=mix(dc2,l3,smoothstep(.05,.14,y));dc2=mix(dc2,l4,smoothstep(.14,.4,y));
 c=mix(c,dc2,dw*.55*smoothstep(.6,.0,y));}
 c+=vec3(.1,.1,.09)*exp(-y*16.)*smoothstep(-.1,.2,uSunD.y)*(1.-uDark);
`;
// 雪雲・雨の柱
const SKY_FS_WEATHER = ` if(uSnowCap>.01){float west=smoothstep(-.15,-.75,vD.x);float az=atan(vD.z,vD.x),az2=az-sign(az)*6.2832,ww=smoothstep(2.5,3.1416,abs(az))*.5;float sc=smoothstep(.45,.7,mix(nzF5(vec2(az*5.+uT*.003,vD.y*14.)),nzF5(vec2(az2*5.+uT*.003,vD.y*14.)),ww))*smoothstep(.03,.07,vD.y)*smoothstep(.26,.1,vD.y);c=mix(c,vec3(.58,.61,.66)*(1.-uDark*.7),clamp(sc*west*1.8,0.,.95)*uSnowCap);c=mix(c,vec3(.68,.7,.74)*(1.-uDark*.7),uSnowCap*.35*smoothstep(.5,.0,y));}
 if(uShaft>.01){float az=atan(vD.z,vD.x),az2=az-sign(az)*6.2832,ww=smoothstep(2.5,3.1416,abs(az))*.5;float sh_=smoothstep(.55,.85,mix(nzF5(vec2(az*2.2,uT*.002)),nzF5(vec2(az2*2.2,uT*.002)),ww))*smoothstep(.62,.9,mix(nzF5(vec2(az*9.,vD.y*3.+uT*.01)),nzF5(vec2(az2*9.,vD.y*3.+uT*.01)),ww))*smoothstep(.0,.03,vD.y)*smoothstep(.2,.05,vD.y);c=mix(c,vec3(.48,.52,.58)*(1.-uDark*.5),sh_*uShaft*.7);}
`;
// 飛行機雲・金星
const SKY_FS_OBJECTS = ` if(uCon.w>.01){float az=uCon.x,el=uCon.y;vec3 a=normalize(vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)));vec3 b=normalize(vec3(cos(az+1.1)*cos(el+.08),sin(el+.08),sin(az+1.1)*cos(el+.08)));vec3 hd=normalize(mix(a,b,uCon.z));vec3 n2=normalize(cross(a,b));float dl=abs(dot(vD,n2));float on_=dot(cross(a,vD),n2)>0.&&dot(cross(vD,hd),n2)>0.?1.:0.;float age=1.-clamp(acos(clamp(dot(vD,hd),-1.,1.))/(1.2*uCon.z+.001),0.,1.);float wid=mix(.0012,.006,1.-age);c=mix(c,vec3(1.),smoothstep(wid,0.,dl)*on_*(.25+.55*age)*uCon.w*(1.-uDark));}
 if(uVenus>.01){vec3 vd=normalize(vec3(.85,.16,.2));c+=vec3(1.,.97,.9)*(smoothstep(.99997,1.,dot(vD,vd))*2.5+pow(max(dot(vD,vd),0.),4000.)*.6)*uVenus;}
`;
// 夜：流れ星・星と瞬き・天の川
const SKY_FS_NIGHT = ` float nt=smoothstep(.05,-.15,uSunD.y);
 if(uMet.w>.01){float az=uMet.x,el=uMet.y;vec3 a=normalize(vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)));vec3 b=normalize(vec3(cos(az+.18)*cos(el-.09),sin(el-.09),sin(az+.18)*cos(el-.09)));vec3 hd=normalize(mix(a,b,uMet.z));vec3 nrm2=normalize(cross(a,b));float dl=abs(dot(vD,nrm2));float along=dot(cross(a,vD),nrm2)>0.&&dot(cross(vD,hd),nrm2)>0.?1.:0.;float tail=1.-clamp(acos(clamp(dot(vD,hd),-1.,1.))/(.2*uMet.z+.001),0.,1.);c+=vec3(.9,.95,1.)*smoothstep(.0012,.0,dl)*along*pow(tail,1.5)*uMet.w*nt*1.6;}
 if(nt>0.){
 vec2 sp_=vD.xz/(vD.y+.25);
float h1=fract(sin(dot(floor(sp_*160.),vec2(12.9,78.2)))*43758.5),h2=fract(sin(dot(floor(sp_*70.),vec2(39.3,11.1)))*24634.6);
 vec2 f1=fract(sp_*160.)-.5,f2=fract(sp_*70.)-.5;
float tw_=.55+.45*sin(uT*(3.+fract(h1*53.)*5.)+h1*90.);tw_=mix(1.,tw_,1.-smoothstep(.05,.45,y));
float st=tw_*step(mix(.992,.984,uWin),h1)*(.3+.7*fract(h1*91.))*smoothstep(.25,.0,length(f1))+step(mix(.997,.993,uWin),h2)*(1.3+uWin*.8)*smoothstep(.22,.0,length(f2));
 // 天の川：天の北極（北の空、高さ35°）のまわりを、夜の時刻と季節でゆっくり回る
 vec3 pol_=normalize(vec3(0.,.574,-.819)),m0_=normalize(vec3(.55,.35,-.75));vec3 mwd=m0_*cos(uMwA)+cross(pol_,m0_)*sin(uMwA)+pol_*dot(pol_,m0_)*(1.-cos(uMwA));
// むらは帯に沿った座標で取る（水平の座標で取ると、地平線の近くで縦の筋やオーロラのように伸びた）。中ほどに暗い筋（暗黒星雲）
// 帯に沿う向き（mq_ の2成分のうち、よく変わる方）と、帯を横切る向き（mu_）の2次元でむらを取る
vec3 ma_=normalize(cross(mwd,pol_)),mb_=cross(mwd,ma_);vec2 mq_=vec2(dot(vD,ma_),dot(vD,mb_));float mu_=dot(vD,mwd);float mwt_=mq_.x*mq_.x/(dot(mq_,mq_)+1e-4);
float mw=exp(-pow(mu_*4.,2.))*(.55+.45*mix(nzF5(vec2(mq_.x,mu_)*7.),nzF5(vec2(mq_.y,mu_)*7.+5.),mwt_))*uMw*(.75+.5*smoothstep(.35,.75,mix(nzF5(vec2(mq_.x,mu_)*20.+3.),nzF5(vec2(mq_.y,mu_)*20.+8.),mwt_)))*(1.-.45*exp(-pow((mu_-.03*(nzN(mq_*5.)-.5))*22.,2.))*smoothstep(.3,.7,nzN(mq_*3.+1.)));
 st+=step(.97,h1)*mw*.9*smoothstep(.25,.0,length(f1));
c+=vec3(.55,.6,.8)*mw*.06*nt*(1.-uDark);
 c=mix(c,mix(mix(vec3(.035,.045,.085),vec3(.08,.14,.32),uMoonL),mix(vec3(.004,.006,.018),vec3(.01,.02,.08),uMoonL),pow(y,.6)),nt*.9);
c+=mw*nt*vec3(.05,.055,.08)*(1.-uDark);
 c+=vec3(.22,.2,.28)*mw*nt*smoothstep(.05,.35,y)*(1.-cl*.8);
 c+=mix(vec3(1.,.85,.7),vec3(.75,.85,1.),fract(h1*37.+h2*11.))*st*3.2*uStar*smoothstep(.04,.3,y)*nt*(1.-cl*.7);
 c+=vec3(1.,.62,.35)*exp(-y*9.)*nt*.45;
 }
`;
// 仕上げ：地平を地平色に溶かす
const SKY_HAZE = "smoothstep(.2,0.,y)*.75";
const SKY_FS_FINISH = `c=mix(c,uHor,${SKY_HAZE}*(1.-.75*lw_));
`;
// 入道雲を重ねる順番：立体の入道雲は、光芒・夕焼けの色の層・星などを描いた「あと」に重ねる
// （雲はそれらより手前にあるので、雲が隠す。先に描くと、光の筋が雲を透け、夕方の雲が空の色に溶けて板のように透けて見えた。2026年12月）。
// 夜は、これまでと同じく雲を夜空に沈める（夜の色を9割かぶせていた分を、雲の濃さで。nt は SKY_FS_NIGHT で決まる）。
// 月は夜空の色（SKY_FS_NIGHT）のあとに描く（先に描くと、夜の色が9割かぶさって、夜には月が見えなかった。2026年12月）。
// 地平のにじみ（SKY_FS_FINISH）は雲の前に描き、雲には雲の絵の中でかける（昼は半分ほど。低い雲の底と陰が白く消えないように）。これまでの平らな雲（低い画質）は、もとの順番のまま
const SKY_ORDER =
  QUALITY.cloudSteps > 0
    ? [SKY_FS_RAYS, SKY_FS_TWILIGHT, SKY_FS_WEATHER, SKY_FS_OBJECTS, SKY_FS_NIGHT, SKY_FS_MOON, SKY_FS_FINISH, SKY_FS_CUMULUS, SKY_FS_RAINBOW].join("\n")
    : [SKY_FS_CUMULUS, SKY_FS_RAYS, SKY_FS_RAINBOW, SKY_FS_TWILIGHT, SKY_FS_WEATHER, SKY_FS_OBJECTS, SKY_FS_NIGHT, SKY_FS_MOON, SKY_FS_FINISH].join("\n");
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(9000, 32, 16),
  new THREE.ShaderMaterial({
    uniforms: skyU,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vD;void main(){vD=normalize(position);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w;}`,
    fragmentShader: `${SKY_FS_HEAD}void main(){
${SKY_FS_BASE}
${SKY_FS_SUN}
${SKY_FS_CLOUDS}
${SKY_ORDER}
gl_FragColor=vec4(c,1.);
}`,
  }),
);
skyDome.renderOrder = 50; // 山・水・建物（透けない物）のあとに描く：それらに隠れる画素では、空の色の計算（重い）をしない
skyDome.frustumCulled = false;
scene.add(skyDome);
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
const hemi = new THREE.HemisphereLight(0xcfe3f0, 0x46523a, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
scene.add(sun);
sun.castShadow = true;
sun.shadow.mapSize.set(QUALITY.shadowMap, QUALITY.shadowMap);
Object.assign(sun.shadow.camera, {
  left: -QUALITY.shadowRange,
  right: QUALITY.shadowRange,
  top: QUALITY.shadowRange,
  bottom: -QUALITY.shadowRange,
  near: 1,
  far: 300,
});
sun.shadow.bias = -0.0005;
scene.add(sun.target);
