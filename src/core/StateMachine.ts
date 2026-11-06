export interface StateHandlers<S extends string> {
  enter?: (from: S) => void;
  exit?: (to: S) => void;
}

/** Máquina de estados simples com callbacks de entrada e saída. */
export class StateMachine<S extends string> {
  private current: S;
  private readonly handlers = new Map<S, StateHandlers<S>>();
  private readonly listeners: Array<(to: S, from: S) => void> = [];

  constructor(initial: S) {
    this.current = initial;
  }

  get state(): S {
    return this.current;
  }

  is(...states: S[]): boolean {
    return states.includes(this.current);
  }

  on(state: S, handlers: StateHandlers<S>): this {
    this.handlers.set(state, handlers);
    return this;
  }

  onChange(fn: (to: S, from: S) => void): void {
    this.listeners.push(fn);
  }

  change(to: S): void {
    const from = this.current;
    if (from === to) return;
    this.handlers.get(from)?.exit?.(to);
    this.current = to;
    this.handlers.get(to)?.enter?.(from);
    this.listeners.forEach((fn) => fn(to, from));
  }

  /** Executa `enter` do estado inicial (útil após registrar os handlers). */
  start(): void {
    this.handlers.get(this.current)?.enter?.(this.current);
  }
}
