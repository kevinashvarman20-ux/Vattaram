import { useTranslation } from "react-i18next";

import { DemoBanner } from "@/components/common/DemoBanner";
import { PageHeader } from "@/components/common/PageHeader";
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

export function ExpertHistoryPage() {
  const { t } = useTranslation(["expert", "common"]);
  const { validationLogs, products, uiLanguage, isLiveBackend } = useAppSettings();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("expert:history.title")}
        description={t("expert:history.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("common:labels.localName")}</TableHead>
              <TableHead>{t("common:labels.product")}</TableHead>
              <TableHead>{t("common:labels.status")}</TableHead>
              <TableHead>{t("common:labels.date")}</TableHead>
              <TableHead>{t("common:labels.remarks")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {validationLogs.map((log) => {
              const prod = products.find((p) => p.id === log.productId);
              return (
                <TableRow key={log.id}>
                  <TableCell className="font-tamil font-medium">
                    {log.expression}
                  </TableCell>
                  <TableCell>
                    {prod
                      ? uiLanguage === "ta"
                        ? prod.standardNameTa
                        : prod.standardNameEn
                      : log.productId}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={log.newStatus} />
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {log.reviewedAt}
                  </TableCell>
                  <TableCell className="max-w-xs text-xs text-muted-foreground">
                    {uiLanguage === "ta" ? log.remarksTa : log.remarksEn}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
