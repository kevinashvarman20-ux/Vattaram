import { useTranslation } from "react-i18next";

import {
  HorizontalBarChart,
  VerticalTrendChart,
} from "@/components/charts/DataVisuals";
import { DemoBanner } from "@/components/common/DemoBanner";
import { PageHeader } from "@/components/common/PageHeader";
import { DEMO_CONTRIBUTION_TREND } from "@/data/demoData";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function AdminAnalyticsPage() {
  const { t } = useTranslation(["admin", "common"]);
  const {
    regionalNames,
    contributions,
    referrals,
    farmers,
    districts,
    uiLanguage,
    isLiveBackend,
  } = useAppSettings();

  const verifiedCount = regionalNames.filter(
    (rn) => rn.verificationStatus === "verified",
  ).length;
  const verificationRate = regionalNames.length
    ? Math.round((verifiedCount / regionalNames.length) * 100)
    : 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("admin:analytics.title")}
        description={t("admin:analytics.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs text-muted-foreground">
            {t("admin:analytics.cards.farmerActivity")}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
            {farmers.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs text-muted-foreground">
            {t("admin:analytics.cards.vocabGrowth")}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
            {regionalNames.length + contributions.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs text-muted-foreground">
            {t("admin:analytics.cards.verificationProgress")}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-verified">
            {verificationRate}%
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <p className="text-xs text-muted-foreground">
            {t("admin:analytics.cards.referrals")}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
            {referrals.length}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-semibold text-foreground">
            {t("admin:overview.charts.contributionsTrend")}
          </h2>
          <VerticalTrendChart
            data={
              isLiveBackend
                ? [
                    {
                      label: t("common:status.verified"),
                      value: verifiedCount,
                    },
                    {
                      label: t("common:status.pending"),
                      value: regionalNames.filter(
                        (rn) => rn.verificationStatus === "pending",
                      ).length,
                    },
                    {
                      label: t("common:status.open"),
                      value: referrals.filter((r) => r.status !== "answered")
                        .length,
                    },
                  ]
                : DEMO_CONTRIBUTION_TREND.map((item) => ({
                    label: item.label,
                    value: item.count,
                  }))
            }
          />
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-semibold text-foreground">
            {t("admin:overview.charts.byDistrict")}
          </h2>
          <HorizontalBarChart
            data={districts.map((d) => ({
              label: uiLanguage === "ta" ? d.nameTa : d.nameEn,
              value: farmers.filter((f) => f.districtId === d.id).length,
              hint: t("common:roles.farmer"),
            }))}
          />
        </section>
      </div>
    </div>
  );
}
