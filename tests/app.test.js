// Integration tests: the real app shell + both real games, in jsdom.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createApp } from '../src/app/app.js';
import { registerTranslations, setLang, getLang, initLang } from '../src/core/localization/index.js';
import { registerGame, resetRegistry } from '../src/core/game-registry/index.js';
import { catalog } from '../src/games/index.js';
import fr from '../src/app/locales/fr.js';
import en from '../src/app/locales/en.js';

registerTranslations('', { fr, en });

let root;
let app;

const text = () => root.textContent;
const buttons = () => [...root.querySelectorAll('button')];
const click = (label) => {
  const btn = buttons().find((b) => b.textContent.trim() === label || b.getAttribute('aria-label') === label);
  if (!btn) throw new Error(`No button "${label}". Page: ${text()}`);
  btn.click();
};
// jsdom fires `hashchange` asynchronously after the hash is assigned.
const goto = async (hash) => {
  location.hash = hash;
  await new Promise((r) => setTimeout(r, 20));
};

beforeEach(() => {
  localStorage.clear();
  resetRegistry();
  catalog.forEach(registerGame);
  setLang('fr');
  location.hash = '';
  root = document.createElement('div');
  document.body.replaceChildren(root);
  app = createApp(root);
  app.start();
});
afterEach(() => app.destroy());

// Secret distribution has a 450ms anti-double-tap lock; wait it out.
const wait = (ms = 480) => new Promise((r) => setTimeout(r, ms));

async function distribute(players) {
  const seen = [];
  for (let i = 0; i < players; i++) {
    await wait();
    click('Voir mon information');
    seen.push(root.querySelector('.secret-value').textContent);
    await wait();
    click('Masquer et continuer');
  }
  return seen;
}

describe('home & navigation', () => {
  it('lists both games from the registry', () => {
    expect(text()).toContain('Party Games Offline');
    expect(text()).toContain('Top Ten');
    expect(text()).toContain('Imposteur');
    expect(root.querySelectorAll('.game-card')).toHaveLength(2);
  });

  it('navigates to a game and back home', async () => {
    root.querySelector('a[href="#/game/top-ten"]').click();
    await goto('#/game/top-ten');
    expect(text()).toContain('Nombre de joueurs');
    root.querySelector('a[href="#/"]').click();
    await goto('#/');
    expect(root.querySelectorAll('.game-card')).toHaveLength(2);
  });

  it('redirects unknown games to the home screen', async () => {
    await goto('#/game/nope');
    await goto('#/');
    expect(root.querySelectorAll('.game-card')).toHaveLength(2);
  });
});

describe('language', () => {
  it('switches immediately on home and persists', () => {
    click('EN');
    expect(text()).toContain('Pick a game');
    expect(text()).toContain('Impostor');
    expect(getLang()).toBe('en');
    expect(localStorage.getItem('pgo:lang')).toBe('"en"');
    setLang('fr');
    expect(initLang()).toBe('fr');
  });

  it('switches inside a game without losing progress', async () => {
    await goto('#/game/impostor');
    click('Commencer');
    expect(text()).toContain('Passe le téléphone au joueur 1');
    click('EN');
    expect(text()).toContain('Pass the phone to player 1');
    expect(text()).toContain('Impostor');
  });
});

describe('quick rules', () => {
  it('opens and closes without losing progress', async () => {
    await goto('#/game/top-ten');
    click('Commencer');
    expect(text()).toContain('Thème');
    click('? Règles');
    expect(root.querySelector('[role="dialog"]')).toBeTruthy();
    expect(root.querySelectorAll('.rules li')).toHaveLength(7);
    click('Fermer');
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(text()).toContain('Distribuer les chiffres'); // still on the theme screen
  });

  it('has 6 impostor rules in English', async () => {
    setLang('en');
    await goto('#/game/impostor');
    click('? Rules');
    expect(root.querySelectorAll('.rules li')).toHaveLength(6);
  });
});

describe('Top Ten full round', () => {
  it('plays from setup to reveal and can start a new round', async () => {
    await goto('#/game/top-ten');
    click('+'); // 5 players
    expect(text()).toContain('5');
    click('Commencer');
    const firstTheme = root.querySelector('.theme-text').textContent;
    expect(firstTheme.length).toBeGreaterThan(5);
    click('Autre thème');
    expect(root.querySelector('.theme-text').textContent).not.toBe(firstTheme);
    click('Distribuer les chiffres');

    const numbers = await distribute(5);
    expect(new Set(numbers).size).toBe(5);
    expect(numbers.every((n) => +n >= 1 && +n <= 10)).toBe(true);

    expect(text()).toContain('À vous de répondre');
    click('Révéler les chiffres');
    expect(root.querySelectorAll('.reveal-card')).toHaveLength(5);
    expect(root.querySelectorAll('.reveal-card.shown')).toHaveLength(0); // nothing revealed at once
    root.querySelectorAll('.reveal-card')[2].click();
    expect(root.querySelectorAll('.reveal-card.shown')).toHaveLength(1);
    expect(root.querySelector('.reveal-card.shown .reveal-value').textContent).toBe(numbers[2]);

    click('Nouvelle manche');
    expect(text()).toContain('Distribuer les chiffres');
  });

  it('can restart the round during the answers phase', async () => {
    await goto('#/game/top-ten');
    click('Commencer');
    click('Distribuer les chiffres');
    await distribute(4);
    click('Recommencer la manche');
    expect(text()).toContain('Distribuer les chiffres');
  });
});

describe('Impostor full round', () => {
  it('gives one different word and reveals it', async () => {
    await goto('#/game/impostor');
    click('Commencer'); // 4 players
    const words = await distribute(4);
    expect(words.filter((w) => w === 'Plage')).toHaveLength(3);
    expect(words.filter((w) => w === 'Montagne')).toHaveLength(1);

    expect(text()).toContain('À vous de jouer');
    expect(text()).not.toContain('Montagne');
    click('Révéler les mots');
    expect(text()).toContain(`Joueur ${words.indexOf('Montagne') + 1}`);
    expect(text()).toContain('Plage');
    expect(text()).toContain('Montagne');

    click('Nouvelle manche');
    expect(text()).toContain('Passe le téléphone au joueur 1');
  });

  it('respects the 3-15 player range', async () => {
    await goto('#/game/impostor');
    for (let i = 0; i < 5; i++) click('−');
    expect(root.querySelector('.stepper-value').textContent).toBe('3');
    for (let i = 0; i < 20; i++) if (!buttons().find((b) => b.textContent === '+').disabled) click('+');
    expect(root.querySelector('.stepper-value').textContent).toBe('15');
  });
});
