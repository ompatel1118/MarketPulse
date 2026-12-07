const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const Task = require('../models/Task');
const User = require('../models/User');

let io;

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

const startTaskDueCheck = () => {
  const checkDueTasks = async () => {
    if (mongoose.connection.readyState !== 1) return;
    try {
      const now = new Date();
      const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const tasks = await Task.find({
        status: { $ne: 'Completed' },
        dueDate: { $gte: now, $lte: in24Hours }
      });

      for (const task of tasks) {
        const existing = await Notification.findOne({
          userId: task.assignedTo,
          type: 'task_due_soon',
          link: `/tasks/${task._id}`,
          createdAt: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
        });
        if (!existing) {
          await createNotification({
            userId: task.assignedTo,
            type: 'task_due_soon',
            message: `Task due soon: ${task.title}`,
            link: `/tasks/${task._id}`,
            relatedTask: task._id,
            dedupeKey: `task-due:${task._id}:${now.toISOString().slice(0, 10)}`
          });
        }
      }
    } catch (error) {
      console.error('Task due notification check failed:', error.message);
    }
  };

  checkDueTasks();
  const timer = setInterval(checkDueTasks, 60 * 60 * 1000);
  timer.unref();
};

module.exports = { createNotification, publishNotification, setNotificationSocket, startTaskDueCheck };
