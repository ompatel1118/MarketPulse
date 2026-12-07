const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { createRequire } = require('node:module');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const configureSocketAuthentication = require('../services/socketServer');
const { setNotificationSocket, publishNotification } = require('../services/notificationService');

const frontendRequire = createRequire(path.resolve(__dirname, '../../frontend/package.json'));
const { io: createClient } = frontendRequire('socket.io-client');

const openClient = (url, options) => new Promise((resolve, reject) => {
  const socket = createClient(url, { autoConnect: false, reconnection: false, timeout: 1500, ...options });
  socket.once('connect', () => resolve(socket));
  socket.once('connect_error', (error) => reject(Object.assign(error, { socket })));
  socket.connect();
});

test('Socket.IO requires active JWT sessions and delivers notifications only to the authenticated user room', async (t) => {
  process.env.JWT_SECRET = 'socket_test_jwt_secret_for_authenticated_room';
  const ids = { alice: new mongoose.Types.ObjectId(), bob: new mongoose.Types.ObjectId(), inactive: new mongoose.Types.ObjectId() };
  const users = new Map([
    [String(ids.alice), { _id: ids.alice, isActive: true, tokenVersion: 2 }],
    [String(ids.bob), { _id: ids.bob, isActive: true, tokenVersion: 0 }],
    [String(ids.inactive), { _id: ids.inactive, isActive: false, tokenVersion: 0 }],
  ]);
  t.mock.method(User, 'findById', (id) => ({ select: async () => users.get(String(id)) || null }));

  const httpServer = http.createServer();
  const io = new Server(httpServer);
  configureSocketAuthentication(io);
  setNotificationSocket(io);
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    setNotificationSocket(null);
    io.close();
    await new Promise((resolve) => httpServer.close(resolve));
  });
  const address = httpServer.address();
  const url = `http://127.0.0.1:${address.port}`;
  const sign = (id, tokenVersion = 0) => jwt.sign({ id: String(id), tokenVersion }, process.env.JWT_SECRET);

  for (const auth of [undefined, { token: 'invalid.jwt.token' }, { token: sign(ids.inactive) }, { token: sign(ids.alice, 1) }]) {
    await assert.rejects(openClient(url, { auth }), /Authentication required/);
  }

  const alice = await openClient(url, { auth: { token: sign(ids.alice, 2) } });
  const bob = await openClient(url, { extraHeaders: { cookie: `marketpulse_session=${sign(ids.bob)}` } });
  t.after(() => { alice.disconnect(); bob.disconnect(); });
  const aliceMessages = [];
  const bobMessages = [];
  alice.on('notification', (message) => aliceMessages.push(message));
  bob.on('notification', (message) => bobMessages.push(message));

  const aliceRoom = io.sockets.adapter.rooms.get(String(ids.alice));
  const bobRoom = io.sockets.adapter.rooms.get(String(ids.bob));
  assert.deepEqual([...aliceRoom], [alice.id]);
  assert.deepEqual([...bobRoom], [bob.id]);
  alice.emit('join', String(ids.bob));

  publishNotification({ _id: 'alice-note', userId: String(ids.alice), message: 'For Alice' });
  publishNotification({ _id: 'bob-note', userId: String(ids.bob), message: 'For Bob' });
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.deepEqual(aliceMessages.map((message) => message._id), ['alice-note']);
  assert.deepEqual(bobMessages.map((message) => message._id), ['bob-note']);
});
