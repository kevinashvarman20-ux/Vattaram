import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { BrandMark } from "@/components/common/BrandMark";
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
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function RegisterPage() {
  const { t } = useTranslation(["public", "common"]);
  const {
    districts,
    uiLanguage,
    setUiLanguage,
    setSelectedDistrictId,
    setDemoRole,
    isSupabaseMode,
    signUpWithSupabase,
  } = useAppSettings();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const schema = z.object({
    fullName: z.string().trim().min(2, t("common:validation.minLength", { count: 2 })),
    phone: z
      .string()
      .trim()
      .regex(/^\d{10}$/, t("common:validation.invalidPhone")),
    email: z.string().trim().email(t("common:validation.invalidEmail")),
    password: z.string().min(6, t("common:validation.minLength", { count: 6 })),
    role: z.enum(["farmer", "expert", "admin"]),
    districtId: z.string().min(1, t("common:validation.required")),
    preferredLanguage: z.enum(["ta", "en"]),
  });

  type RegisterValues = z.infer<typeof schema>;

  const {
    register,
    control,
    getValues,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      role: "farmer",
      districtId: districts[0]?.id ?? (isSupabaseMode ? "" : "dist-tirunelveli"),
      preferredLanguage: uiLanguage,
    },
  });

  useEffect(() => {
    const currentDist = getValues("districtId");
    if (districts.length > 0 && !districts.some((d) => d.id === currentDist)) {
      setValue("districtId", districts[0].id, { shouldValidate: true });
    }
  }, [districts, getValues, setValue]);

  const onSubmit = async (values: RegisterValues) => {
    setUiLanguage(values.preferredLanguage);
    setSelectedDistrictId(values.districtId);

    if (isSupabaseMode) {
      setSubmitting(true);
      const res = await signUpWithSupabase({
        fullName: values.fullName,
        phone: values.phone,
        email: values.email,
        password: values.password,
        districtId: values.districtId,
        preferredLanguage: values.preferredLanguage,
      });
      setSubmitting(false);

      if (!res.ok) {
        toast.error(res.error || t("common:toast.apiError"));
        return;
      }
      if (res.needsConfirmation) {
        toast.info(t("common:toast.checkEmailConfirmation"));
        navigate("/login");
      } else {
        toast.success(t("common:toast.saved"));
        navigate("/farmer");
      }
      return;
    }

    setDemoRole(values.role, values.fullName);
    toast.success(t("common:toast.saved"));
    navigate(`/${values.role}`);
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <BrandMark size={40} />
          </div>
          <h1 className="text-2xl font-semibold text-foreground">
            {t("public:auth.register.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("public:auth.register.subtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="fullName">{t("public:auth.register.fullName")}</Label>
            <Input id="fullName" className="min-h-[44px]" {...register("fullName")} />
            {errors.fullName && (
              <p className="text-xs text-destructive">{errors.fullName.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="phone">{t("public:auth.register.phone")}</Label>
              <Input id="phone" className="min-h-[44px]" {...register("phone")} />
              {errors.phone && (
                <p className="text-xs text-destructive">{errors.phone.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">{t("public:auth.register.email")}</Label>
              <Input id="email" type="email" className="min-h-[44px]" {...register("email")} />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">{t("public:auth.register.password")}</Label>
            <Input
              id="password"
              type="password"
              className="min-h-[44px]"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {!isSupabaseMode && (
              <div className="space-y-1.5">
                <Label>{t("public:auth.register.role")}</Label>
                <Controller
                  name="role"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="min-h-[44px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="farmer">{t("common:roles.farmer")}</SelectItem>
                        <SelectItem value="expert">{t("common:roles.expert")}</SelectItem>
                        <SelectItem value="admin">{t("common:roles.admin")}</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            )}

            <div className={isSupabaseMode ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
              <Label>{t("public:auth.register.district")}</Label>
              <Controller
                name="districtId"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="min-h-[44px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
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

            <div className="space-y-1.5">
              <Label>{t("public:auth.register.preferredLanguage")}</Label>
              <Controller
                name="preferredLanguage"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="min-h-[44px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ta">{t("common:language.tamil")}</SelectItem>
                      <SelectItem value="en">{t("common:language.english")}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          {isSupabaseMode && (
            <p className="rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
              {t("public:auth.register.farmerRoleFixedNotice")}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full"
          >
            {submitting ? t("common:labels.loading") : t("public:auth.register.submit")}
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          {t("public:auth.register.hasAccount")}{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            {t("public:auth.register.loginLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
