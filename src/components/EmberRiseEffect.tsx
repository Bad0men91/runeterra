import React, { useEffect, useRef } from 'react';

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  maxLife: number;
  life: number;
  color: string;
  wobbleSpeed: number;
  wobbleDistance: number;
  wobbleOffset: number;
}

interface EmberRiseEffectProps {
  active: boolean;
  onComplete?: () => void;
  durationMs?: number;
  className?: string;
  dishName?: string;
}

export const EmberRiseEffect: React.FC<EmberRiseEffectProps> = ({
  active,
  onComplete,
  durationMs = 3200,
  className = '',
  dishName,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas dimensions to match display size
    const updateDimensions = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * (window.devicePixelRatio || 1);
      canvas.height = rect.height * (window.devicePixelRatio || 1);
      ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
    };

    updateDimensions();

    const rect = canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;

    // Vibrant hearth ember color palette
    const colors = [
      '#ffcc00', // Gold spark
      '#ff9900', // Bright ember orange
      '#ff6600', // Deep flame orange
      '#ff3300', // Molten red
      '#ffeedd', // White-hot core
      '#f59e0b', // Amber
    ];

    const particles: EmberParticle[] = [];
    const particleCount = 75;

    // Initialize particles clustered near bottom center (the cooking vessel)
    for (let i = 0; i < particleCount; i++) {
      const startX = width * 0.5 + (Math.random() - 0.5) * (width * 0.45);
      const startY = height * 0.95 + Math.random() * (height * 0.1);
      const maxLife = 60 + Math.random() * 80;

      particles.push({
        x: startX,
        y: startY,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -(1.8 + Math.random() * 3.2), // Rising velocity
        size: 2.2 + Math.random() * 4.5,
        alpha: 0.9 + Math.random() * 0.1,
        maxLife,
        life: Math.random() * -30, // Staggered spawn
        color: colors[Math.floor(Math.random() * colors.length)],
        wobbleSpeed: 0.04 + Math.random() * 0.08,
        wobbleDistance: 0.8 + Math.random() * 2.2,
        wobbleOffset: Math.random() * Math.PI * 2,
      });
    }

    const startTime = performance.now();

    const render = (time: number) => {
      const elapsed = time - startTime;
      const progress = elapsed / durationMs;

      ctx.clearRect(0, 0, width, height);

      // Ambient warm hearth glow at the bottom
      const glowGrad = ctx.createRadialGradient(
        width / 2, height, 10,
        width / 2, height * 0.7, width * 0.6
      );
      glowGrad.addColorStop(0, `rgba(245, 158, 11, ${Math.max(0, 0.35 * (1 - progress))})`);
      glowGrad.addColorStop(0.5, `rgba(220, 38, 38, ${Math.max(0, 0.18 * (1 - progress))})`);
      glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, width, height);

      // Draw and update each rising ember
      particles.forEach((p) => {
        p.life += 1;
        if (p.life < 0) return; // not spawned yet

        // Upward movement with turbulent drift
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.life * p.wobbleSpeed + p.wobbleOffset) * p.wobbleDistance;
        p.vy *= 0.992; // slight drag

        // Fade out as it rises near top or life expires
        const lifeProgress = p.life / p.maxLife;
        const currentAlpha = Math.max(0, (1 - lifeProgress) * (1 - progress * 0.7));
        const currentSize = Math.max(0.8, p.size * (1 - lifeProgress * 0.5));

        if (currentAlpha <= 0 || p.y < -20) return;

        // Draw glowing ember
        ctx.save();
        ctx.globalAlpha = currentAlpha;

        // Outer glow
        ctx.beginPath();
        ctx.arc(p.x, p.y, currentSize * 2.4, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = currentAlpha * 0.3;
        ctx.fill();

        // Inner core
        ctx.beginPath();
        ctx.arc(p.x, p.y, currentSize, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = currentAlpha;
        ctx.fill();

        ctx.restore();
      });

      if (elapsed < durationMs) {
        animFrameRef.current = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, width, height);
        if (onComplete) onComplete();
      }
    };

    animFrameRef.current = requestAnimationFrame(render);

    const timer = setTimeout(() => {
      if (onComplete) onComplete();
    }, durationMs + 100);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      clearTimeout(timer);
    };
  }, [active, durationMs, onComplete]);

  if (!active) return null;

  return (
    <div className={`pointer-events-none absolute inset-0 z-40 overflow-hidden rounded-xl ${className}`}>
      {/* Particle Canvas */}
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Floating Hearth Banner */}
      <div className="absolute inset-x-0 bottom-8 flex flex-col items-center justify-center animate-bounce">
        <div className="px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-600 via-orange-500 to-amber-500 text-white font-display font-bold text-xs shadow-2xl border border-amber-300/80 flex items-center gap-2 tracking-wide drop-shadow-md">
          <span className="text-sm">🔥</span>
          <span>Ember-Rise: Cooking Mastered!</span>
          {dishName && <span className="text-amber-100 font-serif italic text-[11px]">&bull; {dishName}</span>}
          <span className="text-sm">✨</span>
        </div>
      </div>
    </div>
  );
};
