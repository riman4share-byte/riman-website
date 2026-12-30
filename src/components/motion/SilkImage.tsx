import { useEffect, useRef, useState } from 'react';
import MotionBoundary from './MotionBoundary';

/**
 * OGL silk shader over a real photograph: the image ripples gently like
 * fabric under a fingertip, with a faint gold shimmer in the highlights.
 *
 * Fallback-first by design: the plain <img> renders immediately (LCP is
 * never blocked), and the WebGL canvas only fades in after it has loaded
 * lazily, the section is near the viewport, the device has a fine pointer,
 * and the visitor has not asked for reduced motion / data saving. Any
 * failure (no WebGL, texture error, context loss) leaves the photograph.
 * Rendering pauses off-screen and when the tab is hidden.
 */
interface SilkImageProps {
  src: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
  canvasClassName?: string;
}

const VERT = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform float uTime;
  uniform float uHover;
  uniform vec2 uPointer;
  uniform vec2 uRes;
  uniform vec2 uImgRes;
  varying vec2 vUv;

  vec2 coverUv(vec2 uv) {
    float canvasAspect = uRes.x / uRes.y;
    float imgAspect = uImgRes.x / uImgRes.y;
    vec2 scale = vec2(1.0);
    if (canvasAspect > imgAspect) {
      scale.y = imgAspect / canvasAspect;
    } else {
      scale.x = canvasAspect / imgAspect;
    }
    return (uv - 0.5) * scale + 0.5;
  }

  void main() {
    vec2 uv = coverUv(vUv);
    // Slow breathing wave, always present but barely-there.
    float breathe = sin(uv.y * 9.0 + uTime * 0.35) * 0.0016;
    uv.x += breathe;
    // Silk ripple radiating from the pointer.
    vec2 p = vUv - uPointer;
    p.x *= uRes.x / uRes.y;
    float dist = length(p);
    float ripple = sin(dist * 26.0 - uTime * 2.6) * exp(-dist * 3.4) * 0.011 * uHover;
    uv += normalize(p + 0.0001) * ripple;

    vec4 tex = texture2D(uTex, uv);
    // Gold shimmer where the ripple crest catches the light.
    float crest = smoothstep(0.006, 0.011, abs(ripple)) * uHover;
    tex.rgb += vec3(0.79, 0.66, 0.44) * crest * 0.16;
    gl_FragColor = tex;
  }
`;

function SilkImageInner({ src, alt = '', className = '', imgClassName = '', canvasClassName = '' }: SilkImageProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  const stateRef = useRef({ hover: 0, targetHover: 0, pointer: [0.5, 0.5] as [number, number] });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    if (typeof window.matchMedia !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;

    let disposed = false;
    let raf = 0;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      try {
        const { Renderer, Program, Mesh, Triangle, Texture } = await import('ogl');
        if (disposed) return;
        const renderer = new Renderer({ canvas, alpha: false, dpr: Math.min(window.devicePixelRatio, 1.5) });
        const gl = renderer.gl;
        const texture = new Texture(gl, { generateMipmaps: true });
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = src;
        await img.decode();
        if (disposed) return;
        texture.image = img;

        const program = new Program(gl, {
          vertex: VERT,
          fragment: FRAG,
          uniforms: {
            uTex: { value: texture },
            uTime: { value: 0 },
            uHover: { value: 0 },
            uPointer: { value: [0.5, 0.5] },
            uRes: { value: [1, 1] },
            uImgRes: { value: [img.naturalWidth || 1, img.naturalHeight || 1] },
          },
        });
        const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

        const resize = () => {
          const rect = wrap.getBoundingClientRect();
          renderer.setSize(Math.max(1, rect.width), Math.max(1, rect.height));
          program.uniforms.uRes.value = [rect.width, rect.height];
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(wrap);

        let visible = false;
        const io = new IntersectionObserver(
          (entries) => { visible = entries[0]?.isIntersecting ?? false; },
          { threshold: 0.05 },
        );
        io.observe(wrap);

        const onMove = (e: PointerEvent) => {
          const rect = wrap.getBoundingClientRect();
          stateRef.current.pointer = [
            (e.clientX - rect.left) / rect.width,
            1 - (e.clientY - rect.top) / rect.height,
          ];
          stateRef.current.targetHover = 1;
        };
        const onLeave = () => { stateRef.current.targetHover = 0; };
        wrap.addEventListener('pointermove', onMove);
        wrap.addEventListener('pointerleave', onLeave);

        const t0 = performance.now();
        const loop = () => {
          raf = requestAnimationFrame(loop);
          if (!visible || document.hidden) return;
          const s = stateRef.current;
          s.hover += (s.targetHover - s.hover) * 0.045; // slow silk settle
          program.uniforms.uHover.value = s.hover;
          program.uniforms.uPointer.value = s.pointer;
          program.uniforms.uTime.value = (performance.now() - t0) / 1000;
          renderer.render({ scene: mesh });
        };
        loop();
        setActive(true);

        cleanup = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          io.disconnect();
          wrap.removeEventListener('pointermove', onMove);
          wrap.removeEventListener('pointerleave', onLeave);
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        };
      } catch {
        // WebGL unavailable or texture failed: the <img> underneath stays.
        setActive(false);
      }
    };

    // Only pay for WebGL when the section approaches the viewport.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          io.disconnect();
          void start();
        }
      },
      { rootMargin: '400px' },
    );
    io.observe(wrap);

    return () => {
      disposed = true;
      io.disconnect();
      cleanup?.();
    };
  }, [src]);

  return (
    <div ref={wrapRef} className={`relative overflow-hidden ${className}`}>
      <img src={src} alt={alt} loading="lazy" className={imgClassName} />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full transition-opacity duration-[1200ms] ${active ? canvasClassName || 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

export default function SilkImage(props: SilkImageProps) {
  return (
    <MotionBoundary
      fallback={
        <div className={`relative overflow-hidden ${props.className ?? ''}`}>
          <img src={props.src} alt={props.alt ?? ''} loading="lazy" className={props.imgClassName} />
        </div>
      }
    >
      <SilkImageInner {...props} />
    </MotionBoundary>
  );
}
