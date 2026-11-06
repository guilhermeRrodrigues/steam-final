import type { Input } from './Input';

/** Interface aberta no estado 'ui' (diálogo, totem, celular). Recebe a entrada a cada quadro. */
export interface UiPanel {
  update(dt: number, input: Input): void;
}
