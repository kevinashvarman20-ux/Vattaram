import { apiRequest } from "@/services/apiClient";
import type {
  District,
  ExpertReferral,
  KnowledgeArticle,
  KnowledgeCategory,
  KnowledgeReviewStatus,
  Product,
  ProductCategory,
  RegionalName,
  SpeechLanguage,
  UILanguage,
  UserRole,
  VerificationStatus,
  VocabularyContribution,
} from "@/types/domain";

export interface ApiAuthMe {
  id: string;
  email: string | null;
  full_name: string;
  role: UserRole;
  district_id: string | null;
  preferred_language: UILanguage;
  speech_language: SpeechLanguage;
}

export interface ApiDistrict {
  id: string;
  name: string;
  name_ta: string | null;
  state: string;
}

export interface ApiProduct {
  id: string;
  code: string | null;
  standard_name_en: string;
  standard_name_ta: string;
  category: ProductCategory;
  description_en: string;
  description_ta: string;
  image_url: string | null;
  is_active: boolean;
}

export interface ApiRegionalName {
  id: string;
  product_id: string;
  district_id: string | null;
  expression: string;
  normalized_expression: string;
  language: "ta" | "en";
  expression_type: "standard" | "regional" | "colloquial";
  verification_status: VerificationStatus;
  source: string;
  is_seed_data: boolean;
  verification_notes: string | null;
}

export interface ApiContribution {
  id: string;
  farmer_id: string;
  expression: string;
  product_id: string;
  district_id: string | null;
  language: "ta" | "en";
  description: string;
  status: VerificationStatus;
  reviewer_notes: string | null;
  submitted_at: string | null;
}

export interface ApiKnowledge {
  id: string;
  title_en: string;
  title_ta: string;
  content_en: string;
  content_ta: string;
  category: KnowledgeArticle["category"];
  source_name: string;
  review_status: KnowledgeArticle["reviewStatus"];
  updated_at: string | null;
}

export interface ApiReferral {
  id: string;
  farmer_id: string;
  district_id: string | null;
  category: ExpertReferral["category"];
  priority: "normal" | "high";
  status: ExpertReferral["status"];
  query: string;
  expert_response: string | null;
  created_at: string | null;
}

export type ApiMatchStatus =
  | "verified"
  | "pending_verification"
  | "ambiguous"
  | "unknown";

export type ApiFarmerIntent =
  | "crop_identification"
  | "cultivation_guidance"
  | "irrigation"
  | "pest_or_disease"
  | "weather_or_market"
  | "general_agri_query";

export type ApiAIProviderStatus =
  | "ok"
  | "not_configured"
  | "unavailable"
  | "fallback_after_error";

export interface ApiMatchedExpressionDetail {
  id: string;
  expression: string;
  language: "ta" | "en";
  expression_type: "standard" | "regional" | "colloquial";
  verification_status: VerificationStatus;
  district_id: string | null;
  is_seed_data: boolean;
  match_score: number;
}

export interface ApiProductIdentifyCandidate {
  product: ApiProduct;
  matched_expressions: ApiMatchedExpressionDetail[];
  verified_alternatives: string[];
  pending_alternatives: string[];
  match_reason: string;
  confidence: "high" | "medium" | "low";
}

export interface ApiProductIdentifyResponse {
  query: string;
  normalized_query: string;
  detected_language: "ta" | "en";
  intent: ApiFarmerIntent;
  match_status: ApiMatchStatus;
  clarification_needed: boolean;
  clarification_prompt_ta: string | null;
  clarification_prompt_en: string | null;
  offer_contribution: boolean;
  candidates: ApiProductIdentifyCandidate[];
}

export interface ApiKnowledgeCitation {
  id: string;
  title_en: string;
  title_ta: string;
  content_en: string;
  content_ta: string;
  category: KnowledgeCategory;
  source_name: string;
  source_url: string | null;
  review_status: KnowledgeReviewStatus;
}

export interface ApiAssistantChatResponse {
  query: string;
  response_text: string;
  response_language: "ta" | "en";
  intent: ApiFarmerIntent;
  session_id: string | null;
  messages_persisted: boolean;
  identification: ApiProductIdentifyResponse;
  knowledge_sources: ApiKnowledgeCitation[];
  recommend_expert_referral: boolean;
  safety_note: string | null;
  ai_provider_status: ApiAIProviderStatus;
  model_used: string | null;
}

export interface ApiConversationSession {
  id: string;
  farmer_id: string;
  title: string;
  consent_to_store: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface ApiConversationMessage {
  id: string;
  session_id: string;
  sender: "farmer" | "assistant";
  message_text: string;
  language: SpeechLanguage;
  created_at: string | null;
}

export interface ApiVerificationLog {
  id: string;
  regional_name_id: string | null;
  contribution_id: string | null;
  reviewer_id: string;
  previous_status: VerificationStatus;
  new_status: VerificationStatus;
  notes: string;
  expression: string | null;
  product_id: string | null;
  created_at: string | null;
}

export interface ApiFarmerSummary {
  id: string;
  full_name: string;
  phone_masked: string;
  district_id: string | null;
  preferred_language: UILanguage;
  is_active: boolean;
  created_at: string | null;
}

export interface ApiAdminConsentedConversation {
  id: string;
  anonymized_ref: string;
  title: string;
  consent_to_store: boolean;
  created_at: string | null;
  messages: ApiConversationMessage[];
}

export function mapDistrict(d: ApiDistrict): District {
  return {
    id: d.id,
    nameEn: d.name,
    nameTa: d.name_ta || d.name,
    state: d.state,
    recordedCount: 0,
    verifiedCount: 0,
    notesEn: "District configured in Supabase.",
    notesTa: "Supabase தரவுத்தளத்தில் அமைக்கப்பட்ட மாவட்டம்.",
  };
}

export function mapProduct(p: ApiProduct): Product {
  return {
    id: p.id,
    code: p.code || p.id.slice(0, 8).toUpperCase(),
    standardNameEn: p.standard_name_en,
    standardNameTa: p.standard_name_ta,
    category: p.category,
    descriptionEn: p.description_en,
    descriptionTa: p.description_ta,
    imageUrl: p.image_url || undefined,
    isActive: p.is_active,
    isDemo: false,
  };
}

export function mapRegionalName(rn: ApiRegionalName): RegionalName {
  return {
    id: rn.id,
    productId: rn.product_id,
    districtId: rn.district_id,
    localName: rn.expression,
    transliteration: rn.normalized_expression,
    language: rn.language,
    nameType: rn.expression_type,
    verificationStatus: rn.verification_status,
    sourceEn: rn.source,
    sourceTa: rn.source,
    usageNotesEn: rn.verification_notes || rn.source,
    usageNotesTa: rn.verification_notes || rn.source,
    isDemo: rn.is_seed_data,
  };
}

export function mapContribution(c: ApiContribution): VocabularyContribution {
  return {
    id: c.id,
    farmerName: "Authenticated Farmer",
    productId: c.product_id,
    districtId: c.district_id,
    localName: c.expression,
    language: c.language,
    description: c.description,
    status: c.status,
    submittedAt: (c.submitted_at || "").slice(0, 10),
    reviewerRemarksEn: c.reviewer_notes || undefined,
    reviewerRemarksTa: c.reviewer_notes || undefined,
    isDemo: false,
  };
}

export function mapKnowledge(k: ApiKnowledge): KnowledgeArticle {
  return {
    id: k.id,
    category: k.category,
    titleEn: k.title_en,
    titleTa: k.title_ta,
    summaryEn: k.content_en.slice(0, 110),
    summaryTa: k.content_ta.slice(0, 110),
    contentEn: k.content_en,
    contentTa: k.content_ta,
    sourceName: k.source_name,
    reviewStatus: k.review_status,
    updatedAt: (k.updated_at || "").slice(0, 10),
    isDemo: false,
  };
}

export function mapReferral(r: ApiReferral): ExpertReferral {
  return {
    id: r.id,
    anonymizedFarmerId: r.farmer_id.slice(0, 8),
    districtId: r.district_id,
    category: r.category,
    priority: r.priority,
    status: r.status,
    query: r.query,
    createdAt: (r.created_at || "").slice(0, 10),
    expertResponse: r.expert_response || undefined,
    isDemo: false,
  };
}

export const vattaramApi = {
  getAuthMe: () => apiRequest<ApiAuthMe>("/auth/me", { method: "GET" }),
  updateProfile: (payload: {
    full_name?: string;
    phone?: string | null;
    district_id?: string | null;
    preferred_language?: UILanguage;
    speech_language?: SpeechLanguage;
  }) =>
    apiRequest<ApiAuthMe>("/profiles/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  listDistricts: () =>
    apiRequest<ApiDistrict[]>("/districts", { method: "GET", skipAuth: true }),

  listProducts: () => apiRequest<ApiProduct[]>("/products", { method: "GET" }),
  createProduct: (payload: {
    code?: string;
    standard_name_en: string;
    standard_name_ta: string;
    category: ProductCategory;
    description_en: string;
    description_ta: string;
    is_active: boolean;
  }) =>
    apiRequest<ApiProduct>("/products", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProduct: (
    id: string,
    payload: Partial<{
      code: string;
      standard_name_en: string;
      standard_name_ta: string;
      category: ProductCategory;
      description_en: string;
      description_ta: string;
      is_active: boolean;
    }>,
  ) =>
    apiRequest<ApiProduct>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  listVocabulary: (includeUnverified = false) =>
    apiRequest<ApiRegionalName[]>(
      `/vocabulary?include_unverified=${String(includeUnverified)}`,
      { method: "GET" },
    ),
  searchVocabulary: (q: string) =>
    apiRequest<ApiRegionalName[]>(
      `/vocabulary/search?q=${encodeURIComponent(q)}`,
      { method: "GET" },
    ),

  submitContribution: (payload: {
    expression: string;
    product_id: string;
    district_id: string | null;
    language: "ta" | "en";
    description: string;
  }) =>
    apiRequest<ApiContribution>("/contributions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listMyContributions: () =>
    apiRequest<ApiContribution[]>("/contributions/me", { method: "GET" }),

  updateVocabularyStatus: (
    id: string,
    status: VerificationStatus,
    notes = "",
  ) =>
    apiRequest<ApiRegionalName>(`/vocabulary/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, notes }),
    }),
  listVerificationHistory: () =>
    apiRequest<ApiVerificationLog[]>("/verification/history", { method: "GET" }),
  listPendingVerifications: () =>
    apiRequest<ApiContribution[]>("/verification/pending", { method: "GET" }),
  approveContribution: (id: string, notes: string) =>
    apiRequest(`/verification/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({ notes }),
    }),
  rejectContribution: (id: string, notes: string) =>
    apiRequest(`/verification/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ notes }),
    }),
  requestClarification: (id: string, notes: string) =>
    apiRequest(`/verification/${id}/request-clarification`, {
      method: "POST",
      body: JSON.stringify({ notes }),
    }),

  listKnowledge: (params?: {
    category?: string;
    q?: string;
    includeUnpublished?: boolean;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.category && params.category !== "all") {
      searchParams.set("category", params.category);
    }
    if (params?.q && params.q.trim()) {
      searchParams.set("q", params.q.trim());
    }
    if (params?.includeUnpublished) {
      searchParams.set("include_unpublished", "true");
    }
    const qs = searchParams.toString();
    return apiRequest<ApiKnowledge[]>(`/knowledge${qs ? `?${qs}` : ""}`, {
      method: "GET",
    });
  },
  createKnowledge: (payload: {
    title_en: string;
    title_ta: string;
    content_en: string;
    content_ta: string;
    category: KnowledgeCategory;
    source_name: string;
    review_status: KnowledgeReviewStatus;
  }) =>
    apiRequest<ApiKnowledge>("/knowledge", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateKnowledge: (
    id: string,
    payload: Partial<{
      title_en: string;
      title_ta: string;
      content_en: string;
      content_ta: string;
      category: KnowledgeCategory;
      source_name: string;
      review_status: KnowledgeReviewStatus;
    }>,
  ) =>
    apiRequest<ApiKnowledge>(`/knowledge/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  listMyReferrals: () =>
    apiRequest<ApiReferral[]>("/referrals/me", { method: "GET" }),
  listAllReferrals: () =>
    apiRequest<ApiReferral[]>("/referrals", { method: "GET" }),
  createReferral: (payload: {
    query: string;
    category: KnowledgeCategory;
    district_id?: string | null;
    priority?: "normal" | "high";
  }) =>
    apiRequest<ApiReferral>("/referrals", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  respondReferral: (id: string, expert_response: string) =>
    apiRequest<ApiReferral>(`/referrals/${id}/respond`, {
      method: "POST",
      body: JSON.stringify({ expert_response }),
    }),

  listFarmers: () =>
    apiRequest<ApiFarmerSummary[]>("/profiles/farmers", { method: "GET" }),
  listConsentedConversations: () =>
    apiRequest<ApiAdminConsentedConversation[]>("/conversations/consented", {
      method: "GET",
    }),

  identifyAssistant: (payload: { query: string; district_id?: string | null }) =>
    apiRequest<ApiProductIdentifyResponse>("/assistant/identify", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  chatAssistant: (payload: {
    query: string;
    district_id?: string | null;
    response_language: "ta" | "en";
    session_id?: string | null;
    consent_to_store: boolean;
  }) =>
    apiRequest<ApiAssistantChatResponse>("/assistant/chat", {
      method: "POST",
      timeoutMs: 35000,
      body: JSON.stringify(payload),
    }),

  createConversation: (payload: { title: string; consent_to_store: boolean }) =>
    apiRequest<ApiConversationSession>("/conversations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listConversations: () =>
    apiRequest<ApiConversationSession[]>("/conversations", { method: "GET" }),

  getConversationMessages: (sessionId: string) =>
    apiRequest<ApiConversationMessage[]>(
      `/conversations/${sessionId}/messages`,
      { method: "GET" },
    ),

  updateConversationConsent: (sessionId: string, consent_to_store: boolean) =>
    apiRequest<ApiConversationSession>(`/conversations/${sessionId}/consent`, {
      method: "PATCH",
      body: JSON.stringify({ consent_to_store }),
    }),
};
