import type { Flags } from './Flags';

/** Definição de missão (vem de `src/data/quests.json`). */
export interface QuestDef {
  id: string;
  title: string;
  /** Texto do objetivo exibido no HUD. */
  objective: string;
  /** Condições para a missão aparecer (todas). */
  requires?: string[];
  /** Condição que conclui a missão. */
  completeWhen: string;
}

export type QuestStatus = 'locked' | 'active' | 'done';
export type QuestEvent = { type: 'started' | 'completed'; quest: QuestDef };

/**
 * Missões são derivadas das flags: não guardam estado próprio.
 * Assim, salvar as flags é suficiente para salvar o progresso.
 */
export class Quests {
  private status = new Map<string, QuestStatus>();
  private readonly listeners: Array<(e: QuestEvent) => void> = [];
  private silent = false;

  constructor(readonly defs: QuestDef[], private readonly flags: Flags) {
    this.refresh(true);
    flags.onChange((key) => this.refresh(key === '*'));
  }

  statusOf(id: string): QuestStatus {
    return this.status.get(id) ?? 'locked';
  }

  /** Missões ativas, na ordem do JSON. */
  active(): QuestDef[] {
    return this.defs.filter((q) => this.status.get(q.id) === 'active');
  }

  /** Missão principal atual (a primeira ativa). */
  current(): QuestDef | null {
    return this.active()[0] ?? null;
  }

  onEvent(fn: (e: QuestEvent) => void): void {
    this.listeners.push(fn);
  }

  /** Recalcula os status; `quiet` evita avisos (ex.: ao carregar um save). */
  private refresh(quiet = false): void {
    if (this.silent) return;
    this.silent = true;
    const events: QuestEvent[] = [];
    for (const q of this.defs) {
      const before = this.status.get(q.id) ?? 'locked';
      const after: QuestStatus = this.flags.check(q.completeWhen)
        ? 'done'
        : this.flags.check(q.requires)
          ? 'active'
          : 'locked';
      this.status.set(q.id, after);
      if (before !== after && !quiet) {
        if (after === 'done') events.push({ type: 'completed', quest: q });
        else if (after === 'active') events.push({ type: 'started', quest: q });
      }
    }
    this.silent = false;
    events.forEach((e) => this.listeners.forEach((fn) => fn(e)));
  }
}
