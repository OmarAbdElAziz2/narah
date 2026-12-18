/* Loads js/seed-data.js — the exact dataset the static site ships — into MongoDB. */

require('dotenv').config();
const { connect } = require('./db');
const SEED = require('../js/seed-data');
const { User, Category, Product, Branch, Review, Setting, Order } = require('./models');

async function run(options = {}) {
  const log = (...args) => {
    if (!options.quiet) console.log(...args);
  };

  await connect();

  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Branch.deleteMany({}),
    Review.deleteMany({}),
    Setting.deleteMany({}),
    Order.deleteMany({})
  ]);

  for (const seedUser of SEED.users) {
    const user = new User({
      name: seedUser.name,
      email: seedUser.email,
      phone: seedUser.phone,
      role: seedUser.role
    });
    await user.setPassword(seedUser.password);
    await user.save();
  }

  await Category.insertMany(SEED.categories.map((c) => ({ ...c })));
  await Product.insertMany(SEED.products.map((p) => ({ ...p })));
  await Branch.insertMany(SEED.branches.map((b) => ({ ...b })));
  await Review.insertMany(SEED.reviews.map((r) => ({ ...r })));
  await Setting.create({ key: 'site', data: SEED.settings });
  await Order.insertMany(SEED.orders.map((o) => ({ ...o })));

  log('seeded:', {
    users: SEED.users.length,
    categories: SEED.categories.length,
    products: SEED.products.length,
    branches: SEED.branches.length,
    reviews: SEED.reviews.length,
    orders: SEED.orders.length
  });

  return true;
}

module.exports = { run };

if (require.main === module) {
  run()
    .then(() => {
      const mongoose = require('mongoose');
      return mongoose.disconnect();
    })
    .catch((err) => {
      console.error('seed failed:', err.message);
      process.exit(1);
    });
}
