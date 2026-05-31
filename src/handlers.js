const {
  activeSessions,
  pendingMode,
  getProfile,
  applyRoundResult,
  getLeaderboard,
  getUserRank,
} = require('./store');
const {
  createSession,
  checkAnswer,
  handleTimeout,
  advance,
  getCurrentQuestion,
  buildResult,
  clearTimer,
  usePowerup,
} = require('./quiz');
const {
  mainMenu,
  modesKeyboard,
  categoryKeyboard,
  difficultyKeyboard,
  answerKeyboard,
  afterRoundKeyboard,
} = require('./keyboards');
const texts = require('./texts');
const { formatAchievementsList } = require('./game/achievements');
const { canPlayDaily } = require('./game/daily');
const { MODES } = require('./game/modes');

function displayName(from) {
  return [from.first_name, from.last_name].filter(Boolean).join(' ') || from.username || 'Гравець';
}

function sessionKey(ctx) {
  return String(ctx.from.id);
}

function hasActiveSession(ctx) {
  const s = activeSessions.get(sessionKey(ctx));
  return s && !s.finished;
}

function registerHandlers(bot) {
  async function sendMainMenu(ctx, extraText) {
    const name = displayName(ctx.from);
    const profile = getProfile(ctx.from.id, name);
    const text = extraText
      ? `${extraText}\n\n${texts.welcome(name, profile)}`
      : texts.welcome(name, profile);
    await ctx.reply(text, { parse_mode: 'HTML', ...mainMenu(profile) });
  }

  async function proceedAfterAnswer(ctx, session, feedbackText) {
    if (feedbackText) {
      await ctx.reply(feedbackText, { parse_mode: 'HTML' });
    }
    const done = advance(session);
    if (session.lives <= 0 || done) {
      await finishRound(ctx, session);
    } else {
      await sendQuestion(ctx, session);
    }
  }

  bot.start((ctx) => sendMainMenu(ctx));
  bot.help((ctx) => ctx.reply(texts.helpText(), { parse_mode: 'HTML' }));
  bot.command('menu', (ctx) => sendMainMenu(ctx));
  bot.command('help', (ctx) => ctx.reply(texts.helpText(), { parse_mode: 'HTML' }));

  bot.command('achievements', async (ctx) => {
    const profile = getProfile(ctx.from.id, displayName(ctx.from));
    await ctx.reply(formatAchievementsList(profile), { parse_mode: 'HTML' });
  });

  bot.command('daily', async (ctx) => {
    if (hasActiveSession(ctx)) return ctx.reply(texts.alreadyInQuiz());
    const profile = getProfile(ctx.from.id, displayName(ctx.from));
    if (!canPlayDaily(profile)) return ctx.reply(texts.dailyUnavailable());
    await startQuiz(ctx, 'mixed', 'mixed', 'classic', { isDaily: true });
  });

  bot.command('stats', async (ctx) => {
    const profile = getProfile(ctx.from.id, displayName(ctx.from));
    const rank = getUserRank(ctx.from.id);
    await ctx.reply(texts.formatStats({ rank }, profile), {
      parse_mode: 'HTML',
      ...mainMenu(profile),
    });
  });

  bot.command('leaderboard', async (ctx) => {
    const profile = getProfile(ctx.from.id, displayName(ctx.from));
    const entries = getLeaderboard();
    await ctx.reply(texts.formatLeaderboard(entries), {
      parse_mode: 'HTML',
      ...mainMenu(profile),
    });
  });

  bot.command('quiz', async (ctx) => {
    if (hasActiveSession(ctx)) return ctx.reply(texts.alreadyInQuiz());
    await startQuiz(ctx, 'mixed', 'mixed', 'classic');
  });

  bot.command('cancel', async (ctx) => {
    const key = sessionKey(ctx);
    const session = activeSessions.get(key);
    if (!session || session.finished) {
      return ctx.reply(texts.noActiveQuiz(), {
        ...mainMenu(getProfile(ctx.from.id, displayName(ctx.from))),
      });
    }
    endSession(key);
    await ctx.reply('🛑 Гру зупинено.', {
      ...mainMenu(getProfile(ctx.from.id, displayName(ctx.from))),
    });
  });

  bot.action('menu:main', async (ctx) => {
    await ctx.answerCbQuery();
    const name = displayName(ctx.from);
    const profile = getProfile(ctx.from.id, name);
    const text = texts.welcome(name, profile);
    await ctx
      .editMessageText(text, { parse_mode: 'HTML', ...mainMenu(profile) })
      .catch(() => sendMainMenu(ctx));
  });

  bot.action('menu:help', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.reply(texts.helpText(), { parse_mode: 'HTML' });
  });

  bot.action('menu:modes', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx
      .editMessageText(texts.modesMenuText(), {
        parse_mode: 'HTML',
        ...modesKeyboard(),
      })
      .catch(() =>
        ctx.reply(texts.modesMenuText(), { parse_mode: 'HTML', ...modesKeyboard() })
      );
  });

  bot.action('menu:stats', async (ctx) => {
    await ctx.answerCbQuery();
    const profile = getProfile(ctx.from.id, displayName(ctx.from));
    const rank = getUserRank(ctx.from.id);
    await ctx.reply(texts.formatStats({ rank }, profile), { parse_mode: 'HTML' });
  });

  bot.action('menu:leaderboard', async (ctx) => {
    await ctx.answerCbQuery();
    await ctx.reply(texts.formatLeaderboard(getLeaderboard()), {
      parse_mode: 'HTML',
    });
  });

  bot.action('menu:achievements', async (ctx) => {
    await ctx.answerCbQuery();
    const profile = getProfile(ctx.from.id, displayName(ctx.from));
    await ctx.reply(formatAchievementsList(profile), { parse_mode: 'HTML' });
  });

  bot.action('menu:category', async (ctx) => {
    await ctx.answerCbQuery();
    const mode = pendingMode.get(sessionKey(ctx)) || 'classic';
    await ctx
      .editMessageText('📂 <b>Обери категорію</b>', {
        parse_mode: 'HTML',
        ...categoryKeyboard(mode),
      })
      .catch(() =>
        ctx.reply('📂 <b>Обери категорію</b>', {
          parse_mode: 'HTML',
          ...categoryKeyboard(mode),
        })
      );
  });

  bot.action(/^mode:pick:(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const modeId = ctx.match[1];
    pendingMode.set(sessionKey(ctx), modeId);
    const m = MODES[modeId];
    await ctx
      .editMessageText(
        `${m.emoji} <b>${m.label}</b>\n\n📂 Обери категорію питань:`,
        { parse_mode: 'HTML', ...categoryKeyboard(modeId) }
      )
      .catch(() =>
        ctx.reply(`${m.label} — обери категорію:`, {
          ...categoryKeyboard(modeId),
        })
      );
  });

  bot.action(/^mode:(.+):quick$/, async (ctx) => {
    await ctx.answerCbQuery();
    if (hasActiveSession(ctx)) return ctx.reply(texts.alreadyInQuiz());
    await startQuiz(ctx, 'mixed', 'mixed', ctx.match[1]);
  });

  bot.action('daily:start', async (ctx) => {
    await ctx.answerCbQuery();
    if (hasActiveSession(ctx)) return ctx.reply(texts.alreadyInQuiz());
    const profile = getProfile(ctx.from.id, displayName(ctx.from));
    if (!canPlayDaily(profile)) return ctx.reply(texts.dailyUnavailable());
    await startQuiz(ctx, 'mixed', 'mixed', 'classic', { isDaily: true });
  });

  bot.action(/^cat:(.+):(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const modeId = ctx.match[1];
    const category = ctx.match[2];
    pendingMode.set(sessionKey(ctx), modeId);
    const catLabel = texts.CATEGORIES[category]?.label || category;
    await ctx
      .editMessageText(`📂 ${catLabel}\n\n⚙️ <b>Складність</b>`, {
        parse_mode: 'HTML',
        ...difficultyKeyboard(modeId, category),
      })
      .catch(() =>
        ctx.reply('⚙️ Обери складність', {
          ...difficultyKeyboard(modeId, category),
        })
      );
  });

  bot.action(/^diff:(.+):(.+):(.+)$/, async (ctx) => {
    await ctx.answerCbQuery();
    const modeId = ctx.match[1];
    const category = ctx.match[2];
    const difficulty = ctx.match[3];
    if (hasActiveSession(ctx)) return ctx.reply(texts.alreadyInQuiz());
    await startQuiz(ctx, category, difficulty, modeId);
  });

  bot.action('quiz:cancel', async (ctx) => {
    await ctx.answerCbQuery();
    endSession(sessionKey(ctx));
    const profile = getProfile(ctx.from.id, displayName(ctx.from));
    await ctx.reply('🛑 Гру зупинено.', { ...mainMenu(profile) });
  });

  bot.action(/^pwr:(.+):(fifty50|extraTime|skip)$/, async (ctx) => {
    const sid = ctx.match[1];
    const type = ctx.match[2];
    const key = sessionKey(ctx);
    const session = activeSessions.get(key);

    if (!session || session.finished || `${key}-${session.index}` !== sid) {
      await ctx.answerCbQuery('Недоступно');
      return;
    }

    const result = usePowerup(session, type);
    if (!result.ok) {
      await ctx.answerCbQuery('Вже використано');
      return;
    }
    await ctx.answerCbQuery('🛟');

    if (result.skipped) {
      await ctx.reply(texts.powerupUsed('skip'), { parse_mode: 'HTML' });
      const done = session.modeConfig.endless
        ? false
        : session.index >= session.questions.length;
      if (session.lives <= 0 || done) {
        await finishRound(ctx, session);
      } else {
        await sendQuestion(ctx, session);
      }
      return;
    }

    if (type === 'fifty50') {
      await ctx.reply(texts.powerupUsed('fifty50'), { parse_mode: 'HTML' });
      const q = getCurrentQuestion(session);
      const sidNew = `${key}-${session.index}`;
      await ctx.editMessageReplyMarkup(answerKeyboard(sidNew, q, session).reply_markup).catch(
        () => {}
      );
      return;
    }

    if (type === 'extraTime') {
      await ctx.reply(texts.powerupUsed('extraTime'), { parse_mode: 'HTML' });
      clearTimer(session);
      scheduleTimeout(ctx, session);
    }
  });

  bot.action(/^ans:(.+):(\d)$/, async (ctx) => {
    const sid = ctx.match[1];
    const optionIndex = Number(ctx.match[2]);
    const key = sessionKey(ctx);
    const session = activeSessions.get(key);

    if (!session || session.finished || String(session.userId) !== key) {
      await ctx.answerCbQuery('Сесія завершена');
      return;
    }
    if (`${key}-${session.index}` !== sid) {
      await ctx.answerCbQuery('Питання неактивне');
      return;
    }
    if (!session.waitingAnswer) {
      await ctx.answerCbQuery('Вже відповіли');
      return;
    }

    clearTimer(session);
    const { correct, points, question, gameOver } = checkAnswer(session, optionIndex);
    await ctx.answerCbQuery(correct ? '✅' : '❌').catch(() => {});

    const feedback = texts.answerFeedback(correct, points, question.explanation, session);
    if (gameOver) {
      await ctx.reply(feedback, { parse_mode: 'HTML' });
      await finishRound(ctx, session);
      return;
    }
    await proceedAfterAnswer(ctx, session, feedback);
  });

  async function startQuiz(ctx, category, difficulty, modeId = 'classic', options = {}) {
    const key = sessionKey(ctx);
    const session = createSession(ctx.from.id, category, difficulty, modeId, options);
    session.chatId = ctx.chat.id;
    activeSessions.set(key, session);

    await ctx.reply(texts.roundIntro(category, difficulty, modeId, session), {
      parse_mode: 'HTML',
    });
    await sendQuestion(ctx, session);
  }

  function scheduleTimeout(ctx, session) {
    const q = getCurrentQuestion(session);
    if (!q) return;
    session.timer = setTimeout(async () => {
      if (!session.waitingAnswer || session.finished) return;
      const { question, gameOver } = handleTimeout(session);
      try {
        await ctx.telegram.sendMessage(
          session.chatId,
          `${texts.timeoutMessage(session)}\n\n💡 <i>${texts.escapeHtml(question.explanation)}</i>`,
          { parse_mode: 'HTML' }
        );
      } catch {
        /* ignore */
      }
      if (gameOver) {
        await finishRound(ctx, session);
      } else {
        const done = advance(session);
        if (done) await finishRound(ctx, session);
        else await sendQuestion(ctx, session);
      }
    }, session.answerTimeMs);
  }

  async function sendQuestion(ctx, session) {
    const q = getCurrentQuestion(session);
    if (!q) {
      return finishRound(ctx, session);
    }

    session.waitingAnswer = true;
    session.visibleOptions = null;
    session.answerTimeMs = session.modeConfig.timeMs;
    session.questionStartedAt = Date.now();

    const sid = `${sessionKey(ctx)}-${session.index}`;
    const text = texts.questionText(q, session);

    const msg = await ctx.reply(text, {
      parse_mode: 'HTML',
      ...answerKeyboard(sid, q, session),
    });
    session.messageId = msg.message_id;
    scheduleTimeout(ctx, session);
  }

  async function finishRound(ctx, session) {
    session.finished = true;
    clearTimer(session);
    const result = buildResult(session);
    const name = displayName(ctx.from);
    const meta = applyRoundResult(ctx.from.id, name, result);
    result.isNewBest = meta.isNewBest;
    activeSessions.delete(sessionKey(ctx));

    await ctx.reply(texts.roundSummary(result, meta), {
      parse_mode: 'HTML',
      ...afterRoundKeyboard(),
    });
  }

  function endSession(key) {
    const session = activeSessions.get(key);
    if (session) {
      clearTimer(session);
      session.finished = true;
      activeSessions.delete(key);
    }
  }
}

module.exports = { registerHandlers };
