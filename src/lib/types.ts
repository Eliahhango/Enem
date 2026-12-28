export interface OnaUser {
  id: string;
  displayName: string;
  email: string;
  signedIn: boolean;
  role?: string;
}

export interface OnaAccount {
  id: string;
  displayName: string;
  email: string;
  passwordHash: string;
  role: string;
  createdAt: string;
}

/* ---------------- EVENTS (Per-User Independent Event Monitoring) ---------------- */
export type EventCategory = "Broadcast" | "Community" | "Launch" | "Workshop" | "Live";
export type EventStatus = "Scheduled" | "Live" | "Completed" | "Paused";

export interface OnaEvent {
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

export interface OnaAttachment {
  id: string;
  name: string;
  size: string;
  mimeType: string;
  url: string;
}

/* ---------------- STUDIOS (Live Streaming, Movies, Sports, Kids) ---------------- */
export type StudioCategory = "Live Streaming" | "Movies" | "Sports" | "Kids";
export type StudioStatus = "Planning" | "In progress" | "Review" | "Completed";

export interface OnaStudioProject {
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
  attachment: OnaAttachment | null;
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

/* ---------------- MARKETPLACE (Apple.com style) ---------------- */
export type MarketplaceCategory =
  | "Agriculture"
  | "Digital"
  | "Education"
  | "Creative services"
  | "Technology"
  | "Other";

export type MarketplaceCurrency = "TZS" | "USD" | "KES" | "EUR";

export interface OnaListing {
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

export interface OnaBagOrder {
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

export interface OnaDatabase {
  user: OnaUser;
  accounts: OnaAccount[];
  sessions: Record<string, string>;
  events: OnaEvent[];
  projects: OnaStudioProject[];
  chats: TelegramChat[];
  listings: OnaListing[];
  orders: OnaBagOrder[];
  researchNotes: ResearchNote[];
}
