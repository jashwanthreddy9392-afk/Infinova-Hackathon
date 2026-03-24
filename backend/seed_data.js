const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

const fakeUsers = [
    { name: 'Arjun Sharma', phone: '9876543210', email: 'arjun@example.com' },
    { name: 'Priya Patel', phone: '8765432109', email: 'priya@example.com' },
    { name: 'Rahul Desai', phone: '7654321098', email: 'rahul@example.com' },
    { name: 'Sneha Reddy', phone: '6543210987', email: 'sneha@example.com' },
    { name: 'Vikram Singh', phone: '5432109876', email: 'vikram@example.com' }
];

async function seed() {
    console.log("Seeding fake users and transactions...");
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    db.serialize(() => {
        let userIds = [];
        let completedUsers = 0;

        fakeUsers.forEach((user, index) => {
            const fakeWallet = `GENX${Math.random().toString(36).substring(2, 10).toUpperCase()}ADDRESS${index}`;
            const startingBalance = Math.floor(Math.random() * 500) + 100;

            db.run(
                "INSERT INTO users (name, phone, email, password, wallet_address, is_verified, balance, is_admin) VALUES (?, ?, ?, ?, ?, 1, ?, 0)",
                [user.name, user.phone, user.email, hashedPassword, fakeWallet, startingBalance],
                function(err) {
                    if (err) console.error("Error inserting user:", err.message);
                    else {
                        userIds.push(this.lastID);
                    }
                    
                    completedUsers++;
                    if (completedUsers === fakeUsers.length) {
                        insertTransactions(userIds);
                    }
                }
            );
        });
    });
}

function insertTransactions(userIds) {
    if (userIds.length < 2) return db.close();

    db.serialize(() => {
        for (let i = 0; i < 15; i++) {
            const isBuy = Math.random() > 0.5;
            const amount = Math.floor(Math.random() * 50) + 5;
            
            // Random date in the last 7 days for sqlite DATETIME
            const fakeDate = new Date(Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000)).toISOString().replace('T', ' ').split('.')[0];

            if (isBuy) {
                const userId = userIds[Math.floor(Math.random() * userIds.length)];
                const status = Math.random() > 0.2 ? 'completed' : 'pending';
                db.run(
                    "INSERT INTO transactions (from_user_id, to_user_id, type, amount, tx_hash, status, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [userId, userId, 'buy', amount, `PaymentScreenshot_${Date.now() + i}`, status, fakeDate],
                    (err) => { if (err) console.error("Tx Error (buy):", err.message); }
                );
            } else {
                const fromId = userIds[Math.floor(Math.random() * userIds.length)];
                let toId = userIds[Math.floor(Math.random() * userIds.length)];
                while (toId === fromId) toId = userIds[Math.floor(Math.random() * userIds.length)];

                db.run(
                    "INSERT INTO transactions (from_user_id, to_user_id, type, amount, tx_hash, status, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [fromId, toId, 'transfer', amount, `local_tx_${Date.now() + i}`, 'completed', fakeDate],
                    (err) => { if (err) console.error("Tx Error (transfer):", err.message); }
                );
            }
        }
        
        // Add 3 transactions explicitly to User ID 1 (Admin/Your account)
        for(let i=0; i<3; i++) {
           const fakeDate = new Date(Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000)).toISOString().replace('T', ' ').split('.')[0];
           db.run(
               "INSERT INTO transactions (from_user_id, to_user_id, type, amount, tx_hash, status, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)",
               [userIds[0], 1, 'transfer', 25, `local_tx_admin_${Date.now() + i}`, 'completed', fakeDate]
           );
        }
    });

    setTimeout(() => {
        console.log("✅ Successfully seeded 5 fake users and 15 fake transactions!");
        console.log("Passwords for all fake users is: password123");
        db.close();
    }, 1000);
}

seed();
