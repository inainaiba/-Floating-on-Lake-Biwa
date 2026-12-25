// ---------- 山肌の色のシェーダー（TERR_FS_*）：地形の材質（16-terrain-2-mesh.js）に差し込む。処理の順に、傾き→岩肌→浜→森→紅葉→冬→季節のむら→霞→夜
// 平地の絵（道と田。23b-land-picture.js）：家のまわりの細かい絵・その外・湖全体の3枚を、縁でつないで読む。a は塗ってある濃さ
const LAND_U = { tLd0: { value: null }, tLd1: { value: null }, tLd2: { value: null }, uLd0: { value: new THREE.Vector4() }, uLd1: { value: new THREE.Vector4() }, uLd2: { value: new THREE.Vector4() } };
const LAND_GLSL = `uniform sampler2D tLd0,tLd1,tLd2;uniform vec4 uLd0,uLd1,uLd2;
// 近く・中ほど・遠くの3枚。境目の帯でだけ2枚を読んで混ぜる
vec4 landPic(vec2 p){vec2 a=(p-uLd0.xy)*uLd0.zw,b=(p-uLd1.xy)*uLd1.zw,c=(p-uLd2.xy)*uLd2.zw;
float wa=smoothstep(.49,.42,max(abs(a.x),abs(a.y))),wb=smoothstep(.49,.42,max(abs(b.x),abs(b.y)));vec4 v=vec4(0.);
if(wa<1.){if(wb<1.)v=texture2D(tLd2,c+.5);if(wb>0.)v=mix(v,texture2D(tLd1,b+.5),wb);}
return wa>0.?mix(v,texture2D(tLd0,a+.5),wa):v;}
`;
// 傾きによる明暗
const TERR_FS_SLOPE = `// カメラのまわりの細かい網目（nearPatch）がある所では、粗い地形は下に沈めて描く（vNear：0 粗い地形・1 細かい網目・2 島）
// （粗い地形は頂点の計算で網目の下へ沈めてあるので、ここでは切り抜かない）
// ── 山肌の色の重なり ──
// 傾き → 岩肌 → 低地と浜 → 田の区画 → 森（杉林・樹冠・新緑と深緑）→ 紅葉 → 冬枯れと雪 → 霞・雲の影・山の縁の光
vec3 nrm=normalize(cross(dFdx(vec3(vXZ.x,vH,vXZ.y)),dFdy(vec3(vXZ.x,vH,vXZ.y))));
if(nrm.y<0.)nrm=-nrm;
// 山ひだ：実際の標高から作った絵（16-terrain-1b-relief.js）。向き（xy）と谷の暗さ（z：0.5 が平ら、小さいほど谷、大きいほど尾根）。
// 島（vNear 2）は自前の細かい形があるので使わない。絵が届くまでは、粗い地形の向きのまま
float fwT=length(fwidth(vXZ)); // 画面の1画素が覆う地面の幅：細かい模様は、これより細かくなる距離で平均の色へ溶かす（遠い山が砂嵐のように見えないよう）
vec3 wn=normalize(vWN); // 頂点の間でなめらかにつないだ向き
float rk=uRelOn*step(vNear,1.5)*smoothstep(1.5,8.,vH);
vec3 rl=vec3(.5);
if(rk>0.){rl=mix(rl,texture2D(tRel,(vXZ-uRelM.xy)*uRelM.zw).xyz,rk);
 vec3 rN=vec3(rl.x*2.-1.,0.,rl.y*2.-1.);rN.y=sqrt(max(1.-dot(rN.xz,rN.xz),.02));
 nrm=normalize(mix(nrm,rN,rk));wn=normalize(mix(wn,rN,rk));}
TN=wn; // 光を当てる向き（森では樹冠のふくらみを足す。16-terrain-2-mesh.js で使う）
float rocc=smoothstep(.5,.08,rl.z),ridg=smoothstep(.5,.9,rl.z);
vec3 nrmE=normalize(vec3(nrm.x*3.,nrm.y,nrm.z*3.));
float slope=1.-abs(nrm.y);
diffuseColor.rgb*=.78+.5*smoothstep(.0,.6,1.-slope)*.25+.12;
`;
// 岩肌（急な斜面）
const TERR_FS_ROCK = `// 岩肌（急な斜面）
{float rn=nzN(vXZ*.08);
vec3 rock=mix(vec3(.38,.37,.34),vec3(.55,.53,.49),rn)*(.85+.3*mix(fract(sin(dot(floor(vXZ*.7),vec2(3.1,8.7)))*61.),.5,smoothstep(.25,.7,fwT*.7)));
diffuseColor.rgb=mix(diffuseColor.rgb,rock,smoothstep(mix(.42,.58,rk),mix(.75,.88,rk),slope)*(.45+.4*rn)*smoothstep(10.,40.,vH));
}diffuseColor.rgb*=.97;
float mic=.5+.5*sin(vXZ.x*3.1+sin(vXZ.y*2.7)*2.)*sin(vXZ.y*2.9+sin(vXZ.x*3.3));
mic=mix(mic,fract(sin(dot(floor(vXZ*9.),vec2(12.9,4.1)))*437.),.5);
diffuseColor.rgb*=.9+mic*.2*smoothstep(90.,8.,length(cameraPosition.xz-vXZ));
diffuseColor.rgb*=.85+.15*smoothstep(0.,40.,vH);
diffuseColor.rgb+=vec3(.08,.04,.0)*uLow*smoothstep(20.,120.,vH);
`;
// 浜（砂・礫・岩）と水際の濡れた帯
const TERR_FS_SHORE = `// 浜（砂・礫・岩）と水際の濡れた帯
// 岸の種類は、実際の岸から（15b-shore-kinds.js）：kd_.r 砂〜礫〜岩、gr_ 草の土手（浜はごく狭く、草が水際まで来る）
float beach=0.,gr_=0.,sk=0.;
if(vH<1.8){vec4 kd_=textureLod(tKd,(vXZ-uKd.xy)*uKd.zw,0.);sk=clamp(kd_.r+(nzN(vXZ*.03+7.)-.5)*.22,0.,1.);gr_=smoothstep(.3,.7,kd_.g+(nzN(vXZ*.018)-.5)*.35);
beach=1.-smoothstep(.9-.5*gr_,1.12-.46*gr_+.3*nzN(vXZ*.05)*(1.-.4*gr_),vH+(nzN(vXZ*.6)-.5)*.12);}
if(beach>0.){ // 山の画素では計算しない
float pb=mix(nzN(vXZ*1.9),.5,smoothstep(.2,.7,fwT)),pg=mix(nzN(vXZ*7.3+4.),.5,smoothstep(.05,.25,fwT));pb=pb*.6+pg*.4;
vec3 sand=mix(vec3(.54,.47,.36),vec3(.7,.62,.48),.3+.4*nzN(vXZ*.21)+.5*(pb-.5)),grav=mix(vec3(.36,.35,.33),vec3(.58,.56,.52),pb),rock=mix(vec3(.24,.23,.22),vec3(.46,.44,.41),pb*pb);
vec3 bc=mix(mix(sand,grav,smoothstep(.22,.42,sk)),rock,smoothstep(.62,.82,sk));bc=mix(bc,mix(vec3(.3,.28,.2),vec3(.46,.42,.3),pb),gr_);
// 波のとどく所は濡れて、ひと色濃く沈む。その上には、波が残していった草や木の切れ端が細く並ぶ
bc*=1.-.42*smoothstep(.27,.1,vH+(nzN(vXZ*.35)-.5)*.14);
bc*=1.-.3*smoothstep(.05,.0,abs(vH-.46-(nzN(vXZ*.12)-.5)*.3))*smoothstep(.45,.75,nzN(vXZ*2.3+8.));
diffuseColor.rgb=mix(diffuseColor.rgb,bc,beach*.92);
}vec2 pq=vXZ*.06,pi=floor(pq),pf=fract(pq);
pf=pf*pf*(3.-2.*pf);
float ha=fract(sin(dot(pi,vec2(17.1,31.7)))*4375.5),hb=fract(sin(dot(pi+vec2(1,0),vec2(17.1,31.7)))*4375.5),hc=fract(sin(dot(pi+vec2(0,1),vec2(17.1,31.7)))*4375.5),hd=fract(sin(dot(pi+1.,vec2(17.1,31.7)))*4375.5);
float pn=mix(mix(ha,hb,pf.x),mix(hc,hd,pf.x),pf.y);
float flt=0.,pn2=nzN(vXZ*.11+3.);
vec3 low=mix(vec3(.36,.45,.25),vec3(.5,.47,.32),pn);
// 平らな低地（湖のまわりの平野）：田と道は、この上に絵で重ねる（landPic）。ここは、その間に見える草地（冬は枯れ草の色）
{flt=smoothstep(.06,.02,length(wn.xz))*smoothstep(60.,25.,vH);
diffuseColor.rgb=mix(diffuseColor.rgb,low*(.9+pn2*.2),max((1.-smoothstep(1.,6.,vH))*.75,flt*.8)*(1.-beach));
vec3 grs=mix(vec3(.2,.27,.085),vec3(.42,.36,.2),clamp(uWin*1.7,0.,1.))*(.8+.25*pn+.2*(pn2-.5));
diffuseColor.rgb=mix(diffuseColor.rgb,grs,flt*.9*smoothstep(.95,1.3,vH+.25+.45*gr_)*(1.-beach));
}diffuseColor.rgb*=.95+pn*.1;
// 近くの草地：株のむらと、乾いた葉の筋。細かいむらは、遠くへ行くほど平らに（ちらつかない）
{float gn_=smoothstep(130.,40.,length(cameraPosition.xz-vXZ))*(1.-beach)*(1.-min(1.,uSnow))*smoothstep(9.,4.,vH);if(gn_>0.&&uRf<.5){
float g1=mix(nzN(vXZ*2.1+5.),.5,smoothstep(.15,.6,fwT)),g2=mix(nzN(vec2(vXZ.x*9.+vXZ.y*3.,vXZ.y*5.-vXZ.x*2.)),.5,smoothstep(.04,.16,fwT)),g3=nzN(vXZ*.37+11.),gh=g3*.34+g1*.38+g2*.28;
vec3 gc=diffuseColor.rgb*(.44+1.02*gh);gc=mix(gc,gc*vec3(1.2,1.08,.88),smoothstep(.45,.75,g3*.6+g1*.4)*.45);diffuseColor.rgb=mix(diffuseColor.rgb,gc,gn_);}}
vec2 cq=vXZ*.45,ci=floor(cq),cf=fract(cq);
cf=cf*cf*(3.-2.*cf);
float ca=fract(sin(dot(ci,vec2(12.7,47.3)))*2753.1),cb=fract(sin(dot(ci+vec2(1,0),vec2(12.7,47.3)))*2753.1),cc_=fract(sin(dot(ci+vec2(0,1),vec2(12.7,47.3)))*2753.1),cd=fract(sin(dot(ci+1.,vec2(12.7,47.3)))*2753.1);
float cn=mix(mix(ca,cb,cf.x),mix(cc_,cd,cf.x),cf.y);
cn=mix(cn,.5,smoothstep(.25,.7,fwT*.45));
`;
// 森（杉林・樹冠・新緑と深緑）
const TERR_FS_FOREST = `// 森
float wood=smoothstep(1.2,3.,vH)*(1.-smoothstep(.75,.95,slope));
wood*=1.-flt;
float nrW=smoothstep(700.,120.,length(cameraPosition.xz-vXZ)); // 近い山ほど1：近くに立つ木の色に、山肌の明るさをそろえる
// 樹冠の絵（CROWN：xy ふくらみの向き・z 高さ・w 木ごとの番号）を大きさを変えて2枚重ねる。遠くでは絵が自然にならされて、ちらつかない
// 真上から貼るだけだと、急な斜面で縦に引き伸びて「緑の布」に見える。斜面の急な所ほど、横（東西・南北）から貼った絵に替える
vec4 k1=vec4(.5),k2=vec4(.5);bool wd_=wood>0.||uSnow>0.;if(wd_){k1=texture2D(tCrown,vXZ*.0125);if(uRf<.5)k2=texture2D(tCrown,mat2(.8,.6,-.6,.8)*vXZ*.0039+.31);}
vec3 kn_=vec3((k1.xy*2.-1.)*.9+(k2.xy*2.-1.)*.6,0.).xzy; // ふくらみの向き（世界の向きで）
if(wd_&&uRf<.5){vec3 tp_=wn*wn;tp_*=tp_;tp_=max(tp_-vec3(.02,0.,.02)*tp_.y,0.);tp_/=tp_.x+tp_.y+tp_.z; // ゆるい斜面では横の絵を読まない（.02：傾き約20度から効き始める）
float hs_=vH+vXZ.x*.23+vXZ.y*.17;vec2 ua_=vec2(vXZ.y,hs_),ub_=vec2(vXZ.x,hs_);vec4 s1=k1*tp_.y,s2=k2*tp_.y;kn_*=tp_.y;
if(tp_.x>0.){vec4 a1=texture2D(tCrown,ua_*.0125+.37),a2=texture2D(tCrown,ua_*.0039+.13);vec2 an_=(a1.xy*2.-1.)*.9+(a2.xy*2.-1.)*.6;s1+=a1*tp_.x;s2+=a2*tp_.x;kn_+=vec3(0.,an_.y,an_.x)*tp_.x;}
if(tp_.z>0.){vec4 b1=texture2D(tCrown,ub_*.0125+.71),b2=texture2D(tCrown,ub_*.0039+.57);vec2 bn_=(b1.xy*2.-1.)*.9+(b2.xy*2.-1.)*.6;s1+=b1*tp_.z;s2+=b2*tp_.z;kn_+=vec3(bn_.x,bn_.y,0.)*tp_.z;}
k1=s1;k2=s2;}
float cg_=1.+1.6*smoothstep(.25,1.1,fwT)*(1.-smoothstep(3.,7.,fwT));k1=clamp((k1-vec4(.5,.5,.52,.5))*cg_+vec4(.5,.5,.52,.5),0.,1.);
{// 林の種類：杉・ヒノキの植林は中腹から下にまとまって、尾根は広葉樹
float sp=nzN(vXZ*.011)*.55+nzN(vXZ*.045+4.)*.45,ced=smoothstep(.53,.57,nzN(vXZ*.016+9.)*.6+nzN(vXZ*.055)*.25+nzN(vXZ*.21+3.)*.15-ridg*.2+.05+(k1.w-.5)*.03)*smoothstep(4.,20.,vH);
vec3 wc=mix(vec3(.105,.17,.065),vec3(.235,.315,.115),smoothstep(.2,.8,sp*.55+k1.w*.3+k2.w*.15));
wc=mix(wc,vec3(.07,.125,.078)*(.85+.3*k1.w),ced*.8);
wc=mix(wc,wc*vec3(1.4,1.45,1.)+vec3(.03,.04,.015),max(uSpr,0.)*.6*(1.-ced*.8)*smoothstep(uSpr*1.2+.05,uSpr*1.2-.15,clamp(vH/${(700 * S * VEX).toFixed(2)},0.,1.)-k1.w*.12)); // 新緑は麓から上へ
wc*=1.+min(uSpr,0.)*.14;
// 紅葉：山の上から降りてくる。広葉樹の木ごとに、黄土・橙・まれに赤
if(uAut>0.){float hq=clamp(vH/${(650 * S * VEX).toFixed(2)},0.,1.),au=smoothstep(0.,.25,uAut*1.3-1.05+hq+(sp-.5)*.5+(k1.w-.5)*.35)*(1.-ced*.94)*smoothstep(${(15 * S * VEX).toFixed(2)},${(70 * S * VEX).toFixed(2)},vH);
 vec3 ac=mix(vec3(.4,.2,.065),vec3(.44,.33,.1),smoothstep(.25,.75,k1.w*.6+k2.w*.4));ac=mix(ac,vec3(.4,.105,.05),step(.86,k1.w)*(1.-smoothstep(.6,2.,fwT)));
 wc=mix(wc,ac*(.75+.5*sp),au*min(1.,uAut*1.1)*.72);}
// 冬：葉を落とした広葉樹の林は、枝の灰茶色。杉とヒノキは暗い緑のまま残る
wc=mix(wc,mix(vec3(.17,.14,.112),vec3(.24,.198,.15),clamp(sp*.6+k1.w*.4,0.,1.)),min(1.,uWin*1.7)*(1.-ced*.93)*.82);
wc*=(.42+.8*k1.z)*(.74+.52*k2.z)*1.18; // 樹冠の間は暗く
// すぐ近くの林の下：樹冠の絵を引き伸ばすと、芝生のようになめらかに見える。下草と落ち葉の細かなむらに替える
float und=wood*smoothstep(150.,45.,length(cameraPosition.xz-vXZ))*(1.-min(1.,uSnow));if(und>0.&&uRf<.5){vec2 uq=vXZ+vec2(vH*.83,vH*-.61);vec4 u1=texture2D(tCrown,uq*.093+.21),u2=texture2D(tCrown,mat2(.6,.8,-.8,.6)*uq*.031+.57);
 float uh=u1.z*.65+u2.z*.35;vec3 uc=mix(vec3(.1,.088,.05),mix(vec3(.12,.165,.062),vec3(.18,.235,.085),u1.w),smoothstep(.3,.62,uh+(u2.w-.5)*.3));
 uc=mix(uc,mix(vec3(.15,.115,.075),vec3(.24,.185,.11),uh),max(clamp(uWin*1.5,0.,1.),uAut*.6))*(.55+.75*uh);
 wc=mix(wc,uc,und*.85);kn_=mix(kn_,vec3(u1.x*2.-1.,0.,u1.y*2.-1.)*.8,und*.85);}
diffuseColor.rgb=mix(diffuseColor.rgb,wc,wood*.96);
TN=normalize(wn+kn_*wood);}
// 山ひだの細部の陰影：森の色で塗り替えたあとに、沢の底を暗く、その間の尾根をわずかに明るく（上の rocc）
diffuseColor.rgb*=1.-.5*rocc+.14*ridg;
// 尾根は明るく乾いた色、谷は暗く湿った色（山ひだ）
{float cvv=clamp(vCv,-1.,1.),land_=smoothstep(3.,14.,vH);
diffuseColor.rgb*=1.+land_*(cvv>0.?cvv*.22:cvv*.3);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.06,1.03,.9),land_*max(cvv,0.)*.5);
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.95,1.02),land_*max(-cvv,0.)*.6);}diffuseColor.rgb*=1.-wood*(.28-.2*nrW)*(1.-uSnow*.5*(1.-uSnow*smoothstep(90.,120.,vH)));
`;
// 冬枯れと雪
const TERR_FS_WINTER = `// 冬枯れと雪
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.92,.75),uWin);
// 道と田（映り込みでは省く）。雪の日は、この上に雪が積もる
float ldA=0.;if(uRf<.5){vec4 lp=landPic(vXZ);ldA=lp.a;if(lp.a>.01){vec3 lc=lp.rgb/lp.a;lc*=lc;
// 青みの勝つ色は、水を張った田と川（川は半分ほど）の印：その分を泥の色に戻し、空の映り込みは光を当てたあとに重ねる（TERR_FS_LIT）
wtr_=clamp((lc.b-max(lc.r,lc.g))*2.63,0.,1.);lc=mix((lc-wtr_*vec3(.1,.12,.5))/max(1.-wtr_,.12),vec3(.1,.085,.06),smoothstep(.6,.95,wtr_));lc=max(lc,0.);wtr_*=lp.a;
diffuseColor.rgb=mix(diffuseColor.rgb,lc,lp.a);TN=normalize(mix(TN,vec3(0.,1.,0.),lp.a*.8*smoothstep(.9,.98,wn.y)));}}
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.92,.94)*(.85+.15*mic),uSL*(1.-.26*ldA)*(1.-min(1.,wtr_*1.8))*(1.-smoothstep(.55,.9,slope))*smoothstep(.3,1.2,vH));
float snw_=min(1.,uSnow*1.15)*smoothstep(0.,${(260 * S * VEX).toFixed(2)},vH-mix(${(1000 * S * VEX).toFixed(2)},${(430 * S * VEX).toFixed(2)},uSnow)+(k1.w*.4+k2.w*.3+nzN(vXZ*.03+2.)*.3-.5+rocc*.25)*${(220 * S * VEX).toFixed(2)});
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.94,.96)*(.8+.2*k1.z),snw_*(.72+.28*k1.z)); // 木の間から、木の影がのぞく
`;
// 遠くの霞・雲の影・朝夕の山の縁の光
// 山肌の季節のむら（控えめに）：4月は斜面に点々と山桜の淡い桃色、5〜6月は新緑の明るい黄緑の濃淡、
// 12〜2月は中腹から上に薄く雪がまだらに残る（山頂の雪とは別に）
const TERR_FS_SEASON = `{float lnd=smoothstep(30.,90.,vH)*(1.-smoothstep(${(900 * S * VEX).toFixed(2)},${(1100 * S * VEX).toFixed(2)},vH));
 if(uSea.x>0.){vec2 rq=vec2(vXZ.x*.8-vXZ.y*.6,vXZ.x*.6+vXZ.y*.8);float sk=smoothstep(.48,.85,nzN(vXZ*.05)*.45+nzN(rq*.021+9.1)*.3+nzN(rq*.13)*.25*(1.-smoothstep(.3,.8,fwT*.13))+.125*smoothstep(.3,.8,fwT*.13))*smoothstep(.35,.65,nzN(rq*.009+5.1));
  // 白い点ではなく、林の中の淡い桃色のかたまり（大きさの違うむらを重ねて縁をやわらかく、暗い所の明暗も残す）
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.4+vec3(.52,.36,.41),sk*lnd*uSea.x*${glf(LOOK.sakuraHill)});}
 if(uSea.y>0.){float sh=nzN(vXZ*.018+2.3)*.65+nzN(vXZ*.07)*.35;diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.12,1.16,.92),vec3(.92,.98,.9),sh),lnd*uSea.y*.5);}
 if(uSea.z>0.){float dz=smoothstep(.55,.75,nzN(vXZ*.03+9.)*.6+nzN(vXZ*.12)*.4)*smoothstep(${(300 * S * VEX).toFixed(2)},${(550 * S * VEX).toFixed(2)},vH);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.9,.93),dz*uSea.z*.45);}
}`;
const TERR_FS_HAZE = `// 遠くの霞、雲の影、朝夕の山の縁の光
{float dc_=length(cameraPosition.xz-vXZ);
float hz=1.-exp(-dc_/${glf(LOOK.hazeDist)});
hz*=(.55+.45*smoothstep(5.,160.,vH));
{float cs=smoothstep(.35,.8,.5+.5*sin((vXZ.x+uCT*2.6)*.0045+sin(vXZ.y*.0031)*2.)*sin((vXZ.y+uCT*1.3)*.0038+sin(vXZ.x*.0027)*1.7));
diffuseColor.rgb*=(1.-cs*${glf(LOOK.cloudShadowLand)}*(1.-.45*ldA)*uCSh*clamp(uSunT.y*3.,0.,1.))*(1.+(1.-cs)*${glf(LOOK.sunlitBoost)}*uCSh*clamp(uSunT.y*3.,0.,1.));
float low=smoothstep(.22,.02,uSunT.y)*smoothstep(-.1,.02,uSunT.y);
vec2 sd2=normalize(uSunT.xz+1e-4);
float face=pow(max(dot(normalize(nrm.xz+1e-4),sd2),0.),2.)*smoothstep(.05,.5,1.-nrm.y);
diffuseColor.rgb+=vec3(1.,.55,.3)*face*low*smoothstep(40.,180.,vH)*.35;
}// 遠い山ほど、白いかすみではなく暗い青灰の影に沈む
// 霞は色と濃さだけ決めて（hzC_・hzA_）、光を当てたあとに重ねる（TERR_FS_LIT）。山ひだの明暗が霞にまで付くと、遠い山が白い縞に見えるため
{float h1=clamp(hz,0.,1.)*${glf(LOOK.hazeAmount)},g1=1.+.12*hz;hzA_=(1.-h1)*g1;hzC_=mix(uAirN,uAirF,smoothstep(${glf(LOOK.farDarkFrom)},${glf(LOOK.farDarkTo)},dc_))*h1*g1;}
// 空気の層：谷や山すそ（低い所）ほど霞がたまり、尾根が一枚ずつ浮かぶ。朝の霧の日は濃く
{float vf=(1.-smoothstep(8.,90.,vH))*smoothstep(40.,350.,dc_)*(.06+.16*uMist)*(1.-.7*flt);vf=clamp(vf,0.,1.);hzA_*=1.-vf;hzC_=hzC_*(1.-vf)+uHaze*1.18*vf;}
}`;
// 光を当てたあと：霞を、山ひだをごく淡くした山の明るさで重ねる
const TERR_FS_LIT = `if(wtr_>.01){vec3 vd_=vec3(vXZ.x,vH,vXZ.y)-cameraPosition;float dl_=length(vd_),rv_=smoothstep(.36,.5,wtr_)*smoothstep(.8,.64,wtr_);/* rv_：川と池（印が半分ほど）。田より暗い水で、さざ波がある */
float up_=clamp(-vd_.y/dl_+rv_*(nzN(vXZ*.5+vec2(uCT*.06,uCT*.02))+nzN(vXZ*1.3-uCT*.05)-1.)*.085*smoothstep(500.,40.,dl_),0.,1.),fr_=.04+.96*pow(1.-up_,4.);
vec3 sk_=mix(uHorT,uTopT,pow(mix(up_,up_*.6+.4,rv_),.6)*.7)*(1.-rv_*(.22+.4*smoothstep(.24,.04,up_)))/* 川と池：さざ波が少し上の空を映し、低く見るほど、向こう岸の木や山の影で暗い */*(.9+.2*nzF4(vXZ*.004+vec2(uCT*.0008,0.)));sk_=mix(sk_,dot(sk_,vec3(.3,.5,.2))*vec3(.93,1.01,1.07),.55-.35*rv_);outgoingLight=mix(outgoingLight,sk_,mix(wtr_*clamp(fr_*1.1+.3,0.,.96),min(1.,wtr_*1.8)*clamp(fr_*1.05+.06,0.,.82),rv_));} // 水を張った田は、空を映す
{vec3 nm_=normalize((viewMatrix*vec4(mix(normalize(vWN),wn,.22),0.)).xyz),L_=ambientLightColor;
#if NUM_DIR_LIGHTS>0
L_+=directionalLights[0].color*max(dot(nm_,directionalLights[0].direction),0.);
#endif
#if NUM_HEMI_LIGHTS>0
L_+=getHemisphereLightIrradiance(hemisphereLights[0],nm_);
#endif
outgoingLight=outgoingLight*hzA_+hzC_*(L_*RECIPROCAL_PI+uLT);}
`;
// 夜の山並み（霧をかけた後の色に重ねる。夜は光が弱く、色を変えても暗さに埋もれるため）：
// 月に向いた斜面に青白い光の縁、遠い稜線ほど夜空の地平の色に近づけて、重なる山を見分けられるように
// 比良の暮雪：冬の朝夕、日が低くなって山が影に沈んでも、山の上の雪は空の明かりを映して淡く浮かぶ
// （陰は青み、日を向いた所はほのかな薔薇色）。明るさの計算のあと、遠さの霞（fog）の前に
const TERR_FS_BOSETSU = `if(uSnow>0.){float tw_=smoothstep(.3,.04,uSunT.y)*smoothstep(-.16,-.03,uSunT.y);
 // 遠い山では、雪のまだら（1画素ほどの升）はちらつくので、大きめの形に：尾根や谷に沿ってうねる雪の線と、雪原と林のむら
 float sl_=vH+(nzN(vXZ*.02)-.5)*${(220 * S * VEX).toFixed(2)};
 float m_=mix(snw_,uSnow*smoothstep(${(600 * S * VEX).toFixed(2)},${(740 * S * VEX).toFixed(2)},sl_)*(.45+.55*smoothstep(.3,.7,nzN(vXZ*.045+3.7))),smoothstep(150.,500.,length(cameraPosition.xz-vXZ)));
 if(tw_*m_>0.){vec2 sd_=normalize(uSunT.xz+1e-4);float fc_=pow(max(dot(normalize(nrm.xz+1e-4),sd_),0.),2.)*smoothstep(.05,.5,1.-nrm.y)*smoothstep(-.12,0.,uSunT.y);
 vec3 sn_=linearToOutputTexel(vec4(uHaze*mix(vec3(.95,1.,1.12),vec3(1.25,.95,1.),fc_)*.9,1.)).rgb;
 gl_FragColor.rgb=mix(gl_FragColor.rgb,max(gl_FragColor.rgb,sn_),m_*tw_*${glf(LOOK.bosetsu)});}}
`;
const TERR_FS_NIGHT = `if(uNt>0.){float dn_=length(cameraPosition.xz-vXZ);vec2 md=normalize(uMoonT.xz+1e-4);
 float fm=pow(max(dot(normalize(nrm.xz+1e-4),md),0.),2.)*smoothstep(.05,.5,1.-nrm.y)*smoothstep(40.,180.,vH);
 vec3 hz_=linearToOutputTexel(vec4(uHaze*(1.15+.6*uMoonL),1.)).rgb;
 gl_FragColor.rgb+=vec3(.1,.12,.17)*fm*uMoonL*uNt*(1.-smoothstep(500.,5000.,dn_));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,hz_,uNt*smoothstep(200.,3500.,dn_)*.72);}`; // 作品の1単位は実寸4m（約0.8kmから14km先で地平の色へ）
