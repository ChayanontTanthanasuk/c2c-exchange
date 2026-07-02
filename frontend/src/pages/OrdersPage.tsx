import { useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Order {
  id: number;
  cryptoAmount: string;
  fiatAmount: string;
  status: string;
  createdAt: string;
  advertisement: { cryptoCurrency: string; fiatCurrency: string };
  buyer?: { id: number; username: string };
  seller?: { id: number; username: string };
}

const STATUS_CLASS: Record<string, string> = {
  PENDING_PAYMENT: 'badge-pending',
  PAID: 'badge-paid',
  SUCCESS: 'badge-success',
  CANCELLED: 'badge-cancelled',
};

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: 'รอโอนเงิน',
  PAID: 'แจ้งโอนแล้ว',
  SUCCESS: 'สำเร็จ',
  CANCELLED: 'ยกเลิก',
};

export default function OrdersPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'buy' | 'sell'>('buy');
  const [buyOrders, setBuyOrders] = useState<Order[]>([]);
  const [sellOrders, setSellOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders');
      setBuyOrders(data.buyOrders);
      setSellOrders(data.sellOrders);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  function showMsg(m: string) {
    setMsg(m);
    setTimeout(() => setMsg(''), 3000);
  }

  async function action(orderId: number, endpoint: string, label: string) {
    try {
      await api.put(`/orders/${orderId}/${endpoint}`);
      showMsg(`${label} สำเร็จ`);
      fetchOrders();
    } catch (err: any) {
      showMsg(err.response?.data?.error ?? 'เกิดข้อผิดพลาด');
    }
  }

  const orders = tab === 'buy' ? buyOrders : sellOrders;
  const counterPartyLabel = tab === 'buy' ? 'ผู้ขาย' : 'ผู้ซื้อ';

  if (loading) return <div className="container section"><p className="text-muted">Loading...</p></div>;

  return (
    <div className="section">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">My Orders</h1>
        </div>

        {msg && <div className={`alert ${msg.includes('สำเร็จ') ? 'alert-success' : 'alert-error'}`}>{msg}</div>}

        <div className="tabs" style={{ marginBottom: 24 }}>
          <button className={`tab ${tab === 'buy' ? 'active-buy' : ''}`} onClick={() => setTab('buy')}>
            Buy Orders ({buyOrders.length})
          </button>
          <button className={`tab ${tab === 'sell' ? 'active-sell' : ''}`} onClick={() => setTab('sell')}>
            Sell Orders ({sellOrders.length})
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="empty">
            <div>ยังไม่มี {tab === 'buy' ? 'Buy' : 'Sell'} Orders</div>
          </div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Crypto</th>
                    <th>จำนวน</th>
                    <th>มูลค่า Fiat</th>
                    <th>{counterPartyLabel}</th>
                    <th>Status</th>
                    <th>วันที่</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const counterParty = tab === 'buy' ? order.seller : order.buyer;
                    return (
                      <tr key={order.id}>
                        <td className="text-muted">{order.id}</td>
                        <td className="font-bold">{order.advertisement.cryptoCurrency}</td>
                        <td>{parseFloat(order.cryptoAmount).toFixed(8)}</td>
                        <td>{parseFloat(order.fiatAmount).toLocaleString()} {order.advertisement.fiatCurrency}</td>
                        <td>{counterParty?.username ?? '-'}</td>
                        <td>
                          <span className={`badge ${STATUS_CLASS[order.status] ?? ''}`}>
                            {STATUS_LABEL[order.status] ?? order.status}
                          </span>
                        </td>
                        <td className="text-muted" style={{ fontSize: 12 }}>
                          {new Date(order.createdAt).toLocaleDateString('th-TH')}
                        </td>
                        <td>
                          <div className="flex gap-8">
                            {/* Buyer: can mark paid */}
                            {tab === 'buy' && order.status === 'PENDING_PAYMENT' && (
                              <button className="btn btn-primary btn-sm" onClick={() => action(order.id, 'pay', 'แจ้งโอนเงิน')}>
                                แจ้งโอนเงิน
                              </button>
                            )}
                            {/* Seller: can confirm when paid */}
                            {tab === 'sell' && order.status === 'PAID' && (
                              <button className="btn btn-success btn-sm" onClick={() => action(order.id, 'confirm', 'ยืนยัน')}>
                                ยืนยันรับเงิน
                              </button>
                            )}
                            {/* Cancel */}
                            {['PENDING_PAYMENT', 'PAID'].includes(order.status) && (
                              <button className="btn btn-danger btn-sm" onClick={() => action(order.id, 'cancel', 'ยกเลิก')}>
                                ยกเลิก
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
