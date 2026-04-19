import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import Layout from '../components/Layout';

export default function ClientPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [modules, setModules] = useState([]);
  const [selectedModules, setSelectedModules] = useState([]);
  const [generatedToken, setGeneratedToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [clientRes, modulesRes] = await Promise.all([
          api.get(`/clients/${id}`),
          api.get('/modules'),
        ]);
        setClient(clientRes.data);
        setModules(modulesRes.data);

        // Pre-select modules from latest license
        if (clientRes.data.licenses?.length > 0) {
          const latest = clientRes.data.licenses[0];
          try {
            setSelectedModules(JSON.parse(latest.activeModules));
          } catch { setSelectedModules([]); }
        }
      } catch (err) {
        console.error(err);
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, navigate]);

  const toggleModule = (name) => {
    setSelectedModules((prev) =>
      prev.includes(name) ? prev.filter((m) => m !== name) : [...prev, name]
    );
  };

  const handleGenerate = async () => {
    if (selectedModules.length === 0) return alert('Select at least one module');
    setGenerating(true);
    setGeneratedToken('');
    try {
      const { data } = await api.post('/generate-license', {
        clientId: id,
        activeModules: selectedModules,
        expiresInDays: 365,
      });
      setGeneratedToken(data.token);
    } catch (err) {
      alert(err.response?.data?.error || 'Error generating license');
    } finally {
      setGenerating(false);
    }
  };

  const copyToken = async () => {
    await navigator.clipboard.writeText(generatedToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin h-8 w-8 border-2 border-primary-500 border-t-transparent rounded-full" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Back */}
      <button
        onClick={() => navigate('/')}
        className="text-sm text-slate-500 hover:text-slate-300 mb-6 transition-colors cursor-pointer"
      >
        ← Back to Dashboard
      </button>

      {/* Client Card */}
      <div className="bg-[var(--color-surface-light)] border border-white/5 rounded-2xl p-8 mb-8">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">{client.name}</h2>
            <p className="text-sm text-slate-500 mt-1">{client.domain}</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
            client.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${client.isActive ? 'bg-emerald-400' : 'bg-red-400'}`} />
            {client.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="bg-[var(--color-surface)]/50 rounded-xl p-4">
            <p className="text-xs text-slate-500">Secret Key</p>
            <p className="text-sm text-slate-300 font-mono mt-1 truncate">{client.secretKey}</p>
          </div>
          <div className="bg-[var(--color-surface)]/50 rounded-xl p-4">
            <p className="text-xs text-slate-500">Total Licenses</p>
            <p className="text-lg font-bold text-white mt-1">{client.licenses?.length || 0}</p>
          </div>
          <div className="bg-[var(--color-surface)]/50 rounded-xl p-4">
            <p className="text-xs text-slate-500">Created</p>
            <p className="text-sm text-slate-300 mt-1">{new Date(client.createdAt).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* Module Selection */}
      <div className="bg-[var(--color-surface-light)] border border-white/5 rounded-2xl p-8 mb-8">
        <h3 className="text-lg font-bold text-white mb-1">License Modules</h3>
        <p className="text-sm text-slate-500 mb-6">Select modules to include in the license</p>

        <div className="grid grid-cols-2 gap-4 mb-6">
          {modules.map((mod) => {
            const isSelected = selectedModules.includes(mod.name);
            return (
              <label
                key={mod.id}
                className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all duration-200 ${
                  isSelected
                    ? 'bg-primary-600/10 border-primary-500/30'
                    : 'bg-[var(--color-surface)]/50 border-white/5 hover:border-white/10'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleModule(mod.name)}
                  className="mt-1 accent-[var(--color-primary-500)]"
                />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">{mod.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{mod.description}</p>
                  <p className="text-xs text-primary-400 mt-1 font-medium">${mod.price}/mo</p>
                </div>
              </label>
            );
          })}
        </div>

        <button
          onClick={handleGenerate}
          disabled={generating || selectedModules.length === 0}
          className="px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 text-white font-semibold rounded-xl transition-all shadow-lg shadow-primary-600/25 cursor-pointer"
        >
          {generating ? 'Generating...' : '🔑 Generate License Token'}
        </button>
      </div>

      {/* Generated Token */}
      {generatedToken && (
        <div className="bg-[var(--color-surface-light)] border border-emerald-500/20 rounded-2xl p-8 animate-[fadeIn_0.3s_ease]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-emerald-400">✓ License Token Generated</h3>
            <button
              onClick={copyToken}
              className="px-4 py-2 text-sm font-medium bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-xl transition-all cursor-pointer"
            >
              {copied ? '✓ Copied!' : 'Copy Token'}
            </button>
          </div>
          <div className="bg-[var(--color-surface)] rounded-xl p-4 overflow-x-auto">
            <code className="text-xs text-slate-400 break-all font-mono leading-relaxed">
              {generatedToken}
            </code>
          </div>
          <p className="text-xs text-slate-600 mt-3">
            This JWT is signed with RS256. Verify with the server's public key.
          </p>
        </div>
      )}
    </Layout>
  );
}
