/** Caixa de colisão alinhada aos eixos, no plano XZ (vista de cima). */
export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Cria uma AABB a partir do centro e do tamanho. */
export function aabbFromCenter(x: number, z: number, w: number, d: number): AABB {
  return { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
}

/** Conjunto de colisores do mundo. */
export class Colliders {
  readonly boxes: AABB[] = [];

  add(box: AABB): void {
    this.boxes.push(box);
  }

  /**
   * Empurra um círculo (o corpo do jogador) para fora das caixas.
   * Como só a componente que penetra é removida, o jogador "desliza" pelas paredes.
   * @param pos posição (x, z) que será corrigida
   * @param vel velocidade que perde a componente que aponta para dentro da parede
   */
  resolveCircle(pos: { x: number; z: number }, radius: number, vel?: { x: number; z: number }): void {
    for (let iter = 0; iter < 3; iter++) {
      let hit = false;
      for (const b of this.boxes) {
        if (pos.x < b.minX - radius || pos.x > b.maxX + radius || pos.z < b.minZ - radius || pos.z > b.maxZ + radius) {
          continue;
        }
        const cx = Math.min(Math.max(pos.x, b.minX), b.maxX);
        const cz = Math.min(Math.max(pos.z, b.minZ), b.maxZ);
        let nx = pos.x - cx;
        let nz = pos.z - cz;
        const d2 = nx * nx + nz * nz;
        if (d2 >= radius * radius) continue;

        let push: number;
        if (d2 > 1e-10) {
          const d = Math.sqrt(d2);
          nx /= d;
          nz /= d;
          push = radius - d;
        } else {
          // Centro dentro da caixa: sai pelo lado mais próximo.
          const left = pos.x - b.minX;
          const right = b.maxX - pos.x;
          const back = pos.z - b.minZ;
          const front = b.maxZ - pos.z;
          const m = Math.min(left, right, back, front);
          nx = m === left ? -1 : m === right ? 1 : 0;
          nz = nx !== 0 ? 0 : m === back ? -1 : 1;
          push = m + radius;
        }
        pos.x += nx * push;
        pos.z += nz * push;
        if (vel) {
          const vn = vel.x * nx + vel.z * nz;
          if (vn < 0) {
            vel.x -= vn * nx;
            vel.z -= vn * nz;
          }
        }
        hit = true;
      }
      if (!hit) break;
    }
  }
}
