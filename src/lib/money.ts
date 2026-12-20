export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

/**
 * Format integer cents into a localized currency string (UI boundary only).
 */
export function formatCents(cents: number, currency: string = 'USD'): string {
  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeCents / 100);
}

/**
 * Convert a decimal dollar/currency input to integer cents safely.
 */
export function dollarsToCents(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return Math.round(amount * 100);
}

/**
 * Convert integer cents to a decimal number for form defaults.
 */
export function centsToDollars(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return Number((cents / 100).toFixed(2));
}

/**
 * Compute extra cost in integer cents from estimated hours and hourly rate in cents.
 * Avoids floating-point drift by scaling hours to integer hundredths first.
 */
export function calculateExtraCostCents(
  estimatedHours: number,
  hourlyRateCents: number
): number {
  if (
    !Number.isFinite(estimatedHours) ||
    !Number.isFinite(hourlyRateCents) ||
    estimatedHours <= 0 ||
    hourlyRateCents <= 0
  ) {
    return 0;
  }
  const hoursHundredths = Math.round(estimatedHours * 100);
  return Math.round((hoursHundredths * hourlyRateCents) / 100);
}

export interface ProjectBudgetRollup {
  originalBudgetCents: number;
  approvedExtrasCents: number;
  pendingExposureCents: number;
  deferredCents: number;
  updatedTotalCents: number;
}

/**
 * Aggregate project budget impact from change requests in integer cents.
 */
export function computeProjectBudgetRollup(
  originalBudgetCents: number,
  requests: Array<{
    classification: string;
    status: string;
    extraCostCents: number;
  }>
): ProjectBudgetRollup {
  let approvedExtrasCents = 0;
  let pendingExposureCents = 0;
  let deferredCents = 0;

  for (const req of requests) {
    if (req.classification !== 'out_of_scope') continue;

    if (req.status === 'approved') {
      approvedExtrasCents += req.extraCostCents;
    } else if (req.status === 'pending_approval') {
      pendingExposureCents += req.extraCostCents;
    } else if (req.status === 'deferred') {
      deferredCents += req.extraCostCents;
    }
  }

  return {
    originalBudgetCents,
    approvedExtrasCents,
    pendingExposureCents,
    deferredCents,
    updatedTotalCents: originalBudgetCents + approvedExtrasCents,
  };
}
