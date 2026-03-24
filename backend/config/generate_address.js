const algosdk = require('algosdk');
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '../.env');

function getOrCreateDefaultAddress() {
    // If already set in env, return it
    if (process.env.DEFAULT_WALLET_ADDRESS && process.env.DEFAULT_WALLET_ADDRESS.length > 10) {
        return process.env.DEFAULT_WALLET_ADDRESS;
    }

    // Generate a new Algorand account
    const account = algosdk.generateAccount();
    const address = account.addr;

    // Append to .env file
    try {
        let envContent = fs.readFileSync(envPath, 'utf8');
        if (envContent.includes('DEFAULT_WALLET_ADDRESS')) {
            // Replace existing empty value
            envContent = envContent.replace(
                /DEFAULT_WALLET_ADDRESS=.*/,
                `DEFAULT_WALLET_ADDRESS=${address}`
            );
        } else {
            // Append new key
            envContent += `\n# Default GENX System Wallet\nDEFAULT_WALLET_ADDRESS=${address}\n`;
        }
        fs.writeFileSync(envPath, envContent, 'utf8');
        process.env.DEFAULT_WALLET_ADDRESS = address;
        console.log(`✅ Generated new default GENX address: ${address}`);
    } catch (err) {
        console.error('⚠️ Could not write address to .env:', err.message);
        process.env.DEFAULT_WALLET_ADDRESS = address;
    }

    return address;
}

module.exports = { getOrCreateDefaultAddress };
