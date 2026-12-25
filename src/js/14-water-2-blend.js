/* ---------- 水③：建物のまわり・泡・明るさ・映り込み・仕上げ（14-water-1-look.js の続き） ---------- */
// 建物のまわり
const W_FS_HOUSE = `// ── 建物のまわり：喫水の陰、波の斜面の陰影、建物の影、水際の泡 ──
float ub=length(vP.xz-uHouse.xy);
vec2 hso=uHouse.xy-normalize(uSun.xz+1e-4)*uHouse.z*.9/max(uSun.y,.25)*.6;
// 建物の影：日が低いほど長く伸びる（家から影の先までの線分への距離）
vec2 hsE=uHouse.xy-normalize(uSun.xz+1e-4)*uHouse.z*.55/max(uSun.y,${glf(LOOK.longShadowMinSun)});
float hs;{vec2 ab=hsE-uHouse.xy;float tt=clamp(dot(vP.xz-uHouse.xy,ab)/max(dot(ab,ab),1e-3),0.,1.);hs=smoothstep(uHouse.z*.8,uHouse.z*.3,length(vP.xz-uHouse.xy-ab*tt))*(1.-tt*.5);}
// 喫水の陰 × 波の斜面の陰影 × 建物の影 を一度に掛ける
// 建物のすぐ下の暗がり：床下に光が届かず、水が暗く、空も映らない
{float cont=smoothstep(uHouse.z*1.05,uHouse.z*.55,ub);body*=1.-.3*cont;skyR*=1.-.35*cont;}
// slV：陰影に使う波の傾き。水面を低い角度で見るとき、視線に対して横を向いた傾きは、見え方をほとんど変えない
// （そのまま使うと、視線の方へのびる波の列だけが残り、足もとから放射状に広がる筋に見える）
// 見下ろすときは、長い波の陰影を抑えて、短いさざ波の陰影を立てる（近くの水が、引き伸びたような大きな筋にならないように）
vec2 slS=mix(sl,sl*.45+fin_*1.5,smoothstep(.15,.6,V.y)),slV=vd_*dot(slS,vd_);slV+=(slS-slV)*mix(.05,.3,smoothstep(.2,.8,V.y));
body*=(1.-.38*smoothstep(uHouse.z*1.15,uHouse.z*.3,ub))*(.9+.22*clamp(dot(normalize(vec3(-slV.x,1.,-slV.y)),normalize(vec3(uSun.x,1.2,uSun.z))),0.,1.))*(1.-hs*.28*clamp(uSun.y*3.,0.,1.));
// 浅瀬では建物の影が湖底に落ち、水深の分だけ日の向こうへずれる
{float shal=smoothstep(5.,.3,dep);vec2 bo=hso-normalize(uSun.xz+1e-4)*dep*1.8/max(uSun.y,.3);float bsh=smoothstep(uHouse.z*1.1,uHouse.z*.35,length(vP.xz-bo));body*=1.-bsh*.38*shal*clamp(uSun.y*3.,0.,1.);}
if(uLowSun>0.){float msh=0.,mj_=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;vec2 sdir=normalize(uSun.xz+1e-4);float stp=55.*(1.+6.*(1.-clamp(uSun.y*4.,0.,1.)));for(int k=1;k<=10;k++){vec2 q=(vP.xz+sdir*(float(k)+mj_)*stp-uBox.xy)/uBox.zw;float d2=texture2D(uDepth,q).r;msh+=step(d2,.002)*(1.-float(k)/11.)*.2;}msh=min(msh,1.);body*=1.-msh*.5*uLowSun;skyR*=1.-msh*.35*uLowSun;}
{float gp=smoothstep(.6,.72,.5+.5*sin((vP.x-uT2*5.)*.0024+sin(vP.z*.0019)*2.3)*sin((vP.z+uT2*2.5)*.0021+sin(vP.x*.0017)*1.9));body*=1.+gp*.85*uGap;skyR*=1.+gp*.55*uGap;}
float wlf=ub>uHouse.z*1.2+4.?0.:exp(-pow((ub-uHouse.z*.92)/(.6+uHouse.z*.05),2.))*smoothstep(.34,.7,nzN(vP0.xz*.42+vec2(uT2*.05,uT2*.031)))*(.1+1.*smoothstep(.36,.78,nzF4(vP0.xz*5.2+vec2(uT2*.34,-uT2*.27))))*min(1.,.05+1.1*smoothstep(.62,.1,uCalm)+.35*uHV.z);/* 建物の足もとの泡：ゆっくり形の変わる泡のまとまり。並びは不ぞろいに。なぎではほとんど消え、風が立つか、進むと現れる */
skyR=mix(skyR,vec3(.18,.26,.2),lowR*.65*(1.-.7*uCalm));
// 水面に映る雲：凪の日ほどはっきり
{vec2 cp=R.xz/(max(R.y,0.)+.08)*1.4+vec2(uT2*.004,uT2*.002);cp+=vec2(nzF4(cp*.35+1.3),nzF4(cp*.35+7.1))*1.1-.55;float clr=smoothstep(.5-uCl*.3,1.,nzF4(cp))*smoothstep(0.,.12,R.y);vec3 cc_=mix(mix(vec3(1.),uSky*1.3,.3),uSunC*1.15+vec3(.08,.05,.1),smoothstep(.35,.02,uSun.y))*(.35+.65*clamp(uSun.y*3.+.25,0.,1.));skyR=mix(skyR,cc_,clr*mix(${glf(LOOK.cloudReflect[0])},${glf(LOOK.cloudReflect[1])},uCalm));}`;
// 泡と波紋
const W_FS_FOAM = `// ── 泡：白波・岸の波打ち際・雨の波紋・遠くの白波 ──
float wfoam=wf<.12?0.:smoothstep(.12,.8,wf)*(.3+1.1*smoothstep(.3,.75,nzF4(vP0.xz*3.4+vec2(uT2*.2,uT2*.13))));
// 強い風の白波：くずれる波頭（fb_。1つずつ wcap で描く）と、風下に伸びる細い泡の筋（fs_）
float fb_=0.,fs_=0.;if(uFoam>.01){float wy=wq.y+1.7*sin(wq.x*.043+wq.y*.02)+.8*sin(wq.x*.117+1.3+wq.y*.05); // 列は、波の式でなめらかに曲げる（模様の格子で曲げると、筋が角ばって折れる）
fb_=wcap(wq,17.,0.,uFoam,fwR)+wcap(vec2(wq.x*.97+wq.y*.24,wq.y*.97-wq.x*.24)+31.,9.5,5.,uFoam,fwR)*.85;fb_*=(.55+.6*smoothstep(-.35,.45,cre))*mix(.2,1.,smoothstep(8.,42.,dc)); // 目の前では淡く（近すぎると、白い雲のような塊に見える）
float bn=smoothstep(.42,1.,nzN(vec2(wq.x*.034-t2*.06,wy*.14)+5.));
fs_=bn*bn*1.5*mix(.25,smoothstep(.5,.95,nzN(vec2(wq.x*.7-t2*.6,wy*1.9))*.5+nzN(vec2(wq.x*2.3-t2*1.2,wy*4.1)+3.)*.5)*1.15,smoothstep(110.,20.,dc))*smoothstep(700.,60.,dc);}
float foam=wfoam*.55+uFoam*(fb_+fs_*.12);
// 水際：浅い底が透け、波が岸へ寄せては返す。引いたあとには濡れた砂が残り、寄せる先に細い泡の線ができる。静かな日はごく小さく
// 際は、水を少しずつ透かして、下の浜をそのまま見せる（wa_）。際の線は、ゆるやかなむら wn_ の分だけ沖へ出入りさせて、網目の角ばった線を隠す
float swe=0.,wa_=1.;if(dz<1.6){float al=nzN(rp*.045)*6.3+nzN(rp*.17+3.)*2.4,ww=(1.-uCalm)*(.6+.5*uFoam)*(1.-.75*texture2D(uReedC,uv).r),run=sin(t2*.62+al)*.5+.5;
float wn_=(nzN(rp*.105+9.)*1.7+nzN(rp*.33+4.)*.75+nzN(rp*1.1)*.3)*ds_;
float zr=(.012+.05*ww*run*run)*clamp(ds_*9.,.5,1.6)+min(wn_,.85),d_=max(dz-zr,0.); // 水の先が届く高さ
wa_=mix((.12+.1*fr)*smoothstep(0.,1.5,dz/ds_),1.,smoothstep(-.5,1.3,(dz-zr)/(ds_+.012)));
vec2 bp=rp+sl*(1.+d_*4.); // 底は、波の傾きの分だけゆらいで見える
float sandy=smoothstep(.35,.65,nzF4(rp*.0012+3.7)),gr=nzN(bp*3.1),st=smoothstep(.6,.78,nzN(bp*1.3+5.))*(1.-sandy*.8);
vec3 bed=mix(vec3(.3,.29,.25),vec3(.46,.42,.33),sandy)*(.8+.35*gr)*(1.-st*.4)*(1.+.1*sin(dot(bp,vec2(2.1,1.7))+nzN(bp*.6)*5.)*sandy);
bed+=vec3(.16,.17,.12)*net_*smoothstep(0.,.3,d_);
body=mix(body,bed*mix(vec3(1.),vec3(.55,.78,.76),smoothstep(0.,.9,d_)),exp(-d_*mix(4.2,2.4,V.y))*.95); // 浅いほど、見下ろすほど、底が見える
fr*=mix(.4,1.,smoothstep(-.02,.12,dz-zr)); // 濡れた砂は、水面ほどは空を映さない
// 岸へ寄せてくる低い波の筋と、水の先の泡
float cr=pow(.5+.5*sin(swp),6.)*swa*smoothstep(1.2,.25,dz)*smoothstep(zr,zr+.08,dz)*ww*1.25;
float lace=smoothstep(.34,.66,nzF4(rp*2.6+t2*.12)),ln=exp(-pow((dz-zr)/(ds_*(.12+.16*ww)),2.));
swe=(ln*(.3+.7*lace)*(.3+.7*run)+smoothstep(2.,0.,(dz-zr)/ds_)*step(zr,dz)*lace*lace*.4*run)*(.14+.95*ww)+cr*lace*.35;
body*=1.+cr*.3;swe*=smoothstep(400.,60.,dc);}
foam+=swe;
float rr=0.;
// 雨の波紋：小さく、まばらに、場所も間合いも不揃いに。広がりながら細く薄れて消える（遠くでは見分けられないので消す）
if(uRainR>0.){for(int k=0;
k<3;
k++){vec2 q=vP.xz*(2.6+float(k)*1.37)+float(k)*7.3,ci=floor(q),cf=fract(q)-.5;
float h=fract(sin(dot(ci,vec2(12.9,78.2)))*43758.5),ph=fract(uT2*(.55+h*.9)+h*7.);
vec2 o=vec2(fract(h*13.)-.5,fract(h*29.)-.5)*.5;
float r=length(cf-o),rad=ph*(.22+fract(h*5.3)*.16),w=.018+ph*.02;
rr+=smoothstep(w,.0,abs(r-rad))*pow(1.-ph,2.)*step(.72,h);
}rr*=uRainR*.38*smoothstep(90.,5.,length(cameraPosition-vP))*(1.-smoothstep(.15,.45,length(fwidth(vP.xz))*3.));
}foam+=wlf*.32;
foam+=rr;`;
// 明るさ
const W_FS_LIGHT = `// ── 明るさ：時刻、空の映り込み、浅瀬の濡れた石、遠くで空と溶ける ──
body*=.55+.6*clamp(uSun.y*2.+.1,0.,1.);
body+=mix(uSky*.14,uTop*.17,smoothstep(.45,.1,uSun.y)*(1.-uLead)); // 朝夕に見下ろす水は、頭の上の空の青紫を含む（地平の桃色を足すと、灰茶に濁る）
// 波の形が水の色にも出る：日の側へ傾いた面は明るく、陰の面は暗い。うねりの山は、光が透けてわずかに明るい
// 向こうへ傾いた面（slS と vd_ が同じ向き）は、空を多く映すので明るい
body*=1.+(clamp(dot(slS,vd_)*.8,-.2,.3)+clamp(dot(-slV,normalize(uSun.xz+1e-4))*1.2,-.3,.4)*(1.-uLead*.5))*(1.-uMnt)+clamp(dot(slV,wd)*1.2,-.3,.3)*uLead*(1.-uMnt);
float sss=pow(max(dot(V,-uSun+N*.5),0.),3.)*max(vP.y,0.)*.25;
body+=vec3(.1,.18,.12)*sss;
float graz=pow(1.-max(V.y,0.),3.);
body=mix(body,body*vec3(.75,.85,.95),graz*.5);
// 深い所の水の色は、空の映り込みより暗く（明るいと、波の面の明暗が埋もれて、のっぺりする）。真下に見下ろすと、わずかに青緑に
body*=mix(vec3(1.),mix(vec3(.38,.5,.47),vec3(.43,.62,.51),smoothstep(.1,.8,V.y)),smoothstep(-.2,1.6,dep)*(1.-.35*max(uLead,uMnt))); // 曇りや夜は、もともと暗いので控えめに
// 湖の水は鮮やかな水色ではなく、緑がかった灰色の青：全体をわずかに鎮め、浅い所ほど落ち着かせる（プールのように見えないよう）
{float shq=exp(-dep/4.);body=mix(body,vec3(dot(body,vec3(.3,.59,.11)))*vec3(.92,1.04,.98),.15+.3*shq);body*=.92-.24*shq;}
// びわ湖の深呼吸：いちばん深い所から、水の奥の淡い光がゆっくり広がって満ち、また引いていく
float brL=0.;if(uBr.w>0.){float q=uBr.z-distance(vP.xz,uBr.xy)/${glf(BREATH_SPEED)};brL=smoothstep(0.,15.,q)*(1.-smoothstep(19.,44.,q))*uBr.w*(.55+.45*smoothstep(2.,30.,dep))*(.75+.5*nzF4(vP.xz*.004+vec2(uT2*.02,0.)));body+=vec3(.035,.105,.12)*brL;}`;
// 山や建物の映り込み
const W_FS_MIRROR = `// ── 山や建物の映り込み（静かな日ほど鮮明に）──
vec3 rP=vec3(vP.x,uWy,vP.z);
// 前のコマの絵を使い回すコマで、視点が回り込んで動いたとき：水面で跳ね返った先にある物の場所を見立てて（自分の建物なら建物まで、
// ほかは岸や山まで）、前の絵の中のその場所を読む。水面の点のまま読むと、遠くの山の映り込みが1コマおきに小さく揺れる
if(uRfT.x>0.){vec3 rv=normalize(vec3(rP.x-cameraPosition.x,cameraPosition.y-uWy,rP.z-cameraPosition.z));float rh=max(length(rv.xz),1e-4);
 vec2 rd=rv.xz/rh,ho=uHouse.xy-rP.xz;float ha=dot(ho,rd);
 // 建物から背景へは、なめらかにつなぐ（段で切り替えると、建物の映り込みの縁が欠けたり、切れ端が横に出たりする）
 float hk=ha>0.?max(smoothstep(uHouse.z*1.3,uHouse.z*1.3+uRfT.y*2.,length(ho-rd*ha)),smoothstep(uHouse.z*3.,uHouse.z*4.,ha*rv.y/rh)):1.;
 rP+=rv/mix(rh/max(ha,.1),1./uRfT.x,hk);}
vec4 tp=uTM*vec4(rP,1.);
// 波の面の傾きの分だけ、映る場所がずれる。低い角度では、ほとんど上下にだけ動く（映り込みが縦にのびて崩れるのはこのため）
// 建物のすぐ下では、映る物が近いので、ずれは小さい
float mk_=.42*mix(1.,.25+.75*smoothstep(uHouse.z*.9,uHouse.z*4.,ub),step(ub,uHouse.z*4.));
{vec2 ho=uHouse.xy-vP.xz;mk_*=1.-.92*smoothstep(-uHouse.z,uHouse.z,dot(ho,vd_))*smoothstep(uHouse.z*1.6,uHouse.z*1.1,abs(dot(ho,vec2(vd_.y,-vd_.x))));} // 建物の向こう側の水には、手前の建物は映らない
vec2 ruv=tp.xy/tp.w+vec2(dot(R.xz,vec2(vd_.y,-vd_.x)),clamp(R.y-V.y,-.35,.35))*mk_;
// 画素ごとに取る位置を少しずらして、映り込みの切り抜きの縁（ヨシ・木・町並み）の階段をにじませる（黒い四角の塊に見えたため）
vec2 jt=vec2(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5),fract(sin(dot(gl_FragCoord.xy,vec2(39.35,11.13)))*24634.6))-.5;
// 見分けられない細かい波の分は、縦ににじませる（静かな水では鏡、波があるほど長く）
// 読むのは縦に3か所だけ。間は、縮めた絵（mipmap）のにじみと、画素ごとのずらしで埋める
float bl=mk_*2.*sv,lod=clamp(log2(bl*.5*uRfP)+jt.y*.8,0.,4.); // 縮めた絵は段ごとに読む（段の境は、画素ごとのずらしで見えない）
// 横へは、見下ろすほど広くにじむ（低い角度では、ほとんど縦だけ）
float bh=bl*.8*V.y;ruv+=jt*vec2(.003+bh*.8,bl*.7);bh*=jt.x>0.?.7:-.7;
vec4 rf=vec4(0.);
for(int k=0;k<3;k++){float fk=float(k)*.85-.85;rf+=textureLod(uRefl,min((ruv+vec2(fk*bh,fk*bl))*uRfS.xy,uRfS.zw),lod)*(k==1?.46:.27);}
// 夜の灯りの映り込み：明るい灯りほど水面に縦長の筋になって揺れる
{float nt=uMnt;if(nt>.01){vec3 sk=vec3(0.),sa=vec3(0.);float gl2=.004+.05*sv,gd=clamp(log2(gl2*2.8*uRfP)+jt.y*.8,0.,4.);for(int k=-3;k<=3;k++){float fk=float(k)*4.+jt.x*3.;vec4 s=textureLod(uRefl,min((ruv+vec2(sin(fk*1.7+uT2*1.6)*.0026*(1.-uCalm*.55),fk*gl2))*uRfS.xy,uRfS.zw),gd);vec3 v=(s.rgb/max(s.a,.001))*s.a*(1.-abs(fk)/13.);sk=max(sk,v);sa+=v;}
// 灯りの筋：長く、やわらかく（いちばん明るい所と、ならした明るさを混ぜる）
sk=mix(sk,sa/2.25,.35);rf.rgb+=max(sk-.33,0.)*1.3*nt*rf.a;}}
float fogR=1.-smoothstep(uFog.x*.5,uFog.y*.55,dc);
float lr=dot(rf.rgb/max(rf.a,.001),vec3(.3,.59,.11)),lfg=dot(uFogC,vec3(.3,.59,.11));
float keep=max(smoothstep(lfg-.03,lfg-.18,lr),smoothstep(lfg+.04,lfg+.25,lr));
// 夜は、空より暗い映り込み（木並み・町並みの影）を少し淡く。明るい空の映り込みに、切り抜きの形が黒くくっきり浮かないよう
keep*=1.-.4*uMnt*smoothstep(.0,-.08,lr-dot(skyR,vec3(.3,.59,.11)));
skyR=mix(skyR,mix(rf.rgb/max(rf.a,.001),uFogC,1.-fogR),smoothstep(.0,.6,rf.a)*.9*fogR*keep*(.55+.45*smoothstep(25.,350.,dc)));
if(uMnt>.01)for(int i=0;i<8;i++){if(uFW[i].w<.01)continue; // 花火
vec3 Lf=normalize(uFW[i].xyz-vP);
float dd=max(dot(R,Lf),0.);
skyR+=uFWc[i]*uFW[i].w*(pow(dd,180.)*1.6+pow(dd,30.)*.25);
}`;
// 合成と仕上げ
const W_FS_FINISH = `// ── 合成：水の色と反射を混ぜ、灯り・花火・霧・遠景の霞を重ねる ──
 vec3 c=mix(body,skyR*mix(vec3(.9,.95,1.),vec3(1.05),graz),min(1.,fr*(1.05-uRainR*.3)+.03))+uSunC*sp+uSunC*.04*pow(max(dot(-V,uSun),0.),2.)*(1.-uMnt);
c=mix(c,vec3(.9,.94,.98)*min(1.,.12+dot(uHor,vec3(.3,.62,.1))),clamp(foam,0.,.9)); // 泡
c+=vec3(.012,.04,.047)*brL;
// 水の筋（風のない所にできる、なめらかで明るい帯）：形も間も不ぞろいに。明るさは水の色に掛ける（足すと、夜の湖に等間隔の淡い帯が浮かぶ）
c*=1.+.17*smoothstep(.52,.74,nzF4(vec2(wq.x*.0019+wq.y*.0006,wq.y*.0066-wq.x*.0011)+4.))*(1.-smoothstep(300.,1500.,dc));
// 夜の湖面：月のない夜も、空の明るさをうっすら映す
c+=vec3(.02,.03,.055)*uMnt*(.4+.6*pow(1.-max(V.y,0.),2.));
// 写真のような落ち着いた湖の色：鮮やかすぎる青緑を少し鎮める
c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.92,.97,1.06),${glf(LOOK.waterCalmGrade)});
// 灰色の空の日は、水も鉛色に（空だけ灰色で水が晴れの日の青のままにならないよう）
c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.92,1.,1.045),uLead*${glf(LOOK.leadWater)});
// 真昼の水面に流れる細かな光の網目：湖底の見える浅瀬ではっきり、深い所ではごく淡く（深い所まで強いとプールのように見える）
c+=uSunC*net_*.035*smoothstep(.45,.8,uSun.y)*(.4+.6*uCalm)*smoothstep(6.5,1.,dep);
c*=.94+.12*nzF4(vP.xz*.0011+11.);
float csh=smoothstep(.35,.8,.5+.5*sin((vP.x+uT2*2.6)*.0045+sin(vP.z*.0031)*2.)*sin((vP.z+uT2*1.3)*.0038+sin(vP.x*.0027)*1.7));
c*=1.-csh*${glf(LOOK.cloudShadowWater)}*clamp(uSun.y*3.,0.,1.)*uCSh;
// 雪の日の水は、暗い青緑に（夜は青灰に。灯りの後に掛けると、灯りが黄緑に濁る）
c=mix(c,c*mix(vec3(.42,.56,.56),vec3(.5,.53,.58),uMnt)+mix(vec3(.0,.02,.025),vec3(.003,.005,.01),uMnt),uSD);
// 夜の水際：暗い岸の影が落ちて、際へ向けて沈む。境目は波の寄せた形にゆらぐ（空を映した明るい水と黒い岸が直に接すると、網目の角ばった線が見える）
if(uMnt>0.&&dz<1.6){float wb_=nzN(rp*.42)*2.2+nzN(rp*1.5+7.)*.8-.4,sh_=smoothstep(wb_,wb_+7.,dz/ds_);c*=mix(1.,mix(.1,1.,sh_),uMnt*smoothstep(1.6,1.,dz));}
float dl=distance(vP.xz,uHL.xz);
if(uHL.w>.001&&dl<200.){vec2 dh=vP.xz-uHL.xz;
vec3 Lh=normalize(uHL.xyz-vP);
// 提灯のように、仄かに：灯りの下がいちばん明るく、外へなめらかに薄れて闇に溶ける（縁も筋もない）。波の面が灯りを向いた所だけ、やわらかく揺れる
float lg_=(exp(-dl*dl/170.)*.44+exp(-dl/17.)*.5+exp(-dl*dl/2400.)*.12)*(1.+clamp(dot(sl,-dh/(dl+1.))*1.1,-.1,.12));
c=mix(c,c*vec3(1.08,.88,.62),min(1.,lg_*uHL.w*1.6)); // 灯りの下では、夜の水の青みが引いて、灯りの色に染まる
c+=uHLc*uHL.w*(vec3(1.1,.93,.7)*lg_*${glf(LOOK.lanternWater)}*.62+vec3(1.1,.84,.56)*(1.-exp(-glint(Lh,V,sl*.7,vr+.012+9./(dl*dl+60.))*.012))*.42*exp(-dl/25.)); // 手前へのびる照り返しは、短く淡く（建物全体が光るので、点の灯りのような細い線にはならない）
}
c=mix(c,mix(uFogC,vec3(1.),.45)*1.05,uMist*smoothstep(30.,700.,dc)*.5);
c=mix(c,uFogC*1.02,smoothstep(1500.,6500.,dc)*(.25+.45*uCalm));
float fd=fogLow(length(cameraPosition-vP),vP,uFog.x);
c=mix(c,uFogC,smoothstep(uFog.x*.6,uFog.y,fd));
c=mix(c,c*1.05+.03,clamp(WKE,0.,1.)*.6*(1.-uMnt*.7));
gl_FragColor=vec4(c,wa_);`;
