const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const Task = require('../models/Task');
const User = require('../models/User');

let io;
let dueTaskCheckTimer;
let dueTaskCheckInFlight;

const setNotificationSocket = (socketServer) => {
  io = socketServer;
};

const createNotification = async (data, { session, publish = true } = {}) => {
  let recipientQuery = User.findById(data.userId).select('preferences.inAppNotifications');
  if (session) recipientQuery = recipientQuery.session(session);
  const recipient = await recipientQuery;
  if (!recipient || recipient.preferences?.inAppNotifications === false) return null;
  let notification;
  try {
    const created = session ? await Notification.create([data], { session }) : await Notification.create(data);
    notification = Array.isArray(created) ? created[0] : created;
  } catch (error) {
    if (error.code === 11000 && data.dedupeKey) return Notification.findOne({ dedupeKey: data.dedupeKey });
    throw error;
  }
  if (publish) publishNotification(notification);
  return notification;
};

const publishNotification = (notification) => {
  if (!io || !notification) return;
  try {
    io.to(String(notification.userId)).emit('notification', notification);
  } catch (error) {
    console.error(`Notification publish failed (${error.name || 'Error'})`);
  }
};

const DUE_NOTIFICATION_BATCH_SIZE = 500;
const dueNotificationKey = (task) => `task-due:${task._id}:${new Date(task.dueDate).toISOString()}`;
const dueNotificationLookupKeys = (task, now) => {
  const today = now.toISOString().slice(0, 10);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return [dueNotificationKey(task), `task-due:${task._id}:${today}`, `task-due:${task._id}:${yesterday}`];
};

const checkDueTasks = async ({ windowHours = 24, throwOnError = false } = {}) => {
  if (mongoose.connection.readyState !== 1) {
    if (throwOnError) throw new Error('MongoDB is unavailable for the due-task reminder check');
    return;
  }
  try {
    const now = new Date();
    const dueBefore = new Date(now.getTime() + windowHours * 60 * 60 * 1000);
    const tasks = await Task.find({
      status: { $ne: 'Completed' },
      dueDate: { $gte: now, $lte: dueBefore }
    }).select('_id assignedTo title dueDate').lean();

    for (let start = 0; start < tasks.length; start += DUE_NOTIFICATION_BATCH_SIZE) {
      const batch = tasks.slice(start, start + DUE_NOTIFICATION_BATCH_SIZE);
      const exactKeys = new Set(batch.map(dueNotificationKey));
      const lookupKeys = new Set(batch.flatMap((task) => dueNotificationLookupKeys(task, now)));
      const legacyKeys = new Set([...lookupKeys].filter((key) => !exactKeys.has(key)));
      const notificationsByKey = await Notification.find({ dedupeKey: { $in: [...lookupKeys] } })
        .select('dedupeKey createdAt').lean();
      const existingExactKeys = new Set();
      const recentLegacyKeys = new Set();
      const legacyCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      for (const notification of notificationsByKey) {
        if (exactKeys.has(notification.dedupeKey)) existingExactKeys.add(notification.dedupeKey);
        else if (legacyKeys.has(notification.dedupeKey) && new Date(notification.createdAt) >= legacyCutoff) {
          recentLegacyKeys.add(notification.dedupeKey);
        }
      }

      for (const task of batch) {
        const dedupeKey = dueNotificationKey(task);
        const recentLegacyMatch = dueNotificationLookupKeys(task, now).some((key) => recentLegacyKeys.has(key));
        if (existingExactKeys.has(dedupeKey) || recentLegacyMatch) continue;
        await createNotification({
          userId: task.assignedTo,
          type: 'task_due_soon',
          message: `Task due soon: ${task.title}`,
          link: `/tasks/${task._id}`,
          relatedTask: task._id,
          dedupeKey
        });
      }
    }
  } catch (error) {
    console.error('Task due notification check failed:', error.message);
    if (throwOnError) throw error;
  }
};

const runDueTaskCheck = () => {
  if (dueTaskCheckInFlight) return dueTaskCheckInFlight;
  dueTaskCheckInFlight = checkDueTasks().finally(() => { dueTaskCheckInFlight = null; });
  return dueTaskCheckInFlight;
};

const startTaskDueCheck = () => {
  if (dueTaskCheckTimer) return dueTaskCheckTimer;
  runDueTaskCheck();
  dueTaskCheckTimer = setInterval(runDueTaskCheck, 60 * 60 * 1000);
  dueTaskCheckTimer.unref();
  return dueTaskCheckTimer;
};

const stopTaskDueCheck = async () => {
  if (dueTaskCheckTimer) clearInterval(dueTaskCheckTimer);
  dueTaskCheckTimer = undefined;
  if (dueTaskCheckInFlight) await dueTaskCheckInFlight;
};

module.exports = { createNotification, publishNotification, setNotificationSocket, checkDueTasks, startTaskDueCheck, stopTaskDueCheck };
