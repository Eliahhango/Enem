export type TrustTier = "tier_0_new" | "tier_1_verified" | "tier_2_trusted";
export type KycStatus = "unverified" | "pending" | "verified";

export interface EnemUser {
  id: string;
  displayName: string;
  email: string;
  signedIn: boolean;
  role?: string;
  handle?: string;
  trustTier?: TrustTier;
  kycStatus?: KycStatus;
}

export interface EnemAccount {
  id: string;
  displayName: string;
  email: string;
  passwordHash: string;
  role: string;
  handle?: string;
  headline?: string;
  trustTier?: TrustTier;
  kycStatus?: KycStatus;
  createdAt: string;
}

/* ---------------- EVENTS (Per-User Independent Event Monitoring) ---------------- */
export type EventCategory = "Broadcast" | "Community" | "Launch" | "Workshop" | "Live";
export type EventStatus = "Scheduled" | "Live" | "Completed" | "Paused";

export interface EnemEvent {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: EventCategory;
  status: EventStatus;
  scheduledFor: string;
  locationOrStream: string;
  attendeesCount: number;
  createdAt: string;
}

export interface EnemAttachment {
  id: string;
  name: string;
  size: string;
  mimeType: string;
  url: string;
}

/* ---------------- STUDIOS (Live Streaming, Movies, Sports, Kids) ---------------- */
export type StudioCategory = "Live Streaming" | "Movies" | "Sports" | "Kids";
export type StudioStatus = "Planning" | "In progress" | "Review" | "Completed";

export interface EnemStudioProject {
  id: string;
  userId?: string;
  title: string;
  description: string;
  category: StudioCategory;
  status: StudioStatus;
  durationOrSchedule: string;
  createdAt: string;
}

/* ---------------- SOCIAL (Telegram-style Messaging, Channels, Groups, Communities) ---------------- */
export type ChatType = "direct" | "group" | "channel" | "community";

export interface TelegramMessage {
  id: string;
  sender: string;
  isMe: boolean;
  text: string;
  attachment: EnemAttachment | null;
  reactions: number;
  createdAt: string;
}

export interface TelegramChat {
  id: string;
  name: string;
  handle: string;
  type: ChatType;
  membersCount: number;
  description: string;
  pinnedText: string | null;
  unread: number;
  messages: TelegramMessage[];
}

export type SocialPostKind = "post" | "reel";

export interface SocialComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface SocialPost {
  id: string;
  author: string;
  authorHandle: string;
  kind: SocialPostKind;
  caption: string;
  attachment: EnemAttachment | null;
  likes: number;
  comments: SocialComment[];
  createdAt: string;
}

/* ---------------- MARKETPLACE (Apple.com style) ---------------- */
export type MarketplaceCategory =
  | "Agriculture"
  | "Digital"
  | "Education"
  | "Creative services"
  | "Technology"
  | "Other";

export type MarketplaceCurrency = "USD" | "EUR" | "TZS" | "KES";

export interface EnemListing {
  id: string;
  title: string;
  tagline: string;
  description: string;
  price: number;
  currency: MarketplaceCurrency;
  category: MarketplaceCategory;
  specs: string[];
  featured: boolean;
  active: boolean;
  createdAt: string;
}

export interface EnemBagOrder {
  id: string;
  userId?: string;
  items: {
    listingId: string;
    title: string;
    price: number;
    currency: MarketplaceCurrency;
    qty: number;
  }[];
  createdAt: string;
}

export interface ResearchNote {
  id: string;
  userId?: string;
  text: string;
  createdAt: string;
}

/* ---------------- ENEM: 1-LINK OFFERS, MILESTONE PROTECTION, PoW, RETAINERS & LEDGER ---------------- */
export type FeeBearer = "client" | "creator" | "split";
export type PoWVisibility = "public_full" | "nda_redacted" | "private_token";
export type MilestoneStatus =
  | "pending_funding"
  | "funded_held"
  | "delivered"
  | "revision_requested"
  | "approved"
  | "auto_approved"
  | "disputed"
  | "released";
export type RetainerInterval = "biweekly" | "monthly";
export type RetainerStatus = "pending_setup" | "active" | "paused" | "cancelled";

export interface EnemOffering {
  id: string;
  creatorId: string;
  creatorHandle: string;
  creatorName: string;
  slug: string;
  title: string;
  summary: string;
  scopeChecklist: string[];
  priceMinor: number;
  currency: MarketplaceCurrency;
  turnaroundDays: number;
  revisionLimit: number;
  feeBearer: FeeBearer;
  defaultPowVisibility: PoWVisibility;
  isActive: boolean;
  createdAt: string;
}

export interface EnemDelivery {
  id: string;
  versionNo: number;
  deliveryNote: string;
  externalUrl?: string;
  bundleSha256: string;
  createdAt: string;
}

export interface EnemMilestone {
  id: string;
  sequenceNo: number;
  title: string;
  amountMinor: number;
  platformFeeMinor: number;
  currency: MarketplaceCurrency;
  status: MilestoneStatus;
  revisionsUsed: number;
  revisionLimit: number;
  fundedAt?: string;
  deliveredAt?: string;
  autoReleaseAt?: string;
  approvedAt?: string;
  disputeReason?: string;
  deliveries: EnemDelivery[];
}

export interface EnemContract {
  id: string;
  contractCode: string;
  offeringId?: string;
  creatorId: string;
  creatorHandle: string;
  creatorName: string;
  clientEmail: string;
  clientCompany?: string;
  title: string;
  category: string;
  currency: MarketplaceCurrency;
  totalAmountMinor: number;
  feeBearer: FeeBearer;
  powVisibility: PoWVisibility;
  autoReleaseDays: number;
  checkoutToken: string;
  milestones: EnemMilestone[];
  createdAt: string;
}

export interface EnemPoWCard {
  id: string;
  powCode: string;
  creatorId: string;
  creatorHandle: string;
  creatorName: string;
  contractId: string;
  milestoneId: string;
  visibility: PoWVisibility;
  title: string;
  category: string;
  amountBand: string;
  onTimeDelivered: boolean;
  clientDisplayName?: string;
  clientDomainBadge?: string;
  clientEndorsement?: string;
  canonicalPayload: Record<string, unknown>;
  payloadSha256: string;
  ed25519Signature: string;
  signingKeyId: string;
  privateShareToken: string;
  mintedAt: string;
}

export interface EnemRetainer {
  id: string;
  creatorId: string;
  creatorHandle: string;
  clientEmail: string;
  sourceContractId?: string;
  title: string;
  amountMinor: number;
  currency: MarketplaceCurrency;
  billingInterval: RetainerInterval;
  cyclesCompleted: number;
  platformFeeBps: number;
  status: RetainerStatus;
  nextBillingAt: string;
  createdAt: string;
}

export interface EnemLedgerEntry {
  id: string;
  transactionId: string;
  accountCode: string;
  direction: "debit" | "credit";
  amountMinor: number;
  currency: MarketplaceCurrency;
  createdAt: string;
}

export interface EnemLedgerTransaction {
  id: string;
  idempotencyKey: string;
  referenceType: string;
  referenceId: string;
  description: string;
  createdAt: string;
}

export interface EnemMovieStream {
  movieId: string;
  title: string;
  streamUrl: string;
  quality: string;
  updatedBy: string;
  updatedAt: string;
}

export interface EnemDatabase {
  user: EnemUser;
  accounts: EnemAccount[];
  sessions: Record<string, string>;
  events: EnemEvent[];
  projects: EnemStudioProject[];
  chats: TelegramChat[];
  posts: SocialPost[];
  listings: EnemListing[];
  orders: EnemBagOrder[];
  researchNotes: ResearchNote[];
  offerings: EnemOffering[];
  contracts: EnemContract[];
  powCards: EnemPoWCard[];
  retainers: EnemRetainer[];
  ledgerTransactions: EnemLedgerTransaction[];
  ledgerEntries: EnemLedgerEntry[];
  movieStreams?: Record<string, EnemMovieStream>;
}
