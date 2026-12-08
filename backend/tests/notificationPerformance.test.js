const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const Task = require('../models/Task');
const User = require('../models/User');
const { checkDueTasks, createNotification, setNotificationSocket } = require('../services/notificationService');

test('notification indexes support per-user newest-first reads without a redundant user-only index', () => {
  const indexes = Notification.schema.indexes().map(([keys]) => keys);

  assert.ok(indexes.some((keys) => keys.userId === 1 && keys.createdAt === -1));
  assert.ok(!indexes.some((keys) => Object.keys(keys).length === 1 && keys.userId === 1));
});

test('due-task reminders use bounded key lookups, dedupe repeated runs, and allow due-date changes', async (t) => {
  const previousReadyState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = previousReadyState; });

  const assignedTo = new mongoose.Types.ObjectId();
  const originalDueDate = new Date(Date.now() + 4 * 60 * 60 * 1000);
  const tasks = Array.from({ length: 501 }, (_, index) => ({
    _id: new mongoose.Types.ObjectId(),
    assignedTo,
    title: `Prepare proposal ${index}`,
    dueDate: new Date(originalDueDate)
  }));
  let createAttempts = 0;
  let findOneCalls = 0;
  let keyLookupCalls = 0;
  let taskQueryCalls = 0;
  let userLookupCalls = 0;
  const stored = new Map();
  const created = [];

  t.mock.method(Task, 'find', (filter) => {
    taskQueryCalls += 1;
    assert.deepEqual(filter.status, { $ne: 'Completed' });
    assert.ok(filter.dueDate.$gte instanceof Date);
    assert.ok(filter.dueDate.$lte instanceof Date);
    return {
      select(fields) {
        assert.equal(fields, '_id assignedTo title dueDate');
        return this;
      },
      lean() { return Promise.resolve(tasks); }
    };
  });
  t.mock.method(User, 'findById', () => {
    userLookupCalls += 1;
    return {
      select() { return Promise.resolve({ preferences: { inAppNotifications: true } }); }
    };
  });
  t.mock.method(Notification, 'findOne', async ({ dedupeKey }) => {
    findOneCalls += 1;
    return stored.get(dedupeKey) || null;
  });
  t.mock.method(Notification, 'find', (filter) => {
    keyLookupCalls += 1;
    assert.ok(filter.dedupeKey.$in.length <= 1500);
    return {
      select(fields) {
        assert.equal(fields, 'dedupeKey createdAt');
        return this;
      },
      lean() {
        return Promise.resolve(filter.dedupeKey.$in
          .filter((key) => stored.has(key))
          .map((dedupeKey) => ({ dedupeKey, createdAt: stored.get(dedupeKey).createdAt })));
      }
    };
  });
  t.mock.method(Notification, 'create', async (data) => {
    createAttempts += 1;
    if (stored.has(data.dedupeKey)) throw Object.assign(new Error('duplicate key'), { code: 11000 });
    const record = { ...data, createdAt: new Date() };
    stored.set(data.dedupeKey, record);
    created.push(data);
    return data;
  });

  await checkDueTasks();
  assert.equal(taskQueryCalls, 1);
  assert.equal(keyLookupCalls, 2, '501 tasks use two bounded key lookups of at most 500 keys');
  assert.equal(findOneCalls, 0, 'normal runs do not use duplicate-key recovery reads');
  assert.equal(createAttempts, tasks.length);
  assert.equal(userLookupCalls, tasks.length);

  await checkDueTasks();
  assert.equal(taskQueryCalls, 2);
  assert.equal(keyLookupCalls, 4);
  assert.equal(findOneCalls, 0);
  assert.equal(createAttempts, tasks.length, 'already-notified tasks do not attempt duplicate inserts');
  assert.equal(stored.size, tasks.length, 'repeated runs do not create duplicate notifications');

  tasks[0].dueDate = new Date(originalDueDate.getTime() + 30 * 60 * 1000);
  await checkDueTasks();
  assert.equal(taskQueryCalls, 3);
  assert.equal(keyLookupCalls, 6);
  assert.equal(findOneCalls, 0);
  assert.equal(stored.size, tasks.length + 1, 'a changed due date may receive its own reminder');
  assert.equal(createAttempts, tasks.length + 1);
  const createdKeys = new Set(created.map(({ dedupeKey }) => dedupeKey));
  assert.equal(createdKeys.size, tasks.length + 1);
  assert.ok(createdKeys.has(`task-due:${tasks[0]._id}:${originalDueDate.toISOString()}`));
  assert.ok(createdKeys.has(`task-due:${tasks[0]._id}:${tasks[0].dueDate.toISOString()}`));
  assert.equal(userLookupCalls, tasks.length + 1, 'recipient lookups happen only for newly created reminders');
});

test('recent legacy date-key reminders suppress duplicates only within the compatibility window', async (t) => {
  const previousReadyState = mongoose.connection.readyState;
  mongoose.connection.readyState = 1;
  t.after(() => { mongoose.connection.readyState = previousReadyState; });

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const assignedTo = new mongoose.Types.ObjectId();
  const recentlyRemindedTask = {
    _id: new mongoose.Types.ObjectId(), assignedTo, title: 'Recent legacy reminder',
    dueDate: new Date(now.getTime() + 4 * 60 * 60 * 1000)
  };
  const staleLegacyTask = {
    _id: new mongoose.Types.ObjectId(), assignedTo, title: 'Stale legacy reminder',
    dueDate: new Date(now.getTime() + 5 * 60 * 60 * 1000)
  };
  const legacyRecords = new Map([
    [`task-due:${recentlyRemindedTask._id}:${today}`, { createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000) }],
    [`task-due:${staleLegacyTask._id}:${today}`, { createdAt: new Date(now.getTime() - 25 * 60 * 60 * 1000) }]
  ]);
  let notificationCreates = 0;
  let recipientLookups = 0;

  t.mock.method(Task, 'find', () => ({
    select() { return this; },
    lean() { return Promise.resolve([recentlyRemindedTask, staleLegacyTask]); }
  }));
  t.mock.method(Notification, 'find', (filter) => ({
    select(fields) {
      assert.equal(fields, 'dedupeKey createdAt');
      return this;
    },
    lean() {
      assert.ok(filter.dedupeKey.$in.includes(`task-due:${recentlyRemindedTask._id}:${today}`));
      return Promise.resolve(filter.dedupeKey.$in
        .filter((key) => legacyRecords.has(key))
        .map((dedupeKey) => ({ dedupeKey, ...legacyRecords.get(dedupeKey) })));
    }
  }));
  t.mock.method(User, 'findById', () => {
    recipientLookups += 1;
    return { select() { return Promise.resolve({ preferences: { inAppNotifications: true } }); } };
  });
  t.mock.method(Notification, 'create', async (data) => {
    notificationCreates += 1;
    return data;
  });

  await checkDueTasks();
  assert.equal(recipientLookups, 1, 'only the reminder outside the compatibility window is created');
  assert.equal(notificationCreates, 1);
});

test('concurrent duplicate-key handling returns the existing notification without publishing twice', async (t) => {
  const recipient = new mongoose.Types.ObjectId();
  const existing = { _id: new mongoose.Types.ObjectId(), userId: recipient, dedupeKey: 'task-due:race:2026-12-08' };
  let fallbackReads = 0;
  let publishes = 0;

  t.mock.method(User, 'findById', () => ({
    select() { return Promise.resolve({ preferences: { inAppNotifications: true } }); }
  }));
  t.mock.method(Notification, 'create', async () => {
    throw Object.assign(new Error('duplicate key'), { code: 11000 });
  });
  t.mock.method(Notification, 'findOne', async ({ dedupeKey }) => {
    fallbackReads += 1;
    assert.equal(dedupeKey, existing.dedupeKey);
    return existing;
  });
  setNotificationSocket({ to: () => ({ emit: () => { publishes += 1; } }) });
  t.after(() => setNotificationSocket(null));

  const result = await createNotification({ userId: recipient, message: 'Task due soon', dedupeKey: existing.dedupeKey });

  assert.equal(result, existing);
  assert.equal(fallbackReads, 1);
  assert.equal(publishes, 0);
});
