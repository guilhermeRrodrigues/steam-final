import type { FlagValue, Flags } from './Flags';

export interface DialogueChoice {
  text: string;
  /** Próximo nó; se ausente, o diálogo termina. */
  next?: string;
  /** Flags aplicadas ao escolher. */
  set?: Record<string, FlagValue>;
  /** Condição para a opção aparecer. */
  if?: string | string[];
}

export interface DialogueNode {
  speaker: string;
  text: string;
  next?: string;
  choices?: DialogueChoice[];
  /** Flags aplicadas ao exibir este nó. */
  set?: Record<string, FlagValue>;
}

export interface DialogueDef {
  start: string;
  nodes: Record<string, DialogueNode>;
}

/** Escolha de diálogo condicional, usada para NPCs com falas que mudam com o progresso. */
export interface DialogueOption {
  id: string;
  if?: string | string[];
}

/** Percorre um diálogo, aplicando flags. Não sabe nada de interface. */
export class DialogueRunner {
  private def: DialogueDef | null = null;
  node: DialogueNode | null = null;

  constructor(private readonly data: Record<string, DialogueDef>, private readonly flags: Flags) {}

  /** Retorna o id do primeiro diálogo cuja condição é verdadeira. */
  pick(options: DialogueOption[]): string | null {
    return options.find((o) => this.flags.check(o.if))?.id ?? null;
  }

  start(id: string): DialogueNode | null {
    this.def = this.data[id] ?? null;
    if (!this.def) {
      console.warn(`Diálogo não encontrado: ${id}`);
      return null;
    }
    return this.goto(this.def.start);
  }

  /** Opções visíveis no nó atual. */
  visibleChoices(): DialogueChoice[] {
    return (this.node?.choices ?? []).filter((c) => this.flags.check(c.if));
  }

  /** Avança um nó sem escolhas. */
  advance(): DialogueNode | null {
    return this.goto(this.node?.next);
  }

  choose(index: number): DialogueNode | null {
    const choice = this.visibleChoices()[index];
    if (!choice) return this.node;
    this.flags.apply(choice.set);
    return this.goto(choice.next);
  }

  private goto(id: string | undefined): DialogueNode | null {
    this.node = id && this.def ? (this.def.nodes[id] ?? null) : null;
    if (id && !this.node) console.warn(`Nó de diálogo não encontrado: ${id}`);
    if (this.node) this.flags.apply(this.node.set);
    return this.node;
  }
}
