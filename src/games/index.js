// Game catalog. To add a game: create src/games/<id>/ and add ONE import + ONE line here.
import { registerGame } from '../core/game-registry/index.js';
import topTen from './top-ten/index.js';
import impostor from './impostor/index.js';

export const catalog = [topTen, impostor];

export function registerAllGames() {
  catalog.forEach(registerGame);
}
