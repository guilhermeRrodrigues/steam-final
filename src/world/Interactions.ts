import type { Game } from '../core/Game';
import { Npc } from './Npc';
import { aabbFromCenter } from './Colliders';

/** Coloca NPCs e objetos interativos da cidade e define o que acontece ao usar cada um. */
export function setupInteractions(game: Game): void {
  const { city, interactables, hud, flags } = game;

  // Vizinha: Dona Cida
  const cida = new Npc('Dona Cida', { body: '#b0577a', hair: '#cfcfcf' });
  cida.group.position.copy(city.spots.neighbor);
  cida.group.position.y = 0;
  game.scene.add(cida.group);
  city.colliders.add(aabbFromCenter(cida.group.position.x, cida.group.position.z, 0.6, 0.6));
  game.npcs.push(cida);
  interactables.add({
    object: cida.group,
    label: 'Falar com Dona Cida',
    onInteract: () => {
      hud.toast('Dona Cida: "Bom dia, vizinho!"');
      flags.set('talked_cida');
    },
  });

  // Totem Cidadão (a tela de totem completa vem na T16/T17)
  const totem = city.group.getObjectByName('totem');
  if (totem) {
    interactables.add({
      object: totem,
      label: 'Usar Totem Cidadão',
      range: 2.2,
      onInteract: () => hud.toast('TOTEM: "Em atualização. Tente novamente mais tarde."'),
    });
  }
}
