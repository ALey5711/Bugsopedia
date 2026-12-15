export type Danger = 'harmless' | 'mild' | 'caution' | 'dangerous';

/** What the identification backend returns for one photo. */
export type Identification = {
  isBug: boolean;
  confidence: number; // 0..1
  commonName: string;
  scientificName: string;
  group: string; // e.g. "Beetle", "Butterfly", "Spider"
  habitat: string;
  region: string;
  diet: string;
  size: string;
  danger: Danger;
  funFacts: string[];
  notes?: string; // why the model is unsure, or why it is not a bug
};

/** A bug the user has "caught" and saved to their collection. */
export type CollectionEntry = Identification & {
  id: string;
  photoUri: string;
  caughtAt: string; // ISO date
};
