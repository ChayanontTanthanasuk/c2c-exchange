import { useState, useMemo } from 'react';
import axios from 'axios';

type Method = 'GET' | 'POST' | 'PUT';

interface ApiEndpoint {
  method: Method;
  path: string; // template, e.g. /wallets/:id/transactions
  desc: string;
  auth: boolean;
  body?: Record<string, unknown>;
  query?: Record<string, string>;
}

interface ApiGroup {
  name: string;
  endpoints: ApiEndpoint[];
}

const GROUPS: ApiGroup[] = [
  {
    name: 'Auth',
    endpoints: [
      { method: 'POST', path: '/auth/register', desc: 'สมัครสมาชิกใหม่ พร้อมสร้าง THB wallet อัตโนมัติ', auth: false,
        body: { username: 'alice', email: 'alice@example.com', password: 'password123' } },
      { method: 'POST', path: '/auth/login', desc: 'เข้าสู่ระบบ คืน JWT token', auth: false,
        body: { email: 'alice@example.com', password: 'password123' } },
      { method: 'GET', path: '/auth/me', desc: 'ดูข้อมูลตัวเองพร้อม wallets ทั้งหมด', auth: true },
    ],
  },
  {
    name: 'Wallets',
    endpoints: [
      { method: 'GET', path: '/wallets', desc: 'ดูกระเป๋าทั้งหมดของตัวเอง', auth: true },
      { method: 'POST', path: '/wallets', desc: 'สร้างกระเป๋าสกุลใหม่', auth: true, body: { currencyCode: 'XRP' } },
      { method: 'GET', path: '/wallets/:id/transactions', desc: 'ดูประวัติเงินเข้า/ออกของกระเป๋านั้น', auth: true },
    ],
  },
  {
    name: 'Advertisements',
    endpoints: [
      { method: 'GET', path: '/advertisements', desc: 'ดูโพสต์ทั้งหมด filter ได้ด้วย type/crypto/fiat', auth: false,
        query: { type: 'SELL', crypto: 'BTC', fiat: 'THB' } },
      { method: 'POST', path: '/advertisements', desc: 'ลงประกาศใหม่', auth: true,
        body: { type: 'SELL', cryptoCurrency: 'BTC', fiatCurrency: 'THB', pricePerUnit: 2100000, totalAmount: 0.5, minLimit: 1000, maxLimit: 50000, termsInstruction: 'โอนผ่านพร้อมเพย์เท่านั้น' } },
      { method: 'PUT', path: '/advertisements/:id/cancel', desc: 'ยกเลิกประกาศ คืนเหรียญกลับเข้า balance', auth: true },
    ],
  },
  {
    name: 'Orders',
    endpoints: [
      { method: 'POST', path: '/orders', desc: 'สร้างออเดอร์จากประกาศ', auth: true, body: { adId: 1, cryptoAmount: 0.1 } },
      { method: 'PUT', path: '/orders/:id/pay', desc: 'ผู้ซื้อแจ้งว่าโอนเงินแล้ว', auth: true },
      { method: 'PUT', path: '/orders/:id/confirm', desc: 'ผู้ขายยืนยันรับเงิน พร้อมโอนเหรียญอัตโนมัติ', auth: true },
      { method: 'PUT', path: '/orders/:id/cancel', desc: 'ยกเลิกออเดอร์', auth: true },
      { method: 'GET', path: '/orders', desc: 'ดูออเดอร์ของตัวเอง แยกฝั่งซื้อ/ขาย', auth: true },
    ],
  },
  {
    name: 'Transactions',
    endpoints: [
      { method: 'GET', path: '/transactions', desc: 'ดูประวัติทั้งหมดของตัวเอง', auth: true },
      { method: 'POST', path: '/transactions/internal', desc: 'โอนเหรียญให้ user อื่นภายในระบบ', auth: true,
        body: { toUserId: 2, currencyCode: 'BTC', amount: 0.01 } },
      { method: 'POST', path: '/transactions/external', desc: 'ถอนเหรียญออกไปยัง address ภายนอก', auth: true,
        body: { currencyCode: 'BTC', amount: 0.01, externalAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' } },
    ],
  },
];

interface KV { key: string; value: string; enabled: boolean; }

interface ResponseState {
  ok: boolean;
  status: number | null;
  statusText: string;
  timeMs: number;
  data: unknown;
  requestUrl: string;
}

function paramNames(path: string): string[] {
  const matches = path.match(/:[a-zA-Z]+/g) ?? [];
  return matches.map((m) => m.slice(1));
}

function kvListFromRecord(rec?: Record<string, string>): KV[] {
  if (!rec) return [];
  return Object.entries(rec).map(([key, value]) => ({ key, value, enabled: true }));
}

export default function ApiTesterPage() {
  const [selected, setSelected] = useState<{ g: number; e: number }>({ g: 0, e: 1 });
  const endpoint = GROUPS[selected.g].endpoints[selected.e];

  const [pathParams, setPathParams] = useState<Record<string, string>>({ id: '1' });
  const [queryParams, setQueryParams] = useState<KV[]>(kvListFromRecord(endpoint.query));
  const [bodyText, setBodyText] = useState(endpoint.body ? JSON.stringify(endpoint.body, null, 2) : '');
  const [includeAuth, setIncludeAuth] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem('token') ?? '');
  const [sending, setSending] = useState(false);
  const [response, setResponse] = useState<ResponseState | null>(null);
  const [bodyError, setBodyError] = useState('');

  function selectEndpoint(g: number, e: number) {
    const ep = GROUPS[g].endpoints[e];
    setSelected({ g, e });
    setPathParams(Object.fromEntries(paramNames(ep.path).map((n) => [n, '1'])));
    setQueryParams(kvListFromRecord(ep.query));
    setBodyText(ep.body ? JSON.stringify(ep.body, null, 2) : '');
    setBodyError('');
    setResponse(null);
  }

  function resetToDefault() {
    setPathParams(Object.fromEntries(paramNames(endpoint.path).map((n) => [n, '1'])));
    setQueryParams(kvListFromRecord(endpoint.query));
    setBodyText(endpoint.body ? JSON.stringify(endpoint.body, null, 2) : '');
    setBodyError('');
  }

  const resolvedPath = useMemo(() => {
    let p = endpoint.path;
    for (const [k, v] of Object.entries(pathParams)) {
      p = p.replace(`:${k}`, v || `:${k}`);
    }
    return p;
  }, [endpoint.path, pathParams]);

  const fullUrl = useMemo(() => {
    const qs = queryParams
      .filter((kv) => kv.enabled && kv.key.trim() && kv.value.trim())
      .map((kv) => `${encodeURIComponent(kv.key)}=${encodeURIComponent(kv.value)}`)
      .join('&');
    return '/api' + resolvedPath + (qs ? `?${qs}` : '');
  }, [resolvedPath, queryParams]);

  const params = paramNames(endpoint.path);
  const hasBody = endpoint.method !== 'GET';

  function updateQueryRow(i: number, patch: Partial<KV>) {
    setQueryParams((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function addQueryRow() {
    setQueryParams((rows) => [...rows, { key: '', value: '', enabled: true }]);
  }
  function removeQueryRow(i: number) {
    setQueryParams((rows) => rows.filter((_, idx) => idx !== i));
  }

  async function send() {
    setBodyError('');
    let data: unknown = undefined;
    if (hasBody && bodyText.trim()) {
      try {
        data = JSON.parse(bodyText);
      } catch {
        setBodyError('JSON ไม่ถูกต้อง — ตรวจสอบรูปแบบก่อนส่ง');
        return;
      }
    }

    setSending(true);
    setResponse(null);
    const started = performance.now();
    try {
      const res = await axios({
        method: endpoint.method,
        url: fullUrl,
        data,
        headers: includeAuth && token ? { Authorization: `Bearer ${token}` } : undefined,
        validateStatus: () => true,
      });
      setResponse({
        ok: res.status >= 200 && res.status < 300,
        status: res.status,
        statusText: res.statusText,
        timeMs: Math.round(performance.now() - started),
        data: res.data,
        requestUrl: fullUrl,
      });
    } catch (err: any) {
      setResponse({
        ok: false,
        status: null,
        statusText: 'Network Error',
        timeMs: Math.round(performance.now() - started),
        data: { error: err?.message ?? 'ไม่สามารถเชื่อมต่อ API ได้' },
        requestUrl: fullUrl,
      });
    } finally {
      setSending(false);
    }
  }

  const responseToken = useMemo(() => {
    if (response && response.ok && response.data && typeof response.data === 'object' && 'token' in (response.data as any)) {
      return (response.data as any).token as string;
    }
    return null;
  }, [response]);

  return (
    <div className="section">
      <div className="container">
        <div className="page-header">
          <h1 className="page-title">API Tester</h1>
        </div>
        <p className="text-muted mt-8" style={{ marginBottom: 20 }}>
          ทดสอบเรียก endpoint จริงของ backend โดยตรง เลือก endpoint ทางซ้าย แก้ไขค่าที่ต้องการ แล้วกด Send
        </p>

        <div className="api-tester">
          <aside className="api-sidebar">
            {GROUPS.map((g, gi) => (
              <div className="api-sidebar-group" key={g.name}>
                <div className="api-sidebar-group-title">{g.name}</div>
                {g.endpoints.map((ep, ei) => {
                  const active = selected.g === gi && selected.e === ei;
                  return (
                    <div
                      key={ep.method + ep.path}
                      className={`api-sidebar-item${active ? ' active' : ''}`}
                      onClick={() => selectEndpoint(gi, ei)}
                    >
                      <span className={`api-method-tag ${ep.method.toLowerCase()}`}>{ep.method}</span>
                      <span>{ep.path}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </aside>

          <div className="api-main">
            <div className="card">
              <p className="text-muted" style={{ marginBottom: 16 }}>{endpoint.desc}</p>

              <div className="api-url-row">
                <span className={`api-method-tag ${endpoint.method.toLowerCase()}`} style={{ padding: '10px 14px', fontSize: 13 }}>
                  {endpoint.method}
                </span>
                <input className="form-input api-url-input" value={fullUrl} readOnly />
                <button className="btn btn-primary" onClick={send} disabled={sending}>
                  {sending ? 'กำลังส่ง...' : 'Send'}
                </button>
                <button className="btn btn-ghost" onClick={resetToDefault} type="button">Reset</button>
              </div>

              {params.length > 0 && (
                <div className="mt-16">
                  <div className="api-section-title">Path Params</div>
                  {params.map((p) => (
                    <div className="api-kv-row" key={p} style={{ gridTemplateColumns: '160px 1fr' }}>
                      <input className="form-input" value={`:${p}`} readOnly style={{ color: 'var(--text-muted)' }} />
                      <input
                        className="form-input"
                        value={pathParams[p] ?? ''}
                        onChange={(e) => setPathParams((pp) => ({ ...pp, [p]: e.target.value }))}
                        placeholder={`ค่า ${p}`}
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-16">
                <div className="flex items-center gap-8" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                  <div className="api-section-title" style={{ marginBottom: 0 }}>Query Params</div>
                  <button className="btn btn-ghost btn-sm" onClick={addQueryRow} type="button">+ เพิ่ม</button>
                </div>
                {queryParams.length === 0 ? (
                  <div className="text-muted" style={{ fontSize: 13 }}>ไม่มี query param</div>
                ) : (
                  queryParams.map((kv, i) => (
                    <div className="api-kv-row" key={i}>
                      <input
                        className="form-input"
                        placeholder="key"
                        value={kv.key}
                        onChange={(e) => updateQueryRow(i, { key: e.target.value })}
                      />
                      <input
                        className="form-input"
                        placeholder="value"
                        value={kv.value}
                        onChange={(e) => updateQueryRow(i, { value: e.target.value })}
                      />
                      <button className="btn btn-ghost btn-sm" onClick={() => removeQueryRow(i)} type="button">ลบ</button>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-16">
                <div className="api-section-title">Authorization</div>
                <div className="flex items-center gap-8" style={{ marginBottom: 8 }}>
                  <input
                    type="checkbox"
                    id="includeAuth"
                    checked={includeAuth}
                    onChange={(e) => setIncludeAuth(e.target.checked)}
                  />
                  <label htmlFor="includeAuth" className="text-muted" style={{ fontSize: 13 }}>
                    ส่ง Bearer Token {endpoint.auth ? '(endpoint นี้ต้อง login)' : '(endpoint นี้ไม่จำเป็นต้อง login)'}
                  </label>
                </div>
                <input
                  className="form-input"
                  style={{ fontFamily: 'monospace', fontSize: 12 }}
                  placeholder="JWT token"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  disabled={!includeAuth}
                />
              </div>

              {hasBody && (
                <div className="mt-16">
                  <div className="api-section-title">Body (JSON)</div>
                  <textarea
                    className="api-body-editor"
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    spellCheck={false}
                  />
                  {bodyError && <div className="alert alert-error mt-8">{bodyError}</div>}
                </div>
              )}
            </div>

            {response && (
              <div className="card">
                <div className="flex items-center gap-8" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
                  <div className="flex items-center gap-8">
                    <span className={`api-status-badge ${response.ok ? 'ok' : 'err'}`}>
                      {response.status ?? 'ERR'} {response.statusText}
                    </span>
                    <span className="text-muted" style={{ fontSize: 12 }}>{response.timeMs} ms</span>
                  </div>
                  {responseToken && (
                    <button className="btn btn-ghost btn-sm" onClick={() => setToken(responseToken)}>
                      ใช้ token นี้
                    </button>
                  )}
                </div>
                <div className="api-response">{JSON.stringify(response.data, null, 2)}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
