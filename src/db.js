// src/db.js — MongoDB (mongoose) variant
const mongoose = require('mongoose');

const WASTE_TYPES = [
  'Ногооны үлдэгдэл',
  'Жимсний хальс',
  'Кофены шаар',
  'Цайны шаар',
  'Өндөгний хальс',
  'Талх/паста/будаа',
  'Мах, яс (хязгаарлагдмал)',
  'Сүүн бүтээгдэхүүн (хязгаарлагдмал)',
  'Тос, фрайерын тос (био‑дизельд)',
  'Бусад'
];

const CITIES = [
  { city: 'Улаанбаатар', districts: ['Баянгол','Баянзүрх','Сонгинохайрхан','Хан‑Уул','Сүхбаатар','Багахангай','Багануур','Налайх'] },
  { city: 'Дархан', districts: ['Дархан‑1','Дархан‑2','Шарын гол'] },
  { city: 'Эрдэнэт', districts: ['Баян‑Өндөр','Жаргалант'] },
  { city: 'Бусад', districts: ['—'] }
];

const listingSchema = new mongoose.Schema({
  org_name: { type: String, required: true, trim: true },
  org_type: { type: String, default: 'Restaurant' },
  waste_type: { type: String, required: true },
  quantity_kg: { type: Number, default: 0 },
  frequency: { type: String, default: 'Weekly' },
  pickup_window: { type: String },
  city: { type: String, required: true },
  district: { type: String },
  address: { type: String },
  latitude: { type: Number },
  longitude: { type: Number },
  contact_name: { type: String },
  contact_email: { type: String },
  contact_phone: { type: String },
  notes: { type: String },
  extra_json: { type: Object },
  created_at: { type: Date, default: Date.now },
  is_active: { type: Boolean, default: true }
}, { versionKey: false });

listingSchema.index({ org_name: 'text', notes: 'text', address: 'text' });

const Listing = mongoose.model('Listing', listingSchema);

async function connect() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGO_URI is not set. Please set it in your environment.');
    process.exit(1);
  }
  await mongoose.connect(uri, { autoIndex: true });
  console.log('✅ Connected to MongoDB');
}

async function createListing(input) {
  const payload = {
    org_name: String(input.org_name || '').trim(),
    org_type: String(input.org_type || 'Restaurant').trim(),
    waste_type: String(input.waste_type || '').trim(),
    quantity_kg: Number(input.quantity_kg || 0),
    frequency: String(input.frequency || 'Weekly').trim(),
    pickup_window: String(input.pickup_window || '').trim(),
    city: String(input.city || '').trim(),
    district: String(input.district || '').trim(),
    address: String(input.address || '').trim(),
    contact_name: String(input.contact_name || '').trim(),
    contact_email: String(input.contact_email || '').trim(),
    contact_phone: String(input.contact_phone || '').trim(),
    notes: String(input.notes || '').trim(),
    extra_json: input.extra_json ? JSON.parse(input.extra_json) : undefined
  };
  if (!payload.org_name) throw new Error('Байгууллагын нэр шаардлагатай');
  if (!payload.waste_type) throw new Error('Хаягдлын төрөл шаардлагатай');
  if (!payload.city) throw new Error('Хот шаардлагатай');

  const doc = new Listing(payload);
  await doc.save();
  return doc._id.toString();
}

async function getListing(id) {
  return Listing.findOne({ _id: id, is_active: true }).lean();
}

async function deleteListing(id) {
  await Listing.updateOne({ _id: id }, { $set: { is_active: false }});
}

async function searchListings(filters) {
  const q = { is_active: true };
  if (filters.waste_type) q.waste_type = new RegExp(filters.waste_type, 'i');
  if (filters.city) q.city = filters.city;
  if (filters.district) q.district = filters.district;
  if (filters.q) q.$or = [
    { org_name: new RegExp(filters.q, 'i') },
    { notes: new RegExp(filters.q, 'i') },
    { address: new RegExp(filters.q, 'i') }
  ];
  return Listing.find(q).sort({ created_at: -1 }).lean();
}

module.exports = { WASTE_TYPES, CITIES, connect, createListing, getListing, deleteListing, searchListings };
