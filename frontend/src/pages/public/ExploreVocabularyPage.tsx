import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { SearchFilterBar } from "@/components/common/SearchFilterBar";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function ExploreVocabularyPage() {
  const { t } = useTranslation(["public", "common"]);
  const { products, regionalNames, districts, uiLanguage, isLiveBackend } =
    useAppSettings();

  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products
      .map((product) => {
        const matchingNames = regionalNames.filter((rn) => {
          if (rn.productId !== product.id) return false;
          if (districtFilter !== "all") {
            if (districtFilter === "unassigned" && rn.districtId !== null) return false;
            if (districtFilter !== "unassigned" && rn.districtId !== districtFilter)
              return false;
          }
          if (languageFilter !== "all" && rn.language !== languageFilter) return false;
          if (statusFilter !== "all" && rn.verificationStatus !== statusFilter)
            return false;
          return true;
        });

        const matchesCategory =
          categoryFilter === "all" || product.category === categoryFilter;

        const matchesQuery =
          !query ||
          product.standardNameEn.toLowerCase().includes(query) ||
          product.standardNameTa.includes(query) ||
          matchingNames.some(
            (rn) =>
              rn.localName.includes(query) ||
              rn.transliteration.toLowerCase().includes(query),
          );

        if (!matchesCategory || !matchesQuery) return null;

        const hasNameFilter =
          districtFilter !== "all" ||
          languageFilter !== "all" ||
          statusFilter !== "all";
        if (hasNameFilter && matchingNames.length === 0) return null;

        return { product, matchingNames };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [
    products,
    regionalNames,
    search,
    districtFilter,
    categoryFilter,
    languageFilter,
    statusFilter,
  ]);

  const hasActiveFilters =
    Boolean(search) ||
    districtFilter !== "all" ||
    categoryFilter !== "all" ||
    languageFilter !== "all" ||
    statusFilter !== "all";

  const resetFilters = () => {
    setSearch("");
    setDistrictFilter("all");
    setCategoryFilter("all");
    setLanguageFilter("all");
    setStatusFilter("all");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <PageHeader
        eyebrow={t("public:explore.eyebrow")}
        title={t("public:explore.title")}
        description={t("public:explore.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t("public:explore.searchPlaceholder")}
        hasActiveFilters={hasActiveFilters}
        onReset={resetFilters}
        filters={[
          {
            id: "district",
            label: t("common:labels.district"),
            value: districtFilter,
            onChange: setDistrictFilter,
            options: [
              { value: "all", label: t("common:labels.allDistricts") },
              { value: "unassigned", label: t("common:status.unassigned") },
              ...districts.map((d) => ({
                value: d.id,
                label: uiLanguage === "ta" ? d.nameTa : d.nameEn,
              })),
            ],
          },
          {
            id: "category",
            label: t("common:labels.category"),
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: [
              { value: "all", label: t("common:categories.all") },
              { value: "oilseed_crop", label: t("common:categories.oilseed_crop") },
              { value: "cereal_crop", label: t("common:categories.cereal_crop") },
              { value: "fruit_crop", label: t("common:categories.fruit_crop") },
              { value: "spice_crop", label: t("common:categories.spice_crop") },
            ],
          },
          {
            id: "language",
            label: t("common:labels.language"),
            value: languageFilter,
            onChange: setLanguageFilter,
            options: [
              { value: "all", label: t("common:labels.allLanguages") },
              { value: "ta", label: t("common:labels.tamil") },
              { value: "en", label: t("common:labels.english") },
            ],
          },
          {
            id: "status",
            label: t("common:labels.status"),
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: "all", label: t("common:labels.allStatuses") },
              { value: "verified", label: t("common:status.verified") },
              { value: "pending", label: t("common:status.pending") },
              {
                value: "clarification_required",
                label: t("common:status.clarification_required"),
              },
            ],
          },
        ]}
      />

      {filteredProducts.length === 0 ? (
        <EmptyState
          title={t("common:empty.noResultsTitle")}
          description={t("common:empty.noResultsBody")}
          action={
            <Button variant="outline" onClick={resetFilters}>
              {t("common:actions.resetFilters")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filteredProducts.map(({ product, matchingNames }) => (
            <article
              key={product.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-6"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Badge variant="secondary" className="mb-2 text-xs">
                      {t(`common:categories.${product.category}`)}
                    </Badge>
                    <h2 className="text-xl font-semibold text-foreground">
                      <span className="font-tamil">{product.standardNameTa}</span>{" "}
                      <span className="text-muted-foreground font-normal">
                        — {product.standardNameEn}
                      </span>
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {product.code}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {uiLanguage === "ta"
                    ? product.descriptionTa
                    : product.descriptionEn}
                </p>

                <div className="flex flex-wrap gap-2">
                  {matchingNames.map((rn) => (
                    <div
                      key={rn.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                    >
                      <span className="font-tamil font-medium text-foreground">
                        {rn.localName}
                      </span>
                      <StatusBadge status={rn.verificationStatus} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs text-muted-foreground">
                  {t("public:explore.expressionsCount", {
                    count: matchingNames.length,
                  })}
                </span>
                <Button asChild variant="outline" size="sm" className="min-h-[40px]">
                  <Link to={`/explore/${product.id}`}>
                    {t("common:actions.viewDetails")}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
