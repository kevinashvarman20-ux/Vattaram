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

export function AdminFarmersPage() {
  const { t } = useTranslation(["admin", "common"]);
  const { farmers, districts, uiLanguage, isLiveBackend } = useAppSettings();
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return farmers.filter((f) => {
      if (districtFilter !== "all" && f.districtId !== districtFilter) {
        return false;
      }
      if (!q) return true;
      return f.name.toLowerCase().includes(q);
    });
  }, [farmers, search, districtFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin:farmers.title")}
        description={t("admin:farmers.subtitle")}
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
        searchPlaceholder={t("common:actions.search")}
        hasActiveFilters={Boolean(search) || districtFilter !== "all"}
        onReset={() => {
          setSearch("");
          setDistrictFilter("all");
        }}
        filters={[
          {
            id: "district",
            label: t("common:labels.district"),
            value: districtFilter,
            onChange: setDistrictFilter,
            options: [
              { value: "all", label: t("common:labels.allDistricts") },
              ...districts.map((d) => ({
                value: d.id,
                label: uiLanguage === "ta" ? d.nameTa : d.nameEn,
              })),
            ],
          },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title={t("common:empty.noResultsTitle")}
          description={t("common:empty.noResultsBody")}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin:farmers.columns.farmer")}</TableHead>
                <TableHead>{t("admin:farmers.columns.district")}</TableHead>
                <TableHead>{t("admin:farmers.columns.registered")}</TableHead>
                <TableHead>{t("admin:farmers.columns.contributions")}</TableHead>
                <TableHead>{t("admin:farmers.columns.status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((farmer) => {
                const dist = districts.find((d) => d.id === farmer.districtId);
                return (
                  <TableRow key={farmer.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">{farmer.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {farmer.phoneMasked}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {dist
                        ? uiLanguage === "ta"
                          ? dist.nameTa
                          : dist.nameEn
                        : t("common:status.unassigned")}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {farmer.registeredAt}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {farmer.contributionCount}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={farmer.status} />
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
