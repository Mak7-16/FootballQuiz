const { Markup } = require('telegraf');
const { CATEGORIES, DIFFICULTY } = require('./texts');
const { MODES } = require('./game/modes');

function mainMenu(profile) {
  const { canPlayDaily } = require('./game/daily');
  const rows = [
    [Markup.button.callback('🎮 Режими гри', 'menu:modes')],
  ];
  if (canPlayDaily(profile)) {
    rows.push([Markup.button.callback('📆 Щоденний челендж', 'daily:start')]);
  }
  rows.push(
    [Markup.button.callback('⚡ Швидка гра', 'mode:classic:quick')],
    [
      Markup.button.callback('📂 Категорія', 'menu:category'),
      Markup.button.callback('📊 Профіль', 'menu:stats'),
    ],
    [
      Markup.button.callback('🏆 Рейтинг', 'menu:leaderboard'),
      Markup.button.callback('🏅 Трофеї', 'menu:achievements'),
    ],
    [Markup.button.callback('📖 Довідка', 'menu:help')]
  );
  return Markup.inlineKeyboard(rows);
}

function modesKeyboard() {
  const rows = Object.values(MODES).map((m) => [
    Markup.button.callback(m.label, `mode:pick:${m.id}`),
  ]);
  rows.push([Markup.button.callback('◀️ Назад', 'menu:main')]);
  return Markup.inlineKeyboard(rows);
}

function categoryKeyboard(modeId = 'classic') {
  const rows = [];
  const keys = Object.keys(CATEGORIES).filter((k) => k !== 'mixed');
  for (let i = 0; i < keys.length; i += 2) {
    const row = keys.slice(i, i + 2).map((k) =>
      Markup.button.callback(CATEGORIES[k].label, `cat:${modeId}:${k}`)
    );
    rows.push(row);
  }
  rows.push([Markup.button.callback('🎲 Змішаний', `cat:${modeId}:mixed`)]);
  rows.push([Markup.button.callback('◀️ Режими', 'menu:modes')]);
  return Markup.inlineKeyboard(rows);
}

function difficultyKeyboard(modeId, category) {
  const rows = Object.keys(DIFFICULTY)
    .filter((k) => k !== 'mixed')
    .map((k) => [
      Markup.button.callback(DIFFICULTY[k].label, `diff:${modeId}:${category}:${k}`),
    ]);
  rows.push([
    Markup.button.callback('🎲 Будь-яка', `diff:${modeId}:${category}:mixed`),
  ]);
  rows.push([Markup.button.callback('◀️ Категорії', `mode:pick:${modeId}`)]);
  return Markup.inlineKeyboard(rows);
}

function powerupsRow(sessionId, session) {
  const row = [];
  if (session.powerups.fifty50 && !session.powerupsUsed.fifty50) {
    row.push(Markup.button.callback('🎯 50/50', `pwr:${sessionId}:fifty50`));
  }
  if (session.powerups.extraTime && !session.powerupsUsed.extraTime) {
    row.push(Markup.button.callback('⏱ +12с', `pwr:${sessionId}:extraTime`));
  }
  if (session.powerups.skip && !session.powerupsUsed.skip) {
    row.push(Markup.button.callback('⏭ Пропуск', `pwr:${sessionId}:skip`));
  }
  return row.length ? [row] : [];
}

function answerKeyboard(sessionId, question, session) {
  const labels = ['A', 'B', 'C', 'D'];
  const indices = session.visibleOptions || question.options.map((_, i) => i);
  const rows = indices.map((optIdx, visIdx) => [
    Markup.button.callback(
      `${labels[visIdx]}. ${question.options[optIdx]}`,
      `ans:${sessionId}:${optIdx}`
    ),
  ]);
  const pwr = powerupsRow(sessionId, session);
  if (pwr.length) rows.push(...pwr);
  rows.push([Markup.button.callback('🛑 Вийти', 'quiz:cancel')]);
  return Markup.inlineKeyboard(rows);
}

function afterRoundKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback('🎮 Ще гра', 'menu:modes')],
    [Markup.button.callback('📆 Щоденка', 'daily:start')],
    [Markup.button.callback('🏠 Меню', 'menu:main')],
  ]);
}

module.exports = {
  mainMenu,
  modesKeyboard,
  categoryKeyboard,
  difficultyKeyboard,
  answerKeyboard,
  afterRoundKeyboard,
};
