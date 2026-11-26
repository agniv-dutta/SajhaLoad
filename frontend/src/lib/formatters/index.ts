/**
 * Format currency stored in paise to Indian Rupees (₹)
 */
export function formatPaise(paise?: number | null): string {
  if (paise == null || isNaN(paise)) return '₹0';
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rupees);
}

/**
 * Format weights in kilograms or tonnes
 */
export function formatWeight(kg?: number | null): string {
  if (kg == null || isNaN(kg)) return '0 kg';
  if (kg >= 1000) {
    const tonnes = kg / 1000;
    return `${tonnes.toFixed(tonnes % 1 === 0 ? 0 : 2)} t (${kg.toLocaleString('en-IN')} kg)`;
  }
  return `${kg.toLocaleString('en-IN')} kg`;
}

/**
 * Format distance in kilometres
 */
export function formatDistance(km?: number | null): string {
  if (km == null || isNaN(km)) return '0 km';
  return `${Number(km).toFixed(1)} km`;
}

/**
 * Format duration in minutes to hours and minutes
 */
export function formatDuration(minutes?: number | null): string {
  if (minutes == null || isNaN(minutes)) return '0m';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  return `${mins}m`;
}

/**
 * Format ISO datetime string to readable local display
 */
export function formatDateTime(isoStr?: string | null): string {
  if (!isoStr) return '-';
  try {
    const date = new Date(isoStr);
    if (isNaN(date.getTime())) return isoStr;
    return date.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return isoStr;
  }
}

/**
 * Format percentage
 */
export function formatPercent(pct?: number | null): string {
  if (pct == null || isNaN(pct)) return '0%';
  return `${Math.round(pct)}%`;
}
