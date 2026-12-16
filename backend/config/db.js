const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
require('dotenv').config();

const dbPath = path.resolve(__dirname, '..', process.env.DB_PATH || '../database/skillbarter.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
if (fs.existsSync(schemaPath)) {
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
}

// Auto-migrate existing skills table if available_at is missing
const skillCols = db.prepare('PRAGMA table_info(skills)').all().map((c) => c.name);
if (!skillCols.includes('available_at')) {
  db.exec('ALTER TABLE skills ADD COLUMN available_at TEXT DEFAULT NULL;');
}

function runTransaction(fn) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch (_) {
      // ignore rollback error
    }
    throw err;
  }
}

module.exports = { db, runTransaction };
