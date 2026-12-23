/**
 * Community — live anonymized stats (tasks #2480, #2481).
 *
 * The forum itself is deferred to the separate "CardSparky Community Forum"
 * project (#117). Until then, the Community tab shows the REAL anonymized
 * community activity from GET /api/public/community (via useCommunityActivity)
 * instead of a mock forum. All styles are scoped to .community-* so there is no
 * global .badge conflict (the old 32px-circle bug that broke Trending Players).
 */
import { useCommunityActivity } from '../hooks/useCommunityActivity';
import './CommunityForumPage.css';

const fnum = n => Number(n ?? 0).toLocaleString();

function StatCard({ icon, label, value, accent }) {
  return (
    <div className="community-stat" style={{ borderTopColor: accent }}>
      <div className="community-stat-icon">{icon}</div>
      <div className="community-stat-value">{value}</div>
      <div className="community-stat-label">{label}</div>
    </div>
  );
}

export default function CommunityForumPage() {
  const { totalCards, collectors, addedThisWeek, trendingPlayers, loading } = useCommunityActivity();

  return (
    <div className="community-page">
      <div className="community-header">
        <h1>🤝 Community</h1>
        <p>See what the CardSparky community is collecting right now — all anonymized.</p>
      </div>

      {loading ? (
        <div className="community-loading">⏳ Loading community activity…</div>
      ) : (
        <>
          <div className="community-stats-grid">
            <StatCard icon="🃏" label="Cards tracked" value={fnum(totalCards)} accent="var(--blue)" />
            <StatCard icon="👥" label="Collectors" value={fnum(collectors)} accent="var(--green)" />
            <StatCard icon="📈" label="Added this week" value={fnum(addedThisWeek)} accent="var(--orange)" />
          </div>

          <div className="community-section">
            <h2>🔥 Trending Players</h2>
            {(!trendingPlayers || trendingPlayers.length === 0) ? (
              <p className="community-muted">No trending players yet — check back soon.</p>
            ) : (
              <ol className="community-trending">
                {trendingPlayers.map((p, i) => (
                  <li key={`${p.name}-${i}`}>
                    <span className="community-rank">{i + 1}</span>
                    <span className="community-player">{p.name}</span>
                    <span className="community-count">{fnum(p.count)} tracked</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}

      <div className="community-forum-note">
        <span className="community-forum-badge">Coming soon</span>
        <p>A full community forum (discussions, trading talk, and more) is on the roadmap. For now, these are the real, live numbers from across CardSparky.</p>
      </div>
    </div>
  );
}
