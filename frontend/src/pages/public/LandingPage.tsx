import { motion } from "framer-motion";
import { ArrowRight, AudioWaveform, CheckCircle2, Mic, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import groundnutCropImg from "@/assets/groundnut-crop.jpg";
import heroFarmerImg from "@/assets/hero-farmer-field.jpg";
import { DemoBanner } from "@/components/common/DemoBanner";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function LandingPage() {
  const { t } = useTranslation(["public", "common"]);
  const { products, regionalNames, uiLanguage } = useAppSettings();

  const groundnut = products.find(
    (p) =>
      p.id === "prod-groundnut" ||
      p.standardNameEn.toLowerCase() === "groundnut",
  );
  const groundnutNames = groundnut
    ? regionalNames.filter((rn) => rn.productId === groundnut.id)
    : [];

  const problemPoints = t("public:landing.problem.points", {
    returnObjects: true,
  }) as string[];
  const workflowSteps = t("public:landing.workflow.steps", {
    returnObjects: true,
  }) as Array<{ title: string; body: string }>;
  const featureItems = t("public:landing.features.items", {
    returnObjects: true,
  }) as Array<{ title: string; body: string }>;
  const targetItems = t("public:landing.targets.items", {
    returnObjects: true,
  }) as Array<{ value: string; label: string }>;

  return (
    <div>
      {/* Asymmetric Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 md:pb-24 md:pt-16 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6 lg:col-span-6"
          >
            <Badge variant="secondary" className="px-3 py-1 text-xs font-medium text-primary">
              {t("public:landing.badge")}
            </Badge>

            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
              {t("public:landing.heroTitle")}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t("public:landing.heroDesc")}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg" className="min-h-[48px] px-6 text-base">
                <Link to="/farmer/assistant">
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  {t("public:landing.primaryCta")}
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="min-h-[48px] px-6 text-base"
              >
                <Link to="/explore">
                  {t("public:landing.secondaryCta")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08 }}
            className="relative lg:col-span-6"
          >
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <img
                src={heroFarmerImg}
                alt={t("public:landing.heroImageAlt")}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            {/* Clean floating voice transcript card */}
            <div className="mt-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:mx-4 sm:-mt-12 sm:relative sm:z-10">
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                  <AudioWaveform className="h-4 w-4" aria-hidden="true" />
                  {t("public:landing.voiceCard.label")}
                </span>
                <span className="font-mono">ta-IN</span>
              </div>
              <p className="mt-2 font-tamil text-sm font-medium text-foreground sm:text-base">
                {t("public:landing.voiceCard.spokenSample")}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                <div>
                  <span className="text-muted-foreground">
                    {t("public:landing.voiceCard.matchedLabel")}:{" "}
                  </span>
                  <span className="font-semibold text-foreground font-tamil">
                    {t("public:landing.voiceCard.matchedName")}
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {t("public:landing.voiceCard.statusNote")}
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Agricultural Language Problem */}
      <section className="border-y border-border bg-card py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-3 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {t("public:landing.problem.eyebrow")}
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {t("public:landing.problem.title")}
            </h2>
          </div>
          <div className="space-y-5 lg:col-span-7">
            <p className="text-base leading-relaxed text-muted-foreground">
              {t("public:landing.problem.body")}
            </p>
            <ul className="space-y-3">
              {problemPoints.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-foreground">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How VATTARAM Works */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {t("public:landing.workflow.eyebrow")}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t("public:landing.workflow.title")}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {workflowSteps.map((step, idx) => (
            <div
              key={step.title}
              className="space-y-2.5 rounded-xl border border-border bg-card p-6"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-secondary font-mono text-xs font-semibold text-primary">
                0{idx + 1}
              </span>
              <h3 className="text-base font-semibold text-foreground">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Groundnut Demonstration */}
      {groundnut && (
        <section className="border-y border-border bg-secondary/50 py-16 md:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  <img
                    src={groundnut.imageUrl || groundnutCropImg}
                    alt={
                      uiLanguage === "ta"
                        ? groundnut.standardNameTa
                        : groundnut.standardNameEn
                    }
                    className="aspect-square w-full object-cover"
                  />
                </div>
              </div>

              <div className="space-y-6 lg:col-span-7">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {t("public:landing.groundnut.eyebrow")}
                  </p>
                  <h2 className="font-tamil text-2xl font-semibold text-foreground sm:text-3xl">
                    {t("public:landing.groundnut.title")}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {t("public:landing.groundnut.subtitle")}
                  </p>
                </div>

                {groundnutNames.length > 0 && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {groundnutNames.map((expr) => (
                      <div
                        key={expr.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5"
                      >
                        <span className="font-tamil text-sm font-medium text-foreground">
                          {expr.localName}
                        </span>
                        <StatusBadge status={expr.verificationStatus} />
                      </div>
                    ))}
                  </div>
                )}

                <DemoBanner />

                <Button asChild variant="outline" className="min-h-[44px]">
                  <Link to={`/explore/${groundnut.id}`}>
                    {t("public:landing.groundnut.cta")}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Three Workspaces */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {t("public:landing.features.eyebrow")}
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t("public:landing.features.title")}
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {featureItems.map((item, idx) => {
            const links = ["/farmer", "/expert", "/admin"];
            return (
              <div
                key={item.title}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-6"
              >
                <div className="space-y-2.5">
                  <h3 className="text-lg font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
                <div className="mt-6">
                  <Link
                    to={links[idx] ?? "/farmer"}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                  >
                    {t("common:actions.tryDemo")}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Project Targets (explicitly labeled as targets) */}
      <section className="border-t border-border bg-card py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {t("public:landing.targets.eyebrow")}
            </p>
            <h2 className="text-2xl font-semibold text-foreground">
              {t("public:landing.targets.title")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("public:landing.targets.note")}
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {targetItems.map((target) => (
              <div
                key={target.value}
                className="rounded-xl border border-border bg-background p-6"
              >
                <p className="font-mono text-2xl font-semibold text-primary">
                  {target.value}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {target.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-primary px-6 py-10 text-primary-foreground sm:px-10 md:flex-row md:items-center">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t("public:landing.finalCta.title")}
            </h2>
            <p className="text-sm text-primary-foreground/85 sm:text-base">
              {t("public:landing.finalCta.body")}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="min-h-[48px] bg-card text-foreground hover:bg-secondary"
            >
              <Link to="/farmer">{t("public:landing.finalCta.primary")}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="min-h-[48px] border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
            >
              <Link to="/register">{t("public:landing.finalCta.secondary")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
