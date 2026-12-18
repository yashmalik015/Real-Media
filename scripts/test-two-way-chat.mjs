import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { Server as SocketIOServer } from 'socket.io';
import { io as ioClient } from 'socket.io-client';
import { MongoMemoryServer } from 'mongodb-memory-server';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-chat-jwt-secret-32-chars-minimum';
process.env.ADMIN_EMAILS = 'yashumalik015@gmail.com';
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aw-chat-test-'));
process.env.UPLOADS_DIR = tmpDir;

const mongod = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongod.getUri();
process.env.MONGODB_DB = 'assetsweber_chat_test';

const { createDatabase, id } = await import('../server/database.js');
const { registerV2Routes } = await import('../server/v2Routes.js');
const { uploadFile } = await import('../server/fileStorage.js');
const { signAccessToken } = await import('../server/utils/jwt.js');

const repository = await createDatabase();

const app = express();
app.use(express.json());
app.use(cookieParser());
const upload = multer({ dest: path.join(tmpDir, 'multer') });

const requireAuth = async (req, res, next) => {
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return res.status(401).json({ message: 'Auth required' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await repository.findUserById(payload.sub);
    if (!user) return res.status(401).json({ message: 'Invalid user' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

const server = http.createServer(app);
const io = new SocketIOServer(server, { cors: { origin: '*' } });

io.use(async (socket, next) => {
  const rawToken = socket.handshake.auth?.token || '';
  if (!rawToken) {
    socket.user = null;
    return next();
  }
  try {
    const payload = jwt.verify(rawToken, process.env.JWT_SECRET);
    const user = await repository.findUserById(payload.sub);
    socket.user = user || null;
  } catch {
    socket.user = null;
  }
  next();
});

io.on('connection', (socket) => {
  if (socket.user?.id) {
    socket.join(`user:${socket.user.id}`);
    if (socket.user.role === 'team') socket.join('role:team');
  }
});

registerV2Routes(app, {
  repository,
  v2: repository,
  upload,
  requireAuth,
  hashPassword: async (p) => p,
  verifyPassword: async () => true,
  createSessionResponse: async (u) => ({ user: u }),
  uploadFile,
  TEAM_ACCESS_ID: 'admin',
  TEAM_ACCESS_PASSWORD: 'pass',
  JWT_SECRET: process.env.JWT_SECRET,
  jwt,
  io,
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

// Seed Admin + 2 independent Clients (Client A & Client B)
const adminUser = await repository.insertUser({
  id: id('usr'),
  role: 'team',
  name: 'Yashu Malik',
  email: 'yashumalik015@gmail.com',
  phone: '+919416085060',
});
const clientA = await repository.insertUser({
  id: id('usr'),
  role: 'client',
  name: 'Asset Weber Client',
  email: 'assetwebermail@gmail.com',
  phone: '+919800000011',
});
const clientB = await repository.insertUser({
  id: id('usr'),
  role: 'client',
  name: 'Harsh Goyal',
  email: 'harsh@example.com',
  phone: '+919800000022',
});

const adminToken = signAccessToken({ sub: adminUser.id, role: 'team', email: adminUser.email });
const tokenA = signAccessToken({ sub: clientA.id, role: 'client', email: clientA.email });
const tokenB = signAccessToken({ sub: clientB.id, role: 'client', email: clientB.email });

const sockets = [];
function connectSocket(token) {
  const s = ioClient(baseUrl, { auth: token ? { token } : undefined, transports: ['websocket'] });
  sockets.push(s);
  return new Promise((resolve, reject) => {
    s.on('connect', () => resolve(s));
    s.on('connect_error', reject);
  });
}

test.after(async () => {
  sockets.forEach((s) => s.disconnect());
  io.close();
  try { server.closeAllConnections?.(); } catch {}
  await new Promise((resolve) => server.close(resolve));
  await mongod.stop();
  setTimeout(() => process.exit(0), 50).unref();
});

test('1. Two-way Client <-> Admin live chat, persistence, unread counters & read receipts + multi-client isolation', async () => {
  const sockAdmin = await connectSocket(adminToken);
  const sockA = await connectSocket(tokenA);
  const sockB = await connectSocket(tokenB);
  const sockUnauth = await connectSocket(null);

  const adminEvents = [];
  const aEvents = [];
  const bEvents = [];
  const unauthEvents = [];

  sockAdmin.on('clientChatMessage', (m) => adminEvents.push(m));
  sockA.on('clientChatMessage', (m) => aEvents.push(m));
  sockB.on('clientChatMessage', (m) => bEvents.push(m));
  sockUnauth.on('clientChatMessage', (m) => unauthEvents.push(m));

  // Client A sends a message ("hi")
  const sendA1 = await fetch(`${baseUrl}/api/client-chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ text: 'hi' }),
  });
  assert.equal(sendA1.status, 201);
  const msgA1 = (await sendA1.json()).message;
  assert.equal(msgA1.userId, clientA.id);
  assert.equal(msgA1.senderRole, 'client');
  assert.equal(msgA1.readByAdmin, false);

  // Client B also sends a message
  const sendB1 = await fetch(`${baseUrl}/api/client-chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
    body: JSON.stringify({ text: 'Need help with quotation' }),
  });
  assert.equal(sendB1.status, 201);

  await new Promise((r) => setTimeout(r, 80));

  // Verify real-time room isolation!
  assert.equal(adminEvents.length, 2, 'Admin sees both client threads in real time');
  assert.equal(aEvents.length, 1, 'Client A ONLY receives Client A message (isolated from Client B)');
  assert.equal(aEvents[0].text, 'hi');
  assert.equal(bEvents.length, 1, 'Client B ONLY receives Client B message (isolated from Client A)');
  assert.equal(bEvents[0].text, 'Need help with quotation');
  assert.equal(unauthEvents.length, 0, 'Unauthenticated socket receives ZERO chat events');

  // Check Admin conversations list & unread counts
  const listRes = await fetch(`${baseUrl}/api/admin/client-chats`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(listRes.status, 200);
  const listData = await listRes.json();
  assert.equal(listData.unreadTotal, 2);
  assert.equal(listData.threads.length, 2);
  const threadA = listData.threads.find((t) => t.userId === clientA.id);
  assert.equal(threadA.name, 'Asset Weber Client');
  assert.equal(threadA.email, 'assetwebermail@gmail.com');
  assert.equal(threadA.unreadAdminCount, 1);
  assert.equal(threadA.lastMessage.text, 'hi');

  // Search & Unread filter on Admin endpoint
  const searchRes = await fetch(`${baseUrl}/api/admin/client-chats?search=harsh&filter=unread`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const searchData = await searchRes.json();
  assert.equal(searchData.threads.length, 1);
  assert.equal(searchData.threads[0].userId, clientB.id);

  // Admin opens Client A's conversation -> automatically marks Client A's messages read for Admin ONLY
  const openARes = await fetch(`${baseUrl}/api/client-chat?userId=${encodeURIComponent(clientA.id)}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(openARes.status, 200);
  const openAData = await openARes.json();
  assert.equal(openAData.messages.length, 1);
  assert.equal(openAData.unreadCount, 1, 'Only Client B (1) remains unread for Admin');

  // Admin replies directly to Client A
  const replyRes = await fetch(`${baseUrl}/api/client-chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ targetUserId: clientA.id, text: 'Hello! Engineering team here — how can we help?' }),
  });
  assert.equal(replyRes.status, 201);
  const replyMsg = (await replyRes.json()).message;
  assert.equal(replyMsg.userId, clientA.id);
  assert.equal(replyMsg.recipientId, clientA.id);
  assert.equal(replyMsg.senderRole, 'team');
  assert.equal(replyMsg.readByClient, false);

  await new Promise((r) => setTimeout(r, 80));

  // Verify Client A received admin reply in real time, Client B did NOT
  assert.equal(aEvents.length, 2);
  assert.equal(aEvents[1].text, 'Hello! Engineering team here — how can we help?');
  assert.equal(bEvents.length, 1, 'Client B must never see Client A admin replies');

  // Verify Client A has 1 unread message BEFORE opening chat tab (markRead=false)
  const prefetchA = await fetch(`${baseUrl}/api/client-chat?markRead=false`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const prefetchData = await prefetchA.json();
  assert.equal(prefetchData.unreadCount, 1);
  assert.equal(prefetchData.messages.length, 2);

  // Verify Client A opening Team Chat marks reply read
  const readResA = await fetch(`${baseUrl}/api/client-chat/read`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({}),
  });
  assert.equal(readResA.status, 200);
  const readDataA = await readResA.json();
  assert.equal(readDataA.unreadCount, 0);

  // Security: Client A trying to read Client B's conversation via ?userId=clientB -> 403 Forbidden
  const crossAccess = await fetch(`${baseUrl}/api/client-chat?userId=${encodeURIComponent(clientB.id)}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossAccess.status, 403);

  // Client A replies again & refreshes history
  const sendA2 = await fetch(`${baseUrl}/api/client-chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
    body: JSON.stringify({ text: 'Thanks! Can we schedule a walkthrough?' }),
  });
  assert.equal(sendA2.status, 201);

  const historyA = await (await fetch(`${baseUrl}/api/client-chat`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  })).json();
  assert.equal(historyA.messages.length, 3);
  assert.deepEqual(
    historyA.messages.map((m) => m.senderRole),
    ['client', 'team', 'client']
  );
});
