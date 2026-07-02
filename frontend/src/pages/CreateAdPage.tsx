import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';

const CRYPTOS = ['BTC', 'ETH', 'XRP', 'DOGE'];
const FIATS = ['THB', 'USD'];

export default function CreateAdPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    type: 'SELL',
    cryptoCurrency: 'BTC',
    fiatCurrency: 'THB',
    pricePerUnit: '',
    totalAmount: '',
    minLimit: '',
    maxLimit: '',
    termsInstruction: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const fiatPreview = form.totalAmount && form.pricePerUnit
    ? (parseFloat(form.totalAmount) * parseFloat(form.pricePerUnit)).toLocaleString()
    : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/advertisements', {
        ...form,
        pricePerUnit: parseFloat(form.pricePerUnit),
        totalAmount: parseFloat(form.totalAmount),
        minLimit: parseFloat(form.minLimit),
        maxLimit: parseFloat(form.maxLimit),
      });
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'เกิดข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="section">
      <div className="container" style={{ maxWidth: 600 }}>
        <div className="page-header">
          <h1 className="page-title">ลงโพสต์ประกาศ</h1>
        </div>

        <div className="card">
          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {/* Type toggle */}
            <div className="form-group">
              <label className="form-label">ประเภทโพสต์</label>
              <div className="tabs" style={{ width: '100%' }}>
                <button
                  type="button"
                  style={{ flex: 1 }}
                  className={`tab ${form.type === 'SELL' ? 'active-sell' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, type: 'SELL' }))}
                >
                  ขาย Crypto
                </button>
                <button
                  type="button"
                  style={{ flex: 1 }}
                  className={`tab ${form.type === 'BUY' ? 'active-buy' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, type: 'BUY' }))}
                >
                  รับซื้อ Crypto
                </button>
              </div>
            </div>

            <div className="flex gap-12" style={{ marginBottom: 16 }}>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <label className="form-label">Crypto</label>
                <select className="form-select" value={form.cryptoCurrency} onChange={set('cryptoCurrency')}>
                  {CRYPTOS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <label className="form-label">Fiat</label>
                <select className="form-select" value={form.fiatCurrency} onChange={set('fiatCurrency')}>
                  {FIATS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">ราคาต่อหน่วย ({form.fiatCurrency})</label>
              <input className="form-input" type="number" step="any" placeholder="เช่น 2100000" value={form.pricePerUnit} onChange={set('pricePerUnit')} required />
            </div>

            <div className="form-group">
              <label className="form-label">จำนวน {form.cryptoCurrency} ทั้งหมด</label>
              <input className="form-input" type="number" step="any" placeholder="เช่น 0.5" value={form.totalAmount} onChange={set('totalAmount')} required />
            </div>

            {fiatPreview && (
              <div style={{ background: 'var(--bg-input)', borderRadius: 6, padding: '10px 14px', marginBottom: 16, fontSize: 13 }}>
                มูลค่ารวม: <span className="text-primary font-bold">{fiatPreview} {form.fiatCurrency}</span>
              </div>
            )}

            <div className="flex gap-12" style={{ marginBottom: 16 }}>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <label className="form-label">วงเงินขั้นต่ำ ({form.fiatCurrency})</label>
                <input className="form-input" type="number" step="any" placeholder="เช่น 10000" value={form.minLimit} onChange={set('minLimit')} required />
              </div>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <label className="form-label">วงเงินสูงสุด ({form.fiatCurrency})</label>
                <input className="form-input" type="number" step="any" placeholder="เช่น 500000" value={form.maxLimit} onChange={set('maxLimit')} required />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">เงื่อนไขเพิ่มเติม (ไม่บังคับ)</label>
              <textarea
                className="form-input"
                rows={3}
                placeholder="เช่น โอนผ่านพร้อมเพย์เท่านั้น"
                value={form.termsInstruction}
                onChange={set('termsInstruction')}
                style={{ resize: 'vertical' }}
              />
            </div>

            <div className="flex gap-8" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>ยกเลิก</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'กำลังลง...' : 'ลงประกาศ'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
