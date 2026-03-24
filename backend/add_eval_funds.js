const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const db = new sqlite3.Database(path.join(__dirname, 'database.sqlite'));

db.serialize(() => {
    // 1. Update the user balance
    db.run("UPDATE users SET balance = balance + 2220 WHERE phone = '9063903030'", function(err) {
        if (err) console.error("Update Error:", err.message);
        else console.log("Balance updated successfully. Rows changed:", this.changes);
    });

    // 2. Add an explicit transfer log into the transaction history so it shows up
    const insertSQL = `
        INSERT INTO transactions (from_user_id, to_user_id, type, amount, tx_hash, status, timestamp)
        SELECT 
            1 as from_user_id, 
            id as to_user_id, 
            'transfer' as type, 
            2220 as amount, 
            'eval_deposit_' || abs(random() % 100000) as tx_hash, 
            'completed' as status, 
            datetime('now') as timestamp
        FROM users WHERE phone = '9063903030'
    `;
    
    db.run(insertSQL, function(err) {
        if (err) console.error("Insert Error:", err.message);
        else console.log("Transaction successfully logged in ledger. Rows added:", this.changes);
    });
});

setTimeout(() => db.close(), 1000);
