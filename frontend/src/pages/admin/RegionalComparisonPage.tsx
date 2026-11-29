import { MapPin } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function RegionalComparisonPage() {
  const { t } = useTranslation(["admin", "common"]);
  const { products, districts, regionalNames, uiLanguage, isLiveBackend } =
    useAppSettings();
  const [selectedProductId, setSelectedProductId] = useState(
    () => products[0]?.id ?? "prod-groundnut",
  );
  const activeProductId = products.some((p) => p.id === selectedProductId)
    ? selectedProductId
    : (products[0]?.id ?? "");

  const productExpressions = regionalNames.filter(
    (rn) => rn.productId === activeProductId,
  );
  const unassignedExpressions = productExpressions.filter(
    (rn) => rn.districtId === null,
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("admin:regions.title")}
        description={t("admin:regions.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <div className="max-w-sm space-y-1.5">
        <Label>{t("admin:regions.productSelector")}</Label>
        <Select
          value={activeProductId}
          onValueChange={setSelectedProductId}
        >
          <SelectTrigger className="min-h-[44px] bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {products.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {uiLanguage === "ta"
                  ? `${p.standardNameTa} — ${p.standardNameEn}`
                  : `${p.standardNameEn} — ${p.standardNameTa}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Three District Columns with Honest Empty States */}
      <div className="grid gap-6 md:grid-cols-3">
        {districts.map((district) => {
          const districtMatches = productExpressions.filter(
            (rn) => rn.districtId === district.id,
          );
          return (
            <section
              key={district.id}
              className="flex flex-col space-y-4 rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {uiLanguage === "ta" ? district.nameTa : district.nameEn}
                  </h2>
                  <p className="text-xs text-muted-foreground font-tamil">
                    {uiLanguage === "ta" ? district.nameEn : district.nameTa}
                  </p>
                </div>
                <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
              </div>

              {districtMatches.length === 0 ? (
                <EmptyState
                  title={t("common:empty.noDistrictDataTitle")}
                  description={t("common:empty.noDistrictDataBody")}
                  className="py-8"
                />
              ) : (
                <div className="space-y-2.5">
                  {districtMatches.map((expr) => (
                    <div
                      key={expr.id}
                      className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2"
                    >
                      <span className="font-tamil text-sm font-medium">
                        {expr.localName}
                      </span>
                      <StatusBadge status={expr.verificationStatus} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Unassigned Regional Vocabulary (Never Inventing Districts) */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-6">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-foreground">
            {t("admin:regions.unassignedSection")} ({unassignedExpressions.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("admin:regions.unassignedNote")}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {unassignedExpressions.map((expr) => (
            <div
              key={expr.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5"
            >
              <div>
                <p className="font-tamil text-sm font-medium text-foreground">
                  {expr.localName}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {t(`common:nameTypes.${expr.nameType}`)}
                </p>
              </div>
              <StatusBadge status={expr.verificationStatus} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
