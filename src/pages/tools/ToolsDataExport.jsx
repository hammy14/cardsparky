/**
 * Tools > Data Export (task #2489) — download the caller's full collection as
 * CSV or JSON from GET /api/tools/export (owner forced from the auth token).
 * Excel/PDF deferred (need a library).
 */
import { API } from '../../config/api';

export default function ToolsDataExport() {
  const base = `${API.BASE}/api/tools/export`;
  return (
    <div className="tools-section">
      <h2>Data Export</h2>
      <div className="export-container">
        <div className="export-options">
          <div className="export-card">
            <h3>📊 Export Collection</h3>
            <p>Download your entire collection (every card and its details).</p>
            <div className="format-buttons">
              {/* Same-origin download; the auth cookie authenticates the request. */}
              <a className="btn-secondary" href={`${base}?format=csv`}>CSV</a>
              <a className="btn-secondary" href={`${base}?format=json`}>JSON</a>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
              Excel and PDF exports are coming later.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
