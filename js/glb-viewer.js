/* ==========================================================================
   Atlas .glb viewer — lazy WebGL orbit viewer for future FreeCAD exports
   No external libraries. Reads glTF 2.0 binary (.glb) geometry, applies node
   transforms, and draws a clay + wireframe view. Loaded only when a chapter
   actually provides data-glb-src and the slot scrolls near the viewport.
   Unsupported features (Draco / meshopt compression, skinning, morph targets)
   reject cleanly so the placeholder remains a useful, honest slot.
   ========================================================================== */

(function () {
  "use strict";

const DEG = Math.PI / 180;

function hexToRgb(hex) {
  const clean = String(hex || "#f0b97e").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/* --- minimal 4x4 matrix helpers (column-major) ---------------------------- */

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function mat4Mul(a, b) {
  const out = new Array(16).fill(0);
  for (let col = 0; col < 4; col += 1) {
    for (let row = 0; row < 4; row += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += a[k * 4 + row] * b[col * 4 + k];
      out[col * 4 + row] = sum;
    }
  }
  return out;
}

function mat4FromNode(node) {
  if (Array.isArray(node.matrix) && node.matrix.length === 16) return node.matrix.slice();
  const t = node.translation || [0, 0, 0];
  const r = node.rotation || [0, 0, 0, 1];
  const s = node.scale || [1, 1, 1];
  const [x, y, z, w] = r;
  const x2 = x + x;
  const y2 = y + y;
  const z2 = z + z;
  const xx = x * x2;
  const xy = x * y2;
  const xz = x * z2;
  const yy = y * y2;
  const yz = y * z2;
  const zz = z * z2;
  const wx = w * x2;
  const wy = w * y2;
  const wz = w * z2;
  return [
    (1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
    (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0,
    (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0,
    t[0], t[1], t[2], 1
  ];
}

function transformPoint(m, p) {
  const x = p[0];
  const y = p[1];
  const z = p[2];
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14]
  ];
}

function transformNormal(m, n) {
  return [
    m[0] * n[0] + m[4] * n[1] + m[8] * n[2],
    m[1] * n[0] + m[5] * n[1] + m[9] * n[2],
    m[2] * n[0] + m[6] * n[1] + m[10] * n[2]
  ];
}

function lookAt(eye, center, up) {
  const z = normalize([eye[0] - center[0], eye[1] - center[1], eye[2] - center[2]]);
  const x = normalize(cross(up, z));
  const y = cross(z, x);
  return [
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]),
    -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]),
    -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]),
    1
  ];
}

function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2);
  return [
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0
  ];
}

function normalize(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/* --- GLB parsing ---------------------------------------------------------- */

function parseGlb(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  if (view.getUint32(0, true) !== 0x46546c67) throw new Error("Not a binary glTF (.glb) file.");
  if (view.getUint32(4, true) !== 2) throw new Error("Only glTF 2.0 binary files are supported.");
  let offset = 12;
  let json = null;
  let bin = null;
  while (offset + 8 <= arrayBuffer.byteLength) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (type === 0x4e4f534a) {
      json = JSON.parse(new TextDecoder("utf-8").decode(new Uint8Array(arrayBuffer, start, length)));
    } else if (type === 0x004e4942) {
      bin = new Uint8Array(arrayBuffer, start, length);
    }
    offset = start + length;
  }
  if (!json || !bin) throw new Error("The .glb is missing its JSON or binary chunk.");
  return { json, bin };
}

function accessorComponentSize(type) {
  return { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[type] || 4;
}

function accessorComponents(type) {
  return { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 }[type] || 1;
}

function readAccessor(gltf, buffer, index) {
  const accessor = gltf.accessors && gltf.accessors[index];
  if (!accessor) return null;
  if (accessor.sparse) throw new Error("Sparse accessors are not supported by this viewer.");
  const view = gltf.bufferViews && gltf.bufferViews[accessor.bufferView];
  if (!view) return null;
  const comps = accessorComponents(accessor.type);
  const size = accessorComponentSize(accessor.componentType);
  const stride = view.byteStride || comps * size;
  const base = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const dv = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const out = new Float32Array(accessor.count * comps);
  const read = (off) => {
    switch (accessor.componentType) {
      case 5126: return dv.getFloat32(off, true);
      case 5123: return dv.getUint16(off, true) / 65535;
      case 5121: return dv.getUint8(off) / 255;
      case 5122: return dv.getInt16(off, true);
      case 5125: return dv.getUint32(off, true);
      default: return dv.getUint8(off);
    }
  };
  for (let i = 0; i < accessor.count; i += 1) {
    for (let c = 0; c < comps; c += 1) {
      out[i * comps + c] = read(base + i * stride + c * size);
    }
  }
  return out;
}

function readIndices(gltf, buffer, index, fallbackCount) {
  const accessor = gltf.accessors && gltf.accessors[index];
  if (!accessor) return null;
  if (accessor.sparse) throw new Error("Sparse accessors are not supported by this viewer.");
  const view = gltf.bufferViews && gltf.bufferViews[accessor.bufferView];
  if (!view) return null;
  const size = accessorComponentSize(accessor.componentType);
  const base = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const dv = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const out = new Uint32Array(accessor.count);
  for (let i = 0; i < accessor.count; i += 1) {
    if (accessor.componentType === 5125) out[i] = dv.getUint32(base + i * 4, true);
    else if (accessor.componentType === 5123) out[i] = dv.getUint16(base + i * 2, true);
    else out[i] = dv.getUint8(base + i);
  }
  void fallbackCount;
  return out;
}

function collectPrimitives(gltf, bin) {
  const positions = [];
  const normals = [];
  const indices = [];
  const hasNormal = [];
  const nodes = gltf.nodes || [];
  const scenes = gltf.scenes || [];
  const roots = scenes.length ? scenes[gltf.scene || 0].nodes || [] : nodes.map((_, i) => i);
  const visit = (nodeIndex, parentMatrix) => {
    const node = nodes[nodeIndex];
    if (!node) return;
    if (node.skin !== undefined) throw new Error("Skinned meshes are not supported by the atlas GLB viewer.");
    const world = mat4Mul(parentMatrix, mat4FromNode(node));
    if (node.mesh !== undefined && gltf.meshes && gltf.meshes[node.mesh]) {
      for (const primitive of gltf.meshes[node.mesh].primitives || []) {
        if ((primitive.mode !== undefined && primitive.mode !== 4) || !primitive.attributes) continue;
        if (primitive.extensions && (primitive.extensions.KHR_draco_mesh_compression || primitive.extensions.EXT_meshopt_compression)) {
          throw new Error("This .glb is compressed (Draco/meshopt). Re-export it uncompressed for the atlas viewer.");
        }
        if ((primitive.targets && primitive.targets.length) || primitive.attributes.JOINTS_0) {
          throw new Error("Morph targets and skinning are not supported by the atlas GLB viewer.");
        }
        const pos = readAccessor(gltf, bin, primitive.attributes.POSITION);
        if (!pos) continue;
        const nor = primitive.attributes.NORMAL !== undefined ? readAccessor(gltf, bin, primitive.attributes.NORMAL) : null;
        const count = pos.length / 3;
        const baseVertex = positions.length / 3;
        const worldPos = new Float32Array(pos.length);
        const worldNor = new Float32Array(pos.length);
        for (let i = 0; i < count; i += 1) {
          const p = transformPoint(world, [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]);
          worldPos[i * 3] = p[0];
          worldPos[i * 3 + 1] = p[1];
          worldPos[i * 3 + 2] = p[2];
          if (nor) {
            const n = normalize(transformNormal(world, [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]));
            worldNor[i * 3] = n[0];
            worldNor[i * 3 + 1] = n[1];
            worldNor[i * 3 + 2] = n[2];
          }
        }
        positions.push(...worldPos);
        if (nor) normals.push(...worldNor);
        else for (let i = 0; i < count * 3; i += 1) normals.push(0);
        for (let i = 0; i < count; i += 1) hasNormal.push(nor ? 1 : 0);
        if (primitive.indices !== undefined) {
          const idx = readIndices(gltf, bin, primitive.indices, count);
          for (const value of idx) indices.push(baseVertex + value);
        } else {
          for (let i = 0; i < count; i += 1) indices.push(baseVertex + i);
        }
      }
    }
    for (const child of node.children || []) visit(child, world);
  };
  for (const root of roots) visit(root, IDENTITY);
  if (!positions.length || !indices.length) throw new Error("No triangle geometry found in this .glb.");

  const posArray = new Float32Array(positions);
  const norArray = new Float32Array(normals);
  const normalFlags = new Uint8Array(hasNormal);
  // Face-normal fallback, per triangle, for primitives exported without NORMAL.
  let fallbackNormals = false;
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i];
    const ib = indices[i + 1];
    const ic = indices[i + 2];
    const a = ia * 3;
    const b = ib * 3;
    const c = ic * 3;
    const missingA = !normalFlags[ia];
    const missingB = !normalFlags[ib];
    const missingC = !normalFlags[ic];
    if (!missingA && !missingB && !missingC) continue;
    fallbackNormals = true;
    const e1 = [posArray[b] - posArray[a], posArray[b + 1] - posArray[a + 1], posArray[b + 2] - posArray[a + 2]];
    const e2 = [posArray[c] - posArray[a], posArray[c + 1] - posArray[a + 1], posArray[c + 2] - posArray[a + 2]];
    const n = normalize(cross(e1, e2));
    const targets = [];
    if (missingA) targets.push(a);
    if (missingB) targets.push(b);
    if (missingC) targets.push(c);
    for (const vi of targets) {
      norArray[vi] += n[0];
      norArray[vi + 1] += n[1];
      norArray[vi + 2] += n[2];
    }
  }
  if (fallbackNormals) {
    for (let i = 0; i < norArray.length; i += 3) {
      const n = normalize([norArray[i], norArray[i + 1], norArray[i + 2]]);
      norArray[i] = n[0];
      norArray[i + 1] = n[1];
      norArray[i + 2] = n[2];
    }
  }

  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < posArray.length; i += 3) {
    min = [Math.min(min[0], posArray[i]), Math.min(min[1], posArray[i + 1]), Math.min(min[2], posArray[i + 2])];
    max = [Math.max(max[0], posArray[i]), Math.max(max[1], posArray[i + 1]), Math.max(max[2], posArray[i + 2])];
  }
  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  const radius = Math.max(1e-4, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2);

  const wireEdges = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i];
    const b = indices[i + 1];
    const c = indices[i + 2];
    wireEdges.push(a, b, b, c, c, a);
  }

  return {
    positions: posArray,
    normals: norArray,
    indices: new Uint32Array(indices),
    wire: new Uint32Array(wireEdges),
    center,
    radius
  };
}

/* --- shaders -------------------------------------------------------------- */

const VS_SOLID = `
attribute vec3 aPosition;
attribute vec3 aNormal;
uniform mat4 uViewProj;
uniform vec3 uEye;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vNormal = normalize(aNormal);
  vec4 world = vec4(aPosition, 1.0);
  vView = normalize(uEye - world.xyz);
  gl_Position = uViewProj * world;
}
`;

const FS_SOLID = `
precision mediump float;
varying vec3 vNormal;
varying vec3 vView;
uniform vec3 uBase;
uniform vec3 uAccent;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vView);
  vec3 L1 = normalize(vec3(-0.55, 0.78, 0.62));
  vec3 L2 = normalize(vec3(0.35, -0.25, -0.58));
  float d1 = max(dot(N, L1), 0.0);
  float d2 = max(dot(N, L2), 0.0);
  float rim = pow(1.0 - abs(dot(N, V)), 2.2);
  vec3 col = uBase * (0.26 + 0.82 * d1 + 0.2 * d2) + uAccent * rim * 0.32;
  gl_FragColor = vec4(col, 1.0);
}
`;

const VS_WIRE = `
attribute vec3 aPosition;
uniform mat4 uViewProj;
void main() {
  gl_Position = uViewProj * vec4(aPosition, 1.0);
}
`;

const FS_WIRE = `
precision mediump float;
uniform vec4 uColor;
void main() {
  gl_FragColor = uColor;
}
`;

function makeProgram(gl, vsSource, fsSource, attribs) {
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(info || "GLB viewer shader error");
    }
    return shader;
  };
  const program = gl.createProgram();
  const vs = compile(gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl.FRAGMENT_SHADER, fsSource);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  attribs.forEach((name, index) => gl.bindAttribLocation(program, index, name));
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || "GLB viewer link error");
  }
  return program;
}

async function initGlbViewer(container, src, options = {}) {
  if (!container) throw new Error("Missing GLB slot.");
  const response = await fetch(src, { mode: "cors", credentials: "omit" });
  if (!response.ok) throw new Error(`GLB fetch failed (${response.status}).`);
  const buffer = await response.arrayBuffer();
  const { json, bin } = parseGlb(buffer);
  const geometry = collectPrimitives(json, bin);

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", "Orbitable 3D preview of the exported CAD model");
  canvas.setAttribute("role", "img");
  container.prepend(canvas);
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) {
    canvas.remove();
    throw new Error("WebGL is unavailable for the GLB viewer.");
  }
  const vertexCount = geometry.positions.length / 3;
  const uintExt = gl.getExtension("OES_element_index_uint");
  if (vertexCount > 65535 && !uintExt) {
    canvas.remove();
    throw new Error("This GLB needs 32-bit indices, but this browser does not expose OES_element_index_uint.");
  }
  const indexArray = vertexCount > 65535 ? geometry.indices : new Uint16Array(geometry.indices);
  const wireArray = vertexCount > 65535 ? geometry.wire : new Uint16Array(geometry.wire);
  const indexType = vertexCount > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;

  let solid = null;
  let wire = null;
  try {
    solid = makeProgram(gl, VS_SOLID, FS_SOLID, ["aPosition", "aNormal"]);
    wire = makeProgram(gl, VS_WIRE, FS_WIRE, ["aPosition"]);
  } catch (error) {
    canvas.remove();
    throw error;
  }

  const posBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geometry.positions, gl.STATIC_DRAW);
  const norBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, norBuf);
  gl.bufferData(gl.ARRAY_BUFFER, geometry.normals, gl.STATIC_DRAW);
  const idxBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indexArray, gl.STATIC_DRAW);
  const wireBuf = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, wireArray, gl.STATIC_DRAW);

  gl.bindAttribLocation(solid, 0, "aPosition");
  gl.bindAttribLocation(solid, 1, "aNormal");
  gl.bindAttribLocation(wire, 0, "aPosition");

  const accent = hexToRgb(options.accent || "#f0b97e");
  const base = [0.74, 0.63, 0.49];
  let yaw = -0.65;
  let pitch = 0.34;
  let distance = geometry.radius * 2.75;
  let targetDistance = distance;
  let dragging = null;
  let ready = false;
  let needsRender = true;
  let rafId = 0;

  const resize = () => {
    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      needsRender = true;
    }
  };

  const render = () => {
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);

    const eye = [
      geometry.center[0] + Math.sin(yaw) * Math.cos(pitch) * distance,
      geometry.center[1] + Math.sin(pitch) * distance,
      geometry.center[2] + Math.cos(yaw) * Math.cos(pitch) * distance
    ];
    const view = lookAt(eye, geometry.center, [0, 1, 0]);
    const proj = perspective(36 * DEG, w / h, Math.max(0.01, distance - geometry.radius * 2), distance + geometry.radius * 4);
    const viewProj = mat4Mul(proj, view);

    gl.useProgram(solid);
    gl.uniformMatrix4fv(gl.getUniformLocation(solid, "uViewProj"), false, new Float32Array(viewProj));
    gl.uniform3fv(gl.getUniformLocation(solid, "uEye"), eye);
    gl.uniform3fv(gl.getUniformLocation(solid, "uBase"), base);
    gl.uniform3fv(gl.getUniformLocation(solid, "uAccent"), accent);
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, norBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.drawElements(gl.TRIANGLES, indexArray.length, indexType, 0);

    gl.useProgram(wire);
    gl.uniformMatrix4fv(gl.getUniformLocation(wire, "uViewProj"), false, new Float32Array(viewProj));
    gl.uniform4fv(gl.getUniformLocation(wire, "uColor"), [0.96, 0.9, 0.78, 0.18]);
    gl.disableVertexAttribArray(1);
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireBuf);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.LINES, wireArray.length, indexType, 0);
    gl.disable(gl.BLEND);
    gl.enableVertexAttribArray(1);
  };

  const tick = () => {
    rafId = 0;
    if (Math.abs(targetDistance - distance) > 0.0005) {
      distance += (targetDistance - distance) * 0.16;
      needsRender = true;
    } else {
      distance = targetDistance;
    }
    if (needsRender && ready) {
      needsRender = false;
      render();
    }
    if (Math.abs(targetDistance - distance) > 0.0005 && !document.hidden) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const requestRender = () => {
    needsRender = true;
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const onDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    dragging = { id: event.pointerId, x: event.clientX, y: event.clientY };
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (e) {
      /* best effort */
    }
    event.preventDefault();
  };
  const onMove = (event) => {
    if (!dragging || event.pointerId !== dragging.id) return;
    const dx = event.clientX - dragging.x;
    const dy = event.clientY - dragging.y;
    yaw -= dx * 0.008;
    pitch = Math.max(-1.2, Math.min(1.25, pitch + dy * 0.006));
    dragging.x = event.clientX;
    dragging.y = event.clientY;
    requestRender();
  };
  const onUp = (event) => {
    if (dragging && event.pointerId === dragging.id) dragging = null;
  };
  const onWheel = (event) => {
    event.preventDefault();
    targetDistance = Math.max(geometry.radius * 1.5, Math.min(geometry.radius * 5.5, targetDistance * Math.exp(event.deltaY * 0.001)));
    requestRender();
  };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  let observer = null;
  if ("ResizeObserver" in window) {
    observer = new ResizeObserver(() => {
      resize();
      requestRender();
    });
    observer.observe(container);
  } else {
    window.addEventListener("resize", resize);
  }

  resize();
  ready = true;
  requestRender();
  container.classList.add("is-live");

  return {
    destroy: () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.remove();
    }
  };
}

window.AtlasGLBViewer = { initGlbViewer: initGlbViewer };
})();
