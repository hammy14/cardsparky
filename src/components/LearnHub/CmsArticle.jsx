import { useState, useEffect } from 'react'
import { LearnArticleView, fetchLearnArticle } from '../../learnhub-render'
import API from '../../config/api'
import { sportsWidgets } from './sportsWidgets'
import { markComplete } from './learnProgress'

// Renders a single CMS-fed Learn Hub article through the shared engine with the
// sports widget registry. Honors redirects and fails soft (the package returns
// cached/last-good or an error marker rather than throwing).
export default function CmsArticle({ slug, onRedirect }) {
  const [article, setArticle] = useState(null)
  const [state, setState] = useState('loading')

  useEffect(() => {
    let on = true
    setState('loading')
    fetchLearnArticle(API.DENICK, API.SITE_ID, slug).then(d => {
      if (!on) return
      if (d?.redirect) { onRedirect?.(d.redirect); return }
      if (d?.article) {
        setArticle(d.article); setState('ok')
        // No quiz → reading completes it; with a quiz, completion is gated on a pass (#2657).
        const hasQuiz = d.article.quiz && Array.isArray(d.article.quiz.questions) && d.article.quiz.questions.length > 0
        if (!hasQuiz) markComplete(slug)
      }
      else setState('error')
    })
    return () => { on = false }
  }, [slug, onRedirect])

  if (state === 'loading') return <div className="opp-empty">Loading…</div>
  if (state === 'error' || !article) return <div className="opp-empty">This content is temporarily unavailable.</div>
  return <LearnArticleView article={article} widgets={sportsWidgets} tokens={{ accent: 'var(--blue)' }}
    onQuizResult={({ passed }) => { if (passed) markComplete(slug) }} />
}
