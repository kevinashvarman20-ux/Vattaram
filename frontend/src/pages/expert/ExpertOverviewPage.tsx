import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { DemoBanner } from "@/components/common/DemoBanner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function ExpertOverviewPage() {
  const { t } = useTranslation(["expert", "common"]);
  const {
    contributions,
    validationLogs,
    referrals,
    products,
    uiLanguage,
    isLiveBackend,
  } = useAppSettings();

  const pendingQueue = contributions.filter(
    (c) => c.status === "pending" || c.status === "clarification_required",
  );
  const openReferrals = referrals.filter((r) => r.status !== "answered");

  const kpis = [
    {
      label: t("expert:overview.kpis.assigned"),
      value: contributions.length,
    },
    {
      label: t("expert:overview.kpis.pending"),
      value: pendingQueue.length,
    },
    {
      label: t("expert:overview.kpis.completed"),
      value: validationLogs.length,
    },
    {
      label: t("expert:overview.kpis.referrals"),
      value: openReferrals.length,
    },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={t("expert:overview.title")}
        description={t("expert:overview.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      <section className="space-y-4 rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            {t("expert:overview.recentQueue")}
          </h2>
          <Button asChild variant="outline" size="sm" className="min-h-[38px]">
            <Link to="/expert/validation">
              {t("common:actions.review")}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="divide-y divide-border">
          {pendingQueue.map((item) => {
            const product = products.find((p) => p.id === item.productId);
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-tamil font-medium text-foreground">
                    {item.localName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {product
                      ? uiLanguage === "ta"
                        ? product.standardNameTa
                        : product.standardNameEn
                      : item.productId}{" "}
                    · <span className="font-mono">{item.submittedAt}</span>
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
