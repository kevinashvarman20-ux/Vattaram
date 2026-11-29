import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";

import { DemoBanner } from "@/components/common/DemoBanner";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function AdminDistrictsPage() {
  const { t } = useTranslation(["admin", "common"]);
  const { districts, regionalNames, uiLanguage, isLiveBackend } =
    useAppSettings();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin:districts.title")}
        description={t("admin:districts.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <div className="grid gap-6 md:grid-cols-3">
        {districts.map((district) => {
          const districtTerms = regionalNames.filter(
            (rn) => rn.districtId === district.id,
          );
          const verifiedTerms = districtTerms.filter(
            (rn) => rn.verificationStatus === "verified",
          );
          return (
            <article
              key={district.id}
              className="flex flex-col justify-between space-y-4 rounded-xl border border-border bg-card p-6"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-primary">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <Badge variant="outline">{district.state}</Badge>
                </div>

                <h2 className="text-xl font-semibold text-foreground">
                  {uiLanguage === "ta" ? district.nameTa : district.nameEn}
                </h2>
                <p className="text-xs text-muted-foreground font-tamil">
                  {uiLanguage === "ta" ? district.nameEn : district.nameTa}
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {uiLanguage === "ta" ? district.notesTa : district.notesEn}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 border-t border-border pt-4 text-xs">
                <div>
                  <dt className="text-muted-foreground">
                    {t("admin:districts.recordedLabel")}
                  </dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-foreground">
                    {districtTerms.length}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">
                    {t("admin:districts.verifiedLabel")}
                  </dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-verified">
                    {verifiedTerms.length}
                  </dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </div>
  );
}
