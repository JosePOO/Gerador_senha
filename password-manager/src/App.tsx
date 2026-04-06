import { useState, useEffect } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';

function App() {
  const [masterKey, setMasterKey] = useState<string | null>(null);

  useEffect(() => {
    // Inject background blobs
    const blobs = document.createElement('div');
    blobs.className = 'background-blobs';
    blobs.innerHTML = `
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
    `;
    document.body.prepend(blobs);

    // Make root flex
    const root = document.getElementById('root');
    if (root) {
      root.style.display = 'flex';
      root.style.width = '100%';
    }

    return () => {
      blobs.remove();
    };
  }, []);

  return (
    <>
      {!masterKey ? (
        <Login onLogin={setMasterKey} />
      ) : (
        <Dashboard masterKey={masterKey} onLock={() => setMasterKey(null)} />
      )}
    </>
  );
}

export default App;
