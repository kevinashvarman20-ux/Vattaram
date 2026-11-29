import { AlertCircle, Loader2, Mic, Send, ShieldAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { SearchFilterBar } from "@/components/common/SearchFilterBar";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import { mapKnowledge, vattaramApi } from "@/services/vattaramApi";
import type { KnowledgeArticle, KnowledgeCategory } from "@/types/domain";
import { cn } from "@/utils/cn";

const KNOWLEDGE_CATEGORIES: KnowledgeCategory[] = [
  "crop_selection",
  "cultivation",
  "irrigation",
  "pest_management",
  "disease_awareness",
  "weather",
  "market_information",
  "government_schemes",
];

export function AgriculturalAssistantPage() {
  const { t } = useTranslation(["farmer", "common"]);
  const {
    knowledgeArticles,
    referrals,
    uiLanguage,
    selectedDistrictId,
    isLiveBackend,
    isAuthenticated,
    submitReferral,
  } = useAppSettings();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [liveArticles, setLiveArticles] = useState<KnowledgeArticle[] | null>(
    null,
  );
  const [isSearching, setIsSearching] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [referralCategory, setReferralCategory] =
    useState<KnowledgeCategory>("pest_management");
  const [referralQuery, setReferralQuery] = useState("");
  const [isSubmittingReferral, setIsSubmittingReferral] = useState(false);

  useEffect(() => {
    if (!isLiveBackend) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setApiError(null);
      try {
        const rows = await vattaramApi.listKnowledge({
          category: selectedCategory,
          q: search,
        });
        if (active) {
          setLiveArticles(rows.map(mapKnowledge));
        }
      } catch (error) {
        if (active) {
          setApiError(
            error instanceof Error
              ? error.message
              : t("farmer:agriHelp.errorRequest"),
          );
        }
      } finally {
        if (active) {
          setIsSearching(false);
        }
      }
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isLiveBackend, selectedCategory, search, t]);

  const filtered = useMemo(() => {
    if (isLiveBackend && liveArticles !== null) {
      return liveArticles.filter((article) => article.reviewStatus !== "archived");
    }
    const q = search.trim().toLowerCase();
    return knowledgeArticles.filter((article) => {
      if (article.reviewStatus === "archived") return false;
      if (selectedCategory !== "all" && article.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        article.titleEn.toLowerCase().includes(q) ||
        article.titleTa.includes(q) ||
        article.contentEn.toLowerCase().includes(q) ||
        article.contentTa.includes(q)
      );
    });
  }, [isLiveBackend, liveArticles, knowledgeArticles, search, selectedCategory]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("farmer:agriHelp.title")}
        description={t("farmer:agriHelp.subtitle")}
        actions={
          <Button asChild variant="outline" className="min-h-[44px]">
            <Link to="/farmer/assistant">
              <Mic className="h-4 w-4 text-primary" aria-hidden="true" />
              {t("farmer:agriHelp.voiceHint")}
            </Link>
          </Button>
        }
      />

      <DemoBanner />

      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>{t("farmer:agriHelp.policyBanner")}</p>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={cn(
            "min-h-[40px] rounded-full border px-3.5 text-xs font-medium transition-colors",
            selectedCategory === "all"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground hover:bg-secondary",
          )}
        >
          {t("farmer:agriHelp.allCategories")}
        </button>
        {KNOWLEDGE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={cn(
              "min-h-[40px] rounded-full border px-3.5 text-xs font-medium transition-colors",
              selectedCategory === cat
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-secondary",
            )}
          >
            {t(`common:categories.${cat}`)}
          </button>
        ))}
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t("farmer:agriHelp.searchPlaceholder")}
        hasActiveFilters={Boolean(search) || selectedCategory !== "all"}
        onReset={() => {
          setSearch("");
          setSelectedCategory("all");
        }}
      />

      {isSearching && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          <span>{t("farmer:agriHelp.searching")}</span>
        </div>
      )}

      {apiError && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{apiError}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          title={t("farmer:agriHelp.emptyTitle")}
          description={t("farmer:agriHelp.emptyBody")}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((article) => (
            <article
              key={article.id}
              className="flex flex-col justify-between space-y-4 rounded-xl border border-border bg-card p-5"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="secondary">
                    {t(`common:categories.${article.category}`)}
                  </Badge>
                  <StatusBadge status={article.reviewStatus} />
                </div>
                <h2 className="text-lg font-semibold text-foreground">
                  {uiLanguage === "ta" ? article.titleTa : article.titleEn}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {uiLanguage === "ta" ? article.contentTa : article.contentEn}
                </p>
              </div>
              <div className="border-t border-border pt-3 text-xs text-muted-foreground">
                {t("farmer:agriHelp.sourceLabel")}: {article.sourceName}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Ask Agricultural Expert Referral Section */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-base font-semibold text-foreground">
          {t("farmer:agriHelp.askExpertTitle")}
        </h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (referralQuery.trim().length < 5) {
              toast.error(t("common:validation.minLength", { count: 5 }));
              return;
            }
            if (isLiveBackend && !isAuthenticated) {
              toast.error(t("farmer:voice.notPersisted"));
              return;
            }
            setIsSubmittingReferral(true);
            const ok = await submitReferral({
              query: referralQuery.trim(),
              category: referralCategory,
              districtId: selectedDistrictId || null,
            });
            setIsSubmittingReferral(false);
            if (ok) {
              setReferralQuery("");
              toast.success(t("farmer:agriHelp.expertReferredSuccess"));
            }
          }}
          className="space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label>{t("common:labels.category")}</Label>
              <Select
                value={referralCategory}
                onValueChange={(v) => setReferralCategory(v as KnowledgeCategory)}
              >
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {KNOWLEDGE_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {t(`common:categories.${cat}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="expert-referral-query">
                {t("farmer:agriHelp.askExpertButton")}
              </Label>
              <Textarea
                id="expert-referral-query"
                rows={2}
                value={referralQuery}
                onChange={(e) => setReferralQuery(e.target.value)}
                placeholder={t("farmer:agriHelp.askExpertPlaceholder")}
                className="font-tamil"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isSubmittingReferral || !referralQuery.trim()}
              className="min-h-[44px]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {t("farmer:agriHelp.askExpertButton")}
            </Button>
          </div>
        </form>

        {referrals.length > 0 && (
          <div className="space-y-2 border-t border-border pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("farmer:agriHelp.myReferralsHeading")}
            </p>
            <div className="space-y-2">
              {referrals.map((ref) => (
                <div
                  key={ref.id}
                  className="rounded-xl border border-border bg-background p-3.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="outline">
                      {t(`common:categories.${ref.category}`)}
                    </Badge>
                    <StatusBadge status={ref.status} />
                  </div>
                  <p className="mt-1.5 font-tamil text-foreground">{ref.query}</p>
                  {ref.expertResponse && (
                    <p className="mt-2 rounded-lg border border-verified/25 bg-verified/5 p-2.5 font-tamil text-xs text-foreground">
                      {ref.expertResponse}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
