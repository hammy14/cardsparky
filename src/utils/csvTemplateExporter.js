/**
 * CSV Template Exporter
 * Task 1768: Provides CSV template download for bulk card import
 * Exports a properly formatted CSV template with all required fields
 */

import { CARD_FIELDS } from '../constants/cardFields';

/**
 * CSV column header mapping
 * Maps from database field names to user-friendly CSV headers
 */
const CSV_HEADERS = [
  'Sport',
  'Year',
  'Card (Set Name)',
  'Name (Player/Subject)',
  'Number',
  'Type',
  'Rookie Card (0=No, 1=Yes)',
  'Serial Numbered (count)',
  'Serial Number',
  'Quantity',
  'Value (Ungraded Price)',
  'Cost',
  'Product Type',
  'Purchase Name',
  'Image URL',
  'Grading Company',
  'Grade',
];

/**
 * Sample template rows showing examples of valid data
 */
const SAMPLE_ROWS = [
  {
    'Sport': 'Baseball',
    'Year': '1986',
    'Card (Set Name)': 'Topps Base',
    'Name (Player/Subject)': 'Jose Canseco',
    'Number': '620',
    'Type': 'Base',
    'Rookie Card (0=No, 1=Yes)': '1',
    'Serial Numbered (count)': '0',
    'Serial Number': '',
    'Quantity': '1',
    'Value (Ungraded Price)': '15.99',
    'Cost': '8.50',
    'Product Type': 'Individual Card',
    'Purchase Name': 'eBay',
    'Image URL': 'https://example.com/card.jpg',
    'Grading Company': '',
    'Grade': '',
  },
  {
    'Sport': 'Basketball',
    'Year': '1992',
    'Card (Set Name)': 'Upper Deck',
    'Name (Player/Subject)': 'Michael Jordan',
    'Number': '1',
    'Type': 'Base',
    'Rookie Card (0=No, 1=Yes)': '0',
    'Serial Numbered (count)': '50',
    'Serial Number': '25',
    'Quantity': '1',
    'Value (Ungraded Price)': '450.00',
    'Cost': '250.00',
    'Product Type': 'Graded Card',
    'Purchase Name': 'Heritage Auctions',
    'Image URL': '',
    'Grading Company': 'PSA',
    'Grade': '8.5',
  },
  {
    'Sport': 'Pokemon',
    'Year': '1999',
    'Card (Set Name)': 'Base Set',
    'Name (Player/Subject)': 'Charizard',
    'Number': '4',
    'Type': 'Holo',
    'Rookie Card (0=No, 1=Yes)': '0',
    'Serial Numbered (count)': '0',
    'Serial Number': '',
    'Quantity': '2',
    'Value (Ungraded Price)': '5000.00',
    'Cost': '',
    'Product Type': 'Collectible Card',
    'Purchase Name': '',
    'Image URL': '',
    'Grading Company': 'BGS',
    'Grade': '9',
  },
];

/**
 * Generate CSV content from rows
 * @param {Array<Object>} rows - Array of row objects
 * @returns {string} CSV content string
 */
export function generateCSV(rows) {
  if (!rows || rows.length === 0) {
    rows = SAMPLE_ROWS;
  }

  // Convert rows to CSV format
  const headers = CSV_HEADERS;
  const csv = [
    // Header row
    headers.join(','),
    // Data rows
    ...rows.map(row =>
      headers
        .map(header => {
          const value = row[header] || '';
          // Escape quotes and wrap in quotes if contains comma, quote, or newline
          if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        })
        .join(',')
    ),
  ].join('\n');

  return csv;
}

/**
 * Download CSV file
 * @param {string} csv - CSV content
 * @param {string} filename - Filename for download (default: card-template.csv)
 */
export function downloadCSV(csv, filename = 'cardsparky-bulk-import-template.csv') {
  // Create blob
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });

  // Create download link
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  // Trigger download
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Clean up
  URL.revokeObjectURL(url);
}

/**
 * Export template with samples
 * Downloads a CSV template with example rows showing valid data formats
 */
export function exportTemplateWithSamples() {
  const csv = generateCSV(SAMPLE_ROWS);
  downloadCSV(csv, 'cardsparky-bulk-import-template-with-samples.csv');
}

/**
 * Export empty template
 * Downloads an empty CSV template with only headers
 */
export function exportEmptyTemplate() {
  const csv = CSV_HEADERS.join(',');
  downloadCSV(csv, 'cardsparky-bulk-import-template-empty.csv');
}

/**
 * Get template as JSON for preview
 * Returns template data that can be displayed in a table
 */
export function getTemplatePreview() {
  return {
    headers: CSV_HEADERS,
    samples: SAMPLE_ROWS,
    description: 'Use this template to bulk import cards into CardSparky',
    instructions: [
      '1. Download the template file',
      '2. Open in Excel or Google Sheets',
      '3. Fill in your card information',
      '4. Save as CSV format',
      '5. Upload using the bulk import feature',
    ],
  };
}

export default {
  CSV_HEADERS,
  SAMPLE_ROWS,
  generateCSV,
  downloadCSV,
  exportTemplateWithSamples,
  exportEmptyTemplate,
  getTemplatePreview,
};
