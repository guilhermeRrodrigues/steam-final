import * as THREE from 'three';
import { Input } from './Input';
import { StateMachine } from './StateMachine';
import { Player } from '../player/Player';
import { City } from '../world/City';
import { Interactables, type Interactable } from '../world/Interactable';
import { setupInteractions } from '../world/Interactions';
import type { Npc } from '../world/Npc';
import { Hud } from '../ui/Hud';
import { Flags } from '../systems/Flags';
import { Quests, type QuestDef } from '../systems/Quests';
import questData from '../data/quests.json';
import dialogueData from '../data/dialogues.json';
import { DialogueRunner, type DialogueDef } from '../systems/Dialogue';
import { DialogueBox } from '../ui/DialogueBox';
import type { UiPanel } from './UiPanel';
import { GameClock, START_MINUTES } from '../systems/GameClock';
import { Save, type SaveData } from '../systems/Save';
import { MAX_ENERGY } from '../player/Player';

const AUTOSAVE_SECONDS = 30;

/**
 * Estados do jogo:
 * - menu: tela inicial (câmera girando devagar)
 * - playing: jogando, mouse capturado
 * - paused: pausado (Esc)
 * - ui: alguma interface aberta (diálogo, totem, celular); mouse livre, mundo parado
 * - ending: tela final
 */
export type GameState = 'menu' | 'playing' | 'paused' | 'ui' | 'ending';

/** Núcleo do jogo: renderer, cena, câmera, estados e loop principal. */
export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly input: Input;
  readonly fsm = new StateMachine<GameState>('menu');
  readonly player = new Player();
  readonly city: City;
  readonly interactables = new Interactables();
  readonly npcs: Npc[] = [];
  readonly hud: Hud;
  readonly flags = new Flags();
  readonly quests = new Quests(questData as QuestDef[], this.flags);
  readonly dialogue: DialogueRunner = new DialogueRunner(dialogueData as Record<string, DialogueDef>, this.flags);
  readonly dialogueBox: DialogueBox;
  readonly clock = new GameClock();
  /** `?debug` na URL: permite jogar sem pointer lock (olhar arrastando o mouse). */
  readonly debug = new URLSearchParams(location.search).has('debug');
  private readonly timer = new THREE.Timer();
  private readonly menuEl: HTMLElement;
  private readonly pauseEl: HTMLElement;
  private focused: Interactable | null = null;
  private panel: UiPanel | null = null;
  private lastEnergy = 100;
  private autosaveTimer = 0;

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 400);
    this.setupEnvironment();
    window.addEventListener('resize', this.onResize);

    this.city = new City();
    this.scene.add(this.city.group);
    this.placePlayerAtSpawn();

    this.hud = new Hud(this.container);
    this.quests.onEvent((e) =>
      this.hud.toast(e.type === 'completed' ? `✔ Missão concluída: ${e.quest.title}` : `Nova missão: ${e.quest.title}`),
    );
    this.dialogueBox = new DialogueBox(this.container, this.dialogue);
    setupInteractions(this);

    this.input = new Input(this.renderer.domElement, this.debug);
    this.input.onLockChange(this.onLockChange);

    // Telas provisórias (substituídas pelos menus na T15).
    this.menuEl = this.makeOverlay('<h1>Dani Dani na Cidade Inteligente</h1><p>Clique para jogar</p>');
    this.pauseEl = this.makeOverlay('<h1>Pausado</h1><p>Clique para continuar</p>');
    this.menuEl.addEventListener('click', () => this.play());
    this.pauseEl.addEventListener('click', () => this.play());

    this.fsm
      .on('menu', { enter: () => (this.menuEl.hidden = false), exit: () => (this.menuEl.hidden = true) })
      .on('paused', { enter: () => (this.pauseEl.hidden = false), exit: () => (this.pauseEl.hidden = true) });
    this.fsm.onChange((to) => {
      this.hud.setVisible(to === 'playing' || to === 'ui');
      this.hud.setUiMode(to === 'ui');
      if (to !== 'playing') this.setFocus(null);
    });
    this.fsm.start();
    this.hud.setVisible(false);
  }

  // ---------- Estados ----------

  /** Entra (ou volta) no modo de jogo. Deve ser chamado a partir de uma ação do usuário. */
  play(): void {
    void this.input.requestLock().then((ok) => {
      if (ok || this.debug) this.fsm.change('playing');
      else if (!this.fsm.is('menu')) this.fsm.change('paused');
    });
  }

  /** Abre uma interface (diálogo, totem...): libera o mouse e congela o mundo. */
  openUI(panel: UiPanel | null = null): void {
    this.panel = panel;
    this.fsm.change('ui');
    this.input.releaseLock();
  }

  /** Fecha a interface aberta e volta a jogar. */
  closeUI(): void {
    this.panel = null;
    if (this.fsm.is('ui')) this.play();
  }

  /** Inicia um diálogo pelo id de `dialogues.json`. */
  talk(id: string): void {
    if (this.dialogueBox.open(id, () => this.closeUI())) this.openUI(this.dialogueBox);
  }

  private onLockChange = (locked: boolean): void => {
    if (locked) this.fsm.change('playing');
    else if (this.fsm.is('playing')) {
      this.fsm.change('paused');
      this.save(); // salva ao pausar
    }
  };

  // ---------- Novo jogo / salvar / carregar ----------

  /** Começa do zero (apaga o progresso atual da memória, não o save). */
  newGame(): void {
    this.flags.load({});
    this.clock.minutes = START_MINUTES;
    this.placePlayerAtSpawn();
    this.player.energy = MAX_ENERGY;
    this.player.addEnergy(0);
    this.lastEnergy = MAX_ENERGY;
    this.autosaveTimer = 0;
  }

  /** Carrega o jogo salvo. Retorna false se não houver save válido. */
  loadGame(): boolean {
    const data = Save.load();
    if (!data) return false;
    this.applySave(data);
    return true;
  }

  save(notify = false): void {
    if (this.fsm.is('menu')) return;
    const p = this.player;
    const ok = Save.write({
      player: { x: p.position.x, z: p.position.z, yaw: p.yaw, pitch: p.pitch, energy: p.energy },
      flags: this.flags.toJSON(),
      clockMinutes: this.clock.minutes,
    });
    if (notify) this.hud.toast(ok ? 'Jogo salvo.' : 'Não foi possível salvar neste navegador.');
  }

  private applySave(data: SaveData): void {
    this.flags.load(data.flags);
    this.clock.minutes = data.clockMinutes;
    const p = this.player;
    p.position.set(data.player.x, 0, data.player.z);
    p.velocity.set(0, 0, 0);
    p.yaw = data.player.yaw;
    p.pitch = data.player.pitch;
    p.energy = MAX_ENERGY;
    p.addEnergy(data.player.energy - MAX_ENERGY);
    this.lastEnergy = p.energy;
    this.autosaveTimer = 0;
  }

  // ---------- Loop ----------

  start(): void {
    this.renderer.setAnimationLoop(this.frame);
  }

  private frame = (time: number): void => {
    this.timer.update(time);
    // Limita o delta para evitar "saltos" ao voltar de outra aba.
    const dt = Math.min(this.timer.getDelta(), 0.1);
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private update(dt: number): void {
    switch (this.fsm.state) {
      case 'playing':
        this.clock.update(dt);
        this.player.update(dt, this.input, this.city.colliders);
        this.checkEnergyWarnings();
        this.player.applyToCamera(this.camera);
        this.updateInteraction();
        this.autosaveTimer += dt;
        if (this.autosaveTimer >= AUTOSAVE_SECONDS) {
          this.autosaveTimer = 0;
          this.save();
        }
        break;
      case 'ui':
        this.panel?.update(dt, this.input);
        break;
      case 'menu':
        this.player.yaw += dt * 0.05; // câmera de vitrine
        break;
      default:
        break;
    }
    if (!this.fsm.is('playing')) this.input.consumeMouse();
    for (const npc of this.npcs) {
      if (npc.group.position.distanceTo(this.player.position) < 6) npc.lookAt(this.player.position, dt);
    }
    this.player.applyToCamera(this.camera);
    this.hud.setQuest(this.quests.current());
    this.hud.setClock(this.clock.format());
    this.hud.setEnergy(this.player.energy);
    this.input.endFrame();
  }

  /** Avisa quando a energia cruza limites importantes. */
  private checkEnergyWarnings(): void {
    const e = this.player.energy;
    const crossed = (t: number) => this.lastEnergy >= t && e < t;
    if (crossed(40)) this.hud.toast('Dani está ficando cansado...');
    if (crossed(15)) this.hud.toast('Sem fôlego! Dani precisa descansar.');
    this.lastEnergy = e;
  }

  private updateInteraction(): void {
    this.setFocus(this.interactables.pick(this.camera));
    if (this.focused && this.input.wasPressed('KeyE')) this.focused.onInteract();
  }

  private setFocus(item: Interactable | null): void {
    this.focused = item;
    this.hud.setPrompt(item ? Interactables.labelOf(item) : null);
  }

  // ---------- Auxiliares ----------

  placePlayerAtSpawn(): void {
    const { spawn } = this.city.spots;
    this.player.position.set(spawn.x, 0, spawn.z);
    this.player.velocity.set(0, 0, 0);
    this.player.yaw = spawn.yaw;
    this.player.pitch = 0;
  }

  private makeOverlay(html: string): HTMLElement {
    const el = document.createElement('div');
    el.className = 'overlay';
    el.hidden = true;
    el.innerHTML = `<div class="overlay-box">${html}</div>`;
    this.container.appendChild(el);
    return el;
  }

  private setupEnvironment(): void {
    const skyColor = new THREE.Color('#cfe6f2');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog(skyColor, 40, 140);

    this.scene.add(new THREE.HemisphereLight('#e8f4ff', '#9a9488', 1.4));

    const sun = new THREE.DirectionalLight('#fff6e5', 2.2);
    sun.position.set(30, 50, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = 60;
    Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, far: 150 });
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({ color: '#b9c4a8' }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };
}
