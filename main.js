const VERT_SRC = `
  attribute vec3 a_position;
  attribute vec3 a_normal;

  uniform mat4 u_MVP;
  uniform mat4 u_MV;
  uniform mat3 u_NormalMat;

  varying vec3 v_normalEye;
  varying vec3 v_posEye;

  void main() {
    vec4 posEye = u_MV * vec4(a_position, 1.0);
    v_posEye = posEye.xyz;
    v_normalEye = normalize(u_NormalMat * a_normal);

    gl_Position = u_MVP * vec4(a_position, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;

  uniform vec3 u_objectColor;
  uniform float u_ambient;
  uniform float u_diffuseStr;
  uniform float u_specularStr;
  uniform float u_shininess;

  uniform vec3 u_lightColor;
  uniform vec3 u_lightPosEye;
  uniform int u_mode;

  varying vec3 v_normalEye;
  varying vec3 v_posEye;

  void main() {
    vec3 N = normalize(v_normalEye);
    vec3 L = normalize(u_lightPosEye - v_posEye);
    vec3 E = normalize(-v_posEye); // камера в [0,0,0] у просторі виду
    vec3 R = reflect(-L, N);

    // фонова складова
    vec3 ambient = u_ambient * u_objectColor * u_lightColor;

    // дифузна складова (закон ламберта)
    float nDotL = max(dot(N, L), 0.0);
    vec3 diffuse = u_diffuseStr * nDotL * u_objectColor * u_lightColor;

    // дзеркальна складова фонга
    float rDotE = max(dot(R, E), 0.0);
    vec3 specular = u_specularStr * pow(rDotE, u_shininess) * u_lightColor;

    vec3 color;
    if (u_mode == 1) {
      color = ambient + diffuse;
    } else if (u_mode == 2) {
      color = ambient;
    } else {
      color = ambient + diffuse + specular;
    }

    gl_FragColor = vec4(color, 1.0);
  }
`;

const canvas = document.getElementById('glCanvas');
const gl = canvas.getContext('webgl');

if (!gl) {
  alert('webgl не підтримується');
}

const program = createProgram(gl, VERT_SRC, FRAG_SRC);

const loc = {
  position: gl.getAttribLocation(program, 'a_position'),
  normal: gl.getAttribLocation(program, 'a_normal'),
  MVP: gl.getUniformLocation(program, 'u_MVP'),
  MV: gl.getUniformLocation(program, 'u_MV'),
  NormalMat: gl.getUniformLocation(program, 'u_NormalMat'),
  objectColor: gl.getUniformLocation(program, 'u_objectColor'),
  lightColor: gl.getUniformLocation(program, 'u_lightColor'),
  lightPosEye: gl.getUniformLocation(program, 'u_lightPosEye'),
  ambient: gl.getUniformLocation(program, 'u_ambient'),
  diffuseStr: gl.getUniformLocation(program, 'u_diffuseStr'),
  specularStr: gl.getUniformLocation(program, 'u_specularStr'),
  shininess: gl.getUniformLocation(program, 'u_shininess'),
  mode: gl.getUniformLocation(program, 'u_mode'),
};

const posBuf = gl.createBuffer();
const normBuf = gl.createBuffer();
const idxBuf = gl.createBuffer();
let indexCount = 0;

function uploadGeometry(geo) {
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geo.positions, gl.STATIC_DRAW);

  gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geo.normals, gl.STATIC_DRAW);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);

  indexCount = geo.indices.length;
}

let currentShape = 'box';
let rotX = 0.3, rotY = 0.5;
let autoRotate = true;
let shadingMode = 0;

let objectColor = hexToRgb('#b026ff');
let lightColor = hexToRgb('#00e5ff');
let ambientStr = 0.15;
let diffuseStr = 1.0;
let specularStr = 0.8;
let shininess = 32;

uploadGeometry(buildBox());

document.querySelectorAll('.shape-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.shape-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentShape = btn.dataset.shape;

    if (currentShape === 'box') uploadGeometry(buildBox());
    else if (currentShape === 'cone') uploadGeometry(buildCone());
    else if (currentShape === 'dodecahedron') uploadGeometry(buildDodecahedron());
  });
});

document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    shadingMode = { phong: 0, diffuse: 1, ambient: 2 }[btn.dataset.mode];
  });
});

document.getElementById('objectColor').addEventListener('input', e => {
  objectColor = hexToRgb(e.target.value);
});
document.getElementById('lightColor').addEventListener('input', e => {
  lightColor = hexToRgb(e.target.value);
});

function bindSlider(id, valId, setter, decimals = 2) {
  const slider = document.getElementById(id);
  const span = document.getElementById(valId);
  slider.addEventListener('input', () => {
    const v = parseFloat(slider.value);
    span.textContent = v.toFixed(decimals);
    setter(v);
  });
}

bindSlider('diffuse', 'diffVal', v => diffuseStr = v);
bindSlider('specular', 'specVal', v => specularStr = v);
bindSlider('shininess', 'shinVal', v => shininess = v, 0);
bindSlider('ambient', 'ambVal', v => ambientStr = v);

document.getElementById('autoRotate').addEventListener('change', e => {
  autoRotate = e.target.checked;
});

let dragging = false, lastX = 0, lastY = 0;

canvas.addEventListener('mousedown', e => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});
window.addEventListener('mouseup', () => { dragging = false; });
window.addEventListener('mousemove', e => {
  if (!dragging) return;
  rotY += (e.clientX - lastX) * 0.01;
  rotX += (e.clientY - lastY) * 0.01;
  lastX = e.clientX;
  lastY = e.clientY;
});

// нормальна матриця для коректної трансформації векторів нормалей
function normalMatrix(MV) {
  return new Float32Array([
    MV[0], MV[1], MV[2],
    MV[4], MV[5], MV[6],
    MV[8], MV[9], MV[10],
  ]);
}

let lastTime = 0;

function render(time) {
  const dt = (time - lastTime) / 1000;
  lastTime = time;

  if (autoRotate) rotY += dt * 0.6;

  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  gl.viewport(0, 0, w, h);

  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);

  gl.useProgram(program);

  const aspect = w / h;
  const P = Mat4.perspective(Math.PI / 4, aspect, 0.1, 100);
  const V = Mat4.lookAt([0, 0, 3.5], [0, 0, 0], [0, 1, 0]);
  const Rx = Mat4.rotateX(rotX);
  const Ry = Mat4.rotateY(rotY);
  const M = Mat4.multiply(Ry, Rx);

  const MV = Mat4.multiply(V, M);
  const MVP = Mat4.multiply(P, MV);

  const lightWorldPos = [2.0, 2.0, 3.0];
  // трансформація позиції світла у простір камери
  const lx = V[0] * lightWorldPos[0] + V[4] * lightWorldPos[1] + V[8] * lightWorldPos[2] + V[12];
  const ly = V[1] * lightWorldPos[0] + V[5] * lightWorldPos[1] + V[9] * lightWorldPos[2] + V[13];
  const lz = V[2] * lightWorldPos[0] + V[6] * lightWorldPos[1] + V[10] * lightWorldPos[2] + V[14];

  gl.uniformMatrix4fv(loc.MVP, false, MVP);
  gl.uniformMatrix4fv(loc.MV, false, MV);
  gl.uniformMatrix3fv(loc.NormalMat, false, normalMatrix(MV));

  gl.uniform3fv(loc.objectColor, objectColor);
  gl.uniform3fv(loc.lightColor, lightColor);
  gl.uniform3fv(loc.lightPosEye, [lx, ly, lz]);

  gl.uniform1f(loc.ambient, ambientStr);
  gl.uniform1f(loc.diffuseStr, diffuseStr);
  gl.uniform1f(loc.specularStr, specularStr);
  gl.uniform1f(loc.shininess, shininess);
  gl.uniform1i(loc.mode, shadingMode);

  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.enableVertexAttribArray(loc.position);
  gl.vertexAttribPointer(loc.position, 3, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
  gl.enableVertexAttribArray(loc.normal);
  gl.vertexAttribPointer(loc.normal, 3, gl.FLOAT, false, 0, 0);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);

  requestAnimationFrame(render);
}

requestAnimationFrame(render);