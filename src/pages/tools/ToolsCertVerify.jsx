/**
 * Tools > Certificate Verification (task #2491).
 * PSA has a public API (used when PSA_API_TOKEN is configured server-side);
 * BGS/SGC/CGC have no open API, so we deep-link to the grader's official
 * verification page. No false in-app verification claims.
 */
import { useState } from 'react';
import { API } from '../../config/api';

const GRADERS = [
  { id: 'PSA', label: 'PSA' },
  { id: 'BGS', label: 'BGS / Beckett' },
  { id: 'SGC', label: 'SGC' },
  { id: 'CGC', label: 'CGC' },
];

export default function ToolsCertVerify() {
  const [grader, setGrader] = useState('PSA');
  const [cert, setCert] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function verify() {
    if (!cert.trim()) { setError('Enter a certificate number.'); return; }
    setLoading(true); setError(null); setResult(null);
    try {
      const r = await fetch(`${API.BASE}/api/tools/verify-cert?grader=${grader}&cert=${encodeURIComponent(cert.trim())}`, { credentials: 'include' });
      const d = await r.json();
      if (!r.ok || d.error) throw new Error(d.error || 'Verification failed');
      setResult(d);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="tools-section">
      <h2>Certificate Verification</h2>
      <div className="cert-container">
        <div className="cert-search" style={{ gap: '0.5rem' }}>
          <select className="opp-filter" value={grader} onChange={e => { setGrader(e.target.value); setResult(null); }}>
            {GRADERS.map(g => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
          <input type="text" placeholder="Enter certificate number…" value={cert}
            onChange={e => setCert(e.target.value)} onKeyDown={e => e.key === 'Enter' && verify()} />
          <button className="btn-primary" onClick={verify} disabled={loading}>{loading ? 'Checking…' : 'Verify'}</button>
        </div>

        {error && <div className="opp-error">⚠️ {error}</div>}

        {result && (
          <div className="cert-results">
            {result.verified ? (
              <div className="cert-card verified">
                <h3>✅ Verified with {result.grader}</h3>
                <div className="cert-details">
                  <p><strong>Certificate #:</strong> {result.cert}</p>
                  {Object.entries(result.verified).slice(0, 8).map(([k, v]) => (
                    typeof v !== 'object' ? <p key={k}><strong>{k}:</strong> {String(v)}</p> : null
                  ))}
                </div>
                <a className="btn-secondary" href={result.verifyUrl} target="_blank" rel="noopener noreferrer">View on {result.grader} →</a>
              </div>
            ) : (
              <div className="cert-card">
                <h3>Verify on {result.grader}</h3>
                <p>{result.note}</p>
                <a className="btn-primary" href={result.verifyUrl} target="_blank" rel="noopener noreferrer">
                  Open {result.grader} verification →
                </a>
              </div>
            )}
          </div>
        )}

        <div className="cert-results">
          <div className="cert-card">
            <h3>Supported Graders</h3>
            <ul>
              <li>PSA — live lookup when configured, otherwise official page</li>
              <li>BGS / Beckett — official lookup page</li>
              <li>SGC — official lookup page</li>
              <li>CGC — official cert lookup</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
