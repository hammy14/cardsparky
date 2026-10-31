/**
 * Unit tests for PriceSearchButton — now a thin wrapper around the shared
 * CardPriceSearch component (mode="apply"). Tests cover the wrapper behavior:
 * button enable/disable, modal open/close, and that the shared search renders
 * with an auto-populated query that includes the SET (card).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PriceSearchButton from './PriceSearchButton';

// Mock config/api used by CardPriceSearch
vi.mock('../../config/api', () => ({
  API: { BASE: 'http://localhost:3000' },
}));

describe('PriceSearchButton Component', () => {
  const defaultProps = {
    year: '2020',
    card: 'Rookie Cards',
    name: 'John Smith',
    number: '100',
    sport: 'Basketball',
    owner: 'testuser',
    onPriceApplied: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // CardPriceSearch auto-searches on mount; return an empty result set
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
      text: () => Promise.resolve(''),
    });
  });

  describe('Rendering and Button State', () => {
    it('renders the price search button', () => {
      render(<PriceSearchButton {...defaultProps} />);
      expect(screen.getByText(/💰 Search Price/i)).toBeInTheDocument();
    });

    it('displays search parameters in button', () => {
      render(<PriceSearchButton {...defaultProps} />);
      const button = screen.getByText(/💰 Search Price/i);
      expect(button).toHaveTextContent('2020');
      expect(button).toHaveTextContent('Rookie Cards');
      expect(button).toHaveTextContent('John Smith');
    });

    it('disables button when required fields are missing', () => {
      render(<PriceSearchButton {...defaultProps} name="" />);
      expect(screen.getByText(/💰 Search Price/i)).toBeDisabled();
    });

    it('enables button when all required fields are present', () => {
      render(<PriceSearchButton {...defaultProps} />);
      expect(screen.getByText(/💰 Search Price/i)).not.toBeDisabled();
    });

    it('shows help text for disabled button', () => {
      render(<PriceSearchButton {...defaultProps} year="" />);
      expect(screen.getByText(/💰 Search Price/i)).toHaveAttribute('title', expect.stringContaining('Fill in'));
    });
  });

  describe('Modal Open/Close', () => {
    it('opens modal when button is clicked', () => {
      render(<PriceSearchButton {...defaultProps} />);
      fireEvent.click(screen.getByText(/💰 Search Price/i));
      expect(screen.getByText(/Search for Card Price/i)).toBeInTheDocument();
    });

    it('closes modal when close button is clicked', async () => {
      render(<PriceSearchButton {...defaultProps} />);
      fireEvent.click(screen.getByText(/💰 Search Price/i));
      fireEvent.click(screen.getByRole('button', { name: '✕' }));
      await waitFor(() => {
        expect(screen.queryByText(/Search for Card Price/i)).not.toBeInTheDocument();
      });
    });

    it('closes modal when overlay is clicked', async () => {
      render(<PriceSearchButton {...defaultProps} />);
      fireEvent.click(screen.getByText(/💰 Search Price/i));
      fireEvent.click(document.querySelector('.price-search-modal-overlay'));
      await waitFor(() => {
        expect(screen.queryByText(/Search for Card Price/i)).not.toBeInTheDocument();
      });
    });

    it('does not close modal when modal content is clicked', () => {
      render(<PriceSearchButton {...defaultProps} />);
      fireEvent.click(screen.getByText(/💰 Search Price/i));
      fireEvent.click(document.querySelector('.price-search-modal'));
      expect(screen.getByText(/Search for Card Price/i)).toBeInTheDocument();
    });
  });

  describe('Shared search integration', () => {
    it('renders the shared search input', () => {
      render(<PriceSearchButton {...defaultProps} />);
      fireEvent.click(screen.getByText(/💰 Search Price/i));
      expect(document.querySelector('.cps-input')).toBeInTheDocument();
    });

    it('auto-populates the query including the SET (card)', () => {
      render(<PriceSearchButton {...defaultProps} />);
      fireEvent.click(screen.getByText(/💰 Search Price/i));
      const input = document.querySelector('.cps-input');
      expect(input.value).toContain('Rookie Cards'); // set is now part of the query
      expect(input.value).toContain('John Smith');
      expect(input.value).toContain('2020');
    });

    it('runs a search on open', async () => {
      render(<PriceSearchButton {...defaultProps} />);
      fireEvent.click(screen.getByText(/💰 Search Price/i));
      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalled();
      });
    });
  });

  describe('Callback Integration', () => {
    it('renders without errors when onPriceApplied is provided', () => {
      render(<PriceSearchButton {...defaultProps} onPriceApplied={vi.fn()} />);
      expect(screen.getByText(/💰 Search Price/i)).toBeInTheDocument();
    });

    it('handles missing onPriceApplied callback', () => {
      const { onPriceApplied, ...rest } = defaultProps;
      render(<PriceSearchButton {...rest} />);
      expect(screen.getByText(/💰 Search Price/i)).toBeInTheDocument();
    });
  });
});
