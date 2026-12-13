(() => {
  const stage = document.querySelector('.stage');
  const canvas = stage.querySelector('.product-canvas');
  const controls = stage.querySelector('.rotation-controls');
  const pause = controls.querySelector('button');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const textures = globalThis.envyProductTextures;
  if (!textures) return;

  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
  if (!gl) return;

  const vertexSource = `
    attribute vec2 position;
    varying vec2 plane;
    void main() {
      plane = position;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;
  const fragmentSource = `
    precision mediump float;
    varying vec2 plane;
    uniform sampler2D photo;
    uniform vec2 angle;
    uniform vec4 projection;
    uniform vec3 bodyColor;
    uniform vec3 seamColor;

    vec3 rotateToSurface(vec3 normal) {
      float cy = cos(angle.x), sy = sin(angle.x);
      float cx = cos(angle.y), sx = sin(angle.y);
      vec3 yaw = vec3(cy * normal.x - sy * normal.z, normal.y, sy * normal.x + cy * normal.z);
      return vec3(yaw.x, cx * yaw.y + sx * yaw.z, cx * yaw.z - sx * yaw.y);
    }

    void main() {
      vec2 point = plane / vec2(0.86);
      float distanceToCenter = length(point);
      if (distanceToCenter > 1.0) discard;
      vec3 normal = vec3(point, sqrt(max(0.0, 1.0 - dot(point, point))));
      vec3 surface = rotateToSurface(normal);
      vec2 source = projection.xy + vec2(projection.z, -projection.w) * surface.xy;

      vec3 front = texture2D(photo, source).rgb;
      float grain = sin(surface.x * 272.0 + sin(surface.y * 155.0) * 2.0)
                  * sin(surface.y * 294.0 + surface.z * 67.0);
      float channel = min(abs(surface.x), abs(surface.y + 0.16 * sin(surface.z * 3.1416)));
      channel = min(channel, abs(surface.z + 0.37 * surface.y));
      float leather = smoothstep(0.010, 0.026, channel);
      vec3 mockLeather = mix(seamColor, bodyColor, leather) * (1.0 + grain * 0.13);
      vec3 finish = mix(mockLeather, front, smoothstep(0.34, 0.64, surface.z));

      vec3 light = normalize(vec3(-0.49, 0.67, 0.71));
      float key = max(dot(normal, light), 0.0);
      float rim = pow(1.0 - normal.z, 3.0) * max(normal.x * 0.68 + normal.y * 0.5, 0.0);
      float reflection = pow(max(dot(normal, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 28.0);
      vec3 color = finish * (0.50 + 0.64 * key)
                 + reflection * vec3(0.07, 0.055, 0.036) * leather
                 + rim * vec3(0.48, 0.22, 0.11);
      gl_FragColor = vec4(color, 1.0 - smoothstep(0.993, 1.0, distanceToCenter));
    }
  `;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  const program = gl.createProgram();
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
  } catch (error) {
    console.warn('ENVY 3D:', error);
    return;
  }

  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const attribute = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(attribute);
  gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
  const angle = gl.getUniformLocation(program, 'angle');
  const projection = gl.getUniformLocation(program, 'projection');
  const bodyColor = gl.getUniformLocation(program, 'bodyColor');
  const seamColor = gl.getUniformLocation(program, 'seamColor');

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  let ready = false;
  let version = 0;
  let contextLost = false;
  let inView = true;
  let spinning = !motion.matches;
  let frame = 0;
  let since = 0;
  let phase = 0;
  let yaw = -0.12;
  let pitch = 0.04;
  let pointer = null;

  function draw() {
    gl.uniform2f(angle, yaw, pitch);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function resize() {
    if (!ready) return;
    const size = Math.min(1150, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5)));
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
      gl.viewport(0, 0, size, size);
    }
    draw();
  }

  function tick(time) {
    frame = 0;
    if (since) phase += Math.min(time - since, 50) * 0.00055;
    since = time;
    yaw = 0.36 * Math.sin(phase) - 0.12;
    pitch = 0.04 + 0.06 * Math.sin(phase * 0.7);
    draw();
    frame = requestAnimationFrame(tick);
  }

  function updateMotion() {
    const play = ready && inView && spinning && !document.hidden;
    if (play && !frame) frame = requestAnimationFrame(tick);
    if (!play) {
      cancelAnimationFrame(frame);
      frame = 0;
      since = 0;
    }
    pause.textContent = spinning ? 'Metti in pausa' : 'Avvia rotazione';
  }

  function updateVisibility() {
    stage.classList.toggle('is-3d', ready);
    canvas.hidden = !ready;
    controls.hidden = !ready;
    resize();
    updateMotion();
  }

  const decoded = new Map();
  async function show(product) {
    const requested = ++version;
    const finish = product.hero;
    if (contextLost || !finish) return;
    let image = decoded.get(product.id);
    if (!image) {
      ready = false;
      updateVisibility();
      image = new Image();
      image.src = textures[product.id];
      try {
        await image.decode();
      } catch {
        return;
      }
      decoded.set(product.id, image);
    }
    if (requested !== version || contextLost) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    ready = gl.getError() === gl.NO_ERROR;
    if (ready) {
      gl.uniform4fv(projection, finish.projection);
      gl.uniform3fv(bodyColor, finish.body);
      gl.uniform3fv(seamColor, finish.seam);
      canvas.setAttribute('aria-label', 'Anteprima 3D del pallone ' + product.shortName);
      phase = 0;
      yaw = -0.12;
      pitch = 0.04;
    }
    updateVisibility();
  }

  globalThis.envyProductView = { show };
  show(envyCatalog.products[0]);

  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updateMotion();
  }).observe(stage);
  document.addEventListener('visibilitychange', updateMotion);
  motion.addEventListener('change', () => {
    if (motion.matches) spinning = false;
    updateMotion();
  });
  canvas.addEventListener('webglcontextlost', () => {
    contextLost = true;
    ready = false;
    updateVisibility();
  });

  pause.addEventListener('click', () => {
    spinning = !spinning;
    if (spinning) {
      phase = Math.asin(Math.max(-1, Math.min(1, (yaw + 0.12) / 0.36)));
    }
    updateMotion();
  });

  function rotate(dx, dy) {
    spinning = false;
    updateMotion();
    yaw = (yaw + dx) % (2 * Math.PI);
    pitch = Math.max(-0.8, Math.min(0.8, pitch + dy));
    draw();
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    rotate((event.clientX - pointer.x) * 0.008, (event.clientY - pointer.y) * 0.008);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = null; });
  canvas.addEventListener('keydown', event => {
    const step = {
      ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0],
      ArrowUp: [0, -0.16], ArrowDown: [0, 0.16]
    }[event.key];
    if (!step) return;
    event.preventDefault();
    rotate(...step);
  });
})();
