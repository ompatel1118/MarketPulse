const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const Task = require('../models/Task');
const User = require('../models/User');
const { checkDueTasks } = require('../services/notificationService');

test('notification indexes support per-user newest-first reads without a redundant user-only index', () => {
  const indexes = Notification.schema.indexes().map(([keys]) => keys);

  assert.ok(indexes.some((keys) => keys.userId === 1 && keys.createdAt === -1));
  assert.ok(!indexes.some((keys) => Object.keys(keys).length === 1 && keys.userId === 1));
});

test('due-task notifications use dedupe keys instead of an existence read per task', async (t) => {
  const previousReadyState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = previousReadyState; });

  const assignedTo = new mongoose.Types.ObjectId();
  const tasks = [
    { _id: new mongoose.Types.ObjectId(), assignedTo, title: 'Prepare proposal', dueDate: new Date('2026-12-08T10:00:00.000Z') },
    { _id: new mongoose.Types.ObjectId(), assignedTo, title: 'Review renewal', dueDate: new Date('2026-12-09T10:00:00.000Z') }
  ];
  let findOneCalls = 0;
  const created = [];

  t.mock.method(Task, 'find', async (filter) => {
    assert.deepEqual(filter.status, { $ne: 'Completed' });
    assert.ok(filter.dueDate.$gte instanceof Date);
    assert.ok(filter.dueDate.$lte instanceof Date);
    return tasks;
  });
  t.mock.method(User, 'findById', () => ({
    select() { return Promise.resolve({ preferences: { inAppNotifications: true } }); }
  }));
  t.mock.method(Notification, 'findOne', async () => { findOneCalls += 1; return null; });
  t.mock.method(Notification, 'create', async (data) => {
    created.push(data);
    return data;
  });

  await checkDueTasks();

  assert.equal(created.length, tasks.length);
  assert.deepEqual(created.map(({ dedupeKey }) => dedupeKey), tasks.map((task) => `task-due:${task._id}:${task.dueDate.toISOString().slice(0, 10)}`));
  assert.equal(findOneCalls, 0);
});
