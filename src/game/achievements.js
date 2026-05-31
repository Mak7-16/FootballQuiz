const ACHIEVEMENTS = {
  first_game: { id: 'first_game', icon: '🎮', name: 'Перший свисток', desc: 'Зіграй першу гру' },
  first_perfect: { id: 'first_perfect', icon: '💯', name: 'Ідеал', desc: '100% точність у раунді (5+ питань)' },
  streak_5: { id: 'streak_5', icon: '🔥', name: 'Гаряча серія', desc: '5 правильних поспіль' },
  streak_10: { id: 'streak_10', icon: '☄️', name: 'Вогняний шторм', desc: '10 правильних поспіль' },
  score_150: { id: 'score_150', icon: '💰', name: 'Бомбардир', desc: '150+ балів за раунд' },
  score_250: { id: 'score_250', icon: '🚀', name: 'Ракета', desc: '250+ балів за раунд' },
  survival_15: { id: 'survival_15', icon: '💀', name: 'Виживший', desc: '15+ питань у режимі Виживання' },
  games_25: { id: 'games_25', icon: '📅', name: 'Ветеран', desc: '25 ігор загалом' },
  daily_3: { id: 'daily_3', icon: '📆', name: 'Фанат челенджу', desc: '3-денна серія щоденок' },
  level_5: { id: 'level_5', icon: '⭐', name: 'Зірка ліги', desc: 'Досягни 5 рівня' },
  level_10: { id: 'level_10', icon: '🐐', name: 'GOAT', desc: 'Досягни 10 рівня' },
  blitz_win: { id: 'blitz_win', icon: '⚡', name: 'Блискавка', desc: 'Перемога в режимі Бліц' },
};

function checkAchievements(profile, result, ctx) {
  const unlocked = [];
  const has = (id) => profile.achievements.includes(id);
  const add = (id) => {
    if (!has(id)) {
      profile.achievements.push(id);
      unlocked.push(ACHIEVEMENTS[id]);
    }
  };

  if (profile.gamesPlayed >= 1) add('first_game');
  if (result.maxStreak >= 5) add('streak_5');
  if (result.maxStreak >= 10) add('streak_10');
  if (result.score >= 150) add('score_150');
  if (result.score >= 250) add('score_250');
  if (result.mode === 'survival' && result.answered >= 15) add('survival_15');
  if (profile.gamesPlayed >= 25) add('games_25');
  if (profile.dailyStreak >= 3) add('daily_3');
  if (profile.level >= 5) add('level_5');
  if (profile.level >= 10) add('level_10');
  if (result.mode === 'blitz' && result.correct >= 10) add('blitz_win');
  if (
    result.answered >= 5 &&
    result.correct === result.answered
  ) {
    add('first_perfect');
  }

  return unlocked;
}

function formatAchievementUnlock(list) {
  if (!list.length) return '';
  return (
    '\n\n🏅 <b>Нові досягнення!</b>\n' +
    list.map((a) => `${a.icon} <b>${a.name}</b> — ${a.desc}`).join('\n')
  );
}

function formatAchievementsList(profile) {
  const ids = Object.keys(ACHIEVEMENTS);
  const lines = ids.map((id) => {
    const a = ACHIEVEMENTS[id];
    const ok = profile.achievements.includes(id);
    return `${ok ? '✅' : '🔒'} ${a.icon} <b>${a.name}</b>${ok ? '' : ` <i>(${a.desc})</i>`}`;
  });
  const count = profile.achievements.length;
  return `🏅 <b>Досягнення</b> (${count}/${ids.length})\n\n${lines.join('\n')}`;
}

module.exports = {
  ACHIEVEMENTS,
  checkAchievements,
  formatAchievementUnlock,
  formatAchievementsList,
};
