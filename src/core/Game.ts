import * as THREE from 'three';
import { Input } from './Input';
import { Player } from '../player/Player';
import { City } from '../world/City';

/** Núcleo do jogo: renderer, cena, câmera e loop principal. */
export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly input: Input;
  readonly player = new Player();
  readonly city: City;
  /** `?debug` na URL: permite jogar sem pointer lock (olhar arrastando o mouse). */
  readonly debug = new URLSearchParams(location.search).has('debug');
  private readonly timer = new THREE.Timer();
  private readonly overlay: HTMLElement;

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 400);
    this.camera.position.set(0, 1.6, 0);

    this.setupEnvironment();
    window.addEventListener('resize', this.onResize);

    this.city = new City();
    this.scene.add(this.city.group);
    const { spawn } = this.city.spots;
    this.player.position.set(spawn.x, 0, spawn.z);
    this.player.yaw = spawn.yaw;

    this.input = new Input(this.renderer.domElement, this.debug);

    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay';
    this.overlay.innerHTML = '<div class="overlay-box"><h1>Clique para jogar</h1><p>WASD para andar · Mouse para olhar · Shift para correr · Esc libera o mouse</p></div>';
    this.container.appendChild(this.overlay);
    this.overlay.addEventListener('click', () => {
      void this.input.requestLock().then((ok) => {
        if (!ok && this.debug) this.overlay.hidden = true;
      });
    });
    this.input.onLockChange((locked) => (this.overlay.hidden = locked));
  }

  private setupEnvironment(): void {
    const skyColor = new THREE.Color('#cfe6f2');
    this.scene.background = skyColor;
    this.scene.fog = new THREE.Fog(skyColor, 40, 140);

    const hemi = new THREE.HemisphereLight('#e8f4ff', '#9a9488', 1.4);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff6e5', 2.2);
    sun.position.set(30, 50, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = 60;
    sun.shadow.camera.left = -s;
    sun.shadow.camera.right = s;
    sun.shadow.camera.top = s;
    sun.shadow.camera.bottom = -s;
    sun.shadow.camera.far = 150;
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

  private get active(): boolean {
    return this.input.isLocked || (this.debug && this.overlay.hidden === true);
  }

  private update(dt: number): void {
    if (this.active) this.player.update(dt, this.input, this.city.colliders);
    else this.input.consumeMouse();
    this.player.applyToCamera(this.camera);
    this.input.endFrame();
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };
}
