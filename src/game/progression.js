const LEVELS = [
  { level: 1, xp: 0, title: '🌱 Новачок', titleShort: 'Новачок' },
  { level: 2, xp: 100, title: '⚽ Юніор', titleShort: 'Юніор' },
  { level: 3, xp: 250, title: '🥅 Аматор', titleShort: 'Аматор' },
  { level: 4, xp: 500, title: '🎯 Профі', titleShort: 'Профі' },
  { level: 5, xp: 900, title: '⭐ Зірка', titleShort: 'Зірка' },
  { level: 6, xp: 1400, title: '🏆 Майстер', titleShort: 'Майстер' },
  { level: 7, xp: 2100, title: '👑 Еліта', titleShort: 'Еліта' },
  { level: 8, xp: 3000, title: '🔥 Легенда', titleShort: 'Легенда' },
  { level: 9, xp: 4200, title: '💎 Ікона', titleShort: 'Ікона' },
  { level: 10, xp: 6000, title: '🐐 GOAT', titleShort: 'GOAT' },
];

function getLevelInfo(xp) {
  let current = LEVELS[0];
  let next = LEVELS[1] || null;
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (xp >= LEVELS[i].xp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] || null;
      break;
    }
  }
  const xpIntoLevel = xp - current.xp;
  const xpNeeded = next ? next.xp - current.xp : 0;
  const progress = next ? Math.min(100, Math.round((xpIntoLevel / xpNeeded) * 100)) : 100;
  return { current, next, xpIntoLevel, xpNeeded, progress };
}

function xpBar(progress, width = 10) {
  const filled = Math.round((progress / 100) * width);
  return '▰'.repeat(filled) + '▱'.repeat(width - filled);
}

function calcRoundXp(result, modeConfig) {
  const base = result.correct * 12 + result.maxStreak * 3;
  const finishBonus = result.answered > 0 ? Math.round((result.correct / result.answered) * 40) : 0;
  const modeBonus = Math.round(result.score * 0.15);
  return Math.round((base + finishBonus + modeBonus) * (modeConfig.xpMult || 1));
}

function calcCoinsEarned(result, modeConfig, isDaily) {
  let coins = Math.round(result.score / 8) + result.correct * 2;
  if (result.correct === result.answered && result.answered >= 5) coins += 25;
  if (isDaily) coins += 30;
  return Math.max(5, Math.round(coins * (modeConfig.pointMult > 1 ? 1.2 : 1)));
}

function applyXp(profile, xpGain) {
  const before = getLevelInfo(profile.xp);
  profile.xp += xpGain;
  const after = getLevelInfo(profile.xp);
  return {
    xpGain,
    leveledUp: after.current.level > before.current.level,
    before,
    after,
  };
}

module.exports = {
  LEVELS,
  getLevelInfo,
  xpBar,
  calcRoundXp,
  calcCoinsEarned,
  applyXp,
};
