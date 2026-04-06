import { useState } from 'react';
import { Trash2, Copy, Eye, EyeOff, ExternalLink, Edit2, Zap, Loader2 } from 'lucide-react';
import type { Credential } from '../types';

interface Props {
  cred: Credential;
  onDelete: (id: string) => void;
  onCopy: (text: string, typeName: string) => void;
  onEdit: (cred: Credential) => void;
  onLaunch: (cred: Credential) => Promise<void>;
}

export default function CredentialCard({ cred, onDelete, onCopy, onEdit, onLaunch }: Props) {
  const [showPass, setShowPass] = useState(false);
  const [launching, setLaunching] = useState(false);
  const firstLetter = cred.name.charAt(0).toUpperCase();

  let hostname = 'Acessar Link';
  try {
    hostname = new URL(cred.link).hostname;
  } catch (e) {
    // ignore
  }

  const handleLaunch = async () => {
    if (launching) return;
    setLaunching(true);
    try {
      await onLaunch(cred);
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="credential-card glass-panel">
      <div className="card-header">
        <div className="app-info">
          <div className="app-letter-icon">{firstLetter}</div>
          <div className="app-title-group">
            <h4>{cred.name}</h4>
            <a href={cred.link} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={12} style={{ display: 'inline' }} /> {hostname}
            </a>
          </div>
        </div>
        <div className="card-actions">
          <button
            onClick={() => onEdit(cred)}
            className="btn-icon-small"
            aria-label="Editar"
            title="Editar"
            style={{ marginRight: '6px' }}
          >
            <Edit2 size={18} />
          </button>
          <button
            onClick={() => onDelete(cred.id)}
            className="btn-icon-small danger"
            aria-label="Excluir"
            title="Excluir"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="card-body">
        <div className="data-row">
          <span className="data-label">User:</span>
          <span className="data-value" title={cred.user}>{cred.user}</span>
          <button
            onClick={() => onCopy(cred.user, 'Usuário')}
            className="copy-btn btn-icon-small"
            title="Copiar Usuário"
          >
            <Copy size={16} />
          </button>
        </div>

        <div className="data-row">
          <span className="data-label">Pass:</span>
          <span className="data-value" style={{ fontFamily: 'inherit' }}>
            {showPass ? cred.pass : '••••••••'}
          </span>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              onClick={() => setShowPass(!showPass)}
              className="copy-btn btn-icon-small"
              title="Mostrar/Ocultar"
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            <button
              onClick={() => onCopy(cred.pass, 'Senha')}
              className="copy-btn btn-icon-small"
              title="Copiar Senha"
            >
              <Copy size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Autofill launch button */}
      <div className="card-footer">
        <button
          id={`launch-btn-${cred.id}`}
          className={`btn-launch${launching ? ' launching' : ''}`}
          onClick={handleLaunch}
          disabled={launching}
          title="Abrir site com autopreenchimento guiado"
        >
          {launching
            ? <><Loader2 size={14} className="spin-icon" /> Preparando...</>
            : <><Zap size={14} /> Abrir com Autofill</>
          }
        </button>
      </div>
    </div>
  );
}
