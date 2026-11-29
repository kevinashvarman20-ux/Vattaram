import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { SearchFilterBar } from "@/components/common/SearchFilterBar";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function FarmerVocabularyPage() {
  const { t } = useTranslation(["farmer", "common"]);
  const { regionalNames, products, districts, uiLanguage, isLiveBackend } =
    useAppSettings();

  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return regionalNames.filter((rn) => {
      const product = products.find((p) => p.id === rn.productId);
      if (categoryFilter !== "all" && product?.category !== categoryFilter) {
        return false;
      }
      if (districtFilter !== "all") {
        if (districtFilter === "unassigned" && rn.districtId !== null) return false;
        if (districtFilter !== "unassigned" && rn.districtId !== districtFilter)
          return false;
      }
      if (languageFilter !== "all" && rn.language !== languageFilter) return false;
      if (statusFilter !== "all" && rn.verificationStatus !== statusFilter)
        return false;
      if (!q) return true;
      return (
        rn.localName.includes(q) ||
        rn.transliteration.toLowerCase().includes(q) ||
        Boolean(product?.standardNameEn.toLowerCase().includes(q)) ||
        Boolean(product?.standardNameTa.includes(q))
      );
    });
  }, [
    regionalNames,
    products,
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

  const reset = () => {
    setSearch("");
    setDistrictFilter("all");
    setCategoryFilter("all");
    setLanguageFilter("all");
    setStatusFilter("all");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("farmer:vocabulary.title")}
        description={t("farmer:vocabulary.subtitle")}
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
        searchPlaceholder={t("farmer:vocabulary.searchPlaceholder")}
        hasActiveFilters={hasActiveFilters}
        onReset={reset}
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

      {rows.length === 0 ? (
        <EmptyState
          title={t("common:empty.noResultsTitle")}
          description={t("common:empty.noResultsBody")}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("common:labels.localName")}</TableHead>
                <TableHead>{t("common:labels.product")}</TableHead>
                <TableHead>{t("common:labels.district")}</TableHead>
                <TableHead>{t("common:labels.status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((rn) => {
                const product = products.find((p) => p.id === rn.productId);
                const dist = districts.find((d) => d.id === rn.districtId);
                return (
                  <TableRow key={rn.id}>
                    <TableCell className="font-tamil font-medium">
                      {rn.localName}
                    </TableCell>
                    <TableCell>
                      {product
                        ? uiLanguage === "ta"
                          ? `${product.standardNameTa} (${product.standardNameEn})`
                          : `${product.standardNameEn} (${product.standardNameTa})`
                        : rn.productId}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {dist
                        ? uiLanguage === "ta"
                          ? dist.nameTa
                          : dist.nameEn
                        : t("common:status.unassigned")}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={rn.verificationStatus} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
