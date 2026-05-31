const { QUESTIONS } = require('../data/questions');

function dateKey(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

function seededShuffle(arr, seed) {
  const a = [...arr];
  let s = seed;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function hashDate(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function getDailyQuestions(count = 7) {
  const key = dateKey();
  const seed = hashDate(`football-quiz-${key}`);
  return seededShuffle(QUESTIONS, seed).slice(0, count);
}

function canPlayDaily(profile) {
  return profile.dailyLastPlayed !== dateKey();
}

module.exports = { dateKey, getDailyQuestions, canPlayDaily };
