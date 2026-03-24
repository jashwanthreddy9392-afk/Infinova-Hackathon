const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

async function setupAdmin() {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    db.serialize(() => {
        // 1. Reset all users
        db.run("UPDATE users SET is_admin = 0", (err) => {
            if (err) console.error("Reset Error:", err.message);
            else console.log("All users reset to regular role.");
        });

        // 2. Check if admin exists, if not create, else update
        db.get("SELECT id FROM users WHERE phone = ?", ['admin'], (err, row) => {
            if (row) {
                db.run("UPDATE users SET password = ?, is_admin = 1 WHERE phone = ?", [hashedPassword, 'admin'], (err) => {
                    if (err) console.error("Admin Update Error:", err.message);
                    else console.log("Admin account updated: Phone: admin, Pass: admin123");
                });
            } else {
                db.run("INSERT INTO users (name, phone, email, password, is_admin, wallet_address, balance) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    ['System Admin', 'admin', 'admin@genx.hq', hashedPassword, 1, 'admin_vault', 0], (err) => {
                    if (err) console.error("Admin Creation Error:", err.message);
                    else console.log("Admin account created: Phone: admin, Pass: admin123");
                });
            }
        });
    });
}

setupAdmin().then(() => {
    // delay close to ensure async runs
    setTimeout(() => db.close(), 2000);
});
