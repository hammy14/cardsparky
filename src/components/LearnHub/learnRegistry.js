// Learn Hub content registry — single source of truth for sections/navigation.
// Each section: { key, title, category, level, readTime, tags, Component, summary }
// Categories order defines nav order. Extended across the Learn Hub project tasks.

import LearnHubReorganized from './LearnHubReorganized'
import GradingHub from './GradingHub'
import GlossaryHub from './GlossaryHub'
import MistakesRisksHub from './MistakesRisksHub'
import CareStorageHub from './CareStorageHub'
import LearningPaths from './LearningPaths'
import ProgressDashboard from './ProgressDashboard'
import CompletionMatrix from './CompletionMatrix'
import WhereToSellGuide from './WhereToSellGuide'
import ResearchToolsGuide from './ResearchToolsGuide'
import SellOnEbayGuide from './SellOnEbayGuide'
import MonetizationTrack from './MonetizationTrack'
import TrackWithCardSparky from './TrackWithCardSparky'
import KnowledgeBasePage from '../../pages/KnowledgeBasePage'
import ExpertContentPage from '../../pages/ExpertContentPage'
// Beginner / start-here
import CardCollecting101Page from '../../pages/CardCollecting101Page'
import BeginnerRoadmapPage from '../../pages/BeginnerRoadmapPage'
import NicheSelectionPage from '../../pages/NicheSelectionPage'
import ProductGuideBySportPage from '../../pages/ProductGuideBySportPage'
// Grading
// (grading components are composed inside GradingHub)
// Buying
import BuyingChecklistPage from '../../pages/BuyingChecklistPage'
import SinglesVsWaxPage from '../../pages/SinglesVsWaxPage'
import MarketplaceGuidePage from '../../pages/MarketplaceGuidePage'
import PricingTutorialPage from '../../pages/PricingTutorialPage'
import CardShowGuidePage from '../../pages/CardShowGuidePage'
import NegotiationGuideShowsPage from '../../pages/NegotiationGuideShowsPage'
import ScamPreventionPage from '../../pages/ScamPreventionPage'
// Selling / flipping
import FlippingHubPage from '../../pages/FlippingHubPage'
import ROICalculatorPage from '../../pages/ROICalculatorPage'
import TimingGuidePage from '../../pages/TimingGuidePage'
import RawToGradedStrategyPage from '../../pages/RawToGradedStrategyPage'
import SellingStrategyPage from '../../pages/SellingStrategyPage'
import ProfitCaseStudiesPage from '../../pages/ProfitCaseStudiesPage'
import InvestmentGoalsPage from '../../pages/InvestmentGoalsPage'
import TaxesRecordkeepingPage from '../../pages/TaxesRecordkeepingPage'
import PhotoGuidePage from '../../pages/PhotoGuidePage'
// Care & storage components are composed inside CareStorageHub
// Reference
import NewsletterPage from '../../pages/NewsletterPage'
import HobbyNewsGuide from './HobbyNewsGuide'
// Moved into Learn Hub (project #132): cert verification + counterfeit under
// Grading; Release Calendar as its own category/sub-tab.
import ToolsCertVerify from '../../pages/tools/ToolsCertVerify'
import CounterfeitGuide from './CounterfeitGuide'
import ReleaseCalendarPage from '../../pages/ReleaseCalendarPage'

export const LEVELS = ['Beginner', 'Intermediate', 'Expert', 'All']

export const CATEGORIES = [
  { key: 'start-here', label: 'Start Here',          icon: '🚀', description: 'New to the hobby? Begin here.' },
  { key: 'grading',    label: 'Grading',             icon: '🏅', description: 'Conditions, scales, and grading companies.' },
  { key: 'buying',     label: 'Buying',              icon: '🛒', description: 'How and where to buy smart.' },
  { key: 'selling',    label: 'Selling & Flipping',  icon: '💰', description: 'Sell and flip to make money.' },
  { key: 'care',       label: 'Care & Storage',      icon: '🛡️', description: 'Protect and preserve your cards.' },
  { key: 'reference',  label: 'Reference',           icon: '📖', description: 'Glossaries and quick lookups.' },
  { key: 'releases',   label: 'Releases',            icon: '📅', description: 'Upcoming set & product release calendar.' },
  { key: 'academy',    label: 'Academy',             icon: '🎓', description: 'Guided lessons and quizzes.' },
]

// Sections are registered here. Components are added as areas are folded in.
export const SECTIONS = [
  {
    key: 'academy',
    title: 'Learn Hub Academy',
    category: 'academy',
    level: 'All',
    readTime: null,
    tags: ['lessons', 'quizzes', 'fundamentals'],
    summary: 'Guided lessons across fundamentals, valuation, storage, and advanced topics.',
    Component: LearnHubReorganized,
  },
  {
    key: 'grading-hub',
    title: 'Grading Hub',
    category: 'grading',
    level: 'Beginner',
    readTime: 20,
    tags: ['grading', 'condition', 'companies', 'imperfections', 'population'],
    summary: 'The complete grading experience: condition scale, companies, imperfections, and population/value — all in one place.',
    Component: GradingHub,
  },
  { key: 'cert-verification', title: 'Certificate Verification', category: 'grading', level: 'All', readTime: null, tags: ['grading', 'authentication', 'cert', 'psa', 'bgs', 'sgc', 'cgc'], summary: 'Verify a PSA / BGS / SGC / CGC certificate number against the grader.', Component: ToolsCertVerify },
  { key: 'counterfeit-detection', title: 'Counterfeit Detection', category: 'grading', level: 'All', readTime: 8, tags: ['grading', 'authentication', 'fakes', 'counterfeit'], summary: 'Spot likely fakes: visual inspection, documentation checks, and buyer protection.', Component: CounterfeitGuide },
  { key: 'release-calendar', title: 'Release Calendar', category: 'releases', level: 'All', readTime: null, tags: ['releases', 'calendar', 'products'], summary: 'Upcoming set and product release dates.', Component: ReleaseCalendarPage },
  {
    key: 'knowledge-base',
    title: 'Knowledge Base',
    category: 'reference',
    level: 'All',
    readTime: null,
    tags: ['help', 'reference', 'how-to'],
    summary: 'Help-center articles covering getting started, pricing, grading, and more.',
    Component: KnowledgeBasePage,
  },
  {
    key: 'expert-content',
    title: 'Expert Content',
    category: 'selling',
    level: 'Expert',
    readTime: null,
    tags: ['advanced', 'investing', 'market', 'strategy'],
    summary: 'Advanced market analysis, investment guides, and trading strategies.',
    Component: ExpertContentPage,
  },
  {
    key: 'achievements',
    title: 'My Achievements',
    category: 'academy',
    level: 'All',
    readTime: null,
    tags: ['gamification', 'badges', 'progress'],
    summary: 'Track your badges, levels, streaks, and learning progress.',
    Component: ProgressDashboard,
  },
  {
    key: 'completion-matrix',
    title: 'Progress Matrix',
    category: 'academy',
    level: 'All',
    readTime: null,
    tags: ['progress', 'matrix', 'completion'],
    summary: 'A clickable grid of every section and what you have completed.',
    Component: CompletionMatrix,
  },
  // ── Start Here ──
  { key: 'learning-paths', title: 'Learning Paths', category: 'start-here', level: 'All', readTime: null, tags: ['paths', 'guided', 'progress'], summary: 'Guided journeys (Beginner→Expert, Collector, Flipper/Seller) with progress tracking.', Component: LearningPaths },
  { key: 'track-cardsparky', title: 'Track Your Cards with CardSparky', category: 'start-here', level: 'Beginner', readTime: 8, tags: ['onboarding', 'tracking', 'portfolio', 'how-to'], summary: 'Use My Cards, price mapping, summaries, and Portfolio to track your collection end to end.', Component: TrackWithCardSparky },
  { key: 'collecting-101', title: 'Card Collecting 101', category: 'start-here', level: 'Beginner', readTime: 15, tags: ['basics', 'getting-started'], summary: 'A complete starter course: types, rookies, brands, grading, value, storage, and where to buy.', Component: CardCollecting101Page },
  { key: 'beginner-roadmap', title: 'Beginner Roadmap', category: 'start-here', level: 'Beginner', readTime: 12, tags: ['basics', 'roadmap'], summary: 'A step-by-step path from your first card to a confident collector.', Component: BeginnerRoadmapPage },
  { key: 'mistakes-risks', title: 'Mistakes & Risks', category: 'start-here', level: 'Beginner', readTime: 14, tags: ['basics', 'risk', 'mistakes', 'investing'], summary: 'Common beginner mistakes plus investment risk warnings, together.', Component: MistakesRisksHub },
  { key: 'niche-selection', title: 'Choosing Your Niche', category: 'start-here', level: 'Beginner', readTime: 8, tags: ['strategy', 'niche'], summary: 'How to pick a collecting focus that fits your goals and budget.', Component: NicheSelectionPage },
  { key: 'product-guide', title: 'Product Guide by Sport', category: 'start-here', level: 'Beginner', readTime: 12, tags: ['products', 'sets'], summary: 'Understand the product and set landscape across each sport.', Component: ProductGuideBySportPage },
  // ── Grading (consolidated into the Grading Hub above) ──
  // ── Buying ──
  { key: 'buying-checklist', title: 'Buying Checklist', category: 'buying', level: 'Beginner', readTime: 10, tags: ['buying', 'checklist'], summary: 'What to check before you buy any card.', Component: BuyingChecklistPage },
  { key: 'singles-vs-wax', title: 'Singles vs. Wax', category: 'buying', level: 'Beginner', readTime: 10, tags: ['buying', 'strategy'], summary: 'When to buy singles vs. sealed wax — pros, cons, and math.', Component: SinglesVsWaxPage },
  { key: 'marketplace-guide', title: 'Marketplace Guide', category: 'buying', level: 'Beginner', readTime: 12, tags: ['buying', 'marketplaces'], summary: 'Where to buy and how each marketplace works.', Component: MarketplaceGuidePage },
  { key: 'pricing-tutorial', title: 'How to Price a Card', category: 'buying', level: 'Beginner', readTime: 12, tags: ['pricing', 'valuation'], summary: 'Use comps and sold data to value cards accurately.', Component: PricingTutorialPage },
  { key: 'card-show-guide', title: 'Card Show Guide', category: 'buying', level: 'Intermediate', readTime: 10, tags: ['shows', 'buying'], summary: 'Make the most of card shows as a buyer and seller.', Component: CardShowGuidePage },
  { key: 'negotiation', title: 'Negotiation at Shows', category: 'buying', level: 'Intermediate', readTime: 10, tags: ['negotiation', 'shows'], summary: 'Tactics for negotiating fair deals in person.', Component: NegotiationGuideShowsPage },
  { key: 'scam-prevention', title: 'Scam Prevention', category: 'buying', level: 'Beginner', readTime: 10, tags: ['safety', 'scams'], summary: 'Spot and avoid common scams when buying and selling.', Component: ScamPreventionPage },
  // ── Selling & Flipping ──
  { key: 'where-to-sell', title: 'Where to Sell Your Cards', category: 'selling', level: 'Beginner', readTime: 12, tags: ['selling', 'platforms', 'fees', 'marketplaces'], summary: 'Compare eBay, Whatnot, Fanatics, Goldin, COMC and more by fees, audience, and best use.', Component: WhereToSellGuide },
  { key: 'sell-on-ebay', title: 'Sell on eBay to Make Money', category: 'selling', level: 'Beginner', readTime: 14, tags: ['selling', 'ebay', 'fees', 'shipping'], summary: 'A step-by-step eBay selling workflow, fee math, and shipping — tied into the eBay Manager.', Component: SellOnEbayGuide },
  { key: 'monetization-track', title: 'Monetization: Side-Hustle → Full-Time', category: 'selling', level: 'Intermediate', readTime: 16, tags: ['monetization', 'business', 'flipping', 'scaling'], summary: 'A realistic progression from extra cash to a full-time card business.', Component: MonetizationTrack },
  { key: 'flipping-hub', title: 'Flipping Hub', category: 'selling', level: 'Intermediate', readTime: 20, tags: ['flipping', 'selling'], summary: 'The core playbook for flipping cards profitably.', Component: FlippingHubPage },
  { key: 'roi-calculator', title: 'ROI Calculator', category: 'selling', level: 'Intermediate', readTime: 5, tags: ['flipping', 'tools', 'roi'], summary: 'Estimate profit and ROI on a flip.', Component: ROICalculatorPage },
  { key: 'timing-guide', title: 'Timing the Market', category: 'selling', level: 'Intermediate', readTime: 10, tags: ['timing', 'selling'], summary: 'When to buy and sell for the best returns.', Component: TimingGuidePage },
  { key: 'raw-to-graded', title: 'Raw-to-Graded Strategy', category: 'selling', level: 'Intermediate', readTime: 12, tags: ['grading', 'flipping'], summary: 'Decide which raw cards are worth grading for profit.', Component: RawToGradedStrategyPage },
  { key: 'selling-strategy', title: 'Selling Strategy', category: 'selling', level: 'Intermediate', readTime: 12, tags: ['selling', 'strategy'], summary: 'Maximize sale price across platforms and formats.', Component: SellingStrategyPage },
  { key: 'profit-case-studies', title: 'Profit Case Studies', category: 'selling', level: 'Intermediate', readTime: 12, tags: ['case-studies', 'flipping'], summary: 'Real-world examples of profitable flips broken down.', Component: ProfitCaseStudiesPage },
  { key: 'investment-goals', title: 'Investment Goals', category: 'selling', level: 'Expert', readTime: 10, tags: ['investing', 'goals'], summary: 'Set and track investment goals for your collection.', Component: InvestmentGoalsPage },
  { key: 'photo-guide', title: 'Photographing Cards', category: 'selling', level: 'Beginner', readTime: 8, tags: ['photos', 'selling'], summary: 'Take listing photos that sell.', Component: PhotoGuidePage },
  { key: 'taxes', title: 'Taxes & Recordkeeping', category: 'selling', level: 'Intermediate', readTime: 12, tags: ['taxes', 'records'], summary: 'Track sales, cost basis, and stay compliant at tax time.', Component: TaxesRecordkeepingPage },
  // ── Care & Storage ──
  { key: 'care-storage', title: 'Care & Storage', category: 'care', level: 'Beginner', readTime: 16, tags: ['storage', 'care', 'shipping', 'defects'], summary: 'Protect, store, and ship your cards — plus an imperfections reference.', Component: CareStorageHub },
  // ── Reference ──
  { key: 'hobby-news', title: 'Hobby News', category: 'reference', level: 'All', readTime: null, tags: ['news', 'industry', 'updates', 'manufacturers'], summary: 'The latest manufacturer and industry news across the hobby, updated regularly.', Component: HobbyNewsGuide },
  { key: 'research-tools', title: 'Research Tools & Sites', category: 'reference', level: 'All', readTime: 8, tags: ['research', 'pricing', 'tools', 'directory'], summary: 'A directory of external price/research tools and how each pairs with CardSparky.', Component: ResearchToolsGuide },
  { key: 'glossary', title: 'Card Glossary', category: 'reference', level: 'All', readTime: null, tags: ['glossary', 'reference', 'grading', 'selling'], summary: 'A single searchable glossary of sports-card and buy/sell terms.', Component: GlossaryHub },
  { key: 'newsletter', title: 'Newsletter', category: 'reference', level: 'All', readTime: null, tags: ['newsletter', 'updates'], summary: 'Subscribe for hobby news and CardSparky updates.', Component: NewsletterPage },
]

// ── Helpers ───────────────────────────────────────────────────────────────
export function getSections() { return SECTIONS }
export function getSection(key) { return SECTIONS.find(s => s.key === key) || null }
export function getByCategory(categoryKey) { return SECTIONS.filter(s => s.category === categoryKey) }
export function getByTag(tag) { return SECTIONS.filter(s => (s.tags || []).includes(tag)) }
export function getByLevel(level) { return SECTIONS.filter(s => s.level === level) }
export function getRelated(key, limit = 4) {
  const s = getSection(key)
  if (!s) return []
  return SECTIONS
    .filter(x => x.key !== key && (x.category === s.category || (x.tags || []).some(t => (s.tags || []).includes(t))))
    .slice(0, limit)
}
export function getCategoriesWithSections() {
  return CATEGORIES
    .map(c => ({ ...c, sections: getByCategory(c.key) }))
    .filter(c => c.sections.length > 0)
}
export function getAllTags() {
  return [...new Set(SECTIONS.flatMap(s => s.tags || []))].sort()
}
export function searchSections(query) {
  const q = (query || '').trim().toLowerCase()
  if (!q) return []
  return SECTIONS.filter(s =>
    s.title.toLowerCase().includes(q) ||
    (s.summary || '').toLowerCase().includes(q) ||
    (s.tags || []).some(t => t.toLowerCase().includes(q))
  )
}
// Navigate the Learn Hub shell to a section (shell listens for popstate)
export function navigateToSection(key) {
  const url = new URL(window.location)
  url.searchParams.set('tab', 'learn')
  if (key) url.searchParams.set('section', key)
  else url.searchParams.delete('section')
  window.history.pushState({}, '', url.toString())
  window.dispatchEvent(new PopStateEvent('popstate'))
}
