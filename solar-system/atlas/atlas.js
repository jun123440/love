import { buildSystem } from './system.js';

const $ = s => document.getElementById(s);
const c = $('gl'), earth = $('earth'), stat = $('stat');
const tau = 2 * Math.PI, deg = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const catalog = {
  sun: ['太阳', '恒星 · 光球外观', 'sun', '4096 × 2048 示意纹理（无固态实测地表）'],
  mercury: ['水星', '类地行星 · MESSENGER MDIS', 'mercury', '166 米/像素实测灰度拼接 · 最高 7 级约 234 米/像素', 160, 31, 7, 2440],
  venus: ['金星', '类地行星 · Magellan SAR 雷达', 'venus_surface', '全球默认展示大气云层；关闭「云层」或放大穿透查看 Magellan 雷达（最高约 290 米/像素）。', 65, -9, 8, 6052, 'venus_atmosphere'],
  earth: ['地球', '类地行星 · Blue Marble 500 m', '', '500 米/像素'],
  moon: ['月球', '天然卫星 · LRO WAC', 'moon', '月面光学实测影像 · 最高 8 级约 83 米/像素（6 级起优于 500 米）', -11.2, -43.3, 8, 1737],
  mars: ['火星', '类地行星 · Viking MDIM 2.1', 'mars', '彩色实测拼接 · 最高 7 级约 325 米/像素', -62, -13, 7, 3390],
  jupiter: ['木星', '气态巨行星 · 云带', 'jupiter', '4096 × 2048 云层展示图（无固态地表）'],
  saturn: ['土星', '气态巨行星 · 环系', 'saturn', '4096 × 2048 云层展示图 · 独立环带（无固态地表）'],
  uranus: ['天王星', '冰巨行星 · 大气', 'uranus', '2048 × 1024 大气展示图（无固态地表）'],
  neptune: ['海王星', '冰巨行星 · 大气', 'neptune', '2048 × 1024 大气展示图（无固态地表）']
};

const gl = c.getContext('webgl2', { alpha: true, depth: false, antialias: false });
const images = new Map();
const local = new Set(await fetch('samples.json').then(r => r.json()).catch(() => []));

const MAX_SLOTS = 96;
const MAX_ACTIVE = 10;
const slots = Array(MAX_SLOTS).fill('');
const hits = new Map();
const pending = new Set();
const failed = new Set();
const locations = {};
const lutBuf = new Uint8Array(512 * 256);

const N_GRID = 18;
const spiral = [];
for (let j = -N_GRID; j <= N_GRID; j++) {
  for (let i = -N_GRID; i <= N_GRID; i++) spiral.push([i, j]);
}
spiral.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]));

let key = '', data, lon = 0, lat = 0, zoom = 1, flat = false, cloudsOn = false, manualCloud = false, cloudReady = false;
let level = -1, parentLevel = -1, rad = 1, E, N, F;
let dirty = true, gen = 0, active = 0, ready = false, baseNote = '', prevWantKey = '';
let wantHi = [], wantLo = [], want = [], wantSet = new Set();
let viewSerial = 1, drawnViewSerial = -1, lutSerial = 1, drawnLutSerial = -1;
let program, baseTex, cloudTex, arr, lutHi, lutLo, ring;

const mark = () => { dirty = true; };

const vertex = `#version 300 es
void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0,1);}`;

const fragment = `#version 300 es
precision highp float;
precision highp sampler2DArray;
uniform vec2 size;
uniform vec3 E,N,F;
uniform float radius,emissive,uniformLight,sat,cloudMix;
uniform int rows,pRows;
uniform sampler2D base,cloudTex,page,pPage,ring;
uniform sampler2DArray atlas;
out vec4 color;
void main(){
  vec2 q=(gl_FragCoord.xy-size*.5)/radius;
  float rr=dot(q,q);
  float z=sqrt(max(0.,1.-rr));
  vec3 plane=q.x*E+q.y*N;
  vec4 px=vec4(0);
  if(rr<1.){
    vec3 n=normalize(plane+z*F);
    vec2 uv=vec2(fract(.5+atan(n.z,n.x)/6.2831853),clamp(.5-asin(clamp(n.y,-1.,1.))/3.14159265,0.,.999999));
    vec3 b=texture(base,uv).rgb;
    if(pRows>0){
      vec2 pt=uv*vec2(pRows*2,pRows);
      int ps=int(texelFetch(pPage,clamp(ivec2(pt),ivec2(0),ivec2(pRows*2-1,pRows-1)),0).r*255.+.5)-1;
      if(ps>=0)b=texture(atlas,vec3(fract(pt),float(ps))).rgb;
    }
    if(rows>0){
      vec2 t=uv*vec2(rows*2,rows);
      int s=int(texelFetch(page,clamp(ivec2(t),ivec2(0),ivec2(rows*2-1,rows-1)),0).r*255.+.5)-1;
      if(s>=0)b=texture(atlas,vec3(fract(t),float(s))).rgb;
    }
    if(cloudMix>0.001){
      b=mix(b,texture(cloudTex,uv).rgb,cloudMix);
    }
    float light=mix(.21+.79*sqrt(max(0.,dot(vec3(q,z),normalize(vec3(-.55,.33,.9))))),1.,max(uniformLight,emissive));
    px=vec4(b*light,clamp((1.-sqrt(rr))*radius,0.,1.));
  }
  if(sat>.5 && abs(F.y)>.005){
    float t=-plane.y/F.y;
    float dist=length(plane+t*F);
    if(dist>1.22 && dist<2.27 && (rr>=1.||t>z)){
      vec4 r=texture(ring,vec2((dist-1.22)/1.05,.5));
      px=vec4(mix(px.rgb,r.rgb,r.a),max(px.a,r.a));
    }
  }
  color=px;
}`;

function tex(unit, target) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  const t = gl.createTexture();
  gl.bindTexture(target, t);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE]
  ]) gl.texParameteri(target, k, v);
  return t;
}

function fetchImg(src) {
  return new Promise((ok, no) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => ok(im);
    im.onerror = () => no(Error(src));
    im.src = src;
  });
}

function upload(unit, t, im, useMipmap) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, useMipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (useMipmap) gl.generateMipmap(gl.TEXTURE_2D);
  mark();
}

function init() {
  if (!gl) return;
  program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  for (const n of 'size E N F radius emissive uniformLight sat cloudMix rows pRows base cloudTex page pPage ring atlas'.split(' ')) {
    locations[n] = gl.getUniformLocation(program, n);
  }

  baseTex = tex(0, gl.TEXTURE_2D);
  arr = tex(1, gl.TEXTURE_2D_ARRAY);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, 256, 256, MAX_SLOTS);

  lutHi = tex(2, gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  ring = tex(3, gl.TEXTURE_2D);

  lutLo = tex(4, gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  cloudTex = tex(5, gl.TEXTURE_2D);

  for (const [i, n] of [['base', 0], ['atlas', 1], ['page', 2], ['ring', 3], ['pPage', 4], ['cloudTex', 5]]) {
    gl.uniform1i(locations[i], n);
  }
  fetchImg('maps/2k_saturn_ring_alpha.png').then(im => upload(3, ring, im, false));
}

function tileUrl(id) {
  if (local.has(id)) return 'samples/' + id + '.jpg';
  const [b, z, x, y] = id.split('-');
  if (b === 'moon') {
    return `https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/${z}/${y}/${x}.jpg`;
  }
  if (b === 'mars') {
    return `https://trek.nasa.gov/tiles/Mars/EQ/Mars_Viking_MDIM21_ClrMosaic_global_232m/1.0.0/default/default028mm/${z}/${y}/${x}.jpg`;
  }
  if (b === 'mercury') {
    return `https://trek.nasa.gov/tiles/Mercury/EQ/Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_166m/1.0.0/default/default028mm/${z}/${y}/${x}.jpg`;
  }
  const step = 180 / (2 ** (+z));
  const l = -180 + (+x) * step;
  const t = 90 - (+y) * step;
  return `https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=/maps/venus/venus_simp_cyl.map&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=MAGELLAN&STYLES=&SRS=EPSG:4326&BBOX=${l},${t - step},${l + step},${t}&WIDTH=256&HEIGHT=256&FORMAT=image/jpeg`;
}

function storeImage(id, im) {
  if (images.has(id)) images.delete(id);
  else if (images.size >= 160) images.delete(images.keys().next().value);
  images.set(id, im);
}

function mountTile(id, im) {
  if (!wantSet.has(id) || hits.has(id)) return;
  let slot = slots.findIndex(old => !old);
  if (slot < 0) slot = slots.findIndex(old => !wantSet.has(old));
  if (slot < 0) return;
  if (slots[slot]) hits.delete(slots[slot]);
  slots[slot] = id;
  hits.set(id, slot);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr);
  gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, slot, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, im);
  lutSerial++;
  mark();
}

function pump() {
  for (const id of want) {
    if (hits.has(id) || pending.has(id) || failed.has(id)) continue;
    const cached = images.get(id);
    if (cached) {
      mountTile(id, cached);
      continue;
    }
    if (active >= MAX_ACTIVE) break;
    active++;
    pending.add(id);
    fetchImg(tileUrl(id)).then(im => {
      storeImage(id, im);
      mountTile(id, im);
    }).catch(() => {
      failed.add(id);
      mark();
    }).finally(() => {
      active--;
      pending.delete(id);
      pump();
    });
  }
}

function sampleLayer(z, limit) {
  const rows = 2 ** z, cols = rows * 2, found = new Set();
  const hw = (0.5 * c.width) / rad, hh = (0.5 * c.height) / rad;
  for (const [i, j] of spiral) {
    const x = (i / N_GRID) * hw, y = (j / N_GRID) * hh;
    const zz = 1 - x * x - y * y;
    if (zz <= 0) continue;
    const rz = Math.sqrt(zz);
    const nx = x * E[0] + y * N[0] + rz * F[0];
    const ny = x * E[1] + y * N[1] + rz * F[1];
    const nz = x * E[2] + y * N[2] + rz * F[2];
    const u = (.5 + Math.atan2(nz, nx) / tau + 1) % 1;
    const v = clamp(.5 - Math.asin(clamp(ny, -1, 1)) / Math.PI, 0, 0.999999);
    const tx = Math.min(cols - 1, Math.floor(u * cols));
    const ty = Math.min(rows - 1, Math.floor(v * rows));
    found.add(`${key}-${z}-${tx}-${ty}`);
    if (found.size >= limit) break;
  }
  return [...found];
}

function targets() {
  if (level >= 5 && !(key === 'venus' && cloudsOn)) {
    wantHi = sampleLayer(level, 64);
    parentLevel = level > 5 ? level - 1 : -1;
    wantLo = parentLevel >= 5 ? sampleLayer(parentLevel, 32) : [];
    want = [...wantHi, ...wantLo];
  } else {
    parentLevel = -1;
    wantHi = [];
    wantLo = [];
    want = [];
  }
  wantSet = new Set(want);
  const wantKey = level + ':' + want.join(',');
  if (wantKey !== prevWantKey) {
    prevWantKey = wantKey;
    lutSerial++;
  }
  pump();
}

function uploadLut(unit, texObj, z, ids) {
  if (z < 5) return 0;
  const rows = 2 ** z, cols = rows * 2, len = cols * rows;
  lutBuf.fill(0, 0, len);
  for (const id of ids) {
    const slot = hits.get(id);
    if (slot !== undefined) {
      const parts = id.split('-');
      lutBuf[(+parts[3]) * cols + (+parts[2])] = slot + 1;
    }
  }
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texObj);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cols, rows, 0, gl.RED, gl.UNSIGNED_BYTE, lutBuf.subarray(0, len));
  return rows;
}

let lastRows = 0, lastPRows = 0;

function frame() {
  requestAnimationFrame(frame);
  if (!dirty || !gl || !ready || key === 'earth' || key === 'system') return;
  dirty = false;

  const d = Math.min(devicePixelRatio, 1.75);
  const w = Math.round(c.clientWidth * d);
  const h = Math.round(c.clientHeight * d);
  if (!w || !h) return;
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
    viewSerial++;
  }

  rad = (key === 'saturn' ? 0.205 : 0.419) * Math.min(w, h) * zoom;
  const a = lon * deg, b = lat * deg;
  E = [-Math.sin(a), 0, Math.cos(a)];
  N = [-Math.sin(b) * Math.cos(a), Math.cos(b), -Math.sin(b) * Math.sin(a)];
  F = [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];

  const eqPx = rad * tau;
  const nextLevel = data[6] && eqPx > 6400 ? clamp(Math.ceil(Math.log2(eqPx / 512)), 5, data[6]) : -1;
  if (key === 'venus' && nextLevel >= 5 && !manualCloud && cloudsOn) {
    cloudsOn = false;
    $('cloud').setAttribute('aria-pressed', 'false');
  }
  if (nextLevel !== level) {
    level = nextLevel;
    viewSerial++;
  }

  if (viewSerial !== drawnViewSerial) {
    targets();
    drawnViewSerial = viewSerial;
  }

  const showTiles = level >= 5 && !(key === 'venus' && cloudsOn);
  if (lutSerial !== drawnLutSerial) {
    lastRows = showTiles ? uploadLut(2, lutHi, level, wantHi) : 0;
    lastPRows = showTiles && parentLevel >= 5 ? uploadLut(4, lutLo, parentLevel, wantLo) : 0;
    drawnLutSerial = lutSerial;
  }

  gl.viewport(0, 0, w, h);
  for (const [k, v] of Object.entries({ E, N, F })) gl.uniform3fv(locations[k], v);
  gl.uniform2f(locations.size, w, h);
  gl.uniform1i(locations.rows, showTiles ? lastRows : 0);
  gl.uniform1i(locations.pRows, showTiles ? lastPRows : 0);
  gl.uniform1f(locations.radius, rad);
  gl.uniform1f(locations.sat, +(key === 'saturn'));
  gl.uniform1f(locations.emissive, +(key === 'sun'));
  gl.uniform1f(locations.uniformLight, +flat);
  gl.uniform1f(locations.cloudMix, key === 'venus' && cloudsOn && cloudReady ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  const l = ((lon + 540) % 360 + 360) % 360 - 180;
  const coords = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(l).toFixed(1)}°${l >= 0 ? 'E' : 'W'}`;
  if (showTiles) {
    const ok = wantHi.filter(id => hits.has(id)).length;
    const missing = wantHi.filter(id => failed.has(id)).length;
    const mpp = Math.round(data[7] * 1000 * tau / (512 * (2 ** level)));
    const is500 = mpp <= 500;
    stat.dataset.precision = is500 ? '500m' : '';
    stat.textContent = `${zoom.toFixed(1)}× · ${coords}　/　${is500 ? '≤500米实测 · ' : ''}科学图块 ${ok}/${wantHi.length} · 赤道采样 ${mpp} 米${missing ? ' · 部分待重试' : ''}`;
  } else {
    stat.dataset.precision = '';
    const note = key === 'venus' && cloudsOn ? '4096 × 2048 大气云层（关云层或拉近看雷达）' : baseNote;
    stat.textContent = `${zoom.toFixed(1)}× · ${coords}　/　${note}`;
  }
}

function firstLevelUnder500(d) {
  for (let z = 5; z <= d[6]; z++) {
    if (Math.round(d[7] * 1000 * tau / (512 * (2 ** z))) <= 500) return z;
  }
  return d[6];
}

async function select(k) {
  if (!catalog[k]) k = 'system';
  $('orrery').hidden = k !== 'system';
  if (k === 'system') {
    ++gen;
    key = k;
    ready = false;
    wantHi = []; wantLo = []; want = []; wantSet = new Set();
    earth.hidden = c.hidden = $('tools').hidden = true;
    $('hud').hidden = stat.hidden = false;
    stat.dataset.precision = '';
    $('klass').textContent = 'HELIOCENTRIC　 /　 系统总览';
    $('name').textContent = '太阳系';
    $('desc').textContent = '点选轨道上的天体，或从下方选择近观对象。';
    stat.textContent = '轨道示意 · 大小、距离与位置非实时时空比例';
    for (const el of $('nav').children) el.setAttribute('aria-pressed', 'false');
    return;
  }

  const epoch = ++gen;
  key = k;
  data = catalog[k];
  lon = data[4] ?? 5;
  lat = data[5] ?? 18;
  zoom = 1;
  flat = false;
  cloudsOn = k === 'venus';
  manualCloud = false;
  cloudReady = false;
  level = -1;
  parentLevel = -1;
  prevWantKey = '';
  failed.clear();
  wantHi = []; wantLo = []; want = []; wantSet = new Set();
  ready = false;
  viewSerial++;
  lutSerial++;

  $('light').setAttribute('aria-pressed', 'false');
  $('cloud').hidden = k !== 'venus';
  $('cloud').setAttribute('aria-pressed', String(cloudsOn));
  $('fine').hidden = !data[6];
  $('sample').hidden = !data[6];
  $('name').textContent = data[0];
  $('klass').textContent = data[1];
  $('desc').textContent = data[3];
  stat.dataset.precision = '';
  stat.textContent = '正在读取本地影像…';
  for (const el of $('nav').children) el.setAttribute('aria-pressed', el.dataset.key === k);

  const isEarth = k === 'earth';
  c.hidden = isEarth;
  earth.hidden = !isEarth;
  for (const id of ['hud', 'tools', 'stat']) $(id).hidden = isEarth;
  if (isEarth) {
    if (!earth.hasAttribute('src')) earth.src = '../../earth/';
    return;
  }
  if (!gl) {
    stat.textContent = '请开启浏览器 WebGL 2 硬件加速';
    return;
  }

  try {
    if (data[8]) {
      fetchImg('maps/' + data[8] + '-low.jpg').then(im => {
        if (epoch === gen) {
          upload(5, cloudTex, im, false);
          cloudReady = true;
        }
      }).catch(() => {});
      fetchImg('maps/' + data[8] + '.jpg').then(im => {
        if (epoch === gen && im.width <= gl.getParameter(gl.MAX_TEXTURE_SIZE)) {
          upload(5, cloudTex, im, true);
          cloudReady = true;
        }
      }).catch(() => {});
    }

    let im = await fetchImg('maps/' + data[2] + '-low.jpg');
    if (epoch !== gen) return;
    upload(0, baseTex, im, false);
    baseNote = '全球预览';
    ready = true;
    mark();

    im = await fetchImg('maps/' + data[2] + '.jpg');
    if (epoch !== gen) return;
    if (im.width <= gl.getParameter(gl.MAX_TEXTURE_SIZE)) {
      upload(0, baseTex, im, true);
      baseNote = `${im.width} × ${im.height} 全球底图`;
    }
    mark();
  } catch {
    stat.textContent = '影像未能载入，请刷新重试';
  }
}

function scaled(f) {
  zoom = clamp(zoom * f, 1, data[6] ? 160 : 5);
  viewSerial++;
  mark();
}

for (const [k, d] of Object.entries(catalog)) {
  const b = document.createElement('button');
  b.dataset.key = k;
  b.textContent = d[0];
  b.onclick = () => { location.hash = k; };
  $('nav').append(b);
}

$('plus').onclick = () => scaled(1.7);
$('minus').onclick = () => scaled(1 / 1.7);

$('reset').onclick = () => {
  zoom = 1;
  lon = data[4] ?? 5;
  lat = data[5] ?? 18;
  manualCloud = false;
  if (key === 'venus') {
    cloudsOn = true;
    $('cloud').setAttribute('aria-pressed', 'true');
  }
  viewSerial++;
  mark();
};

$('fine').onclick = () => {
  if (!data[6]) return;
  const targetZ = firstLevelUnder500(data);
  const d = Math.min(devicePixelRatio, 1.75);
  const minDim = Math.max(200, Math.min(c.clientWidth, c.clientHeight) * d);
  const needRad = (512 * (2 ** (targetZ - 0.85))) / tau;
  const minZoom = needRad / (0.419 * minDim);
  zoom = clamp(Math.max(zoom, minZoom), 1, 160);
  if (key === 'venus') {
    cloudsOn = false;
    manualCloud = true;
    $('cloud').setAttribute('aria-pressed', 'false');
  }
  viewSerial++;
  mark();
};

$('sample').onclick = () => {
  lon = data[4];
  lat = data[5];
  zoom = 120;
  flat = true;
  $('light').setAttribute('aria-pressed', 'true');
  if (key === 'venus') {
    cloudsOn = false;
    manualCloud = true;
    $('cloud').setAttribute('aria-pressed', 'false');
  }
  viewSerial++;
  mark();
};

$('cloud').onclick = () => {
  if (key !== 'venus') return;
  cloudsOn = !cloudsOn;
  manualCloud = true;
  $('cloud').setAttribute('aria-pressed', String(cloudsOn));
  viewSerial++;
  lutSerial++;
  mark();
};

$('light').onclick = () => {
  $('light').setAttribute('aria-pressed', String(flat = !flat));
  mark();
};

$('about').onclick = () => $('info').showModal();
$('close').onclick = () => $('info').close();

const pts = new Map();
function dist() {
  const [a, b] = pts.values();
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
c.onpointerdown = e => {
  c.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, [e.clientX, e.clientY]);
};
c.onpointermove = e => {
  const old = pts.get(e.pointerId);
  if (!old) return;
  const pre = pts.size === 2 ? dist() : 0;
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pre) {
    scaled(dist() / pre);
    return;
  }
  const s = 135 / Math.min(c.clientWidth, c.clientHeight) / zoom;
  lon -= (e.clientX - old[0]) * s / Math.max(0.12, Math.cos(lat * deg));
  lat = clamp(lat + (e.clientY - old[1]) * s, -89.9, 89.9);
  viewSerial++;
  mark();
};
c.onpointerup = c.onpointercancel = e => pts.delete(e.pointerId);
c.onwheel = e => {
  e.preventDefault();
  scaled(Math.exp(-clamp(e.deltaY, -200, 200) * 0.002));
};
c.onkeydown = e => {
  if (['+', '=', '-'].includes(e.key)) {
    scaled(e.key === '-' ? 0.7 : 1.4);
  } else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    lon += ({ ArrowRight: 8, ArrowLeft: -8 }[e.key] || 0) / zoom / Math.max(0.12, Math.cos(lat * deg));
    lat = clamp(lat + ({ ArrowUp: 8, ArrowDown: -8 }[e.key] || 0) / zoom, -89.9, 89.9);
    viewSerial++;
    mark();
  }
};

onhashchange = () => select(location.hash.slice(1));
onresize = () => { viewSerial++; mark(); };

buildSystem($('orrery'));
init();
select(location.hash.slice(1) || 'system');
frame();
