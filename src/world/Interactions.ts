import type { Game } from '../core/Game';
import { Npc } from './Npc';
import { aabbFromCenter } from './Colliders';

/** Coloca NPCs e objetos interativos da cidade e define o que acontece ao usar cada um. */
export function setupInteractions(game: Game): void {
  const { city, interactables, hud, dialogue } = game;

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
      const id = dialogue.pick([
        { if: '!talked_cida', id: 'cida_intro' },
        { if: '!has_digital_id', id: 'cida_sem_id' },
        { id: 'cida_com_id' },
      ]);
      if (id) game.talk(id);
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
