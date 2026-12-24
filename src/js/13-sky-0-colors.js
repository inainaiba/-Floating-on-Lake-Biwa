/* ---------- 空①：空の色（値 skyU・地平から天頂への色・月・太陽・朝夕の色の層） ----------
   水に映る空（14-water-1-look.js の skyC）も、ここの SKY_FS_BASE・SKY_FS_TWILIGHT・SKY_FS_FINISH を使う。
   ここで新しい値（uniform）を使うときは、水の uniform にも要る */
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
  uClr: { value: 1 }, // 夜の晴れぐあい：1 晴れ〜0 曇り・雨・雪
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
uniform float uT,uCloud,uDark,uTw,uCu,uMp,uCi,uRay,uLt,uRb,uStar,uClr,uHzS,uShaft,uSnowCap;uniform vec4 uMet;uniform vec4 uCon;uniform float uVenus;uniform float uMw;uniform float uMwA;uniform vec3 uMoonD;uniform float uVeil,uWin,uOb;uniform vec3 uCity;uniform float uMoonL;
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
c=c0_+(c-c0_)*(1.-cl*.7)*mix(.06,1.,uClr);/* 薄雲がかかると、星と同じだけ霞む */
c+=vec3(.34,.37,.44)*exp(-ld_*ld_/.03)*.16*(1.-uClr)*fullness*smoothstep(.05,-.1,uSunD.y)*(1.-uDark);/* 曇りの夜：雲の向こうの月のありかが、ぼんやり明るむ */
}`;
// 太陽：円盤・薄雲越しのにじみ・地平の茜
const SKY_FS_SUN = `c+=uSunC2*uVeil*(pow(sd,250.)*1.1+pow(sd,25.)*.35)*smoothstep(-.02,.08,uSunD.y);
c+=uSunC2*(1.-uVeil*.85)*(mix(pow(sd,1500.)*3.5,pow(sd,380.)*1.6,uHzS)+vec3(.35,-.15,-.3)*pow(sd,380.)*uHzS*.8+pow(sd,40.)*.2+pow(sd,6.)*.08+pow(sd,14.)*.22*uCloud);
c+=vec3(1.,.55,.3)*pow(max(dot(normalize(vec3(vD.x,0.,vD.z)),normalize(vec3(uSunD.x,0.,uSunD.z))),0.),6.)*smoothstep(.35,0.,y)*smoothstep(.35,0.,abs(uSunD.y))*.6;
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
// 仕上げ：地平を地平色に溶かす
const SKY_HAZE = "smoothstep(.2,0.,y)*.75";
const SKY_FS_FINISH = `c=mix(c,uHor,${SKY_HAZE}*(1.-.75*lw_));
`;
