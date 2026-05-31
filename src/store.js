const fs = require('fs');
const path = require('path');
const { DATA_DIR, USERS_FILE, LEADERBOARD_SIZE, STARTING_COINS } = require('./config');
const { getLevelInfo, applyXp, calcRoundXp, calcCoinsEarned } = require('./game/progression');
const { checkAchievements } = require('./game/achievements');
const { dateKey } = require('./game/daily');
const { getMode } = require('./game/modes');
const { DAILY_BONUS_COINS, DAILY_BONUS_XP } = require('./config');

const filePath = path.join(DATA_DIR, USERS_FILE);

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify({ users: {} }, null, 2), 'utf8');
  }
}

function load() {
  ensureDataFile();
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return { users: {} };
  }
}

function save(data) {
  ensureDataFile();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function defaultProfile() {
  return {
    name: '',
    gamesPlayed: 0,
    bestScore: 0,
    totalScore: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    bestStreak: 0,
    xp: 0,
    level: 1,
    title: '🌱 Новачок',
    coins: STARTING_COINS,
    achievements: [],
    dailyLastPlayed: null,
    dailyStreak: 0,
    dailyBestScore: 0,
    survivalBest: 0,
    modeStats: {},
    updatedAt: null,
  };
}

function migrateProfile(p) {
  const base = defaultProfile();
  for (const key of Object.keys(base)) {
    if (p[key] === undefined) p[key] = base[key];
  }
  const info = getLevelInfo(p.xp);
  p.level = info.current.level;
  p.title = info.current.title;
  return p;
}

function getProfile(userId, displayName) {
  const data = load();
  const key = String(userId);
  if (!data.users[key]) {
    data.users[key] = defaultProfile();
  }
  const p = migrateProfile(data.users[key]);
  if (displayName && (!p.name || p.name === 'Гравець')) {
    p.name = displayName;
  }
  data.users[key] = p;
  save(data);
  return p;
}

function applyRoundResult(userId, displayName, result) {
  const data = load();
  const key = String(userId);
  const profile = migrateProfile(data.users[key] || defaultProfile());
  profile.name = displayName || profile.name || 'Гравець';

  const modeConfig = getMode(result.mode || 'classic');
  const isNewBest = result.score > profile.bestScore;
  const isDaily = result.isDaily === true;

  profile.gamesPlayed += 1;
  profile.totalScore += result.score;
  profile.totalCorrect += result.correct;
  profile.totalAnswered += result.answered;
  if (isNewBest) profile.bestScore = result.score;
  if (result.maxStreak > profile.bestStreak) profile.bestStreak = result.maxStreak;

  if (result.mode === 'survival' && result.answered > profile.survivalBest) {
    profile.survivalBest = result.answered;
  }

  if (!profile.modeStats[result.mode]) {
    profile.modeStats[result.mode] = { played: 0, bestScore: 0 };
  }
  profile.modeStats[result.mode].played += 1;
  if (result.score > profile.modeStats[result.mode].bestScore) {
    profile.modeStats[result.mode].bestScore = result.score;
  }

  let coinsEarned = calcCoinsEarned(result, modeConfig, isDaily);
  let xpGain = calcRoundXp(result, modeConfig);

  if (isDaily) {
    const today = dateKey();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = dateKey(yesterday);
    if (profile.dailyLastPlayed === yKey) {
      profile.dailyStreak = (profile.dailyStreak || 0) + 1;
    } else if (profile.dailyLastPlayed !== today) {
      profile.dailyStreak = 1;
    }
    profile.dailyLastPlayed = today;
    coinsEarned += DAILY_BONUS_COINS;
    xpGain += DAILY_BONUS_XP;
    if (result.score > profile.dailyBestScore) profile.dailyBestScore = result.score;
  }

  profile.coins += coinsEarned;
  const xpResult = applyXp(profile, xpGain);
  profile.level = xpResult.after.current.level;
  profile.title = xpResult.after.current.title;

  const newAchievements = checkAchievements(profile, result, { profile });
  profile.updatedAt = new Date().toISOString();
  data.users[key] = profile;
  save(data);

  return {
    profile,
    isNewBest,
    coinsEarned,
    xpGain,
    xpResult,
    newAchievements,
    leveledUp: xpResult.leveledUp,
  };
}

function getLeaderboard() {
  const data = load();
  return Object.entries(data.users)
    .map(([, p]) => migrateProfile(p))
    .filter((p) => p.gamesPlayed > 0)
    .sort((a, b) => b.xp - a.xp || b.bestScore - a.bestScore)
    .slice(0, LEADERBOARD_SIZE);
}

function getUserRank(userId) {
  const data = load();
  const sorted = Object.entries(data.users)
    .map(([id, p]) => ({ id, ...migrateProfile(p) }))
    .filter((p) => p.gamesPlayed > 0)
    .sort((a, b) => b.xp - a.xp || b.bestScore - a.bestScore);
  const idx = sorted.findIndex((p) => p.id === String(userId));
  return idx >= 0 ? idx + 1 : null;
}

/** @type {Map<string, object>} */
const activeSessions = new Map();

/** @type {Map<string, string>} */
const pendingMode = new Map();

module.exports = {
  getProfile,
  applyRoundResult,
  getLeaderboard,
  getUserRank,
  activeSessions,
  pendingMode,
  migrateProfile,
};
