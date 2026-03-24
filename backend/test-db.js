const mysql = require('mysql2/promise');
require('dotenv').config();

async function test() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASS,
        });
        console.log("Connected to MySQL successfully!");
        
        await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
        console.log(`Database ${process.env.DB_NAME} exists or created.`);
        
        await connection.query(`USE ${process.env.DB_NAME}`);
        await connection.query(`CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255),
            phone VARCHAR(255),
            email VARCHAR(255),
            password VARCHAR(255),
            wallet_address VARCHAR(255),
            is_verified BOOLEAN DEFAULT FALSE,
            balance DECIMAL(10,2) DEFAULT 0
        )`);
        console.log("Users table verified.");
        
        await connection.end();
    } catch (err) {
        console.error("ERROR_CODE:", err.code);
        console.error("ERROR_MSG:", err.message);
    }
}

test();
