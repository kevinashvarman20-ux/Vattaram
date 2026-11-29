import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  DEMO_CONTRIBUTIONS,
  DEMO_CONVERSATIONS,
  DEMO_DISTRICTS,
  DEMO_FARMERS,
  DEMO_KNOWLEDGE_ARTICLES,
  DEMO_PRODUCTS,
  DEMO_REFERRALS,
  DEMO_REGIONAL_NAMES,
  DEMO_VALIDATION_LOGS,
} from "@/data/demoData";
import i18n from "@/i18n";
import {
  ApiClientError,
  registerAuthExpiredHandler,
} from "@/services/apiClient";
import { isSupabaseEnabled, supabase } from "@/services/supabaseClient";
import {
  mapContribution,
  mapDistrict,
  mapKnowledge,
  mapProduct,
  mapReferral,
  mapRegionalName,
  vattaramApi,
} from "@/services/vattaramApi";
import type {
  ConversationSession,
  District,
  ExpertReferral,
  FarmerRecord,
  KnowledgeArticle,
  Product,
  RegionalName,
  SpeechLanguage,
  UILanguage,
  UserRole,
  ValidationLogEntry,
  VerificationStatus,
  VocabularyContribution,
} from "@/types/domain";

const UI_LANG_STORAGE_KEY = "vattaram_ui_language";
const SPEECH_LANG_STORAGE_KEY = "vattaram_speech_language";
const DISTRICT_STORAGE_KEY = "vattaram_selected_district";
const CONSENT_STORAGE_KEY = "vattaram_conversation_consent";
const AUTO_SPEAK_STORAGE_KEY = "vattaram_auto_play_speech";

interface SessionUser {
  id?: string;
  name: string;
  role: UserRole;
  email: string;
  districtId: string;
}

interface SignUpPayload {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  districtId: string;
  preferredLanguage: UILanguage;
}

interface AppSettingsContextValue {
  uiLanguage: UILanguage;
  setUiLanguage: (lang: UILanguage) => void;
  toggleUiLanguage: () => void;
  speechLanguage: SpeechLanguage;
  setSpeechLanguage: (lang: SpeechLanguage) => void;
  selectedDistrictId: string;
  setSelectedDistrictId: (districtId: string) => void;
  consentToStore: boolean;
  setConsentToStore: (value: boolean) => void;
  autoPlaySpeech: boolean;
  setAutoPlaySpeech: (value: boolean) => void;
  currentUser: SessionUser;
  setDemoRole: (role: UserRole, name?: string) => void;

  // Phase 3 live Supabase & FastAPI connection status
  isSupabaseMode: boolean;
  hasResolvedAuth: boolean;
  isLiveBackend: boolean;
  isAuthenticated: boolean;
  isLoadingData: boolean;
  dataError: string | null;
  refreshLiveData: () => Promise<void>;
  signInWithSupabase: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; role?: UserRole; error?: string }>;
  signUpWithSupabase: (
    payload: SignUpPayload,
  ) => Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }>;
  requestPasswordReset: (
    email: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  saveProfileUpdates: (payload: {
    fullName?: string;
    districtId?: string;
    preferredLanguage?: UILanguage;
    speechLanguage?: SpeechLanguage;
  }) => Promise<boolean>;

  districts: District[];
  products: Product[];
  regionalNames: RegionalName[];
  contributions: VocabularyContribution[];
  validationLogs: ValidationLogEntry[];
  knowledgeArticles: KnowledgeArticle[];
  conversations: ConversationSession[];
  referrals: ExpertReferral[];
  farmers: FarmerRecord[];

  addProduct: (product: Omit<Product, "id" | "isDemo">) => Promise<boolean>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;
  submitContribution: (
    payload: Omit<
      VocabularyContribution,
      "id" | "status" | "submittedAt" | "farmerName" | "isDemo"
    >,
  ) => Promise<boolean>;
  reviewContribution: (
    contributionId: string,
    nextStatus: VerificationStatus,
    remarks: string,
    reviewerRole: "admin" | "expert",
  ) => Promise<boolean>;
  updateRegionalNameStatus: (
    regionalNameId: string,
    nextStatus: VerificationStatus,
    remarks: string,
    reviewerRole: "admin" | "expert",
  ) => Promise<boolean>;
  addOrUpdateKnowledge: (article: KnowledgeArticle) => Promise<boolean>;
  answerReferral: (referralId: string, responseText: string) => Promise<boolean>;
  submitReferral: (payload: {
    query: string;
    category: KnowledgeArticle["category"];
    districtId: string | null;
    priority?: "normal" | "high";
  }) => Promise<boolean>;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

function readStoredUiLanguage(): UILanguage {
  try {
    const saved = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
    return saved === "ta" ? "ta" : "en";
  } catch {
    return "en";
  }
}

function readStoredSpeechLanguage(): SpeechLanguage {
  try {
    const saved = window.localStorage.getItem(SPEECH_LANG_STORAGE_KEY);
    return saved === "en-IN" ? "en-IN" : "ta-IN";
  } catch {
    return "ta-IN";
  }
}

function readStoredDistrict(supabaseMode: boolean): string {
  try {
    const saved = window.localStorage.getItem(DISTRICT_STORAGE_KEY) || "";
    if (supabaseMode) {
      return saved.startsWith("dist-") ? "" : saved;
    }
    return saved || "dist-tirunelveli";
  } catch {
    return supabaseMode ? "" : "dist-tirunelveli";
  }
}

function readStoredConsent(): boolean {
  try {
    const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return saved === null ? true : saved === "true";
  } catch {
    return true;
  }
}

function readStoredAutoSpeak(): boolean {
  try {
    const saved = window.localStorage.getItem(AUTO_SPEAK_STORAGE_KEY);
    return saved === "true";
  } catch {
    return false;
  }
}

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const isSupabaseMode = isSupabaseEnabled();

  const [uiLanguage, setUiLanguageState] = useState<UILanguage>(
    readStoredUiLanguage,
  );
  const [speechLanguage, setSpeechLanguageState] = useState<SpeechLanguage>(
    readStoredSpeechLanguage,
  );
  const [selectedDistrictId, setSelectedDistrictIdState] = useState<string>(() =>
    readStoredDistrict(isSupabaseMode),
  );
  const selectedDistrictRef = useRef(selectedDistrictId);

  useEffect(() => {
    selectedDistrictRef.current = selectedDistrictId;
  }, [selectedDistrictId]);
  const [consentToStore, setConsentToStoreState] =
    useState<boolean>(readStoredConsent);
  const [autoPlaySpeech, setAutoPlaySpeechState] =
    useState<boolean>(readStoredAutoSpeak);

  const [hasResolvedAuth, setHasResolvedAuth] = useState(!isSupabaseMode);
  const [isLiveBackend, setIsLiveBackend] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<SessionUser>({
    name: isSupabaseMode ? "Guest Visitor" : "Muthukumar (Demo Farmer)",
    role: "farmer",
    email: isSupabaseMode ? "" : "demo.farmer@vattaram.local",
    districtId: isSupabaseMode ? "" : "dist-tirunelveli",
  });

  const [districts, setDistricts] = useState<District[]>(() =>
    isSupabaseMode ? [] : DEMO_DISTRICTS,
  );
  const [products, setProducts] = useState<Product[]>(() =>
    isSupabaseMode ? [] : DEMO_PRODUCTS,
  );
  const [regionalNames, setRegionalNames] = useState<RegionalName[]>(() =>
    isSupabaseMode ? [] : DEMO_REGIONAL_NAMES,
  );
  const [contributions, setContributions] = useState<VocabularyContribution[]>(
    () => (isSupabaseMode ? [] : DEMO_CONTRIBUTIONS),
  );
  const [validationLogs, setValidationLogs] = useState<ValidationLogEntry[]>(
    () => (isSupabaseMode ? [] : DEMO_VALIDATION_LOGS),
  );
  const [knowledgeArticles, setKnowledgeArticles] = useState<
    KnowledgeArticle[]
  >(() => (isSupabaseMode ? [] : DEMO_KNOWLEDGE_ARTICLES));
  const [conversations, setConversations] = useState<ConversationSession[]>(
    () => (isSupabaseMode ? [] : DEMO_CONVERSATIONS),
  );
  const [referrals, setReferrals] = useState<ExpertReferral[]>(() =>
    isSupabaseMode ? [] : DEMO_REFERRALS,
  );
  const [farmers, setFarmers] = useState<FarmerRecord[]>(() =>
    isSupabaseMode ? [] : DEMO_FARMERS,
  );

  useEffect(() => {
    void i18n.changeLanguage(uiLanguage);
    document.documentElement.lang = uiLanguage;
    if (uiLanguage === "ta") {
      document.documentElement.classList.add("lang-ta");
    } else {
      document.documentElement.classList.remove("lang-ta");
    }
    try {
      window.localStorage.setItem(UI_LANG_STORAGE_KEY, uiLanguage);
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }, [uiLanguage]);

  const refreshLiveData = useCallback(async () => {
    if (!supabase) return;
    setIsLoadingData(true);
    setDataError(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const hasSession = Boolean(sessionData.session);
      setIsAuthenticated(hasSession);

      let resolvedRole: UserRole = "farmer";
      let resolvedSpeechLanguage: SpeechLanguage = "ta-IN";
      let meProfile: Awaited<ReturnType<typeof vattaramApi.getAuthMe>> | null =
        null;
      if (hasSession) {
        meProfile = await vattaramApi.getAuthMe();
        resolvedRole = meProfile.role;
        resolvedSpeechLanguage = meProfile.speech_language;
        setUiLanguageState(meProfile.preferred_language);
        setSpeechLanguageState(meProfile.speech_language);
      }

      const isStaff =
        hasSession && (resolvedRole === "admin" || resolvedRole === "expert");
      const isAdmin = hasSession && resolvedRole === "admin";

      const [apiDistricts, apiProducts, apiVocabulary, apiKnowledge] =
        await Promise.all([
          vattaramApi.listDistricts(),
          vattaramApi.listProducts(),
          vattaramApi.listVocabulary(isStaff),
          vattaramApi.listKnowledge({ includeUnpublished: isStaff }),
        ]);

      const mappedDistricts = apiDistricts.map(mapDistrict);
      const currentDist = selectedDistrictRef.current;
      const validProfileDist =
        meProfile?.district_id &&
        mappedDistricts.some((d) => d.id === meProfile.district_id)
          ? meProfile.district_id
          : "";
      const validStoredDist =
        currentDist && mappedDistricts.some((d) => d.id === currentDist)
          ? currentDist
          : "";
      const resolvedDistrictId =
        validProfileDist || validStoredDist || mappedDistricts[0]?.id || "";

      if (resolvedDistrictId !== currentDist) {
        selectedDistrictRef.current = resolvedDistrictId;
        setSelectedDistrictIdState(resolvedDistrictId);
        try {
          if (resolvedDistrictId) {
            window.localStorage.setItem(
              DISTRICT_STORAGE_KEY,
              resolvedDistrictId,
            );
          } else {
            window.localStorage.removeItem(DISTRICT_STORAGE_KEY);
          }
        } catch {
          // Ignore storage errors.
        }
      }

      if (meProfile) {
        setCurrentUser({
          id: meProfile.id,
          name: meProfile.full_name,
          role: meProfile.role,
          email: meProfile.email || "",
          districtId: resolvedDistrictId,
        });
      }

      setDistricts(mappedDistricts);
      setProducts(apiProducts.map(mapProduct));
      setRegionalNames(apiVocabulary.map(mapRegionalName));
      setKnowledgeArticles(apiKnowledge.map(mapKnowledge));

      if (hasSession) {
        if (isStaff) {
          const [apiContribs, apiReferrals, apiHistory] = await Promise.all([
            vattaramApi.listPendingVerifications(),
            vattaramApi.listAllReferrals(),
            vattaramApi.listVerificationHistory(),
          ]);
          setContributions(apiContribs.map(mapContribution));
          setReferrals(apiReferrals.map(mapReferral));
          setValidationLogs(
            apiHistory.map((item) => ({
              id: item.id,
              expression: item.expression || item.regional_name_id || "—",
              productId: item.product_id || "",
              previousStatus: item.previous_status,
              newStatus: item.new_status,
              reviewerName: item.reviewer_id.slice(0, 8),
              reviewedAt: (item.created_at || "").slice(0, 10),
              remarksEn: item.notes,
              remarksTa: item.notes,
            })),
          );

          if (isAdmin) {
            const [apiFarmers, apiAdminConvs] = await Promise.all([
              vattaramApi.listFarmers(),
              vattaramApi.listConsentedConversations(),
            ]);
            setFarmers(
              apiFarmers.map((f) => ({
                id: f.id,
                name: f.full_name,
                phoneMasked: f.phone_masked,
                districtId: f.district_id,
                preferredLanguage: f.preferred_language,
                registeredAt: (f.created_at || "").slice(0, 10),
                contributionCount: apiContribs.filter(
                  (c) => c.farmer_id === f.id,
                ).length,
                status: f.is_active ? "active" : "inactive",
                isDemo: false,
              })),
            );
            setConversations(
              apiAdminConvs.map((c) => ({
                id: c.id,
                anonymizedRef: c.anonymized_ref,
                districtId: null,
                speechLanguage:
                  c.messages[0]?.language || resolvedSpeechLanguage,
                consentToStore: c.consent_to_store,
                createdAt: (c.created_at || "").slice(0, 10),
                topicEn: c.title,
                topicTa: c.title,
                turns: c.messages.map((m) => ({
                  id: m.id,
                  sender: m.sender,
                  text: m.message_text,
                  timestamp: (m.created_at || "").slice(0, 19),
                })),
                isDemo: false,
              })),
            );
          } else {
            setFarmers([]);
            setConversations([]);
          }
        } else {
          const [apiContribs, apiReferrals, apiConversations] =
            await Promise.all([
              vattaramApi.listMyContributions(),
              vattaramApi.listMyReferrals(),
              vattaramApi.listConversations(),
            ]);
          setContributions(apiContribs.map(mapContribution));
          setReferrals(apiReferrals.map(mapReferral));
          setValidationLogs([]);
          setFarmers([]);
          setConversations(
            apiConversations.map((c) => ({
              id: c.id,
              anonymizedRef: c.farmer_id.slice(0, 8),
              districtId: resolvedDistrictId || null,
              speechLanguage: resolvedSpeechLanguage,
              consentToStore: c.consent_to_store,
              createdAt: (c.created_at || "").slice(0, 10),
              topicEn: c.title,
              topicTa: c.title,
              turns: [],
              isDemo: false,
            })),
          );
        }
      } else {
        setContributions([]);
        setReferrals([]);
        setValidationLogs([]);
        setFarmers([]);
        setConversations([]);
      }

      setIsLiveBackend(true);
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Unable to load live backend data.";
      setDataError(message);
      setIsLiveBackend(false);
    } finally {
      setIsLoadingData(false);
      setHasResolvedAuth(true);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;

    registerAuthExpiredHandler(() => {
      setIsAuthenticated(false);
      toast.error(i18n.t("common:toast.authExpired"));
      if (supabase) {
        void supabase.auth.signOut();
      }
    });

    let active = true;
    void Promise.resolve().then(() => {
      if (active) void refreshLiveData();
    });

    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      void refreshLiveData();
    });

    return () => {
      active = false;
      registerAuthExpiredHandler(null);
      listener.subscription.unsubscribe();
    };
  }, [refreshLiveData]);

  const setUiLanguage = useCallback((lang: UILanguage) => {
    setUiLanguageState(lang);
  }, []);

  const toggleUiLanguage = useCallback(() => {
    setUiLanguageState((prev) => (prev === "en" ? "ta" : "en"));
  }, []);

  const setSpeechLanguage = useCallback((lang: SpeechLanguage) => {
    setSpeechLanguageState(lang);
    try {
      window.localStorage.setItem(SPEECH_LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const setSelectedDistrictId = useCallback((districtId: string) => {
    setSelectedDistrictIdState(districtId);
    setCurrentUser((prev) => ({ ...prev, districtId }));
    try {
      window.localStorage.setItem(DISTRICT_STORAGE_KEY, districtId);
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const setConsentToStore = useCallback((value: boolean) => {
    setConsentToStoreState(value);
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, String(value));
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const setAutoPlaySpeech = useCallback((value: boolean) => {
    setAutoPlaySpeechState(value);
    try {
      window.localStorage.setItem(AUTO_SPEAK_STORAGE_KEY, String(value));
    } catch {
      // Ignore storage errors.
    }
  }, []);

  const setDemoRole = useCallback(
    (role: UserRole, customName?: string) => {
      const defaults: Record<UserRole, { name: string; email: string }> = {
        farmer: {
          name: "Muthukumar (Demo Farmer)",
          email: "demo.farmer@vattaram.local",
        },
        admin: {
          name: "Kavitha (Demo Admin)",
          email: "demo.admin@vattaram.local",
        },
        expert: {
          name: "Dr. Aravind (Demo Expert)",
          email: "demo.expert@vattaram.local",
        },
      };
      setCurrentUser({
        role,
        name: customName?.trim() || defaults[role].name,
        email: defaults[role].email,
        districtId: selectedDistrictId,
      });
    },
    [selectedDistrictId],
  );

  const signInWithSupabase = useCallback(
    async (
      email: string,
      password: string,
    ): Promise<{ ok: boolean; role?: UserRole; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: "Supabase not configured." };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      try {
        const me = await vattaramApi.getAuthMe();
        await refreshLiveData();
        return { ok: true, role: me.role };
      } catch (apiErr) {
        const message =
          apiErr instanceof Error ? apiErr.message : "Failed to verify role.";
        return { ok: false, error: message };
      }
    },
    [refreshLiveData],
  );

  const signUpWithSupabase = useCallback(
    async (
      payload: SignUpPayload,
    ): Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: "Supabase not configured." };
      }
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            full_name: payload.fullName,
            phone: payload.phone,
            district_id: payload.districtId,
            preferred_language: payload.preferredLanguage,
            speech_language: speechLanguage,
          },
        },
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      if (!data.session) {
        return { ok: true, needsConfirmation: true };
      }
      await refreshLiveData();
      return { ok: true, needsConfirmation: false };
    },
    [refreshLiveData, speechLanguage],
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: "Supabase not configured." };
      }
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setIsAuthenticated(false);
    setDemoRole("farmer");
  }, [setDemoRole]);

  const saveProfileUpdates = useCallback(
    async (payload: {
      fullName?: string;
      districtId?: string;
      preferredLanguage?: UILanguage;
      speechLanguage?: SpeechLanguage;
    }): Promise<boolean> => {
      if (!isLiveBackend || !isAuthenticated) {
        return true;
      }
      try {
        await vattaramApi.updateProfile({
          full_name: payload.fullName,
          district_id: payload.districtId || null,
          preferred_language: payload.preferredLanguage,
          speech_language: payload.speechLanguage,
        });
        await refreshLiveData();
        return true;
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : i18n.t("common:toast.apiError");
        toast.error(msg);
        return false;
      }
    },
    [isLiveBackend, isAuthenticated, refreshLiveData],
  );

  const addProduct = useCallback(
    async (product: Omit<Product, "id" | "isDemo">): Promise<boolean> => {
      if (isLiveBackend && isAuthenticated) {
        try {
          const created = await vattaramApi.createProduct({
            code: product.code,
            standard_name_en: product.standardNameEn,
            standard_name_ta: product.standardNameTa,
            category: product.category,
            description_en: product.descriptionEn,
            description_ta: product.descriptionTa,
            is_active: product.isActive,
          });
          setProducts((prev) => [mapProduct(created), ...prev]);
          return true;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : i18n.t("common:toast.apiError"),
          );
          return false;
        }
      }

      setProducts((prev) => [
        {
          ...product,
          id: `prod-${Date.now()}`,
          isDemo: true,
        },
        ...prev,
      ]);
      return true;
    },
    [isLiveBackend, isAuthenticated],
  );

  const updateProduct = useCallback(
    async (id: string, patch: Partial<Product>): Promise<boolean> => {
      if (isLiveBackend && isAuthenticated) {
        try {
          const updated = await vattaramApi.updateProduct(id, {
            code: patch.code,
            standard_name_en: patch.standardNameEn,
            standard_name_ta: patch.standardNameTa,
            category: patch.category,
            description_en: patch.descriptionEn,
            description_ta: patch.descriptionTa,
            is_active: patch.isActive,
          });
          setProducts((prev) =>
            prev.map((item) => (item.id === id ? mapProduct(updated) : item)),
          );
          return true;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : i18n.t("common:toast.apiError"),
          );
          return false;
        }
      }

      setProducts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
      return true;
    },
    [isLiveBackend, isAuthenticated],
  );

  const deleteProduct = useCallback(
    async (id: string): Promise<boolean> => {
      if (isLiveBackend && isAuthenticated) {
        try {
          await vattaramApi.updateProduct(id, { is_active: false });
          setProducts((prev) => prev.filter((item) => item.id !== id));
          return true;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : i18n.t("common:toast.apiError"),
          );
          return false;
        }
      }
      setProducts((prev) => prev.filter((item) => item.id !== id));
      return true;
    },
    [isLiveBackend, isAuthenticated],
  );

  const submitContribution = useCallback(
    async (
      payload: Omit<
        VocabularyContribution,
        "id" | "status" | "submittedAt" | "farmerName" | "isDemo"
      >,
    ): Promise<boolean> => {
      if (isLiveBackend && isAuthenticated) {
        try {
          const created = await vattaramApi.submitContribution({
            expression: payload.localName,
            product_id: payload.productId,
            district_id: payload.districtId,
            language: payload.language,
            description: payload.description,
          });
          setContributions((prev) => [mapContribution(created), ...prev]);
          return true;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : i18n.t("common:toast.apiError"),
          );
          return false;
        }
      }

      const today = new Date().toISOString().slice(0, 10);
      setContributions((prev) => [
        {
          ...payload,
          id: `contrib-${Date.now()}`,
          farmerName: currentUser.name,
          status: "pending",
          submittedAt: today,
          isDemo: true,
        },
        ...prev,
      ]);
      return true;
    },
    [isLiveBackend, isAuthenticated, currentUser.name],
  );

  const reviewContribution = useCallback(
    async (
      contributionId: string,
      nextStatus: VerificationStatus,
      remarks: string,
      reviewerRole: "admin" | "expert",
    ): Promise<boolean> => {
      if (isLiveBackend && isAuthenticated) {
        try {
          if (nextStatus === "verified") {
            await vattaramApi.approveContribution(contributionId, remarks);
          } else if (nextStatus === "rejected") {
            await vattaramApi.rejectContribution(contributionId, remarks);
          } else {
            await vattaramApi.requestClarification(contributionId, remarks);
          }
          await refreshLiveData();
          return true;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : i18n.t("common:toast.apiError"),
          );
          return false;
        }
      }

      const target = contributions.find((c) => c.id === contributionId);
      if (!target) return false;

      const today = new Date().toISOString().slice(0, 10);
      setContributions((prev) =>
        prev.map((item) =>
          item.id === contributionId
            ? {
                ...item,
                status: nextStatus,
                reviewerRemarksEn: remarks,
                reviewerRemarksTa: remarks,
              }
            : item,
        ),
      );

      setValidationLogs((prev) => [
        {
          id: `vlog-${Date.now()}`,
          expression: target.localName,
          productId: target.productId,
          previousStatus: target.status,
          newStatus: nextStatus,
          reviewerName:
            reviewerRole === "expert"
              ? "Agri Expert Reviewer (Demo)"
              : "Platform Admin (Demo)",
          reviewedAt: today,
          remarksEn: remarks || `Status updated to ${nextStatus}`,
          remarksTa: remarks || `நிலை மாற்றப்பட்டது: ${nextStatus}`,
        },
        ...prev,
      ]);

      if (nextStatus === "verified") {
        setRegionalNames((prev) => {
          const exists = prev.some(
            (rn) =>
              rn.productId === target.productId &&
              rn.localName === target.localName,
          );
          if (exists) {
            return prev.map((rn) =>
              rn.productId === target.productId &&
              rn.localName === target.localName
                ? {
                    ...rn,
                    verificationStatus: "verified",
                    districtId: target.districtId ?? rn.districtId,
                  }
                : rn,
            );
          }
          return [
            {
              id: `rn-${Date.now()}`,
              productId: target.productId,
              districtId: target.districtId,
              localName: target.localName,
              transliteration: target.localName,
              language: target.language,
              nameType: "regional",
              verificationStatus: "verified",
              sourceEn: "Demo Farmer Contribution (Reviewed in UI)",
              sourceTa: "மாதிரி விவசாயி பங்களிப்பு (சரிபார்க்கப்பட்டது)",
              usageNotesEn: target.description,
              usageNotesTa: target.description,
              isDemo: true,
            },
            ...prev,
          ];
        });
      }
      return true;
    },
    [isLiveBackend, isAuthenticated, refreshLiveData, contributions],
  );

  const updateRegionalNameStatus = useCallback(
    async (
      regionalNameId: string,
      nextStatus: VerificationStatus,
      remarks: string,
      reviewerRole: "admin" | "expert",
    ): Promise<boolean> => {
      if (isLiveBackend && isAuthenticated) {
        try {
          await vattaramApi.updateVocabularyStatus(
            regionalNameId,
            nextStatus,
            remarks,
          );
          await refreshLiveData();
          return true;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : i18n.t("common:toast.apiError"),
          );
          return false;
        }
      }

      const target = regionalNames.find((rn) => rn.id === regionalNameId);
      if (!target) return false;

      const today = new Date().toISOString().slice(0, 10);
      setRegionalNames((prev) =>
        prev.map((item) =>
          item.id === regionalNameId
            ? { ...item, verificationStatus: nextStatus }
            : item,
        ),
      );
      setValidationLogs((prev) => [
        {
          id: `vlog-${Date.now()}`,
          expression: target.localName,
          productId: target.productId,
          previousStatus: target.verificationStatus,
          newStatus: nextStatus,
          reviewerName:
            reviewerRole === "expert"
              ? "Agri Expert Reviewer (Demo)"
              : "Platform Admin (Demo)",
          reviewedAt: today,
          remarksEn: remarks || `Status updated to ${nextStatus}`,
          remarksTa: remarks || `நிலை மாற்றப்பட்டது: ${nextStatus}`,
        },
        ...prev,
      ]);
      return true;
    },
    [isLiveBackend, isAuthenticated, refreshLiveData, regionalNames],
  );

  const addOrUpdateKnowledge = useCallback(
    async (article: KnowledgeArticle): Promise<boolean> => {
      if (isLiveBackend && isAuthenticated) {
        try {
          const existsInServer = knowledgeArticles.some(
            (item) => item.id === article.id && !item.isDemo,
          );
          if (existsInServer) {
            await vattaramApi.updateKnowledge(article.id, {
              title_en: article.titleEn,
              title_ta: article.titleTa,
              content_en: article.contentEn,
              content_ta: article.contentTa,
              category: article.category,
              source_name: article.sourceName,
              review_status: article.reviewStatus,
            });
          } else {
            await vattaramApi.createKnowledge({
              title_en: article.titleEn,
              title_ta: article.titleTa,
              content_en: article.contentEn,
              content_ta: article.contentTa,
              category: article.category,
              source_name: article.sourceName,
              review_status: article.reviewStatus,
            });
          }
          await refreshLiveData();
          return true;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : i18n.t("common:toast.apiError"),
          );
          return false;
        }
      }

      setKnowledgeArticles((prev) => {
        const exists = prev.some((item) => item.id === article.id);
        if (exists) {
          return prev.map((item) => (item.id === article.id ? article : item));
        }
        return [article, ...prev];
      });
      return true;
    },
    [isLiveBackend, isAuthenticated, knowledgeArticles, refreshLiveData],
  );

  const answerReferral = useCallback(
    async (referralId: string, responseText: string): Promise<boolean> => {
      if (isLiveBackend && isAuthenticated) {
        try {
          await vattaramApi.respondReferral(referralId, responseText);
          await refreshLiveData();
          return true;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : i18n.t("common:toast.apiError"),
          );
          return false;
        }
      }

      setReferrals((prev) =>
        prev.map((item) =>
          item.id === referralId
            ? { ...item, status: "answered", expertResponse: responseText }
            : item,
        ),
      );
      return true;
    },
    [isLiveBackend, isAuthenticated, refreshLiveData],
  );

  const submitReferral = useCallback(
    async (payload: {
      query: string;
      category: KnowledgeArticle["category"];
      districtId: string | null;
      priority?: "normal" | "high";
    }): Promise<boolean> => {
      if (isLiveBackend && isAuthenticated) {
        try {
          const created = await vattaramApi.createReferral({
            query: payload.query,
            category: payload.category,
            district_id: payload.districtId,
            priority: payload.priority || "normal",
          });
          setReferrals((prev) => [mapReferral(created), ...prev]);
          return true;
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : i18n.t("common:toast.apiError"),
          );
          return false;
        }
      }

      setReferrals((prev) => [
        {
          id: `ref-${Date.now()}`,
          anonymizedFarmerId: "DEMO-F1",
          districtId: payload.districtId,
          category: payload.category,
          priority: payload.priority || "normal",
          status: "open",
          query: payload.query,
          createdAt: new Date().toISOString().slice(0, 10),
          isDemo: true,
        },
        ...prev,
      ]);
      return true;
    },
    [isLiveBackend, isAuthenticated],
  );

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      uiLanguage,
      setUiLanguage,
      toggleUiLanguage,
      speechLanguage,
      setSpeechLanguage,
      selectedDistrictId,
      setSelectedDistrictId,
      consentToStore,
      setConsentToStore,
      autoPlaySpeech,
      setAutoPlaySpeech,
      currentUser,
      setDemoRole,
      isSupabaseMode,
      hasResolvedAuth,
      isLiveBackend,
      isAuthenticated,
      isLoadingData,
      dataError,
      refreshLiveData,
      signInWithSupabase,
      signUpWithSupabase,
      requestPasswordReset,
      signOut,
      saveProfileUpdates,
      districts,
      products,
      regionalNames,
      contributions,
      validationLogs,
      knowledgeArticles,
      conversations,
      referrals,
      farmers,
      addProduct,
      updateProduct,
      deleteProduct,
      submitContribution,
      reviewContribution,
      updateRegionalNameStatus,
      addOrUpdateKnowledge,
      answerReferral,
      submitReferral,
    }),
    [
      uiLanguage,
      setUiLanguage,
      toggleUiLanguage,
      speechLanguage,
      setSpeechLanguage,
      selectedDistrictId,
      setSelectedDistrictId,
      consentToStore,
      setConsentToStore,
      autoPlaySpeech,
      setAutoPlaySpeech,
      currentUser,
      setDemoRole,
      isSupabaseMode,
      hasResolvedAuth,
      isLiveBackend,
      isAuthenticated,
      isLoadingData,
      dataError,
      refreshLiveData,
      signInWithSupabase,
      signUpWithSupabase,
      requestPasswordReset,
      signOut,
      saveProfileUpdates,
      districts,
      products,
      regionalNames,
      contributions,
      validationLogs,
      knowledgeArticles,
      conversations,
      referrals,
      farmers,
      addProduct,
      updateProduct,
      deleteProduct,
      submitContribution,
      reviewContribution,
      updateRegionalNameStatus,
      addOrUpdateKnowledge,
      answerReferral,
      submitReferral,
    ],
  );

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings(): AppSettingsContextValue {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error("useAppSettings must be used inside AppSettingsProvider");
  }
  return ctx;
}
