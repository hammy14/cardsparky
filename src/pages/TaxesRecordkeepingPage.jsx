import { useState } from 'react';
import './TaxesRecordkeepingPage.css';

export default function TaxesRecordkeepingPage() {
  const [expandedSection, setExpandedSection] = useState('basics');

  const sections = {
    basics: {
      title: 'Tax Basics for Card Collectors',
      icon: '📋',
      content: [
        {
          heading: 'Is Card Collecting Taxable?',
          text: 'Yes, if you\'re buying and selling cards for profit, it\'s considered a business activity and is taxable income.',
        },
        {
          heading: 'Hobby vs. Business',
          text: 'The IRS distinguishes between hobbies (personal) and businesses (profit-seeking). Businesses must report all income and can deduct expenses.',
        },
        {
          heading: 'When Does It Become a Business?',
          text: 'Generally, if you have a profit motive and engage in the activity regularly, it\'s considered a business. Selling 3+ years with profit is a strong indicator.',
        },
        {
          heading: 'Income Reporting',
          text: 'All profits from card sales must be reported on your tax return. Use Form 1040 Schedule C for self-employment income.',
        },
      ],
    },
    recordkeeping: {
      title: 'Essential Recordkeeping',
      icon: '📝',
      content: [
        {
          heading: 'Purchase Records',
          text: 'Keep receipts for all card purchases including date, seller, card details, and price paid. This establishes your cost basis.',
        },
        {
          heading: 'Sales Records',
          text: 'Document all sales with date, buyer, card details, sale price, and platform used. Keep screenshots or receipts from eBay, etc.',
        },
        {
          heading: 'Grading Records',
          text: 'Track grading costs separately. These are deductible business expenses. Keep grading company receipts and certificates.',
        },
        {
          heading: 'Shipping & Fees',
          text: 'Record all shipping costs, platform fees (eBay, PayPal), and other transaction costs. These reduce your taxable profit.',
        },
      ],
    },
    expenses: {
      title: 'Deductible Expenses',
      icon: '💰',
      content: [
        {
          heading: 'Grading Costs',
          text: 'PSA, BGS, SGC fees are fully deductible. These are direct costs of preparing cards for sale.',
        },
        {
          heading: 'Shipping & Packaging',
          text: 'Shipping costs, boxes, sleeves, and protective materials are deductible. Keep receipts for all supplies.',
        },
        {
          heading: 'Platform Fees',
          text: 'eBay, PayPal, and other marketplace fees reduce your taxable income. These are transaction costs.',
        },
        {
          heading: 'Storage & Insurance',
          text: 'Safe deposit boxes, storage units, and insurance for your collection are deductible business expenses.',
        },
        {
          heading: 'Education & Research',
          text: 'Books, courses, and subscriptions related to card collecting are deductible. This includes CardSparky premium features.',
        },
        {
          heading: 'Travel to Shows',
          text: 'Mileage, hotel, and meals while attending card shows for business purposes are deductible.',
        },
      ],
    },
    calculations: {
      title: 'Tax Calculation Examples',
      icon: '🧮',
      content: [
        {
          heading: 'Example 1: Simple Flip',
          text: 'Buy card for $100 → Sell for $200 → Taxable profit: $100 (before expenses)',
        },
        {
          heading: 'Example 2: With Grading',
          text: 'Buy raw card for $50 → Grade for $20 → Sell graded for $150 → Taxable profit: $80 ($150 - $50 - $20)',
        },
        {
          heading: 'Example 3: With All Expenses',
          text: 'Buy for $100 → Grade for $15 → Ship for $10 → Platform fees $15 → Sell for $200 → Taxable profit: $60 ($200 - $100 - $15 - $10 - $15)',
        },
        {
          heading: 'Example 4: Loss Scenario',
          text: 'Buy for $100 → Grade for $20 → Sell for $80 → Loss: $40 (can offset other income)',
        },
      ],
    },
    compliance: {
      title: 'IRS Compliance Checklist',
      icon: '✅',
      content: [
        {
          heading: 'Keep All Records',
          text: 'Maintain records for at least 3-7 years. The IRS can audit back 3 years, or 6 years if you underreport income by 25%+.',
        },
        {
          heading: 'Report All Income',
          text: 'Report every sale, even small ones. Platforms like eBay may issue 1099-K forms for high-volume sellers.',
        },
        {
          heading: 'Track Basis',
          text: 'Know your cost basis for each card. This is critical for calculating gains/losses accurately.',
        },
        {
          heading: 'Separate Business',
          text: 'Keep business finances separate from personal. Use a separate bank account and credit card if possible.',
        },
        {
          heading: 'Quarterly Estimates',
          text: 'If you expect to owe $1,000+ in taxes, make quarterly estimated tax payments to avoid penalties.',
        },
        {
          heading: 'Consult a Professional',
          text: 'Consider hiring a CPA or tax professional familiar with collectibles. The cost is deductible.',
        },
      ],
    },
  };

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <div className="taxes-recordkeeping-page">
      <div className="page-header">
        <h1>💼 Taxes & Recordkeeping Guide</h1>
        <p>Essential tax and recordkeeping information for card collectors and resellers</p>
      </div>

      <div className="warning-banner">
        <span className="warning-icon">⚠️</span>
        <div className="warning-content">
          <h3>Important Disclaimer</h3>
          <p>This guide is for informational purposes only and is not professional tax advice. Consult with a qualified tax professional or CPA for your specific situation.</p>
        </div>
      </div>

      <div className="sections-container">
        {Object.entries(sections).map(([key, section]) => (
          <div key={key} className="section-card">
            <div
              className="section-header"
              onClick={() => toggleSection(key)}
            >
              <div className="header-content">
                <span className="icon">{section.icon}</span>
                <h2>{section.title}</h2>
              </div>
              <span className="toggle-icon">
                {expandedSection === key ? '▼' : '▶'}
              </span>
            </div>

            {expandedSection === key && (
              <div className="section-content">
                <div className="content-list">
                  {section.content.map((item, idx) => (
                    <div key={idx} className="content-item">
                      <h4>{item.heading}</h4>
                      <p>{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="templates-section">
        <h3>📊 Recordkeeping Templates</h3>
        <div className="templates-grid">
          <div className="template-card">
            <h4>Purchase Log Template</h4>
            <p>Track all card purchases with date, seller, card details, and cost.</p>
            <button className="btn btn-secondary">Download Excel</button>
          </div>

          <div className="template-card">
            <h4>Sales Log Template</h4>
            <p>Record all sales with buyer, price, fees, and profit/loss.</p>
            <button className="btn btn-secondary">Download Excel</button>
          </div>

          <div className="template-card">
            <h4>Expense Tracker</h4>
            <p>Track grading, shipping, platform fees, and other deductible expenses.</p>
            <button className="btn btn-secondary">Download Excel</button>
          </div>

          <div className="template-card">
            <h4>Annual Summary</h4>
            <p>Summarize yearly income, expenses, and tax liability.</p>
            <button className="btn btn-secondary">Download Excel</button>
          </div>
        </div>
      </div>

      <div className="faq-section">
        <h3>❓ Common Tax Questions</h3>
        <div className="faq-list">
          <div className="faq-item">
            <h4>Do I need to report small sales?</h4>
            <p>Yes. All income is taxable, regardless of amount. However, if you have a loss, you can only deduct it if you're classified as a business.</p>
          </div>

          <div className="faq-item">
            <h4>What if I receive a 1099-K?</h4>
            <p>A 1099-K is issued when you have $20,000+ in transactions. Report it on your tax return. Make sure your records match the 1099-K amount.</p>
          </div>

          <div className="faq-item">
            <h4>Can I deduct losses?</h4>
            <p>Yes, if you're classified as a business. Losses can offset other income. Hobby losses cannot be deducted.</p>
          </div>

          <div className="faq-item">
            <h4>How long should I keep records?</h4>
            <p>Keep records for at least 7 years. The IRS can audit back 3 years normally, or 6 years if there's a substantial underreporting.</p>
          </div>

          <div className="faq-item">
            <h4>Do I need a business license?</h4>
            <p>Requirements vary by state and locality. Check with your state's business registration office. Some states require licenses for resellers.</p>
          </div>

          <div className="faq-item">
            <h4>What about sales tax?</h4>
            <p>Sales tax requirements vary by state. Some states require you to collect sales tax on card sales. Check your state's requirements.</p>
          </div>
        </div>
      </div>

      <div className="resources-section">
        <h3>📚 Additional Resources</h3>
        <div className="resources-grid">
          <div className="resource-card">
            <h4>IRS Publications</h4>
            <ul>
              <li>Publication 334: Tax Guide for Small Business</li>
              <li>Publication 587: Business Use of Your Home</li>
              <li>Publication 946: How to Depreciate Property</li>
            </ul>
          </div>

          <div className="resource-card">
            <h4>Tax Forms</h4>
            <ul>
              <li>Form 1040 Schedule C: Profit or Loss from Business</li>
              <li>Form 1040 Schedule SE: Self-Employment Tax</li>
              <li>Form 1099-K: Payment Card Transactions</li>
            </ul>
          </div>

          <div className="resource-card">
            <h4>Professional Help</h4>
            <ul>
              <li>Find a CPA specializing in small business</li>
              <li>Tax preparation software (TurboTax, H&R Block)</li>
              <li>IRS.gov for official guidance</li>
            </ul>
          </div>

          <div className="resource-card">
            <h4>Record Organization</h4>
            <ul>
              <li>Use accounting software (QuickBooks, Wave)</li>
              <li>Organize receipts by category</li>
              <li>Back up digital records regularly</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="action-buttons">
        <button className="btn btn-primary">📥 Download All Templates</button>
        <button className="btn btn-secondary">📞 Find a Tax Professional</button>
        <button className="btn btn-secondary">💾 Save Guide</button>
      </div>
    </div>
  );
}
