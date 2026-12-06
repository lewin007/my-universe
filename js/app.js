/* MY UNIVERSE — 3D world (Three.js): space, six planets, Captain Azi's ship, travel, tour, gestures. */
(async function () {
  const { Comms, Panel, Audio, hubActions, $ } = UI;
  const enterBtn = $("#enterBtn"), loader = $("#loader");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* World API is defined first so the UI can call it even if 3D fails. */
  const W = (window.World = {
    started: false, mode: "loading",
    goPlanet() { UI.openClassic(); }, goHub() {}, setFocus() {}, startTour() {}, setPilotTalking() {},
    startGesture() {}, stopGesture() {}, gestureActive: () => false, highlightProject() {},
    fromClassic() { if (!W.started) loader.classList.remove("gone"); }
  });

  let THREE;
  try {
    const c = document.createElement("canvas");
    if (!(c.getContext("webgl2") || c.getContext("webgl"))) throw new Error("no webgl");
    THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
  } catch (e) {
    enterBtn.disabled = false; enterBtn.textContent = "Open portfolio";
    enterBtn.onclick = () => { UI.openClassic(); loader.classList.add("gone"); };
    return;
  }

  /* ---------------- renderer / scene ---------------- */
  const canvas = $("#scene");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  /* bloom glow (optional: skipped on small screens / reduced motion / if the add-ons fail to load) */
  let composer = null, bloom = null, filmPass = null;
  if (!reduce && innerWidth >= 700) {
    try {
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
        import("three/addons/postprocessing/EffectComposer.js"), import("three/addons/postprocessing/RenderPass.js"),
        import("three/addons/postprocessing/UnrealBloomPass.js"), import("three/addons/postprocessing/OutputPass.js")]);
      let ShaderPass = null; try { ({ ShaderPass } = await import("three/addons/postprocessing/ShaderPass.js")); } catch (e) {}
      composer = { EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass };
    } catch (e) { composer = null; }
  }
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 4000);
  if (composer) {
    const C = composer; composer = new C.EffectComposer(renderer); composer.addPass(new C.RenderPass(scene, camera));
    bloom = new C.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.5, 0.86); composer.addPass(bloom);
    if (C.ShaderPass) {
      filmPass = new C.ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 } },
        vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; varying vec2 vU;
          float r(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
          void main(){ vec2 d=vU-.5; float e=dot(d,d); vec2 o=d*e*.012;
            vec3 c=vec3(texture2D(tDiffuse,vU+o).r, texture2D(tDiffuse,vU).g, texture2D(tDiffuse,vU-o).b);
            c*=1.-smoothstep(.18,.75,e)*.55;
            c+=(r(vU*vec2(1931.,1213.)+fract(uT))-.5)*.012;
            gl_FragColor=vec4(max(c,0.),1.); }` });
      composer.addPass(filmPass);
    }
    composer.addPass(new C.OutputPass());
  }
  const clock = new THREE.Clock();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  const LIGHT_DIR = V(0.55, 0.45, 0.7).normalize();
  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x1a1030, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.copy(LIGHT_DIR).multiplyScalar(100); scene.add(sun);

  const gradMap = (() => { const t = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: gradMap, ...extra });
  const INK = new THREE.MeshBasicMaterial({ color: 0x05060f, side: THREE.BackSide });
  const outline = (mesh, s = 1.05) => { const o = new THREE.Mesh(mesh.geometry, INK); o.scale.setScalar(s); mesh.add(o); return o; };
  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.25, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glow = (color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; };

  /* ---------------- shared GLSL ---------------- */
  const NOISE = `
    float hsh(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
      return mix(mix(mix(hsh(i),hsh(i+vec3(1,0,0)),f.x),mix(hsh(i+vec3(0,1,0)),hsh(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hsh(i+vec3(0,0,1)),hsh(i+vec3(1,0,1)),f.x),mix(hsh(i+vec3(0,1,1)),hsh(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+.17;a*=.5;}return v;}`;

  /* ---------------- background: nebula + stars ---------------- */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uFade: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${NOISE} varying vec3 vP; uniform float uFade;
      void main(){ vec3 p=vP; float n=fbm(p*2.2+vec3(3.,1.,0.)); float m=fbm(p*4.+n*2.);
        vec3 base=mix(vec3(.010,.013,.045),vec3(.03,.024,.085),smoothstep(-.6,.8,p.y));
        vec3 neb=mix(vec3(.30,.07,.50),vec3(.04,.38,.60),m)*smoothstep(.42,.85,n)*.6;
        vec3 neb2=vec3(.62,.16,.28)*smoothstep(.58,.9,fbm(p*3.-2.))*.3;
        // milky-way band: a tilted great circle with dark dust lanes
        vec3 ax=normalize(vec3(.35,1.,-.25)); float bd=abs(dot(p,ax));
        float band=exp(-bd*bd*22.)*(.55+.45*fbm(p*6.));
        float lanes=smoothstep(.45,.7,fbm(p*9.+3.))*exp(-bd*bd*60.);
        vec3 mw=mix(vec3(.16,.13,.22),vec3(.30,.24,.20),fbm(p*3.+7.))*band*(1.-lanes*.75);
        // micro stars: dense, tiny, brighter inside the band
        vec3 q=p*420.; vec3 cell=floor(q); float h=hsh(cell); vec3 f=fract(q)-.5;
        float st=step(.985-band*.02,h)*smoothstep(.22,0.,length(f))*(.4+.6*hsh(cell+7.));
        vec3 c=base+neb*.6+neb2*.6+mw*.7+vec3(.8,.85,1.)*st*.55;
        gl_FragColor=vec4(c*uFade,1.);}`
  }));
  scene.add(sky);

  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uFade: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aS; attribute float aPh; attribute vec3 aC; varying vec3 vC; varying float vA; uniform float uT,uPR;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
        float tw=.6+.4*sin(uT*(1.+aPh)+aPh*20.); gl_PointSize=aS*uPR*tw*(600./-mv.z); vC=aC; vA=tw; }`,
    fragmentShader: `varying vec3 vC; varying float vA; uniform float uFade;
      void main(){ vec2 d=gl_PointCoord-.5; float r=length(d); float a=smoothstep(.5,0.,r); a+=smoothstep(.06,0.,abs(d.x))*smoothstep(.5,0.,abs(d.y))*.35+smoothstep(.06,0.,abs(d.y))*smoothstep(.5,0.,abs(d.x))*.35;
        gl_FragColor=vec4(vC*a*vA*uFade,1.); }`
  });
  {
    const N = reduce ? 1500 : 3500, pos = new Float32Array(N * 3), s = new Float32Array(N), ph = new Float32Array(N), col = new Float32Array(N * 3);
    const pal = [[1, 1, 1], [0.7, 0.85, 1], [1, 0.85, 0.6], [0.6, 1, 1], [1, 0.7, 0.9]];
    for (let i = 0; i < N; i++) {
      const v = V(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(500 + Math.random() * 900);
      pos.set([v.x, v.y, v.z], i * 3); s[i] = Math.random() < 0.04 ? 7 + Math.random() * 6 : 1.5 + Math.random() * 3; ph[i] = Math.random();
      col.set(pal[Math.random() < 0.7 ? 0 : (1 + Math.floor(Math.random() * 4))], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aS", new THREE.BufferAttribute(s, 1));
    g.setAttribute("aPh", new THREE.BufferAttribute(ph, 1)); g.setAttribute("aC", new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(g, starMat));
  }
  // drifting nebula clouds at several depths, for parallax and depth
  const clouds = [];
  {
    const tex = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
      for (let k = 0; k < 26; k++) {
        const x = 128 + (Math.random() - 0.5) * 120, y = 128 + (Math.random() - 0.5) * 90, r = 30 + Math.random() * 70;
        const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.22)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      }
      const mask = g.createRadialGradient(128, 128, 40, 128, 128, 128); mask.addColorStop(0, "rgba(0,0,0,1)"); mask.addColorStop(1, "rgba(0,0,0,0)");
      g.globalCompositeOperation = "destination-in"; g.fillStyle = mask; g.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    [["#7c3aed", -320, 90, -620, 520, 0.13], ["#0ea5e9", 380, -60, -700, 600, 0.11], ["#db2777", 120, 200, -820, 480, 0.08],
     ["#22d3ee", -480, -140, -520, 380, 0.07], ["#a855f7", 520, 160, -460, 360, 0.06], ["#f97316", -60, -230, -760, 420, 0.05]]
      .forEach(([c, x, y, z, sc, o]) => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        sp.position.set(x, y, z); sp.scale.set(sc * 1.6, sc, 1); sp.material.rotation = Math.random() * 6.28; sp.userData.o = o; scene.add(sp); clouds.push(sp);
      });
  }
  // near dust that streaks during travel
  const dust = (() => {
    const N = 500, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) pos.set([(Math.random() - 0.5) * 360, (Math.random() - 0.5) * 160, (Math.random() - 0.5) * 300 - 20], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.35, color: 0x9fdcff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    scene.add(p); return p;
  })();

  /* ---------------- planets ---------------- */
  const planetVS = `varying vec3 vP; varying vec3 vN; varying vec3 vW;
    void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const planetFS = `${NOISE}
    uniform vec3 cA,cB,cC,uL; uniform float uT,uHl; uniform int uType;
    varying vec3 vP; varying vec3 vN; varying vec3 vW;
    void main(){
      vec3 p=normalize(vP), N=normalize(vN), V=normalize(cameraPosition-vW);
      vec3 col; vec3 emi=vec3(0.);
      float lat=asin(clamp(p.y,-1.,1.)), lon=atan(p.z,p.x);
      if(uType==0){ // TECHNOVA — circuit city
        float f=fbm(p*3.); col=mix(cA,cA*1.8+.03,f);
        float city=smoothstep(.5,.56,fbm(p*5.+2.)); col=mix(col,mix(cA,cB,.35),city);
        vec2 g=abs(fract(vec2(lon*5.,lat*7.)/3.14159)-.5); float line=smoothstep(.475,.5,max(g.x,g.y));
        vec2 g2=abs(fract(vec2(lon*20.,lat*26.)/3.14159)-.5); float l2=smoothstep(.47,.5,max(g2.x,g2.y))*city;
        float pulse=.5+.5*sin(uT*2.5-lon*6.+lat*3.);
        emi=cB*(line*(.35+.65*pulse)+l2*.5)+cC*step(.93,vn(p*60.))*city*1.2;
      } else if(uType==1){ // PROJECT-9 — banded giant
        float w=fbm(p*2.5+vec3(0.,0.,uT*.02));
        float b=sin(p.y*13.+w*5.); col=mix(cA,cB,smoothstep(-.6,.6,b));
        col=mix(col,cC,smoothstep(.75,1.,sin(p.y*31.+w*7.))*.55);
        float spot=smoothstep(.22,.0,length(vec2(lon-.9,(lat+.35)*2.2))); col=mix(col,cC*vec3(1.,.75,.6),spot*.85);
      } else if(uType==2){ // NEBULA — swirling mind
        vec3 q=p*2.+vec3(fbm(p*2.+uT*.04),fbm(p*2.3-uT*.03),0.)*1.6; float m=fbm(q*1.6);
        col=mix(cA,cB,smoothstep(.35,.7,m)); col=mix(col,cC,smoothstep(.62,.8,m)*.8);
        float syn=step(.965,vn(p*48.+floor(uT*1.5))); emi=cC*syn*1.5+cB*smoothstep(.7,.85,m)*.25;
      } else if(uType==3){ // ORBITAL — engineered world
        float land=smoothstep(.5,.53,fbm(p*2.6+1.)); col=mix(cA,cB*.75,land);
        col=mix(col,cC*.85,smoothstep(.62,.66,fbm(p*5.))*land*.5);
        vec2 g=abs(fract(vec2(lon*9.,lat*9.)/3.14159)-.5); float grid=smoothstep(.48,.5,max(g.x,g.y))*land;
        float flow=.5+.5*sin(uT*4.-length(vec2(lon,lat))*14.);
        emi=cB*grid*(.25+.9*flow)+cC*step(.95,vn(p*70.))*(1.-land)*.6;
      } else if(uType==4){ // ORIGIN — home world
        float h=fbm(p*2.4+4.); float land=smoothstep(.5,.52,h);
        vec3 sea=mix(cB*.55,cB,smoothstep(.3,.5,h)); vec3 sand=mix(cA,cC,smoothstep(.55,.75,h)*.6);
        col=mix(sea,sand,land); col=mix(col,vec3(1.),smoothstep(.82,.88,abs(p.y)));
        float cl=smoothstep(.55,.7,fbm(p*3.+vec3(uT*.03,0.,uT*.02))); col=mix(col,vec3(1.),cl*.75);
      } else { // UNKNOWN — something strange
        float m=fbm(p*3.+uT*.03); col=mix(cA,cA*2.5+.02,m);
        float ridge=1.-smoothstep(0.,.035,abs(fbm(p*2.2+uT*.05)-.5));
        float spots=smoothstep(.7,.74,fbm(p*6.-uT*.02));
        float gl=step(.985,fract(sin(floor(p.y*30.+uT*3.)*91.7)*437.))*.8;
        emi=cB*ridge*1.3+cC*spots*.9+cB*gl;
        col=mix(col,cC*.3,spots);
      }
      float d=dot(N,uL); float lit=mix(.22,.55,smoothstep(-.25,-.15,d)); lit=mix(lit,1.,smoothstep(.2,.3,d));
      float term=smoothstep(-.2,.05,d)*(1.-smoothstep(.05,.35,d));
      vec3 c=col*lit*1.15+emi+vec3(1.,.45,.2)*term*.10;

      float rim=pow(1.-max(dot(N,V),0.),2.5);
      c+=cB*rim*(.25+.35*smoothstep(-.2,.5,d)+uHl*.9);            // atmosphere, stronger on the sunlit side
      c+=vec3(.35,.45,1.)*pow(1.-max(dot(N,V),0.),5.)*smoothstep(.1,-.4,d)*.25; // faint cool rim on the night side
      gl_FragColor=vec4(c,1.);
    }`;
  const atmoMat = (color) => new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uC: { value: new THREE.Color(color) }, uI: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uI; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(clamp(1.-abs(dot(vN,vV))*1.05,0.,1.),2.2); f=smoothstep(0.,1.,f)*(1.-pow(1.-abs(dot(vN,vV)),12.)); gl_FragColor=vec4(uC*f*uI*1.4,f); }`
  });

  const planets = []; const pickables = [];
  const sphereGeo = new THREE.SphereGeometry(1, 96, 64);
  PLANETS.forEach((pd, i) => {
    const grp = new THREE.Group(); grp.position.set(...pd.pos); scene.add(grp);
    const uni = { cA: { value: new THREE.Color(pd.colors[0]) }, cB: { value: new THREE.Color(pd.colors[1]) }, cC: { value: new THREE.Color(pd.colors[2]) }, uL: { value: LIGHT_DIR }, uT: { value: 0 }, uHl: { value: 0 }, uType: { value: pd.type } };
    const core = new THREE.Mesh(sphereGeo, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: planetVS, fragmentShader: planetFS }));
    core.scale.setScalar(pd.size); core.rotation.z = 0.25 - i * 0.07; grp.add(core);
    const ol = new THREE.Mesh(sphereGeo, INK); ol.scale.setScalar(pd.size * 1.035); grp.add(ol);
    const atmo = new THREE.Mesh(sphereGeo, atmoMat(pd.colors[1])); atmo.scale.setScalar(pd.size * 1.22); grp.add(atmo);
    core.userData = { planet: i }; pickables.push(core);
    const P = { data: pd, i, grp, core, uni, atmo, extras: [], update: null, hl: 0 };
    buildExtras(P); planets.push(P);
  });

  function buildExtras(P) {
    const r = P.data.size, g = P.grp, col = (k) => new THREE.Color(P.data.colors[k]);
    if (P.data.id === "technova") {
      const ring = new THREE.Group(); ring.rotation.set(0.5, 0, 0.3); g.add(ring);
      const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: col(1) }), 70);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion();
      for (let k = 0; k < 70; k++) { const a = (k / 70) * Math.PI * 2, R = r * (1.6 + Math.random() * 0.35); q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0)); m.compose(V(Math.cos(a) * R, (Math.random() - 0.5) * 0.8, Math.sin(a) * R), q, V(1, 1, 1).multiplyScalar(0.4 + Math.random() * 0.9)); cubes.setMatrixAt(k, m); }
      ring.add(cubes);
      const orb = new THREE.Mesh(new THREE.TorusGeometry(r * 1.75, 0.04, 6, 160), new THREE.MeshBasicMaterial({ color: col(1), transparent: true, opacity: 0.35 })); orb.rotation.x = Math.PI / 2; ring.add(orb);
      P.update = (t) => { ring.rotation.y = t * 0.12; };
    }
    if (P.data.id === "project9") {
      const ringMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { cA: { value: col(1) }, cB: { value: col(2) } },
        vertexShader: `varying vec2 vU; varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform vec3 cA,cB; varying vec3 vP; float h(float x){return fract(sin(x*91.3)*437.5);} void main(){ float d=length(vP.xy); float k=(d-${(r * 1.45).toFixed(2)})/${(r * 0.95).toFixed(2)};
          float band=h(floor(k*28.)); float a=smoothstep(0.,.04,k)*smoothstep(1.,.92,k)*(.35+.55*band)*step(.18,band); if(k>.42&&k<.47) a*=.1;
          gl_FragColor=vec4(mix(cA,cB,band),a*.9); }` });
      const ring = new THREE.Mesh(new THREE.RingGeometry(r * 1.45, r * 2.4, 160, 1), ringMat); ring.rotation.set(-Math.PI / 2 + 0.38, 0.18, 0); g.add(ring);
      // one moon per project
      const moons = new THREE.Group(); g.add(moons); P.moons = [];
      const sc = { completed: "#3ee29a", academic: "#9fb4ff", hackathon: "#ffb547", concept: "#ff8ad8", experiment: "#22d3ee" };
      PROJECTS.forEach((pr, k) => {
        const mr = pr.flagship ? 1.35 : 0.55 + (k % 3) * 0.12;
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(mr, 2), toon(pr.flagship ? "#ff8a3d" : sc[pr.status]));
        outline(m, 1.12); m.userData = { project: pr.id, planet: P.i, moon: true };
        const o = { m, R: r * (pr.flagship ? 2.85 : 2.6 + (k % 4) * 0.42), ph: (k / PROJECTS.length) * Math.PI * 2, sp: 0.08 + (k % 5) * 0.015, tilt: 0.25 + (k % 3) * 0.12 };
        if (pr.flagship) { const gl = glow("#ffb547", mr * 6, 0.7); m.add(gl); }
        moons.add(m); P.moons.push(o); pickables.push(m);
      });
      P.update = (t) => P.moons.forEach((o) => { const a = o.ph + t * o.sp; o.m.position.set(Math.cos(a) * o.R, Math.sin(a) * o.R * o.tilt, Math.sin(a) * o.R); o.m.rotation.y = t; });
    }
    if (P.data.id === "nebula") {
      const N = 900, pos = new Float32Array(N * 3), cl = new Float32Array(N * 3), c1 = col(1), c2 = col(2);
      for (let k = 0; k < N; k++) { const a = Math.random() * Math.PI * 2, R = r * (1.35 + Math.pow(Math.random(), 1.6) * 1.4); pos.set([Math.cos(a) * R, (Math.random() - 0.5) * r * 0.25 * (R / r - 1), Math.sin(a) * R], k * 3); const c = Math.random() < 0.5 ? c1 : c2; cl.set([c.r, c.g, c.b], k * 3); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(cl, 3));
      const cloud = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.32, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
      const disk = new THREE.Group(); disk.rotation.set(0.35, 0, -0.25); disk.add(cloud); g.add(disk);
      // neural links
      const nodes = []; for (let k = 0; k < 26; k++) nodes.push(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(r * (1.25 + Math.random() * 0.3)));
      const lp = []; nodes.forEach((a, x) => nodes.forEach((b, y) => { if (y > x && a.distanceTo(b) < r * 0.9) lp.push(a.x, a.y, a.z, b.x, b.y, b.z); }));
      const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
      const net = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: c2, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); g.add(net);
      nodes.forEach((n) => { const s = glow(c2, 1.1, 0.9); s.position.copy(n); net.add(s); });
      P.update = (t) => { disk.rotation.y = t * 0.1; net.rotation.y = -t * 0.06; net.material.opacity = 0.25 + 0.15 * Math.sin(t * 2); };
    }
    if (P.data.id === "orbital") {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.55, 0.09, 8, 200), new THREE.MeshBasicMaterial({ color: col(1) })); ring.rotation.set(Math.PI / 2 - 0.3, 0.2, 0); g.add(ring);
      const pulses = []; for (let k = 0; k < 6; k++) { const s = glow(col(2), 1.6); ring.add(s); pulses.push(s); }
      const sats = [];
      [[r * 2.1, 0.35, 0.25], [r * 2.5, -0.5, 0.17]].forEach(([R, tilt, sp], k) => {
        const s = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 1.3), toon("#d8dde6")); outline(body, 1.12); s.add(body);
        [-1, 1].forEach((d) => { const pnl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.9), toon("#2a5bd7")); pnl.position.x = d * 1.6; outline(pnl, 1.1); s.add(pnl); });
        const tip = glow("#ff5f5f", 1.2); tip.position.y = 0.8; s.add(tip); s.userData = { tip };
        g.add(s); sats.push({ s, R, tilt, sp, ph: k * 2.4 });
      });
      P.update = (t) => {
        pulses.forEach((p, k) => { const a = t * 0.9 + (k / 6) * Math.PI * 2; p.position.set(Math.cos(a) * r * 1.55, Math.sin(a) * r * 1.55, 0); });
        sats.forEach((o) => { const a = o.ph + t * o.sp; o.s.position.set(Math.cos(a) * o.R, Math.sin(a) * o.R * o.tilt, Math.sin(a) * o.R); o.s.lookAt(g.position); o.s.userData.tip.material.opacity = (Math.sin(t * 6 + o.ph) > 0.3) ? 1 : 0.15; });
      };
    }
    if (P.data.id === "origin") {
      const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.24, 3), toon("#cfc7b8")); outline(moon, 1.08); g.add(moon);
      const house = glow("#ffd27a", 2.2, 0.9); g.add(house);
      P.update = (t) => { const a = t * 0.2; moon.position.set(Math.cos(a) * r * 1.9, Math.sin(a) * r * 0.45, Math.sin(a) * r * 1.9); house.position.copy(V(-0.35, 0.55, 0.76).normalize().multiplyScalar(r * 1.01)).applyAxisAngle(V(0, 1, 0), t * 0.05); house.material.opacity = 0.5 + 0.4 * Math.sin(t * 3); };
    }
    if (P.data.id === "unknown") {
      const portal = new THREE.Mesh(new THREE.TorusGeometry(r * 1.55, r * 0.12, 24, 120), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, a: { value: col(1) }, b: { value: col(2) } },
        vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform float uT; uniform vec3 a,b; varying vec2 vU; void main(){ float s=sin(vU.x*60.-uT*4.+sin(vU.y*6.28)*2.); vec3 c=mix(a,b,smoothstep(-.3,.3,s)); gl_FragColor=vec4(c*1.1,1.); }` }));
      outline(portal, 1.02); portal.rotation.set(1.2, 0.3, 0); g.add(portal);
      const odd = [];
      [new THREE.OctahedronGeometry(1.1), new THREE.TetrahedronGeometry(1.2), new THREE.ConeGeometry(0.8, 1.8, 5), new THREE.TorusKnotGeometry(0.6, 0.22, 64, 8), new THREE.DodecahedronGeometry(0.9)].forEach((geo, k) => {
        const m = new THREE.Mesh(geo, toon(k % 2 ? P.data.colors[2] : P.data.colors[1])); outline(m, 1.1); g.add(m); odd.push({ m, ph: k * 1.3, R: r * (1.9 + (k % 3) * 0.3) });
      });
      P.update = (t) => { portal.material.uniforms.uT.value = t; portal.rotation.z = t * 0.2; odd.forEach((o) => { const a = o.ph + t * 0.15; o.m.position.set(Math.cos(a) * o.R, Math.sin(t * 0.8 + o.ph) * 2.5, Math.sin(a) * o.R); o.m.rotation.x = t * 0.7 + o.ph; o.m.rotation.y = t * 0.5; }); };
    }
  }

  /* ---------------- scenery: sun, asteroid belt, shooting stars ---------------- */
  const sunPos = LIGHT_DIR.clone().multiplyScalar(900).add(V(0, 120, -400));
  [["#ffffff", 70, 1], ["#ffd59a", 260, 0.55], ["#ff9a5a", 620, 0.18]].forEach(([c, s, o]) => { const g = glow(c, s, o); g.position.copy(sunPos); scene.add(g); });
  if (!reduce) import("three/addons/objects/Lensflare.js").then(({ Lensflare, LensflareElement }) => {
    const ring = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
      const r = g.createRadialGradient(64, 64, 34, 64, 64, 62); r.addColorStop(0, "rgba(255,255,255,0)"); r.addColorStop(0.6, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    const light = new THREE.PointLight(0xffffff, 0, 1); light.position.copy(sunPos);
    const lf = new Lensflare();
    lf.addElement(new LensflareElement(glowTex, 380, 0, new THREE.Color(0xffd9a0)));
    lf.addElement(new LensflareElement(ring, 90, 0.35, new THREE.Color(0x7dd3fc)));
    lf.addElement(new LensflareElement(glowTex, 50, 0.6, new THREE.Color(0xc084fc)));
    lf.addElement(new LensflareElement(ring, 140, 0.85, new THREE.Color(0xfbbf24)));
    lf.addElement(new LensflareElement(glowTex, 30, 1.0, new THREE.Color(0x67e8f9)));
    light.add(lf); scene.add(light);
  }).catch(() => {});
  const belt = new THREE.Group(); belt.position.set(15, -30, -60); belt.rotation.set(0.16, 0, 0.05); scene.add(belt);
  {
    const N = reduce ? 120 : 320, rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), toon("#8f8796"), N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let k = 0; k < N; k++) {
      const a = Math.random() * Math.PI * 2, R = 150 + (Math.random() - 0.5) * 40, sc = 0.4 + Math.pow(Math.random(), 3) * 2.6;
      q.setFromEuler(e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6));
      m.compose(V(Math.cos(a) * R, (Math.random() - 0.5) * 6, Math.sin(a) * R), q, V(sc, sc * (0.6 + Math.random() * 0.6), sc)); rocks.setMatrixAt(k, m);
    }
    belt.add(rocks);
  }
  const shooters = [];
  for (let k = 0; k < 3; k++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.35), mat); scene.add(m); shooters.push({ m, t: -Math.random() * 10, v: V(0, 0, 0) });
  }
  function updateShooters(dt) {
    shooters.forEach((s) => {
      s.t += dt;
      if (s.t > 1.4) { s.t = -(4 + Math.random() * 9); s.m.material.opacity = 0; }
      if (s.t < 0) return;
      if (s.t < dt * 1.5) { s.m.position.set(-150 + Math.random() * 300, 60 + Math.random() * 70, -260 - Math.random() * 150); s.v.set(-1 - Math.random(), -0.45, 0).normalize().multiplyScalar(170); s.m.rotation.z = Math.atan2(s.v.y, s.v.x); }
      s.m.position.addScaledVector(s.v, dt); s.m.material.opacity = Math.sin((s.t / 1.4) * Math.PI) * 0.9;
    });
  }
  /* engine trail */
  const TRAIL = 160, trailPos = new Float32Array(TRAIL * 3), trailLife = new Float32Array(TRAIL); let trailI = 0;
  const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute("position", new THREE.BufferAttribute(trailPos, 3)); trailGeo.setAttribute("aL", new THREE.BufferAttribute(trailLife, 1));
  const trail = new THREE.Points(trailGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPR: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aL; varying float vL; uniform float uPR; void main(){ vL=aL; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=(2.+aL*10.)*uPR*(40./-mv.z); }`,
    fragmentShader: `varying float vL; void main(){ float r=length(gl_PointCoord-.5); float a=smoothstep(.5,0.,r)*vL; gl_FragColor=vec4(mix(vec3(1.,.35,.1),vec3(1.,.85,.5),vL)*a,1.); }` }));
  trail.frustumCulled = false; scene.add(trail);

  /* ---------------- Captain Azi's ship (original design) ---------------- */
  const ship = new THREE.Group(); scene.add(ship);
  const shipBody = new THREE.Group(); ship.add(shipBody);
  {
    const prof = [[0, -0.62], [0.9, -0.6], [1.9, -0.42], [2.7, -0.14], [3.05, 0.02], [2.75, 0.22], [1.8, 0.42], [0.9, 0.5], [0, 0.52]].map(([x, y]) => new THREE.Vector2(x, y));
    const hull = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), toon("#c3c9d6")); outline(hull, 1.035); shipBody.add(hull);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon("#7d8596")); belly.scale.y = 0.45; belly.position.y = -0.55; outline(belly, 1.06); shipBody.add(belly);
    const band = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.1, 10, 96), new THREE.MeshBasicMaterial({ color: 0xffb547 })); band.rotation.x = Math.PI / 2; band.position.y = 0.04; shipBody.add(band);
    const under = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 10, 64), new THREE.MeshBasicMaterial({ color: 0x22d3ee })); under.rotation.x = Math.PI / 2; under.position.y = -0.8; shipBody.add(under);
    const underGlow = glow("#22d3ee", 4.5, 0.55); underGlow.position.y = -1.1; shipBody.add(underGlow);
    // panel details
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + 0.2; const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.28), toon("#8a92a3")); pnl.position.set(Math.cos(a) * 2.2, 0.32, Math.sin(a) * 2.2); pnl.rotation.y = -a; pnl.rotation.z = -0.22; shipBody.add(pnl); }
    // headlights (front = +z)
    [-0.55, 0.55].forEach((a) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); l.position.set(Math.sin(a) * 2.85, 0.05, Math.cos(a) * 2.85); shipBody.add(l); const gl = glow("#fff2b0", 2.4, 0.9); gl.position.copy(l.position); shipBody.add(gl); });
    // thrusters (back = -z)
    ship.userData.flames = [];
    [-1.05, 1.05].forEach((x) => {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.3, 20), toon("#5d6474")); can.rotation.x = Math.PI / 2; can.position.set(x, 0.05, -2.75); outline(can, 1.08); shipBody.add(can);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.07, 8, 24), toon("#2b2f3a")); rim.position.set(x, 0.05, -3.42); shipBody.add(rim);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.8, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xff9a3d, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      fl.rotation.x = -Math.PI / 2; fl.position.set(x, 0.05, -4.3); shipBody.add(fl);
      const fg = glow("#ff8a3d", 2.6, 0.8); fg.position.set(x, 0.05, -3.7); shipBody.add(fg);
      ship.userData.flames.push({ fl, fg });
    });
    // cockpit: Captain Azi + glass dome
    const tex = new THREE.TextureLoader().load("assets/azi/bust.png"); tex.colorSpace = THREE.SRGBColorSpace;
    const pilot = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.02 }));
    pilot.scale.set(1.2, 1.49, 1); pilot.position.set(0, 1.12, 0.1); shipBody.add(pilot); ship.userData.pilot = pilot;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.25, 24), toon("#3a2f2a")); seat.position.y = 0.6; shipBody.add(seat);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhongMaterial({ color: 0x9fe9ff, transparent: true, opacity: 0.22, shininess: 120, specular: 0xffffff, depthWrite: false, side: THREE.DoubleSide }));
    dome.position.y = 0.5; dome.scale.y = 1.12; shipBody.add(dome);
    const domeRim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.1, 10, 48), toon("#2b2f3a")); domeRim.rotation.x = Math.PI / 2; domeRim.position.y = 0.52; shipBody.add(domeRim);
    const shine = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 6, 24, 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); shine.position.set(-0.2, 1.55, 0.6); shine.rotation.set(-0.6, 0.4, 1.9); shipBody.add(shine);
    // antenna
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9), toon("#5d6474")); ant.position.set(0.9, 2.05, -0.6); ant.rotation.z = -0.3; shipBody.add(ant);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff4d6d })); tip.position.set(1.04, 2.5, -0.6); shipBody.add(tip); ship.userData.tip = tip;
    ship.userData.tipGlow = glow("#ff4d6d", 1.2); ship.userData.tipGlow.position.copy(tip.position); shipBody.add(ship.userData.tipGlow);
  }
  ship.scale.setScalar(1.25);
  let pilotTalk = false, thrust = 0.35;
  W.setPilotTalking = (b) => { pilotTalk = b; };

  /* ---------------- camera rig ---------------- */
  const HUB = { cam: V(15, 9, 96), look: V(15, -1, -14), ship: V(15, -11, 52) };
  const rig = { pos: HUB.cam.clone(), look: HUB.look.clone() };
  const shipState = { pos: V(70, 40, -420), yaw: Math.PI, bank: 0, pitch: 0 };
  let aspectPush = 1;
  function fit() {
    const a = innerWidth / innerHeight; aspectPush = Math.max(1, (a < 1 ? 2.2 : 1.85) / a);
    renderer.setSize(innerWidth, innerHeight); camera.aspect = a; camera.updateProjectionMatrix();
    starMat.uniforms.uPR.value = renderer.getPixelRatio();
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); }
  }
  addEventListener("resize", fit); fit();
  const hubCam = () => HUB.look.clone().add(HUB.cam.clone().sub(HUB.look).multiplyScalar(aspectPush));
  const isNarrow = () => innerWidth < 900;

  /* ---------------- labels ---------------- */
  const labelsEl = $("#labels");
  const labels = PLANETS.map((p, i) => {
    const d = document.createElement("div"); d.className = "plabel"; d.innerHTML = `<em>${p.n}</em><b>${p.name}</b><span>${p.sub}</span>`;
    d.addEventListener("click", () => W.goPlanet(p.id)); d.addEventListener("mouseenter", () => W.setFocus(i, true)); labelsEl.appendChild(d); return d;
  });

  /* ---------------- interaction ---------------- */
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), par = { x: 0, y: 0 };
  let hovered = null, focus = -1, current = null, travelling = false, tourIdx = -1, lastInteract = performance.now(), idleSaid = false;
  W.setFocus = (i, quiet) => {
    focus = i; document.querySelectorAll(".dock-btn").forEach((b, k) => b.classList.toggle("focus", k === i));
    labels.forEach((l, k) => l.classList.toggle("focus", k === i)); if (!quiet) Audio.blip(660 + i * 40, 0.05, "sine", 0.012);
  };
  canvas.addEventListener("pointermove", (e) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); par.x = mouse.x; par.y = mouse.y; lastInteract = performance.now();
  });
  canvas.addEventListener("click", () => {
    if (W.mode !== "hub" && W.mode !== "planet") return;
    if (hovered) { const u = hovered.userData; if (u.moon) W.goPlanet("project9", { project: u.project }); else W.goPlanet(PLANETS[u.planet].id); }
  });
  addEventListener("keydown", (e) => {
    lastInteract = performance.now();
    if (e.key === "Escape") { if ($("#lightbox").classList.contains("open")) $("#lightbox").click(); else if ($("#modal").classList.contains("open")) UI.closeModal(); else if ($("#classic").classList.contains("open")) UI.closeClassic(); else if (W.mode === "intro") endIntro("free"); else W.goHub(); return; }
    if (!W.started || W.mode === "intro" || $("#classic").classList.contains("open")) return;
    if (e.target.closest && e.target.closest("input,textarea")) return;
    if (e.key === "ArrowRight") W.setFocus((focus + 1 + PLANETS.length) % PLANETS.length);
    if (e.key === "ArrowLeft") W.setFocus((Math.max(focus, 0) - 1 + PLANETS.length) % PLANETS.length);
    if (e.key === "Enter" && focus >= 0 && document.activeElement === document.body) W.goPlanet(PLANETS[focus].id);
  });

  /* ---------------- travel ---------------- */
  function planetView(P) {
    const pos = P.grp.position, r = P.data.size * (P.data.id === "project9" ? 1.35 : 1);
    const toCam = hubCam().sub(pos).normalize();
    const right = V(0, 1, 0).cross(toCam).normalize();
    const narrow = isNarrow(), panelFrac = narrow ? 0 : Math.min(620, Math.max(380, innerWidth * 0.5)) / innerWidth;
    const cam = pos.clone().add(toCam.clone().multiplyScalar(r * (narrow ? 5.6 : 4.6))).add(V(0, r * 0.6, 0));
    const look = pos.clone().add(right.clone().multiplyScalar(narrow ? 0 : r * 2.6 * panelFrac)).add(V(0, narrow ? -r * 0.7 : -r * 0.15, 0));
    const shipP = pos.clone().add(toCam.clone().multiplyScalar(r * (narrow ? 2.4 : 2.2))).add(right.clone().multiplyScalar(narrow ? -r * 0.3 : -r * 0.15)).add(V(0, r * (narrow ? 0.35 : 0.72), 0));
    return { cam, look, ship: shipP };
  }
  function fly(to, dur = 2.4) {
    travelling = true; document.body.classList.add("traveling"); Audio.whoosh(dur * 0.9);
    const from = shipState.pos.clone(), mid = from.clone().lerp(to.ship, 0.5).add(V(0, 10, 4));
    const curve = new THREE.CatmullRomCurve3([from, mid, to.ship]);
    const prox = { t: 0 }, camFrom = rig.pos.clone(), lookFrom = rig.look.clone();
    gsap.killTweensOf(prox); thrust = 1;
    return new Promise((res) => {
      gsap.to(prox, { t: 1, duration: reduce ? 0.01 : dur, ease: "power2.inOut",
        onUpdate() {
          const t = prox.t, p = curve.getPointAt(t), ahead = curve.getPointAt(Math.min(1, t + 0.03));
          shipState.pos.copy(p);
          if (t < 0.97) { const yaw = Math.atan2(ahead.x - p.x, ahead.z - p.z); const dy = yaw - shipState.yaw; shipState.bank = THREE.MathUtils.clamp(-Math.atan2(Math.sin(dy), Math.cos(dy)) * 2.2, -0.5, 0.5); shipState.yaw += Math.atan2(Math.sin(dy), Math.cos(dy)) * 0.18; shipState.pitch = THREE.MathUtils.clamp((ahead.y - p.y) * 0.4, -0.3, 0.3); }
          const e = t * t * (3 - 2 * t);
          rig.pos.lerpVectors(camFrom, to.cam, e); rig.look.lerpVectors(lookFrom, to.look, e);
        },
        onComplete() { travelling = false; thrust = 0.35; shipState.bank = 0; shipState.pitch = 0; document.body.classList.remove("traveling"); res(); }
      });
    });
  }
  function faceTarget(target) { const d = target.clone().sub(shipState.pos); gsap.to(shipState, { yaw: Math.atan2(d.x, d.z), duration: 0.8, ease: "power2.out" }); }

  W.goPlanet = async (id, opt = {}) => {
    if (!W.started) return;
    if (W.mode === "intro") endIntro("free", true);
    const i = PLANETS.findIndex((p) => p.id === id); if (i < 0) return;
    lastInteract = performance.now(); W.setFocus(i, true);
    document.querySelectorAll(".dock-btn").forEach((b, k) => b.classList.toggle("active", k === i));
    if (current === i && !travelling) { Panel.open(id, opt); return; }
    current = i; W.mode = "travel"; Panel.close(); Comms.cancel();
    if (!opt.tour) tourIdx = -1;
    Comms.say({ id: null, expr: "confident", text: "Setting course for " + PLANETS[i].name + "…" });
    await fly(planetView(planets[i]));
    if (current !== i) return;
    W.mode = "planet"; faceTarget(rig.pos.clone().add(V(-6, 0, 0))); gsap.to(ship.scale, { x: 0.85, y: 0.85, z: 0.85, duration: 0.8 });
    Panel.open(id, opt);
    const pd = PLANETS[i]; const acts = [];
    if (tourIdx >= 0) {
      if (tourIdx < PLANETS.length - 1) acts.push({ label: "Next planet → " + PLANETS[tourIdx + 1].name, primary: true, fn: () => tourStep(tourIdx + 1) });
      else acts.push({ label: "Finish the tour", primary: true, fn: () => { tourIdx = -1; W.goHub(LINES.tourEnd); } });
      acts.push({ label: "Stop tour", fn: () => { tourIdx = -1; W.goHub(); } });
    } else {
      const nx = PLANETS[(i + 1) % PLANETS.length]; acts.push({ label: "Next: " + nx.name, fn: () => W.goPlanet(nx.id) }, { label: "Back to hub", fn: () => W.goHub() });
    }
    Comms.say({ id: pd.voice, expr: pd.expr, text: pd.line }, acts).then((ok) => { if (ok && innerWidth < 1250 && W.mode === "planet" && current === i) setTimeout(() => { if (W.mode === "planet" && current === i && !Comms.el.classList.contains("speaking")) Comms.el.classList.add("min"); }, 3500); });
  };
  W.goHub = async (line) => {
    if (!W.started || W.mode === "intro") return;
    Panel.close(); document.querySelectorAll(".dock-btn").forEach((b) => b.classList.remove("active"));
    if (current === null && !travelling) { Comms.say(line && line.text ? line : LINES.back, hubActions()); return; }
    current = null; W.mode = "travel"; Comms.cancel();
    await fly({ cam: hubCam(), look: HUB.look.clone(), ship: HUB.ship.clone() }, 2);
    if (current !== null) return;
    W.mode = "hub"; faceTarget(hubCam()); lastInteract = performance.now(); gsap.to(ship.scale, { x: 1.25, y: 1.25, z: 1.25, duration: 0.8 });
    Comms.say(line && line.text ? line : LINES.back, hubActions());
  };
  function tourStep(k) { tourIdx = k; W.goPlanet(PLANETS[k].id, { tour: true }); }
  W.startTour = () => { if (W.mode === "intro") endIntro("tour"); else tourStep(0); };
  W.highlightProject = () => {};

  /* ---------------- intro ---------------- */
  let introToken = 0, introTween = null;
  async function runIntro() {
    const my = ++introToken; W.mode = "intro"; document.body.classList.add("is-intro", "started");
    gsap.to(starMat.uniforms.uFade, { value: 1, duration: reduce ? 0.01 : 2.5, ease: "power1.in" });
    gsap.to(sky.material.uniforms.uFade, { value: 1, duration: reduce ? 0.01 : 4 });
    clouds.forEach((c) => gsap.to(c.material, { opacity: c.userData.o, duration: reduce ? 0.01 : 5 }));
    const greet = HUB.cam.clone().add(V(-1, -3, -18));
    const curve = new THREE.CatmullRomCurve3([V(90, 45, -420), V(60, 20, -140), V(-35, 6, -10), V(-12, -2, 50), greet]);
    rig.pos.copy(hubCam()); rig.look.copy(HUB.look);
    thrust = 1; Audio.whoosh(4);
    const prox = { t: 0 };
    await new Promise((res) => introTween = gsap.to(prox, { t: 1, duration: reduce ? 0.01 : 5.2, delay: reduce ? 0 : 1.4, ease: "power2.inOut",
      onUpdate() { const t = prox.t, p = curve.getPointAt(t), a = curve.getPointAt(Math.min(1, t + 0.02)); shipState.pos.copy(p);
        if (t < 0.92) { const yaw = Math.atan2(a.x - p.x, a.z - p.z); const dy = Math.atan2(Math.sin(yaw - shipState.yaw), Math.cos(yaw - shipState.yaw)); shipState.yaw += dy * 0.15; shipState.bank = THREE.MathUtils.clamp(-dy * 3, -0.55, 0.55); }
        rig.look.lerpVectors(HUB.look, p.clone().lerp(HUB.look, 0.35), Math.sin(t * Math.PI) * 0.6);
      }, onComplete: res }));
    if (my !== introToken) return;
    thrust = 0.35; shipState.bank = 0;
    gsap.to(shipState, { yaw: Math.atan2(hubCam().x - shipState.pos.x, hubCam().z - shipState.pos.z), duration: 1, ease: "power2.out" });
    gsap.to(rig.look, { x: greet.x, y: greet.y - 2.2, z: greet.z, duration: 1.2, ease: "power2.inOut" });
    for (const line of LINES.intro.slice(0, 3)) { if (my !== introToken) return; await Comms.say(line); if (my !== introToken) return; await wait(350); }
    if (my !== introToken) return;
    Comms.say(LINES.intro[3], [
      { label: "🚀 Start the journey", primary: true, fn: () => endIntro("tour") },
      { label: "Explore freely", fn: () => endIntro("free") },
      { label: "Skip introduction", fn: () => endIntro("free") }
    ]);
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function endIntro(mode, silent) {
    if (W.mode !== "intro") return;
    introToken++; gsap.killTweensOf(shipState); gsap.killTweensOf(rig.look); if (introTween) introTween.kill(); Comms.cancel();
    lastInteract = performance.now(); thrust = 0.35; shipState.bank = 0;
    starMat.uniforms.uFade.value = Math.max(starMat.uniforms.uFade.value, 1); sky.material.uniforms.uFade.value = 1; clouds.forEach((c) => { gsap.killTweensOf(c.material); c.material.opacity = c.userData.o; });
    document.body.classList.remove("is-intro", "started"); W.mode = "hub"; current = null;
    if (mode === "tour") { tourStep(0); return; }
    if (silent) return;
    fly({ cam: hubCam(), look: HUB.look.clone(), ship: HUB.ship.clone() }, 2).then(() => { if (W.mode === "hub" || W.mode === "travel") { W.mode = "hub"; faceTarget(hubCam()); Comms.say(LINES.free, hubActions()); } });
    W.mode = "travel";
  }
  $("#skipBtn").addEventListener("click", () => endIntro("free"));

  /* ---------------- hand control: "air mouse" (MediaPipe, optional, runs locally) ----------------
     Your index finger moves a cursor. Hold still 1 s on anything = click. Pinch = instant click.
     Fist = back to hub. Cursor at top/bottom edge of a panel = scroll. */
  const DWELL = 1000;
  const G = { on: false, stream: null, lm: null, raf: 0, x: innerWidth / 2, y: innerHeight / 2, seen: false, lastSeen: 0,
    target: null, targetKey: "", since: 0, locked: "", pinch: false, fistT: 0, cool: 0 };
  const cur = $("#handCursor"), curRing = cur.querySelector(".hc-prog"), curLabel = cur.querySelector(".hc-label"), hint = $("#handHint");
  const RING = 2 * Math.PI * 26; curRing.style.strokeDasharray = RING;
  W.gestureActive = () => G.on;
  function showHint(html) { hint.innerHTML = html; hint.classList.toggle("show", !!html); }
  W.startGesture = async () => {
    const hud = $("#gestureHud"), st = $("#gState"), video = $("#cam");
    hud.classList.add("show"); st.textContent = "Asking for camera permission…"; $("#gestureBtn").classList.add("on");
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("no camera api");
      G.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: "user" }, audio: false });
      video.srcObject = G.stream; await video.play();
      st.textContent = "Loading hand tracking (first time ~8 MB)…";
      if (!G.lm) {
        const base = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
        const vision = await import(base + "/vision_bundle.mjs");
        const files = await vision.FilesetResolver.forVisionTasks(base + "/wasm");
        G.lm = await vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", delegate: "GPU" }, runningMode: "VIDEO", numHands: 1, minHandDetectionConfidence: 0.6, minTrackingConfidence: 0.5 });
      }
      G.on = true; G.seen = false; G.lastSeen = performance.now(); document.body.classList.add("gesture-on");
      st.textContent = "Raise your hand ✋";
      showHint(`<b>✋ Raise one hand</b><span>Palm facing the camera, about an arm's length away</span>`);
      loopGesture();
    } catch (err) {
      st.textContent = err && err.name === "NotAllowedError" ? "Camera permission was refused." : "Camera unavailable on this device.";
      showHint(`<b>No camera — no problem</b><span>Mouse, keyboard and touch still work everywhere.</span>`);
      setTimeout(() => { showHint(""); W.stopGesture(true); }, 3200);
    }
  };
  W.stopGesture = (quiet) => {
    const wasOn = G.on; G.on = false; cancelAnimationFrame(G.raf);
    if (G.stream) G.stream.getTracks().forEach((t) => t.stop()); G.stream = null;
    $("#gestureHud").classList.remove("show"); $("#gestureBtn").classList.remove("on");
    document.body.classList.remove("gesture-on"); cur.classList.remove("show"); showHint(""); setGTarget(null, "");
    if (wasOn && !quiet && W.mode !== "intro") Comms.say(LINES.gestureOff);
  };
  $("#gestureStop").addEventListener("click", () => W.stopGesture());
  $("#gestureGuide").addEventListener("click", () => UI.Gesture.guide(true));

  function setGTarget(t, key) {
    if (G.target && G.target.classList) G.target.classList.remove("g-hover");
    G.target = t; G.targetKey = key; G.since = performance.now();
    if (t && t.classList) t.classList.add("g-hover");
  }
  function gTargetName(t) {
    if (!t) return "";
    if (t === "planet") { const u = hovered && hovered.userData; return u ? (u.moon ? "this project" : PLANETS[u.planet].name) : ""; }
    const named = t.querySelector && t.querySelector(".plabel b, h4, b");
    const txt = (t.getAttribute("aria-label") || (t.classList.contains("plabel") || t.classList.contains("pcard") ? named && named.textContent : t.textContent) || "").replace(/\s+/g, " ").trim();
    return txt.length > 26 ? txt.slice(0, 24) + "…" : txt;
  }
  function gClick() {
    const t = G.target; if (!t) return;
    Audio.blip(990, 0.07, "sine", 0.03); G.cool = performance.now() + 700; G.locked = G.targetKey;
    cur.classList.add("clicked"); setTimeout(() => cur.classList.remove("clicked"), 250);
    if (t === "planet") { const u = hovered && hovered.userData; if (!u) return; if (u.moon) W.goPlanet("project9", { project: u.project }); else W.goPlanet(PLANETS[u.planet].id); }
    else t.click();
  }
  function findTarget(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return [null, ""];
    if (el === canvas) {
      mouse.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
      if (W.mode === "hub" || W.mode === "planet") { ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(pickables, false)[0]; hovered = h ? h.object : null; }
      return hovered ? ["planet", "p:" + hovered.uuid] : [null, ""];
    }
    hovered = null;
    const t = el.closest("button:not([disabled]), a[href], .plabel, figure[data-full], .chip");
    if (!t || t.closest("#gestureHud")) return [null, ""];
    return [t, "d:" + (t.id || "") + (t.dataset.proj || t.dataset.planet || t.dataset.tab || "") + t.textContent.slice(0, 40)];
  }
  /* test hook: feed simulated landmarks (used for automated testing without a camera) */
  W.__simHand = (getHand) => { G.sim = true; G.lm = { detectForVideo: () => { const h = getHand(); return { landmarks: h ? [h] : [] }; } }; G.on = true; G.seen = false; G.lastSeen = performance.now(); $("#gestureHud").classList.add("show"); document.body.classList.add("gesture-on"); loopGesture(); };
  function loopGesture() {
    if (!G.on) return;
    const video = $("#cam"), cv = $("#camDots"), ctx = cv.getContext("2d"), st = $("#gState"), now = performance.now();
    if (video.readyState >= 2 || G.sim) {
      const res = G.lm.detectForVideo(video, now);
      cv.width = cv.clientWidth; cv.height = cv.clientHeight; ctx.clearRect(0, 0, cv.width, cv.height);
      const h = res.landmarks && res.landmarks[0];
      if (h) {
        // skeleton preview
        ctx.strokeStyle = "rgba(34,211,238,.8)"; ctx.lineWidth = 2;
        [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]].forEach((ch) => { ctx.beginPath(); ch.forEach((k, j) => { const p = h[k]; j ? ctx.lineTo(p.x * cv.width, p.y * cv.height) : ctx.moveTo(p.x * cv.width, p.y * cv.height); }); ctx.stroke(); });
        ctx.fillStyle = "#ffb547"; ctx.beginPath(); ctx.arc(h[8].x * cv.width, h[8].y * cv.height, 5, 0, 7); ctx.fill();
        const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), size = d(h[0], h[9]) || 0.1;
        const pinchNow = d(h[4], h[8]) / size < 0.3;
        const fist = [8, 12, 16, 20].reduce((s, k) => s + d(h[k], h[0]), 0) / 4 / size < 1.0 && !pinchNow;
        if (!G.seen) { G.seen = true; Comms.say(LINES.gestureOn); showHint(`<b>👆 Got you!</b><span>Point at a planet and hold still for 1 second</span>`); setTimeout(() => { if (G.on) showHint(""); }, 3500); }
        G.lastSeen = now; lastInteract = now;
        // cursor: index fingertip blended with its knuckle (steadier), mapped from the comfortable middle of the camera view
        const fx = 1 - (h[8].x * 0.7 + h[5].x * 0.3), fy = h[8].y * 0.7 + h[5].y * 0.3;
        const tx = THREE.MathUtils.clamp((fx - 0.15) / 0.7, 0, 1) * innerWidth, ty = THREE.MathUtils.clamp((fy - 0.12) / 0.6, 0, 1) * innerHeight;
        if (!pinchNow) { const dist = Math.hypot(tx - G.x, ty - G.y), k = dist < 6 ? 0.08 : dist < 40 ? 0.25 : 0.45; G.x += (tx - G.x) * k; G.y += (ty - G.y) * k; }
        cur.classList.add("show"); cur.style.transform = `translate(${G.x}px,${G.y}px)`;
        par.x = (G.x / innerWidth) * 2 - 1; par.y = -(G.y / innerHeight) * 2 + 1;
        // target + dwell
        const [t, key] = findTarget(G.x, G.y);
        if (key !== G.targetKey) { setGTarget(t, key); if (key !== G.locked) G.locked = ""; }
        let prog = 0;
        if (t && G.locked !== key && now > G.cool) { prog = Math.min(1, (now - G.since) / DWELL); if (prog >= 1) gClick(); }
        if (pinchNow && !G.pinch && t && now > G.cool) gClick();
        G.pinch = pinchNow;
        // fist = back
        if (fist) { G.fistT = G.fistT || now; if (now - G.fistT > 600 && now > G.cool) { G.cool = now + 1500; G.fistT = 0; if ($("#lightbox").classList.contains("open")) $("#lightbox").click(); else if ($("#modal").classList.contains("open")) UI.closeModal(); else if ($("#classic").classList.contains("open")) UI.closeClassic(); else if (W.mode === "planet") W.goHub(); } } else G.fistT = 0;
        // edge scrolling inside panels
        let scrolling = 0; const sc = document.elementFromPoint(G.x, G.y); const box = sc && sc.closest("#panel.open, #classic.open");
        if (box) { const r = box.getBoundingClientRect(), rel = (G.y - r.top) / r.height; if (rel > 0.85) scrolling = 1; else if (rel < 0.15 && box.scrollTop > 0) scrolling = -1; if (scrolling) box.scrollTop += scrolling * 9; }
        curRing.style.strokeDashoffset = RING * (1 - prog);
        cur.className = "show" + (t ? " over" : "") + (pinchNow ? " pinch" : "") + (fist ? " fist" : "") + (scrolling ? (scrolling > 0 ? " sdown" : " sup") : "");
        curLabel.textContent = fist ? "✊ Back" : scrolling ? (scrolling > 0 ? "Scrolling ↓" : "Scrolling ↑") : t ? (G.locked === key ? "Move to another item" : "Hold · " + gTargetName(t)) : "";
        st.textContent = fist ? "✊ Fist — going back" : pinchNow ? "🤏 Pinch — click!" : t ? "👆 Hold still to open" : "👆 Point at a planet or button";
      } else {
        cur.classList.remove("show"); setGTarget(null, "");
        st.textContent = "No hand visible";
        if (now - G.lastSeen > 2500) showHint(`<b>✋ I can't see your hand</b><span>Raise it in front of the camera, palm facing the screen</span>`);
      }
    }
    G.raf = requestAnimationFrame(loopGesture);
  }

  /* ---------------- render loop ---------------- */
  const tmp = V(0, 0, 0), proj = V(0, 0, 0);
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    starMat.uniforms.uT.value = t; if (filmPass) filmPass.uniforms.uT.value = t;
    // hover
    let hit = null;
    if (G.on) hit = hovered; else if (W.mode === "hub" || W.mode === "planet") { ray.setFromCamera(mouse, camera); const h = ray.intersectObjects(pickables, false)[0]; hit = h ? h.object : null; }
    if (hit !== hovered) { hovered = hit; canvas.style.cursor = hit ? "pointer" : ""; }
    planets.forEach((P, i) => {
      P.uni.uT.value = t; P.core.rotation.y = t * 0.05 * (i % 2 ? -1 : 1) + i;
      const target = (hovered && hovered.userData.planet === i && !hovered.userData.moon) || focus === i ? 1 : 0;
      P.hl += (target - P.hl) * 0.12; P.uni.uHl.value = P.hl; P.atmo.material.uniforms.uI.value = 1 + P.hl * 0.8;
      P.update && P.update(t);
    });
    if (planets[1].moons) planets[1].moons.forEach((o) => { const s = hovered === o.m ? 1.5 : 1; o.m.scale.setScalar(o.m.scale.x + (s - o.m.scale.x) * 0.2); });
    // ship
    const bob = Math.sin(t * 1.6) * 0.35;
    ship.position.copy(shipState.pos).add(tmp.set(0, travelling ? 0 : bob, 0));
    ship.rotation.set(shipState.pitch, shipState.yaw, 0);
    shipBody.rotation.z += ((shipState.bank + Math.sin(t * 1.1) * 0.04) - shipBody.rotation.z) * 0.12;
    belt.rotation.y = t * 0.01; updateShooters(dt);
    clouds.forEach((c, k) => { c.material.rotation += dt * (k % 2 ? 0.004 : -0.003); });
    for (let k = 0; k < TRAIL; k++) trailLife[k] = Math.max(0, trailLife[k] - dt * 1.6);
    if (thrust > 0.5 || Math.random() < 0.35) ship.userData.flames.forEach((f) => { const p = f.fl.getWorldPosition(tmp); trailPos.set([p.x + (Math.random() - 0.5) * 0.4, p.y + (Math.random() - 0.5) * 0.4, p.z + (Math.random() - 0.5) * 0.4], trailI * 3); trailLife[trailI] = thrust > 0.5 ? 1 : 0.45; trailI = (trailI + 1) % TRAIL; });
    trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.aL.needsUpdate = true;
    ship.userData.flames.forEach((f, k) => { const fl = thrust * (0.85 + Math.random() * 0.3); f.fl.scale.set(1, fl * 1.2, 1); f.fl.position.z = -3.45 - fl * 0.9; f.fg.material.opacity = 0.4 + thrust * 0.5; });
    const blink = Math.sin(t * 4) > 0.4; ship.userData.tipGlow.material.opacity = blink ? 1 : 0.1;
    const pl = ship.userData.pilot; pl.position.y = 1.12 +(pilotTalk ? Math.abs(Math.sin(t * 9)) * 0.06 : Math.sin(t * 2) * 0.02);
    // dust streak during travel
    dust.material.size = travelling ? 0.6 : 0.3; dust.material.opacity = travelling ? 0.85 : 0.35;
    // camera with gentle parallax
    const px = W.mode === "hub" ? par.x * 2.5 : W.mode === "planet" ? par.x * 0.8 : 0, py = W.mode === "hub" ? par.y * 1.5 : W.mode === "planet" ? par.y * 0.5 : 0;
    camera.position.set(rig.pos.x + px, rig.pos.y + py, rig.pos.z); camera.lookAt(rig.look);
    // labels
    const showL = W.mode === "hub";
    planets.forEach((P, i) => {
      proj.copy(P.grp.position).add(tmp.set(0, P.data.size * (P.data.id === "project9" ? 1.25 : 1.2) + 1, 0)).project(camera);
      const l = labels[i], vis = showL && proj.z < 1;
      l.style.opacity = vis ? 1 : 0; l.style.pointerEvents = vis ? "auto" : "none";
      if (vis) l.style.transform = `translate(${(proj.x * 0.5 + 0.5) * innerWidth}px,${(-proj.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
      l.classList.toggle("hover", !!(hovered && hovered.userData.planet === i));
    });
    // idle nudge
    if (W.mode === "hub" && !idleSaid && performance.now() - lastInteract > 30000 && !Comms.el.classList.contains("speaking")) { idleSaid = true; Comms.say(LINES.idle, [{ label: "Take me to PROJECT-9", primary: true, fn: () => W.goPlanet("project9") }].concat(hubActions())); }
    if (composer) composer.render(); else renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  /* With the bloom pipeline, colours are encoded once at the end (OutputPass). Our hand-written shaders were
     authored for direct output, so convert them to linear here to keep the original cartoon colours. */
  if (composer) {
    renderer.toneMapping = THREE.NoToneMapping;
    const done = new Set();
    scene.traverse((o) => { const m = o.material; if (!m || !m.isShaderMaterial || done.has(m) || m === sky.material) return; done.add(m);
      const i = m.fragmentShader.lastIndexOf("}");
      m.fragmentShader = m.fragmentShader.slice(0, i) + " gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.)), vec3(2.2));\n}"; m.needsUpdate = true; });
  }
  // initial state: ship far away, stars dark
  shipState.pos.set(90, 45, -420); rig.pos.copy(hubCam()); rig.look.copy(HUB.look);
  frame();

  /* ---------------- enter ---------------- */
  enterBtn.disabled = false; enterBtn.textContent = "Enter the universe";
  enterBtn.addEventListener("click", () => {
    W.started = true; Audio.init(); loader.classList.add("gone"); runIntro();
  });
})();
