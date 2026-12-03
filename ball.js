// 3D football in plain WebGL (no libraries). It travels and spins as you scroll.
const canvas = document.getElementById("ball");
const gl = canvas.getContext("webgl", { premultipliedAlpha: false });

// Panel centres of a real football: 12 pentagons and 20 hexagons
const P = (1 + Math.sqrt(5)) / 2, Q = 1 / P;
const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
const cyc = ([a, b, c]) => [[a, b, c], [c, a, b], [b, c, a]];
const pent = [], hex = [];
for (const s of [-1, 1]) for (const t of [-1, 1]) {
  pent.push(...cyc([0, s, t * P]));
  hex.push(...cyc([0, s * Q, t * P]));
  for (const u of [-1, 1]) if (!hex.some(h => h.join() === [s, t, u].join())) hex.push([s, t, u]);
}
const centres = [...pent, ...hex].map(norm);
const vec = v => `vec3(${v.map(x => x.toFixed(6)).join(",")})`;
// 1.07 balances the boundary so pentagons and hexagons have correct sizes
const tests = centres.map((c, i) => `test(n,${vec(c)},${i < 12 ? "1.0" : "0.0"},${i < 12 ? "0.9840" : "1.0"});`).join("\n");

const vs = "attribute vec2 p; varying vec2 uv; void main(){uv=p;gl_Position=vec4(p,0.,1.);}";
const fs = `precision highp float;
varying vec2 uv; uniform mat3 rot; uniform float lift; uniform vec3 tint;
float a, b, black;
void test(vec3 n, vec3 c, float k, float w){
  float d = acos(clamp(dot(n,c),-1.,1.)) / w;
  if(d<a){b=a;a=d;black=k;} else if(d<b){b=d;}
}
void main(){
  vec2 q = uv;
  vec2 s = q / .96;
  float r = length(s);
  if(r>1.) discard;
  vec3 v = vec3(s, sqrt(1.-r*r));
  vec3 n = rot * v;
  a=9.; b=9.;
  ${tests}
  vec3 col = mix(vec3(.97), tint, black);
  col = mix(vec3(.45,.46,.62), col, smoothstep(.006,.022,b-a));
  vec3 L = normalize(vec3(-.4,.6,.7));
  float light = .5 + .55*max(dot(v,L),0.);
  float shine = pow(max(dot(reflect(-L,v),vec3(0.,0.,1.)),0.),30.)*.3;
  gl_FragColor = vec4(col*light+shine, 1.-smoothstep(.99,1.,r));
}`;

const prog = gl.createProgram();
[[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
  const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
  gl.attachShader(prog, sh);
});
gl.linkProgram(prog); gl.useProgram(prog);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const uRot = gl.getUniformLocation(prog, "rot");

const uTint = gl.getUniformLocation(prog, "tint");
let tint = [.12, .22, .75];
function setBallColor(hex) { tint = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255 * .85); }
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Ball position per section: [x across screen, y down screen, size]
const desktop = [[.76,.52,1],[.5,.88,.28],[.93,.17,.35],[.04,.93,.22],[.86,.55,.7]];
const mobile = [[.5,.27,1],[.5,.87,.45],[.88,.13,.3],[.1,.95,.25],[.86,.9,.45]];
let px, py, ps;
function frame(ms) {
  const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
  if (canvas.width !== size) canvas.width = canvas.height = size;
  gl.viewport(0, 0, size, size);
  const path = innerWidth < 800 ? mobile : desktop;
  const secs = [...document.querySelectorAll("section")];
  let i = 0; while (i < secs.length - 2 && scrollY >= secs[i + 1].offsetTop) i++;
  const f = Math.min(1, Math.max(0, (scrollY - secs[i].offsetTop) / (secs[i + 1].offsetTop - secs[i].offsetTop)));
  const [x, y, k] = path[i].map((v, j) => v + (path[i + 1][j] - v) * f);
  if (px === undefined) { px = x; py = calm ? y : -.4; ps = k; }
  px += (x - px) * .09; py += (y - py) * .09; ps += (k - ps) * .09;
  const bounce = calm ? 0 : Math.abs(Math.sin(ms / 550)) * 24;
  const w = canvas.clientWidth;
  canvas.style.transform = `translate(${px * innerWidth - w / 2}px,${py * innerHeight - w / 2 - bounce}px) scale(${ps})`;
  const rx = .4 + scrollY / 260, ry = calm ? .5 : ms / 1400 + scrollY / 400;
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry);
  gl.uniformMatrix3fv(uRot, false, [cy, 0, -sy, sy * sx, cx, cy * sx, sy * cx, -sx, cy * cx]);
  gl.uniform3fv(uTint, tint);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
