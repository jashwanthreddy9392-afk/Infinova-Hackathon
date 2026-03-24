const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, '../frontend/genx.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const cssInjection = `
        /* --- Sidebar Navigation --- */
        .sidebar {
            position: fixed; left: 0; top: 0; width: 250px; height: 100%;
            background: var(--glass-bg); backdrop-filter: blur(12px); border-right: 1px solid var(--glass-border);
            display: flex; flex-direction: column; padding: 2rem 1rem; z-index: 15;
            transform: translateX(-100%); transition: transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .sidebar.visible { transform: translateX(0); }
        .sidebar-logo {
            font-family: 'Orbitron', sans-serif; font-size: 2rem; color: var(--neon-blue);
            text-align: center; margin-bottom: 3rem; letter-spacing: 4px; text-shadow: 0 0 15px rgba(0,243,255,0.5);
        }
        .nav-btn {
            background: transparent; border: none; color: rgba(255,255,255,0.6); padding: 1rem;
            font-size: 1.1rem; font-family: 'Rajdhani', sans-serif; font-weight: 600; text-align: left;
            cursor: pointer; border-radius: 12px; margin-bottom: 0.5rem; transition: all 0.3s;
        }
        .nav-btn:hover, .nav-btn.active {
            background: rgba(0,243,255,0.1); color: white; box-shadow: inset 4px 0 0 var(--neon-blue);
        }
        #main-content {
            margin-left: 0; transition: margin-left 0.5s; width: 100%; height: 100%;
            display: flex; justify-content: center; align-items: center;
        }
        .panel { display: none; width: 450px; max-width: 90vw; animation: fadeIn 0.5s forwards; }
        .panel.active { display: block; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }

        /* Transfer Modal / Payment UI */
        #transfer-overlay {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.85); backdrop-filter: blur(8px);
            z-index: 40; display: none; justify-content: center; align-items: center;
        }
        .payment-modal {
            background: rgba(20, 20, 30, 0.9); border: 1px solid var(--neon-blue);
            border-radius: 30px; width: 380px; text-align: center; padding: 2.5rem;
            box-shadow: 0 20px 50px rgba(0,243,255,0.2);
        }
        .pay-avatar {
            width: 70px; height: 70px; border-radius: 50%; background: linear-gradient(135deg, var(--neon-blue), var(--neon-purple));
            margin: 0 auto 1rem; display: flex; align-items: center; justify-content: center; font-size: 2rem; font-family: 'Orbitron'; color: white;
        }
        .pay-amount-input {
            background: transparent; border: none; font-size: 3.5rem; color: white; text-align: center;
            width: 100%; outline: none; font-family: 'Orbitron'; margin: 1rem 0;
        }
        .success-tick {
            width: 80px; height: 80px; margin: 0 auto 1rem; border-radius: 50%; border: 4px solid #00ff88;
            display: flex; align-items: center; justify-content: center; font-size: 3rem; color: #00ff88;
            animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        @keyframes popIn { 0% { transform: scale(0); } 100% { transform: scale(1); } }
        .history-list { max-height: 400px; overflow-y: auto; text-align: left; margin-top: 1rem; padding-right: 5px; }
        .history-item { display: flex; justify-content: space-between; align-items: center; padding: 12px; border-bottom: 1px solid rgba(255,255,255,0.05); }
        .history-item.positive .amt { color: #00ff88; }
        .history-item.negative .amt { color: #ff3366; }
        .history-item .date { font-size: 0.75rem; color: rgba(255,255,255,0.5); }
        .input-styled { width: 100%; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); padding: 12px; border-radius: 12px; color: white; margin-bottom: 1rem;font-family: 'Rajdhani';}
`;
html = html.replace('</style>', cssInjection + '\n    </style>');

const htmlInjection = `
    <!-- Sidebar -->
    <div id="sidebar" class="sidebar">
        <div class="sidebar-logo">GENX</div>
        <button class="nav-btn active" onclick="switchPanel('home')">🪐 Vault</button>
        <button class="nav-btn" onclick="switchPanel('convert')">💸 Convert INR</button>
        <button class="nav-btn" onclick="switchPanel('history'); fetchHistory()">📜 History</button>
        <button class="nav-btn" onclick="switchPanel('contact')">📩 Contact Us</button>
        <button id="nav-btn-admin" class="nav-btn" style="display:none" onclick="switchPanel('admin'); fetchAdminHistory()">🛡️ Admin Dashboard</button>
    </div>

    <!-- Main Content -->
    <div id="main-content">
        <!-- Home Panel -->
        <div id="panel-home" class="panel glass-panel active wallet-display">
            <!-- AUTH STATUS (moved inside) -->
            <div class="auth-status" id="auth-status" style="position:static; justify-content:center; margin-bottom:1rem;">
                <button id="loginBtn" class="action-btn" onclick="document.getElementById('auth-modal').style.display='flex'">Login</button>
                <button id="signupBtn" class="action-btn" onclick="showSignup(); document.getElementById('auth-modal').style.display='flex'">Signup</button>
            </div>
            <h2 style="font-family:'Orbitron'; margin-bottom:20px;">My Asset Vault</h2>
            <div class="balance-label">Total Balance</div>
            <div class="balance-amount" id="balance">0 GX</div>
            <div class="ai-address">
                <div class="ai-badge"></div>
                <span id="ai-status">AI Agent Control Active • --</span>
            </div>
            <div class="actions-grid">
                <button class="action-btn" onclick="openTransferModal()">TRANSFER VIA GENX</button>
            </div>
        </div>

        <!-- Convert Panel -->
        <div id="panel-convert" class="panel glass-panel wallet-display">
            <h2 style="font-family:'Orbitron'; margin-bottom:20px;">Convert Fiat to GX</h2>
            <p style="color:rgba(255,255,255,0.6);margin-bottom:1rem;">Live Rate: 100 INR = 1 GX</p>
            <input type="number" id="inr-input" class="input-styled" placeholder="Enter INR Amount" oninput="updateGxPreview()">
            <div class="balance-label">You will receive</div>
            <div class="balance-amount" id="gx-preview" style="font-size:2rem;">0 GX</div>
            <button class="action-btn" style="width:100%; margin-top:1rem;" onclick="handleBuyGx()">DEPOSIT GX</button>
        </div>

        <!-- History Panel -->
        <div id="panel-history" class="panel glass-panel wallet-display">
            <h2 style="font-family:'Orbitron'; margin-bottom:20px;">Transaction History</h2>
            <div id="history-container" class="history-list">
                <p>Loading...</p>
            </div>
        </div>

        <!-- Contact Panel -->
        <div id="panel-contact" class="panel glass-panel wallet-display">
            <h2 style="font-family:'Orbitron'; margin-bottom:20px;">Contact GENX HQ</h2>
            <input type="text" id="contact-name" class="input-styled" placeholder="Your Name">
            <input type="email" id="contact-email" class="input-styled" placeholder="Your Email">
            <textarea id="contact-msg" class="input-styled" rows="4" placeholder="How can we help?"></textarea>
            <button class="action-btn" style="width:100%;" onclick="submitContact()">SEND TRANSMISSION</button>
        </div>

        <!-- Admin Panel -->
        <div id="panel-admin" class="panel glass-panel wallet-display">
            <h2 style="font-family:'Orbitron'; margin-bottom:20px; color: #ff3366;">Admin Dashboard</h2>
            <p style="color:rgba(255,255,255,0.6);font-size:0.8rem;">Global GENX Ledger Activity</p>
            <div id="admin-history-container" class="history-list">
            </div>
        </div>
    </div>

    <!-- Transfer Modal (GPay/FamPay Style) -->
    <div id="transfer-overlay">
        <div class="payment-modal">
            <div id="payment-input-mode">
                <div class="pay-avatar" id="pay-avatar">G</div>
                <h3 style="font-family:'Orbitron'; margin-bottom:10px;">Paying <span id="pay-to-name">...</span></h3>
                <input type="text" id="pay-phone-input" class="input-styled" placeholder="Recipient Phone No." oninput="document.getElementById('pay-avatar').innerText = this.value[0] ? this.value[0].toUpperCase() : 'G'; document.getElementById('pay-to-name').innerText = this.value || '...';">
                <div style="color:rgba(255,255,255,0.5);font-size:0.8rem;margin-bottom:5px;">Amount in GX</div>
                <input type="number" id="pay-amount" class="pay-amount-input" placeholder="0">
                <button class="action-btn" style="width:100%;margin-top:10px;" onclick="executeTransfer()">PAY SECURELY</button>
                <p style="margin-top:15px;color:rgba(255,255,255,0.4);font-size:0.8rem;cursor:pointer" onclick="closeTransferModal()">Cancel</p>
            </div>
            <div id="payment-success-mode" style="display:none;">
                <div class="success-tick">✓</div>
                <h2 style="font-family:'Orbitron'; margin-bottom:10px;">Payment Successful</h2>
                <p style="color:rgba(255,255,255,0.6);" id="success-msg">Verified on GENX Ledger</p>
                <button class="action-btn" style="width:100%;margin-top:20px;" onclick="closeTransferModal()">DONE</button>
            </div>
        </div>
    </div>
    <!-- AUTH MODAL -->
`;
html = html.replace(/<div id="dashboard">[\s\S]*?<!-- AUTH MODAL -->/, htmlInjection);

const jsInjection = `
        // NEW FEATURE SCRIPTS
        function switchPanel(panelId) {
            document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            document.getElementById('panel-' + panelId).classList.add('active');
            event.currentTarget.classList.add('active');
        }

        const originalInitApp = initApp;
        initApp = async function() {
            await originalInitApp();
            document.getElementById('sidebar').classList.add('visible');
            if (window.innerWidth > 768) {
                document.getElementById('main-content').style.marginLeft = '250px';
            }
        };

        const originalUpdateAuthUI = updateAuthUI;
        updateAuthUI = function() {
            const status = document.getElementById('auth-status');
            if (token && user.name) {
                status.innerHTML = \`
                    <span style="color:var(--neon-blue);font-size:0.8rem;">\${user.name}</span>
                    <button class="action-btn" onclick="logout()" style="padding:0.3rem 0.8rem;font-size:0.7rem;">Logout</button>
                \`;
                document.getElementById('ai-status').textContent = \`AI Active • \${user.phone}\`;
                // Check if user is admin silently
                fetch('http://localhost:5000/api/admin/history', { headers: { 'Authorization': 'Bearer ' + token } })
                    .then(r => { if(r.ok) document.getElementById('nav-btn-admin').style.display = 'flex'; })
                    .catch(()=>{});
            } else {
                status.innerHTML = \`
                    <button id="loginBtn" class="action-btn" onclick="document.getElementById('auth-modal').style.display='flex'">Login</button>
                    <button id="signupBtn" class="action-btn" onclick="showSignup(); document.getElementById('auth-modal').style.display='flex'">Signup</button>
                \`;
                document.getElementById('nav-btn-admin').style.display = 'none';
            }
        };

        function updateGxPreview() {
            const inr = document.getElementById('inr-input').value;
            document.getElementById('gx-preview').innerText = inr ? (inr / 100).toFixed(2) + ' GX' : '0 GX';
        }

        async function handleBuyGx() {
            const inrAmount = document.getElementById('inr-input').value;
            if(!inrAmount || inrAmount <= 0) return alert('Enter valid INR amount');
            try {
                const res = await fetch('http://localhost:5000/api/wallet/buy', {
                    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                    body: JSON.stringify({ inrAmount })
                });
                const data = await res.json();
                if(res.ok && data.gxAmount) {
                    alert('✅ ' + data.msg);
                    document.getElementById('inr-input').value = '';
                    updateGxPreview();
                    updateBalance();
                } else alert('❌ ' + (data.msg || 'Conversion failed'));
            } catch(e) { alert('Conversion failed'); }
        }

        async function fetchHistory() {
            const c = document.getElementById('history-container');
            c.innerHTML = '<p>Loading...</p>';
            if(!token) return c.innerHTML = '<p style="color:#ff3366">Please login first.</p>';
            try {
                const res = await fetch('http://localhost:5000/api/wallet/history', { headers: { 'Authorization': 'Bearer ' + token } });
                const data = await res.json();
                if(!data || !data.length) return c.innerHTML = '<p style="color:rgba(255,255,255,0.5)">No transactions found.</p>';
                
                c.innerHTML = data.map(tx => {
                    const isPositive = (tx.to_user_id === user.id && tx.from_user_id !== user.id) || tx.type === 'buy';
                    const sign = isPositive ? '+' : '-';
                    const typeClass = isPositive ? 'positive' : 'negative';
                    const date = new Date(tx.timestamp).toLocaleString();
                    return \`<div class="history-item \${typeClass}">
                        <div>
                            <div style="font-family:'Orbitron'">\${tx.type.toUpperCase()}</div>
                            <div class="date">\${date} | Hash: \${tx.tx_hash ? tx.tx_hash.substring(0,8) + '...' : 'N/A'}</div>
                        </div>
                        <div class="amt">\${sign}\${tx.amount} GX</div>
                    </div>\`;
                }).join('');
            } catch(e) { c.innerHTML = '<p>Failed to load history.</p>'; }
        }

        async function fetchAdminHistory() {
            const c = document.getElementById('admin-history-container');
            c.innerHTML = '<p>Loading Global Ledger...</p>';
            try {
                const res = await fetch('http://localhost:5000/api/admin/history', { headers: { 'Authorization': 'Bearer ' + token } });
                const data = await res.json();
                if(!res.ok) return c.innerHTML = '<p style="color:#ff3366">Access Denied.</p>';
                
                c.innerHTML = data.map(tx => {
                    const date = new Date(tx.timestamp).toLocaleString();
                    return \`<div class="history-item">
                        <div>
                            <div style="font-family:'Orbitron'; color:var(--neon-blue);">\${tx.type.toUpperCase()} (ID: \${tx.id})</div>
                            <div class="date">\${date} | From User \${tx.from_user_id} -> To User \${tx.to_user_id}</div>
                        </div>
                        <div style="color:#fff">\${tx.amount} GX</div>
                    </div>\`;
                }).join('');
            } catch(e) { c.innerHTML = '<p>Access Denied.</p>'; }
        }

        function submitContact() {
            const name = document.getElementById('contact-name').value;
            const msg = document.getElementById('contact-msg').value;
            if(!name || !msg) return alert('Fill required fields');
            alert('Transmission sent to GENX HQ! We will route ' + name + '\\'s message.');
            document.getElementById('contact-msg').value = '';
        }

        // --- MODERN TRANSFER MODAL ---
        function openTransferModal() {
            if(!token) return document.getElementById('auth-modal').style.display = 'flex';
            document.getElementById('transfer-overlay').style.display = 'flex';
            document.getElementById('payment-input-mode').style.display = 'block';
            document.getElementById('payment-success-mode').style.display = 'none';
            document.getElementById('pay-phone-input').value = '';
            document.getElementById('pay-amount').value = '';
            document.getElementById('pay-to-name').innerText = '...';
            document.getElementById('pay-avatar').innerText = 'G';
        }
        function closeTransferModal() {
            document.getElementById('transfer-overlay').style.display = 'none';
        }
        async function executeTransfer() {
            const toPhone = document.getElementById('pay-phone-input').value;
            const amount = document.getElementById('pay-amount').value;
            if(!toPhone || !amount || amount <= 0) return alert('Invalid details');
            
            try {
                const res = await fetch('http://localhost:5000/api/wallet/transfer', {
                    method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
                    body: JSON.stringify({ toPhone, amount: parseFloat(amount) })
                });
                const data = await res.json();
                if(data.msg === 'Transfer success') {
                    document.getElementById('payment-input-mode').style.display = 'none';
                    document.getElementById('payment-success-mode').style.display = 'block';
                    updateBalance();
                } else alert('❌ ' + (data.msg || 'Transfer failed'));
            } catch(e) { alert('Transfer failed. Check backend status.'); }
        }

        // CHAT MESSAGES`;

html = html.replace(/async function triggerAction\(type\) \{[\s\S]*?\}\s*\n/, '');
html = html.replace('// CHAT MESSAGES', jsInjection);

fs.writeFileSync(htmlPath, html, 'utf8');
console.log('Successfully orchestrated UI injection!');
