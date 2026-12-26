export type SeasonKind = "official" | "experimental" | "beta";
export type SeasonStatus =
  | "draft"
  | "registration_open"
  | "registration_closed"
  | "active"
  | "completed"
  | "cancelled";
export type RoundStatus =
  | "scheduled"
  | "open"
  | "closed"
  | "finalized"
  | "cancelled";
export type ParticipantStatus = "alive" | "eliminated" | "survivor";

export interface SeasonRecord {
  id: string;
  slug: string;
  year: number;
  editionLabel: string;
  kind: SeasonKind;
  status: SeasonStatus;
  registrationOpensAt: number;
  registrationClosesAt: number;
  startsAt: number;
  endsAt: number;
  isPublic: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface RoundRecord {
  id: string;
  seasonId: string;
  roundNumber: number;
  opensAt: number;
  closesAt: number;
  effectiveClosesAt: number;
  status: RoundStatus;
  finalizedAt: number | null;
}

export interface ParticipantRecord {
  id: string;
  seasonId: string;
  profileId: string;
  humanNumber: number;
  status: ParticipantStatus;
  survivedCount: number;
  registeredAt: number;
  eliminatedAt: number | null;
  eliminatedRound: number | null;
  updatedAt: number;
}

export interface ProfileRecord {
  id: string;
  displayName: string | null;
  countryCode: string | null;
  xHandle: string | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface EditionCounts {
  totalRegistered: number;
  alive: number;
  eliminated: number;
  survivors: number;
}

export interface TickerItem {
  text: string;
  countryCode: string | null;
}

export interface CountryCount {
  code: string;
  count: number;
}

export interface TickerPerson {
  humanNumber: number;
  countryCode: string | null;
}

export interface HomeState {
  edition: SeasonRecord | null;
  counts: EditionCounts;
  countryCounts: CountryCount[];
  recentJoiners: TickerPerson[];
  recentCheckIns: TickerPerson[];
  visitorCountry: string | null;
}

export interface RunDashboard {
  authenticated: boolean;
  profile?: ProfileRecord;
  edition: SeasonRecord | null;
  rounds: RoundRecord[];
  participant: ParticipantRecord | null;
  checkedRoundNumbers: number[];
  currentRoundNumber: number | null;
  currentRoundCheckInCount: number;
  myCheckInPosition: number | null;
  counts: EditionCounts;
}

export interface TodayCheckIn {
  position: number;
  humanNumber: number;
  countryCode: string | null;
  checkedInAt: number;
  isMe: boolean;
}

export interface TodayCheckInsState {
  edition: SeasonRecord | null;
  roundNumber: number | null;
  roundOpensAt: number | null;
  roundClosesAt: number | null;
  checkIns: TodayCheckIn[];
  totalCheckedIn: number;
}

export interface SurvivorRow {
  humanNumber: number;
  survivedCount: number;
  registeredAt: number;
}

export interface SurvivorsState {
  edition: SeasonRecord | null;
  counts: EditionCounts;
  survivors: SurvivorRow[];
}

export interface CertificateState {
  authenticated: boolean;
  edition?: SeasonRecord | null;
  participant?: ParticipantRecord | null;
  xHandle?: string | null;
}

export type RegisterErrorCode =
  | "no_edition"
  | "registration_closed"
  | "edition_completed"
  | "not_authenticated";

export type RegisterResult =
  | { ok: true; participant: ParticipantRecord; alreadyRegistered: boolean }
  | { ok: false; error: RegisterErrorCode };

export type CheckInErrorCode =
  | "no_edition"
  | "not_registered"
  | "eliminated"
  | "already_survivor"
  | "no_round_open"
  | "not_authenticated";

export type CheckInResult =
  | {
      ok: true;
      roundNumber: number;
      checkedInAt: number;
      alreadyChecked: boolean;
    }
  | { ok: false; error: CheckInErrorCode };

export type SetXHandleResult =
  | { ok: true; xHandle: string | null }
  | { ok: false; error: "invalid_x" | "not_authenticated" };

export interface ForgetDeviceResult {
  ok: boolean;
  error?: string;
}
