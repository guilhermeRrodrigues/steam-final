import * as THREE from 'three';
import { Colliders, aabbFromCenter } from './Colliders';

/** Tamanho de cada quarteirão e largura das ruas (metros). */
export const BLOCK = 24;
export const ROAD = 8;
const STEP = BLOCK + ROAD; // distância entre centros de quarteirões
const HALF_MAP = STEP + BLOCK / 2 + ROAD; // borda do mapa
const SIDEWALK_H = 0.12;

/** Pontos de referência da cidade usados por outros sistemas. */
export interface CitySpots {
  spawn: { x: number; z: number; yaw: number };
  plaza: THREE.Vector3;
  totem: THREE.Vector3;
  jobCenter: THREE.Vector3;
  cityHall: THREE.Vector3;
  neighbor: THREE.Vector3;
}

/** Gerador pseudoaleatório determinístico (a cidade é sempre igual). */
function mulberry32(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeWindowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#7fa6bf';
  g.fillRect(12, 14, 40, 34);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(12, 14, 16, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

/** Placa de texto (plano com textura gerada em canvas). */
export function makeLabel(text: string, width = 6, bg = '#1d3b53', fg = '#ffffff'): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg;
  g.font = 'bold 54px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2, c.width - 24);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, (width * c.height) / c.width),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  return mesh;
}

/** Monta o bairro: ruas, calçadas, prédios, praça e marcos importantes. */
export class City {
  readonly group = new THREE.Group();
  readonly colliders = new Colliders();
  readonly spots: CitySpots;
  private readonly rand = mulberry32(2026);
  private readonly windowTex = makeWindowTexture();

  constructor() {
    this.buildGround();

    // Quarteirões: índices -1, 0, 1 em X e Z.
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const cx = i * STEP;
        const cz = j * STEP;
        this.buildSidewalk(cx, cz);
        if (i === 0 && j === 0) this.buildPlaza(cx, cz);
        else if (i === -1 && j === 1) this.buildResidential(cx, cz);
        else if (i === 1 && j === -1) this.buildJobCenter(cx, cz);
        else if (i === 0 && j === -1) this.buildCityHall(cx, cz);
        else this.buildOffices(cx, cz);
      }
    }

    this.buildStreetLights();
    this.buildBoundary();

    // Dani começa na calçada, em frente à porta de casa, olhando para a praça.
    const spawnX = -STEP - 7;
    const spawnZ = STEP - BLOCK / 2 + 1;
    this.spots = {
      spawn: { x: spawnX, z: spawnZ, yaw: Math.atan2(-(0 - spawnX), -(0 - spawnZ)) },
      plaza: new THREE.Vector3(0, 0, 0),
      totem: new THREE.Vector3(0, 0, -5),
      jobCenter: new THREE.Vector3(STEP, 0, -STEP + BLOCK / 2),
      cityHall: new THREE.Vector3(0, 0, -STEP + BLOCK / 2),
      neighbor: new THREE.Vector3(-STEP - 3.5, 0, STEP - BLOCK / 2 + 1.2),
    };

    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o.material instanceof THREE.MeshBasicMaterial)) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }

  // ---------- Base ----------

  private buildGround(): void {
    const size = HALF_MAP * 2;
    const asphalt = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshStandardMaterial({ color: '#55595e' }),
    );
    asphalt.rotation.x = -Math.PI / 2;
    asphalt.position.y = 0.01;
    this.group.add(asphalt);

    // Faixas centrais tracejadas e faixas de pedestre
    const stripeMat = new THREE.MeshBasicMaterial({ color: '#e9e4d4' });
    const stripe = new THREE.PlaneGeometry(0.25, 2);
    const crossStripe = new THREE.PlaneGeometry(0.6, 3);
    const roadCenters = [-1.5, -0.5, 0.5, 1.5].map((k) => k * STEP);
    for (const rc of roadCenters) {
      for (let p = -HALF_MAP + 2; p < HALF_MAP; p += 5) {
        if (roadCenters.some((o) => Math.abs(p - o) < ROAD / 2 + 1)) continue; // cruzamentos
        const a = new THREE.Mesh(stripe, stripeMat);
        a.rotation.x = -Math.PI / 2;
        a.position.set(rc, 0.02, p);
        const b = a.clone();
        b.rotation.z = Math.PI / 2;
        b.position.set(p, 0.02, rc);
        this.group.add(a, b);
      }
    }
    // Faixas de pedestre perto da praça
    for (const [x, z, rot] of [
      [0, BLOCK / 2 + ROAD / 2, 0],
      [0, -BLOCK / 2 - ROAD / 2, 0],
      [BLOCK / 2 + ROAD / 2, 0, 1],
      [-BLOCK / 2 - ROAD / 2, 0, 1],
    ] as const) {
      for (let k = -3; k <= 3; k++) {
        const s = new THREE.Mesh(crossStripe, stripeMat);
        s.rotation.x = -Math.PI / 2;
        if (rot) s.rotation.z = Math.PI / 2;
        s.position.set(x + (rot ? 0 : k * 1.1), 0.021, z + (rot ? k * 1.1 : 0));
        this.group.add(s);
      }
    }
  }

  private buildSidewalk(cx: number, cz: number): void {
    const walk = new THREE.Mesh(
      new THREE.BoxGeometry(BLOCK, SIDEWALK_H, BLOCK),
      new THREE.MeshStandardMaterial({ color: '#c9c6bd' }),
    );
    walk.position.set(cx, SIDEWALK_H / 2, cz);
    this.group.add(walk);
  }

  // ---------- Elementos ----------

  private addBuilding(x: number, z: number, w: number, d: number, h: number, color: string, windows = true): THREE.Mesh {
    const side = new THREE.MeshStandardMaterial({ color, flatShading: true });
    if (windows) {
      side.map = this.windowTex.clone();
      side.map.repeat.set(Math.max(1, Math.round(Math.max(w, d) / 3)), Math.max(1, Math.round(h / 3.2)));
      side.map.needsUpdate = true;
    }
    const roof = new THREE.MeshStandardMaterial({ color: '#8d9399', flatShading: true });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, roof, roof, side, side]);
    mesh.position.set(x, h / 2, z);
    this.group.add(mesh);
    this.colliders.add(aabbFromCenter(x, z, w, d));
    return mesh;
  }

  private addTree(x: number, z: number, scale = 1): void {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15 * scale, 0.2 * scale, 1.6 * scale, 6),
      new THREE.MeshStandardMaterial({ color: '#7a5a3a', flatShading: true }),
    );
    trunk.position.set(x, 0.8 * scale + SIDEWALK_H, z);
    const crown = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.1 * scale, 0),
      new THREE.MeshStandardMaterial({ color: '#6f9a4f', flatShading: true }),
    );
    crown.position.set(x, 2.2 * scale + SIDEWALK_H, z);
    this.group.add(trunk, crown);
    this.colliders.add(aabbFromCenter(x, z, 0.5 * scale, 0.5 * scale));
  }

  private buildOffices(cx: number, cz: number): void {
    const palette = ['#eef1f4', '#dfe7ee', '#f4f4f0', '#d5dde3', '#e7ecef'];
    // Dois a três prédios por quarteirão, recuados das bordas.
    const count = 2 + Math.floor(this.rand() * 2);
    const span = BLOCK - 4;
    const w = span / count;
    for (let k = 0; k < count; k++) {
      const bw = w - 1.5;
      const bd = 8 + this.rand() * 8;
      const h = 10 + this.rand() * 26;
      const x = cx - span / 2 + w * k + w / 2;
      this.addBuilding(x, cz, bw, bd, h, palette[Math.floor(this.rand() * palette.length)]);
    }
  }

  private buildResidential(cx: number, cz: number): void {
    const warm = ['#e8c6a0', '#d9a88b', '#e6d3a3', '#c9b8a6'];
    // Casa do Dani (com porta) e casas vizinhas, de frente para a rua ao norte.
    const frontZ = cz - BLOCK / 2 + 5;
    const xs = [cx - 7, cx, cx + 7];
    xs.forEach((x, k) => {
      const house = this.addBuilding(x, frontZ, 5.5, 6, 4, warm[k % warm.length], false);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(4.4, 2.2, 4),
        new THREE.MeshStandardMaterial({ color: '#a4553f', flatShading: true }),
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.set(x, house.position.y * 2 + 1.1, frontZ);
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(1, 2, 0.1),
        new THREE.MeshStandardMaterial({ color: '#5b3b2a' }),
      );
      door.position.set(x, 1 + SIDEWALK_H, frontZ - 3.05);
      this.group.add(roof, door);
    });
    const sign = makeLabel('Casa do Dani', 2.2, '#f6efe2', '#5b3b2a');
    sign.position.set(cx - 7, 2.6, frontZ - 3.06);
    sign.rotation.y = Math.PI;
    this.group.add(sign);
    this.addTree(cx - 9, cz + 6);
    this.addTree(cx + 2, cz + 7, 1.2);
    this.addTree(cx + 9, cz + 4);
  }

  private buildPlaza(cx: number, cz: number): void {
    const lawn = new THREE.Mesh(
      new THREE.CylinderGeometry(7, 7, 0.2, 24),
      new THREE.MeshStandardMaterial({ color: '#86ad62' }),
    );
    lawn.position.set(cx, SIDEWALK_H + 0.05, cz + 3);
    this.group.add(lawn);
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2;
      this.addTree(cx + Math.cos(ang) * 5, cz + 3 + Math.sin(ang) * 5, 0.9);
    }

    // Totem Cidadão: alto, liso, "moderno demais".
    const totem = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.4, 0.5),
      new THREE.MeshStandardMaterial({ color: '#f5f7fa', metalness: 0.3, roughness: 0.3 }),
    );
    totem.position.set(cx, 1.2 + SIDEWALK_H, cz - 5);
    totem.name = 'totem';
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.6),
      new THREE.MeshBasicMaterial({ color: '#39c2ff' }),
    );
    screen.position.set(0, 0.6, 0.26); // tela no alto: difícil de ler
    totem.add(screen);
    this.group.add(totem);
    this.colliders.add(aabbFromCenter(cx, cz - 5, 1.1, 0.5));

    const sign = makeLabel('PRAÇA DA INOVAÇÃO', 7);
    sign.position.set(cx, 3.2, cz - BLOCK / 2 + 0.6);
    const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.2, 0.15), new THREE.MeshStandardMaterial({ color: '#333' }));
    post1.position.set(cx - 3.3, 1.6, cz - BLOCK / 2 + 0.6);
    const post2 = post1.clone();
    post2.position.x = cx + 3.3;
    this.group.add(sign, post1, post2);
  }

  private buildJobCenter(cx: number, cz: number): void {
    const b = this.addBuilding(cx, cz, 16, 14, 14, '#bfe0f0');
    (b.material as THREE.MeshStandardMaterial[])[0].metalness = 0.4;
    const sign = makeLabel('CENTRO DE EMPREGOS', 9, '#0e6fa8');
    sign.position.set(cx, 9, cz + 7.02);
    this.group.add(sign);
  }

  private buildCityHall(cx: number, cz: number): void {
    this.addBuilding(cx, cz - 2, 18, 12, 10, '#ece6d8');
    const sign = makeLabel('PREFEITURA DIGITAL', 8, '#5a4a7a');
    sign.position.set(cx, 7, cz + 4.02);
    this.group.add(sign);
  }

  private buildStreetLights(): void {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#3d4247' });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fff7d6' });
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (const [ox, oz] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          const x = i * STEP + ox * (BLOCK / 2 - 0.6);
          const z = j * STEP + oz * (BLOCK / 2 - 0.6);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.5, 6), poleMat);
          pole.position.set(x, 2.25, z);
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.3), lampMat);
          lamp.position.set(x, 4.5, z);
          this.group.add(pole, lamp);
          this.colliders.add(aabbFromCenter(x, z, 0.2, 0.2));
        }
      }
    }
  }

  private buildBoundary(): void {
    // Muros nas bordas do mapa (visíveis, baixos, com colisão).
    const mat = new THREE.MeshStandardMaterial({ color: '#9aa3a8' });
    const len = HALF_MAP * 2;
    const t = 1;
    for (const [x, z, w, d] of [
      [0, -HALF_MAP - t / 2, len + 2 * t, t],
      [0, HALF_MAP + t / 2, len + 2 * t, t],
      [-HALF_MAP - t / 2, 0, t, len],
      [HALF_MAP + t / 2, 0, t, len],
    ]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.4, d), mat);
      wall.position.set(x, 0.7, z);
      this.group.add(wall);
      this.colliders.add(aabbFromCenter(x, z, w, d));
    }
  }
}
