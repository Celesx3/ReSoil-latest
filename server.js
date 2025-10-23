/** Waste-to-Soil — MongoDB + Mongolian UI */
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const helmet = require('helmet');
const path = require('path');
const db = require('./src/db');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || null;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(helmet());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Home
app.get('/', async (req, res) => {
  const { q, waste_type, city, district } = req.query;
  const filters = { q, waste_type, city, district };
  const listings = await db.searchListings(filters);
  const meta = { total: listings.length, filters };
  res.render('index', { listings, meta, filters, WASTE_TYPES: db.WASTE_TYPES, CITIES: db.CITIES });
});

// Post form
app.get('/post', async (req, res) => {
  res.render('post', { WASTE_TYPES: db.WASTE_TYPES, CITIES: db.CITIES });
});

// Create
app.post('/post', async (req, res) => {
  try {
    const id = await db.createListing(req.body);
    res.redirect(`/listings/${id}`);
  } catch (e) {
    console.error(e);
    res.status(400).send('Алдаа: ' + e.message);
  }
});

// Detail
app.get('/listings/:id', async (req, res) => {
  const id = String(req.params.id);
  const item = await db.getListing(id);
  if (!item) return res.status(404).send('Олдсонгүй');
  res.render('detail', { item });
});

// Delete (admin)
app.post('/listings/:id/delete', async (req, res) => {
  if (!ADMIN_KEY || req.body.key !== ADMIN_KEY) {
    return res.status(403).send('Зөвшөөрөлгүй');
  }
  const id = String(req.params.id);
  await db.deleteListing(id);
  res.redirect('/');
});

// API
app.get('/api/listings', async (req, res) => {
  const { q, waste_type, city, district } = req.query;
  const filters = { q, waste_type, city, district };
  const data = await db.searchListings(filters);
  res.json({ data });
});

app.get('/health', (req, res) => res.json({ ok: true }));

db.connect().then(() => {
  app.listen(PORT, () => console.log(`Waste-to-Soil (MongoDB) http://localhost:${PORT}`));
}).catch(err => {
  console.error('Failed to connect to MongoDB:', err.message);
  process.exit(1);
});
