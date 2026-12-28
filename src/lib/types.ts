export interface OnaUser {
  id: string;
  displayName: string;
  email: string;
  signedIn: boolean;
}

export interface OnaPost {
  id: string;
  author: string;
  content: string;
  createdAt: string;
}

export type StudioStatus = "Planning" | "In progress" | "Review" | "Completed";

export interface OnaStudioProject {
  id: string;
  title: string;
  description: string;
  status: StudioStatus;
  createdAt: string;
}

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
  description: string;
  price: number;
  currency: MarketplaceCurrency;
  category: MarketplaceCategory;
  active: boolean;
  createdAt: string;
}

export interface ResearchNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface OnaDatabase {
  user: OnaUser;
  posts: OnaPost[];
  projects: OnaStudioProject[];
  listings: OnaListing[];
  researchNotes: ResearchNote[];
}
