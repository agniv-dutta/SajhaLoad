import { describe, it, expect } from 'vitest';
import { formatPaise, formatWeight, formatDistance, formatPercent } from './index';

describe('Mandi Ledger Formatters', () => {
  it('formats paise into Indian Rupee strings correctly', () => {
    expect(formatPaise(0)).toContain('0');
    expect(formatPaise(10000)).toContain('100');
    expect(formatPaise(250000)).toContain('2,500');
    expect(formatPaise(null)).toBe('₹0');
  });

  it('formats commodity weights in kg and tonnes', () => {
    expect(formatWeight(450)).toBe('450 kg');
    expect(formatWeight(1000)).toContain('1 t');
    expect(formatWeight(2500)).toContain('2.50 t');
    expect(formatWeight(null)).toBe('0 kg');
  });

  it('formats road distance in kilometres', () => {
    expect(formatDistance(12.4)).toBe('12.4 km');
    expect(formatDistance(0)).toBe('0.0 km');
    expect(formatDistance(null)).toBe('0 km');
  });

  it('formats capacity utilisation percentages', () => {
    expect(formatPercent(78.4)).toBe('78%');
    expect(formatPercent(100)).toBe('100%');
    expect(formatPercent(null)).toBe('0%');
  });
});
