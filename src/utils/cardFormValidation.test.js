/**
 * Unit Tests for Card Form Validation Utilities
 * Task 1767: Add Form Validation Edge Case Tests
 * 
 * Tests cover:
 * - Individual field validation
 * - Form-wide validation
 * - Edge cases (boundaries, special characters, etc.)
 * - Cross-field validation (SerialNumber/SerielNumbered)
 * - Error message generation
 */

import { describe, it, expect } from 'vitest';
import {
  VALIDATION_RULES,
  validateField,
  validateForm,
  hasErrors,
  getFieldError,
  clearFieldError,
} from './cardFormValidation';

describe('Card Form Validation', () => {
  describe('VALIDATION_RULES', () => {
    it('defines rules for all required fields', () => {
      expect(VALIDATION_RULES.Sport).toBeDefined();
      expect(VALIDATION_RULES.Year).toBeDefined();
      expect(VALIDATION_RULES.Card).toBeDefined();
      expect(VALIDATION_RULES.Name).toBeDefined();
      expect(VALIDATION_RULES.Qty).toBeDefined();
    });

    it('defines max limits for string fields', () => {
      expect(VALIDATION_RULES.Card.maxLength).toBe(150);
      expect(VALIDATION_RULES.Name.maxLength).toBe(150);
      expect(VALIDATION_RULES.ImageUrl.maxLength).toBe(500);
    });

    it('defines min limits for numeric fields', () => {
      expect(VALIDATION_RULES.Qty.min).toBe(1);
      expect(VALIDATION_RULES.Year.min).toBe(1900);
    });
  });

  describe('validateField - Sport', () => {
    it('validates required Sport field', () => {
      expect(validateField('Sport', '')).toBeTruthy();
      expect(validateField('Sport', null)).toBeTruthy();
      expect(validateField('Sport', 'Baseball')).toBeNull();
    });

    it('returns proper error message for Sport', () => {
      const error = validateField('Sport', '');
      expect(error).toContain('Sport');
      expect(error).toContain('required');
    });
  });

  describe('validateField - Year', () => {
    it('validates required Year field', () => {
      expect(validateField('Year', '')).toBeTruthy();
      expect(validateField('Year', null)).toBeTruthy();
    });

    it('validates Year minimum boundary (1900)', () => {
      expect(validateField('Year', 1899)).toBeTruthy();
      expect(validateField('Year', 1900)).toBeNull();
    });

    it('validates Year maximum boundary (current year + 1)', () => {
      const nextYear = new Date().getFullYear() + 2;
      expect(validateField('Year', nextYear)).toBeTruthy();
      expect(validateField('Year', nextYear - 1)).toBeNull();
    });

    it('handles Year as string or number', () => {
      expect(validateField('Year', '2020')).toBeNull();
      expect(validateField('Year', 2020)).toBeNull();
    });

    it('rejects non-numeric Year values', () => {
      expect(validateField('Year', 'abc')).toBeTruthy();
      expect(validateField('Year', 'twenty-twenty')).toBeTruthy();
    });
  });

  describe('validateField - Card (Set Name)', () => {
    it('validates Card field is required', () => {
      expect(validateField('Card', '')).toBeTruthy();
      expect(validateField('Card', null)).toBeTruthy();
    });

    it('validates Card min length (2 characters)', () => {
      expect(validateField('Card', 'A')).toBeTruthy();
      expect(validateField('Card', 'AB')).toBeNull();
    });

    it('validates Card max length (150 characters)', () => {
      const tooLong = 'A'.repeat(151);
      const valid = 'A'.repeat(150);
      expect(validateField('Card', tooLong)).toBeTruthy();
      expect(validateField('Card', valid)).toBeNull();
    });

    it('handles special characters in Card', () => {
      expect(validateField('Card', '1986 Topps #23')).toBeNull();
      expect(validateField('Card', 'Pokémon Base Set')).toBeNull();
    });
  });

  describe('validateField - Name (Player/Subject)', () => {
    it('validates Name field is required', () => {
      expect(validateField('Name', '')).toBeTruthy();
      expect(validateField('Name', null)).toBeTruthy();
    });

    it('validates Name min length (2 characters)', () => {
      expect(validateField('Name', 'A')).toBeTruthy();
      expect(validateField('Name', 'AB')).toBeNull();
    });

    it('validates Name max length (150 characters)', () => {
      const tooLong = 'A'.repeat(151);
      const valid = 'A'.repeat(150);
      expect(validateField('Name', tooLong)).toBeTruthy();
      expect(validateField('Name', valid)).toBeNull();
    });

    it('handles various name formats', () => {
      expect(validateField('Name', 'Michael Jordan')).toBeNull();
      expect(validateField('Name', "O'Brien")).toBeNull();
      expect(validateField('Name', 'José María')).toBeNull();
    });
  });

  describe('validateField - Number', () => {
    it('allows empty Number field (optional)', () => {
      expect(validateField('Number', '')).toBeNull();
      expect(validateField('Number', null)).toBeNull();
    });

    it('validates Number max length (50 characters)', () => {
      const tooLong = 'A'.repeat(51);
      const valid = 'A'.repeat(50);
      expect(validateField('Number', tooLong)).toBeTruthy();
      expect(validateField('Number', valid)).toBeNull();
    });

    it('handles various Number formats', () => {
      expect(validateField('Number', '100')).toBeNull();
      expect(validateField('Number', '100a')).toBeNull();
      expect(validateField('Number', 'PSA-GEM10')).toBeNull();
    });
  });

  describe('validateField - Qty', () => {
    it('validates Qty field is required', () => {
      expect(validateField('Qty', '')).toBeTruthy();
      expect(validateField('Qty', null)).toBeTruthy();
    });

    it('validates Qty minimum (1)', () => {
      expect(validateField('Qty', 0)).toBeTruthy();
      expect(validateField('Qty', 1)).toBeNull();
    });

    it('validates Qty as number', () => {
      expect(validateField('Qty', '5')).toBeNull();
      expect(validateField('Qty', 5)).toBeNull();
    });

    it('rejects non-numeric Qty', () => {
      expect(validateField('Qty', 'five')).toBeTruthy();
    });

    it('handles large Qty values', () => {
      expect(validateField('Qty', 1000000)).toBeNull();
    });
  });

  describe('validateField - Prices (UngradedPrice, Cost)', () => {
    it('allows empty prices (optional)', () => {
      expect(validateField('UngradedPrice', '')).toBeNull();
      expect(validateField('UngradedPrice', null)).toBeNull();
    });

    it('validates price minimum (0)', () => {
      expect(validateField('UngradedPrice', -1)).toBeTruthy();
      expect(validateField('UngradedPrice', 0)).toBeNull();
    });

    it('handles decimal prices', () => {
      expect(validateField('UngradedPrice', 19.99)).toBeNull();
      expect(validateField('UngradedPrice', '99.99')).toBeNull();
    });

    it('accepts various price formats', () => {
      expect(validateField('UngradedPrice', 0)).toBeNull();
      expect(validateField('UngradedPrice', 100)).toBeNull();
      expect(validateField('UngradedPrice', 0.01)).toBeNull();
    });
  });

  describe('validateField - Serial Number Fields', () => {
    it('validates SerielNumbered minimum (0)', () => {
      expect(validateField('SerielNumbered', -1)).toBeTruthy();
      expect(validateField('SerielNumbered', 0)).toBeNull();
    });

    it('validates SerialNumber minimum (0)', () => {
      expect(validateField('SerialNumber', -1)).toBeTruthy();
      expect(validateField('SerialNumber', 0)).toBeNull();
    });

    it('handles large serial numbers', () => {
      expect(validateField('SerialNumber', 999999)).toBeNull();
    });

    it('allows empty SerialNumber (optional)', () => {
      expect(validateField('SerialNumber', '')).toBeNull();
    });
  });

  describe('validateField - Text Fields (Grade, GradingCompany, Type)', () => {
    it('validates Grade max length (10 characters)', () => {
      const tooLong = 'A'.repeat(11);
      const valid = 'A'.repeat(10);
      expect(validateField('Grade', tooLong)).toBeTruthy();
      expect(validateField('Grade', valid)).toBeNull();
    });

    it('validates GradingCompany max length (50)', () => {
      const tooLong = 'A'.repeat(51);
      const valid = 'A'.repeat(50);
      expect(validateField('GradingCompany', tooLong)).toBeTruthy();
      expect(validateField('GradingCompany', valid)).toBeNull();
    });

    it('allows empty optional text fields', () => {
      expect(validateField('Grade', '')).toBeNull();
      expect(validateField('GradingCompany', '')).toBeNull();
      expect(validateField('Type', '')).toBeNull();
    });

    it('accepts grading company names', () => {
      expect(validateField('GradingCompany', 'PSA')).toBeNull();
      expect(validateField('GradingCompany', 'BGS / Beckett')).toBeNull();
    });

    it('accepts grade values', () => {
      expect(validateField('Grade', '10')).toBeNull();
      expect(validateField('Grade', '9.5')).toBeNull();
      expect(validateField('Grade', 'MINT')).toBeNull();
    });
  });

  describe('validateField - Image URL', () => {
    it('validates ImageUrl max length (500)', () => {
      const tooLong = 'http://example.com/' + 'a'.repeat(482);
      const valid = 'http://example.com/' + 'a'.repeat(475);
      expect(validateField('ImageUrl', tooLong)).toBeTruthy();
      expect(validateField('ImageUrl', valid)).toBeNull();
    });

    it('allows empty ImageUrl (optional)', () => {
      expect(validateField('ImageUrl', '')).toBeNull();
    });

    it('accepts various URL formats', () => {
      expect(validateField('ImageUrl', 'https://example.com/image.jpg')).toBeNull();
      expect(validateField('ImageUrl', 'http://localhost:3000/img')).toBeNull();
    });
  });

  describe('validateForm - Complete Form Validation', () => {
    const validForm = {
      Sport: 'Baseball',
      Year: '2020',
      Card: 'Topps Base',
      Name: 'Player Name',
      Qty: '1',
    };

    it('returns empty object for valid form', () => {
      const errors = validateForm(validForm);
      expect(Object.keys(errors).length).toBe(0);
    });

    it('detects missing required fields', () => {
      const form = { ...validForm, Name: '' };
      const errors = validateForm(form);
      expect(errors.Name).toBeDefined();
    });

    it('detects multiple errors', () => {
      const form = {
        Sport: '',
        Year: '',
        Card: '',
        Name: '',
        Qty: '',
      };
      const errors = validateForm(form);
      expect(Object.keys(errors).length).toBeGreaterThan(1);
    });

    it('validates all required fields are checked', () => {
      const requiredFields = ['Sport', 'Year', 'Card', 'Name', 'Qty'];
      const form = validForm;
      const errors = validateForm(form);
      
      // No errors for valid form
      expect(Object.keys(errors).length).toBe(0);
    });
  });

  describe('validateForm - Cross-Field Validation', () => {
    const baseForm = {
      Sport: 'Baseball',
      Year: '2020',
      Card: 'Topps',
      Name: 'Player',
      Qty: '1',
      SerielNumbered: '0',
      SerialNumber: '',
    };

    it('requires SerialNumber when SerielNumbered > 0', () => {
      const form = {
        ...baseForm,
        SerielNumbered: '50',
        SerialNumber: '', // Missing
      };
      const errors = validateForm(form);
      expect(errors.SerialNumber).toBeDefined();
    });

    it('allows SerialNumber when SerielNumbered is 0', () => {
      const form = {
        ...baseForm,
        SerielNumbered: '0',
        SerialNumber: '', // Empty is OK when numbered is 0
      };
      const errors = validateForm(form);
      expect(errors.SerialNumber).toBeUndefined();
    });

    it('requires SerielNumbered when SerialNumber is set', () => {
      const form = {
        ...baseForm,
        SerielNumbered: '0', // Should be > 0
        SerialNumber: '123',
      };
      const errors = validateForm(form);
      expect(errors.SerielNumbered).toBeDefined();
    });

    it('allows valid serial number combination', () => {
      const form = {
        ...baseForm,
        SerielNumbered: '100',
        SerialNumber: '50',
      };
      const errors = validateForm(form);
      expect(errors.SerielNumbered).toBeUndefined();
      expect(errors.SerialNumber).toBeUndefined();
    });
  });

  describe('Helper Functions', () => {
    describe('hasErrors', () => {
      it('returns true when errors exist', () => {
        const errors = { Field1: 'Error' };
        expect(hasErrors(errors)).toBe(true);
      });

      it('returns false when no errors', () => {
        const errors = {};
        expect(hasErrors(errors)).toBe(false);
      });
    });

    describe('getFieldError', () => {
      it('returns error for existing field', () => {
        const errors = { Name: 'Name is required' };
        expect(getFieldError(errors, 'Name')).toBe('Name is required');
      });

      it('returns null for non-existing field', () => {
        const errors = { Name: 'Name is required' };
        expect(getFieldError(errors, 'Sport')).toBeNull();
      });

      it('returns null for empty errors object', () => {
        const errors = {};
        expect(getFieldError(errors, 'Name')).toBeNull();
      });
    });

    describe('clearFieldError', () => {
      it('removes error for specified field', () => {
        const errors = { Name: 'Error', Sport: 'Error' };
        const updated = clearFieldError(errors, 'Name');
        expect(updated.Name).toBeUndefined();
        expect(updated.Sport).toBeDefined();
      });

      it('does not mutate original errors object', () => {
        const errors = { Name: 'Error' };
        clearFieldError(errors, 'Name');
        expect(errors.Name).toBeDefined();
      });

      it('returns new object with field removed', () => {
        const errors = { Name: 'Error' };
        const updated = clearFieldError(errors, 'Name');
        expect(updated).not.toBe(errors);
        expect(Object.keys(updated).length).toBe(0);
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles whitespace-only strings', () => {
      // Whitespace-only strings fail minLength requirement
      expect(validateField('Name', ' ')).toBeTruthy(); // Only 1 space < 2 min
      expect(validateField('Card', 'AB')).toBeNull(); // 2 chars is valid
    });

    it('handles very large numbers', () => {
      expect(validateField('Qty', 999999999)).toBeNull();
      const currentYear = new Date().getFullYear();
      expect(validateField('Year', currentYear)).toBeNull();
      expect(validateField('Year', currentYear + 1)).toBeNull();
    });

    it('handles Unicode characters', () => {
      expect(validateField('Name', 'José María')).toBeNull();
      expect(validateField('Card', 'Pokémon 第一代')).toBeNull();
    });

    it('handles numbers passed as strings', () => {
      expect(validateField('Qty', '5')).toBeNull();
      const year = new Date().getFullYear();
      expect(validateField('Year', year.toString())).toBeNull();
      expect(validateField('UngradedPrice', '19.99')).toBeNull();
    });

    it('handles null and undefined appropriately', () => {
      expect(validateField('Qty', null)).toBeTruthy(); // Required
      expect(validateField('Grade', null)).toBeNull(); // Optional
    });

    it('handles zero as valid numeric value', () => {
      expect(validateField('Cost', 0)).toBeNull();
      expect(validateField('SerielNumbered', 0)).toBeNull();
    });
  });
});
