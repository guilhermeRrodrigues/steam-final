import type { Input } from '../core/Input';
import type { UiPanel } from '../core/UiPanel';
import type { DialogueNode, DialogueRunner } from '../systems/Dialogue';
import { escapeHtml } from './Hud';

const CHARS_PER_SECOND = 45;
const DIGITS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'];

/**
 * Caixa de diálogo na parte de baixo da tela.
 * Avançar: E, Espaço, Enter ou clique. Escolher: 1–9 ou clique na opção.
 */
export class DialogueBox implements UiPanel {
  private readonly root: HTMLElement;
  private readonly speakerEl: HTMLElement;
  private readonly textEl: HTMLElement;
  private readonly choicesEl: HTMLElement;
  private readonly hintEl: HTMLElement;
  private shown = 0;
  private fullText = '';
  private onClose: (() => void) | null = null;

  constructor(container: HTMLElement, private readonly runner: DialogueRunner) {
    this.root = document.createElement('div');
    this.root.className = 'dialogue';
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="dialogue-speaker"></div>
      <div class="dialogue-text"></div>
      <div class="dialogue-choices"></div>
      <div class="dialogue-hint"><kbd>E</kbd> continuar</div>`;
    container.appendChild(this.root);
    this.speakerEl = this.root.querySelector('.dialogue-speaker')!;
    this.textEl = this.root.querySelector('.dialogue-text')!;
    this.choicesEl = this.root.querySelector('.dialogue-choices')!;
    this.hintEl = this.root.querySelector('.dialogue-hint')!;
    this.root.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-choice]');
      if (btn) this.choose(Number(btn.dataset.choice));
      else this.advance();
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** Abre o diálogo. `onClose` é chamado quando ele termina. */
  open(id: string, onClose: () => void): boolean {
    const node = this.runner.start(id);
    if (!node) return false;
    this.onClose = onClose;
    this.root.hidden = false;
    this.show(node);
    return true;
  }

  update(dt: number, input: Input): void {
    if (!this.isOpen) return;
    if (this.shown < this.fullText.length) {
      this.shown = Math.min(this.fullText.length, this.shown + dt * CHARS_PER_SECOND);
      this.renderText();
    }
    if (input.wasPressed('KeyE') || input.wasPressed('Space') || input.wasPressed('Enter')) this.advance();
    DIGITS.forEach((code, i) => {
      if (input.wasPressed(code)) this.choose(i);
    });
  }

  private get typing(): boolean {
    return this.shown < this.fullText.length;
  }

  private advance(): void {
    if (this.typing) {
      this.shown = this.fullText.length;
      this.renderText();
      return;
    }
    if (this.runner.visibleChoices().length > 0) return; // precisa escolher
    this.show(this.runner.advance());
  }

  private choose(i: number): void {
    if (this.typing || i >= this.runner.visibleChoices().length) return;
    this.show(this.runner.choose(i));
  }

  private show(node: DialogueNode | null): void {
    if (!node) {
      this.close();
      return;
    }
    this.speakerEl.textContent = node.speaker;
    this.root.classList.toggle('thought', node.speaker === 'Dani');
    this.fullText = node.text;
    this.shown = 0;
    this.renderText();
  }

  private renderText(): void {
    this.textEl.textContent = this.fullText.slice(0, Math.floor(this.shown));
    const done = !this.typing;
    const choices = done ? this.runner.visibleChoices() : [];
    this.choicesEl.innerHTML = choices
      .map((c, i) => `<button data-choice="${i}"><kbd>${i + 1}</kbd> ${escapeHtml(c.text)}</button>`)
      .join('');
    this.hintEl.hidden = !done || choices.length > 0;
  }

  private close(): void {
    this.root.hidden = true;
    const cb = this.onClose;
    this.onClose = null;
    cb?.();
  }
}
