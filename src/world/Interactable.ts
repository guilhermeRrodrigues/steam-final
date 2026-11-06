import * as THREE from 'three';

/** Algo no mundo com que o jogador pode interagir com a tecla E. */
export interface Interactable {
  /** Objeto 3D que recebe o raycast (inclui filhos). */
  object: THREE.Object3D;
  /** Texto do prompt, ex.: "Falar com Dona Cida". */
  label: string | (() => string);
  /** Distância máxima em metros (padrão 2.5). */
  range?: number;
  /** Se retornar false, o objeto não pode ser usado agora. */
  enabled?: () => boolean;
  onInteract: () => void;
}

const CENTER = new THREE.Vector2(0, 0);

/** Registro de objetos interativos + raycast a partir do centro da tela. */
export class Interactables {
  private readonly items: Interactable[] = [];
  private readonly raycaster = new THREE.Raycaster();

  add(item: Interactable): Interactable {
    this.items.push(item);
    return item;
  }

  remove(item: Interactable): void {
    const i = this.items.indexOf(item);
    if (i >= 0) this.items.splice(i, 1);
  }

  /** Retorna o item para o qual o jogador está olhando, se estiver ao alcance. */
  pick(camera: THREE.Camera): Interactable | null {
    const active = this.items.filter((it) => it.enabled?.() ?? true);
    if (active.length === 0) return null;
    this.raycaster.setFromCamera(CENTER, camera);
    this.raycaster.far = Math.max(...active.map((it) => it.range ?? 2.5));
    const hits = this.raycaster.intersectObjects(
      active.map((it) => it.object),
      true,
    );
    for (const hit of hits) {
      const item = active.find((it) => isDescendant(hit.object, it.object));
      if (item && hit.distance <= (item.range ?? 2.5)) return item;
    }
    return null;
  }

  static labelOf(item: Interactable): string {
    return typeof item.label === 'function' ? item.label() : item.label;
  }
}

function isDescendant(obj: THREE.Object3D | null, root: THREE.Object3D): boolean {
  for (let o = obj; o; o = o.parent) if (o === root) return true;
  return false;
}
