const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

console.log("Verifying and fixing admin verification status...");
db.run("UPDATE users SET is_verified = 1 WHERE phone = 'admin'", (err) => {
    if (err) console.error(err);
    else console.log("Success: Admin account verified.");
    db.close();
});
