import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const CRYPTOS = ['BTC', 'ETH', 'XRP', 'DOGE'];
const FIATS = ['THB', 'USD'];

interface Ad {
  id: number;
  type: 'BUY' | 'SELL';
  cryptoCurrency: string;
  fiatCurrency: string;
  pricePerUnit: string;
  availableAmount: string;
  minLimit: string;
  maxLimit: string;
  termsInstruction?: string;
  user: { id: number; username: string };
}

interface OrderModal { ad: Ad; amount: string; error: string; loading: boolean; }

export default function MarketplacePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [crypto, setCrypto] = useState('BTC');
  const [fiat, setFiat] = useState('THB');
  const [ads, setAds] = useState<Ad[]>([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState<OrderModal | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchAds = useCallback(async () => {
    setLoading(true);
    try {
      // When user clicks BUY → show SELL ads (people selling to us)
      const type = side === 'BUY' ? 'SELL' : 'BUY';
      const { data } = await api.get('/advertisements', { params: { type, crypto, fiat } });
      setAds(data);
    } finally {
      setLoading(false);
    }
  }, [side, crypto, fiat]);

  useEffect(() => { fetchAds(); }, [fetchAds]);

  function openModal(ad: Ad) {
    if (!user) { navigate('/login'); return; }
    setModal({ ad, amount: '', error: '', loading: false });
  }

  async function submitOrder() {
    if (!modal) return;
    const cryptoAmount = parseFloat(modal.amount);
    if (!cryptoAmount || cryptoAmount <= 0) {
      setModal((m) => m && ({ ...m, error: 'กรุณาระบุจำนวนที่ถูกต้อง' }));
      return;
    }
    setModal((m) => m && ({ ...m, loading: true, error: '' }));
    try {
      await api.post('/orders', { adId: modal.ad.id, cryptoAmount });
      setModal(null);
      setSuccessMsg('สร้าง Order สำเร็จ! ไปที่หน้า Orders เพื่อดูรายละเอียด');
      setTimeout(() => setSuccessMsg(''), 4000);
      fetchAds();
    } catch (err: any) {
      setModal((m) => m && ({ ...m, loading: false, error: err.response?.data?.error ?? 'เกิดข้อผิดพลาด' }));
    }
  }

  const fiatAmount = modal ? (parseFloat(modal.amount || '0') * parseFloat(modal.ad.pricePerUnit)).toLocaleString() : '';

  return (
    <div className="marketplace">
      <div className="container">
        <div className="market-header">
          <h1 className="market-title">P2P Trading</h1>
          <p className="market-sub">ซื้อ-ขาย Crypto จาก User คนอื่นในระบบ</p>
        </div>

        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        {/* Buy / Sell toggle */}
        <div className="flex items-center gap-12" style={{ marginBottom: 20 }}>
          <div className="tabs">
            <button className={`tab ${side === 'BUY' ? 'active-buy' : ''}`} onClick={() => setSide('BUY')}>Buy</button>
            <button className={`tab ${side === 'SELL' ? 'active-sell' : ''}`} onClick={() => setSide('SELL')}>Sell</button>
          </div>
        </div>

        {/* Crypto chips */}
        <div className="crypto-chips" style={{ marginBottom: 16 }}>
          {CRYPTOS.map((c) => (
            <button key={c} className={`chip ${crypto === c ? 'active' : ''}`} onClick={() => setCrypto(c)}>{c}</button>
          ))}
        </div>

        {/* Filters */}
        <div className="filter-row">
          <div className="filter-group">
            <span className="filter-label">Fiat Currency</span>
            <select className="form-select" value={fiat} onChange={(e) => setFiat(e.target.value)}>
              {FIATS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </div>
        </div>

        {/* Ads table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Merchant</th>
                  <th>Price</th>
                  <th>Available</th>
                  <th>Limit</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>Loading...</td></tr>
                ) : ads.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="empty">
                        <div>ไม่พบโพสต์ประกาศในขณะนี้</div>
                      </div>
                    </td>
                  </tr>
                ) : ads.map((ad) => (
                  <tr key={ad.id}>
                    <td>
                      <div className="merchant-name">{ad.user.username}</div>
                      <div className="merchant-orders">{ad.cryptoCurrency} / {ad.fiatCurrency}</div>
                    </td>
                    <td>
                      <span className="price-value">{parseFloat(ad.pricePerUnit).toLocaleString()}</span>
                      <span className="price-currency">{ad.fiatCurrency}</span>
                    </td>
                    <td>
                      <div className="available-text">{parseFloat(ad.availableAmount).toFixed(8)} {ad.cryptoCurrency}</div>
                    </td>
                    <td>
                      <div className="limit-text">
                        {parseFloat(ad.minLimit).toLocaleString()} – {parseFloat(ad.maxLimit).toLocaleString()} {ad.fiatCurrency}
                      </div>
                    </td>
                    <td>
                      {user?.id === ad.user.id ? (
                        <span className="text-muted" style={{ fontSize: 12 }}>โพสต์ของคุณ</span>
                      ) : (
                        <button
                          className={`btn btn-sm ${side === 'BUY' ? 'btn-success' : 'btn-danger'}`}
                          onClick={() => openModal(ad)}
                        >
                          {side === 'BUY' ? 'Buy' : 'Sell'} {crypto}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Order modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">
              {side === 'BUY' ? 'ซื้อ' : 'ขาย'} {modal.ad.cryptoCurrency} จาก {modal.ad.user.username}
            </h2>

            <div style={{ background: 'var(--bg-input)', borderRadius: 8, padding: 16, marginBottom: 20 }}>
              <div className="flex" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="text-muted">ราคา</span>
                <span className="text-primary font-bold">{parseFloat(modal.ad.pricePerUnit).toLocaleString()} {modal.ad.fiatCurrency}</span>
              </div>
              <div className="flex" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="text-muted">คงเหลือ</span>
                <span>{parseFloat(modal.ad.availableAmount).toFixed(8)} {modal.ad.cryptoCurrency}</span>
              </div>
              <div className="flex" style={{ justifyContent: 'space-between' }}>
                <span className="text-muted">วงเงิน</span>
                <span>{parseFloat(modal.ad.minLimit).toLocaleString()} – {parseFloat(modal.ad.maxLimit).toLocaleString()} {modal.ad.fiatCurrency}</span>
              </div>
            </div>

            {modal.ad.termsInstruction && (
              <div className="alert" style={{ background: 'rgba(240,185,11,0.08)', border: '1px solid rgba(240,185,11,0.2)', color: 'var(--text-muted)', marginBottom: 16 }}>
                {modal.ad.termsInstruction}
              </div>
            )}

            {modal.error && <div className="alert alert-error">{modal.error}</div>}

            <div className="form-group">
              <label className="form-label">จำนวน {modal.ad.cryptoCurrency}</label>
              <input
                className="form-input"
                type="number"
                step="any"
                placeholder={`0.00000000`}
                value={modal.amount}
                onChange={(e) => setModal((m) => m && ({ ...m, amount: e.target.value }))}
              />
            </div>

            {modal.amount && parseFloat(modal.amount) > 0 && (
              <div className="flex" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
                <span className="text-muted">ยอดที่ต้องชำระ</span>
                <span className="font-bold text-primary">{fiatAmount} {modal.ad.fiatCurrency}</span>
              </div>
            )}

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>ยกเลิก</button>
              <button
                className={`btn ${side === 'BUY' ? 'btn-success' : 'btn-danger'}`}
                onClick={submitOrder}
                disabled={modal.loading}
              >
                {modal.loading ? 'กำลังสร้าง...' : `ยืนยัน${side === 'BUY' ? 'ซื้อ' : 'ขาย'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
