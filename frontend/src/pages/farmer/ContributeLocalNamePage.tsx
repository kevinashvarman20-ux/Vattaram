import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function ContributeLocalNamePage() {
  const { t } = useTranslation(["farmer", "common"]);
  const { products, districts, uiLanguage, submitContribution } = useAppSettings();
  const [submitted, setSubmitted] = useState(false);

  const schema = z.object({
    localName: z.string().trim().min(2, t("common:validation.minLength", { count: 2 })),
    productId: z.string().min(1, t("common:validation.required")),
    districtId: z.string(),
    language: z.enum(["ta", "en"]),
    description: z.string().trim().min(8, t("common:validation.minLength", { count: 8 })),
  });

  type ContributeValues = z.infer<typeof schema>;

  const {
    register,
    control,
    reset,
    getValues,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<ContributeValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      productId: products[0]?.id ?? "prod-groundnut",
      districtId: "unknown",
      language: "ta",
    },
  });

  useEffect(() => {
    const currentId = getValues("productId");
    if (products.length > 0 && !products.some((p) => p.id === currentId)) {
      setValue("productId", products[0].id);
    }
  }, [products, getValues, setValue]);

  const onSubmit = async (values: ContributeValues) => {
    const ok = await submitContribution({
      localName: values.localName,
      productId: values.productId,
      districtId: values.districtId === "unknown" ? null : values.districtId,
      language: values.language,
      description: values.description,
    });
    if (!ok) return;
    setSubmitted(true);
    toast.success(t("common:toast.contributionSubmitted"));
    reset({
      localName: "",
      productId: values.productId,
      districtId: "unknown",
      language: values.language,
      description: "",
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={t("farmer:contribute.title")}
        description={t("farmer:contribute.subtitle")}
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/70 px-4 py-3 text-xs text-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>{t("farmer:contribute.pendingBanner")}</p>
      </div>

      {submitted && (
        <div className="space-y-3 rounded-xl border border-verified/30 bg-verified/10 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-verified">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{t("farmer:contribute.submittedTitle")}</span>
            <StatusBadge status="pending" />
          </div>
          <p className="text-xs text-foreground">
            {t("farmer:contribute.submittedBody")}
          </p>
          <Button asChild variant="outline" size="sm" className="min-h-[40px]">
            <Link to="/farmer/contributions">
              {t("common:nav.farmer.contributions")}
            </Link>
          </Button>
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5 rounded-2xl border border-border bg-card p-6"
        noValidate
      >
        <div className="space-y-1.5">
          <Label htmlFor="localName">{t("farmer:contribute.localNameLabel")}</Label>
          <Input
            id="localName"
            placeholder={t("farmer:contribute.localNamePlaceholder")}
            className="min-h-[44px] font-tamil"
            {...register("localName")}
          />
          {errors.localName && (
            <p className="text-xs text-destructive">{errors.localName.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("farmer:contribute.productLabel")}</Label>
            <Controller
              name="productId"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="min-h-[44px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {uiLanguage === "ta"
                          ? `${p.standardNameTa} (${p.standardNameEn})`
                          : `${p.standardNameEn} (${p.standardNameTa})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-1.5">
            <Label>{t("farmer:contribute.districtLabel")}</Label>
            <Controller
              name="districtId"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="min-h-[44px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unknown">
                      {t("farmer:contribute.districtUnknown")}
                    </SelectItem>
                    {districts.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {uiLanguage === "ta" ? d.nameTa : d.nameEn}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>{t("farmer:contribute.languageLabel")}</Label>
          <Controller
            name="language"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="min-h-[44px] sm:w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ta">{t("common:labels.tamil")}</SelectItem>
                  <SelectItem value="en">{t("common:labels.english")}</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="description">{t("farmer:contribute.descriptionLabel")}</Label>
          <Textarea
            id="description"
            rows={4}
            placeholder={t("farmer:contribute.descriptionPlaceholder")}
            className="font-tamil"
            {...register("description")}
          />
          {errors.description && (
            <p className="text-xs text-destructive">{errors.description.message}</p>
          )}
        </div>

        <Button type="submit" className="min-h-[48px] w-full sm:w-auto px-6">
          {t("farmer:contribute.submitButton")}
        </Button>
      </form>
    </div>
  );
}
