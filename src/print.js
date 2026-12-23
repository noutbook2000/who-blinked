import { carved, GRID, relief, trace } from './face.js';

// A wide strip with a pair of eyes, printed as an engraving: black lines on coloured paper.
// The same print hides that a webcam gives few pixels and makes a live face and a drawn one look alike.
const VERT = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 u;uniform sampler2D t,form;uniform vec2 size,level,pose,edge,cell;uniform vec3 paper;uniform vec4 hit;uniform float pitch,local,reach,ball,deep,dots;
float lum(vec2 q){return clamp((dot(texture2D(t,q).rgb,vec3(.3,.59,.11))-level.x)/(level.y-level.x),0.,1.);}
float line(float y,float ink){float soft=1.5/pitch,d=abs(fract(y/pitch)-.5)*2.;return smoothstep(d-soft,d+soft,ink);}
float hash(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
// A curve through the spots of the relief: straight pieces would show as bends in every line.
float stands(vec2 q){vec2 g=q/cell-.5,i=floor(g),f=g-i,e=1.-f,a=e*e*e/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,d=f*f*f/6.,c=1.-a-b-d,m=a+b,n=c+d,p=(i-.5+b/m)*cell,o=(i+1.5+d/n)*cell;
return (texture2D(form,p).r*m.x+texture2D(form,vec2(o.x,p.y)).r*n.x)*m.y+(texture2D(form,vec2(p.x,o.y)).r*m.x+texture2D(form,o).r*n.x)*n.y;}
void main(){vec2 px=vec2(u.x,1.-u.y)*size;
// A bullet pushes the paper aside, and a wave runs through everything that is printed on it.
if(hit.w>0.){vec2 d=px-hit.xy;float r=length(d)+.001,R=hit.z*hit.w*34.,far=(r-R)/(hit.w*2.2);px-=d/r*hit.w*(.75*exp(-r/(hit.w*1.5))+1.5*exp(-hit.z*5.)*sin(far*2.6)*exp(-far*far));}
vec2 s=px/size,mid=vec2(.5,pose.x),q=(s-mid)/pose.y+.5;float l=lum(q);
// Compare with the neighbourhood, so that an iris in a deep shadow is still an iris and not a black spot.
if(local>0.){vec2 r=vec2(1.,size.x/size.y)*reach;float near=0.,wide=0.;for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 d=vec2(cos(a),sin(a))*r;near+=lum(q+d*.022);wide+=lum(q+d*.075);}near/=12.;wide/=12.;
l=clamp(.5+(l-wide)*local+(l-near)*local*.7+(wide-.5)*.35,0.,1.);}
// Towards the words the lines get thinner until only paper is left.
l=mix(1.4,l,smoothstep(0.,1.,clamp((s.y-edge.y)/(edge.x-edge.y),0.,1.)));
float rough=(grain(px/pitch*3.1)-.5)*.15,ink;
if(dots>0.){vec2 c=vec2(px.x+px.y,px.x-px.y)*4.44/dots;float raster=.5+.25*(cos(c.x)+cos(c.y));ink=smoothstep(raster-.13,raster+.13,(1.-l)*1.06-.03+rough*.3);}
else{
// An engraver leads the lines over the face the way it comes forward, round the eyeballs, and crosses them in the shadows.
float R=ball*.62*size.x*pose.y,round=0.;for(int i=0;i<2;i++){vec2 d=(px-(mid+vec2(i==0?-ball:ball,0.)*pose.y)*size)/R;round+=d.y*exp(-dot(d,d)*1.1);}
float high=stands(q)*size.x*pose.y*deep,y=px.y-high-round*R*.3+(l-.5)*pitch*1.6;
ink=line(y,(1.-l)*1.12-.1+rough);ink=max(ink,line(dot(px,vec2(.62,.78))-high*.6-round*R*.2,(.4-l)*2.1+rough));ink=max(ink,smoothstep(.16,.06,l+rough*.25));}
gl_FragColor=vec4(mix(paper,vec3(.071,.059,.063),ink),1.);}`;
/** The source picture shows more of the face than anybody needs, so that the print can move and zoom inside it. */
export const SPARE = 1.9, EYE = 0.18;
const WHOLE = { at: 0.5, zoom: 1, full: 0, gone: -1 };

export class Strip {
  constructor(canvas, paper, size) {
    this.canvas = canvas; this.paper = paper; this.size = size; this.level = [0.1, 0.9]; this.pitch = 5; this.local = 1.05; this.live = false; this.reach = 1; this.ball = EYE; this.pose = { ...WHOLE }; this.aim = null; this.form = this.lay = this.spare = null; this.deep = 0.55; this.dots = 0; this.hit = null;
    this.src = document.createElement('canvas'); this.g = this.src.getContext('2d'); this.probe = Object.assign(document.createElement('canvas'), { width: 48, height: 10 }).getContext('2d', { willReadFrequently: true });
    this.gl = canvas.getContext('webgl', { preserveDrawingBuffer: true }); this.build(); this.fit(); if (!size) new ResizeObserver(() => { this.fit(); this.print(); }).observe(canvas);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ready = false; }); canvas.addEventListener('webglcontextrestored', () => { this.build(); this.print(); });
  }
  /** The press. A browser may take WebGL away at any time, so this can run again; without it the eyes are printed plainly. */
  build() {
    const gl = this.gl; this.ready = false; if (!gl || gl.isContextLost()) return;
    const part = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, part(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, part(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return console.warn('The eyes will be printed plainly:', gl.getProgramInfoLog(pr)); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
    this.fine = gl.getExtension('OES_texture_float') && gl.getExtension('OES_texture_float_linear'); // without it the lines stay straight
    for (const unit of [1, 0]) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    const spots = new Map(); this.u = (n) => { if (!spots.has(n)) spots.set(n, gl.getUniformLocation(pr, n)); return spots.get(n); }; gl.uniform1i(this.u('form'), 1); gl.uniform2f(this.u('cell'), 1 / GRID[0], 1 / GRID[1]); this.ready = true;
  }
  fit() {
    const r = this.size ?? this.canvas.getBoundingClientRect(), k = this.size ? 1 : Math.min(2, devicePixelRatio || 1); if (!r.width || !r.height) return;
    this.canvas.width = Math.round(r.width * k); this.canvas.height = Math.round(r.height * k); this.k = k;
    const w = Math.min(1280, Math.max(640, this.canvas.width)), h = Math.max(40, Math.round(w * r.height / r.width)); if (this.src.width === w && this.src.height === h) return;
    const old = document.createElement('canvas'); old.width = this.src.width; old.height = this.src.height; if (old.width && old.height) old.getContext('2d').drawImage(this.src, 0, 0);
    this.src.width = w; this.src.height = h; if (old.width) this.g.drawImage(old, 0, 0, w, h);
  }
  /** A live pair of eyes: levelled, mirrored, and followed smoothly so that the strip does not shake. */
  eyes(video, f) {
    this.live = true; const s = this.seen, far = s && Math.hypot(f.x - s.x, f.y - s.y) > f.wide; this.seen = !s || far ? { ...f } : Object.fromEntries(['x', 'y', 'wide', 'tilt'].map((k) => [k, s[k] + (f[k] - s[k]) * 0.35]));
    const e = this.seen, { width: W, height: H } = this.src, z = W / (e.wide * SPARE), g = this.g; this.reach = 1.5 / SPARE; this.ball = EYE;
    g.save(); g.fillStyle = '#777'; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(-z, z); g.rotate(-e.tilt); g.translate(-e.x, -e.y); g.imageSmoothingQuality = 'high'; g.drawImage(video, 0, 0); trace(g, f); g.restore();
    const c = Math.cos(e.tilt), n = Math.sin(e.tilt), k = z / W; this.form = relief(f.form.map(([x, y, h]) => { const a = x - e.x, b = y - e.y; return [-(a * c + b * n) * k, (b * c - a * n) * k, -h * k]; }), H / W, far ? null : this.lay, this.spare ?? undefined); [this.lay, this.spare] = [this.form, this.lay]; // two grids take turns, so that nothing is thrown away
    this.measure();
  }
  /** Exposure of this very face, so that a dark room and a bright one print alike. */
  measure() {
    this.probe.drawImage(this.src, 0, 0, 48, 10); const d = this.probe.getImageData(0, 0, 48, 10).data, v = []; for (let i = 0; i < d.length; i += 4) v.push((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255); v.sort((a, b) => a - b);
    const lo = v[Math.floor(v.length * 0.04)], hi = Math.max(lo + 0.12, v[Math.floor(v.length * 0.9)]); this.level = [this.level[0] + (lo - this.level[0]) * 0.15, this.level[1] + (hi - this.level[1]) * 0.15];
  }
  /** A picture that was kept from the camera. */
  photo(picture) { this.live = true; this.form = null; this.reach = 1; this.ball = EYE * SPARE / 1.5; this.cut(picture, 0.52); for (let i = 0; i < 30; i++) this.measure(); }
  /** A kept picture in place of the live one, eye for eye. */
  freeze(picture) { const { width: W, height: H } = this.src, w = W * 1.5 / SPARE, h = w * picture.height / picture.width; this.g.drawImage(picture, (W - w) / 2, H / 2 - h * 0.52, w, h); this.print(); }
  /** What another strip shows right now, on paper of a different shape. */
  same(strip) { this.live = strip.live; this.level = strip.level; this.reach = strip.reach; this.ball = strip.ball; this.form = strip.form; this.cut(strip.src, 0.5); }
  /** Fills the strip without stretching anybody's eyes; `eyes` says how far down the picture they are. */
  cut(picture, eyes) {
    const { width: W, height: H } = this.src, k = Math.max(W / picture.width, H / picture.height), w = W / k, h = H / k;
    this.g.drawImage(picture, (picture.width - w) / 2, Math.min(picture.height - h, Math.max(0, picture.height * eyes - h / 2)), w, h, 0, 0, W, H);
  }
  /** Moves the eyes to where there is room for them; `aim` is the place they are on their way to. */
  move(k = 0.16) {
    if (!this.aim) return false; const p = this.pose, a = this.aim; let far = 0;
    for (const n of Object.keys(WHOLE)) { far = Math.max(far, Math.abs(a[n] - p[n])); p[n] += (a[n] - p[n]) * k; } return far > 0.0008;
  }
  /** The same eyes in ink on coloured paper, without the engraving. */
  plain(canvas) {
    const g = canvas.getContext('2d'), { width: w, height: h } = canvas, { at, zoom, full, gone } = this.pose, paper = (a) => `rgb(${this.paper.map((c) => Math.round(c * 255)).join(' ')} / ${a})`; g.globalCompositeOperation = 'source-over'; g.fillStyle = paper(1); g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'multiply'; g.filter = 'grayscale(1) contrast(1.6) brightness(1.3)'; g.drawImage(this.src, w / 2 - (w * zoom) / 2, h * at - (h * zoom) / 2, w * zoom, h * zoom); g.filter = 'none'; g.globalCompositeOperation = 'source-over';
    const veil = g.createLinearGradient(0, h * full, 0, h * gone); veil.addColorStop(0, paper(0)); veil.addColorStop(1, paper(1)); if (gone > 0) { g.fillStyle = veil; g.fillRect(0, 0, w, h); } return canvas;
  }
  /** What to put on a poster: the engraving, or the plain print if there is no press. */
  picture() { return this.ready ? this.canvas : this.plain(Object.assign(document.createElement('canvas'), { width: this.canvas.width, height: this.canvas.height })); }
  print() {
    if (!this.gl) this.plain(this.canvas); if (!this.ready) return;
    const gl = this.gl; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.src);
    const form = this.form ?? carved(this.src.height / this.src.width, this.ball); if (this.fine) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, ...GRID, 0, gl.LUMINANCE, gl.FLOAT, form); gl.activeTexture(gl.TEXTURE0); }
    const hit = this.hit; gl.uniform4f(this.u('hit'), ...(hit ? [hit.x * this.k, hit.y * this.k, (performance.now() - hit.at) / 1000, hit.size * this.k] : [0, 0, 0, 0])); gl.uniform1f(this.u('deep'), this.fine ? this.deep : 0); gl.uniform1f(this.u('dots'), this.dots * this.k);
    gl.uniform2f(this.u('size'), this.canvas.width, this.canvas.height); gl.uniform2f(this.u('level'), ...this.level); gl.uniform3f(this.u('paper'), ...this.paper); gl.uniform1f(this.u('pitch'), this.pitch * this.k); gl.uniform1f(this.u('local'), this.live ? this.local : 0); gl.uniform1f(this.u('reach'), this.reach); gl.uniform1f(this.u('ball'), this.ball); gl.uniform2f(this.u('pose'), this.pose.at, this.pose.zoom); gl.uniform2f(this.u('edge'), this.pose.full, this.pose.gone); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/** One press for any number of small pictures, because a browser gives a page only a few WebGL contexts. */
export class Press {
  stamp(canvas, paper, paint) {
    const r = canvas.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), width = Math.round(r.width * k), height = Math.round(r.height * k); if (!width || !height) return null;
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    const s = this.strip ??= new Strip(document.createElement('canvas'), paper, { width, height }); if (s.size.width !== width || s.size.height !== height) { s.size = { width, height }; s.fit(); }
    s.paper = paper; s.pitch = 5 * k; s.pose = { ...WHOLE }; s.form = null; s.dots = 0; s.local = 1.05; paint(s); s.print(); const g = canvas.getContext('2d'); g.drawImage(s.picture(), 0, 0, width, height); return g;
  }
}
