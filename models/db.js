const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '..', 'db.json');

function loadDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initial = { shorturls: [] };
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw || '{}');
  } catch (err) {
    throw new Error('Failed to load database: ' + err.message);
  }
}

function saveDb(db) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (err) {
    throw new Error('Failed to save database: ' + err.message);
  }
}

function findByShortcode(code) {
  const db = loadDb();
  return db.shorturls.find(s => s.shortcode === code) || null;
}

function findByUrl(url) {
  const db = loadDb();
  return db.shorturls.find(s => s.url === url) || null;
}

function insertShorturl(record) {
  const db = loadDb();
  db.shorturls.push(record);
  saveDb(db);
  return record;
}

function updateShorturl(code, patch) {
  const db = loadDb();
  const idx = db.shorturls.findIndex(s => s.shortcode === code);
  if (idx === -1) return null;
  db.shorturls[idx] = { ...db.shorturls[idx], ...patch };
  saveDb(db);
  return db.shorturls[idx];
}

module.exports = { findByShortcode, findByUrl, insertShorturl, updateShorturl, loadDb };
