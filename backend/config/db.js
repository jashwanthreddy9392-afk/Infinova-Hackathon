const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, '../database.sqlite');

const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        phone TEXT,
        email TEXT,
        password TEXT,
        wallet_address TEXT,
        is_verified BOOLEAN DEFAULT 0,
        balance REAL DEFAULT 0,
        is_admin BOOLEAN DEFAULT 0
    )`);
    db.run(`ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT 0`, (err) => { /* ignore if exists */ });
    
    db.run(`CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        from_user_id INTEGER,
        to_user_id INTEGER,
        type TEXT,
        amount REAL,
        tx_hash TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    db.run(`ALTER TABLE transactions ADD COLUMN status TEXT DEFAULT 'completed'`, (err) => { /* ignore if exists */ });
    db.run(`ALTER TABLE transactions ADD COLUMN screenshot TEXT`, (err) => { /* ignore if exists */ });
});

const pool = {
    execute: (query, params = []) => {
        return new Promise((resolve, reject) => {
            const isSelect = query.trim().toUpperCase().startsWith('SELECT');
            if (isSelect) {
                db.all(query, params, (err, rows) => {
                    if (err) reject(err);
                    else resolve([rows]);
                });
            } else {
                db.run(query, params, function(err) {
                    if (err) reject(err);
                    else resolve([{ insertId: this.lastID, affectedRows: this.changes }]);
                });
            }
        });
    }
};

module.exports = pool;
