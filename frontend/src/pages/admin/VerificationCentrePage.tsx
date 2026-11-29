import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import type { VerificationStatus } from "@/types/domain";
import { cn } from "@/utils/cn";

export function VerificationCentrePage() {
  const { t } = useTranslation(["admin", "common"]);
  const {
    contributions,
    products,
    districts,
    regionalNames,
    uiLanguage,
    isLiveBackend,
    reviewContribution,
  } = useAppSettings();

  const queue = contributions.filter(
    (c) => c.status === "pending" || c.status === "clarification_required",
  );

  const [selectedId, setSelectedId] = useState<string | null>(
    queue[0]?.id ?? null,
  );
  const [remarks, setRemarks] = useState("");
  const [confirmDecision, setConfirmDecision] = useState<{
    id: string;
    status: VerificationStatus;
    name: string;
  } | null>(null);

  const active =
    queue.find((item) => item.id === selectedId) ?? queue[0] ?? null;

  const activeProduct = active
    ? products.find((p) => p.id === active.productId)
    : null;
  const activeDistrict = active?.districtId
    ? districts.find((d) => d.id === active.districtId)
    : null;
  const similarTerms = active
    ? regionalNames.filter((rn) => rn.productId === active.productId)
    : [];

  const applyDecision = async (id: string, status: VerificationStatus) => {
    const noteText = remarks.trim();
    if (
      (status === "rejected" || status === "clarification_required") &&
      !noteText
    ) {
      toast.error(t("common:validation.required"));
      return;
    }
    const ok = await reviewContribution(id, status, noteText, "admin");
    if (!ok) return;
    setRemarks("");
    toast.success(t("common:toast.statusUpdated"));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin:verification.title")}
        description={t("admin:verification.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      {queue.length === 0 ? (
        <EmptyState
          title={t("admin:verification.emptyQueue")}
          description={t("common:empty.noResultsBody")}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Submission Queue */}
          <div className="space-y-3 lg:col-span-5">
            <h2 className="text-sm font-semibold text-foreground">
              {t("admin:verification.queueHeading")} ({queue.length})
            </h2>
            <div className="space-y-2.5">
              {queue.map((item) => {
                const prod = products.find((p) => p.id === item.productId);
                const isSelected = active?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={cn(
                      "w-full rounded-xl border p-4 text-left transition-colors",
                      isSelected
                        ? "border-primary bg-secondary/70"
                        : "border-border bg-card hover:bg-secondary/30",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-tamil text-base font-semibold text-foreground">
                        {item.localName}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {prod
                        ? uiLanguage === "ta"
                          ? prod.standardNameTa
                          : prod.standardNameEn
                        : item.productId}{" "}
                      · <span className="font-mono">{item.submittedAt}</span>
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Focused Review Panel */}
          {active && (
            <div className="space-y-5 rounded-2xl border border-border bg-card p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h2 className="font-tamil text-2xl font-semibold text-foreground">
                    {active.localName}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {active.farmerName} ·{" "}
                    <span className="font-mono">{active.submittedAt}</span>
                  </p>
                </div>
                <StatusBadge status={active.status} />
              </div>

              <div className="grid gap-3 rounded-xl border border-border bg-background p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("common:labels.product")}
                  </p>
                  <p className="font-medium text-foreground">
                    {activeProduct
                      ? `${activeProduct.standardNameTa} — ${activeProduct.standardNameEn}`
                      : active.productId}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    {t("common:labels.district")}
                  </p>
                  <p className="font-medium text-foreground">
                    {activeDistrict
                      ? uiLanguage === "ta"
                        ? activeDistrict.nameTa
                        : activeDistrict.nameEn
                      : t("common:status.unassigned")}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("common:labels.description")}
                </p>
                <p className="font-tamil text-sm leading-relaxed text-foreground">
                  {active.description}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("admin:verification.similarHeading")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {similarTerms.map((term) => (
                    <span
                      key={term.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/50 px-2.5 py-1 text-xs"
                    >
                      <span className="font-tamil">{term.localName}</span>
                      <StatusBadge status={term.verificationStatus} />
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={3}
                  placeholder={t("admin:verification.remarksPlaceholder")}
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Button
                  type="button"
                  className="min-h-[44px]"
                  onClick={() =>
                    setConfirmDecision({
                      id: active.id,
                      status: "verified",
                      name: active.localName,
                    })
                  }
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {t("common:actions.approve")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-[44px]"
                  onClick={() =>
                    applyDecision(active.id, "clarification_required")
                  }
                >
                  <HelpCircle className="h-4 w-4 text-pending" aria-hidden="true" />
                  {t("common:actions.requestClarification")}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  className="min-h-[44px]"
                  onClick={() =>
                    setConfirmDecision({
                      id: active.id,
                      status: "rejected",
                      name: active.localName,
                    })
                  }
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  {t("common:actions.reject")}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDecision)}
        onOpenChange={(open) => !open && setConfirmDecision(null)}
        title={t("admin:verification.confirmTitle")}
        description={t("admin:verification.confirmBody", {
          name: confirmDecision?.name ?? "",
          status: confirmDecision
            ? t(`common:status.${confirmDecision.status}`)
            : "",
        })}
        destructive={confirmDecision?.status === "rejected"}
        onConfirm={() => {
          if (confirmDecision) {
            applyDecision(confirmDecision.id, confirmDecision.status);
          }
        }}
      />
    </div>
  );
}
