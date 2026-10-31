import { useState } from 'react';
import './ShippingSuppliesPage.css';

export default function ShippingSuppliesPage() {
  const [selectedCategory, setSelectedCategory] = useState('basics');

  const supplies = {
    basics: {
      title: 'Basic Shipping Supplies',
      items: [
        { name: 'Penny Sleeves', cost: '$0.01-0.02', description: 'Thin plastic sleeves for individual cards', essential: true },
        { name: 'Top Loaders', cost: '$0.10-0.20', description: 'Rigid plastic holders for protection', essential: true },
        { name: 'Team Bags', cost: '$0.02-0.05', description: 'Resealable bags for multiple cards', essential: true },
        { name: 'Bubble Mailers', cost: '$0.50-1.00', description: 'Padded envelopes for shipping', essential: true },
        { name: 'Cardboard Boxes', cost: '$0.50-2.00', description: 'Boxes for larger shipments', essential: false },
        { name: 'Packing Tape', cost: '$0.05-0.10', description: 'Secure boxes during shipping', essential: true },
      ],
    },
    premium: {
      title: 'Premium Protection',
      items: [
        { name: 'One-Touch Holders', cost: '$0.30-0.50', description: 'Premium rigid holders for high-value cards', essential: false },
        { name: 'Magnetic Closures', cost: '$0.50-1.00', description: 'Secure closure for premium holders', essential: false },
        { name: 'Foam Inserts', cost: '$0.20-0.50', description: 'Extra padding for fragile cards', essential: false },
        { name: 'Tissue Paper', cost: '$0.05-0.10', description: 'Wrapping for extra protection', essential: false },
        { name: 'Stickers/Labels', cost: '$0.10-0.25', description: 'Branding and handling labels', essential: false },
      ],
    },
    carriers: {
      title: 'Shipping Carriers',
      items: [
        { name: 'USPS First Class', cost: '$3-5', description: 'Standard shipping for small packages', essential: true },
        { name: 'USPS Priority', cost: '$8-15', description: 'Faster delivery with tracking', essential: false },
        { name: 'UPS Ground', cost: '$5-12', description: 'Good for heavier packages', essential: false },
        { name: 'FedEx Ground', cost: '$5-12', description: 'Alternative carrier option', essential: false },
        { name: 'Insurance', cost: '$1-5', description: 'Protect high-value shipments', essential: false },
      ],
    },
  };

  const packingTips = [
    'Use penny sleeves + top loaders for all cards',
    'Wrap in team bag for extra protection',
    'Add padding around the card holder',
    'Use bubble mailers for standard shipments',
    'Consider insurance for cards over $100',
    'Always use tracking',
    'Take photos before shipping',
    'Include tracking info in message',
  ];

  const costComparison = [
    { scenario: 'Single Common Card', supplies: '$0.15', shipping: '$3.50', total: '$3.65' },
    { scenario: 'Single Graded Card', supplies: '$0.50', shipping: '$5.00', total: '$5.50' },
    { scenario: 'Lot of 10 Cards', supplies: '$1.50', shipping: '$8.00', total: '$9.50' },
    { scenario: 'High-Value Card', supplies: '$2.00', shipping: '$15.00', total: '$17.00' },
  ];

  return (
    <div className="shipping-supplies-page">
      <div className="page-header">
        <h1>📦 Shipping Supplies Guide</h1>
        <p>Complete guide to shipping supplies, costs, and best practices</p>
      </div>

      <div className="category-tabs">
        {Object.entries(supplies).map(([key, category]) => (
          <button
            key={key}
            className={`tab ${selectedCategory === key ? 'active' : ''}`}
            onClick={() => setSelectedCategory(key)}
          >
            {category.title}
          </button>
        ))}
      </div>

      <div className="supplies-section">
        <h2>{supplies[selectedCategory].title}</h2>
        <div className="supplies-grid">
          {supplies[selectedCategory].items.map((item, idx) => (
            <div key={idx} className="supply-card">
              <div className="supply-header">
                <h3>{item.name}</h3>
                {item.essential && <span className="essential-badge">Essential</span>}
              </div>
              <p className="cost">{item.cost}</p>
              <p className="description">{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="packing-guide">
        <h3>📋 Packing Checklist</h3>
        <div className="checklist">
          {packingTips.map((tip, idx) => (
            <div key={idx} className="checklist-item">
              <input type="checkbox" id={`tip-${idx}`} />
              <label htmlFor={`tip-${idx}`}>{tip}</label>
            </div>
          ))}
        </div>
      </div>

      <div className="cost-comparison">
        <h3>💰 Cost Comparison by Scenario</h3>
        <div className="comparison-table">
          <table>
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Supplies</th>
                <th>Shipping</th>
                <th>Total Cost</th>
              </tr>
            </thead>
            <tbody>
              {costComparison.map((row, idx) => (
                <tr key={idx}>
                  <td>{row.scenario}</td>
                  <td>{row.supplies}</td>
                  <td>{row.shipping}</td>
                  <td className="total">{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="tips-section">
        <h3>💡 Money-Saving Tips</h3>
        <div className="tips-grid">
          <div className="tip-card">
            <h4>Buy in Bulk</h4>
            <p>Purchase supplies in bulk from Amazon or eBay to reduce per-unit costs significantly.</p>
          </div>

          <div className="tip-card">
            <h4>Compare Carriers</h4>
            <p>Use USPS for small packages, UPS/FedEx for heavier items. Compare rates before shipping.</p>
          </div>

          <div className="tip-card">
            <h4>Negotiate Rates</h4>
            <p>High-volume sellers can negotiate better rates with carriers. Ask about commercial accounts.</p>
          </div>

          <div className="tip-card">
            <h4>Reuse Materials</h4>
            <p>Reuse boxes and packing materials when possible to reduce costs.</p>
          </div>

          <div className="tip-card">
            <h4>Insurance Strategy</h4>
            <p>Only insure high-value cards. For low-value cards, self-insure by pricing accordingly.</p>
          </div>

          <div className="tip-card">
            <h4>Flat Rate Options</h4>
            <p>USPS flat-rate boxes can be cheaper for heavier items. Calculate before choosing.</p>
          </div>
        </div>
      </div>

      <div className="supplier-links">
        <h3>🛒 Recommended Suppliers</h3>
        <div className="suppliers-grid">
          <div className="supplier-card">
            <h4>Amazon</h4>
            <p>Wide selection of supplies with bulk discounts and Prime shipping.</p>
          </div>

          <div className="supplier-card">
            <h4>eBay</h4>
            <p>Competitive prices on supplies, especially from bulk sellers.</p>
          </div>

          <div className="supplier-card">
            <h4>Local Packaging Stores</h4>
            <p>UPS Store, FedEx Office for immediate needs and personalized service.</p>
          </div>

          <div className="supplier-card">
            <h4>Specialty Card Shops</h4>
            <p>Local card shops often have supplies and may offer bulk discounts.</p>
          </div>
        </div>
      </div>

      <div className="action-buttons">
        <button className="btn btn-primary">📥 Download Supply Checklist</button>
        <button className="btn btn-secondary">💾 Save Guide</button>
      </div>
    </div>
  );
}
