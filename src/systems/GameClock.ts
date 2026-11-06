/** Relógio do jogo: 1 segundo real = 1 minuto no jogo. */
export const START_MINUTES = 8 * 60; // 08:00

export class GameClock {
  /** Minutos desde 00:00 do dia 1. */
  minutes = START_MINUTES;
  /** Minutos de jogo por segundo real. */
  speed = 1;

  update(dt: number): void {
    this.minutes += dt * this.speed;
  }

  get day(): number {
    return Math.floor(this.minutes / 1440) + 1;
  }

  /** Hora do dia em minutos (0–1439). */
  get timeOfDay(): number {
    return Math.floor(this.minutes) % 1440;
  }

  format(): string {
    const t = this.timeOfDay;
    const hh = String(Math.floor(t / 60)).padStart(2, '0');
    const mm = String(t % 60).padStart(2, '0');
    return `Dia ${this.day} · ${hh}:${mm}`;
  }
}
