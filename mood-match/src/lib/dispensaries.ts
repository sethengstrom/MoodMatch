export interface Dispensary {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  website: string;
}

// MVP: Cleveland Heights area only
// In production, expand via Weedmaps/Leafly API or state datasets
export const DEMO_DISPENSARIES_BY_STATE: Record<string, Dispensary[]> = {
  OH: [
    {
      id: "oh-amplify",
      name: "Amplify",
      address: "1782 Coventry Rd",
      city: "Cleveland Heights",
      state: "OH",
      zip: "44118",
      website: "https://amplifydispensary.com/stores/amplify-coventry",
    },
    {
      id: "oh-certified",
      name: "Certified Dispensary",
      address: "14481 Cedar Rd",
      city: "Cleveland",
      state: "OH",
      zip: "44121",
      website: "https://certifieddispensary.com/stores/cleveland-rec/products",
    },
  ],
};

export function getDispensariesByState(state: string): Dispensary[] {
  return DEMO_DISPENSARIES_BY_STATE[state.toUpperCase()] ?? [];
}

export function getDispensaryById(id: string): Dispensary | undefined {
  return Object.values(DEMO_DISPENSARIES_BY_STATE)
    .flat()
    .find((d) => d.id === id);
}
