"use client";

// Utilitários de movimento no estilo das interfaces fluidas da Apple:
// molas interrompíveis, projeção de momento e resistência elástica nas bordas.

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Mola criticamente amortecida (sem overshoot): o padrão para qualquer UI. */
export const SPRING = { type: "spring" as const, bounce: 0, duration: 0.4 };

/** Mola com um pouco de bounce: só quando o gesto do usuário trouxe momento. */
export const SPRING_MOMENTUM = { type: "spring" as const, bounce: 0.18, duration: 0.35 };

/** Onde o elemento pararia se continuasse com a velocidade do gesto (mesma função da Apple). */
export function project(velocity: number, decelerationRate = 0.998) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** Quanto mais além do limite, menos o elemento acompanha o dedo. */
export function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

/** Histórico curto de posições para medir a velocidade no momento em que o dedo solta. */
export class VelocityTracker {
  private samples: { x: number; t: number }[] = [];

  add(x: number, t = performance.now()) {
    this.samples.push({ x, t });
    const cutoff = t - 100;
    while (this.samples.length > 2 && this.samples[0].t < cutoff) this.samples.shift();
  }

  /** px/s */
  velocity() {
    if (this.samples.length < 2) return 0;
    const a = this.samples[0];
    const b = this.samples[this.samples.length - 1];
    const dt = b.t - a.t;
    return dt > 0 ? ((b.x - a.x) / dt) * 1000 : 0;
  }

  reset() {
    this.samples = [];
  }
}
