import { useState } from 'react';
import './ProfitCaseStudiesPage.css';

export default function ProfitCaseStudiesPage() {
  const [selectedStudy, setSelectedStudy] = useState(0);

  const caseStudies = [
    {
      title: 'Successful Flip: Rookie Card',
      sport: 'Baseball',
      card: '2023 Topps Chrome Rookie',
      buyPrice: 25,
      buyDate: 'Pre-season',
      sellPrice: 60,
      sellDate: 'After great rookie season',
      fees: 10,
      shipping: 3,
      grading: 0,
      totalCost: 38,
      profit: 22,
      roi: '58%',
      timeframe: '6 months',
      lessons: [
        'Bought before hype',
        'Sold after player proved himself',
        'Avoided grading costs',
        'Timed the market well'
      ],
      keyFactors: 'Player performance, market timing, patience'
    },
    {
      title: 'Break-Even Flip',
      sport: 'Basketball',
      card: '2022 Panini Prizm',
      buyPrice: 40,
      buyDate: 'Mid-season',
      sellPrice: 50,
      sellDate: '2 weeks later',
      fees: 8,
      shipping: 3,
      grading: 0,
      totalCost: 51,
      profit: -1,
      roi: '-2%',
      timeframe: '2 weeks',
      lessons: [
        'Bought at wrong time',
        'Didn\'t wait for hype',
        'Fees ate into profit',
        'Should have held longer'
      ],
      keyFactors: 'Timing, patience, fee management'
    },
    {
      title: 'Loss: Hype Crash',
      sport: 'Football',
      card: '2023 Panini Score Rookie',
      buyPrice: 80,
      buyDate: 'Peak hype',
      sellPrice: 35,
      sellDate: '3 weeks later',
      fees: 6,
      shipping: 3,
      grading: 0,
      totalCost: 89,
      profit: -54,
      roi: '-61%',
      timeframe: '3 weeks',
      lessons: [
        'Bought at peak hype',
        'Player underperformed',
        'Didn\'t sell quickly enough',
        'Emotional decision'
      ],
      keyFactors: 'Hype cycle, player performance, timing'
    },
    {
      title: 'Successful Grading Flip',
      sport: 'Baseball',
      card: '1989 Topps Griffey Jr.',
      buyPrice: 150,
      buyDate: 'Off-season',
      sellPrice: 350,
      sellDate: 'After grading',
      fees: 45,
      shipping: 5,
      grading: 50,
      totalCost: 250,
      profit: 100,
      roi: '40%',
      timeframe: '8 weeks',
      lessons: [
        'Grading justified for vintage',
        'Card was in excellent condition',
        'Vintage cards benefit from grading',
        'Patience paid off'
      ],
      keyFactors: 'Card quality, vintage premium, grading value'
    },
    {
      title: 'Bulk Lot Flip',
      sport: 'Mixed',
      card: '100 card lot',
      buyPrice: 200,
      buyDate: 'Estate sale',
      sellPrice: 400,
      sellDate: 'Sold individually',
      fees: 60,
      shipping: 20,
      grading: 0,
      totalCost: 280,
      profit: 120,
      roi: '43%',
      timeframe: '4 weeks',
      lessons: [
        'Bulk lots can be profitable',
        'Sorting and listing takes time',
        'Selling individually better than bulk',
        'Found hidden gems'
      ],
      keyFactors: 'Sourcing, sorting, individual sales'
    },
    {
      title: 'Arbitrage Flip',
      sport: 'Basketball',
      card: '2021 Prizm Luka',
      buyPrice: 45,
      buyDate: 'Facebook group',
      sellPrice: 75,
      sellDate: 'eBay auction',
      fees: 12,
      shipping: 4,
      grading: 0,
      totalCost: 61,
      profit: 14,
      roi: '23%',
      timeframe: '1 week',
      lessons: [
        'Price differences across platforms',
        'Quick turnaround possible',
        'Fees still significant',
        'Requires market knowledge'
      ],
      keyFactors: 'Platform differences, quick execution'
    }
  ];

  const study = caseStudies[selectedStudy];

  return (
    <div className="profit-case-studies">
      <div className="guide-header">
        <h1>Profit Examples & Case Studies</h1>
        <p>Learn from real flipping scenarios - wins, losses, and lessons</p>
      </div>

      <div className="study-selector">
        <h2>Select a Case Study</h2>
        <div className="selector-buttons">
          {caseStudies.map((cs, idx) => (
            <button
              key={idx}
              className={`selector-btn ${selectedStudy === idx ? 'active' : ''}`}
              onClick={() => setSelectedStudy(idx)}
            >
              {cs.title}
            </button>
          ))}
        </div>
      </div>

      <div className="study-detail">
        <div className="study-header">
          <h2>{study.title}</h2>
          <div className="study-meta">
            <span className="sport">{study.sport}</span>
            <span className="card">{study.card}</span>
          </div>
        </div>

        <div className="study-grid">
          <div className="study-section">
            <h3>Transaction Details</h3>
            <div className="detail-item">
              <span className="label">Buy Price:</span>
              <span className="value">${study.buyPrice}</span>
              <span className="date">{study.buyDate}</span>
            </div>
            <div className="detail-item">
              <span className="label">Sell Price:</span>
              <span className="value">${study.sellPrice}</span>
              <span className="date">{study.sellDate}</span>
            </div>
          </div>

          <div className="study-section">
            <h3>Costs Breakdown</h3>
            <div className="cost-item">
              <span>Buy Price:</span>
              <span>${study.buyPrice}</span>
            </div>
            <div className="cost-item">
              <span>Platform Fees:</span>
              <span>${study.fees}</span>
            </div>
            <div className="cost-item">
              <span>Shipping:</span>
              <span>${study.shipping}</span>
            </div>
            {study.grading > 0 && (
              <div className="cost-item">
                <span>Grading:</span>
                <span>${study.grading}</span>
              </div>
            )}
            <div className="cost-item total">
              <span>Total Cost:</span>
              <span>${study.totalCost}</span>
            </div>
          </div>

          <div className={`study-section profit ${study.profit >= 0 ? 'positive' : 'negative'}`}>
            <h3>Results</h3>
            <div className="result-item">
              <span className="label">Profit:</span>
              <span className="value">${study.profit}</span>
            </div>
            <div className="result-item">
              <span className="label">ROI:</span>
              <span className="value">{study.roi}</span>
            </div>
            <div className="result-item">
              <span className="label">Timeframe:</span>
              <span className="value">{study.timeframe}</span>
            </div>
          </div>
        </div>

        <div className="study-analysis">
          <div className="analysis-section">
            <h3>Key Lessons</h3>
            <ul>
              {study.lessons.map((lesson, idx) => (
                <li key={idx}>{lesson}</li>
              ))}
            </ul>
          </div>

          <div className="analysis-section">
            <h3>Key Success Factors</h3>
            <p>{study.keyFactors}</p>
          </div>
        </div>
      </div>

      <div className="patterns-section">
        <h2>Patterns Across Case Studies</h2>
        <div className="patterns-grid">
          <div className="pattern">
            <h3>✅ Successful Flips</h3>
            <ul>
              <li>Bought before hype</li>
              <li>Sold at peak demand</li>
              <li>Accounted for all costs</li>
              <li>Patient with timing</li>
              <li>Realistic expectations</li>
            </ul>
          </div>

          <div className="pattern">
            <h3>❌ Failed Flips</h3>
            <ul>
              <li>Bought at peak hype</li>
              <li>Didn't account for fees</li>
              <li>Emotional decisions</li>
              <li>Poor timing</li>
              <li>Unrealistic expectations</li>
            </ul>
          </div>

          <div className="pattern">
            <h3>💡 Key Takeaways</h3>
            <ul>
              <li>Timing is everything</li>
              <li>Account for all costs</li>
              <li>Be patient</li>
              <li>Avoid peak hype</li>
              <li>Track your results</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="roi-ranges">
        <h2>Realistic ROI Ranges</h2>
        <div className="roi-grid">
          <div className="roi-card">
            <h3>Excellent Flip</h3>
            <p className="roi-value">50%+ ROI</p>
            <p>Rare, requires perfect timing</p>
          </div>
          <div className="roi-card">
            <h3>Good Flip</h3>
            <p className="roi-value">30-50% ROI</p>
            <p>Realistic target for skilled flippers</p>
          </div>
          <div className="roi-card">
            <h3>Average Flip</h3>
            <p className="roi-value">10-30% ROI</p>
            <p>Common for most flips</p>
          </div>
          <div className="roi-card">
            <h3>Break-Even</h3>
            <p className="roi-value">0-10% ROI</p>
            <p>Happens to everyone</p>
          </div>
          <div className="roi-card">
            <h3>Loss</h3>
            <p className="roi-value">-50% to 0% ROI</p>
            <p>Learning opportunity</p>
          </div>
        </div>
      </div>

      <div className="success-tips">
        <h2>Tips for Success</h2>
        <div className="tips-grid">
          <div className="tip">
            <strong>1. Start Small</strong>
            <p>Begin with low-value cards to learn the process</p>
          </div>
          <div className="tip">
            <strong>2. Track Everything</strong>
            <p>Keep detailed records of all flips</p>
          </div>
          <div className="tip">
            <strong>3. Learn from Losses</strong>
            <p>Analyze what went wrong and improve</p>
          </div>
          <div className="tip">
            <strong>4. Be Patient</strong>
            <p>Wait for the right opportunity</p>
          </div>
          <div className="tip">
            <strong>5. Avoid Hype</strong>
            <p>Don't buy at peak hype</p>
          </div>
          <div className="tip">
            <strong>6. Diversify</strong>
            <p>Don't put all money into one card</p>
          </div>
        </div>
      </div>
    </div>
  );
}
