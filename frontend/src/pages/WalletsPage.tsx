import { useState, useEffect } from 'react';
import api from '../api/client';

interface Wallet { id: number; currencyCode: string; balance: string; frozenBalance: string; }

const CURRENCY_ICONS: Record<string, string> = {
  BTC: '₿', ETH: 'Ξ', XRP: '✕', DOGE: 'Ð', THB: '฿', USD: '$',
};

export default function WalletsPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCurrency, setNewCurrency] = useState('');
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState('');

  const SUPPORTED = ['THB', 'USD', 'BTC', 'ETH', 'XRP', 'DOGE'];

  async function fetchWallets() {
    try {
      const { data } = await api.get('/wallets');
      setWallets(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchWallets(); }, []);

  const existing = wallets.map((w) => w.currencyCode);
  const available = SUPPORTED.filter((c) => !existing.includes(c));

  async function createWallet() {
    if (!newCurrency) return;
    setCreating(true);
    try {
      await api.post('/wallets', { currencyCode: newCurrency });
      setMsg(`สร้างกระเป๋า ${newCurrency} สำเร็จ`);
      setNewCurrency('');
      fetchWallets();
      setTimeout(() => setMsg(''), 3000);
    } catch (err: any) {
      setMsg(err.response?.data?.error ?? 'เกิดข้อผิดพลาด');
    } finally {
      setCreating(false);
    }
  }

  if (loading) return <div className="container section"><p className="text-muted">Loading...</p></div>;

  return (
    <div className="section">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">My Wallets</h1>
          {available.length > 0 && (
            <div className="flex items-center gap-8">
              <select className="form-select" value={newCurrency} onChange={(e) => setNewCurrency(e.target.value)}>
                <option value="">+ เพิ่มสกุลเงิน</option>
                {available.map((c) => <option key={c}>{c}</option>)}
              </select>
              <button className="btn btn-primary btn-sm" onClick={createWallet} disabled={!newCurrency || creating}>
                {creating ? '...' : 'สร้าง'}
              </button>
            </div>
          )}
        </div>

        {msg && <div className={`alert ${msg.includes('สำเร็จ') ? 'alert-success' : 'alert-error'}`}>{msg}</div>}

        <div className="wallets-grid">
          {wallets.map((w) => (
            <div key={w.id} className="wallet-card">
              <div className="wallet-currency">
                {CURRENCY_ICONS[w.currencyCode] && (
                  <span style={{ color: 'var(--primary)', marginRight: 8 }}>{CURRENCY_ICONS[w.currencyCode]}</span>
                )}
                {w.currencyCode}
              </div>
              <div className="wallet-balance-label">Available Balance</div>
              <div className="wallet-balance">{parseFloat(w.balance).toFixed(8)}</div>
              {parseFloat(w.frozenBalance) > 0 && (
                <div className="wallet-frozen">
                  Locked: {parseFloat(w.frozenBalance).toFixed(8)}
                </div>
              )}
            </div>
          ))}
        </div>

        {wallets.length === 0 && (
          <div className="empty">
            <div>ยังไม่มีกระเป๋าเงิน</div>
          </div>
        )}
      </div>
    </div>
  );
}
