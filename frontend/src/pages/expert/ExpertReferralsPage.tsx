import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { DemoBanner } from "@/components/common/DemoBanner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function ExpertReferralsPage() {
  const { t } = useTranslation(["expert", "common"]);
  const { referrals, districts, uiLanguage, isLiveBackend, answerReferral } =
    useAppSettings();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const submitAnswer = async (id: string) => {
    const reply = (drafts[id] || "").trim();
    if (reply.length < 5) {
      toast.error(t("common:validation.minLength", { count: 5 }));
      return;
    }
    const ok = await answerReferral(id, reply);
    if (!ok) return;
    toast.success(t("common:toast.referralAnswered"));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("expert:referrals.title")}
        description={t("expert:referrals.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <div className="space-y-4">
        {referrals.map((ref) => {
          const dist = districts.find((d) => d.id === ref.districtId);
          return (
            <article
              key={ref.id}
              className="space-y-4 rounded-xl border border-border bg-card p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-primary">
                    {ref.anonymizedFarmerId}
                  </span>
                  <Badge variant="secondary">
                    {t(`common:categories.${ref.category}`)}
                  </Badge>
                  <Badge variant="outline">
                    {dist
                      ? uiLanguage === "ta"
                        ? dist.nameTa
                        : dist.nameEn
                      : t("common:status.unassigned")}
                  </Badge>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {ref.createdAt}
                  </span>
                  <StatusBadge status={ref.status} />
                </div>
              </div>

              <p className="font-tamil text-base font-medium text-foreground">
                {ref.query}
              </p>

              {ref.expertResponse ? (
                <div className="rounded-lg border border-verified/25 bg-verified/5 p-4 text-sm">
                  <p className="mb-1 text-xs font-semibold text-verified">
                    {t("expert:referrals.responseLabel")}
                  </p>
                  <p className="font-tamil leading-relaxed text-foreground">
                    {ref.expertResponse}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 border-t border-border pt-4">
                  <Textarea
                    rows={3}
                    value={drafts[ref.id] ?? ""}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [ref.id]: e.target.value,
                      }))
                    }
                    placeholder={t("expert:referrals.responsePlaceholder")}
                    className="font-tamil"
                  />
                  <Button
                    type="button"
                    className="min-h-[44px]"
                    onClick={() => submitAnswer(ref.id)}
                  >
                    {t("expert:referrals.submitResponse")}
                  </Button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
