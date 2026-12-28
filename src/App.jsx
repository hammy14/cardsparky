import { useState, useEffect } from 'react';
import { track } from './utils/track';
import { ToastProvider } from './components/Toast';
import MainLayout from './components/MainLayout';
import CardSparkyLogo from './components/CardSparkyLogo';
import AnalysisPage from './pages/analysis/AnalysisPage';
import AllCardSummaryPage from './pages/mycards/AllCardSummary';
import PurchaseNameSummaryPage from './pages/mycards/PurchaseNameSummary';
import PlayerSummaryPage from './pages/mycards/PlayerSummary';
import IndividualCardsPage from './pages/mycards/IndividualCards';
import AddCardsPage from './pages/mycards/AddCards';
import ResearchPage from './pages/research/ResearchPage';
import SetExplorerPage from './pages/research/SetExplorerPage';
import HomePage from './pages/HomePage';
import EbayManagementPage from './pages/EbayManagementPage';
import ShoppingCart from './components/ShoppingCart';
import CheckoutFlow from './components/CheckoutFlow';
import MarketplacePage from './pages/MarketplacePage';
import ShippingLabelGenerator from './components/ShippingLabelGenerator';
import AdvancedSearchPage from './pages/AdvancedSearchPage';
import Wishlist from './components/Wishlist';
import LoginPage from './pages/LoginPage';
import PremiumPage from './pages/PremiumPage';
import PortfolioPage from './pages/PortfolioPage';
import NotificationsPage from './pages/NotificationsPage';
import ToolsPage from './pages/ToolsPage';
import { LearnHubShell } from './components/LearnHub';
import CommunityForumPage from './pages/CommunityForumPage';
import { LiveChatWidget } from './components/LiveChat';
import { AuthProvider, useAuth, ALL_TABS, getVisibleTabKeys, getNavAreas } from './context/AuthContext';
import { CollectionValueChip, AlertsBell, AccountMenu, GlobalSearch, DashboardHero, OnboardingChecklist } from './components/shell/Shell';

const MY_CARDS_SUBS = [
  { key: 'all-summary',        label: 'All Card Summary',      component: AllCardSummaryPage },
  { key: 'purchase-summary',   label: 'Purchase Name',         component: PurchaseNameSummaryPage },
  { key: 'player-summary',     label: 'Player Summary',        component: PlayerSummaryPage },
  { key: 'add-cards',          label: 'Add Cards',             component: AddCardsPage },
  { key: 'individual-cards',   label: 'Individual Cards',      component: IndividualCardsPage },
];



function MyCardsSection() {
  const [activeSub, setActiveSub] = useState('all-summary');
  const [selectedSport, setSelectedSport] = useState('');
  const ActivePage = MY_CARDS_SUBS.find(s => s.key === activeSub)?.component;
  const activeLabel = MY_CARDS_SUBS.find(s => s.key === activeSub)?.label;

  const handleSelectSport = (sport) => {
    setSelectedSport(sport);
    setActiveSub('individual-cards');
  };

  return (
    <>
      <nav className="sub-tabs" style={{ marginBottom: 'var(--sp-6)' }}>
        {MY_CARDS_SUBS.map(s => (
          <button key={s.key} className={`sub-tab ${activeSub === s.key ? 'sub-tab-active' : ''}`} onClick={() => setActiveSub(s.key)}>
            {s.label}
          </button>
        ))}
      </nav>
      {activeSub === 'all-summary' && <AllCardSummaryPage onSelectSport={handleSelectSport} />}
      {activeSub === 'purchase-summary' && <PurchaseNameSummaryPage />}
      {activeSub === 'player-summary' && <PlayerSummaryPage />}
      {activeSub === 'add-cards' && <AddCardsPage />}
      {activeSub === 'individual-cards' && <IndividualCardsPage selectedSport={selectedSport} />}
    </>
  );
}

function LearnHubSection() {
  return <LearnHubShell />;
}

function AppContent() {
  const { currentUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState(() => {
    // Read tab from URL on initial load
    const url = new URL(window.location)
    return url.searchParams.get('tab') || 'home'
  });
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);

  // Update URL when tab changes, and fire an SPA page_view so GTM/GA4 can count
  // tab navigations (GTM's built-in pageview only fires on the initial load).
  useEffect(() => {
    const url = new URL(window.location)
    if (activeTab === 'home') {
      url.searchParams.delete('tab')
    } else {
      url.searchParams.set('tab', activeTab)
    }
    window.history.replaceState({}, '', url.toString())
    track('page_view', {
      page_location: url.toString(),
      page_path: url.pathname + url.search,
      page_title: document.title,
      tab: activeTab,
    })
  }, [activeTab])

  // Allow any component (e.g. Learn Hub guides) to navigate to a top-level tab
  useEffect(() => {
    const handler = e => { if (e.detail) setActiveTab(e.detail) }
    window.addEventListener('cs-navigate-tab', handler)
    return () => window.removeEventListener('cs-navigate-tab', handler)
  }, [])

  if (!currentUser) return <LoginPage />;

  const allowedKeys = getVisibleTabKeys(currentUser);
  const navAreas = getNavAreas(currentUser);
  const owner = currentUser.owner ?? currentUser.name ?? '';

  if (!allowedKeys.includes(activeTab)) setActiveTab('home');

  return (
    <MainLayout
      navAreas={navAreas}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      topbarLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <CardSparkyLogo size={30} />
          <h2>CardSparky</h2>
          <GlobalSearch owner={owner} onNavigate={setActiveTab} />
        </div>
      }
      topbarRight={
        <>
          <CollectionValueChip owner={owner} onNavigate={setActiveTab} />
          <AlertsBell owner={owner} onNavigate={setActiveTab} />
          <AccountMenu user={currentUser} dark={dark} onToggleTheme={() => setDark(d => !d)} onNavigate={setActiveTab} onSignOut={logout} />
        </>
      }
      footer={<span>CardSparky · {new Date().getFullYear()}</span>}
    >
      {activeTab === 'home'     && <div key="home"     className="page-transition"><DashboardHero owner={owner} onNavigate={setActiveTab} /><OnboardingChecklist owner={owner} onNavigate={setActiveTab} /><HomePage onNavigateToSport={() => setActiveTab(currentUser.role === 'admin' ? 'research' : 'setexplorer')} onNavigateToTab={setActiveTab} /></div>}
      {activeTab === 'learn'     && <div key="learn"    className="page-transition"><LearnHubSection /></div>}
      {activeTab === 'setexplorer' && <div key="setexplorer" className="page-transition"><SetExplorerPage onNavigateToTab={setActiveTab} /></div>}
      {activeTab === 'research'  && <div key="research"  className="page-transition"><ResearchPage /></div>}
      {activeTab === 'mycards'   && <div key="mycards"   className="page-transition"><MyCardsSection /></div>}
      {activeTab === 'ebay'      && <div key="ebay"      className="page-transition"><EbayManagementPage /></div>}
      {activeTab === 'data'      && <div key="data"      className="page-transition"><AnalysisPage /></div>}
      {activeTab === 'marketplace' && <div key="marketplace" className="page-transition"><MarketplacePage onNavigateToTab={setActiveTab} /></div>}
      {activeTab === 'cart'      && <div key="cart"      className="page-transition"><ShoppingCart onNavigateToTab={setActiveTab} /></div>}
      {activeTab === 'checkout'  && <div key="checkout"  className="page-transition"><CheckoutFlow /></div>}
      {activeTab === 'shipping'  && <div key="shipping"  className="page-transition"><ShippingLabelGenerator /></div>}
      {activeTab === 'search'    && <div key="search"    className="page-transition"><AdvancedSearchPage onNavigateToTab={setActiveTab} /></div>}
      {activeTab === 'wishlist'  && <div key="wishlist"  className="page-transition"><Wishlist /></div>}
      {activeTab === 'notifications' && <div key="notifications" className="page-transition"><NotificationsPage owner={owner} onNavigateToTab={setActiveTab} /></div>}
      {activeTab === 'premium'   && <div key="premium"   className="page-transition"><PremiumPage /></div>}
      {activeTab === 'portfolio' && <div key="portfolio" className="page-transition"><PortfolioPage onNavigateToTab={setActiveTab} /></div>}
      {activeTab === 'community' && <div key="community" className="page-transition"><CommunityForumPage /></div>}
      {activeTab === 'tools'     && <div key="tools"     className="page-transition"><ToolsPage onNavigateToTab={setActiveTab} /></div>}

      <LiveChatWidget />
    </MainLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </AuthProvider>
  );
}
