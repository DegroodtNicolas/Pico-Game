export default {
  fr: {
    title: 'Imposteur',
    description: 'Tout le monde a le même mot… sauf un. Trouve l\'imposteur !',
    rules: [
      'Chaque joueur reçoit un mot secret.',
      'Une personne reçoit un mot différent.',
      'Personne ne sait qui possède le mot différent.',
      'Chaque joueur donne un indice sans prononcer son mot.',
      'Les joueurs discutent et votent pour identifier l\'imposteur.',
      'Les mots sont révélés à la fin.',
    ],
    secret: { yourWord: 'Ton mot' },
    discuss: {
      title: 'À vous de jouer !',
      text: 'Chacun donne un indice à voix haute sans dire son mot, puis vous discutez et votez pour trouver l\'imposteur.',
      reveal: 'Révéler les mots',
    },
    reveal: {
      title: 'Révélation',
      impostor: 'L\'imposteur était',
      majorityWord: 'Mot des autres joueurs',
      minorityWord: 'Mot de l\'imposteur',
    },
  },
  en: {
    title: 'Impostor',
    description: 'Everyone has the same word… except one. Find the impostor!',
    rules: [
      'Each player receives a secret word.',
      'One person receives a different word.',
      'Nobody knows who has the different word.',
      'Each player gives a clue without saying their word.',
      'Players discuss and vote to identify the impostor.',
      'The words are revealed at the end.',
    ],
    secret: { yourWord: 'Your word' },
    discuss: {
      title: 'Your turn to play!',
      text: 'Everyone gives a clue out loud without saying their word, then you discuss and vote to find the impostor.',
      reveal: 'Reveal the words',
    },
    reveal: {
      title: 'Reveal',
      impostor: 'The impostor was',
      majorityWord: 'Word of the other players',
      minorityWord: 'Impostor\'s word',
    },
  },
};
