const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.sqlite');
db.serialize(() => {
    db.run("ALTER TABLE transactions ADD COLUMN status TEXT DEFAULT 'completed'", (err) => {
        if(err) console.log("Status column check:", err.message);
        else console.log("Added status column successfully.");
    });
    db.run("UPDATE users SET is_admin = 1", (err) => {
        if(err) console.log("Error updating users:", err.message);
        else console.log("All existing users have been upgraded to Admin successfully.");
    });
});
db.close();
