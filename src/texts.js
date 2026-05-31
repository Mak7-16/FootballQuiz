const { getLevelInfo, xpBar } = require('./game/progression');
const { MODES } = require('./game/modes');
const { canPlayDaily, dateKey } = require('./game/daily');
const { formatAchievementUnlock } = require('./game/achievements');

const CATEGORIES = {
  world_cup: { label: '🌍 Чемпіонат світу', emoji: '🌍' },
  champions_league: { label: '🏆 Ліга чемпіонів', emoji: '🏆' },
  premier_league: { label: '🏴󠁧󠁢󠁥󠁮󠁧󠁿 АПЛ', emoji: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  la_liga: { label: '🇪🇸 Ла Ліга', emoji: '🇪🇸' },
  legends: { label: '⭐ Легенди', emoji: '⭐' },
  rules: { label: '📋 Правила', emoji: '📋' },
  ukraine: { label: '🇺🇦 Україна', emoji: '🇺🇦' },
  records: { label: '📊 Рекорди', emoji: '📊' },
  mixed: { label: '🎲 Змішаний', emoji: '🎲' },
};

const COMBO_TIER_2 = 5;
const COMBO_TIER_3 = 7;

const DIFFICULTY = {
  easy: { label: '🟢 Легко', emoji: '🟢' },
  medium: { label: '🟡 Середньо', emoji: '🟡' },
  hard: { label: '🔴 Складно', emoji: '🔴' },
  mixed: { label: '🎲 Будь-яка', emoji: '🎲' },
};

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function livesBar(lives, max) {
  return '❤️'.repeat(lives) + '🖤'.repeat(Math.max(0, max - lives));
}

function questionProgress(index, total, endless) {
  if (endless) return `Питання #${index}`;
  const filled = Math.round((index / total) * 10);
  const bar = '█'.repeat(filled) + '░'.repeat(10 - filled);
  return `${bar} ${index}/${total}`;
}

function welcome(name, profile) {
  const lvl = getLevelInfo(profile.xp);
  const dailyOk = canPlayDaily(profile);
  return (
    `⚽ <b>ФУТБОЛЬНИЙ КВІЗ PRO</b>\n` +
    `━━━━━━━━━━━━━━━━━━\n\n` +
    `👤 <b>${escapeHtml(name)}</b>\n` +
    `${profile.title} · Рівень <b>${profile.level}</b>\n` +
    `${xpBar(lvl.progress)} ${lvl.progress}%\n` +
    `🪙 <b>${profile.coins}</b> монет · ⭐ <b>${profile.xp}</b> XP\n\n` +
    (dailyOk
      ? `📆 <b>Щоденний челендж</b> доступний! Бонус XP + монети.\n\n`
      : `✅ Щоденку на сьогодні вже пройдено. Серія: <b>${profile.dailyStreak || 0}</b> дн.\n\n`) +
    `🎮 <b>Режими:</b> Класика · Бліц · Виживання · Рейтинг\n` +
    `💡 Під час гри: 50/50, +час, пропуск питання\n\n` +
    `Обери режим або швидкий старт!`
  );
}

function helpText() {
  return (
    `📖 <b>Довідка — як у справжній грі</b>\n\n` +
    `<b>Режими:</b>\n` +
    `⚽ <b>Класика</b> — 10 питань, 3 життя\n` +
    `⚡ <b>Бліц</b> — 15 сек, подвійні бали\n` +
    `💀 <b>Виживання</b> — грай, поки є життя\n` +
    `🏅 <b>Рейтинговий</b> — складні питання, x2 XP\n\n` +
    `<b>Під час раунду:</b>\n` +
    `❤️ Життя знімаються за помилку / таймаут\n` +
    `🔥 Серія 3+ → бонус · 5+ → COMBO x1.5 · 7+ → x2\n` +
    `🛟 50/50 · ⏱ +12 сек · ⏭ пропуск (1 раз кожен)\n\n` +
    `<b>Команди:</b>\n` +
    `/start /menu — головне\n` +
    `/daily — щоденний челендж\n` +
    `/achievements — трофеї\n` +
    `/stats /leaderboard\n` +
    `/cancel — вийти з гри`
  );
}

function formatStats(user, profile) {
  const accuracy =
    profile.totalAnswered > 0
      ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
      : 0;
  const lvl = getLevelInfo(profile.xp);
  return (
    `📊 <b>Профіль гравця</b>\n` +
    `━━━━━━━━━━━━━━━━━━\n\n` +
    `${profile.title} · Lv.<b>${profile.level}</b>\n` +
    `${xpBar(lvl.progress)} ${lvl.xpIntoLevel}/${lvl.xpNeeded || 'MAX'} XP\n\n` +
    `🪙 Монети: <b>${profile.coins}</b>\n` +
    `⭐ Всього XP: <b>${profile.xp}</b>\n` +
    `🎮 Ігор: <b>${profile.gamesPlayed}</b>\n` +
    `🏆 Рекорд: <b>${profile.bestScore}</b>\n` +
    `💀 Виживання (рекорд): <b>${profile.survivalBest}</b> питань\n` +
    `🎯 Точність: <b>${accuracy}%</b>\n` +
    `🔥 Найкраща серія: <b>${profile.bestStreak}</b>\n` +
    `🏅 Досягнення: <b>${profile.achievements.length}</b>\n` +
    `📆 Серія щоденок: <b>${profile.dailyStreak || 0}</b> дн.\n` +
    `📍 Місце в рейтингу: <b>${user.rank ? '#' + user.rank : '—'}</b>`
  );
}

function formatLeaderboard(entries) {
  if (!entries.length) {
    return '🏆 <b>Глобальний рейтинг</b>\n\nПоки порожньо — зіграй першим!';
  }
  const lines = entries.map((e, i) => {
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
    const title = e.title || '';
    return `${medal} <b>${escapeHtml(e.name)}</b> ${title}\n    Lv.${e.level} · ${e.xp} XP · рекорд ${e.bestScore}`;
  });
  return `🏆 <b>Топ-${entries.length} (за XP)</b>\n\n` + lines.join('\n\n');
}

function modesMenuText() {
  const lines = Object.values(MODES).map(
    (m) => `${m.emoji} <b>${m.label}</b>\n<i>${m.description}</i>`
  );
  return `🎮 <b>Обери режим гри</b>\n\n${lines.join('\n\n')}`;
}

function roundIntro(categoryKey, difficultyKey, mode, session) {
  const cat = CATEGORIES[categoryKey] || CATEGORIES.mixed;
  const diff = DIFFICULTY[difficultyKey] || DIFFICULTY.mixed;
  const m = MODES[mode] || MODES.classic;
  const qCount = session.isDaily ? 7 : m.endless ? '∞' : m.questions;
  return (
    `${m.emoji} <b>${m.label.toUpperCase()} — СТАРТ!</b>\n` +
    `━━━━━━━━━━━━━━━━━━\n\n` +
    (session.isDaily ? `📆 <b>Щоденний челендж</b> · ${dateKey()}\n` : '') +
    `📂 ${cat.label}\n` +
    `⚙️ ${diff.label}\n` +
    `❓ Питань: <b>${qCount}</b>\n` +
    `❤️ Життя: <b>${m.lives}</b>\n` +
    `⏱ Час: <b>${m.timeMs / 1000}</b> сек\n` +
    (m.pointMult > 1 ? `💎 Множник балів: <b>x${m.pointMult}</b>\n` : '') +
    (m.xpMult > 1 ? `⭐ Множник XP: <b>x${m.xpMult}</b>\n` : '') +
    `\n🛟 Доступні бонуси: 50/50 · +час · пропуск\n\n` +
    `Удачі! ⚽`
  );
}

function questionText(q, session) {
  const diff = DIFFICULTY[q.difficulty];
  const cat = CATEGORIES[q.category];
  const index = session.index + 1;
  const total = session.modeConfig.endless
    ? session.answered + session.lives
    : session.questions.length;
  const progress = questionProgress(
    index,
    session.isDaily ? 7 : session.questions.length,
    session.modeConfig.endless
  );

  let comboLine = '';
  if (session.streak >= COMBO_TIER_3) comboLine = '\n☄️ <b>MEGA COMBO x2!</b>';
  else if (session.streak >= COMBO_TIER_2) comboLine = '\n🔥 <b>COMBO x1.5!</b>';
  else if (session.streak >= 2) comboLine = `\n🔥 Серія: <b>${session.streak}</b>`;

  const sec = Math.ceil(session.answerTimeMs / 1000);

  return (
    `❓ <b>ПИТАННЯ</b>\n` +
    `${progress}\n` +
    `${livesBar(session.lives, session.maxLives)}\n\n` +
    `${cat?.emoji || '⚽'} ${diff?.emoji || ''} · ⏱ <b>${sec}с</b>\n\n` +
    `<b>${escapeHtml(q.question)}</b>${comboLine}\n\n` +
    `💰 Рахунок: <b>${session.score}</b>`
  );
}

function answerFeedback(correct, points, explanation, session) {
  if (correct) {
    let extra = '';
    if (session.comboMult >= 2) extra = ' ☄️ MEGA COMBO!';
    else if (session.comboMult >= 1.5) extra = ' 🔥 COMBO!';
    return (
      `✅ <b>ВІРНО!</b> +${points}${extra}\n` +
      `${livesBar(session.lives, session.maxLives)}\n\n` +
      `💡 <i>${escapeHtml(explanation)}</i>`
    );
  }
  return (
    `❌ <b>ПРОМАХ</b> · залишилось ${session.lives} ❤️\n` +
    `${livesBar(session.lives, session.maxLives)}\n\n` +
    `💡 <i>${escapeHtml(explanation)}</i>`
  );
}

function timeoutMessage(session) {
  return (
    `⏱ <b>ЧАС ВИЙШОВ!</b>\n` +
    `${livesBar(session.lives, session.maxLives)}`
  );
}

function roundSummary(result, meta) {
  const accuracy =
    result.answered > 0
      ? Math.round((result.correct / result.answered) * 100)
      : 0;
  let grade = '📚 Тренуйся ще!';
  if (accuracy >= 90) grade = '🏆 ЛЕГЕНДА ПОЛЯ!';
  else if (accuracy >= 70) grade = '⚽ СИЛЬНИЙ ГРАВЕЦЬ!';
  else if (accuracy >= 50) grade = '👍 НЕПОГАНО!';

  const mode = MODES[result.mode] || MODES.classic;
  let lines =
    `🏁 <b>РАУНД ЗАВЕРШЕНО</b>\n` +
    `━━━━━━━━━━━━━━━━━━\n\n` +
    `${mode.emoji} Режим: <b>${mode.label}</b>\n` +
    `💰 Бали: <b>${result.score}</b>\n` +
    `✅ Вірно: <b>${result.correct}</b> / ${result.answered}\n` +
    `🎯 Точність: <b>${accuracy}%</b>\n` +
    `🔥 Серія: <b>${result.maxStreak}</b>\n` +
    (result.livesLeft !== undefined ? `❤️ Життя: <b>${result.livesLeft}</b>\n` : '') +
    `\n${grade}\n`;

  if (result.isNewBest) lines += `\n🎉 <b>НОВИЙ ОСОБИСТИЙ РЕКОРД!</b>\n`;

  lines +=
    `\n━━━━━━━━━━━━━━━━━━\n` +
    `⭐ +<b>${meta.xpGain}</b> XP` +
    (meta.leveledUp ? ` · 🆙 <b>LEVEL UP!</b> ${meta.profile.title}` : '') +
    `\n🪙 +<b>${meta.coinsEarned}</b> монет · всього ${meta.profile.coins}`;

  lines += formatAchievementUnlock(meta.newAchievements || []);
  lines += `\n\nЗіграємо ще?`;

  return lines;
}

function dailyUnavailable() {
  return '✅ Ти вже пройшов щоденний челендж сьогодні. Повернись завтра!';
}

function powerupUsed(type) {
  const names = { fifty50: '50/50', extraTime: '+12 сек', skip: 'Пропуск' };
  return `🛟 Використано: <b>${names[type]}</b>`;
}

function alreadyInQuiz() {
  return '⚠️ У тебе вже йде гра. Заверши або /cancel';
}

function noActiveQuiz() {
  return 'ℹ️ Немає активної гри. /start або обери режим.';
}

module.exports = {
  CATEGORIES,
  DIFFICULTY,
  welcome,
  helpText,
  formatStats,
  formatLeaderboard,
  modesMenuText,
  roundIntro,
  questionText,
  answerFeedback,
  timeoutMessage,
  roundSummary,
  dailyUnavailable,
  powerupUsed,
  alreadyInQuiz,
  noActiveQuiz,
  escapeHtml,
};
