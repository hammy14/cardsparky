import { useState } from 'react';
import './ROICalculatorPage.css';

export default function ROICalculatorPage() {
  const [buyPrice, setBuyPrice] = useState(50);
  const [gradingCost, setGradingCost] = useState(0);
  const [platformFee, setPlatformFee] = useState(12.9);
  const [shippingCost, setShippingCost] = useState(3);
  const [taxes, setTaxes] = useState(0);
  const [sellPrice, setSellPrice] = useState(100);
  const [scenarios, setScenarios] = useState([]);

  const calculateROI = () => {
    const totalCost = buyPrice + gradingCost + shippingCost + taxes;
    const platformFeeAmount = (sellPrice * platformFee) / 100;
    const totalExpenses = totalCost + platformFeeAmount;
    const profit = sellPrice - totalExpenses;
    const roi = ((profit / totalCost) * 100).toFixed(2);
    const profitMargin = ((profit / sellPrice) * 100).toFixed(2);

    return {
      buyPrice: buyPrice.toFixed(2),
      gradingCost: gradingCost.toFixed(2),
      platformFee: platformFeeAmount.toFixed(2),
      shippingCost: shippingCost.toFixed(2),
      taxes: taxes.toFixed(2),
      totalCost: totalCost.toFixed(2),
      sellPrice: sellPrice.toFixed(2),
      profit: profit.toFixed(2),
      roi: roi,
      profitMargin: profitMargin
    };
  };

  const addScenario = () => {
    const result = calculateROI();
    setScenarios([...scenarios, { ...result, id: Date.now() }]);
  };

  const removeScenario = (id) => {
    setScenarios(scenarios.filter(s => s.id !== id));
  };

  const result = calculateROI();

  const presets = [
    { name: 'eBay Auction', platformFee: 12.9, shippingCost: 3 },
    { name: 'Facebook Sale', platformFee: 2.2, shippingCost: 3 },
    { name: 'Card Show', platformFee: 0, shippingCost: 0 },
    { name: 'COMC', platformFee: 10, shippingCost: 2 }
  ];

  return (
    <div className="roi-calculator">
      <div className="guide-header">
        <h1>ROI Calculator</h1>
        <p>Calculate profit and ROI for your card flips</p>
      </div>

      <div className="calculator-container">
        <div className="input-section">
          <h2>Enter Card Details</h2>

          <div className="input-group">
            <label>Buy Price ($)</label>
            <input
              type="number"
              value={buyPrice}
              onChange={(e) => setBuyPrice(parseFloat(e.target.value) || 0)}
              min="0"
              step="0.01"
            />
          </div>

          <div className="input-group">
            <label>Grading Cost ($)</label>
            <input
              type="number"
              value={gradingCost}
              onChange={(e) => setGradingCost(parseFloat(e.target.value) || 0)}
              min="0"
              step="0.01"
            />
          </div>

          <div className="input-group">
            <label>Platform Fee (%)</label>
            <input
              type="number"
              value={platformFee}
              onChange={(e) => setPlatformFee(parseFloat(e.target.value) || 0)}
              min="0"
              step="0.1"
            />
            <div className="presets">
              {presets.map((preset, idx) => (
                <button
                  key={idx}
                  className="preset-btn"
                  onClick={() => setPlatformFee(preset.platformFee)}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="input-group">
            <label>Shipping Cost ($)</label>
            <input
              type="number"
              value={shippingCost}
              onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
              min="0"
              step="0.01"
            />
          </div>

          <div className="input-group">
            <label>Taxes ($)</label>
            <input
              type="number"
              value={taxes}
              onChange={(e) => setTaxes(parseFloat(e.target.value) || 0)}
              min="0"
              step="0.01"
            />
          </div>

          <div className="input-group">
            <label>Sell Price ($)</label>
            <input
              type="number"
              value={sellPrice}
              onChange={(e) => setSellPrice(parseFloat(e.target.value) || 0)}
              min="0"
              step="0.01"
            />
          </div>
        </div>

        <div className="results-section">
          <h2>Results</h2>

          <div className="results-grid">
            <div className="result-item">
              <span className="label">Buy Price</span>
              <span className="value">${result.buyPrice}</span>
            </div>
            <div className="result-item">
              <span className="label">Grading Cost</span>
              <span className="value">${result.gradingCost}</span>
            </div>
            <div className="result-item">
              <span className="label">Platform Fee</span>
              <span className="value">${result.platformFee}</span>
            </div>
            <div className="result-item">
              <span className="label">Shipping Cost</span>
              <span className="value">${result.shippingCost}</span>
            </div>
            <div className="result-item">
              <span className="label">Taxes</span>
              <span className="value">${result.taxes}</span>
            </div>
            <div className="result-item total">
              <span className="label">Total Cost</span>
              <span className="value">${result.totalCost}</span>
            </div>
          </div>

          <div className="sell-section">
            <div className="result-item">
              <span className="label">Sell Price</span>
              <span className="value">${result.sellPrice}</span>
            </div>
          </div>

          <div className={`profit-section ${result.profit >= 0 ? 'positive' : 'negative'}`}>
            <div className="result-item">
              <span className="label">Profit</span>
              <span className="value">${result.profit}</span>
            </div>
            <div className="result-item">
              <span className="label">ROI</span>
              <span className="value">{result.roi}%</span>
            </div>
            <div className="result-item">
              <span className="label">Profit Margin</span>
              <span className="value">{result.profitMargin}%</span>
            </div>
          </div>

          <button className="btn-add-scenario" onClick={addScenario}>
            Save Scenario
          </button>
        </div>
      </div>

      {scenarios.length > 0 && (
        <div className="scenarios-section">
          <h2>Saved Scenarios</h2>
          <div className="scenarios-grid">
            {scenarios.map((scenario) => (
              <div key={scenario.id} className="scenario-card">
                <div className="scenario-header">
                  <h3>Scenario</h3>
                  <button
                    className="btn-remove"
                    onClick={() => removeScenario(scenario.id)}
                  >
                    ✕
                  </button>
                </div>

                <div className="scenario-details">
                  <div className="detail-row">
                    <span>Buy: ${scenario.buyPrice}</span>
                    <span>Sell: ${scenario.sellPrice}</span>
                  </div>
                  <div className="detail-row">
                    <span>Total Cost: ${scenario.totalCost}</span>
                    <span className={scenario.profit >= 0 ? 'positive' : 'negative'}>
                      Profit: ${scenario.profit}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className={scenario.profit >= 0 ? 'positive' : 'negative'}>
                      ROI: {scenario.roi}%
                    </span>
                    <span>Margin: {scenario.profitMargin}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="tips-section">
        <h2>💡 Calculator Tips</h2>
        <div className="tips-grid">
          <div className="tip">
            <strong>Break-Even Point</strong>
            <p>When profit is $0, you've covered all costs</p>
          </div>
          <div className="tip">
            <strong>Target ROI</strong>
            <p>Aim for 30-50% ROI on each flip</p>
          </div>
          <div className="tip">
            <strong>Profit Margin</strong>
            <p>Higher margin = more profit per sale</p>
          </div>
          <div className="tip">
            <strong>Save Scenarios</strong>
            <p>Compare different strategies side-by-side</p>
          </div>
        </div>
      </div>
    </div>
  );
}
