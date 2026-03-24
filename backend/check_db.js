const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

db.all("PRAGMA table_info(users)", (err, rows) => {
    if (err) console.error(err);
    else {
        const hasAdmin = rows.some(r => r.name === 'is_admin');
        console.log("Users Table (is_admin exists?):", hasAdmin);
    }
});

db.all("PRAGMA table_info(transactions)", (err, rows) => {
    if (err) console.error(err);
    else {
        const hasStatus = rows.some(r => r.name === 'status');
        console.log("Transactions Table (status exists?):", hasStatus);
    }
});

db.all("SELECT id, name, is_admin FROM users", (err, rows) => {
    console.log("User Admin Status:", rows);
    db.close();
});
