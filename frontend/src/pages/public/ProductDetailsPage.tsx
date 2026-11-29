import { ArrowLeft, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";

import groundnutCropImg from "@/assets/groundnut-crop.jpg";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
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

export function ProductDetailsPage() {
  const { productId } = useParams();
  const { t } = useTranslation(["public", "common"]);
  const { products, regionalNames, districts, uiLanguage } = useAppSettings();

  const product = products.find((p) => p.id === productId);
  const expressions = regionalNames.filter((rn) => rn.productId === productId);

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <EmptyState
          title={t("common:empty.noResultsTitle")}
          description={t("common:empty.noResultsBody")}
          action={
            <Button asChild variant="outline">
              <Link to="/explore">
                {t("public:explore.productDetails.backToExplore")}
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t("public:explore.productDetails.backToExplore")}
      </Link>

      <div className="grid gap-8 rounded-2xl border border-border bg-card p-6 sm:p-8 md:grid-cols-12">
        {(product.imageUrl || product.standardNameEn.toLowerCase() === "groundnut") && (
          <div className="overflow-hidden rounded-xl border border-border md:col-span-4">
            <img
              src={product.imageUrl || groundnutCropImg}
              alt={
                uiLanguage === "ta"
                  ? product.standardNameTa
                  : product.standardNameEn
              }
              className="aspect-square h-full w-full object-cover"
            />
          </div>
        )}

        <div
          className={
            product.imageUrl || product.standardNameEn.toLowerCase() === "groundnut"
              ? "space-y-4 md:col-span-8"
              : "space-y-4 md:col-span-12"
          }
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">
              {t(`common:categories.${product.category}`)}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {product.code}
            </span>
          </div>

          <h1 className="text-3xl font-semibold text-foreground">
            <span className="font-tamil">{product.standardNameTa}</span> —{" "}
            {product.standardNameEn}
          </h1>

          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {uiLanguage === "ta" ? product.descriptionTa : product.descriptionEn}
          </p>

          <Button asChild className="min-h-[44px]">
            <Link to="/farmer/identify">
              {t("public:explore.productDetails.tryIdentify")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <DemoBanner />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-foreground">
          {t("public:explore.productDetails.recordedExpressions")} ({expressions.length})
        </h2>

        {expressions.length === 0 ? (
          <EmptyState
            title={t("common:empty.noDistrictDataTitle")}
            description={t("common:empty.noDistrictDataBody")}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("public:explore.productDetails.expressionCol")}</TableHead>
                  <TableHead>{t("public:explore.productDetails.typeCol")}</TableHead>
                  <TableHead>{t("public:explore.productDetails.districtCol")}</TableHead>
                  <TableHead>{t("public:explore.productDetails.statusCol")}</TableHead>
                  <TableHead>{t("public:explore.productDetails.notesCol")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expressions.map((expr) => {
                  const dist = districts.find((d) => d.id === expr.districtId);
                  return (
                    <TableRow key={expr.id}>
                      <TableCell className="font-tamil font-medium">
                        {expr.localName}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {t(`common:nameTypes.${expr.nameType}`)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {dist
                          ? uiLanguage === "ta"
                            ? dist.nameTa
                            : dist.nameEn
                          : t("common:status.unassigned")}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={expr.verificationStatus} />
                      </TableCell>
                      <TableCell className="max-w-xs text-xs text-muted-foreground">
                        {uiLanguage === "ta" ? expr.usageNotesTa : expr.usageNotesEn}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
