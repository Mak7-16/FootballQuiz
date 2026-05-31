require('dotenv').config();
const { Telegraf } = require('telegraf');
const { registerHandlers } = require('./src/handlers');

const token = process.env.TELEGRAM_TOKEN?.trim();

if (!token) {
  console.error('Помилка: створи файл .env і додай рядок TELEGRAM_TOKEN=...');
  process.exit(1);
}

if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) {
  console.error(
    'Помилка: TELEGRAM_TOKEN має неправильний формат.\n' +
      'Правильний вигляд: 1234567890:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx\n' +
      'Отримай токен у Telegram → @BotFather → /newbot або /token'
  );
  process.exit(1);
}

const bot = new Telegraf(token);
registerHandlers(bot);

bot.catch((err, ctx) => {
  console.error('Bot error:', err.message);
  if (ctx?.reply) {
    ctx.reply('Сталася помилка. Спробуй /start або /quiz.').catch(() => {});
  }
});

const BOT_COMMANDS = [
  { command: 'start', description: 'Головне меню' },
  { command: 'daily', description: 'Щоденний челендж' },
  { command: 'quiz', description: 'Швидка гра' },
  { command: 'stats', description: 'Профіль і рівень' },
  { command: 'achievements', description: 'Досягнення' },
  { command: 'leaderboard', description: 'Рейтинг' },
  { command: 'help', description: 'Довідка' },
  { command: 'cancel', description: 'Вийти з гри' },
];

bot
  .launch()
  .then(async () => {
    await bot.telegram.setMyCommands(BOT_COMMANDS).catch(() => {});
    console.log('⚽ Football Quiz PRO запущено');
  })
  .catch((err) => {
    const code = err.response?.error_code;
    if (code === 401 || code === 404) {
      console.error(
        '\n❌ Telegram відхилив токен (недійсний або відкликаний).\n' +
          '1. Відкрий @BotFather у Telegram\n' +
          '2. Обери свого бота → Bot Settings → API Token (або /token)\n' +
          '3. Скопіюй новий токен у .env: TELEGRAM_TOKEN=...\n' +
          '4. Знову запусти: npm start\n'
      );
    } else {
      console.error('Помилка запуску:', err.message);
    }
    process.exit(1);
  });

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
