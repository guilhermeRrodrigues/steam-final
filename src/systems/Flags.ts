export type FlagValue = boolean | number | string;

const COND = /^(!)?\s*([\w.]+)\s*(?:(>=|<=|==|!=|>|<)\s*(\S+))?$/;

/**
 * Flags guardam todo o progresso do jogo (ex.: `has_digital_id`, `signatures`).
 *
 * Condições em texto (usadas nos JSONs):
 * - `"flag"`: a flag é verdadeira (não vazia, diferente de 0/false)
 * - `"!flag"`: a flag é falsa ou não existe
 * - `"flag>=3"`: comparação numérica (`>=`, `<=`, `>`, `<`, `==`, `!=`)
 */
export class Flags {
  private data: Record<string, FlagValue> = {};
  private readonly listeners: Array<(key: string, value: FlagValue | undefined) => void> = [];

  get(key: string): FlagValue | undefined {
    return this.data[key];
  }

  num(key: string): number {
    const v = this.data[key];
    return typeof v === 'number' ? v : v ? 1 : 0;
  }

  /** A flag existe e é "verdadeira"? */
  has(key: string): boolean {
    const v = this.data[key];
    return v !== undefined && v !== false && v !== 0 && v !== '';
  }

  set(key: string, value: FlagValue = true): void {
    if (this.data[key] === value) return;
    this.data[key] = value;
    this.emit(key, value);
  }

  /** Soma `n` a uma flag numérica. */
  add(key: string, n = 1): number {
    const v = this.num(key) + n;
    this.set(key, v);
    return v;
  }

  /** Aplica várias flags de uma vez (ex.: `{ "talked_cida": true, "patience": -1 }`). Números com `+`/`-` em string somam. */
  apply(changes: Record<string, FlagValue> | undefined): void {
    if (!changes) return;
    for (const [k, v] of Object.entries(changes)) {
      if (typeof v === 'string' && /^[+-]\d+(\.\d+)?$/.test(v)) this.add(k, Number(v));
      else this.set(k, v);
    }
  }

  /** Avalia uma condição ou uma lista de condições (todas precisam ser verdadeiras). */
  check(cond: string | string[] | undefined): boolean {
    if (cond === undefined) return true;
    if (Array.isArray(cond)) return cond.every((c) => this.check(c));
    const m = COND.exec(cond.trim());
    if (!m) {
      console.warn(`Condição inválida: "${cond}"`);
      return false;
    }
    const [, not, key, op, raw] = m;
    let result: boolean;
    if (!op) {
      result = this.has(key);
    } else {
      const a = this.num(key);
      const b = Number(raw);
      result =
        op === '>=' ? a >= b : op === '<=' ? a <= b : op === '>' ? a > b : op === '<' ? a < b : op === '==' ? a === b : a !== b;
    }
    return not ? !result : result;
  }

  onChange(fn: (key: string, value: FlagValue | undefined) => void): void {
    this.listeners.push(fn);
  }

  toJSON(): Record<string, FlagValue> {
    return { ...this.data };
  }

  /** Substitui todas as flags (ao carregar um jogo salvo ou começar um novo). */
  load(data: Record<string, FlagValue>): void {
    this.data = { ...data };
    this.emit('*', undefined);
  }

  private emit(key: string, value: FlagValue | undefined): void {
    this.listeners.forEach((fn) => fn(key, value));
  }
}
