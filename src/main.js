import './styles/main.css';
import { registerTranslations, initLang } from './core/localization/index.js';
import { registerAllGames } from './games/index.js';
import { createApp } from './app/app.js';
import { initPwa } from './app/pwa.js';
import fr from './app/locales/fr.js';
import en from './app/locales/en.js';

registerTranslations('', { fr, en });
registerAllGames();
initLang();
createApp(document.getElementById('app')).start();
initPwa();
