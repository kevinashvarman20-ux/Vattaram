import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { BrandMark } from "@/components/common/BrandMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import type { UserRole } from "@/types/domain";

export function LoginPage() {
  const { t } = useTranslation(["public", "common"]);
  const {
    setDemoRole,
    isSupabaseMode,
    signInWithSupabase,
    requestPasswordReset,
  } = useAppSettings();
  const navigate = useNavigate();
  const [showForgotNote, setShowForgotNote] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const schema = z.object({
    identifier: z.string().trim().min(3, t("common:validation.required")),
    password: z
      .string()
      .min(6, t("common:validation.minLength", { count: 6 })),
  });

  type LoginValues = z.infer<typeof schema>;

  const {
    register,
    getValues,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (values: LoginValues) => {
    if (isSupabaseMode) {
      setSubmitting(true);
      const res = await signInWithSupabase(values.identifier, values.password);
      setSubmitting(false);
      if (!res.ok) {
        toast.error(res.error || t("common:toast.apiError"));
        return;
      }
      toast.success(t("common:toast.saved"));
      navigate(`/${res.role || "farmer"}`);
      return;
    }

    setDemoRole("farmer", values.identifier.split("@")[0]);
    toast.success(t("common:toast.saved"));
    navigate("/farmer");
  };

  const handleForgotPassword = async () => {
    setShowForgotNote((prev) => !prev);
    const email = getValues("identifier")?.trim();
    if (isSupabaseMode && email && email.includes("@")) {
      const res = await requestPasswordReset(email);
      if (res.ok) {
        toast.success(t("common:toast.resetSent"));
      } else {
        toast.error(res.error || t("common:toast.apiError"));
      }
    }
  };

  const enterPreview = (role: UserRole) => {
    setDemoRole(role);
    navigate(`/${role}`);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <BrandMark size={40} />
          </div>
          <h1 className="text-2xl font-semibold text-foreground">
            {t("public:auth.login.title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("public:auth.login.subtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="identifier">
              {t("public:auth.login.identifierLabel")}
            </Label>
            <Input
              id="identifier"
              placeholder={t("public:auth.login.identifierPlaceholder")}
              className="min-h-[44px]"
              {...register("identifier")}
            />
            {errors.identifier && (
              <p className="text-xs text-destructive">
                {errors.identifier.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">
                {t("public:auth.login.passwordLabel")}
              </Label>
              <button
                type="button"
                onClick={() => void handleForgotPassword()}
                className="text-xs font-medium text-primary hover:underline"
              >
                {t("public:auth.login.forgotPassword")}
              </button>
            </div>
            <Input
              id="password"
              type="password"
              className="min-h-[44px]"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>

          {showForgotNote && (
            <p className="rounded-lg border border-border bg-secondary/70 p-3 text-xs text-muted-foreground">
              {t("public:auth.login.forgotNotice")}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full"
          >
            {submitting ? t("common:labels.loading") : t("public:auth.login.submit")}
          </Button>
        </form>

        {!isSupabaseMode && (
          <div className="space-y-3 border-t border-border pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("public:auth.login.demoRoleTitle")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("public:auth.login.demoRoleBody")}
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[40px]"
                onClick={() => enterPreview("farmer")}
              >
                {t("common:roles.farmer")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[40px]"
                onClick={() => enterPreview("expert")}
              >
                {t("common:roles.expert")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[40px]"
                onClick={() => enterPreview("admin")}
              >
                {t("common:roles.admin")}
              </Button>
            </div>
          </div>
        )}

        <p className="text-center text-xs text-muted-foreground">
          {t("public:auth.login.noAccount")}{" "}
          <Link to="/register" className="font-medium text-primary hover:underline">
            {t("public:auth.login.registerLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
