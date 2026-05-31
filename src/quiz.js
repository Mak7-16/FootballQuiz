const { QUESTIONS } = require('./data/questions');
const {
  POINTS,
  STREAK_BONUS,
  STREAK_MIN,
  COMBO_TIER_2,
  COMBO_TIER_3,
  COMBO_MULT_2,
  COMBO_MULT_3,
  POWERUPS_PER_ROUND,
  EXTRA_TIME_MS,
} = require('./config');
const { getMode } = require('./game/modes');
const { getDailyQuestions } = require('./game/daily');

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function filterQuestions(category, difficulty, count, hardBias = false) {
  let pool = QUESTIONS;
  if (category && category !== 'mixed') {
    pool = pool.filter((q) => q.category === category);
  }
  if (difficulty && difficulty !== 'mixed') {
    pool = pool.filter((q) => q.difficulty === difficulty);
  } else if (hardBias) {
    const hard = pool.filter((q) => q.difficulty === 'hard');
    const medium = pool.filter((q) => q.difficulty === 'medium');
    pool = shuffle([...hard, ...hard, ...medium]);
  }
  if (pool.length < count) {
    pool = QUESTIONS.filter(
      (q) =>
        (!category || category === 'mixed' || q.category === category) &&
        (!difficulty || difficulty === 'mixed' || q.difficulty === difficulty)
    );
  }
  if (pool.length < count) pool = [...QUESTIONS];
  return shuffle(pool).slice(0, count);
}

function createSession(userId, category, difficulty, modeId = 'classic', options = {}) {
  const mode = getMode(modeId);
  const count = options.isDaily ? 7 : mode.endless ? 20 : mode.questions;
  const questions = options.isDaily
    ? getDailyQuestions(count)
    : filterQuestions(category, difficulty, count, mode.hardBias);

  return {
    userId,
    mode: mode.id,
    category: category || 'mixed',
    difficulty: difficulty || 'mixed',
    isDaily: !!options.isDaily,
    questions,
    index: 0,
    score: 0,
    correct: 0,
    answered: 0,
    streak: 0,
    maxStreak: 0,
    lives: mode.lives,
    maxLives: mode.lives,
    comboMult: 1,
    waitingAnswer: false,
    timer: null,
    messageId: null,
    finished: false,
    answerTimeMs: mode.timeMs,
    pointMult: mode.pointMult,
    modeConfig: mode,
    powerups: { ...POWERUPS_PER_ROUND },
    powerupsUsed: { fifty50: false, extraTime: false, skip: false },
    visibleOptions: null,
    questionStartedAt: null,
  };
}

function refillSurvivalQuestions(session) {
  if (session.index >= session.questions.length - 3) {
    const more = filterQuestions(
      session.category,
      session.difficulty,
      10,
      session.modeConfig.hardBias
    );
    session.questions.push(...more);
  }
}

function getCurrentQuestion(session) {
  if (session.modeConfig.endless) refillSurvivalQuestions(session);
  return session.questions[session.index];
}

function getComboMult(streak) {
  if (streak >= COMBO_TIER_3) return COMBO_MULT_3;
  if (streak >= COMBO_TIER_2) return COMBO_MULT_2;
  return 1;
}

function calcPoints(difficulty, streak, pointMult = 1) {
  const base = POINTS[difficulty] || POINTS.medium;
  const bonus = streak >= STREAK_MIN ? STREAK_BONUS : 0;
  const combo = getComboMult(streak);
  return Math.round((base + bonus) * combo * pointMult);
}

function applyFiftyFifty(question) {
  const wrong = question.options
    .map((_, i) => i)
    .filter((i) => i !== question.correctIndex);
  const keepWrong = wrong[Math.floor(Math.random() * wrong.length)];
  return [question.correctIndex, keepWrong].sort((a, b) => a - b);
}

function loseLife(session) {
  session.lives -= 1;
  session.streak = 0;
  session.comboMult = 1;
  return session.lives <= 0;
}

function checkAnswer(session, optionIndex) {
  const q = session.questions[session.index];
  const correct = optionIndex === q.correctIndex;
  let points = 0;
  let gameOver = false;

  if (correct) {
    session.streak += 1;
    session.comboMult = getComboMult(session.streak);
    if (session.streak > session.maxStreak) session.maxStreak = session.streak;
    points = calcPoints(q.difficulty, session.streak, session.pointMult);
    session.score += points;
    session.correct += 1;
  } else {
    gameOver = loseLife(session);
  }
  session.answered += 1;
  session.waitingAnswer = false;
  session.visibleOptions = null;

  return { correct, points, question: q, gameOver };
}

function handleTimeout(session) {
  const q = session.questions[session.index];
  const gameOver = loseLife(session);
  session.answered += 1;
  session.waitingAnswer = false;
  session.visibleOptions = null;
  return { question: q, gameOver };
}

function advance(session) {
  session.index += 1;
  if (session.modeConfig.endless) {
    return session.lives <= 0;
  }
  return session.index >= session.questions.length;
}

function buildResult(session) {
  return {
    score: session.score,
    correct: session.correct,
    answered: session.answered,
    maxStreak: session.maxStreak,
    mode: session.mode,
    isDaily: session.isDaily,
    livesLeft: session.lives,
  };
}

function clearTimer(session) {
  if (session.timer) {
    clearTimeout(session.timer);
    session.timer = null;
  }
}

function usePowerup(session, type) {
  if (!session.powerups[type] || session.powerupsUsed[type] || !session.waitingAnswer) {
    return { ok: false };
  }
  const q = getCurrentQuestion(session);
  if (!q) return { ok: false };

  session.powerupsUsed[type] = true;

  if (type === 'fifty50') {
    session.visibleOptions = applyFiftyFifty(q);
    return { ok: true, type, question: q };
  }
  if (type === 'extraTime') {
    clearTimer(session);
    session.answerTimeMs += EXTRA_TIME_MS;
    return { ok: true, type, extraMs: EXTRA_TIME_MS };
  }
  if (type === 'skip') {
    clearTimer(session);
    session.waitingAnswer = false;
    session.visibleOptions = null;
    session.index += 1;
    return { ok: true, type, skipped: true };
  }
  return { ok: false };
}

module.exports = {
  createSession,
  checkAnswer,
  handleTimeout,
  advance,
  getCurrentQuestion,
  buildResult,
  clearTimer,
  usePowerup,
  getComboMult,
};
