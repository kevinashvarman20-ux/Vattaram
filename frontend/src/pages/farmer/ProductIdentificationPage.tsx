import { AlertCircle, Loader2, Mic, Search, Square } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import {
  type ApiMatchStatus,
  type ApiProductIdentifyResponse,
  vattaramApi,
} from "@/services/vattaramApi";

export function ProductIdentificationPage() {
  const { t } = useTranslation(["farmer", "common"]);
  const {
    products,
    regionalNames,
    districts,
    uiLanguage,
    speechLanguage,
    isLiveBackend,
    selectedDistrictId,
  } = useAppSettings();
  const [query, setQuery] = useState("மல்லாட்டை");
  const [forceAmbiguousDemo, setForceAmbiguousDemo] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [liveResult, setLiveResult] =
    useState<ApiProductIdentifyResponse | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const stt = useSpeechRecognition();

  const handleVoiceCropSearch = async () => {
    if (stt.isListening) {
      stt.stopListening();
      return;
    }
    const ok = await stt.startListening({
      lang: speechLanguage,
      continuous: false,
      onInterim: (interim) => {
        setForceAmbiguousDemo(false);
        setQuery(interim);
      },
      onFinal: (spoken) => {
        setForceAmbiguousDemo(false);
        setQuery(spoken);
      },
      onError: (code) => {
        if (code === "unsupported") {
          toast.info(t("farmer:identify.voiceUnsupported"));
          searchInputRef.current?.focus();
        } else if (code === "permission_denied") {
          toast.error(t("farmer:voice.permissionDeniedTitle"));
          searchInputRef.current?.focus();
        } else if (code !== "aborted") {
          toast.error(t("farmer:voice.states.errorEn"));
        }
      },
    });
    if (!ok) {
      searchInputRef.current?.focus();
    }
  };

  useEffect(() => {
    if (!isLiveBackend) return;
    const clean = query.trim();
    if (!clean) return;

    let active = true;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setApiError(null);
      try {
        const res = await vattaramApi.identifyAssistant({
          query: clean,
          district_id: selectedDistrictId || null,
        });
        if (active) {
          setLiveResult(res);
        }
      } catch (error) {
        if (active) {
          setApiError(
            error instanceof Error
              ? error.message
              : t("farmer:identify.errorRequest"),
          );
        }
      } finally {
        if (active) {
          setIsSearching(false);
        }
      }
    }, 280);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, selectedDistrictId, isLiveBackend, t]);

  const demoMatchResult = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return { matches: [], isAmbiguous: false };

    const matchingProducts = products.filter((product) => {
      if (forceAmbiguousDemo && (product.id === "prod-groundnut" || product.id === "prod-paddy")) {
        return true;
      }
      if (
        product.standardNameEn.toLowerCase().includes(clean) ||
        product.standardNameTa.includes(clean)
      ) {
        return true;
      }
      return regionalNames.some(
        (rn) =>
          rn.productId === product.id &&
          (rn.localName.includes(clean) ||
            rn.transliteration.toLowerCase().includes(clean)),
      );
    });

    const isAmbiguous =
      matchingProducts.length > 1 ||
      matchingProducts.some((p) => {
        const matchedExpr = regionalNames.find(
          (rn) =>
            rn.productId === p.id &&
            (rn.localName.includes(clean) ||
              rn.transliteration.toLowerCase().includes(clean)),
        );
        return matchedExpr?.verificationStatus === "clarification_required";
      });

    return { matches: matchingProducts, isAmbiguous };
  }, [query, products, regionalNames, forceAmbiguousDemo]);

  const matchStatusLabel = (status: ApiMatchStatus) => {
    if (status === "verified") return t("farmer:identify.matchStatusVerified");
    if (status === "pending_verification") {
      return t("farmer:identify.matchStatusPending");
    }
    if (status === "ambiguous") return t("farmer:identify.matchStatusAmbiguous");
    return t("farmer:identify.matchStatusUnknown");
  };

  const sampleTerms = ["மல்லாட்டை", "மணிலாக்கொட்டை", "கச்சான்", "Groundnut"];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("farmer:identify.title")}
        description={t("farmer:identify.subtitle")}
        badge={
          isLiveBackend
            ? t("farmer:voice.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <div className="space-y-3 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={searchInputRef}
              value={query}
              onChange={(e) => {
                setForceAmbiguousDemo(false);
                if (!e.target.value.trim()) {
                  setLiveResult(null);
                  setApiError(null);
                }
                setQuery(e.target.value);
              }}
              placeholder={t("farmer:identify.inputPlaceholder")}
              className="min-h-[48px] pl-9 font-tamil text-base"
            />
          </div>
          <Button
            type="button"
            variant={stt.isListening ? "default" : "outline"}
            className="min-h-[48px] gap-2"
            aria-pressed={stt.isListening}
            onClick={() => void handleVoiceCropSearch()}
          >
            {stt.isListening ? (
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
            ) : (
              <Mic className="h-4 w-4 text-primary" aria-hidden="true" />
            )}
            {stt.isListening
              ? t("farmer:identify.voiceListening")
              : t("farmer:identify.voiceToggleHint")}
          </Button>
          {!isLiveBackend && (
            <Button
              type="button"
              variant="secondary"
              className="min-h-[48px]"
              onClick={() => setForceAmbiguousDemo((prev) => !prev)}
            >
              {t("farmer:identify.testAmbiguous")}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-muted-foreground">
            {t("farmer:identify.quickSamples")}
          </span>
          {sampleTerms.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => {
                setForceAmbiguousDemo(false);
                setQuery(term);
              }}
              className="min-h-[34px] rounded-full border border-border bg-background px-3 text-xs font-tamil hover:border-primary/40 hover:bg-secondary"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {isLiveBackend ? (
        <>
          {isSearching && (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
              <span>{t("farmer:identify.searching")}</span>
            </div>
          )}

          {apiError && (
            <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{apiError}</span>
            </div>
          )}

          {liveResult &&
            (liveResult.clarification_needed ||
              liveResult.match_status === "pending_verification") && (
              <div className="flex items-start gap-3 rounded-xl border border-pending/40 bg-pending/10 p-4 text-sm">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-pending" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-foreground">
                    {liveResult.match_status === "pending_verification"
                      ? matchStatusLabel(liveResult.match_status)
                      : t("farmer:identify.ambiguousTitle")}
                  </p>
                  <p className="mt-0.5 font-tamil text-xs text-muted-foreground">
                    {uiLanguage === "ta"
                      ? liveResult.clarification_prompt_ta ||
                        t("farmer:identify.ambiguousBody")
                      : liveResult.clarification_prompt_en ||
                        t("farmer:identify.ambiguousBody")}
                  </p>
                </div>
              </div>
            )}

          {!query.trim() || (liveResult && liveResult.candidates.length === 0) ? (
            <EmptyState
              title={t("farmer:identify.unknownTitle")}
              description={t("farmer:identify.unknownBody")}
              action={
                <Button asChild className="min-h-[44px]">
                  <Link to="/farmer/contribute">
                    {t("farmer:identify.contributeCta")}
                  </Link>
                </Button>
              }
            />
          ) : (
            liveResult && (
              <div className="space-y-6">
                {liveResult.candidates.map((candidate) => {
                  const firstAssignedDistrictId =
                    candidate.matched_expressions.find((m) => m.district_id)
                      ?.district_id ?? null;
                  const matchedDistrict = firstAssignedDistrictId
                    ? districts.find((d) => d.id === firstAssignedDistrictId)
                    : null;

                  return (
                    <div
                      key={candidate.product.id}
                      className="grid gap-6 rounded-2xl border border-border bg-card p-6 md:grid-cols-12"
                    >
                      {candidate.product.image_url && (
                        <div className="overflow-hidden rounded-xl border border-border md:col-span-4">
                          <img
                            src={candidate.product.image_url}
                            alt={
                              uiLanguage === "ta"
                                ? candidate.product.standard_name_ta
                                : candidate.product.standard_name_en
                            }
                            className="aspect-square h-full w-full object-cover"
                          />
                        </div>
                      )}

                      <div
                        className={
                          candidate.product.image_url
                            ? "space-y-4 md:col-span-8"
                            : "space-y-4 md:col-span-12"
                        }
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                            {t("farmer:identify.matchedHeading")}
                          </span>
                          <Badge variant="secondary">
                            {t(`common:categories.${candidate.product.category}`)}
                          </Badge>
                          <StatusBadge
                            status={
                              liveResult.match_status === "verified"
                                ? "verified"
                                : liveResult.match_status === "ambiguous"
                                  ? "clarification_required"
                                  : "pending"
                            }
                          />
                          <Badge variant="outline" className="text-xs">
                            {matchStatusLabel(liveResult.match_status)}
                          </Badge>
                        </div>

                        <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
                          <span className="font-tamil">
                            {candidate.product.standard_name_ta}
                          </span>{" "}
                          — {candidate.product.standard_name_en}
                        </h2>

                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {uiLanguage === "ta"
                            ? candidate.product.description_ta
                            : candidate.product.description_en}
                        </p>

                        <div className="rounded-lg border border-border bg-background px-4 py-2.5 text-xs">
                          <span className="text-muted-foreground">
                            {t("farmer:identify.districtStatus")}:{" "}
                          </span>
                          <span className="font-medium text-foreground">
                            {matchedDistrict
                              ? uiLanguage === "ta"
                                ? matchedDistrict.nameTa
                                : matchedDistrict.nameEn
                              : t("common:labels.unassignedDistrictNote")}
                          </span>
                        </div>

                        {candidate.verified_alternatives.length > 0 && (
                          <div className="space-y-2 pt-1">
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("farmer:identify.alternativesHeading")}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {candidate.verified_alternatives.map((expr) => (
                                <div
                                  key={expr}
                                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs"
                                >
                                  <span className="font-tamil font-medium text-foreground">
                                    {expr}
                                  </span>
                                  <StatusBadge status="verified" />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {candidate.pending_alternatives.length > 0 && (
                          <div className="space-y-2 pt-1">
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("farmer:identify.pendingAlternativesHeading")}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {candidate.pending_alternatives.map((expr) => (
                                <div
                                  key={expr}
                                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-1.5 text-xs"
                                >
                                  <span className="font-tamil font-medium text-foreground">
                                    {expr}
                                  </span>
                                  <StatusBadge status="pending" />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}
        </>
      ) : (
        <>
          {demoMatchResult.isAmbiguous && (
            <div className="flex items-start gap-3 rounded-xl border border-pending/40 bg-pending/10 p-4 text-sm">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-pending" aria-hidden="true" />
              <div>
                <p className="font-semibold text-foreground">
                  {t("farmer:identify.ambiguousTitle")}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t("farmer:identify.ambiguousBody")}
                </p>
              </div>
            </div>
          )}

          {demoMatchResult.matches.length === 0 ? (
            <EmptyState
              title={t("common:empty.noResultsTitle")}
              description={t("common:empty.noResultsBody")}
            />
          ) : (
            <div className="space-y-6">
              {demoMatchResult.matches.map((product) => {
                const productExpressions = regionalNames.filter(
                  (rn) => rn.productId === product.id,
                );
                const directMatch = productExpressions.find(
                  (rn) =>
                    rn.localName.includes(query.trim()) ||
                    rn.transliteration
                      .toLowerCase()
                      .includes(query.trim().toLowerCase()),
                );
                const matchedDistrict = directMatch?.districtId
                  ? districts.find((d) => d.id === directMatch.districtId)
                  : null;

                return (
                  <div
                    key={product.id}
                    className="grid gap-6 rounded-2xl border border-border bg-card p-6 md:grid-cols-12"
                  >
                    {product.imageUrl && (
                      <div className="overflow-hidden rounded-xl border border-border md:col-span-4">
                        <img
                          src={product.imageUrl}
                          alt={
                            uiLanguage === "ta"
                              ? product.standardNameTa
                              : product.standardNameEn
                          }
                          className="aspect-square h-full w-full object-cover"
                        />
                      </div>
                    )}

                    <div
                      className={
                        product.imageUrl
                          ? "space-y-4 md:col-span-8"
                          : "space-y-4 md:col-span-12"
                      }
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                          {t("farmer:identify.matchedHeading")}
                        </span>
                        <Badge variant="secondary">
                          {t(`common:categories.${product.category}`)}
                        </Badge>
                        {directMatch && (
                          <StatusBadge status={directMatch.verificationStatus} />
                        )}
                      </div>

                      <h2 className="text-2xl font-semibold text-foreground sm:text-3xl">
                        <span className="font-tamil">{product.standardNameTa}</span> —{" "}
                        {product.standardNameEn}
                      </h2>

                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {uiLanguage === "ta"
                          ? product.descriptionTa
                          : product.descriptionEn}
                      </p>

                      <div className="rounded-lg border border-border bg-background px-4 py-2.5 text-xs">
                        <span className="text-muted-foreground">
                          {t("farmer:identify.districtStatus")}:{" "}
                        </span>
                        <span className="font-medium text-foreground">
                          {matchedDistrict
                            ? uiLanguage === "ta"
                              ? matchedDistrict.nameTa
                              : matchedDistrict.nameEn
                            : t("common:labels.unassignedDistrictNote")}
                        </span>
                      </div>

                      <div className="space-y-2 pt-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {t("farmer:identify.alternativesHeading")}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {productExpressions.map((expr) => (
                            <div
                              key={expr.id}
                              className="inline-flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-3 py-1.5 text-xs"
                            >
                              <span className="font-tamil font-medium text-foreground">
                                {expr.localName}
                              </span>
                              <StatusBadge status={expr.verificationStatus} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
