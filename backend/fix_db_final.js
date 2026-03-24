const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // 1. Ensure columns exist
    db.run("ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT 0", (err) => {
        if (err && !err.message.includes('duplicate column')) console.error("Users Table Error:", err.message);
        else console.log("Users Table: is_admin verified.");
    });

    db.run("ALTER TABLE transactions ADD COLUMN status TEXT DEFAULT 'completed'", (err) => {
        if (err && !err.message.includes('duplicate column')) console.error("Transactions Table Error:", err.message);
        else console.log("Transactions Table: status verified.");
    });

    // 2. Grant Admin status to all users for testing
    db.run("UPDATE users SET is_admin = 1", (err) => {
        if (err) console.error("Update Role Error:", err.message);
        else console.log("Success: All users granted Admin access.");
    });

    // 3. Verify
    db.all("SELECT id, name, is_admin FROM users", (err, rows) => {
        console.log("Current User Table State:", rows);
    });
});
db.close();
