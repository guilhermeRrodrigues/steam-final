const CONTROLS_HTML = `
  <table class="controls">
    <tr><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></td><td>Andar</td></tr>
    <tr><td>Mouse</td><td>Olhar</td></tr>
    <tr><td><kbd>Shift</kbd></td><td>Correr (gasta energia)</td></tr>
    <tr><td><kbd>E</kbd></td><td>Interagir / continuar diálogo</td></tr>
    <tr><td><kbd>1</kbd>–<kbd>9</kbd></td><td>Escolher resposta</td></tr>
    <tr><td><kbd>Esc</kbd></td><td>Pausar</td></tr>
  </table>`;

export interface MainMenuActions {
  newGame(): void;
  continueGame(): void;
  hasSave(): boolean;
}

export interface PauseMenuActions {
  resume(): void;
  save(): void;
  quitToMenu(): void;
}

function panel(container: HTMLElement, className: string, html: string): HTMLElement {
  const el = document.createElement('div');
  el.className = `menu ${className}`;
  el.hidden = true;
  el.innerHTML = html;
  container.appendChild(el);
  return el;
}

/** Tela inicial: novo jogo, continuar, controles. */
export class MainMenu {
  private readonly root: HTMLElement;
  private readonly continueBtn: HTMLButtonElement;
  private readonly newBtn: HTMLButtonElement;
  private confirmNew = false;

  constructor(container: HTMLElement, private readonly actions: MainMenuActions) {
    this.root = panel(
      container,
      'main-menu',
      `<div class="menu-card">
        <h1>Dani Dani<small>na Cidade Inteligente</small></h1>
        <p class="tagline">Uma cidade inteligente é inteligente para quem?</p>
        <div class="menu-buttons">
          <button data-act="continue">Continuar</button>
          <button data-act="new">Novo jogo</button>
          <button data-act="controls" class="secondary">Controles</button>
        </div>
        <div class="menu-controls" hidden>${CONTROLS_HTML}</div>
        <p class="menu-foot">Projeto escolar STEAM · melhor com fones de ouvido</p>
      </div>`,
    );
    this.continueBtn = this.root.querySelector('[data-act="continue"]')!;
    this.newBtn = this.root.querySelector('[data-act="new"]')!;
    this.root.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'continue') this.actions.continueGame();
      else if (act === 'new') this.onNew();
      else if (act === 'controls') this.toggleControls();
    });
  }

  show(): void {
    const hasSave = this.actions.hasSave();
    this.continueBtn.hidden = !hasSave;
    this.confirmNew = false;
    this.newBtn.textContent = 'Novo jogo';
    this.newBtn.classList.toggle('secondary', hasSave);
    this.root.hidden = false;
  }

  hide(): void {
    this.root.hidden = true;
  }

  private onNew(): void {
    // Com save existente, pede confirmação (clicar de novo).
    if (this.actions.hasSave() && !this.confirmNew) {
      this.confirmNew = true;
      this.newBtn.textContent = 'Clique de novo: o progresso salvo será substituído';
      return;
    }
    this.actions.newGame();
  }

  private toggleControls(): void {
    const c = this.root.querySelector<HTMLElement>('.menu-controls')!;
    c.hidden = !c.hidden;
  }
}

/** Menu de pausa: continuar, salvar, controles, sair. */
export class PauseMenu {
  private readonly root: HTMLElement;

  constructor(container: HTMLElement, private readonly actions: PauseMenuActions) {
    this.root = panel(
      container,
      'pause-menu',
      `<div class="menu-card">
        <h2>Pausado</h2>
        <div class="menu-buttons">
          <button data-act="resume">Continuar</button>
          <button data-act="save" class="secondary">Salvar</button>
          <button data-act="controls" class="secondary">Controles</button>
          <button data-act="quit" class="secondary">Sair para o menu</button>
        </div>
        <div class="menu-controls" hidden>${CONTROLS_HTML}</div>
      </div>`,
    );
    this.root.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'resume') this.actions.resume();
      else if (act === 'save') this.actions.save();
      else if (act === 'quit') this.actions.quitToMenu();
      else if (act === 'controls') {
        const c = this.root.querySelector<HTMLElement>('.menu-controls')!;
        c.hidden = !c.hidden;
      }
    });
  }

  show(): void {
    this.root.hidden = false;
  }

  hide(): void {
    this.root.hidden = true;
  }
}
