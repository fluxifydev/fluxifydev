export interface ServiceFeature {
  title: string;
  description: string;
}

export interface ServiceContentSection {
  id: string;
  heading: string;
  body: string;
  image?: string;
  enabled: boolean;
}

export interface CmsService {
  id: string;
  serviceNumber: string;
  name: string;
  slug: string;
  category: string;
  icon: string;
  shortDescription: string;
  heroHeadline: string;
  heroDescription: string;
  heroImage: string;
  heroCtaText: string;
  heroCtaDestination: string;
  introductionHeading: string;
  introductionDescription: string;
  introductionImage: string;
  features: ServiceFeature[];
  contentSections: ServiceContentSection[];
  relatedServices: string[];
  seoTitle: string;
  metaDescription: string;
  isFeatured: boolean;
  isPublished: boolean;
  status: "Published" | "Draft" | "Unpublished";
  displayOrder: number;
  updatedAt: string;
}

export interface CmsProject {
  id: number;
  order: number;
  title: string;
  category: string;
  description: string;
  tech: string;
  url: string;
  thumb: string;
  featured: boolean;
  status: "Published" | "Draft";
}

export interface CmsTechnology {
  id: number;
  order: number;
  name: string;
  category: string;
  icon?: string;
  fontType?: "display" | "headline";
  row: 1 | 2;
  accent?: boolean;
}

export interface CmsTeamMember {
  id: number;
  name: string;
  role: string;
  bio: string;
  photo: string;
  social?: string;
  links: { label: string; href: string }[];
}

export interface CmsFaq {
  id: number;
  q: string;
  a: string;
}

export type MessageStatus = "New" | "Read" | "In Progress" | "Replied" | "Closed";

export interface CmsMessage {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string;
  date: string;
  status: MessageStatus;
  body: string;
  source?: "contact" | "start-project" | "home";
  replies?: { text: string; sentAt: string; by: string }[];
}

export interface CmsTestimonial {
  id: number;
  client: string;
  company: string;
  quote: string;
  published: boolean;
}

export interface CmsMediaItem {
  id: string;
  name: string;
  type: "project" | "team" | "general";
  path: string;
  size: string;
  publicId?: string;
  source?: "local" | "cloudinary";
}

export interface CmsAdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  permissions: string;
  twoFactor: boolean;
  lastActive: string;
}

export interface CmsActivityLog {
  id: number;
  time: string;
  admin: string;
  action: string;
  entity: string;
  ip: string;
}

export interface WebsiteContent {
  heroEyebrow: string;
  heroBadge: string;
  heroHeadlineLine1: string;
  heroHeadlineLine2: string;
  heroHeadlineLine3: string;
  heroHeadlineLine4: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  servicesHeading: string;
  servicesSummary: string;
  whyUsHeadline: string;
  whyUsItems: { number: string; title: string; description: string }[];
  processSteps: { number: string; title: string; description: string }[];
  valuesItems: { title: string; description: string; highlight?: boolean }[];
  footerClosingHeadline: string;
  footerCopyright: string;
  status: "Published" | "Draft";
}

export interface WebsiteSettings {
  siteTitle: string;
  wordmark: string;
  metaDescription: string;
  contactEmail: string;
  phone: string;
  whatsapp: string;
  address: string;
  businessHoursWeekday: string;
  businessHoursSaturday: string;
  businessHoursSunday: string;
  instagramUrl: string;
  linkedinUrl: string;
}

export interface MonthlyVisitorStat {
  monthKey: string;
  label: string;
  uniqueVisitors: number;
  pageViews: number;
}

export interface VisitorAnalytics {
  totalUniqueVisitors: number;
  totalPageViews: number;
  knownVisitorIds: string[];
  monthly: MonthlyVisitorStat[];
  pageCounts: Record<string, number>;
}

export interface CmsDatabase {
  services: CmsService[];
  projects: CmsProject[];
  technologies: CmsTechnology[];
  team: CmsTeamMember[];
  faqs: CmsFaq[];
  messages: CmsMessage[];
  testimonials: CmsTestimonial[];
  media: CmsMediaItem[];
  admins: CmsAdminUser[];
  logs: CmsActivityLog[];
  content: WebsiteContent;
  settings: WebsiteSettings;
  monthlyInquiries: { month: string; count: number; highlight?: boolean }[];
  demandSplit: { label: string; percentage: number }[];
  visitorAnalytics: VisitorAnalytics;
}
