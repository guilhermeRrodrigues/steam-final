import * as THREE from 'three';

export interface NpcLook {
  body: string;
  skin?: string;
  hair?: string;
  height?: number;
}

/** Cria um personagem low-poly simples (corpo + cabeça) que se vira para o jogador. */
export class Npc {
  readonly group = new THREE.Group();

  constructor(readonly name: string, look: NpcLook) {
    const h = look.height ?? 1.65;
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28, h - 0.85, 3, 8),
      new THREE.MeshStandardMaterial({ color: look.body, flatShading: true }),
    );
    body.position.y = (h - 0.85) / 2 + 0.28 + 0.12;
    const head = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.17, 1),
      new THREE.MeshStandardMaterial({ color: look.skin ?? '#d9a982', flatShading: true }),
    );
    head.position.y = h - 0.1;
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: look.hair ?? '#e4e4e4', flatShading: true }),
    );
    hair.position.y = h - 0.07;
    hair.rotation.x = -0.25;
    // Nariz indica para onde o NPC olha.
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.03, 0.08, 4),
      new THREE.MeshStandardMaterial({ color: look.skin ?? '#d9a982' }),
    );
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, h - 0.1, 0.17);
    this.group.add(body, head, hair, nose);
    this.group.traverse((o) => (o.castShadow = true));
  }

  /** Vira suavemente para um ponto (no plano XZ). */
  lookAt(target: THREE.Vector3, dt: number): void {
    const dx = target.x - this.group.position.x;
    const dz = target.z - this.group.position.z;
    const want = Math.atan2(dx, dz);
    let diff = want - this.group.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.group.rotation.y += diff * Math.min(1, dt * 4);
  }
}
