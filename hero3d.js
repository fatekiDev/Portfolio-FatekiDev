// Fondo 3D del hero: un campo de partículas que ondula como el mar de Chiloé
// y reacciona al cursor. Hecho con Three.js y un shader propio.
import * as THREE from 'three';

const canvas = document.getElementById('heroCanvas');
const hero = document.getElementById('inicio');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch {
  canvas.remove(); // sin WebGL: el sitio sigue funcionando sin el fondo
}

if (renderer) {
  const isMobile = window.innerWidth < 680;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 2.6, 8);
  camera.lookAt(0, 0, 0);

  // Rejilla de partículas
  const COLS = isMobile ? 90 : 170;
  const ROWS = isMobile ? 45 : 80;
  const W = 26, D = 13;
  const positions = new Float32Array(COLS * ROWS * 3);
  let i = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      positions[i++] = (c / (COLS - 1) - 0.5) * W;
      positions[i++] = 0;
      positions[i++] = (r / (ROWS - 1) - 0.5) * D;
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uPixel: { value: renderer.getPixelRatio() },
    uColorA: { value: new THREE.Color('#22d3ee') },
    uColorB: { value: new THREE.Color('#818cf8') },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uPixel;
      varying float vHeight;
      varying float vFade;
      void main() {
        vec3 p = position;
        float t = uTime * 0.6;
        float h = sin(p.x * 0.45 + t) * 0.35
                + sin(p.z * 0.7 + t * 1.3) * 0.25
                + sin((p.x + p.z) * 0.25 - t * 0.8) * 0.4;
        // onda que sale desde el cursor
        float d = distance(p.xz, uMouse);
        h += sin(d * 2.2 - uTime * 3.0) * 0.35 * exp(-d * 0.35);
        p.y = h;
        vHeight = h;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (4.5 + h * 2.0) * uPixel * (11.0 / -mv.z);
        vFade = smoothstep(13.0, 4.0, abs(p.x)) * smoothstep(6.5, 1.0, abs(p.z));
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying float vHeight;
      varying float vFade;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        float soft = smoothstep(0.5, 0.0, r);
        vec3 col = mix(uColorB, uColorA, smoothstep(-0.6, 0.8, vHeight));
        gl_FragColor = vec4(col * 1.3, soft * vFade);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.position.y = -0.8;
  scene.add(points);

  // Tamaño
  // (el canvas ocupa todo el ancho de la ventana, no solo el del contenedor)
  let render = () => {};
  const resize = () => {
    const w = document.documentElement.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (reduceMotion) render(); // setSize borra el lienzo: redibuja el cuadro fijo
  };
  resize();
  window.addEventListener('resize', resize);

  // Cursor → punto sobre el plano (aprox.) y leve parallax de cámara
  const target = new THREE.Vector2(0, 0);
  const cam = { x: 0, y: 0 };
  window.addEventListener('pointermove', e => {
    const nx = e.clientX / window.innerWidth - 0.5;
    const ny = e.clientY / window.innerHeight - 0.5;
    target.set(nx * W * 0.8, ny * D * 0.9);
    cam.x = nx * 1.2;
    cam.y = -ny * 0.6;
  }, { passive: true });

  // Solo anima cuando el hero se ve
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);

  const clock = new THREE.Clock();
  render = () => {
    uniforms.uTime.value = clock.getElapsedTime();
    uniforms.uMouse.value.lerp(target, 0.05);
    camera.position.x += (cam.x - camera.position.x) * 0.04;
    camera.position.y += (2.6 + cam.y - camera.position.y) * 0.04;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };

  if (reduceMotion) {
    uniforms.uMouse.value.set(0, 0);
    render();
  } else {
    renderer.setAnimationLoop(() => { if (visible && !document.hidden) render(); });
  }
  canvas.classList.add('ready');
}
