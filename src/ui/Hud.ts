import type { QuestDef } from '../systems/Quests';

/** HUD: objetivo, relógio, energia, mira, prompt de interação e avisos rápidos (toasts). */
export class Hud {
  readonly root: HTMLElement;
  private readonly prompt: HTMLElement;
  private readonly toasts: HTMLElement;
  private readonly questTitle: HTMLElement;
  private readonly questText: HTMLElement;
  private readonly clock: HTMLElement;
  private readonly energyFill: HTMLElement;
  private readonly energyBox: HTMLElement;
  private readonly vignette: HTMLElement;
  private last = { quest: '', clock: '', energy: -1 };

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="vignette"></div>
      <div class="quest-panel">
        <div class="quest-label">Objetivo</div>
        <div class="quest-title"></div>
        <div class="quest-text"></div>
      </div>
      <div class="clock"></div>
      <div class="energy">
        <div class="energy-label">Energia</div>
        <div class="energy-bar"><div class="energy-fill"></div></div>
      </div>
      <div class="crosshair"></div>
      <div class="prompt" hidden></div>
      <div class="toasts"></div>`;
    container.appendChild(this.root);
    const q = <T extends HTMLElement>(sel: string) => this.root.querySelector<T>(sel)!;
    this.prompt = q('.prompt');
    this.toasts = q('.toasts');
    this.questTitle = q('.quest-title');
    this.questText = q('.quest-text');
    this.clock = q('.clock');
    this.energyFill = q('.energy-fill');
    this.energyBox = q('.energy');
    this.vignette = q('.vignette');
  }

  /** Modo interface: esconde mira e prompt, mantém objetivo/relógio/energia. */
  setUiMode(on: boolean): void {
    this.root.classList.toggle('ui-mode', on);
  }

  setQuest(quest: QuestDef | null): void {
    const key = quest?.id ?? '';
    if (key === this.last.quest) return;
    this.last.quest = key;
    this.questTitle.textContent = quest?.title ?? 'Explorar';
    this.questText.textContent = quest?.objective ?? 'Explore Nova Aurora.';
    this.root.querySelector('.quest-panel')!.classList.remove('flash');
    void (this.root.querySelector('.quest-panel') as HTMLElement).offsetWidth; // reinicia a animação
    this.root.querySelector('.quest-panel')!.classList.add('flash');
  }

  setClock(text: string): void {
    if (text === this.last.clock) return;
    this.last.clock = text;
    this.clock.textContent = text;
  }

  /** @param energy 0–100 */
  setEnergy(energy: number): void {
    const e = Math.round(energy * 2) / 2;
    if (e === this.last.energy) return;
    this.last.energy = e;
    this.energyFill.style.width = `${e}%`;
    // Verde → amarelo → vermelho
    const hue = Math.max(0, Math.min(120, (e / 100) * 160 - 10));
    this.energyFill.style.background = `hsl(${hue} 70% 48%)`;
    this.energyBox.classList.toggle('critical', e < 15);
    // Borda escura nas laterais quando cansado
    this.vignette.style.opacity = String(e >= 40 ? 0 : (1 - e / 40) * 0.85);
  }

  setVisible(visible: boolean): void {
    this.root.hidden = !visible;
  }

  /** Mostra "[E] texto" abaixo da mira; `null` esconde. */
  setPrompt(text: string | null): void {
    if (text === null) {
      this.prompt.hidden = true;
      return;
    }
    this.prompt.hidden = false;
    this.prompt.innerHTML = `<kbd>E</kbd> ${escapeHtml(text)}`;
  }

  /** Aviso temporário no topo da tela. */
  toast(text: string, ms = 3500): void {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    this.toasts.appendChild(el);
    setTimeout(() => el.classList.add('out'), ms);
    setTimeout(() => el.remove(), ms + 500);
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
