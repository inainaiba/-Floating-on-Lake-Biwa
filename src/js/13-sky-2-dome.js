/* ---------- 空③：光芒・虹・雪雲・飛行機雲・星と、ドームの組み立て。日差しと空の明かり ---------- */
// 光芒：反薄明光線・薄明光線・稲光
const SKY_FS_RAYS = ` // 反薄明光線：夕方、太陽の反対側の空へ影の筋が集まる
 {float lw2=smoothstep(.18,.0,abs(uSunD.y+.02))*(1.-uDark)*clamp(uCu*1.5+uCloud*.6,0.,1.);if(lw2>.01){vec3 an_=-uSunD;vec3 sp2=normalize(vD-an_*dot(vD,an_));float a2=atan(dot(sp2,normalize(cross(an_,vec3(0.,1.,0.)))),sp2.y);float st2=smoothstep(.45,.75,nzF5(vec2(a2*7.,uT*.008)));c=mix(c,c*vec3(.8,.78,.88),st2*lw2*.35*smoothstep(.0,.08,vD.y)*smoothstep(.7,.1,vD.y));}}
 if(uRay>.01){vec3 sp=normalize(vD-uSunD*dot(vD,uSunD));
float an=atan(dot(sp,normalize(cross(uSunD,vec3(0.,1.,0.)))),sp.y);
float rays=smoothstep(.42,.98,nzF5(vec2(an*5.,uT*.01)))*smoothstep(.2,.75,nzF4(vec2(an*2.3+4.,dot(vD,uSunD)*2.+uT*.006)))*1.5*pow(max(dot(vD,uSunD),0.),3.)*smoothstep(-.02,.15,vD.y)*(1.-.6*smoothstep(.55,.9,uSunD.y)); // 日が高いときは、下へまっすぐ伸びる柱に見えるので弱く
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
float mw=exp(-pow(mu_*4.,2.))*(.55+.45*mix(nzF5(vec2(mq_.x,mu_)*7.),nzF5(vec2(mq_.y,mu_)*7.+5.),mwt_))*uMw*uClr*(.75+.5*smoothstep(.35,.75,mix(nzF5(vec2(mq_.x,mu_)*20.+3.),nzF5(vec2(mq_.y,mu_)*20.+8.),mwt_)))*(1.-.45*exp(-pow((mu_-.03*(nzN(mq_*5.)-.5))*22.,2.))*smoothstep(.3,.7,nzN(mq_*3.+1.)));
 st+=step(.97,h1)*mw*.9*smoothstep(.25,.0,length(f1));
c+=vec3(.55,.6,.8)*mw*.06*nt*(1.-uDark);
 c=mix(c,mix(mix(vec3(.035,.045,.085),vec3(.08,.14,.32),uMoonL),mix(vec3(.004,.006,.018),vec3(.01,.02,.08),uMoonL),pow(y,.6)),nt*.9);
c+=mw*nt*vec3(.05,.055,.08)*(1.-uDark);
 c+=vec3(.22,.2,.28)*mw*nt*smoothstep(.05,.35,y)*(1.-cl*.8);
 c+=mix(vec3(1.,.85,.7),vec3(.75,.85,1.),fract(h1*37.+h2*11.))*st*3.2*uStar*smoothstep(.04,.3,y)*nt*(1.-cl*.7)*smoothstep(${glf(0.019 * LOOK.moonSize)},${glf(0.021 * LOOK.moonSize)},length(normalize(vD)-uMoonD));/* 月の後ろの星は見えない */
 c+=vec3(1.,.62,.35)*exp(-y*9.)*nt*.45;
 }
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
