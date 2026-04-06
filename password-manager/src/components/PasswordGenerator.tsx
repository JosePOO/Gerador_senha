import React, { useState } from 'react';
import { Settings, RefreshCw } from 'lucide-react';
import { generatePassword } from '../utils/password';
import type { PasswordOptions } from '../utils/password';

interface Props {
  onGenerate: (password: string) => void;
}

export default function PasswordGenerator({ onGenerate }: Props) {
  const [options, setOptions] = useState<PasswordOptions>({
    length: 16,
    includeUppercase: true,
    includeLowercase: true,
    includeNumbers: true,
    includeSymbols: true,
  });

  const [isOpen, setIsOpen] = useState(false);

  const handleGenerate = () => {
    const pwd = generatePassword(options);
    onGenerate(pwd);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setOptions((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : parseInt(value),
    }));
  };

  return (
    <div className="password-generator glass-panel" style={{ padding: '0.8rem', marginTop: '0.5rem' }}>
      <button 
        type="button" 
        className="btn-text outline" 
        onClick={() => setIsOpen(!isOpen)}
        style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
      >
        <span><Settings size={16} style={{ display: 'inline', marginRight: '6px' }} /> Gerador de Senhas</span>
        <span style={{ fontSize: '0.8em' }}>{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label>Tamanho: <strong>{options.length}</strong></label>
            <input 
              type="range" 
              name="length" 
              min="8" max="32" 
              value={options.length} 
              onChange={handleChange} 
              style={{ width: '60%' }}
            />
          </div>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input type="checkbox" name="includeUppercase" checked={options.includeUppercase} onChange={handleChange} />
              Maiúsculas
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input type="checkbox" name="includeLowercase" checked={options.includeLowercase} onChange={handleChange} />
              Minúsculas
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input type="checkbox" name="includeNumbers" checked={options.includeNumbers} onChange={handleChange} />
              Números
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <input type="checkbox" name="includeSymbols" checked={options.includeSymbols} onChange={handleChange} />
              Símbolos
            </label>
          </div>

          <button 
            type="button" 
            className="btn-primary" 
            onClick={handleGenerate}
            style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={16} /> Gerar e Usar Senha
          </button>
        </div>
      )}
    </div>
  );
}
