export const leadStages = [
  "New Inquiry",
  "Contacted",
  "Quoted",
  "Negotiating",
  "Won",
  "Lost",
] as const;
export type LeadStage = (typeof leadStages)[number];
export const quoteStatuses = [
  "Draft",
  "Sent",
  "Accepted",
  "Expired",
  "Declined",
] as const;
export const bookingStatuses = [
  "Pending Confirmation",
  "Confirmed",
  "Ticketed / Documents Issued",
  "Completed",
  "Cancelled",
] as const;
export const serviceStatuses = [
  "Requested",
  "On Hold",
  "Confirmed",
  "Issued",
  "Cancelled",
] as const;
export const visaStages = [
  "Collecting Requirements",
  "Complete",
  "Lodged with Embassy",
  "Under Review",
  "Approved",
  "Denied",
  "Released",
] as const;
export const sources = [
  "Email",
  "Facebook Messenger",
  "Walk-in",
  "Viber",
  "Referral",
  "Website",
] as const;
export const methods = [
  "Bank Transfer",
  "GCash",
  "Maya",
  "Cash",
  "Card (manual)",
] as const;
export const categories = [
  "Airfare",
  "Hotel",
  "Tour",
  "Transfer",
  "Visa Fee",
  "Insurance",
  "Other",
] as const;
export type Agent = {
  id: string;
  name: string;
  initials: string;
  /** Two accounts: the owner, and staff (who all see every job). */
  role: "Owner" | "Staff";
  /** Monthly base pay in centavos (demo payroll). */
  monthlyBaseCentavos?: number;
};
export type CashAdvance = {
  id: string;
  agentId: string;
  amountCentavos: number;
  date: string;
  note: string;
  /** Staff ask first; the owner approves. Missing means approved (older data). */
  status?: "Requested" | "Approved";
};
/** One booking's commission on a payslip. */
export type CommissionLine = {
  id: string;
  ref: string;
  /** What the client pays for the whole booking, in centavos. */
  price: number;
  commission: number;
  /** True when the owner typed this amount instead of using the brackets. */
  changedByOwner: boolean;
};
/** Commission by booking price: up to (not including) `upToCentavos`. */
export type CommissionBracket = {
  /** null = no upper limit (the last bracket). */
  upToCentavos: number | null;
  commissionCentavos: number;
};
/** Owner's markup rules, per traveler in centavos. */
export type PricingRules = {
  defaultMarkupPerPaxCentavos: number;
  /** Staff need the owner's OK to quote below this. */
  minMarkupPerPaxCentavos: number;
};
/** A past sale from the agency's old Google Sheets log (before TravelOS). */
export type PastSale = {
  id: string;
  date: string;
  customerName: string;
  destination: string;
  agentId: string;
  paxCount: number;
  salesCentavos: number;
  profitCentavos: number;
};
/** An approved payday, keyed like "2026-10-2" (second half of October). */
export type PayslipRecord = {
  agentId: string;
  base: number;
  commission: number;
  commissionBookings: CommissionLine[];
  gross: number;
  sss: number;
  philhealth: number;
  pagibig: number;
  tax: number;
  advances: number;
  deductions: number;
  net: number;
};
export type Payday = {
  period: string;
  approvedAt: string;
  approvedBy: string;
  /** Payslips frozen at approval, so later pay changes don't rewrite them. */
  slips: PayslipRecord[];
};
export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  source: (typeof sources)[number];
  createdAt: string;
  /** The owner's markup per traveler for this customer (overrides the default). */
  markupPerPaxCentavos?: number;
};
export type Lead = {
  id: string;
  customerId: string;
  destination: string;
  travelMonth: string;
  paxCount: number;
  budgetCentavos?: number;
  stage: LeadStage;
  assignedAgentId: string;
  notes: string[];
  createdAt: string;
  lastContactAt: string;
  /** Where this inquiry came from (older inquiries use the customer's source). */
  source?: (typeof sources)[number];
  /** Website inquiries: what the visitor asked about, kept as submitted. */
  service?: ServiceKey;
  sitePackageId?: string;
  /** Package title when submitted, so later website edits don't change it. */
  packageTitle?: string;
  /** Operational package linked to the website package when submitted. */
  operationalPackageId?: string;
  travelDates?: string;
  message?: string;
  /** Reference shown to the visitor, e.g. WEB-2026-0001. */
  websiteRef?: string;
  /** One id per website form, so a double click can't make two inquiries. */
  submissionId?: string;
};
export type Package = {
  id: string;
  name: string;
  destination: string;
  nights: number;
  basePricePerPaxCentavos: number;
  inclusions: string[];
  exclusions: string[];
  itineraryDays: string[];
};
export type QuoteLine = {
  id: string;
  category: (typeof categories)[number];
  description: string;
  supplierName: string;
  costCentavos: number;
  basis: "per_pax" | "per_group";
  currencyNote?: string;
};
export type Quotation = {
  inclusions?: string[];
  exclusions?: string[];
  terms?: string;
  assignedAgentId?: string;
  editHistory?: { version: number; at: string; summary: string }[];
  id: string;
  ref: string;
  leadId: string;
  customerId: string;
  packageId?: string;
  departDate: string;
  returnDate: string;
  paxCount: number;
  lines: QuoteLine[];
  /** Fixed peso markup added for each traveler, in centavos. */
  markupPerPaxCentavos?: number;
  /** Old percentage markup. Only kept on quotes saved before peso markup. */
  markupPct?: number;
  /** Flight options as the agent found them: airline, flight numbers, times, connections. */
  flightDetails?: string;
  /** Screenshots of the flight details (compressed image data URLs). */
  flightScreenshots?: string[];
  /** Staff asked the owner to OK a markup below the minimum. */
  markupApproval?: {
    status: "Waiting" | "Approved" | "Declined";
    amountCentavos: number;
    requestedBy: string;
    at: string;
  };
  /** Set when the client approved through their approval link. */
  clientApprovedAt?: string;
  discountCentavos: number;
  validUntil: string;
  status: (typeof quoteStatuses)[number];
  version: number;
  createdAt: string;
  itineraryDays: string[];
};
export type Traveler = {
  id: string;
  fullName: string;
  birthDate: string;
  passportExpiry: string;
  visaRequired: boolean;
};
export type BookingService = {
  id: string;
  category: (typeof categories)[number];
  description: string;
  supplierName: string;
  status: (typeof serviceStatuses)[number];
  supplierRef?: string;
  deadline?: string;
};
export type Booking = {
  id: string;
  ref: string;
  quotationId: string;
  quotationSnapshot: Quotation;
  customerId: string;
  travelers: Traveler[];
  services: BookingService[];
  status: (typeof bookingStatuses)[number];
  assignedAgentId: string;
  notes: string[];
  createdAt: string;
  /** Commission the owner set by hand for this booking (else the brackets apply). */
  commissionCentavos?: number;
};
export type Payment = {
  id: string;
  bookingId: string;
  amountCentavos: number;
  method: (typeof methods)[number];
  receivedAt: string;
  receiptNo: string;
  note?: string;
};
export type Installment = {
  id: string;
  bookingId: string;
  label: string;
  dueDate: string;
  amountCentavos: number;
};
export type VisaCase = {
  id: string;
  bookingId?: string;
  travelerId: string;
  country: string;
  type: string;
  stage: (typeof visaStages)[number];
  checklist: { item: string; done: boolean }[];
  submittedAt?: string;
  expectedDecision?: string;
  assignedAgentId: string;
  notes: string[];
};
export type DemoData = {
  schemaVersion: number;
  settings: { agencyName: string; logoText: string; logoDataUrl?: string };
  /** Who is using the portal right now (demo staff switcher). */
  currentAgentId: string;
  agents: Agent[];
  cashAdvances: CashAdvance[];
  paydays: Payday[];
  pricing: PricingRules;
  commissionBrackets: CommissionBracket[];
  /** Sales logged before TravelOS, so the Money page has history. */
  salesLog: PastSale[];
  customers: Customer[];
  leads: Lead[];
  packages: Package[];
  quotations: Quotation[];
  bookings: Booking[];
  payments: Payment[];
  installments: Installment[];
  visas: VisaCase[];
  website: Website;
};

/* ---------- Public website content (CMS add-on) ---------- */
export const serviceKeys = [
  "tours",
  "air",
  "hotel",
  "visa",
  "passport",
  "land",
  "mice",
  "yacht",
  "helicopter",
] as const;
export type ServiceKey = (typeof serviceKeys)[number];
/** Draft that staff edit, plus the snapshot visitors see. */
export type Versioned<T> = {
  draft: T;
  /** What the public website shows. Missing = not on the website. */
  published?: T;
  publishedAt?: string;
  publishedBy?: string;
  /** Last draft save. */
  updatedAt: string;
};
export type SitePackageContent = {
  title: string;
  destination: string;
  region: "Domestic" | "International";
  /** e.g. "4D3N" */
  durationLabel: string;
  summary: string;
  /** Public "from" price per traveler. Display only: never reprices a quote. */
  startingPriceCentavos?: number;
  imageIds: string[];
  highlights: string[];
  itinerary: string[];
  inclusions: string[];
  exclusions: string[];
  /** yyyy-MM-dd; the offer is hidden outside these dates. */
  validFrom?: string;
  validUntil?: string;
  featured: boolean;
  order: number;
  /** Package used to start a quote from a website inquiry. */
  operationalPackageId?: string;
};
export type SitePackage = Versioned<SitePackageContent> & {
  id: string;
  archived?: boolean;
};
export type SiteService = {
  key: ServiceKey;
  title: string;
  summary: string;
  body: string;
  imageId?: string;
  ctaLabel: string;
};
export type SitePages = {
  home: {
    headline: string;
    subheadline: string;
    heroImageId: string;
    introTitle: string;
    introBody: string;
    groupsTitle: string;
    groupsBody: string;
    groupsImageId: string;
  };
  about: { title: string; body: string; imageIds: string[] };
  visa: { intro: string; steps: string[]; note: string; imageId: string };
  contact: {
    phone: string;
    mobile: string;
    email: string;
    address: string;
    hours: string;
    facebookUrl: string;
  };
  seo: { title: string; description: string };
};
export type SiteMedia = {
  id: string;
  /** Path under /site-media/ or a compressed data URL for uploads. */
  src: string;
  alt: string;
  tags: string[];
  uploaded?: boolean;
};
export type Website = {
  packages: SitePackage[];
  /** Services publish together. */
  services: Versioned<SiteService[]>;
  pages: Versioned<SitePages>;
  media: SiteMedia[];
};
/** What a visitor sends from the website form. */
export type WebsiteInquiryInput = {
  submissionId: string;
  name: string;
  email: string;
  phone: string;
  service?: ServiceKey;
  sitePackageId?: string;
  destination?: string;
  /** Free text, e.g. "Dec 20–27" or "flexible". */
  travelDates?: string;
  /** yyyy-MM if the visitor picked a month. */
  travelMonth?: string;
  travelers: number;
  message?: string;
};
