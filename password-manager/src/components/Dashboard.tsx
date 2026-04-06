import React, { useState, useEffect } from 'react';
import CryptoJS from 'crypto-js';
import { 
  ShieldCheck, Lock, Box, Link as LinkIcon, 
  User, KeyRound, Eye, EyeOff, Search, Download, Upload 
} from 'lucide-react';
import CredentialCard from './CredentialCard';
import type { Credential, Client, VaultData } from '../types';
import PasswordGenerator from './PasswordGenerator';
import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import { evaluateStrength } from '../utils/password';

export default function Dashboard({ masterKey, onLock }: { masterKey: string, onLock: () => void }) {
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState('');
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  
  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [appName, setAppName] = useState('');
  const [appLink, setAppLink] = useState('');
  const [appUser, setAppUser] = useState('');
  const [appPass, setAppPass] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [newClientName, setNewClientName] = useState('');
  const [showFormPass, setShowFormPass] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3000);
  };

  const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
  const API_URL = `${BASE_URL}/api/vault`;
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const fetchVault = async () => {
      try {
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error('Falha no fetch');
        const data = await res.json();
        
        if (data && data.encryptedData) {
          const bytes = CryptoJS.AES.decrypt(data.encryptedData, masterKey);
          const decryptedText = bytes.toString(CryptoJS.enc.Utf8);
          if (decryptedText) {
              const parsed = JSON.parse(decryptedText);
              if (Array.isArray(parsed)) {
                // Migration do formato antigo
                setCredentials(parsed);
                setClients([]);
              } else if (parsed && typeof parsed === 'object') {
                setCredentials(parsed.credentials || []);
                setClients(parsed.clients || []);
              }
          } else {
              showToast('Senha Mestre errada ou Cofre corrompido.');
          }
        }
      } catch (error) {
        console.error(error);
        showToast('Nenhum cofre remoto / Erro de conexão.');
      } finally {
        setIsLoaded(true);
      }
    };
    fetchVault();
  }, [masterKey]);

  useEffect(() => {
    if (!isLoaded) return;
    
    const saveVault = async () => {
      const dataToSave: VaultData = { clients, credentials };
      const encryptedData = CryptoJS.AES.encrypt(JSON.stringify(dataToSave), masterKey).toString();
      try {
        await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ encryptedData })
        });
      } catch (e) {
        console.error('Erro ao salvar no servidor:', e);
        showToast('Erro de sincronização. Dados podem não estar salvos.');
      }
    };
    saveVault();
  }, [credentials, clients, masterKey, isLoaded]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    let finalClientId = selectedClientId;
    
    if (selectedClientId === 'NEW') {
      if (!newClientName.trim()) {
        showToast('Nome do novo cliente é obrigatório.');
        return;
      }
      const newClient: Client = {
        id: 'client_' + Date.now().toString(),
        name: newClientName.trim()
      };
      setClients(prev => [...prev, newClient]);
      finalClientId = newClient.id;
    }

    if (editingId) {
      setCredentials((prev) => prev.map((c) => c.id === editingId ? { 
        ...c, name: appName, link: appLink, user: appUser, pass: appPass, clientId: finalClientId === '' ? undefined : finalClientId 
      } : c));
      setEditingId(null);
      showToast('Credencial atualizada!');
    } else {
      const newCred: Credential = {
        id: Date.now().toString(),
        name: appName,
        link: appLink,
        user: appUser,
        pass: appPass,
        clientId: finalClientId === '' ? undefined : finalClientId,
        createdAt: new Date().toISOString()
      };
      setCredentials((prev) => [...prev, newCred]);
      showToast('Credencial adicionada!');
    }

    setAppName('');
    setAppLink('');
    setAppUser('');
    setAppPass('');
    setSelectedClientId('');
    setNewClientName('');
  };

  const handleEdit = (cred: Credential) => {
    setEditingId(cred.id);
    setAppName(cred.name);
    setAppLink(cred.link);
    setAppUser(cred.user);
    setAppPass(cred.pass);
    setSelectedClientId(cred.clientId || '');
    setNewClientName('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExport = async () => {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      if (!data || !data.encryptedData) {
         showToast('Nenhum dado para exportar.');
         return;
      }
      const blob = new Blob([data.encryptedData], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kryptos_backup.txt';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Cofre exportado do Servidor com sucesso!');
    } catch (err) {
      showToast('Erro ao exportar cofre.');
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        try {
          const bytes = CryptoJS.AES.decrypt(content, masterKey);
          const decryptedText = bytes.toString(CryptoJS.enc.Utf8);
          if (decryptedText) {
             const parsed = JSON.parse(decryptedText);
             if (Array.isArray(parsed)) {
               setCredentials(parsed);
               setClients([]);
               showToast('Cofre legado importado com sucesso!');
             } else if (parsed && typeof parsed === 'object') {
               setCredentials(parsed.credentials || []);
               setClients(parsed.clients || []);
               showToast('Cofre importado com sucesso!');
             } else {
               showToast('Erro: Formato de cofre inválido.');
             }
          } else {
            showToast('Erro: Senha mestre não confere ou arquivo inválido.');
          }
        } catch (error) {
          showToast('Erro ao importar cofre. Arquivo corrompido?');
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDelete = (id: string) => {
    if(window.confirm('Tem certeza que deseja excluir esta credencial?')) {
      setCredentials((prev) => prev.filter((c) => c.id !== id));
      showToast('Credencial removida.');
    }
  };

  const handleCopy = async (text: string, typeName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${typeName} copiado!`);
    } catch (err) {
      showToast('Erro ao copiar.');
    }
  };

  const handleLaunch = async (cred: Credential) => {
    try {
      const res = await fetch(`${BASE_URL}/api/relay-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: cred.user, pass: cred.pass, link: cred.link, name: cred.name })
      });
      if (!res.ok) throw new Error('Falha ao criar sessão relay.');
      const { token } = await res.json();
      window.open(`${BASE_URL}/relay?token=${token}`, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast('Erro ao abrir com autofill. Servidor offline?');
    }
  };

  const handleDeleteClient = (clientId: string, clientName: string) => {
    if (window.confirm(`ATENÇÃO: Tem certeza que deseja excluir o cliente "${clientName}"?\nAs credenciais vinculadas a este cliente não serão apagadas, mas ficarão sem cliente definido (Uso Pessoal).`)) {
      setClients(prev => prev.filter(c => c.id !== clientId));
      setCredentials(prev => prev.map(c => c.clientId === clientId ? { ...c, clientId: undefined } : c));
      if (expandedGroup === clientId) setExpandedGroup(null);
      showToast('Cliente excluído!');
    }
  };

  const filtered = credentials
    .filter((c) => c.name.toLowerCase().includes(search.toLowerCase()) || 
                   c.user.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Grouping logic for rendering
  const groupsToRender = () => {
    const personalCreds = filtered.filter(c => !c.clientId);
    const clientGroups = clients.map(client => {
      return {
        client,
        creds: filtered.filter(c => c.clientId === client.id)
      };
    }).filter(g => g.creds.length > 0 || search === ''); // Se pesquisando, oculta lista vazia
    return { personalCreds, clientGroups };
  };

  return (
    <main id="dashboard-screen" className="screen-container">
      <header className="app-header glass-panel">
        <div className="header-left">
          <ShieldCheck className="icon-brand-small" />
          <h2>Cofre Kryptos</h2>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <label className="btn-icon outline" style={{ cursor: 'pointer' }} aria-label="Importar Cofre">
            <Upload size={16} />
            <input type="file" accept=".txt" style={{ display: 'none' }} onChange={handleImport} />
          </label>
          <button onClick={handleExport} className="btn-icon outline" aria-label="Exportar Cofre" title="Exportar Cofre">
            <Download size={16} />
          </button>
          <button onClick={onLock} className="btn-icon outline" aria-label="Bloquear Cofre">
            <Lock size={16} />
            <span>Bloquear</span>
          </button>
        </div>
      </header>

      <section className="add-section glass-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0 }}>{editingId ? 'Editar Credencial' : 'Nova Credencial'}</h3>
          {editingId && (
            <button type="button" className="btn-text outline" onClick={() => { setEditingId(null); setAppName(''); setAppLink(''); setAppUser(''); setAppPass(''); setSelectedClientId(''); setNewClientName(''); }}>
              Cancelar
            </button>
          )}
        </div>
        <form onSubmit={handleAdd} className="flex-form">
          <div className="input-group">
            <label>Cliente / Projeto</label>
            <div className="input-wrapper">
              <select 
                className="input-select"
                value={selectedClientId} 
                onChange={(e) => setSelectedClientId(e.target.value)}
                style={{ width: '100%', background: 'transparent', border: 'none', color: 'inherit', outline: 'none', padding: '0 8px', WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none', cursor: 'pointer' }}
              >
                <option value="" style={{ color: 'var(--text-color)', background: 'var(--bg-card)' }}>Uso Pessoal (Sem Cliente)</option>
                {clients.map(c => <option key={c.id} value={c.id} style={{ color: 'var(--text-color)', background: 'var(--bg-card)' }}>{c.name}</option>)}
                <option value="NEW" style={{ color: 'var(--text-color)', background: 'var(--bg-card)', fontWeight: 'bold' }}>+ Adicionar Novo Cliente...</option>
              </select>
              <ChevronDown size={16} className="icon-right" style={{ pointerEvents: 'none' }} />
            </div>
          </div>

          {selectedClientId === 'NEW' && (
            <div className="input-group">
              <label>Nome do Novo Cliente</label>
              <div className="input-wrapper">
                <User className="icon" size={16} />
                <input type="text" value={newClientName} onChange={(e) => setNewClientName(e.target.value)} placeholder="Nome do Cliente/Empresa" required autoFocus />
              </div>
            </div>
          )}

          <div className="input-group">
            <label>Aplicação</label>
            <div className="input-wrapper">
              <Box className="icon" size={16} />
              <input type="text" value={appName} onChange={(e) => setAppName(e.target.value)} placeholder="Ex: GitHub, Gmail" required />
            </div>
          </div>

          <div className="input-group">
            <label>Link</label>
            <div className="input-wrapper">
              <LinkIcon className="icon" size={16} />
              <input type="url" value={appLink} onChange={(e) => setAppLink(e.target.value)} placeholder="https://..." required />
            </div>
          </div>

          <div className="input-group">
            <label>Usuário / Email</label>
            <div className="input-wrapper">
              <User className="icon" size={16} />
              <input type="text" value={appUser} onChange={(e) => setAppUser(e.target.value)} placeholder="seu-usuario" required />
            </div>
          </div>

          <div className="input-group">
            <label>Senha</label>
            <div className="input-wrapper">
              <KeyRound className="icon" size={16} />
              <input 
                type={showFormPass ? "text" : "password"} 
                value={appPass} 
                onChange={(e) => setAppPass(e.target.value)} 
                placeholder="••••••••" 
                required 
              />
              <button 
                type="button" 
                className="toggle-password btn-floating" 
                onClick={() => setShowFormPass(!showFormPass)}
                aria-label="Mostrar/Ocultar"
              >
                {showFormPass ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {appPass && (
               <div style={{ marginTop: '4px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                 Força da senha: 
                 <span style={{ color: evaluateStrength(appPass).color, fontWeight: 'bold' }}>
                   {evaluateStrength(appPass).label}
                 </span>
               </div>
            )}
            <PasswordGenerator onGenerate={(pwd) => setAppPass(pwd)} />
          </div>

          <button type="submit" className="btn-primary submit-btn">
            {editingId ? 'Salvar Alterações' : 'Adicionar'}
          </button>
        </form>
      </section>

      <section className="list-section">
        <div className="list-header">
          <h3>Minhas Credenciais</h3>
          <div className="search-wrapper input-wrapper" style={{ width: '250px' }}>
            <Search className="icon" size={16} />
            <input 
              type="text" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar..." 
            />
          </div>
        </div>

        <div className="credentials-list-container">
          {filtered.length === 0 ? (
             <div style={{ textAlign: 'center', color: 'var(--text-muted)', opacity: 0.5, padding: '40px', border: '1px dashed var(--border)', borderRadius: '12px' }}>
               Nenhuma credencial encontrada.
             </div>
          ) : (
             <>
               {groupsToRender().clientGroups.map(({ client, creds }) => {
                 const isExpanded = expandedGroup === client.id;
                 return (
                   <div key={client.id} className="accordion-group glass-panel">
                     <div className="accordion-header" onClick={() => setExpandedGroup(isExpanded ? null : client.id)}>
                       <div className="accordion-title">
                         {isExpanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                         <h4 style={{ margin: 0 }}>{client.name}</h4>
                         <span className="badge">{creds.length}</span>
                       </div>
                       <div style={{ display: 'flex', gap: '8px' }}>
                         <button 
                           className="btn-icon danger-hover" 
                           onClick={(e) => { e.stopPropagation(); handleDeleteClient(client.id, client.name); }}
                           title="Excluir Cliente"
                           aria-label="Excluir Cliente"
                         >
                           <Trash2 size={16} />
                         </button>
                       </div>
                     </div>
                     {isExpanded && (
                       <div className="accordion-content">
                         {creds.length === 0 ? (
                            <p className="empty-text">Sem senhas vinculadas.</p>
                         ) : (
                            <div className="credentials-grid">
                              {creds.map(cred => (
                                <CredentialCard key={cred.id} cred={cred} onDelete={handleDelete} onCopy={handleCopy} onEdit={handleEdit} onLaunch={handleLaunch} />
                              ))}
                            </div>
                         )}
                       </div>
                     )}
                   </div>
                 );
               })}

               {groupsToRender().personalCreds.length > 0 && (
                 <div className="accordion-group glass-panel">
                   <div className="accordion-header" onClick={() => setExpandedGroup(expandedGroup === 'personal' ? null : 'personal')}>
                     <div className="accordion-title">
                       {expandedGroup === 'personal' ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                       <h4 style={{ margin: 0 }}>Uso Pessoal</h4>
                       <span className="badge">{groupsToRender().personalCreds.length}</span>
                     </div>
                   </div>
                   {expandedGroup === 'personal' && (
                     <div className="accordion-content">
                       <div className="credentials-grid">
                         {groupsToRender().personalCreds.map(cred => (
                           <CredentialCard key={cred.id} cred={cred} onDelete={handleDelete} onCopy={handleCopy} onEdit={handleEdit} onLaunch={handleLaunch} />
                         ))}
                       </div>
                     </div>
                   )}
                 </div>
               )}
             </>
          )}
        </div>
      </section>

      {/* Toast */}
      {toastMsg && (
        <div id="toast-container">
           <div className="toast">
              <span>{toastMsg}</span>
           </div>
        </div>
      )}
    </main>
  );
}
