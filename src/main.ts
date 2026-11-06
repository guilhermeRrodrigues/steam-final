import './styles/ui.css';
import { Game } from './core/Game';

const container = document.getElementById('app');
if (!container) throw new Error('#app não encontrado');

const game = new Game(container);
game.start();
