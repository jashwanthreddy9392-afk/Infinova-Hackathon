const fs = require('fs');
const path = require('path');
const htmlPath = path.join(__dirname, '../frontend/genx.html');
let content = fs.readFileSync(htmlPath, 'utf8');

// Remove broken monkey patching
content = content.replace(/const originalInitApp = initApp;[\s\S]*?document\.getElementById\('nav-btn-admin'\)\.style\.display = 'none';\n            }\n        };/, '');

// Replace initApp
content = content.replace(/async function initApp\(\) \{[\s\S]*?attachEventListeners\(\);\n        \}/, `async function initApp() {
            token = localStorage.getItem('token');
            user = JSON.parse(localStorage.getItem('user')) || {};
            if (token) {
                await updateBalance();
                updateAuthUI();
            }
            attachEventListeners();
            document.getElementById('sidebar').classList.add('visible');
            if (window.innerWidth > 768) {
                document.getElementById('main-content').style.marginLeft = '250px';
            }
        }`);

// Replace updateAuthUI
content = content.replace(/function updateAuthUI\(\) \{[\s\S]*?\}\n        \}/, `function updateAuthUI() {
            const status = document.getElementById('auth-status');
            if (token && Object.keys(user).length > 0) {
                status.innerHTML = \`
                    <span style="color:var(--neon-blue);font-size:0.8rem;">\${user.name}</span>
                    <button class="action-btn" onclick="logout()" style="padding:0.3rem 0.8rem;font-size:0.7rem;">Logout</button>
                \`;
                document.getElementById('ai-status').textContent = \`AI Active • \${user.phone || ''}\`;
                // Check if admin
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
        }`);

fs.writeFileSync(htmlPath, content, 'utf8');
console.log('Fixed JS Syntax errors in genx.html!');
