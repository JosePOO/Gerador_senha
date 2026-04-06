// script.js
document.addEventListener('DOMContentLoaded', () => {
    // Inicializa ícones Lucide
    lucide.createIcons();

    // DOM Elements
    const authScreen = document.getElementById('auth-screen');
    const dashboardScreen = document.getElementById('dashboard-screen');
    const authForm = document.getElementById('master-password-form');
    const masterPasswordInput = document.getElementById('master-password');
    const authMessage = document.getElementById('auth-message');
    const btnLoginText = document.getElementById('btn-login-text');
    
    const addForm = document.getElementById('add-credential-form');
    const credentialsList = document.getElementById('credentials-list');
    const searchInput = document.getElementById('search-input');
    const btnLock = document.getElementById('btn-lock');

    // Estado da Aplicação
    let currentMasterKey = null;
    let credentials = [];

    // Keys do LocalStorage
    const STORAGE_KEY_HASH = 'kryptos_master_hash';
    const STORAGE_KEY_DATA = 'kryptos_data';

    // === Helpers ===

    // Mostra Toast Nofification
    const showToast = (message, icon = 'info') => {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<i data-lucide="${icon}"></i> <span>${message}</span>`;
        container.appendChild(toast);
        lucide.createIcons();
        
        setTimeout(() => {
            toast.style.animation = 'fadeOut 0.3s forwards';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };

    // === Autenticação & Criptografia ===

    // Checa se já existe senha mestre
    const isFirstAccess = () => !localStorage.getItem(STORAGE_KEY_HASH);

    if (isFirstAccess()) {
        btnLoginText.textContent = 'Criar Cofre';
    } else {
        btnLoginText.textContent = 'Acessar Cofre';
    }

    // Hash da senha (para verificar login sem salvar a senha em si)
    const hashPassword = (password) => {
        return CryptoJS.SHA256(password).toString();
    };

    // Autenticação Form Submit
    authForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const pwd = masterPasswordInput.value.trim();
        
        if (!pwd) {
            authMessage.textContent = 'Por favor, digite uma senha.';
            return;
        }

        if (isFirstAccess()) {
            // Primeiro acesso: Salvar o hash
            localStorage.setItem(STORAGE_KEY_HASH, hashPassword(pwd));
            
            // Inicializar array vazio criptografado
            const encryptedEmpty = CryptoJS.AES.encrypt(JSON.stringify([]), pwd).toString();
            localStorage.setItem(STORAGE_KEY_DATA, encryptedEmpty);
            
            loginSuccess(pwd);
            showToast('Cofre criado com sucesso!', 'check-circle');
        } else {
            // Acessos subsequentes: Verificar hash
            const storedHash = localStorage.getItem(STORAGE_KEY_HASH);
            if (hashPassword(pwd) === storedHash) {
                loginSuccess(pwd);
                showToast('Acesso concedido.', 'unlock');
            } else {
                authMessage.textContent = 'Senha incorreta. Tente novamente.';
                masterPasswordInput.value = '';
            }
        }
    });

    const loginSuccess = (pwd) => {
        currentMasterKey = pwd; // Salvar a chave em memória apenas
        masterPasswordInput.value = '';
        authMessage.textContent = '';
        authScreen.classList.add('hidden');
        dashboardScreen.classList.remove('hidden');
        
        loadCredentials();
    };

    btnLock.addEventListener('click', () => {
        currentMasterKey = null;
        credentials = [];
        dashboardScreen.classList.add('hidden');
        authScreen.classList.remove('hidden');
        authScreen.style.opacity = '1';
        btnLoginText.textContent = 'Acessar Cofre';
        showToast('Cofre bloqueado com segurança.', 'lock');
    });

    // === Manipulação de Dados (CRUD) ===

    const loadCredentials = () => {
        try {
            const encryptedData = localStorage.getItem(STORAGE_KEY_DATA);
            if (!encryptedData) {
                credentials = [];
            } else {
                const bytes = CryptoJS.AES.decrypt(encryptedData, currentMasterKey);
                const decryptedText = bytes.toString(CryptoJS.enc.Utf8);
                credentials = JSON.parse(decryptedText);
            }
            renderCredentials();
        } catch (error) {
            console.error(error);
            showToast('Erro ao descriptografar dados. Senha corrompida?', 'alert-triangle');
        }
    };

    const saveCredentials = () => {
        const encryptedData = CryptoJS.AES.encrypt(JSON.stringify(credentials), currentMasterKey).toString();
        localStorage.setItem(STORAGE_KEY_DATA, encryptedData);
    };

    // Adicionar Nova Credencial
    addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const appName = document.getElementById('app-name').value;
        const appLink = document.getElementById('app-link').value;
        const appUser = document.getElementById('app-user').value;
        const appPass = document.getElementById('app-pass').value;

        const newCred = {
            id: Date.now().toString(),
            name: appName,
            link: appLink,
            user: appUser,
            pass: appPass,
            createdAt: new Date().toISOString()
        };

        credentials.push(newCred);
        saveCredentials();
        renderCredentials();
        
        addForm.reset();
        showToast('Credencial adicionada com sucesso!', 'plus-circle');
    });

    // Excluir Credencial
    window.deleteCredential = (id) => {
        if(confirm('Tem certeza que deseja excluir esta credencial?')) {
            credentials = credentials.filter(c => c.id !== id);
            saveCredentials();
            renderCredentials();
            showToast('Credencial removida.', 'trash-2');
        }
    };

    // Visualizar e Copiar
    window.copyToClipboard = async (text, typeName) => {
        try {
            await navigator.clipboard.writeText(text);
            showToast(`${typeName} copiado!`, 'copy-check');
        } catch (err) {
            showToast('Erro ao copiar.', 'alert-triangle');
        }
    };

    window.toggleVisibility = (id) => {
        const input = document.getElementById(id);
        const btn = document.querySelector(`button[data-target="${id}"]`);
        const icon = btn.querySelector('i');
        
        if (input.type === 'password') {
            input.type = 'text';
            icon.setAttribute('data-lucide', 'eye-off');
        } else {
            input.type = 'password';
            icon.setAttribute('data-lucide', 'eye');
        }
        lucide.createIcons();
    };

    // Search local
    searchInput.addEventListener('input', (e) => {
        renderCredentials(e.target.value);
    });

    // Delegar evento para Mostrar/Esconder Senha no Form ADD
    document.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('.toggle-password');
        if (targetBtn) {
            const tempId = targetBtn.getAttribute('data-target');
            if (tempId === 'app-pass') toggleVisibility(tempId);
        }
    });

    // === Renderização ===

    const renderCredentials = (filter = '') => {
        credentialsList.innerHTML = '';
        
        const filtered = credentials.filter(c => 
            c.name.toLowerCase().includes(filter.toLowerCase()) || 
            c.user.toLowerCase().includes(filter.toLowerCase())
        );

        if (filtered.length === 0) {
            credentialsList.innerHTML = `<div style="grid-column: 1/-1; text-align:center; color: var(--text-muted); opacity:0.5; padding: 40px; border: 1px dashed var(--border); border-radius:12px;">Nenhuma credencial encontrada.</div>`;
            return;
        }

        // Ordenar por data mais recente
        filtered.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

        filtered.forEach(cred => {
            const firstLetter = cred.name.charAt(0).toUpperCase();
            
            const card = document.createElement('div');
            card.className = 'credential-card glass-panel';
            card.innerHTML = `
                <div class="card-header">
                    <div class="app-info">
                        <div class="app-letter-icon">${firstLetter}</div>
                        <div class="app-title-group">
                            <h4>${cred.name}</h4>
                            <a href="${cred.link}" target="_blank" rel="noopener noreferrer"><i data-lucide="external-link" style="width: 12px; height: 12px; display: inline-block;"></i> ${new URL(cred.link).hostname || 'Acessar Link'}</a>
                        </div>
                    </div>
                    <div class="card-actions">
                        <button onclick="deleteCredential('${cred.id}')" class="btn-icon-small danger" aria-label="Excluir" title="Excluir">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </div>

                <div class="card-body">
                    <div class="data-row">
                        <span class="data-label">User:</span>
                        <span class="data-value" title="${cred.user}">${cred.user}</span>
                        <button onclick="copyToClipboard('${cred.user.replace(/'/g, "\\'")}', 'Usuário')" class="copy-btn btn-icon-small" title="Copiar Usuário">
                            <i data-lucide="copy"></i>
                        </button>
                    </div>
                    
                    <div class="data-row">
                        <span class="data-label">Pass:</span>
                        <span class="data-value" style="font-family: inherit;">••••••••</span>
                        <div style="display:flex; gap:4px">
                            <button onclick="copyToClipboard('${cred.pass.replace(/'/g, "\\'")}', 'Senha')" class="copy-btn btn-icon-small" title="Copiar Senha">
                                <i data-lucide="copy"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
            credentialsList.appendChild(card);
        });

        // Re-inicializa os icones pros cards dinâmicos
        lucide.createIcons();
    };

});
