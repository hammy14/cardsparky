import { useState } from 'react';
import './PhotoGuidePage.css';

export default function PhotoGuidePage() {
  const [selectedTip, setSelectedTip] = useState(null);

  const photographyTips = [
    {
      id: 1,
      title: 'Lighting Setup',
      icon: '💡',
      tips: [
        'Use natural daylight from a window',
        'Avoid harsh shadows - use diffused light',
        'Position light at 45-degree angle',
        'Use white backdrop to reflect light',
        'Avoid direct sunlight which creates glare',
      ],
    },
    {
      id: 2,
      title: 'Camera Settings',
      icon: '📷',
      tips: [
        'Use macro mode for close-ups',
        'Set ISO to 400-800 for indoor lighting',
        'Use aperture f/5.6-f/8 for depth of field',
        'Shutter speed 1/125 or faster to avoid blur',
        'Use manual focus for sharp images',
      ],
    },
    {
      id: 3,
      title: 'Angles & Composition',
      icon: '📐',
      tips: [
        'Shoot front of card straight-on',
        'Capture back of card for condition',
        'Show corners and edges clearly',
        'Include close-up of any flaws',
        'Use rule of thirds for composition',
      ],
    },
    {
      id: 4,
      title: 'Editing Tips',
      icon: '✏️',
      tips: [
        'Adjust brightness and contrast slightly',
        'Increase saturation for accurate colors',
        'Crop to show card clearly',
        'Remove dust and spots digitally',
        'Don\'t over-edit - keep it realistic',
      ],
    },
  ];

  const commonMistakes = [
    {
      mistake: 'Blurry Photos',
      solution: 'Use tripod, macro mode, and good lighting. Avoid hand-held shots.',
    },
    {
      mistake: 'Poor Lighting',
      solution: 'Use natural light or LED panels. Avoid shadows and glare.',
    },
    {
      mistake: 'Misleading Angles',
      solution: 'Show card straight-on. Don\'t hide flaws with angled shots.',
    },
    {
      mistake: 'Over-Edited',
      solution: 'Keep colors realistic. Don\'t enhance condition artificially.',
    },
    {
      mistake: 'Missing Details',
      solution: 'Show corners, edges, and any flaws. Include close-ups.',
    },
    {
      mistake: 'Cluttered Background',
      solution: 'Use plain white or neutral background. Keep focus on card.',
    },
  ];

  const equipment = [
    { item: 'Smartphone Camera', cost: 'Free', quality: 'Good', notes: 'Modern phones have excellent cameras' },
    { item: 'DSLR Camera', cost: '$300-800', quality: 'Excellent', notes: 'Professional quality with manual controls' },
    { item: 'Macro Lens', cost: '$100-300', quality: 'Excellent', notes: 'Essential for close-up detail shots' },
    { item: 'Tripod', cost: '$20-100', quality: 'Essential', notes: 'Prevents blur and ensures consistency' },
    { item: 'LED Light Panel', cost: '$30-100', quality: 'Good', notes: 'Consistent lighting without shadows' },
    { item: 'White Backdrop', cost: '$10-30', quality: 'Good', notes: 'Simple paper or fabric background' },
  ];

  return (
    <div className="photo-guide-page">
      <div className="page-header">
        <h1>📸 Photo Guide for Listings</h1>
        <p>Take professional photos that sell cards faster and for better prices</p>
      </div>

      <div className="intro-section">
        <div className="intro-card">
          <h3>Why Photos Matter</h3>
          <ul>
            <li>Good photos increase buyer confidence</li>
            <li>Clear condition photos reduce returns</li>
            <li>Professional photos command higher prices</li>
            <li>Better photos get more views</li>
            <li>Detailed photos reduce questions</li>
          </ul>
        </div>

        <div className="intro-card">
          <h3>What to Photograph</h3>
          <ul>
            <li>Front of card (main image)</li>
            <li>Back of card (condition)</li>
            <li>Close-up of corners</li>
            <li>Close-up of edges</li>
            <li>Any flaws or damage</li>
            <li>Grading label (if graded)</li>
          </ul>
        </div>
      </div>

      <div className="tips-grid">
        {photographyTips.map(section => (
          <div
            key={section.id}
            className={`tip-card ${selectedTip?.id === section.id ? 'selected' : ''}`}
            onClick={() => setSelectedTip(selectedTip?.id === section.id ? null : section)}
          >
            <div className="tip-header">
              <span className="icon">{section.icon}</span>
              <h3>{section.title}</h3>
            </div>
            {selectedTip?.id === section.id && (
              <ul className="tip-list">
                {section.tips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <div className="mistakes-section">
        <h3>❌ Common Mistakes to Avoid</h3>
        <div className="mistakes-grid">
          {commonMistakes.map((item, idx) => (
            <div key={idx} className="mistake-card">
              <h4>❌ {item.mistake}</h4>
              <p className="solution">✅ {item.solution}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="equipment-section">
        <h3>📷 Equipment Guide</h3>
        <div className="equipment-table">
          <table>
            <thead>
              <tr>
                <th>Equipment</th>
                <th>Cost</th>
                <th>Quality</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {equipment.map((item, idx) => (
                <tr key={idx}>
                  <td>{item.item}</td>
                  <td>{item.cost}</td>
                  <td><span className="quality-badge">{item.quality}</span></td>
                  <td>{item.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="step-by-step">
        <h3>📋 Step-by-Step Photography Process</h3>
        <div className="steps">
          <div className="step">
            <span className="step-number">1</span>
            <h4>Prepare Your Setup</h4>
            <p>Set up lighting, backdrop, and camera. Use tripod for stability.</p>
          </div>

          <div className="step">
            <span className="step-number">2</span>
            <h4>Clean the Card</h4>
            <p>Gently clean card with soft cloth. Remove dust and fingerprints.</p>
          </div>

          <div className="step">
            <span className="step-number">3</span>
            <h4>Photograph Front</h4>
            <p>Take straight-on photo of card front. Ensure entire card is in frame.</p>
          </div>

          <div className="step">
            <span className="step-number">4</span>
            <h4>Photograph Back</h4>
            <p>Take photo of card back showing condition and any printing issues.</p>
          </div>

          <div className="step">
            <span className="step-number">5</span>
            <h4>Close-ups</h4>
            <p>Take close-up photos of corners, edges, and any flaws or damage.</p>
          </div>

          <div className="step">
            <span className="step-number">6</span>
            <h4>Edit Photos</h4>
            <p>Adjust brightness, contrast, and saturation. Crop and clean up.</p>
          </div>

          <div className="step">
            <span className="step-number">7</span>
            <h4>Upload to Listing</h4>
            <p>Use best photo as main image. Include all detail photos.</p>
          </div>

          <div className="step">
            <span className="step-number">8</span>
            <h4>Write Description</h4>
            <p>Reference photos in description. Be honest about condition.</p>
          </div>
        </div>
      </div>

      <div className="best-practices">
        <h3>✨ Best Practices</h3>
        <div className="practices-grid">
          <div className="practice-card">
            <h4>Consistency</h4>
            <p>Use same lighting and background for all photos. Creates professional look.</p>
          </div>

          <div className="practice-card">
            <h4>Honesty</h4>
            <p>Show flaws clearly. Buyers appreciate transparency and return less.</p>
          </div>

          <div className="practice-card">
            <h4>Detail</h4>
            <p>Include close-ups of corners, edges, and any damage. Answer questions before they're asked.</p>
          </div>

          <div className="practice-card">
            <h4>Quality</h4>
            <p>Invest in good lighting and camera. Better photos sell faster and for more money.</p>
          </div>
        </div>
      </div>

      <div className="action-buttons">
        <button className="btn btn-primary">📥 Download Photography Checklist</button>
        <button className="btn btn-secondary">💾 Save Guide</button>
      </div>
    </div>
  );
}
