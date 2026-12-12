const notificationService = require('../services/notificationService');

const runDueTaskCheck = async (req, res, next) => {
  try {
    // The Vercel Hobby plan runs scheduled jobs once per day, so scan a
    // 48-hour window to avoid skipping reminders between daily invocations.
    await notificationService.checkDueTasks({ windowHours: 48, throwOnError: true });
    return res.status(200).json({ status: 'ok', message: 'Due-task reminders checked' });
  } catch (error) {
    return next(error);
  }
};

module.exports = { runDueTaskCheck };
