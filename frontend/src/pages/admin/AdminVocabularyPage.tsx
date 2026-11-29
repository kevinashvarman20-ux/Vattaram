import { Check, Eye, HelpCircle, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { SearchFilterBar } from "@/components/common/SearchFilterBar";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import type { RegionalName, VerificationStatus } from "@/types/domain";

export function AdminVocabularyPage() {
  const { t } = useTranslation(["admin", "common"]);
  const {
    regionalNames,
    products,
    districts,
    uiLanguage,
    isLiveBackend,
    updateRegionalNameStatus,
  } = useAppSettings();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [inspectItem, setInspectItem] = useState<RegionalName | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return regionalNames.filter((rn) => {
      if (statusFilter !== "all" && rn.verificationStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rn.localName.includes(q) ||
        rn.transliteration.toLowerCase().includes(q)
      );
    });
  }, [regionalNames, search, statusFilter]);

  const handleStatusChange = async (id: string, status: VerificationStatus) => {
    const ok = await updateRegionalNameStatus(
      id,
      status,
      `Reviewer updated status -> ${status}`,
      "admin",
    );
    if (ok) {
      toast.success(t("common:toast.statusUpdated"));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin:vocabulary.title")}
        description={t("admin:vocabulary.subtitle")}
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
        hasActiveFilters={Boolean(search) || statusFilter !== "all"}
        onReset={() => {
          setSearch("");
          setStatusFilter("all");
        }}
        filters={[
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
              { value: "rejected", label: t("common:status.rejected") },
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
                <TableHead>{t("admin:vocabulary.columns.expression")}</TableHead>
                <TableHead>{t("admin:vocabulary.columns.product")}</TableHead>
                <TableHead>{t("admin:vocabulary.columns.district")}</TableHead>
                <TableHead>{t("admin:vocabulary.columns.language")}</TableHead>
                <TableHead>{t("admin:vocabulary.columns.status")}</TableHead>
                <TableHead>{t("admin:vocabulary.columns.source")}</TableHead>
                <TableHead className="text-right">
                  {t("admin:vocabulary.columns.actions")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((rn) => {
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
                          ? product.standardNameTa
                          : product.standardNameEn
                        : rn.productId}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {dist
                        ? uiLanguage === "ta"
                          ? dist.nameTa
                          : dist.nameEn
                        : t("common:status.unassigned")}
                    </TableCell>
                    <TableCell className="font-mono text-xs uppercase">
                      {rn.language}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={rn.verificationStatus} />
                    </TableCell>
                    <TableCell className="max-w-[180px] truncate text-xs text-muted-foreground">
                      {uiLanguage === "ta" ? rn.sourceTa : rn.sourceEn}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setInspectItem(rn)}
                          aria-label={t("common:actions.viewDetails")}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleStatusChange(rn.id, "verified")}
                          aria-label={t("common:actions.approve")}
                        >
                          <Check className="h-4 w-4 text-verified" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            void handleStatusChange(rn.id, "clarification_required")
                          }
                          aria-label={t("common:actions.requestClarification")}
                        >
                          <HelpCircle className="h-4 w-4 text-pending" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleStatusChange(rn.id, "rejected")}
                          aria-label={t("common:actions.reject")}
                        >
                          <X className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog
        open={Boolean(inspectItem)}
        onOpenChange={(open) => !open && setInspectItem(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-tamil">
              {inspectItem?.localName}
            </DialogTitle>
          </DialogHeader>
          {inspectItem && (
            <div className="space-y-3 text-sm">
              <StatusBadge status={inspectItem.verificationStatus} />
              <p className="text-muted-foreground">
                {uiLanguage === "ta"
                  ? inspectItem.usageNotesTa
                  : inspectItem.usageNotesEn}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("common:labels.source")}:{" "}
                {uiLanguage === "ta"
                  ? inspectItem.sourceTa
                  : inspectItem.sourceEn}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
