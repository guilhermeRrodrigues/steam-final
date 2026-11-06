import * as THREE from 'three';
import type { Input } from '../core/Input';
import type { Colliders } from '../world/Colliders';

const EYE_HEIGHT = 1.6;
const WALK_SPEED = 2.2; // m/s — Dani anda devagar
const RUN_SPEED = 3.6;
const ACCEL = 10;
const MAX_PITCH = Math.PI / 2 - 0.05;
const RADIUS = 0.35;

// Energia (0–100)
export const MAX_ENERGY = 100;
const DRAIN_IDLE = 0.08; // por segundo, só pelo tempo passar
const DRAIN_WALK = 0.15; // extra ao andar
const DRAIN_RUN = 3; // extra ao correr
const RUN_MIN = 15; // abaixo disso não corre...
const RUN_RECOVER = 30; // ...até recuperar este valor
const TIRED_AT = 40; // abaixo disso fica mais lento
const MIN_SPEED_FACTOR = 0.45;

/** Jogador em primeira pessoa: posição, direção do olhar e movimento. */
export class Player {
  /** Posição dos pés (y = 0 no chão). */
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  yaw = 0;
  pitch = 0;
  energy = MAX_ENERGY;
  /** Ficou sem fôlego: só volta a correr quando a energia passar de RUN_RECOVER. */
  private winded = false;
  private bobPhase = 0;
  private bobAmount = 0;

  /** Multiplicador de velocidade pelo cansaço (1 = descansado). */
  get speedFactor(): number {
    if (this.energy >= TIRED_AT) return 1;
    return MIN_SPEED_FACTOR + (1 - MIN_SPEED_FACTOR) * (this.energy / TIRED_AT);
  }

  get canRun(): boolean {
    return !this.winded;
  }

  /** Recupera (ou gasta, se negativo) energia. */
  addEnergy(amount: number): void {
    this.energy = THREE.MathUtils.clamp(this.energy + amount, 0, MAX_ENERGY);
    if (this.energy < RUN_MIN) this.winded = true;
    else if (this.energy >= RUN_RECOVER) this.winded = false;
  }

  update(dt: number, input: Input, colliders: Colliders): void {
    // Olhar
    const { dx, dy } = input.consumeMouse();
    this.yaw -= dx * input.sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * input.sensitivity, -MAX_PITCH, MAX_PITCH);

    // Direção desejada no plano XZ
    let fx = 0;
    let fz = 0;
    if (input.isDown('KeyW') || input.isDown('ArrowUp')) fz -= 1;
    if (input.isDown('KeyS') || input.isDown('ArrowDown')) fz += 1;
    if (input.isDown('KeyA') || input.isDown('ArrowLeft')) fx -= 1;
    if (input.isDown('KeyD') || input.isDown('ArrowRight')) fx += 1;

    const moving = fx !== 0 || fz !== 0;
    const wantsRun = moving && (input.isDown('ShiftLeft') || input.isDown('ShiftRight'));
    const running = wantsRun && this.canRun;
    const speed = (running ? RUN_SPEED : WALK_SPEED) * this.speedFactor;

    this.addEnergy(-(DRAIN_IDLE + (moving ? DRAIN_WALK : 0) + (running ? DRAIN_RUN : 0)) * dt);

    const target = new THREE.Vector3(fx, 0, fz);
    if (moving) target.normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.yaw).multiplyScalar(speed);

    // Aceleração suave: dá sensação de "peso"
    const t = 1 - Math.exp(-ACCEL * dt);
    this.velocity.lerp(target, t);
    this.position.addScaledVector(this.velocity, dt);
    colliders.resolveCircle(this.position, RADIUS, this.velocity);

    // Balanço da cabeça ao andar
    const horizSpeed = this.velocity.length();
    this.bobPhase += dt * horizSpeed * 3.2;
    this.bobAmount = THREE.MathUtils.lerp(this.bobAmount, Math.min(horizSpeed / RUN_SPEED, 1), t);
  }

  applyToCamera(camera: THREE.PerspectiveCamera): void {
    // Cansado, o balanço da cabeça fica mais pesado.
    const bob = Math.sin(this.bobPhase) * (0.04 + 0.03 * (1 - this.speedFactor)) * this.bobAmount;
    camera.position.set(this.position.x, EYE_HEIGHT + bob, this.position.z);
    camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
