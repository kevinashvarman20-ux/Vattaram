export type UILanguage = "en" | "ta";
export type SpeechLanguage = "ta-IN" | "en-IN";
export type UserRole = "farmer" | "admin" | "expert";

export type VerificationStatus =
  | "verified"
  | "pending"
  | "rejected"
  | "clarification_required";

export type KnowledgeReviewStatus = "published" | "under_review" | "draft" | "archived";

export type KnowledgeCategory =
  | "crop_selection"
  | "cultivation"
  | "irrigation"
  | "pest_management"
  | "disease_awareness"
  | "weather"
  | "market_information"
  | "government_schemes";

export type ProductCategory =
  | "oilseed_crop"
  | "cereal_crop"
  | "fruit_crop"
  | "spice_crop"
  | "pulse_crop";

export interface District {
  id: string;
  nameEn: string;
  nameTa: string;
  state: string;
  recordedCount: number;
  verifiedCount: number;
  notesEn: string;
  notesTa: string;
}

export interface Product {
  id: string;
  code: string;
  standardNameEn: string;
  standardNameTa: string;
  category: ProductCategory;
  descriptionEn: string;
  descriptionTa: string;
  imageUrl?: string;
  isActive: boolean;
  isDemo: boolean;
}

export interface RegionalName {
  id: string;
  productId: string;
  districtId: string | null;
  localName: string;
  transliteration: string;
  language: "ta" | "en";
  nameType: "standard" | "regional" | "colloquial";
  verificationStatus: VerificationStatus;
  sourceEn: string;
  sourceTa: string;
  usageNotesEn: string;
  usageNotesTa: string;
  isDemo: boolean;
}

export interface VocabularyContribution {
  id: string;
  farmerName: string;
  productId: string;
  districtId: string | null;
  localName: string;
  language: "ta" | "en";
  description: string;
  status: VerificationStatus;
  submittedAt: string;
  reviewerRemarksEn?: string;
  reviewerRemarksTa?: string;
  isDemo: boolean;
}

export interface ValidationLogEntry {
  id: string;
  expression: string;
  productId: string;
  previousStatus: VerificationStatus;
  newStatus: VerificationStatus;
  reviewerName: string;
  reviewedAt: string;
  remarksEn: string;
  remarksTa: string;
}

export interface KnowledgeArticle {
  id: string;
  category: KnowledgeCategory;
  titleEn: string;
  titleTa: string;
  summaryEn: string;
  summaryTa: string;
  contentEn: string;
  contentTa: string;
  sourceName: string;
  reviewStatus: KnowledgeReviewStatus;
  updatedAt: string;
  isDemo: boolean;
}

export interface ConversationTurn {
  id: string;
  sender: "farmer" | "assistant";
  text: string;
  matchedProductId?: string;
  timestamp: string;
}

export interface ConversationSession {
  id: string;
  anonymizedRef: string;
  districtId: string | null;
  speechLanguage: SpeechLanguage;
  consentToStore: boolean;
  createdAt: string;
  topicEn: string;
  topicTa: string;
  turns: ConversationTurn[];
  isDemo: boolean;
}

export interface ExpertReferral {
  id: string;
  anonymizedFarmerId: string;
  districtId: string | null;
  category: KnowledgeCategory;
  priority: "normal" | "high";
  status: "open" | "in_review" | "answered";
  query: string;
  createdAt: string;
  expertResponse?: string;
  isDemo: boolean;
}

export interface FarmerRecord {
  id: string;
  name: string;
  phoneMasked: string;
  districtId: string | null;
  preferredLanguage: UILanguage;
  registeredAt: string;
  contributionCount: number;
  status: "active" | "inactive";
  isDemo: boolean;
}
