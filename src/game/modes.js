const MODES = {
  classic: {
    id: 'classic',
    label: '⚽ Класика',
    emoji: '⚽',
    description: '10 питань · 3 життя · стандартний час',
    questions: 10,
    lives: 3,
    timeMs: 25_000,
    xpMult: 1,
    pointMult: 1,
    endless: false,
    hardBias: false,
  },
  blitz: {
    id: 'blitz',
    label: '⚡ Бліц',
    emoji: '⚡',
    description: '15 питань · 15 сек · подвійні бали',
    questions: 15,
    lives: 2,
    timeMs: 15_000,
    xpMult: 1.5,
    pointMult: 2,
    endless: false,
    hardBias: false,
  },
  survival: {
    id: 'survival',
    label: '💀 Виживання',
    emoji: '💀',
    description: 'Без ліміту питань · 3 життя · грай до помилки',
    questions: 999,
    lives: 3,
    timeMs: 20_000,
    xpMult: 1.3,
    pointMult: 1,
    endless: true,
    hardBias: false,
  },
  ranked: {
    id: 'ranked',
    label: '🏅 Рейтинговий',
    emoji: '🏅',
    description: '12 складних питань · 2 життя · x2 XP',
    questions: 12,
    lives: 2,
    timeMs: 20_000,
    xpMult: 2,
    pointMult: 1,
    endless: false,
    hardBias: true,
  },
};

function getMode(id) {
  return MODES[id] || MODES.classic;
}

module.exports = { MODES, getMode };
