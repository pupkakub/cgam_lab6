// циліндр та конус (якщо radiusTop = 0)
function buildCylinder(radiusTop = 0.45, radiusBottom = 0.45, height = 1.2, slices = 48, stacks = 20) {
  const positions = [];
  const normals = [];
  const indices = [];

  // бічна поверхня
  for (let i = 0; i <= stacks; i++) {
    const t = i / stacks;
    const y = -height / 2 + t * height;
    const r = radiusBottom + t * (radiusTop - radiusBottom);

    for (let j = 0; j <= slices; j++) {
      const theta = (j / slices) * 2 * Math.PI;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      positions.push(r * cosT, y, r * sinT);

      // нормаль із урахуванням нахилу стінки
      const slopeLen = Math.sqrt(1 + ((radiusTop - radiusBottom) / height) ** 2);
      normals.push(cosT / slopeLen, (radiusBottom - radiusTop) / (height * slopeLen), sinT / slopeLen);
    }
  }

  const sideVerts = (stacks + 1) * (slices + 1);
  for (let i = 0; i < stacks; i++) {
    for (let j = 0; j < slices; j++) {
      const a = i * (slices + 1) + j;
      const b = a + 1;
      const c = a + (slices + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  // нижня кришка
  const botCenter = sideVerts;
  positions.push(0, -height / 2, 0);
  normals.push(0, -1, 0);
  for (let j = 0; j <= slices; j++) {
    const theta = (j / slices) * 2 * Math.PI;
    positions.push(radiusBottom * Math.cos(theta), -height / 2, radiusBottom * Math.sin(theta));
    normals.push(0, -1, 0);
  }
  for (let j = 0; j < slices; j++) {
    indices.push(botCenter, botCenter + 1 + j, botCenter + 2 + j);
  }

  // верхня кришка
  const topCenter = botCenter + slices + 2;
  positions.push(0, height / 2, 0);
  normals.push(0, 1, 0);
  for (let j = 0; j <= slices; j++) {
    const theta = (j / slices) * 2 * Math.PI;
    positions.push(radiusTop * Math.cos(theta), height / 2, radiusTop * Math.sin(theta));
    normals.push(0, 1, 0);
  }
  for (let j = 0; j < slices; j++) {
    indices.push(topCenter, topCenter + 2 + j, topCenter + 1 + j);
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
  };
}

// куб / паралелепіпед
function buildBox(width = 1, height = 1, depth = 1) {
  const w = width / 2, h = height / 2, d = depth / 2;
  const positions = new Float32Array([
    -w, -h, d,  w, -h, d,  w, h, d, -w, h, d, // передня
    -w, -h, -d, -w, h, -d, w, h, -d, w, -h, -d, // задня
    -w, h, -d, -w, h, d,  w, h, d,  w, h, -d, // верхня
    -w, -h, -d, w, -h, -d, w, -h, d, -w, -h, d, // нижня
     w, -h, -d, w, h, -d,  w, h, d,  w, -h, d, // права
    -w, -h, -d, -w, -h, d, -w, h, d, -w, h, -d  // ліва
  ]);

  const normals = new Float32Array([
     0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1,
     0, 0,-1,  0, 0,-1,  0, 0,-1,  0, 0,-1,
     0, 1, 0,  0, 1, 0,  0, 1, 0,  0, 1, 0,
     0,-1, 0,  0,-1, 0,  0,-1, 0,  0,-1, 0,
     1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0,
    -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0
  ]);

  const indices = new Uint16Array([
     0, 1, 2,  0, 2, 3,    4, 5, 6,  4, 6, 7,
     8, 9, 10, 8, 10, 11,  12, 13, 14, 12, 14, 15,
    16, 17, 18, 16, 18, 19, 20, 21, 22, 20, 22, 23
  ]);

  return { positions, normals, indices };
}

function buildCone(radius = 0.5, height = 1.2, slices = 48) {
  return buildCylinder(0, radius, height, slices, 20);
}

// додекаедр на основі золотого перетину
function buildDodecahedron(r = 0.6) {
  const phi = (1 + Math.sqrt(5)) / 2;
  const a = r, b = r / phi, c = r * phi;

  const v = [
    [-b, 0, c], [b, 0, c], [-a, a, a], [0, c, b], [a, a, a],
    [a, -a, a], [0, -c, b], [-a, -a, a], [b, 0, -c], [-b, 0, -c],
    [a, a, -a], [0, c, -b], [-a, a, -a], [a, -a, -a], [0, -c, -b], [-a, -a, -a],
    [-c, -b, 0], [-c, b, 0], [c, -b, 0], [c, b, 0]
  ];

  const faces = [
    [0, 1, 4, 3, 2], [0, 2, 17, 16, 7], [0, 7, 6, 5, 1], [1, 5, 18, 19, 4],
    [2, 3, 11, 12, 17], [3, 4, 19, 10, 11], [7, 16, 15, 14, 6], [5, 6, 14, 13, 18],
    [17, 12, 9, 15, 16], [19, 18, 13, 8, 10], [11, 10, 8, 9, 12], [14, 15, 9, 8, 13]
  ];

  const positions = [], normals = [], indices = [];
  let idx = 0;

  faces.forEach(face => {
    // нормаль грані через векторний добуток
    const p1 = v[face[0]], p2 = v[face[1]], p3 = v[face[2]];
    const ux = p2[0] - p1[0], uy = p2[1] - p1[1], uz = p2[2] - p1[2];
    const vx = p3[0] - p1[0], vy = p3[1] - p1[1], vz = p3[2] - p1[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
    nx /= len; ny /= len; nz /= len;

    face.forEach(vi => {
      positions.push(...v[vi]);
      normals.push(nx, ny, nz);
    });

    indices.push(idx, idx + 1, idx + 2, idx, idx + 2, idx + 3, idx, idx + 3, idx + 4);
    idx += 5;
  });

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices)
  };
}