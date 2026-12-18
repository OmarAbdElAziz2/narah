/* NARAH — Mongoose models. One file, one schema per collection. */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const { Schema } = mongoose;

const productSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true },
    category: { type: String, required: true, index: true },
    rating: { type: Number, default: 4.5, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    badge: { type: String, default: '' },
    size: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    available: { type: Boolean, default: true },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const categorySchema = new Schema({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  tagline: { type: String, default: '' },
  order: { type: Number, default: 0 }
});

const branchSchema = new Schema({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  city: { type: String, default: 'الرياض' },
  area: { type: String, default: '' },
  address: { type: String, required: true },
  phone: { type: String, required: true },
  hours: { type: String, default: '' },
  image: { type: String, default: '' },
  mapUrl: { type: String, default: '' },
  open: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
});

const reviewSchema = new Schema({
  id: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  city: { type: String, default: '' },
  rating: { type: Number, default: 5, min: 0, max: 5 },
  text: { type: String, required: true },
  date: { type: String, default: '' },
  approved: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
});

const settingsSchema = new Schema({
  key: { type: String, default: 'site', unique: true },
  data: { type: Schema.Types.Mixed, required: true }
});

const orderItemSchema = new Schema(
  {
    product: { type: String, required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1, max: 20 }
  },
  { _id: false }
);

const orderSchema = new Schema({
  id: { type: String, required: true, unique: true, index: true },
  orderNumber: { type: String, required: true, unique: true, index: true },
  userEmail: { type: String, default: null, index: true },
  customer: {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    area: { type: String, required: true },
    address: { type: String, required: true },
    notes: { type: String, default: '' }
  },
  items: { type: [orderItemSchema], validate: (v) => Array.isArray(v) && v.length > 0 },
  subtotal: { type: Number, required: true },
  deliveryFee: { type: Number, required: true },
  total: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['cash', 'card'], default: 'cash' },
  branch: { type: String, default: '' },
  status: { type: String, enum: ['new', 'preparing', 'delivering', 'done', 'cancelled'], default: 'new', index: true },
  createdAt: { type: Date, default: Date.now }
});

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, default: '' },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' }
  },
  { timestamps: true }
);

userSchema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await bcrypt.hash(String(plain), 10);
  return this.passwordHash;
};

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(String(plain), this.passwordHash);
};

userSchema.methods.toPublic = function toPublic() {
  return { id: String(this._id), name: this.name, email: this.email, phone: this.phone, role: this.role };
};

module.exports = {
  User: mongoose.model('User', userSchema),
  Category: mongoose.model('Category', categorySchema),
  Product: mongoose.model('Product', productSchema),
  Branch: mongoose.model('Branch', branchSchema),
  Review: mongoose.model('Review', reviewSchema),
  Setting: mongoose.model('Setting', settingsSchema),
  Order: mongoose.model('Order', orderSchema)
};
