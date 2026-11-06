import type { FlagValue } from './Flags';

const KEY = 'danidani.save.v1';

export interface SaveData {
  version: 1;
  savedAt: string;
  player: { x: number; z: number; yaw: number; pitch: number; energy: number };
  flags: Record<string, FlagValue>;
  clockMinutes: number;
}

/**
 * Salvamento no localStorage do navegador.
 * Todas as operações toleram falhas (aba anônima, armazenamento bloqueado).
 */
export const Save = {
  has(): boolean {
    return this.load() !== null;
  },

  load(): SaveData | null {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const data = JSON.parse(raw) as SaveData;
      return data.version === 1 ? data : null;
    } catch {
      return null;
    }
  },

  write(data: Omit<SaveData, 'version' | 'savedAt'>): boolean {
    try {
      const full: SaveData = { version: 1, savedAt: new Date().toISOString(), ...data };
      localStorage.setItem(KEY, JSON.stringify(full));
      return true;
    } catch {
      return false;
    }
  },

  clear(): void {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignora */
    }
  },
};
