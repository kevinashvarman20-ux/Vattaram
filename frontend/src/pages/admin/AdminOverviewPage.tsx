import { useTranslation } from "react-i18next";

import {
  HorizontalBarChart,
  VerticalTrendChart,
} from "@/components/charts/DataVisuals";
import { DemoBanner } from "@/components/common/DemoBanner";
import { PageHeader } from "@/components/common/PageHeader";
import { DEMO_CONTRIBUTION_TREND } from "@/data/demoData";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function AdminOverviewPage() {
  const { t } = useTranslation(["admin", "common"]);
  const {
    products,
    regionalNames,
    contributions,
    farmers,
    districts,
    uiLanguage,
    isLiveBackend,
  } = useAppSettings();

  const verifiedCount = regionalNames.filter(
    (rn) => rn.verificationStatus === "verified",
  ).length;
  const pendingCount =
    regionalNames.filter(
      (rn) =>
        rn.verificationStatus === "pending" ||
        rn.verificationStatus === "clarification_required",
    ).length +
    contributions.filter((c) => c.status === "pending").length;

  const kpis = [
    { label: t("admin:overview.kpis.products"), value: products.length },
    { label: t("admin:overview.kpis.vocabulary"), value: regionalNames.length },
    { label: t("admin:overview.kpis.pending"), value: pendingCount },
    { label: t("admin:overview.kpis.verified"), value: verifiedCount },
    { label: t("admin:overview.kpis.farmers"), value: farmers.length },
  ];

  const districtChartData = [
    ...districts.map((d) => ({
      label: uiLanguage === "ta" ? d.nameTa : d.nameEn,
      value: regionalNames.filter((rn) => rn.districtId === d.id).length,
      tone: "primary" as const,
    })),
    {
      label: t("common:status.unassigned"),
      value: regionalNames.filter((rn) => rn.districtId === null).length,
      tone: "pending" as const,
    },
  ];

  const statusChartData = [
    {
      label: t("common:status.verified"),
      value: verifiedCount,
      tone: "verified" as const,
    },
    {
      label: t("common:status.pending"),
      value: regionalNames.filter((rn) => rn.verificationStatus === "pending")
        .length,
      tone: "pending" as const,
    },
    {
      label: t("common:status.clarification_required"),
      value: regionalNames.filter(
        (rn) => rn.verificationStatus === "clarification_required",
      ).length,
      tone: "leaf" as const,
    },
    {
      label: t("common:status.rejected"),
      value: regionalNames.filter((rn) => rn.verificationStatus === "rejected")
        .length,
      tone: "rejected" as const,
    },
  ];

  const categoryChartData = (
    ["oilseed_crop", "cereal_crop", "fruit_crop", "spice_crop"] as const
  ).map((cat) => ({
    label: t(`common:categories.${cat}`),
    value: products.filter((p) => p.category === cat).length,
    tone: "primary" as const,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("admin:overview.title")}
        description={t("admin:overview.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-border bg-card p-5"
          >
            <p className="text-xs font-medium text-muted-foreground">
              {kpi.label}
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-semibold text-foreground">
            {t("admin:overview.charts.byDistrict")}
          </h2>
          <HorizontalBarChart data={districtChartData} />
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-6">
          <h2 className="text-base font-semibold text-foreground">
            {t("admin:overview.charts.verificationDist")}
          </h2>
          <HorizontalBarChart data={statusChartData} />
        </section>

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
                      value: contributions.filter((c) => c.status === "pending")
                        .length,
                    },
                    {
                      label: t("common:status.clarification_required"),
                      value: contributions.filter(
                        (c) => c.status === "clarification_required",
                      ).length,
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
            {t("admin:overview.charts.byCategory")}
          </h2>
          <HorizontalBarChart data={categoryChartData} />
        </section>
      </div>
    </div>
  );
}
