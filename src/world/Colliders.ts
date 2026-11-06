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
}
