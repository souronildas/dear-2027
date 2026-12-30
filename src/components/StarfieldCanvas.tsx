import { useEffect, useRef } from 'react';

interface Fleck {
  x: number;
  y: number;
  r: number;
  alpha: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  driftY: number;
  color: string;
}

interface StarfieldCanvasProps {
  mode?: 'paper' | 'twilight';
  className?: string;
}

const PAPER_COLORS = ['rgba(201,154,73,', 'rgba(194,115,100,', 'rgba(111,145,168,', 'rgba(157,145,181,'];
const TWILIGHT_COLORS = ['rgba(230,199,122,', 'rgba(246,240,231,'];

export function StarfieldCanvas({ mode = 'paper', className = '' }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let flecks: Fleck[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const palette = mode === 'paper' ? PAPER_COLORS : TWILIGHT_COLORS;
      const count = mode === 'paper' ? (width < 640 ? 22 : 34) : width < 640 ? 70 : 120;

      flecks = Array.from({ length: count }, () => {
        const baseAlpha = mode === 'paper' ? 0.14 + Math.random() * 0.2 : 0.3 + Math.random() * 0.55;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: mode === 'paper' ? 1.5 + Math.random() * 2.5 : 0.7 + Math.random() * 1.4,
          alpha: baseAlpha,
          baseAlpha,
          speed: 0.4 + Math.random() * 0.9,
          phase: Math.random() * Math.PI * 2,
          driftY: mode === 'paper' ? 0.06 + Math.random() * 0.12 : 0.04 + Math.random() * 0.1,
          color: palette[Math.floor(Math.random() * palette.length)],
        };
      });
    };

    const draw = (now: number) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      ctx.clearRect(0, 0, width, height);

      for (const f of flecks) {
        if (!reducedMotion) {
          f.alpha = f.baseAlpha * (0.65 + 0.35 * Math.sin(now * 0.001 * f.speed + f.phase));
          f.y -= f.driftY;
          if (f.y < -8) {
            f.y = height + 8;
            f.x = Math.random() * width;
          }
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `${f.color}${f.alpha.toFixed(3)})`;
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    resize();
    draw(0);
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [mode]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 ${className}`}
    />
  );
}
