import * as THREE from 'three';
import type { Input } from '../core/Input';
import type { Colliders } from '../world/Colliders';

const EYE_HEIGHT = 1.6;
const WALK_SPEED = 2.2; // m/s — Dani anda devagar
const RUN_SPEED = 3.6;
const ACCEL = 10;
const MAX_PITCH = Math.PI / 2 - 0.05;
const RADIUS = 0.35;

/** Jogador em primeira pessoa: posição, direção do olhar e movimento. */
export class Player {
  /** Posição dos pés (y = 0 no chão). */
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  yaw = 0;
  pitch = 0;
  private bobPhase = 0;
  private bobAmount = 0;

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
    const running = moving && (input.isDown('ShiftLeft') || input.isDown('ShiftRight'));
    const speed = running ? RUN_SPEED : WALK_SPEED;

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
    const bob = Math.sin(this.bobPhase) * 0.04 * this.bobAmount;
    camera.position.set(this.position.x, EYE_HEIGHT + bob, this.position.z);
    camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
