import { useRef, useState } from 'react';
// 3D parallax: layers shift at different depths with cursor (fine pointer only).
export default function ParallaxTilt({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState({ x: 0, y: 0 });
  const move = (e: React.PointerEvent) => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const r = ref.current?.getBoundingClientRect(); if (!r) return;
    setT({ x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * 2 });
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={() => setT({ x: 0, y: 0 })}
      className="relative w-full h-full overflow-hidden" style={{ perspective: '900px' }}>
      <img src={src} alt={alt} draggable={false}
        className="photo-enhance absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out will-change-transform"
        style={{ transform: `scale(1.12) translate(${-t.x * 14}px, ${-t.y * 10}px) rotateY(${t.x * 4}deg) rotateX(${-t.y * 3}deg)` }} />
      <span className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{ background: `radial-gradient(circle at ${50 + t.x * 30}% ${50 + t.y * 30}%, rgba(255,244,214,0.22), transparent 55%)` }} />
    </div>
  );
}
