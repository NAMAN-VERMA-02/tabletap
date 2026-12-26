const http = require('http');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { io: connect } = require('socket.io-client');
const { app, setupDB, ownerAgent } = require('./helpers');
const env = require('../src/config/env');
const { initSocket, closeSocket } = require('../src/socket');
const Order = require('../src/models/Order');

setupDB();

let server;
let url;
const sockets = [];

beforeAll(async () => {
  server = http.createServer(app);
  initSocket(server);
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}`;
});

afterEach(() => {
  sockets.splice(0).forEach((s) => s.disconnect());
});

afterAll(async () => {
  closeSocket();
  await new Promise((resolve) => server.close(resolve));
});

function socket(cookie, auth) {
  const s = connect(url, { transports: ['websocket'], extraHeaders: cookie ? { Cookie: cookie } : {}, auth });
  sockets.push(s);
  return new Promise((resolve, reject) => {
    s.on('connect', () => resolve(s));
    s.on('connect_error', reject);
  });
}

const nextEvent = (s, event, ms = 3000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no ${event} within ${ms}ms`)), ms);
    s.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });

const noEvent = (s, event, ms = 400) =>
  new Promise((resolve, reject) => {
    const handler = () => reject(new Error(`unexpected ${event}`));
    s.once(event, handler);
    setTimeout(() => {
      s.off(event, handler);
      resolve();
    }, ms);
  });

// Registers an owner (keeping the auth cookie for the socket) with one dish and table.
async function setup(name = 'Spice Garden') {
  const agent = request.agent(app);
  const reg = await agent.post('/api/v1/auth/register').send({
    name: 'Owner',
    email: `${name.replace(/\s/g, '').toLowerCase()}@example.edu`,
    password: 'supersecret1',
    restaurantName: name,
  });
  const cookie = reg.headers['set-cookie'][0].split(';')[0];
  const cat = (await agent.post('/api/v1/categories').send({ name: 'Mains' })).body.category;
  const dish = (await agent.post('/api/v1/menu-items').send({ category: cat._id, name: 'Dosa', price: 120 })).body.item;
  const table = (await agent.post('/api/v1/tables').send({})).body.table;
  const order = () =>
    request(app)
      .post(`/api/v1/public/t/${table.qrToken}/orders`)
      .send({ items: [{ menuItem: dish._id, qty: 1 }] });
  return { agent, cookie, order };
}

describe('real-time updates', () => {
  it('pushes new orders to that restaurant’s kitchen only', async () => {
    const a = await setup('Cafe A');
    const b = await setup('Cafe B');
    const kitchenA = await socket(a.cookie);
    const kitchenB = await socket(b.cookie);
    const anonymous = await socket();

    const gotA = nextEvent(kitchenA, 'order:new');
    const quietB = noEvent(kitchenB, 'order:new');
    const quietAnon = noEvent(anonymous, 'order:new');
    await a.order();

    const pushed = await gotA;
    expect(pushed.items[0].name).toBe('Dosa');
    expect(pushed.status).toBe('received');
    await quietB;
    await quietAnon;
  });

  it('pushes status changes to the diner watching that order', async () => {
    const { agent, order } = await setup();
    const placed = (await order()).body.order;
    const other = (await order()).body.order;

    const diner = await socket();
    const ack = await diner.emitWithAck('order:subscribe', placed.trackingToken);
    expect(ack).toEqual({ ok: true });

    const [mine] = (await agent.get('/api/v1/orders/active')).body.orders;
    const [otherOrder] = (await agent.get('/api/v1/orders/active')).body.orders.slice(1);

    const update = nextEvent(diner, 'order:updated');
    await agent.patch(`/api/v1/orders/${mine._id}/status`).send({ status: 'preparing' });
    const payload = await update;
    expect(payload.status).toBe('preparing');
    expect(payload.trackingToken).toBe(placed.trackingToken);
    expect(payload.restaurant).toBeUndefined(); // diners get the public view only

    // Changes to someone else's order don't reach this diner.
    const quiet = noEvent(diner, 'order:updated');
    await agent.patch(`/api/v1/orders/${otherOrder._id}/status`).send({ status: 'preparing' });
    await quiet;
    expect(other.trackingToken).not.toBe(placed.trackingToken);
  });

  it('authenticates staff with a short-lived socket token (production, no cookie)', async () => {
    const { agent, order } = await setup();
    const { token } = (await agent.get('/api/v1/auth/socket-token')).body;
    const kitchen = await socket(null, { staff: true, token });

    const got = nextEvent(kitchen, 'order:new');
    await order();
    expect((await got).items[0].name).toBe('Dosa');
  });

  it('rejects an unauthenticated kitchen socket while allowing diners', async () => {
    await expect(socket(null, { staff: true })).rejects.toThrow('Staff authentication required');

    const diner = await socket();
    expect(diner.connected).toBe(true);
  });

  it('rejects expired staff credentials without falling back to a diner connection', async () => {
    const { cookie } = await setup();
    const { id } = jwt.verify(cookie.split('=')[1], env.jwtSecret);
    const expired = jwt.sign({ id }, env.jwtSecret, { expiresIn: -1 });
    const token = jwt.sign({ id, purpose: 'socket' }, env.jwtSecret, { expiresIn: -1 });
    await expect(socket(`token=${expired}`, { staff: true })).rejects.toThrow('Staff authentication required');
    await expect(socket(null, { staff: true, token })).rejects.toThrow('Staff authentication required');
    expect((await socket(cookie, { staff: true })).connected).toBe(true);
  });

  it('keeps socket tokens and session tokens apart', async () => {
    const { agent, cookie, order } = await setup();
    const { token } = (await agent.get('/api/v1/auth/socket-token')).body;

    // A socket token can't be used as an API login...
    expect((await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`)).status).toBe(401);

    // ...and a session token passed as a socket token doesn't get into the kitchen room.
    const sessionJwt = cookie.split('=')[1];
    const imposter = await socket(null, { token: sessionJwt });
    const quiet = noEvent(imposter, 'order:new');
    await order();
    await quiet;
  });

  it('survives a malformed session cookie and treats the visitor as anonymous', async () => {
    const { cookie, order } = await setup();
    const bad = await socket('token=%');
    const quiet = noEvent(bad, 'order:new');
    const kitchen = await socket(cookie); // the server still takes connections
    const placed = nextEvent(kitchen, 'order:new');
    await order();
    await Promise.all([placed, quiet]);
  });

  it('lets staff in with a good socket token next to a malformed cookie', async () => {
    const { agent, order } = await setup();
    const { token } = (await agent.get('/api/v1/auth/socket-token')).body;
    const kitchen = await socket('token=%', { staff: true, token });
    const placed = nextEvent(kitchen, 'order:new');
    await order();
    await placed;
  });

  it('answers a subscription when the database fails', async () => {
    const s = await socket();
    const lookup = jest.spyOn(Order, 'exists').mockRejectedValueOnce(new Error('database is away'));
    const answer = await new Promise((resolve) => s.emit('order:subscribe', 'a'.repeat(24), resolve));
    lookup.mockRestore();
    expect(answer).toEqual({ ok: false });
  });

  it('refuses to subscribe to unknown or malformed tracking tokens', async () => {
    const diner = await socket();
    expect(await diner.emitWithAck('order:subscribe', 'a'.repeat(24))).toEqual({ ok: false });
    expect(await diner.emitWithAck('order:subscribe', { $ne: null })).toEqual({ ok: false });
  });
});
