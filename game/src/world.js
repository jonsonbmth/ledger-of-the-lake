// The 3D lake: dock, angler, animated water, mountains, pines, reeds, fish.
// All geometry is built from three.js primitives and canvas textures — no image files.

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const woodTex = () => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#9a6b40'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${90 + Math.random() * 60 | 0},${55 + Math.random() * 35 | 0},25,${0.25 + Math.random() * 0.4})`; g.lineWidth = 1 + Math.random() * 2.5; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 6 - Math.random() * 12, w * .7, y + 6 - Math.random() * 12, w, y); g.stroke(); }
});
const signTex = () => canvasTex(512, 160, (g, w, h) => {
  g.fillStyle = '#5d4028'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8a24a'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = '#ffe9a8'; g.textAlign = 'center'; g.font = '900 40px Georgia,serif'; g.fillText('LEDGER OF THE LAKE', w / 2, 72);
  g.font = 'italic 27px Georgia,serif'; g.fillStyle = '#bfe3ea'; g.fillText('every fish is written down', w / 2, 122);
});
const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.02, ...opts });

export function makeFish(color, belly, scale = 1) {
  const fish = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18), mat(color, { roughness: 0.35, metalness: 0.25 }));
  body.scale.set(1.5, 0.62, 0.34); fish.add(body);
  const bellyM = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 18), mat(belly, { roughness: 0.4 }));
  bellyM.scale.set(1.42, 0.5, 0.3); bellyM.position.y = -0.09; fish.add(bellyM);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 8, 24), mat(0xffffff, { roughness: 0.4, transparent: true, opacity: 0.55 }));
  stripe.scale.set(1, 1, 0.55); stripe.position.x = 0.12; fish.add(stripe);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.55, 4), mat(color, { roughness: 0.45, flatShading: true }));
  tail.scale.set(1, 1, 0.16); tail.rotation.z = Math.PI / 2; tail.position.x = -0.95; fish.add(tail);
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 4), mat(color, { flatShading: true }));
  dorsal.scale.set(1.6, 1, 0.14); dorsal.position.set(-0.05, 0.36, 0); fish.add(dorsal);
  for (const s of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 4), mat(belly, { flatShading: true }));
    fin.scale.z = 0.15; fin.position.set(0.28, -0.14, 0.17 * s); fin.rotation.set(0.7 * s, 0, 2.4); fish.add(fin);
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), mat(0xffffff, { roughness: 0.2 }));
    eyeW.position.set(0.56, 0.1, 0.14 * s); fish.add(eyeW);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), mat(0x14202a, { roughness: 0.15 }));
    eye.position.set(0.6, 0.1, 0.19 * s); fish.add(eye);
  }
  fish.scale.setScalar(scale);
  fish.userData.tail = tail;
  return fish;
}

export function buildWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcfe8ee, 70, 200);
  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 300);
  camera.position.set(6.6, 6.2, 14.5); camera.lookAt(-0.9, 0.7, -7);

  const sun = new THREE.DirectionalLight(0xffe3a3, 2.6);
  sun.position.set(-18, 22, -14); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -22; sun.shadow.camera.right = 22; sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -22;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xcfeaf8, 0x7a9a6a, 1.2));
  scene.add(new THREE.AmbientLight(0xfff2d8, 0.35));

  // sky dome with a painted gradient
  const sky = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x6fb9dd) }, mid: { value: new THREE.Color(0xbfe3ea) }, low: { value: new THREE.Color(0xffe9bb) } },
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 low; void main(){ float h=normalize(vP).y; vec3 c=h>0.22?mix(mid,top,smoothstep(0.22,0.75,h)):mix(low,mid,smoothstep(-0.05,0.22,h)); gl_FragColor=vec4(c,1.0); }',
  }));
  scene.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32), new THREE.MeshBasicMaterial({ color: 0xfff0b8, fog: false, transparent: true, opacity: 0.95 }));
  sunDisc.position.set(-42, 26, -95); scene.add(sunDisc);
  const sunGlow = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false, transparent: true, opacity: 0.35 }));
  sunGlow.position.copy(sunDisc.position).z -= 1; scene.add(sunGlow);

  const rng = mulberry(20261214);

  // ---- water: custom shader, golden sparkle over teal ----
  const waterUniforms = { uTime: { value: 0 }, uDeep: { value: new THREE.Color(0x1b7d8c) }, uShallow: { value: new THREE.Color(0x63c7b4) }, uSun: { value: new THREE.Color(0xffd75e) } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(190, 130, 1, 1), new THREE.ShaderMaterial({
    uniforms: waterUniforms, transparent: true,
    vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform float uTime; uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uSun;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        float d = clamp(length(vW.xz - vec2(-1.0,4.0)) / 46.0, 0.0, 1.0);
        vec3 col = mix(uShallow, uDeep, d);
        float w1 = sin(vW.x*1.4 + uTime*1.6) * sin(vW.z*1.1 - uTime*1.2);
        float w2 = sin((vW.x+vW.z)*3.1 - uTime*2.2);
        col += vec3(0.03,0.055,0.055) * smoothstep(0.55,1.0,w1);
        col += vec3(0.02,0.04,0.04) * smoothstep(0.6,1.0,w2);
        // sun glitter lane toward the low sun
        vec2 cell = floor(vW.xz*vec2(15.0,24.0) + vec2(uTime*1.5, uTime*2.6));
        float spark = step(0.982, hash(cell)) * exp(-abs(vW.x + vW.z*0.42 + 6.0)*0.16);
        col += uSun * spark * 0.4;
        float foam = smoothstep(0.965,1.0,sin(vW.z*2.4+uTime*1.4)*sin(vW.x*0.7-uTime*0.6));
        col += vec3(0.045)*foam;
        gl_FragColor = vec4(col, 0.94);
      }`,
  }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0, -28); scene.add(water);

  // lake bed glow under the shallows
  const bed = new THREE.Mesh(new THREE.CircleGeometry(30, 40), mat(0x8fb8a2, { roughness: 1 }));
  bed.rotation.x = -Math.PI / 2; bed.position.set(-1, -0.55, -8); scene.add(bed);

  // ---- mountains with snow caps ----
  const mtnMat = mat(0x7d9bb8, { flatShading: true, roughness: 1 });
  const mtnMat2 = mat(0x93b2c4, { flatShading: true, roughness: 1 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.55, emissive: 0xeaf2ff, emissiveIntensity: 0.35 });
  const peaks = [[-52, -98, 32, 38], [-26, -106, 38, 48], [4, -112, 42, 54], [32, -104, 36, 44], [58, -96, 30, 36], [-74, -86, 26, 30], [80, -84, 26, 31]];
  for (const [x, z, r, h] of peaks) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rng() > 0.5 ? mtnMat : mtnMat2);
    m.position.set(x, h / 2 - 2, z); m.rotation.y = rng() * 3; scene.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.4, h * 0.4, 7), snowMat);
    cap.position.set(x, h - 2 - h * 0.2, z); cap.rotation.y = m.rotation.y; scene.add(cap);
  }
  // green foothills
  for (const [x, z, r] of [[-42, -56, 24], [42, -54, 26], [-62, -44, 20], [64, -42, 22]]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat(0x5d8a5e, { roughness: 1 }));
    hill.scale.y = 0.22; hill.position.set(x, -1.8, z); scene.add(hill);
  }

  // ---- pine forest on both shores ----
  const trunkMat = mat(0x6b4a2e), pineMat = mat(0x3d8557, { flatShading: true }), pineMat2 = mat(0x4c9a64, { flatShading: true });
  function pine(x, z, s) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.9, 7), trunkMat); trunk.position.y = 0.45; g.add(trunk);
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95 - i * 0.24, 1.5, 9), i % 2 ? pineMat2 : pineMat);
      cone.position.y = 1.15 + i * 0.78; cone.castShadow = true; g.add(cone);
    }
    g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = rng() * 6.28; scene.add(g);
  }
  for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1; pine(side * (17 + rng() * 22), 4 - rng() * 44, 0.9 + rng() * 1.4); }
  const farShore = new THREE.Mesh(new THREE.SphereGeometry(46, 24, 14), mat(0x5f8f5c, { roughness: 1 })); farShore.scale.set(1.5, 0.1, 0.42); farShore.position.set(0, -1.15, -46); scene.add(farShore);
  for (let i = 0; i < 22; i++) pine(-38 + rng() * 76, -40 - rng() * 9, 1.2 + rng() * 1.5);
  // shore banks
  for (const s of [-1, 1]) {
    const bank = new THREE.Mesh(new THREE.SphereGeometry(20, 20, 12), mat(0x74a06a, { roughness: 1 }));
    bank.scale.set(1, 0.16, 1.7); bank.position.set(s * 25, -1.05, -14); scene.add(bank);
  }

  // ---- clouds + birds ----
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92, emissive: 0xfff4e0, emissiveIntensity: 0.35 });
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 5; j++) { const puff = new THREE.Mesh(new THREE.SphereGeometry(1.6 + rng() * 2.2, 14, 10), cloudMat); puff.scale.y = 0.45; puff.position.set(j * 2.1 - 4 + rng(), rng() * 0.7, rng() * 1.6); c.add(puff); }
    c.position.set(-55 + rng() * 110, 20 + rng() * 12, -55 - rng() * 35); scene.add(c); clouds.push(c);
  }
  const birds = [];
  const birdMat = new THREE.LineBasicMaterial({ color: 0x33555c });
  for (let i = 0; i < 7; i++) {
    const pts = [V3(-0.55, 0.18, 0), V3(0, 0, 0), V3(0.55, 0.18, 0)];
    const b = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), birdMat);
    b.position.set(-24 + rng() * 48, 13 + rng() * 7, -34 - rng() * 18); scene.add(b); birds.push(b);
  }

  // ---- reeds, lily pads, rocks ----
  const reedMat = mat(0x4a7d4e), reedTip = mat(0x7a5230);
  for (let i = 0; i < 130; i++) {
    const side = rng() > 0.42 ? -1 : 1;
    const x = side * (6.5 + rng() * 7) + (rng() - 0.5) * 2, z = 3 - rng() * 26;
    const hgt = 1.1 + rng() * 1.1;
    const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.03, hgt, 5), reedMat);
    reed.position.set(x, hgt / 2 - 0.1, z); reed.rotation.z = (rng() - 0.5) * 0.16; scene.add(reed);
    if (rng() > 0.55) { const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 6), reedTip); tip.position.set(x, hgt + 0.05, z); scene.add(tip); }
  }
  const lilyMat = mat(0x3f8a52, { roughness: 0.6 });
  for (let i = 0; i < 26; i++) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.28 + rng() * 0.4, 18, 0.4, 5.6), lilyMat);
    pad.rotation.x = -Math.PI / 2; pad.rotation.z = rng() * 6.28;
    const side = rng() > 0.5 ? -1 : 1;
    pad.position.set(side * (4.6 + rng() * 4.5), 0.03, 1 - rng() * 18); scene.add(pad);
    if (rng() > 0.72) { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(0xf6b8c8, { roughness: 0.5 })); fl.scale.y = 0.7; fl.position.copy(pad.position).y += 0.08; scene.add(fl); }
  }
  for (let i = 0; i < 18; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + rng() * 0.7, 0), mat(0x8a9296, { flatShading: true }));
    const side = rng() > 0.5 ? -1 : 1;
    rock.position.set(side * (6 + rng() * 8), 0.05, 4 - rng() * 30); rock.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    rock.castShadow = true; scene.add(rock);
  }

  // ---- the dock ----
  const dock = new THREE.Group(); scene.add(dock);
  const plankTex = woodTex(); plankTex.wrapS = plankTex.wrapT = THREE.RepeatWrapping;
  const plankMat = new THREE.MeshStandardMaterial({ map: plankTex, roughness: 0.9 });
  for (let i = 0; i < 15; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.14, 0.56), plankMat);
    plank.position.set(-1.1, 0.92, 7.6 - i * 0.62); plank.receiveShadow = true; plank.castShadow = true; dock.add(plank);
  }
  for (const [x, z] of [[-2.45, 7.4], [0.25, 7.4], [-2.45, 3.6], [0.25, 3.6], [-2.45, -0.6], [0.25, -0.6]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.9, 10), mat(0x6b4a2e));
    post.position.set(x, 0.25, z); post.castShadow = true; dock.add(post);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat(0x8a6238)); cap.position.set(x, 1.22, z); dock.add(cap);
  }
  // sign at the dock root
  const sign = new THREE.Group();
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.78, 0.08), new THREE.MeshStandardMaterial({ map: signTex(), roughness: 0.85 }));
  signBoard.position.y = 1.85; signBoard.castShadow = true; sign.add(signBoard);
  for (const dx of [-1.05, 1.05]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.9, 8), mat(0x6b4a2e)); p.position.set(dx, 0.95, -0.06); sign.add(p); }
  sign.position.set(-3.05, 0.35, 5.1); sign.rotation.y = 0.62; sign.scale.setScalar(0.9); dock.add(sign);
  // props: crate, bucket, tackle box, lantern, coiled rope
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.55, 0.72), plankMat); crate.position.set(-2.15, 1.27, 4.9); crate.rotation.y = 0.3; crate.castShadow = true; dock.add(crate);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.23, 0.5, 16, 1, true), mat(0x9fb6bd, { metalness: 0.65, roughness: 0.35, side: THREE.DoubleSide }));
  bucket.position.set(0.05, 1.24, 3.15); bucket.castShadow = true; dock.add(bucket);
  const bucketWater = new THREE.Mesh(new THREE.CircleGeometry(0.27, 16), mat(0x3fa8a0, { roughness: 0.15 })); bucketWater.rotation.x = -Math.PI / 2; bucketWater.position.set(0.05, 1.42, 3.15); dock.add(bucketWater);
  const tackle = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.34, 0.42), mat(0xb03a2e, { roughness: 0.5 })); tackle.position.set(-2.2, 1.16, 2.2); tackle.rotation.y = -0.25; tackle.castShadow = true; dock.add(tackle);
  const tackleLid = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 0.46), mat(0x8c2b21, { roughness: 0.5 })); tackleLid.position.set(-2.2, 1.36, 2.2); tackleLid.rotation.y = -0.25; dock.add(tackleLid);
  const lanternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 8), mat(0x4a3826)); lanternPost.position.set(0.28, 1.8, 0.1); dock.add(lanternPost);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0xffd75e, emissive: 0xffb84a, emissiveIntensity: 0.9, roughness: 0.4 }));
  lantern.position.set(0.28, 2.72, 0.1); dock.add(lantern);
  const lanternTop = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 8), mat(0x33555c)); lanternTop.position.set(0.28, 2.99, 0.1); dock.add(lanternTop);
  const lanternLight = new THREE.PointLight(0xffc46a, 0, 9); lanternLight.position.copy(lantern.position); dock.add(lanternLight);
  for (let i = 0; i < 3; i++) { const rope = new THREE.Mesh(new THREE.TorusGeometry(0.3 - i * 0.05, 0.045, 8, 24), mat(0xc9b083)); rope.rotation.x = Math.PI / 2; rope.position.set(-0.35, 1.03 + i * 0.07, 5.6); dock.add(rope); }
  // rowboat tied beside the dock
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), mat(0x2e6b7a, { roughness: 0.55 }));
  hull.scale.set(0.85, 0.42, 2.1); hull.position.y = 0.12; boat.add(hull);
  const hullIn = new THREE.Mesh(new THREE.SphereGeometry(0.94, 18, 12), mat(0xe8ddc0, { roughness: 0.8 }));
  hullIn.scale.set(0.72, 0.3, 1.85); hullIn.position.y = 0.3; boat.add(hullIn);
  for (const dz of [-0.8, 0.1, 0.95]) { const seat = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.34), plankMat); seat.position.set(0, 0.42, dz); boat.add(seat); }
  boat.position.set(-4.7, 0.02, 3.4); boat.rotation.y = -0.32; boat.scale.setScalar(0.85); boat.traverse(o => { o.castShadow = true; }); scene.add(boat);

  // ---- the angler ----
  const angler = new THREE.Group(); angler.position.set(-1.05, 0.99, 2.35); angler.rotation.y = -0.32; scene.add(angler);
  const skin = mat(0xe8b088, { roughness: 0.65 }), vest = mat(0x7a8a4a), shirt = mat(0xc9563c), trousers = mat(0x4a5a6e), bootM = mat(0x3a2e22);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 10), trousers); leg.position.set(0.17 * s, 0.45, s > 0 ? 0.12 : -0.1); leg.rotation.x = s > 0 ? 0.14 : -0.12; leg.castShadow = true; angler.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.42), bootM); boot.position.set(0.17 * s, 0.07, (s > 0 ? 0.24 : -0.16)); boot.castShadow = true; angler.add(boot);
  }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.85, 14), vest); torso.position.y = 1.28; torso.castShadow = true; angler.add(torso);
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.4, 14), shirt); chest.position.y = 1.62; angler.add(chest);
  for (const [px, py] of [[-0.16, 1.32], [0.16, 1.32], [-0.16, 1.08], [0.16, 1.08]]) {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.07), mat(0x66763e)); pocket.position.set(px, py, -0.33); angler.add(pocket);
  }
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.085, 10, 20), mat(0xc8a24a)); scarf.rotation.x = Math.PI / 2 - 0.25; scarf.position.y = 1.86; angler.add(scarf);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), skin); head.position.y = 2.12; head.castShadow = true; angler.add(head);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(0x6e5136)); beard.scale.set(0.9, 0.85, 0.75); beard.position.set(0, 1.97, -0.1); angler.add(beard);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skin); nose.position.set(0, 2.1, -0.27); angler.add(nose);
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.05, 22), mat(0xd8b878)); hatBrim.position.y = 2.34; hatBrim.rotation.x = 0.1; hatBrim.castShadow = true; angler.add(hatBrim);
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.26, 18), mat(0xc9a55e)); hatTop.position.y = 2.47; hatTop.rotation.x = 0.1; angler.add(hatTop);
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.31, 0.09, 18), mat(0x14535e)); hatBand.position.y = 2.38; hatBand.rotation.x = 0.1; angler.add(hatBand);
  // arms reaching forward-down to the rod grip (local -z is facing)
  function limb(from, to, r, material) {
    const dir = V3(to.x - from.x, to.y - from.y, to.z - from.z), len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, len, 10), material);
    m.position.copy(from).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize()); m.castShadow = true; return m;
  }
  angler.add(limb(V3(-0.34, 1.66, 0), V3(-0.3, 1.28, -0.42), 0.1, shirt));
  angler.add(limb(V3(0.34, 1.66, 0), V3(0.16, 1.34, -0.5), 0.1, shirt));
  for (const p of [V3(-0.3, 1.28, -0.42), V3(0.16, 1.34, -0.5)]) { const hand = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), skin); hand.position.copy(p); angler.add(hand); }

  // rod: a tapered curve rebuilt when it bends; grip fixed in the hands
  const rodGroup = new THREE.Group(); scene.add(rodGroup);
  const rodMat = mat(0x7a4a2e, { roughness: 0.45 });
  const gripWorld = V3(-0.95, 2.42, 1.55);
  let rodMesh = null;
  const rodTip = V3();
  function setRod(bend, lift) {
    // rod points out over the water (-z), tip rises with lift and bends toward the fish
    const base = gripWorld.clone();
    const dir = V3(0.18, 0.55 + lift * 0.5, -1).normalize();
    const len = 3.6;
    const mid = base.clone().addScaledVector(dir, len * 0.55); mid.y -= bend * 0.55; mid.z -= bend * 0.7;
    const tip = base.clone().addScaledVector(dir, len); tip.y -= bend * 1.5; tip.z -= bend * 1.15;
    const curve = new THREE.QuadraticBezierCurve3(base, mid, tip);
    const geo = new THREE.TubeGeometry(curve, 20, 0.028, 7);
    if (rodMesh) { rodMesh.geometry.dispose(); rodMesh.geometry = geo; }
    else { rodMesh = new THREE.Mesh(geo, rodMat); rodMesh.castShadow = true; rodGroup.add(rodMesh); }
    rodTip.copy(tip);
    return tip;
  }
  setRod(0.06, 0.25);
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 16), mat(0xc8a24a, { metalness: 0.7, roughness: 0.3 }));
  reel.rotation.z = Math.PI / 2; reel.position.copy(gripWorld).add(V3(0.02, -0.17, 0.08)); scene.add(reel);

  // ---- line (tube, rebuilt), bobber, target ring, ripples ----
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xfdf6dd });
  let lineMesh = null;
  function setLine(points) {
    const curve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(curve, 40, 0.016, 5);
    if (lineMesh) { lineMesh.geometry.dispose(); lineMesh.geometry = geo; }
    else { lineMesh = new THREE.Mesh(geo, lineMat); scene.add(lineMesh); }
  }
  const bobber = new THREE.Group();
  const bobTop = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), mat(0xe83a2e, { roughness: 0.35 })); bobTop.scale.y = 0.8; bobber.add(bobTop);
  const bobBot = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), mat(0xffffff, { roughness: 0.35 })); bobBot.scale.y = 0.75; bobBot.position.y = -0.07; bobber.add(bobBot);
  const bobStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3, 6), mat(0xffd75e)); bobStem.position.y = 0.2; bobber.add(bobStem);
  bobber.scale.setScalar(1.45); scene.add(bobber);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 40), new THREE.MeshBasicMaterial({ color: 0xffd75e, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; scene.add(ring);
  const ringDot = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }));
  ringDot.rotation.x = -Math.PI / 2; ringDot.position.y = 0.05; scene.add(ringDot);
  const ripples = [];
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; r.position.y = 0.045; scene.add(r); ripples.push({ mesh: r, t: 99 });
  }
  let rippleIdx = 0;
  function ripple(x, z, big = false) { const r = ripples[rippleIdx++ % ripples.length]; r.mesh.position.x = x; r.mesh.position.z = z; r.t = 0; r.big = big; }

  // splash particles
  const P = 260, pPos = new Float32Array(P * 3), pVel = new Float32Array(P * 3), pLife = new Float32Array(P);
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0xeafcff, size: 0.11, transparent: true, opacity: 0.95, depthWrite: false }));
  points.frustumCulled = false; scene.add(points);
  let pIdx = 0;
  function splash(x, y, z, n = 26, power = 1) {
    for (let i = 0; i < n; i++) {
      const k = pIdx++ % P;
      pPos[k * 3] = x; pPos[k * 3 + 1] = y; pPos[k * 3 + 2] = z;
      pVel[k * 3] = (Math.random() - 0.5) * 1.8 * power; pVel[k * 3 + 1] = (1.6 + Math.random() * 2.4) * power; pVel[k * 3 + 2] = (Math.random() - 0.5) * 1.8 * power;
      pLife[k] = 0.55 + Math.random() * 0.4;
    }
  }

  // fish shadows cruising under the surface
  const shadows = [];
  for (let i = 0; i < 9; i++) {
    const s = makeFish(0x1d4a52, 0x1d4a52, 0.55 + rng() * 0.8);
    s.traverse(o => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: 0x17434e, transparent: true, opacity: 0.4, depthWrite: false }); o.castShadow = false; } });
    s.position.set(-9 + rng() * 18, -0.16, -3 - rng() * 15);
    scene.add(s);
    shadows.push({ mesh: s, ang: rng() * 6.28, speed: 0.25 + rng() * 0.4, cx: s.position.x, cz: s.position.z, r: 1.5 + rng() * 3 });
  }
  // the hooked / caught fish (recoloured per species)
  let heroFish = makeFish(0xc96f5a, 0xf6ddc8, 1.15);
  heroFish.visible = false; heroFish.traverse(o => { o.castShadow = true; }); scene.add(heroFish);
  function setHeroFish(color, belly, scale) {
    scene.remove(heroFish); heroFish = makeFish(color, belly, scale);
    heroFish.traverse(o => { o.castShadow = true; }); scene.add(heroFish); return heroFish;
  }

  // rain
  const R = 700, rPos = new Float32Array(R * 3);
  for (let i = 0; i < R; i++) { rPos[i * 3] = -18 + rng() * 36; rPos[i * 3 + 1] = rng() * 16; rPos[i * 3 + 2] = 8 - rng() * 34; }
  const rGeo = new THREE.BufferGeometry(); rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  const rain = new THREE.Points(rGeo, new THREE.PointsMaterial({ color: 0xdff2f8, size: 0.07, transparent: true, opacity: 0.75 }));
  rain.visible = false; rain.frustumCulled = false; scene.add(rain);

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  function setMood(hour, weather) {
    // hour 6..19: sun arcs, colours warm at both ends; weather tints the sky
    const t = (hour - 6) / 13, elev = Math.sin(t * Math.PI);
    sun.position.set(-26 + t * 40, 6 + elev * 24, -16);
    const warm = 1 - elev;
    sun.color.setHSL(0.1 - warm * 0.035, 0.85, 0.72 - warm * 0.1);
    sun.intensity = 1.7 + elev * 1.2;
    sunDisc.position.set(-58 + t * 92, 10 + elev * 34, -125);
    sunGlow.position.copy(sunDisc.position); sunGlow.position.z -= 1;
    const skyTop = new THREE.Color(weather.sky).lerp(new THREE.Color(0x5a7ab8), warm * 0.35);
    const skyLow = new THREE.Color(0xffe9bb).lerp(new THREE.Color(0xff9a5c), warm * 0.8);
    sky.material.uniforms.top.value.copy(skyTop);
    sky.material.uniforms.low.value.copy(skyLow);
    scene.fog.color.set(weather.fog).lerp(new THREE.Color(0xf2c9a0), warm * 0.5);
    lanternLight.intensity = warm > 0.55 ? 14 : 0;
    lantern.material.emissiveIntensity = warm > 0.55 ? 1.6 : 0.55;
    rain.visible = weather.id === 'rain';
    renderer.toneMappingExposure = 1.02 + elev * 0.14;
  }

  function update(dt, time) {
    waterUniforms.uTime.value = time;
    for (const c of clouds) { c.position.x += dt * 0.35; if (c.position.x > 70) c.position.x = -70; }
    birds.forEach((b, i) => { b.position.x += dt * (0.8 + i * 0.07); b.position.y += Math.sin(time * 2.4 + i * 2) * dt * 0.35; if (b.position.x > 34) b.position.x = -34; });
    boat.position.y = 0.05 + Math.sin(time * 1.1) * 0.045; boat.rotation.z = Math.sin(time * 0.9) * 0.02;
    for (const s of shadows) {
      s.ang += dt * s.speed * 0.35;
      const x = s.cx + Math.cos(s.ang) * s.r, z = s.cz + Math.sin(s.ang) * s.r * 0.6;
      s.mesh.position.set(x, -0.16 + Math.sin(time * 1.4 + s.cx) * 0.03, z);
      s.mesh.rotation.y = -s.ang + (s.speed > 0 ? 0 : Math.PI);
      if (s.mesh.userData.tail) s.mesh.userData.tail.rotation.y = Math.sin(time * 6 + s.cx * 3) * 0.5;
    }
    for (const r of ripples) {
      if (r.t > 1.6) { r.mesh.material.opacity = 0; continue; }
      r.t += dt; const s = 0.3 + r.t * (r.big ? 2.6 : 1.5);
      r.mesh.scale.setScalar(s); r.mesh.material.opacity = Math.max(0, 0.75 * (1 - r.t / 1.6));
    }
    let dirty = false;
    for (let k = 0; k < P; k++) {
      if (pLife[k] <= 0) { if (pPos[k * 3 + 1] > -50) { pPos[k * 3 + 1] = -60; dirty = true; } continue; }
      pLife[k] -= dt; dirty = true;
      pVel[k * 3 + 1] -= 7.5 * dt;
      pPos[k * 3] += pVel[k * 3] * dt; pPos[k * 3 + 1] += pVel[k * 3 + 1] * dt; pPos[k * 3 + 2] += pVel[k * 3 + 2] * dt;
      if (pPos[k * 3 + 1] < 0) pLife[k] = 0;
    }
    if (dirty) pGeo.attributes.position.needsUpdate = true;
    if (rain.visible) {
      for (let i = 0; i < R; i++) { rPos[i * 3 + 1] -= dt * 13; rPos[i * 3] += dt * 1.6; if (rPos[i * 3 + 1] < 0) { rPos[i * 3 + 1] = 15; rPos[i * 3] = -18 + Math.random() * 36; } }
      rGeo.attributes.position.needsUpdate = true;
    }
    if (heroFish.visible && heroFish.userData.tail) heroFish.userData.tail.rotation.y = Math.sin(time * 11) * 0.65;
    angler.position.y = 0.99 + Math.sin(time * 1.6) * 0.012; // breathing
  }

  return { renderer, scene, camera, sun, setRod, rodTip, gripWorld, setLine, bobber, ring, ringDot, ripple, splash, setHeroFish, get heroFish() { return heroFish; }, setMood, update };
}
