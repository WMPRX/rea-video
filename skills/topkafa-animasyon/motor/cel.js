// cel.js — gerçek üç boyutlu hücre gölgeli çizici (WebGL2, three.js). Dünya: x sağ, y yukarı, z izleyiciye; birim metre.
// Sıra: gölge haritası → ana geçiş (renk | normal+kimlik+derinlik) → AO → mürekkep çizgisi+yansıma → saydamlar → alan derinliği → ışıma → ton+FXAA
THREE.ColorManagement.enabled = false;
const V = (x, y, z) => new THREE.Vector3(x, y, z), renk3 = h => { const c = new THREE.Color(); c.setStyle(h, THREE.LinearSRGBColorSpace); return new THREE.Vector3(c.r, c.g, c.b); };
const CEL = (() => {
  const tuval = document.createElement('canvas'); tuval.width = W; tuval.height = H;
  const R = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.info.autoReset = false;
  const N = THREE.NearestFilter, L = THREE.LinearFilter, rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { minFilter: L, magFilter: L, depthBuffer: false, type: THREE.UnsignedByteType, ...o });
  const G = new THREE.WebGLRenderTarget(W, H, { count: 2, minFilter: N, magFilter: N, depthBuffer: true, type: THREE.HalfFloatType }); G.textures[1].type = THREE.FloatType; G.textures[0].type = THREE.UnsignedByteType; G.textures[0].minFilter = G.textures[0].magFilter = L;
  const SM = 2048, GH = new THREE.WebGLRenderTarget(SM, SM, { minFilter: L, magFilter: L, depthBuffer: true, type: THREE.HalfFloatType }); GH.depthTexture = new THREE.DepthTexture(SM, SM); GH.depthTexture.compareFunction = THREE.LessEqualCompare; GH.depthTexture.minFilter = GH.depthTexture.magFilter = L;
  const AO = rt(W / 2, H / 2), AO2 = rt(W / 2, H / 2), C1 = rt(W, H), C2 = rt(W, H), YD = rt(W / 2, H / 2), B1 = rt(W / 4, H / 4), B2 = rt(W / 4, H / 4), B3 = rt(W / 16, H / 16), B4 = rt(W / 16, H / 16);
  // Sahne genel değişkenleri (bütün malzemeler aynı nesneyi paylaşır)
  const U = {
    uL: { value: V(.5, .7, .5) }, uIsik: { value: V(1, 1, 1) }, uGolge: { value: V(.42, .38, .62) }, uGolgeG: { value: .6 }, uGM: { value: new THREE.Matrix4() }, uGH: { value: GH.depthTexture }, uGVar: { value: 1 },
    uSis: { value: V(.1, .1, .25) }, uSisA: { value: new THREE.Vector4(0, 1, 0, 1) }, uSek: { value: V(0, -1, 0) }, uSekR: { value: V(1, .8, .4) }, uSekG: { value: 0 }, uKen: { value: V(1, .4, -.5) }, uKenR: { value: V(1, .95, .8) }, uKenG: { value: .0 },
    uNP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, .001)) }, uNR: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uMur: { value: renk3(INK) }, uDPP: { value: .001 }, uT: { value: 0 }, uKamY: { value: V(0, 0, 1) },
    uUstR: { value: V(1, 1, 1) }, uUst: { value: 0 },
  };
  const ORT = `precision highp float; precision highp sampler2DShadow; uniform vec3 uL,uIsik,uGolge,uSis,uSek,uSekR,uKen,uKenR,uMur,uKamY,uUstR; uniform float uGolgeG,uGVar,uSekG,uKenG,uDPP,uT,uUst; uniform vec4 uSisA; uniform mat4 uGM; uniform sampler2DShadow uGH; uniform vec4 uNP[4]; uniform vec4 uNR[4];
  float sis(vec3 p){ float d=distance(p,cameraPosition); float f=1.-exp(-pow(max(0.,d-uSisA.x)/uSisA.y,1.3)); f*=uSisA.z; return clamp(f,0.,uSisA.w); }`;
  const GOLGE = `float golge(vec3 p, vec3 n){ if(uGVar<.5) return 1.; vec4 q=uGM*vec4(p+n*.018,1.); vec3 s=q.xyz/q.w*.5+.5; if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.) return 1.; float a=0.; float e=1.1/${SM}.; a+=texture(uGH,vec3(s.xy+vec2(-e,-e*.4),s.z-.0012)); a+=texture(uGH,vec3(s.xy+vec2(e*.4,-e),s.z-.0012)); a+=texture(uGH,vec3(s.xy+vec2(e,e*.4),s.z-.0012)); a+=texture(uGH,vec3(s.xy+vec2(-e*.4,e),s.z-.0012)); return smoothstep(.3,.7,a*.25); }`;
  // ---- Hücre malzemesi ----
  const VS = `in vec3 rp; out vec3 vP,vN,vR; out vec2 vU; out vec3 vC; void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=vec3(1.);
  #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #ifdef USE_INSTANCING_COLOR
  vC=instanceColor;
  #endif
  #endif
  #ifdef RENKLI
  vC*=color;
  #endif
  vec4 w=modelMatrix*p; vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); vR=position; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const FS = ORT + GOLGE + `layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; in vec3 vP,vN,vR,vC; in vec2 vU; uniform vec3 uR,uG; uniform float uNYum,uGel,uParla,uYan,uSpek,uKimlik,uCiz,uDuz,uEsik,uHac,uSekK,uKenK,uIz; uniform sampler2D uDoku; uniform vec4 uDokuK;
  void main(){ vec3 n=normalize(vN); if(uDuz>.5) n=normalize(cross(dFdx(vP),dFdy(vP))); if(!gl_FrontFacing&&uDuz<.5) n=-n; vec3 v=normalize(cameraPosition-vP);
  vec3 A=uR*vC, S=uG*vC; float em=uParla; vec4 d=vec4(1.,1.,1.,0.);
  #ifdef DOKU
  vec2 uv=vU*uDokuK.xy+uDokuK.zw; d=texture(uDoku,uv);
  #ifdef PARDOKU
  d.rgb/=max(d.a,.01); em=max(em,smoothstep(.62,.9,d.a));
  #endif
  #ifdef CARP
  A*=d.rgb; S*=d.rgb;
  #endif
  #endif
  if(uGel<.5) S=mix(A*uGolge, uGolge*dot(A,vec3(.3,.55,.15))*1.15, .28)*(.55+uGolgeG); else S=mix(S,S*uGolge*1.5,uGolgeG*.35);
  float nl=dot(n,uL), sh=golge(vP,n); float w=max(fwidth(nl)*.8,.006); float k=smoothstep(uEsik-w,uEsik+w,nl)*sh;
  vec3 c=mix(S,A*uIsik,k);
  float f1=clamp((nl-uEsik)*.9,-1.,1.); c*=1.+uHac*mix(.10*f1+.07*n.y, .10*(f1-.55)+.02*n.y, k);
  float b2=smoothstep(uEsik+.17+w,uEsik+.17-w,nl)*k; c=mix(c,mix(S,A*uIsik,.62),b2*uHac*.75);
  float sk=smoothstep(.80,.815,dot(n,normalize(uSek-v*.62))); c=mix(c,mix(c,A*uSekR*1.05,.62),sk*(1.-k*.55)*uSekG*uSekK);
  for(int i=0;i<4;i++){ vec4 np=uNP[i]; vec3 q=np.xyz-vP; float r=length(q)/np.w; if(r<1.){ float t=(1.-r); t*=dot(n,q/length(q))*.75+.25; float z=smoothstep(.10,.125,t)*.42+smoothstep(.30,.33,t)*.34+smoothstep(.58,.61,t)*.24; z=mix(z,smoothstep(0.,.8,t)*.85,max(uDuz*.35+.25,uNYum)); c+=(A*.86+.07)*uNR[i].rgb*z*uNR[i].w; } }
  float fr=1.-max(0.,dot(n,v)); float ke=smoothstep(.70,.74,fr+.12*dot(n,uKen))*smoothstep(.12,.2,dot(n,normalize(uKen))); c=mix(c,uKenR,ke*uKenG*uKenK);
  if(uSpek>0.){ vec3 h=normalize(uL+v); float s=smoothstep(.0,.02,dot(n,h)-(1.-uSpek*.06)); c=mix(c,vec3(1.,.98,.94),s*(.25+.65*k)); }
  #ifdef DOKU
  #ifdef CIKARTMA
  c=mix(c,d.rgb/max(d.a,.001)*mix(1.,.86,1.-k),d.a);
  #endif
  #endif
  c=mix(c,uUstR,uUst);
  c=mix(c,A,em); c=mix(c,uSis,sis(vP)*(1.-em*.75));
  oA=vec4(c, uYan>0. ? .5+.5*uYan : min(.49,em*.49)); vec3 vn=mat3(viewMatrix)*n; oB=vec4(vn.xy,uKimlik+clamp(uCiz,0.,.99),distance(vP,cameraPosition)); }`;
  let kimlik = 1;
  // renk: '#..' ya da [aydınlık, gölge]. o: parla 0..1, yan (yansıma) 0..1, spek, duz (yüz normali), ciz (kenar çizgisi 0..1), doku (CanvasTexture), kip 'carp'|'cikartma'|'parla', esik, hac
  function mal(renk, o = {}) {
    const a = Array.isArray(renk) ? renk : [renk, null], def = {}; if (o.doku) { def.DOKU = 1; def[{ carp: 'CARP', cikartma: 'CIKARTMA', parla: 'PARDOKU' }[o.kip || 'carp']] = 1; if (o.kip === 'parla') def.CARP = 1; } if (o.renkli) def.RENKLI = 1;
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, defines: def, side: o.cift ? THREE.DoubleSide : THREE.FrontSide, vertexColors: !!o.renkli,
      uniforms: { ...U, uR: { value: renk3(a[0]) }, uG: { value: renk3(a[1] || a[0]) }, uGel: { value: a[1] ? 1 : 0 }, uNYum: { value: o.nyum || 0 }, uParla: { value: o.parla || 0 }, uYan: { value: o.yan || 0 }, uSpek: { value: o.spek || 0 }, uKimlik: { value: o.kimlik ?? (kimlik = kimlik % 900 + 1) }, uCiz: { value: o.ciz ?? .8 }, uDuz: { value: o.duz ? 1 : 0 }, uEsik: { value: o.esik ?? .06 }, uHac: { value: o.hac ?? 1 }, uSekK: { value: o.sek ?? 1 }, uKenK: { value: o.ken ?? 0 }, uIz: { value: 0 }, uDoku: { value: o.doku || null }, uDokuK: { value: new THREE.Vector4(...(o.dokuK || [1, 1, 0, 0])) } } });
    m.userData.o = o; return m;
  }
  // ---- Ters kabuk kontur: kal (dünya kalınlığı), enAz/enCok piksel; ken: ışık tarafında dışarı taşan parlak kenar
  const KV = `uniform float uDPP,uKal,uMin,uMax,uEk; uniform vec3 uKay; void main(){ vec4 w=modelMatrix*vec4(position,1.); vec3 n=normalize(mat3(modelMatrix)*normal); float d=max(.05,-(viewMatrix*w).z)*uDPP; float k=clamp(uKal,uMin*d,uMax*d); w.xyz+=n*(k+uEk*d); w.xyz+=uKay*d; w.xyz+=normalize(w.xyz-cameraPosition)*k*1.3; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const KF = `precision highp float; layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; uniform vec3 uR,uSis; uniform float uEm; void main(){ oA=vec4(uR,uEm); oB=vec4(0.,0.,0.,1./gl_FragCoord.w); }`;
  function kabuk(o = {}) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: KV, fragmentShader: KF, side: THREE.BackSide, uniforms: { uDPP: U.uDPP, uSis: U.uSis, uKal: { value: o.kal ?? .012 }, uMin: { value: o.enAz ?? 1.7 }, uMax: { value: o.enCok ?? 13 }, uEk: { value: o.ek || 0 }, uKay: { value: V(0, 0, 0) }, uR: { value: o.renk ? renk3(o.renk) : U.uMur.value }, uEm: { value: o.em || 0 } } }); }
  const golgeMal = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: `void main(){ vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*p; }`, fragmentShader: `precision highp float; out vec4 o; void main(){ o=vec4(1.); }` });
  // ---- Gök küresi: degrade + mürekkepli şerit bulutlar + halkalı güneş + yıldız
  const gokU = { ...U, uK: { value: [0, 1, 2, 3, 4].map(() => V(0, 0, 0)) }, uKY: { value: [-.05, .06, .2, .45, .9] }, uB1: { value: V(0, 0, 0) }, uB2: { value: V(0, 0, 0) }, uBul: { value: new THREE.Vector4(0, 6, 40, .5) }, uGun: { value: new THREE.Vector4(0, .1, -1, 0) }, uGunR: { value: V(1, .9, .6) }, uYil: { value: 0 }, uGT: { value: null }, uGTV: { value: 0 } };
  const gokM = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: gokU, vertexShader: `out vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p; }`,
    fragmentShader: `precision highp float; layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; in vec3 vD; uniform vec3 uK[5]; uniform float uKY[5]; uniform vec3 uB1,uB2,uGunR; uniform vec4 uBul,uGun; uniform float uYil,uT,uGTV; uniform sampler2D uGT;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.15+vn(p*9.+1.)*.08; }
    void main(){ vec3 d=normalize(vD); float e=d.y; vec3 c=uK[0]; for(int i=1;i<5;i++) c=mix(c,uK[i],smoothstep(uKY[i-1],uKY[i],e)); float az=atan(d.x,-d.z);
    float r=acos(clamp(dot(d,normalize(uGun.xyz)),-1.,1.)); if(uGun.w>0.){ float q=r/uGun.w; c=mix(c,uGunR,.16*smoothstep(3.1,3.06,q)+.2*smoothstep(2.05,2.02,q)); c=mix(c,uGunR,smoothstep(1.02,.99,q)); }
    if(uBul.x>0.){ vec2 p=vec2(az*uBul.y+uT*.02,e*uBul.z/(.25+abs(e))); float n=fb(p+vec2(fb(p*.6)*1.3,0.)); if(abs(az)>2.2){ vec2 p2=vec2((az-sign(az)*6.2831853)*uBul.y+uT*.02,p.y); n=mix(n,fb(p2+vec2(fb(p2*.6)*1.3,0.)),smoothstep(2.2,3.1416,abs(az))*.5); } float t=1.-uBul.w; float a=smoothstep(t,t+.012,n), b=smoothstep(t+.085,t+.097,n); float ed=smoothstep(-.02,.05,e); c=mix(c,uB1,a*uBul.x*ed); c=mix(c,uB2,b*uBul.x*ed); }
    if(uYil>0.){ vec2 g=vec2(az*60.,e*60.); vec2 i=floor(g); float s=h(i); vec2 o=vec2(h(i+7.),h(i+13.))*.7+.15; float q=length(fract(g)-o); c+=vec3(.95,.97,1.)*smoothstep(.13*s,.0,q)*step(1.-.22*uYil,s)*(.6+.4*sin(uT*3.+s*90.)); }
    if(uGTV>0.){ vec3 q=vec3(d.y*.96+d.x*.28,d.x*.96-d.y*.28,d.z); vec4 t=textureLod(uGT,vec2(atan(q.x,-q.z)/6.28318+.5,clamp(asin(clamp(q.y,-1.,1.))/3.14159+.5,0.,1.)),0.); c=mix(c,t.rgb,t.a*uGTV); }
    float em=uGun.w>0.?smoothstep(1.02,.99,r/uGun.w)*.35:0.; oA=vec4(c,em); oB=vec4(0.,0.,0.,900.); }` });
  const gokSahne = new THREE.Scene(), gokKure = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), gokM); gokKure.frustumCulled = false; gokSahne.add(gokKure);
  // ---- Tam ekran geçişleri
  const tamS = new THREE.Scene(), tamK = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tamG = new THREE.BufferGeometry(); tamG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const tamM = new THREE.Mesh(tamG); tamM.frustumCulled = false; tamS.add(tamM);
  const TV = `out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`, gec = (fs, un) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: TV, fragmentShader: `precision highp float; in vec2 u; out vec4 o;` + fs, uniforms: un, depthTest: false, depthWrite: false });
  const kos = (m, h) => { tamM.material = m; R.setRenderTarget(h); R.render(tamS, tamK); };
  const K = { uB: { value: G.textures[1] }, uA: { value: G.textures[0] }, uTan: { value: new THREE.Vector2(1, 1) }, uPr: { value: new THREE.Matrix4() } };
  const aoM = gec(`uniform sampler2D uB; uniform vec2 uTan; uniform float uYar; vec3 P(vec2 q,float d){ vec3 r=vec3((q*2.-1.)*uTan,-1.); return normalize(r)*d; }
    void main(){ vec4 b=texture(uB,u); float d=b.w; if(d>800.||b.z==0.){ o=vec4(1.,d,0.,1.); return; } vec3 p=P(u,d); vec3 n=vec3(b.xy,sqrt(max(0.,1.-dot(b.xy,b.xy)))); float a=0.; float rot=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*6.283; float R1=uYar*(.35+.07*d);
    for(int i=0;i<10;i++){ float t=rot+float(i)*2.399; float r=R1*sqrt((float(i)+.5)/10.); vec2 q=u+vec2(cos(t),sin(t))*r/(-p.z)/uTan*.5; vec3 s=P(q,texture(uB,q).w); vec3 v=s-p; float l=length(v); a+=max(0.,dot(n,v/max(l,.0001))-.12)*smoothstep(R1*2.2,R1*.3,l); }
    a=clamp(1.-a/10.*2.3,0.,1.); o=vec4(a,d,0.,1.); }`, { ...K, uYar: { value: .55 } });
  const aoB = gec(`uniform sampler2D uX; uniform vec2 uY; void main(){ vec2 c=texture(uX,u).xy; float s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 q=texture(uX,u+uY*float(i)).xy; float k=exp(-abs(q.y-c.y)/max(.02,c.y*.02)); s+=q.x*k; w+=k; } o=vec4(s/w,c.y,0.,1.); }`, { uX: { value: null }, uY: { value: new THREE.Vector2() } });
  AO.texture.type = AO2.texture.type = THREE.HalfFloatType;
  const cizM = gec(`uniform sampler2D uA,uB,uAO; uniform vec2 uTan; uniform mat4 uPr; uniform vec3 uMur,uAOR,uSis; uniform vec4 uSisA; uniform float uAOG,uCizG,uCizK;
    vec3 yon(vec2 q){ return normalize(vec3((q*2.-1.)*uTan,-1.)); }
    void main(){ vec4 a=texture(uA,u), b=texture(uB,u); vec3 c=a.rgb; float em=a.a<.5?a.a*2.:0., ya=a.a>.5?(a.a-.5)*2.:0.; float d=b.w; vec2 px=1./vec2(${W}.,${H}.);
    if(ya>0.){ vec3 p=yon(u)*d; vec3 n=normalize(vec3(b.xy,sqrt(max(0.,1.-dot(b.xy,b.xy))))); vec3 r=reflect(normalize(p),n); float st=.05*d+.03; vec3 q=p; float bul=0.; vec2 s=u; for(int i=0;i<22;i++){ q+=r*st; st*=1.24; vec4 h=uPr*vec4(q,1.); s=h.xy/h.w*.5+.5; if(s.x<0.||s.x>1.||s.y>1.||h.w<0.) break; float t=texture(uB,s).w; float l=length(q); if(t<l&&l-t<st*2.2+.25){ bul=1.; break; } } vec3 y=bul>.5?texture(uA,s).rgb:c; float ke=smoothstep(0.,.08,s.x)*smoothstep(1.,.92,s.x)*smoothstep(1.,.93,s.y); float fre=.35+.65*pow(1.-max(0.,dot(-normalize(p),n)),2.); c=mix(c,mix(y,c*y*1.7,.35),bul*ke*ya*fre); }
    float ao=texture(uAO,u).x; if(b.z>0.) c*=mix(vec3(1.),mix(uAOR,vec3(1.),smoothstep(.15,.95,ao)),uAOG*(1.-em));
    float id=floor(b.z), iw=fract(b.z); if(d<800.||true){ float kal=clamp(uCizK*7./max(d,1.),.75,2.1); vec2 e=px*kal*.75; vec4 p1=texture(uB,u+vec2(e.x,0.)),p2=texture(uB,u-vec2(e.x,0.)),p3=texture(uB,u+vec2(0.,e.y)),p4=texture(uB,u-vec2(0.,e.y));
      float li=0.; float gu=max(iw,max(max(fract(p1.z),fract(p2.z)),max(fract(p3.z),fract(p4.z)))); bool kab=b.z==0.&&d<800.;
      if(!kab){ float dm=min(d,min(min(p1.w,p2.w),min(p3.w,p4.w))); vec4 I=floor(vec4(p1.z,p2.z,p3.z,p4.z)); if(any(greaterThan(abs(I-id),vec4(.5)))) li=1.; vec2 dn=abs(p1.xy-p2.xy)+abs(p3.xy-p4.xy); li=max(li,smoothstep(.34,.62,dn.x+dn.y)); float lap=abs(p1.w+p2.w-2.*d)+abs(p3.w+p4.w-2.*d); li=max(li,smoothstep(.02,.05,lap/dm-.0)*step(.0,iw)); float f=1.-exp(-pow(max(0.,dm-uSisA.x)/uSisA.y,1.3)); f=clamp(f*uSisA.z,0.,uSisA.w); float uz=clamp(1.25-dm*.012,.32,1.); li*=gu*uCizG*uz*(1.-f*.8); vec3 mk=mix(c*.24,uMur,.62); c=mix(c,mix(mk,uSis,f*.6),li*(1.-em*.7)); } }
    o=vec4(c,em); }`, { ...K, uAO: { value: AO.texture }, uMur: U.uMur, uSis: U.uSis, uSisA: U.uSisA, uAOR: { value: V(.35, .3, .55) }, uAOG: { value: .9 }, uCizG: { value: 1 }, uCizK: { value: 1 } });
  // Alan derinliği: bulanıklık yarı çözünürlükte toplanır, sonra keskin kareyle derinliğe göre karıştırılır
  const COC = `uniform vec4 uD; float coc(float d){ float k=d>uD.x?(d-uD.x)/d*uD.y:(uD.x-d)/d*uD.z; return clamp(k,0.,uD.w); }`;
  const dofM = gec(`uniform sampler2D uX,uB; ${COC}
    void main(){ float d=texture(uB,u).w; float c0=coc(d); vec2 px=1./vec2(${W}.,${H}.); vec4 s=texture(uX,u); float w=1.; float mx=uD.w; for(int i=1;i<20;i++){ float t=float(i)*2.39996; float r=sqrt(float(i)/20.)*mx; vec2 q=u+vec2(cos(t),sin(t))*r*px; float e=texture(uB,q).w; float c=coc(e); if(e>d) c=min(c,c0*1.6); float k=smoothstep(r-1.6,r+1.6,c); if(k>.001){ vec4 z=texture(uX,q); k*=1.+z.a*2.; s+=z*k; w+=k; } } o=s/w; }`, { uX: { value: null }, uB: K.uB, uD: { value: new THREE.Vector4(5, 0, 0, 0) } });
  const dofK = gec(`uniform sampler2D uX,uY,uB; ${COC}
    void main(){ float d=texture(uB,u).w, c=coc(d); vec2 px=1./vec2(${W}.,${H}.); float w=smoothstep(.7,2.6,c); if(w<1.&&uD.z>0.){ float y=0.; for(int i=0;i<8;i++){ float a=float(i)*.7854+.3, r=uD.w*(i%2==0?.45:.85); float e=texture(uB,u+vec2(cos(a),sin(a))*r*px).w; if(e<d-.02*d) y+=smoothstep(r-1.6,r+1.6,coc(e)); } w=max(w,min(1.,y/4.)); } vec4 k=texture(uX,u); o=w>0.?mix(k,texture(uY,u),w):k; }`, { uX: { value: null }, uY: { value: null }, uB: K.uB, uD: dofM.uniforms.uD });
  const parM = gec(`uniform sampler2D uX; uniform float uE; void main(){ vec2 p=.5/vec2(${W / 4}.,${H / 4}.); vec4 s=(texture(uX,u+p)+texture(uX,u-p)+texture(uX,u+vec2(p.x,-p.y))+texture(uX,u+vec2(-p.x,p.y)))*.25; float l=max(s.r,max(s.g,s.b)); o=vec4(s.rgb*(s.a*1.25+smoothstep(uE,1.2,l)*.16),1.); }`, { uX: { value: null }, uE: { value: .86 } });
  const bulM = gec(`uniform sampler2D uX; uniform vec2 uY; void main(){ vec3 s=texture(uX,u).rgb*.2; float w[4]=float[4](.17,.12,.07,.04); for(int i=1;i<5;i++) s+=(texture(uX,u+uY*float(i)*1.4).rgb+texture(uX,u-uY*float(i)*1.4).rgb)*w[i-1]; o=vec4(s,1.); }`, { uX: { value: null }, uY: { value: new THREE.Vector2() } });
  const sonM = gec(`uniform sampler2D uX,uP,uQ; uniform float uPar,uVin,uGren,uT,uDoy,uKon; uniform vec3 uVR,uTon; vec3 X(vec2 q){ return texture(uX,q).rgb; } float l(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
    void main(){ vec2 p=1./vec2(${W}.,${H}.); vec3 m=X(u); float a=l(X(u+vec2(-p.x,-p.y)*.75)),b=l(X(u+vec2(p.x,-p.y)*.75)),c=l(X(u+vec2(-p.x,p.y)*.75)),d=l(X(u+vec2(p.x,p.y)*.75)),e=l(m); float mn=min(e,min(min(a,b),min(c,d))),mx=max(e,max(max(a,b),max(c,d))); if(mx-mn>.05){ vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float r=max((a+b+c+d)*.03,.008); float s=1./(min(abs(g.x),abs(g.y))+r); g=clamp(g*s,-7.,7.)*p; vec3 A=.5*(X(u+g*(1./3.-.5))+X(u+g*(2./3.-.5))); vec3 B=A*.5+.25*(X(u-g*.5)+X(u+g*.5)); float z=l(B); m=(z<mn||z>mx)?A:B; }
    m+=(texture(uP,u).rgb*.75+texture(uQ,u).rgb*.6)*uPar; m=mix(vec3(l(m)),m,uDoy); m=(m-.5)*uKon+.5; m*=uTon; vec2 q=(u-.5)*vec2(1.25,1.); m=mix(m,m*uVR,smoothstep(.32,.95,length(q)*1.25)*uVin); float n=fract(sin(dot(gl_FragCoord.xy+uT*71.,vec2(12.9898,78.233)))*43758.5453)-.5; o=vec4(m+n*uGren,1.); }`, { uX: { value: null }, uP: { value: B1.texture }, uQ: { value: B3.texture }, uPar: { value: .9 }, uVin: { value: .55 }, uVR: { value: V(.3, .25, .5) }, uGren: { value: .018 }, uT: U.uT, uDoy: { value: 1.04 }, uKon: { value: 1.02 }, uTon: { value: V(1, 1, 1) } });
  // ---- Saydamlar: derinliği kendisi sınar (yumuşak kesişme)
  const SFX = `uniform sampler2D uB; uniform float uYum; float gor(float d){ float z=texture(uB,gl_FragCoord.xy/vec2(${W}.,${H}.)).w; return clamp((z-d)/uYum+.0,0.,1.); }`;
  function saydam(renk, o = {}) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: o.topla ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: o.topla ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, defines: o.doku ? { DOKU: 1 } : {}, vertexShader: `out vec3 vP,vN; out vec2 vU; void main(){ vec4 p=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #endif
  vec4 w=modelMatrix*p; vP=w.xyz; vN=mat3(modelMatrix)*n; vU=uv; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: ORT + SFX + `in vec3 vP,vN; in vec2 vU; out vec4 o; uniform vec3 uR; uniform float uAl,uFre,uSisK; uniform vec4 uDeg; uniform sampler2D uDoku; void main(){ vec4 c=vec4(uR,uAl);
  #ifdef DOKU
  vec4 t=texture(uDoku,vU); c*=vec4(t.rgb/max(t.a,.001),t.a);
  #endif
  float g=uDeg.z>.5?smoothstep(uDeg.x,uDeg.y,vU.y):1.; c.a*=g; if(uFre!=0.){ float f=1.-abs(dot(normalize(vN),normalize(cameraPosition-vP))); c.a*=uFre>0.?mix(.12,1.,pow(f,uFre)):pow(1.-f,-uFre); } c.a*=gor(distance(vP,cameraPosition)); c.rgb=mix(c.rgb,uSis,sis(vP)*uSisK); if(c.a<.003) discard; o=vec4(c.rgb,c.a); }`,
    uniforms: { ...U, uB: K.uB, uYum: { value: o.yum ?? .05 }, uR: { value: renk3(renk) }, uAl: { value: o.a ?? .3 }, uFre: { value: o.fre || 0 }, uSisK: { value: o.topla ? 0 : (o.sis ?? 1) }, uDeg: { value: new THREE.Vector4(...(o.deg ? [o.deg[0], o.deg[1], 1, 0] : [0, 1, 0, 0])) }, uDoku: { value: o.doku || null } } }); }
  const gKam = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 120), T = { ms: 0 };
  // Kare çizimi. sahne: opak; say: saydam; ayar: uygulanmış genel değişkenler
  function ciz(sahne, say, kam, o) {
    kam.updateMatrixWorld(); kam.updateProjectionMatrix(); const th = Math.tan(kam.fov * Math.PI / 360); U.uDPP.value = 2 * th / H; K.uTan.value.set(th * kam.aspect, th); K.uPr.value.copy(kam.projectionMatrix); sahne.updateMatrixWorld(); say.updateMatrixWorld();
    const g = o.golge; if (!T.haz) { T.haz = 1; R.setRenderTarget(GH); R.clear(); } U.uGVar.value = g ? 1 : 0; if (g) { const L3 = U.uL.value; gKam.left = gKam.bottom = -g.r; gKam.right = gKam.top = g.r; gKam.far = g.uz * 2; gKam.position.set(...g.m).addScaledVector(L3, g.uz); gKam.up.set(0, Math.abs(L3.y) > .98 ? 0 : 1, Math.abs(L3.y) > .98 ? 1 : 0); gKam.lookAt(...g.m); gKam.updateMatrixWorld(); gKam.updateProjectionMatrix(); U.uGM.value.multiplyMatrices(gKam.projectionMatrix, gKam.matrixWorldInverse); const kapali = []; sahne.traverseVisible(m => { if (m.isMesh && m.userData.golgesiz) kapali.push(m); }); kapali.forEach(m => m.visible = false); sahne.overrideMaterial = golgeMal; const uv = U.uGH.value; U.uGH.value = null; R.setRenderTarget(GH); R.clear(); R.render(sahne, gKam); sahne.overrideMaterial = null; U.uGH.value = uv; kapali.forEach(m => m.visible = true); }
    R.setRenderTarget(G); R.setClearColor(0, 0); R.clear(); gokKure.visible = true; R.render(gokSahne, kam); R.clearDepth(); R.render(sahne, kam);
    if (o.ao !== 0) { kos(aoM, AO); aoB.uniforms.uX.value = AO.texture; aoB.uniforms.uY.value.set(2.2 / W, 0); kos(aoB, AO2); aoB.uniforms.uX.value = AO2.texture; aoB.uniforms.uY.value.set(0, 2.2 / H); kos(aoB, AO); } cizM.uniforms.uAOG.value = o.ao === 0 ? 0 : (o.ao ?? .9);
    kos(cizM, C1); if (say.children.length) { R.setRenderTarget(C1); R.render(say, kam); }
    let X = C1; if (o.net) { dofM.uniforms.uX.value = C1.texture; dofM.uniforms.uD.value.set(...o.net); kos(dofM, YD); dofK.uniforms.uX.value = C1.texture; dofK.uniforms.uY.value = YD.texture; kos(dofK, C2); X = C2; }
    parM.uniforms.uX.value = X.texture; kos(parM, B1); const bl = (a, b, s) => { bulM.uniforms.uX.value = a.texture; bulM.uniforms.uY.value.set(s / W, 0); kos(bulM, b); bulM.uniforms.uX.value = b.texture; bulM.uniforms.uY.value.set(0, s / H); kos(bulM, a); }; bl(B1, B2, 4); parM.uniforms.uE.value = 9; const e0 = parM.uniforms.uE.value; bulM.uniforms.uX.value = B1.texture; bulM.uniforms.uY.value.set(8 / W, 0); kos(bulM, B3); bl(B3, B4, 16); parM.uniforms.uE.value = o.parE ?? .9;
    sonM.uniforms.uX.value = X.texture; kos(sonM, null); return tuval;
  }
  return { R, U, tuval, mal, kabuk, saydam, ciz, gokU, sonU: sonM.uniforms, cizU: cizM.uniforms, aoU: aoM.uniforms };
})();
