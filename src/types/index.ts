export type RoutePath =
  | '/'
  | '/letter'
  | '/reflect'
  | '/explore'
  | '/future-letter'
  | '/constellation'
  | '/secrets'
  | '/journeys'
  | '/midnight'
  | '/memory-card';

export type ConstellationTheme = 'hope' | 'peace' | 'love' | 'courage' | 'wonder' | 'growth';

export type JourneyKey =
  | 'peaceful'
  | 'ambitious'
  | 'love'
  | 'adventure'
  | 'learning'
  | 'fresh-start';

export interface WishRecord {
  id: string;
  displayName: string;
  message: string;
  isAnonymous: boolean;
  isPublic: boolean;
  constellation: ConstellationTheme;
  starX: number;
  starY: number;
  brightness: number;
  authorUid: string | null;
  createdAt: Date | null;
}

export interface FutureLetterRecord {
  token: string;
  name: string;
  hopes: string;
  goals: string;
  promise: string;
  openDate: string;
  tokenHash: string;
  authorUid: string | null;
  createdAt: Date | null;
}

export interface SecretMessageRecord {
  accessCode: string;
  senderName: string;
  recipientName: string;
  isAnonymous: boolean;
  message: string;
  createdAt: Date | null;
}

export interface JourneyRecord {
  id: string;
  visitorName: string;
  journeyKey: JourneyKey;
  personalWish: string;
  goals: string[];
  isPublic: boolean;
  authorUid: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface JourneyDefinition {
  key: JourneyKey;
  numeral: string;
  title: string;
  subtitle: string;
  essence: string;
  message: string;
  promise: string;
  suggestedGoals: string[];
  accentTint: string;
  softBg: string;
}

export interface ReflectionNotes {
  beautiful: string;
  learned: string;
  leaveBehind: string;
  hopeFor2027: string;
}
