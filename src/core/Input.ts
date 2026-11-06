/**
 * Entrada centralizada: teclado, mouse e pointer lock.
 * Nenhum outro módulo deve escutar eventos de teclado diretamente.
 */
export class Input {
  private readonly down = new Set<string>();
  private readonly pressed = new Set<string>();
  private mouseDX = 0;
  private mouseDY = 0;
  private dragging = false;
  private lockListeners: Array<(locked: boolean) => void> = [];

  /** Sensibilidade do mouse (radianos por pixel). */
  sensitivity = 0.0022;

  /**
   * @param target elemento que recebe o pointer lock (o canvas)
   * @param debugDragLook em modo debug, permite olhar arrastando o mouse sem pointer lock
   */
  constructor(private readonly target: HTMLElement, private readonly debugDragLook = false) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', () => this.down.clear());
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('mousedown', () => (this.dragging = true));
    document.addEventListener('mouseup', () => (this.dragging = false));
    document.addEventListener('pointerlockchange', () => {
      const locked = this.isLocked;
      this.down.clear();
      this.lockListeners.forEach((fn) => fn(locked));
    });
  }

  get isLocked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /** Tenta capturar o mouse. Precisa ser chamado logo após uma ação do usuário (clique/tecla). */
  async requestLock(): Promise<boolean> {
    if (this.isLocked) return true;
    try {
      await this.target.requestPointerLock();
      return this.isLocked;
    } catch {
      return false;
    }
  }

  releaseLock(): void {
    if (this.isLocked) document.exitPointerLock();
  }

  onLockChange(fn: (locked: boolean) => void): void {
    this.lockListeners.push(fn);
  }

  /** Tecla está segurada? Usa `KeyboardEvent.code` (ex.: 'KeyW', 'ShiftLeft'). */
  isDown(code: string): boolean {
    return this.down.has(code);
  }

  /** Tecla foi pressionada neste quadro? */
  wasPressed(code: string): boolean {
    return this.pressed.has(code);
  }

  /** Retorna e zera o movimento acumulado do mouse. */
  consumeMouse(): { dx: number; dy: number } {
    const d = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return d;
  }

  /** Chamado no fim de cada quadro. */
  endFrame(): void {
    this.pressed.clear();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
    if (!e.repeat) this.pressed.add(e.code);
    this.down.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.down.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.isLocked || (this.debugDragLook && this.dragging)) {
      this.mouseDX += e.movementX;
      this.mouseDY += e.movementY;
    }
  };
}
