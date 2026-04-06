import React, { useState, useEffect } from 'react';
import { Lock, Key } from 'lucide-react';
import CryptoJS from 'crypto-js';

const STORAGE_KEY_HASH = 'kryptos_master_hash';
const STORAGE_KEY_DATA = 'kryptos_data';

export default function Login({ onLogin }: { onLogin: (key: string) => void }) {
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isFirstAccess, setIsFirstAccess] = useState(true);

  useEffect(() => {
    setIsFirstAccess(!localStorage.getItem(STORAGE_KEY_HASH));
  }, []);

  const hashPassword = (pwd: string) => {
    return CryptoJS.SHA256(pwd).toString();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pwd = password.trim();

    if (!pwd) {
      setErrorMsg('Por favor, digite uma senha.');
      return;
    }

    if (isFirstAccess) {
      localStorage.setItem(STORAGE_KEY_HASH, hashPassword(pwd));
      const encryptedEmpty = CryptoJS.AES.encrypt(JSON.stringify([]), pwd).toString();
      localStorage.setItem(STORAGE_KEY_DATA, encryptedEmpty);
      onLogin(pwd);
    } else {
      const storedHash = localStorage.getItem(STORAGE_KEY_HASH);
      if (hashPassword(pwd) === storedHash) {
        onLogin(pwd);
      } else {
        setErrorMsg('Senha incorreta. Tente novamente.');
        setPassword('');
      }
    }
  };

  return (
    <main className="screen glass-panel" style={{ margin: 'auto' }}>
      <div className="header">
        <Lock className="icon-brand" style={{ margin: '0 auto' }} />
        <h1>Kryptos</h1>
        <p>Seu cofre de senhas protegido</p>
      </div>

      <form onSubmit={handleSubmit} className="form-group">
        <div className="input-wrapper">
          <Key className="icon" />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Digite sua senha mestre"
            required
            autoComplete="off"
          />
        </div>
        <button type="submit" className="btn-primary">
          {isFirstAccess ? 'Criar Cofre' : 'Acessar Cofre'}
        </button>
      </form>

      {errorMsg && <p className="message error-text">{errorMsg}</p>}

      {isFirstAccess && (
        <p className="hint">
          Atenção: Se este é seu primeiro acesso, esta senha será cadastrada como Senha Mestre. Não existe recuperação, então não a perca!
        </p>
      )}
    </main>
  );
}
