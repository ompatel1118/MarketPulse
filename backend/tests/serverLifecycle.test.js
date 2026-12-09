const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const notificationService = require('../services/notificationService');
const { startServer, shutdownServer } = require('../server');

test('server startup fails before database access when NODE_ENV is missing or misspelled', async (t) => {
  const previous = process.env.NODE_ENV;
  t.after(() => previous === undefined ? delete process.env.NODE_ENV : process.env.NODE_ENV = previous);
  delete process.env.NODE_ENV;
  await assert.rejects(startServer(), /NODE_ENV must be explicitly set/);
  process.env.NODE_ENV = 'produciton';
  await assert.rejects(startServer(), /NODE_ENV must be explicitly set/);
});

test('graceful shutdown stops scheduled work, closes HTTP and Socket.IO, then disconnects MongoDB', async (t) => {
  const httpServer = http.createServer();
  const io = new Server(httpServer);
  let schedulerStopped = false;
  let socketCleared = false;
  let databaseDisconnected = false;

  t.mock.method(notificationService, 'stopTaskDueCheck', async () => { schedulerStopped = true; });
  t.mock.method(notificationService, 'setNotificationSocket', (value) => { socketCleared = value === null; });
  t.mock.method(mongoose, 'disconnect', async () => { databaseDisconnected = true; });

  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  await shutdownServer({ httpServer, io });

  assert.equal(schedulerStopped, true);
  assert.equal(socketCleared, true);
  assert.equal(httpServer.listening, false);
  assert.equal(databaseDisconnected, true);
});
