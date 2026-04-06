const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('ERRO: variável MONGODB_URI não definida.');
  process.exit(1);
}

mongoose.connect(MONGODB_URI)
  .then(() => console.log('MongoDB conectado.'))
  .catch(err => { console.error('Erro ao conectar MongoDB:', err); process.exit(1); });

// Vault schema — documento singleton (id fixo = "vault")
const vaultSchema = new mongoose.Schema({
  _id: { type: String, default: 'vault' },
  encryptedData: { type: String, default: null }
});
const Vault = mongoose.model('Vault', vaultSchema);

// In-memory relay sessions (one-time tokens, expiram em 60s)
const relaySessions = new Map();

app.use(cors());
app.use(express.json());

// ─── Vault routes ─────────────────────────────────────────────────────────────

app.get('/api/vault', async (req, res) => {
  try {
    const vault = await Vault.findById('vault');
    res.json({ encryptedData: vault ? vault.encryptedData : null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao ler o cofre.' });
  }
});

app.post('/api/vault', async (req, res) => {
  const { encryptedData } = req.body;
  if (encryptedData === undefined) {
    return res.status(400).json({ error: 'encryptedData param is required.' });
  }
  try {
    await Vault.findByIdAndUpdate(
      'vault',
      { encryptedData },
      { upsert: true, new: true }
    );
    res.json({ success: true, message: 'Cofre salvo com sucesso.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao gravar o cofre.' });
  }
});

// ─── Relay / Autofill routes ──────────────────────────────────────────────────

app.post('/api/relay-session', (req, res) => {
  const { user, pass, link, name } = req.body;
  if (!user || !pass || !link) {
    return res.status(400).json({ error: 'user, pass e link são obrigatórios.' });
  }
  const token = crypto.randomUUID();
  relaySessions.set(token, { user, pass, link, name: name || link, createdAt: Date.now() });
  setTimeout(() => relaySessions.delete(token), 60_000);
  res.json({ token });
});

app.get('/relay', (req, res) => {
  const { token } = req.query;
  const session = token ? relaySessions.get(token) : null;

  if (!session) {
    return res.status(404).send(`
      <!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
      <title>Sessão inválida — Kryptos</title>
      <style>body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f0f15;color:#fff;}
      .box{text-align:center;padding:40px;background:rgba(255,255,255,.05);border-radius:20px;border:1px solid rgba(255,255,255,.1);}
      h2{color:#f87171;}p{color:#94a3b8;}</style></head>
      <body><div class="box"><h2>⚠️ Link expirado ou inválido</h2>
      <p>Este link de acesso rápido expirou (60s) ou já foi utilizado.</p>
      <p>Volte ao Kryptos e clique em "⚡ Abrir" novamente.</p></div></body></html>
    `);
  }

  relaySessions.delete(token);

  const { user, pass, link, name } = session;
  const safeLink = link.replace(/"/g, '&quot;');
  const safeName = name.replace(/</g, '&lt;');
  const safeUser = user.replace(/"/g, '&quot;').replace(/</g, '&lt;');

  res.send(`<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kryptos — Abrindo ${safeName}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

    :root {
      --bg: #0f0f15;
      --card: rgba(255,255,255,0.04);
      --border: rgba(255,255,255,0.1);
      --accent: #7c3aed;
      --accent2: #06b6d4;
      --green: #10b981;
      --text: #e2e8f0;
      --muted: #64748b;
    }

    body {
      font-family: 'Inter', system-ui, sans-serif;
      background: var(--bg);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 24px;
      padding: 24px;
      color: var(--text);
    }

    body::before {
      content: '';
      position: fixed; inset: 0;
      background: radial-gradient(ellipse 80% 60% at 50% 0%, rgba(124,58,237,0.2), transparent 70%);
      pointer-events: none;
    }

    .logo {
      display: flex; align-items: center; gap: 10px;
      font-size: 1.1rem; font-weight: 700; color: var(--text);
      opacity: 0.7;
    }
    .logo-icon { font-size: 1.4rem; }

    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 36px 40px;
      width: 100%;
      max-width: 520px;
      backdrop-filter: blur(20px);
      box-shadow: 0 25px 60px rgba(0,0,0,0.5);
      animation: slideUp 0.4s cubic-bezier(0.16,1,0.3,1);
    }
    @keyframes slideUp {
      from { opacity:0; transform:translateY(20px); }
      to   { opacity:1; transform:translateY(0); }
    }

    .app-badge {
      display: inline-flex; align-items: center; gap: 8px;
      background: rgba(124,58,237,0.15);
      border: 1px solid rgba(124,58,237,0.3);
      border-radius: 50px;
      padding: 6px 14px;
      font-size: 0.85rem; font-weight: 600;
      color: #a78bfa;
      margin-bottom: 20px;
    }

    h1 {
      font-size: 1.5rem; font-weight: 700;
      margin-bottom: 6px; line-height: 1.3;
    }
    .subtitle {
      color: var(--muted); font-size: 0.9rem; margin-bottom: 28px;
      line-height: 1.5;
    }

    .cred-box {
      background: rgba(255,255,255,0.03);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      margin-bottom: 24px;
    }
    .cred-row {
      display: flex; align-items: center;
      padding: 12px 16px; gap: 12px;
      border-bottom: 1px solid var(--border);
    }
    .cred-row:last-child { border-bottom: none; }
    .cred-label {
      font-size: 0.75rem; font-weight: 600; letter-spacing: 0.05em;
      text-transform: uppercase; color: var(--muted);
      min-width: 60px;
    }
    .cred-value {
      flex: 1; font-size: 0.9rem; color: var(--text);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .copy-btn {
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--border);
      border-radius: 8px;
      color: var(--text); cursor: pointer;
      font-size: 0.75rem; font-weight: 600;
      padding: 5px 10px;
      transition: all 0.2s;
    }
    .copy-btn:hover { background: rgba(255,255,255,0.1); border-color: var(--accent2); color: var(--accent2); }
    .copy-btn.copied { background: rgba(16,185,129,0.15); border-color: var(--green); color: var(--green); }

    .actions { display: flex; flex-direction: column; gap: 12px; }

    .btn-primary {
      display: flex; align-items: center; justify-content: center; gap: 10px;
      padding: 14px 24px; border-radius: 12px; border: none; cursor: pointer;
      font-size: 1rem; font-weight: 700; font-family: inherit;
      background: linear-gradient(135deg, var(--accent), #9333ea);
      color: #fff;
      box-shadow: 0 4px 20px rgba(124,58,237,0.4);
      transition: all 0.2s; text-decoration: none; width: 100%;
    }
    .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(124,58,237,0.5); }
    .btn-primary:active { transform: translateY(0); }

    .btn-secondary {
      display: flex; align-items: center; justify-content: center; gap: 10px;
      padding: 12px 24px; border-radius: 12px; cursor: pointer;
      font-size: 0.9rem; font-weight: 600; font-family: inherit;
      background: transparent;
      border: 1px solid var(--border);
      color: var(--text);
      transition: all 0.2s; text-decoration: none; width: 100%;
    }
    .btn-secondary:hover { background: rgba(255,255,255,0.05); border-color: rgba(255,255,255,0.2); }

    .hint {
      display: flex; align-items: flex-start; gap: 10px;
      background: rgba(6,182,212,0.08);
      border: 1px solid rgba(6,182,212,0.2);
      border-radius: 10px;
      padding: 12px 14px;
      font-size: 0.82rem;
      color: #67e8f9;
      line-height: 1.5;
      margin-top: 16px;
    }
    .hint-icon { font-size: 1rem; flex-shrink: 0; margin-top: 1px; }

    .step-list {
      list-style: none;
      counter-reset: steps;
      display: flex; flex-direction: column; gap: 8px;
      margin-bottom: 20px;
    }
    .step-list li {
      counter-increment: steps;
      display: flex; align-items: center; gap: 12px;
      font-size: 0.88rem; color: var(--muted);
    }
    .step-list li::before {
      content: counter(steps);
      background: rgba(124,58,237,0.2);
      color: #a78bfa;
      border-radius: 50%; min-width: 22px; height: 22px;
      display: flex; align-items: center; justify-content: center;
      font-size: 0.75rem; font-weight: 700;
    }
    .step-list li.done { color: var(--green); }
    .step-list li.done::before { background: rgba(16,185,129,0.2); color: var(--green); }

    #status-bar {
      font-size: 0.82rem; text-align: center;
      color: var(--muted); min-height: 20px;
      transition: color 0.3s;
    }
    #status-bar.success { color: var(--green); }
    #status-bar.warn    { color: #fbbf24; }
  </style>
</head>
<body>
  <div class="logo"><span class="logo-icon">🔐</span> Kryptos — Acesso Rápido</div>

  <div class="card">
    <div class="app-badge">⚡ Autofill Assistant</div>
    <h1>Abrindo: ${safeName}</h1>
    <p class="subtitle">Suas credenciais estão prontas. Clique abaixo para abrir o site — o preenchimento será guiado automaticamente.</p>

    <div class="cred-box">
      <div class="cred-row">
        <span class="cred-label">Usuário</span>
        <span class="cred-value" id="val-user">${safeUser}</span>
        <button class="copy-btn" id="btn-copy-user" onclick="copyField('user')">Copiar</button>
      </div>
      <div class="cred-row">
        <span class="cred-label">Senha</span>
        <span class="cred-value">••••••••</span>
        <button class="copy-btn" id="btn-copy-pass" onclick="copyField('pass')">Copiar</button>
      </div>
    </div>

    <ol class="step-list" id="steps-list">
      <li id="step-1">Copiar usuário para a área de transferência</li>
      <li id="step-2">Abrir o site em nova aba</li>
      <li id="step-3">Copiar senha automaticamente</li>
    </ol>

    <div class="actions">
      <button class="btn-primary" id="launch-btn" onclick="launchSequence()">
        ⚡ Abrir ${safeName} com Autofill
      </button>
      <a class="btn-secondary" href="${safeLink}" target="_blank" rel="noopener noreferrer">
        🔗 Abrir diretamente (sem autofill)
      </a>
    </div>

    <div class="hint">
      <span class="hint-icon">💡</span>
      <span>O usuário será copiado antes de abrir o site. Após a página carregar, cole (<strong>Ctrl+V</strong>) no campo de usuário. A senha será copiada automaticamente em seguida.</span>
    </div>

    <div id="status-bar"></div>
  </div>

  <script>
    const CREDENTIALS = {
      user: ${JSON.stringify(user)},
      pass: ${JSON.stringify(pass)},
      link: ${JSON.stringify(link)}
    };

    let launched = false;

    function setStatus(msg, type = '') {
      const el = document.getElementById('status-bar');
      el.textContent = msg;
      el.className = type;
    }

    function markStep(n, done = true) {
      const el = document.getElementById('step-' + n);
      if (el && done) el.classList.add('done');
    }

    async function copyToClipboard(text) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      }
    }

    async function copyField(field) {
      const value = CREDENTIALS[field];
      const btn = document.getElementById('btn-copy-' + field);
      const ok = await copyToClipboard(value);
      if (ok) {
        btn.textContent = '✓ Copiado!';
        btn.classList.add('copied');
        setTimeout(() => { btn.textContent = 'Copiar'; btn.classList.remove('copied'); }, 2000);
      }
    }

    async function launchSequence() {
      if (launched) return;
      launched = true;
      const btn = document.getElementById('launch-btn');
      btn.disabled = true;
      btn.textContent = '⏳ Preparando...';

      const userOk = await copyToClipboard(CREDENTIALS.user);
      if (userOk) {
        markStep(1);
        setStatus('✅ Usuário copiado! Cole no campo de login.', 'success');
        const userBtn = document.getElementById('btn-copy-user');
        userBtn.textContent = '✓ Copiado!';
        userBtn.classList.add('copied');
      } else {
        setStatus('⚠️ Não foi possível copiar automaticamente. Use os botões acima.', 'warn');
      }

      btn.textContent = '🌐 Abrindo ${safeName}...';

      await new Promise(r => setTimeout(r, 600));
      markStep(2);
      window.open(${JSON.stringify(link)}, '_blank', 'noopener,noreferrer');
      setStatus('🌐 Site aberto! Cole o usuário (Ctrl+V) e aguarde...', '');

      await new Promise(r => setTimeout(r, 2800));
      const passOk = await copyToClipboard(CREDENTIALS.pass);
      if (passOk) {
        markStep(3);
        setStatus('🔑 Senha copiada! Agora cole no campo de senha (Ctrl+V).', 'success');
        const passBtn = document.getElementById('btn-copy-pass');
        passBtn.textContent = '✓ Copiado!';
        passBtn.classList.add('copied');
      }

      btn.textContent = '✅ Concluído!';
      btn.style.background = 'linear-gradient(135deg, #059669, #10b981)';
      btn.style.boxShadow = '0 4px 20px rgba(16,185,129,0.4)';

      setTimeout(() => {
        btn.disabled = false; launched = false;
        btn.textContent = '⚡ Abrir ${safeName} com Autofill';
        btn.style.background = '';
        btn.style.boxShadow = '';
        setStatus('');
        document.querySelectorAll('.copy-btn.copied').forEach(b => {
          b.textContent = 'Copiar'; b.classList.remove('copied');
        });
      }, 8000);
    }
  </script>
</body>
</html>`);
});

// ─── Start server ─────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`Backend vault rodando na porta ${PORT}`);
  console.log(`Relay autofill disponível em /relay`);
});
