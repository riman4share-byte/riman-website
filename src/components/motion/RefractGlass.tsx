import { useEffect, useRef, useState } from 'react';
import MotionBoundary from './MotionBoundary';

/**
 * Fluted fitting-room glass over a gown photograph (OGL shader).
 * The dress sits behind vertical glass ribs; wherever the visitor's
 * finger or cursor passes, the glass clears and the gown shows sharp.
 * Fallback-first: plain photo renders immediately, canvas fades in only
 * after texture load; reduced-motion / save-data / no-WebGL keep the photo.
 * Rendering pauses off-screen and when the tab is hidden.
 */
const VERT = `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }
`;
const FRAG = `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uPointer;
  uniform float uActive;
  uniform vec2 uRes;
  uniform vec2 uImgRes;
  varying vec2 vUv;
  vec2 coverUv(vec2 uv) {
    float ca = uRes.x / uRes.y;
    float ia = uImgRes.x / uImgRes.y;
    vec2 s = vec2(1.0);
    if (ca > ia) s.y = ia / ca; else s.x = ca / ia;
    return (uv - 0.5) * s + 0.5;
  }
  void main() {
    vec2 uv = coverUv(vUv);
    // Fluted glass: vertical ribs bend the image sideways.
    float ribs = 42.0;
    float rib = sin(vUv.x * ribs * 6.2831);
    vec2 glassUv = uv;
    glassUv.x += rib * 0.008;
    // Frosted blur by sampling neighbours along the rib direction.
    vec3 col = texture2D(uTex, glassUv).rgb * 0.4;
    col += texture2D(uTex, glassUv + vec2(0.006, 0.0)).rgb * 0.2;
    col += texture2D(uTex, glassUv - vec2(0.006, 0.0)).rgb * 0.2;
    col += texture2D(uTex, glassUv + vec2(0.0, 0.004)).rgb * 0.1;
    col += texture2D(uTex, glassUv - vec2(0.0, 0.004)).rgb * 0.1;
    // Rib highlight: a soft vertical sheen on each glass ridge.
    col += (0.5 + 0.5 * rib) * 0.05;
    col = mix(col, col * vec3(1.02, 1.0, 0.96), 0.6);
    // Clear window following the pointer.
    vec2 p = vUv - uPointer;
    p.x *= uRes.x / uRes.y;
    float d = length(p);
    float clear = smoothstep(0.34, 0.12, d) * uActive;
    vec3 sharp = texture2D(uTex, uv).rgb;
    col = mix(col, sharp, clear);
    // Gold rim around the clear window.
    float rim = smoothstep(0.035, 0.0, abs(d - 0.30)) * uActive;
    col += rim * vec3(0.14, 0.10, 0.04);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export default function RefractGlass({ src, alt }: { src: string; alt: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const pointer = useRef({ x: 0.5, y: 0.5, active: 0, target: 0 });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    let raf = 0;
    let disposed = false;
    let renderer: { gl: WebGLRenderingContext } | null = null;

    const start = async () => {
      try {
        const { Renderer, Program, Mesh, Triangle, Texture } = await import('ogl');
        if (disposed) return;
        const r = new Renderer({ canvas, dpr: Math.min(window.devicePixelRatio || 1, 1.75), alpha: false });
        renderer = r as unknown as { gl: WebGLRenderingContext };
        const gl = r.gl;
        const texture = new Texture(gl, { generateMipmaps: true });
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const program = new Program(gl, {
          vertex: VERT,
          fragment: FRAG,
          uniforms: {
            uTex: { value: texture },
            uPointer: { value: [0.5, 0.5] },
            uActive: { value: 0 },
            uRes: { value: [1, 1] },
            uImgRes: { value: [1, 1] },
          },
        });
        const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });
        const resize = () => {
          const rect = wrap.getBoundingClientRect();
          r.setSize(Math.max(1, rect.width), Math.max(1, rect.height));
          program.uniforms.uRes.value = [rect.width, rect.height];
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(wrap);
        img.onload = () => {
          if (disposed) return;
          texture.image = img;
          program.uniforms.uImgRes.value = [img.naturalWidth, img.naturalHeight];
          setLive(true);
        };
        img.onerror = () => {};
        img.src = src;
        let inView = true;
        const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { threshold: 0.05 });
        io.observe(wrap);
        const loop = () => {
          raf = requestAnimationFrame(loop);
          if (!inView || document.hidden || !texture.image) return;
          const p = pointer.current;
          p.active += (p.target - p.active) * 0.08;
          program.uniforms.uPointer.value = [p.x, p.y];
          program.uniforms.uActive.value = p.active;
          r.render({ scene: mesh });
        };
        loop();
        return () => { ro.disconnect(); io.disconnect(); };
      } catch {
        return undefined;
      }
    };
    let cleanup: (() => void) | undefined;
    // Start only when near viewport.
    const ioStart = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          ioStart.disconnect();
          start().then((c) => { cleanup = c; });
        }
      },
      { rootMargin: '400px' },
    );
    ioStart.observe(wrap);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ioStart.disconnect();
      cleanup?.();
      const ext = renderer?.gl.getExtension('WEBGL_lose_context');
      ext?.loseContext();
    };
  }, [src]);

  const onMove = (e: React.PointerEvent) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointer.current.x = (e.clientX - rect.left) / rect.width;
    pointer.current.y = 1 - (e.clientY - rect.top) / rect.height;
    pointer.current.target = 1;
  };

  return (
    <MotionBoundary fallback={<img src={src} alt={alt} className="photo-enhance block w-full h-full object-cover" loading="lazy" />}>
      <div
        ref={wrapRef}
        className="relative h-full w-full overflow-hidden touch-pan-y"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => { pointer.current.target = 0; }}
      >
        <img src={src} alt={alt} className="photo-enhance absolute inset-0 h-full w-full object-cover" loading="lazy" decoding="async" />
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${live ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    </MotionBoundary>
  );
}
