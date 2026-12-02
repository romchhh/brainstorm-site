export type EcoRole = 'student' | 'teacher' | 'admin';

export type EcoSchool = {
  id: string;
  name: string;
  community: string;
  createdAt: string;
};

export type EcoUser = {
  id: string;
  googleId: string;
  email: string;
  name: string;
  image: string;
  role: EcoRole;
  schoolId: string;
  className: string;
  /** bcrypt hash; empty for Google-only accounts */
  passwordHash: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EcoAuthTokenType = 'verify' | 'reset';

export type EcoAuthToken = {
  id: string;
  userId: string;
  type: EcoAuthTokenType;
  tokenHash: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
};

export type BirdSpecies = {
  id: string;
  nameUk: string;
  nameEn: string;
  nameLatin: string;
  photo: string;
  /** Short description for the field guide */
  descriptionUk: string;
  /** Typical range / distribution note */
  rangeUk: string;
  published: boolean;
};

export type BirdObservation = {
  id: string;
  userId: string;
  speciesId: string;
  observedAt: string;
  observedTime: string;
  count: number;
  lat: number;
  lng: number;
  placeLabel: string;
  community: string;
  schoolId: string;
  comment: string;
  photos: string[];
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
};

export type WaterParam = {
  id: string;
  key: string;
  labelUk: string;
  labelEn: string;
  unit: string;
  minNorm: number | null;
  maxNorm: number | null;
  sortOrder: number;
  published: boolean;
};

export type WaterSample = {
  id: string;
  userId: string;
  waterbodyName: string;
  sampledAt: string;
  lat: number;
  lng: number;
  placeLabel: string;
  community: string;
  schoolId: string;
  comment: string;
  photos: string[];
  values: Record<string, number | null>;
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
};

export type BirdObservationView = BirdObservation & {
  speciesName: string;
  authorName: string;
  schoolName: string;
  confirmed: boolean;
};

export type WaterSampleView = WaterSample & {
  authorName: string;
  schoolName: string;
  confirmed: boolean;
};
