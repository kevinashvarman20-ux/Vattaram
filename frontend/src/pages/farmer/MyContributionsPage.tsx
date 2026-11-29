import { PlusCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function MyContributionsPage() {
  const { t } = useTranslation(["farmer", "common"]);
  const { contributions, products, districts, uiLanguage } = useAppSettings();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("farmer:contributions.title")}
        description={t("farmer:contributions.subtitle")}
        actions={
          <Button asChild className="min-h-[44px]">
            <Link to="/farmer/contribute">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              {t("common:nav.farmer.contribute")}
            </Link>
          </Button>
        }
      />

      <DemoBanner />

      {contributions.length === 0 ? (
        <EmptyState
          title={t("common:empty.noResultsTitle")}
          description={t("common:empty.noResultsBody")}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("common:labels.localName")}</TableHead>
                <TableHead>{t("common:labels.product")}</TableHead>
                <TableHead>{t("common:labels.district")}</TableHead>
                <TableHead>{t("common:labels.date")}</TableHead>
                <TableHead>{t("common:labels.status")}</TableHead>
                <TableHead>{t("common:labels.remarks")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contributions.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                const dist = districts.find((d) => d.id === item.districtId);
                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-tamil font-medium">
                      {item.localName}
                    </TableCell>
                    <TableCell>
                      {product
                        ? uiLanguage === "ta"
                          ? product.standardNameTa
                          : product.standardNameEn
                        : item.productId}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {dist
                        ? uiLanguage === "ta"
                          ? dist.nameTa
                          : dist.nameEn
                        : t("common:status.unassigned")}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {item.submittedAt}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={item.status} />
                    </TableCell>
                    <TableCell className="max-w-xs text-xs text-muted-foreground">
                      {(uiLanguage === "ta"
                        ? item.reviewerRemarksTa
                        : item.reviewerRemarksEn) || "—"}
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
