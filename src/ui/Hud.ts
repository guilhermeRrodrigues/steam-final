/** HUD: mira, prompt de interação e avisos rápidos (toasts). */
export class Hud {
  readonly root: HTMLElement;
  private readonly prompt: HTMLElement;
  private readonly toasts: HTMLElement;

  constructor(container: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="crosshair"></div>
      <div class="prompt" hidden></div>
      <div class="toasts"></div>`;
    container.appendChild(this.root);
    this.prompt = this.root.querySelector('.prompt')!;
    this.toasts = this.root.querySelector('.toasts')!;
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
