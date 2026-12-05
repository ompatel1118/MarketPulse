const Notification = require('../models/Notification');
const Task = require('../models/Task');

let io;

const setNotificationSocket = (socketServer) => {
  io = socketServer;
};

const createNotification = async (data) => {
  const notification = await Notification.create(data);
  if (io) {
    io.to(String(data.userId)).emit('notification', notification);
  }
  return notification;
};

const startTaskDueCheck = () => {
  const checkDueTasks = async () => {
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
            link: `/tasks/${task._id}`
          });
        }
      }
    } catch (error) {
      console.error('Task due notification check failed:', error.message);
    }
  };

  checkDueTasks();
  setInterval(checkDueTasks, 60 * 60 * 1000);
};

module.exports = { createNotification, setNotificationSocket, startTaskDueCheck };
