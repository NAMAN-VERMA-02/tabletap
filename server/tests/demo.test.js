const { setupDB, ownerAgent } = require('./helpers');
const Order = require('../src/models/Order');
const Restaurant = require('../src/models/Restaurant');
const { seedDemo, refreshDemo } = require('../scripts/demoData');

setupDB();
const quiet = { log: () => {} };
const DAY = 86400000;

describe('refreshDemo', () => {
  it('does nothing when the database has no demo restaurant', async () => {
    await ownerAgent();
    expect(await refreshDemo(quiet)).toBe(false);
    expect(await Restaurant.countDocuments()).toBe(1);
  });

  it('leaves a demo from today alone', async () => {
    await seedDemo(quiet);
    const before = await Restaurant.findOne();
    expect(await refreshDemo(quiet)).toBe(false);
    expect((await Restaurant.findOne()).id).toBe(before.id);
  });

  it('replaces an old demo and keeps the other restaurants', async () => {
    await ownerAgent('Real Place');
    await seedDemo(quiet);
    const demo = await Restaurant.findOne({ name: 'Spice Garden' });
    const old = new Date(Date.now() - 60 * DAY);
    await Restaurant.collection.updateOne({ _id: demo._id }, { $set: { createdAt: old } });
    await Order.collection.updateMany({ restaurant: demo._id }, { $set: { createdAt: old } });

    expect(await refreshDemo(quiet)).toBe(true);
    expect(await Restaurant.countDocuments({ name: 'Spice Garden' })).toBe(1);
    expect(await Restaurant.countDocuments({ name: 'Real Place' })).toBe(1);
    expect(await Order.countDocuments({ createdAt: { $gt: new Date(Date.now() - 7 * DAY) } })).toBeGreaterThan(20);
    expect(await Order.countDocuments({ createdAt: { $lte: old } })).toBe(0);
  });
});
