// US states with legal adult-use cannabis (recreational) as of 2025
// Includes DC. Medical-only states excluded for simplicity of "local dispensaries" check.
export const LEGAL_ADULT_USE_STATES = new Set([
  "AK", // Alaska
  "AZ", // Arizona
  "CA", // California
  "CO", // Colorado
  "CT", // Connecticut
  "DC", // District of Columbia
  "DE", // Delaware
  "IL", // Illinois
  "ME", // Maine
  "MD", // Maryland
  "MA", // Massachusetts
  "MI", // Michigan
  "MN", // Minnesota
  "MO", // Missouri
  "MT", // Montana
  "NV", // Nevada
  "NJ", // New Jersey
  "NM", // New Mexico
  "NY", // New York
  "OH", // Ohio
  "OR", // Oregon
  "RI", // Rhode Island
  "VT", // Vermont
  "VA", // Virginia
  "WA", // Washington
]);

export function isLegalState(stateAbbr: string): boolean {
  return LEGAL_ADULT_USE_STATES.has(stateAbbr.toUpperCase());
}
