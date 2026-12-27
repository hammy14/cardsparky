// Sports (CardSparky) widget registry — maps CMS {{widget: key}} placeholders to
// the real CardSparky interactive tools, so CMS-authored articles keep the live
// widgets wired. Keys not mapped here render a visible "not available" placeholder
// (pre-publish lint flags them). TCG-only widgets intentionally aren't here.
import ROICalculatorPage from '../../pages/ROICalculatorPage'
import PricingTutorialPage from '../../pages/PricingTutorialPage'
import ToolsDealFinder from '../../pages/tools/ToolsDealFinder'

export const sportsWidgets = {
  'grading-roi': ROICalculatorPage,
  'price-calculator': PricingTutorialPage,
  'deal-finder': ToolsDealFinder,
}

export default sportsWidgets
