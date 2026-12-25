/**
 * Community Forum (project #117, tasks #2495/#2497/#2498 UI).
 *
 * Real forum wired to /api/community-forum: categories -> threads -> posts, with
 * new-thread and reply composers, like/flag, admin moderation, live stats, and a
 * reputation badge for the signed-in user. Owner is forced server-side from the
 * auth token, so this never sends a user id. Styles scoped to .community-* /
 * .forum-* (no global .badge conflict).
 */
import { useState, useEffect, useCallback } from 'react';
import { API } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import './CommunityForumPage.css';

const base = p => `${API.BASE}/api/community-forum${p}`;
const fnum = n => Number(n ?? 0).toLocaleString();
const fdate = d => { try { return d ? new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''; } catch { return ''; } };

async function getJson(path) {
  const r = await fetch(base(path));
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Request failed (${r.status})`);
  return r.json();
}
async function sendJson(path, body) {
  const r = await fetch(base(path), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Request failed (${r.status})`);
  return r.json();
}

export default function CommunityForumPage() {
  const { currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';
  const showToast = useToast();

  const [view, setView] = useState('categories'); // categories | threads | thread | moderation
  const [stats, setStats] = useState({ threads: 0, posts: 0, members: 0 });
  const [categories, setCategories] = useState([]);
  const [cat, setCat] = useState(null);
  const [threads, setThreads] = useState([]);
  const [thread, setThread] = useState(null);
  const [posts, setPosts] = useState([]);
  const [flags, setFlags] = useState([]);
  const [rep, setRep] = useState(null);

  const [newThread, setNewThread] = useState({ title: '', body: '' });
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  const loadCategories = useCallback(async () => {
    try { setCategories((await getJson('/categories')).categories || []); }
    catch (err) { showToast(err.message, 'error'); }
  }, [showToast]);
  const loadStats = useCallback(async () => {
    try { setStats(await getJson('/stats')); } catch { /* non-critical */ }
  }, []);
  const loadRep = useCallback(async () => {
    const owner = currentUser?.owner ?? currentUser?.name;
    if (!owner) return;
    try { setRep(await getJson(`/reputation/${encodeURIComponent(owner)}`)); } catch { /* non-critical */ }
  }, [currentUser]);

  useEffect(() => { loadCategories(); loadStats(); loadRep(); }, [loadCategories, loadStats, loadRep]);

  async function openCategory(c) {
    setCat(c); setView('threads');
    try { setThreads((await getJson(`/categories/${c.id}/threads`)).threads || []); }
    catch (err) { showToast(err.message, 'error'); }
  }
  async function openThread(id) {
    try {
      const [{ thread }, { posts }] = await Promise.all([getJson(`/threads/${id}`), getJson(`/threads/${id}/posts`)]);
      setThread(thread); setPosts(posts || []); setReply(''); setView('thread');
    } catch (err) { showToast(err.message, 'error'); }
  }
  async function createThread(e) {
    e.preventDefault();
    if (!cat) return;
    setBusy(true);
    try {
      const { id } = await sendJson('/threads', { categoryId: cat.id, title: newThread.title, body: newThread.body });
      showToast('Thread posted', 'success');
      setNewThread({ title: '', body: '' });
      await openThread(id); loadStats();
    } catch (err) { showToast(err.message, 'error'); } finally { setBusy(false); }
  }
  async function postReply(e) {
    e.preventDefault();
    if (!thread) return;
    setBusy(true);
    try {
      await sendJson('/posts', { threadId: thread.id, body: reply });
      setReply('');
      setPosts((await getJson(`/threads/${thread.id}/posts`)).posts || []);
      loadStats();
    } catch (err) { showToast(err.message, 'error'); } finally { setBusy(false); }
  }
  async function toggleLike(targetType, targetId, after) {
    try { const r = await sendJson('/like', { targetType, targetId }); after?.(r.likeCount); }
    catch (err) { showToast(err.message, 'error'); }
  }
  async function flag(targetType, targetId) {
    const reason = window.prompt('Why are you reporting this? (optional)') ?? '';
    try { await sendJson('/flag', { targetType, targetId, reason }); showToast('Reported — thanks, a moderator will review it.', 'success'); }
    catch (err) { showToast(err.message, 'error'); }
  }
  async function loadFlags() {
    try { setFlags((await getJson('/moderation/flags')).flags || []); setView('moderation'); }
    catch (err) { showToast(err.message, 'error'); }
  }
  async function moderate(targetType, targetId, action) {
    try {
      await sendJson('/moderate', { targetType, targetId, action });
      showToast(`Done: ${action}`, 'success');
      if (view === 'moderation') loadFlags();
      else if (view === 'thread' && thread) openThread(thread.id);
      else if (view === 'threads' && cat) openCategory(cat);
      loadStats();
    } catch (err) { showToast(err.message, 'error'); }
  }

  return (
    <div className="community-page">
      <div className="community-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1>🤝 Community Forum</h1>
          <p>{fnum(stats.threads)} threads · {fnum(stats.posts)} posts · {fnum(stats.members)} members</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {rep && <span className="forum-rep" title={`${rep.points} points`}>⭐ {rep.points} · {(rep.badges || []).join(', ') || 'New Member'}</span>}
          {isAdmin && <button className="forum-btn" onClick={loadFlags}>🛡 Moderation</button>}
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="forum-crumbs">
        <button className="forum-link" onClick={() => { setView('categories'); loadCategories(); }}>Forum</button>
        {(view === 'threads' || view === 'thread') && cat && <> › <button className="forum-link" onClick={() => openCategory(cat)}>{cat.name}</button></>}
        {view === 'thread' && thread && <> › <span>{thread.title}</span></>}
        {view === 'moderation' && <> › <span>Moderation</span></>}
      </div>

      {/* Categories */}
      {view === 'categories' && (
        <div className="forum-cat-list">
          {categories.map(c => (
            <button key={c.id} className="forum-cat" onClick={() => openCategory(c)}>
              <span className="forum-cat-icon">{c.icon || '💬'}</span>
              <span className="forum-cat-main">
                <span className="forum-cat-name">{c.name}</span>
                <span className="forum-cat-desc">{c.description}</span>
              </span>
              <span className="forum-cat-count">{fnum(c.thread_count)} threads</span>
            </button>
          ))}
        </div>
      )}

      {/* Threads in a category */}
      {view === 'threads' && cat && (
        <div>
          <div className="forum-threadlist">
            {threads.length === 0 ? <p className="community-muted">No threads yet — start the first one below.</p> : threads.map(t => (
              <div key={t.id} className="forum-threadrow">
                <button className="forum-link forum-threadtitle" onClick={() => openThread(t.id)}>
                  {t.is_pinned ? '📌 ' : ''}{t.is_locked ? '🔒 ' : ''}{t.title}
                </button>
                <span className="forum-threadmeta">{t.author} · {fnum(t.post_count)} replies · ♥ {fnum(t.like_count)} · {fdate(t.last_post_at)}</span>
                {isAdmin && (
                  <span className="forum-modrow">
                    <button className="forum-mini" onClick={() => moderate('thread', t.id, t.is_pinned ? 'unpin' : 'pin')}>{t.is_pinned ? 'Unpin' : 'Pin'}</button>
                    <button className="forum-mini" onClick={() => moderate('thread', t.id, t.is_locked ? 'unlock' : 'lock')}>{t.is_locked ? 'Unlock' : 'Lock'}</button>
                    <button className="forum-mini forum-danger" onClick={() => moderate('thread', t.id, 'remove')}>Remove</button>
                  </span>
                )}
              </div>
            ))}
          </div>
          <form className="forum-composer" onSubmit={createThread}>
            <h3>Start a thread in {cat.name}</h3>
            <input value={newThread.title} maxLength={160} placeholder="Title" onChange={e => setNewThread({ ...newThread, title: e.target.value })} />
            <textarea value={newThread.body} maxLength={8000} rows={4} placeholder="What's on your mind?" onChange={e => setNewThread({ ...newThread, body: e.target.value })} />
            <button className="forum-btn forum-btn-primary" disabled={busy}>{busy ? 'Posting…' : 'Post thread'}</button>
          </form>
        </div>
      )}

      {/* Single thread */}
      {view === 'thread' && thread && (
        <div>
          <div className="forum-post forum-op">
            <div className="forum-post-head">
              <strong>{thread.title}</strong>
              <span className="forum-threadmeta">{thread.author} · {fdate(thread.created_at)}</span>
            </div>
            <p className="forum-post-body">{thread.body}</p>
            <div className="forum-post-actions">
              <LikeButton type="thread" id={thread.id} count={thread.like_count} onLike={toggleLike} />
              <button className="forum-mini" onClick={() => flag('thread', thread.id)}>⚑ Report</button>
              {isAdmin && <button className="forum-mini forum-danger" onClick={() => moderate('thread', thread.id, 'remove')}>Remove</button>}
            </div>
          </div>

          {posts.map(p => (
            <div key={p.id} className="forum-post">
              <div className="forum-post-head"><span className="forum-threadmeta">{p.author} · {fdate(p.created_at)}</span></div>
              <p className="forum-post-body">{p.body}</p>
              <div className="forum-post-actions">
                <LikeButton type="post" id={p.id} count={p.like_count} onLike={toggleLike} />
                <button className="forum-mini" onClick={() => flag('post', p.id)}>⚑ Report</button>
                {isAdmin && <button className="forum-mini forum-danger" onClick={() => moderate('post', p.id, 'remove')}>Remove</button>}
              </div>
            </div>
          ))}

          {thread.is_locked ? (
            <p className="community-muted">🔒 This thread is locked.</p>
          ) : (
            <form className="forum-composer" onSubmit={postReply}>
              <textarea value={reply} maxLength={8000} rows={3} placeholder="Write a reply…" onChange={e => setReply(e.target.value)} />
              <button className="forum-btn forum-btn-primary" disabled={busy}>{busy ? 'Posting…' : 'Reply'}</button>
            </form>
          )}
        </div>
      )}

      {/* Admin moderation queue */}
      {view === 'moderation' && (
        <div className="forum-threadlist">
          <h3>Flagged content</h3>
          {flags.length === 0 ? <p className="community-muted">No open flags. 🎉</p> : flags.map(f => (
            <div key={f.id} className="forum-threadrow">
              <span className="forum-threadtitle">[{f.target_type}] {f.preview || `#${f.target_id}`}</span>
              <span className="forum-threadmeta">by {f.author || '—'} · reported by {f.reporter_owner}{f.reason ? ` · "${f.reason}"` : ''} · {fdate(f.created_at)}</span>
              <span className="forum-modrow">
                <button className="forum-mini forum-danger" onClick={() => moderate(f.target_type, f.target_id, 'remove')}>Remove</button>
                <button className="forum-mini" onClick={() => moderate(f.target_type, f.target_id, 'restore')}>Dismiss (keep)</button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LikeButton({ type, id, count, onLike }) {
  const [c, setC] = useState(count);
  return <button className="forum-mini" onClick={() => onLike(type, id, setC)}>♥ {Number(c ?? 0).toLocaleString()}</button>;
}
