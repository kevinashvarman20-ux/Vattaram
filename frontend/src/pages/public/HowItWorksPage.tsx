import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";

export function HowItWorksPage() {
  const { t } = useTranslation(["public", "common"]);
  const flowSteps = t("public:howItWorks.flowSteps", {
    returnObjects: true,
  }) as Array<{ step: string; title: string; body: string }>;
  const verificationSteps = t("public:howItWorks.verificationSteps", {
    returnObjects: true,
  }) as string[];

  return (
    <div className="mx-auto max-w-5xl space-y-14 px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <PageHeader
        eyebrow={t("public:howItWorks.eyebrow")}
        title={t("public:howItWorks.title")}
        description={t("public:howItWorks.subtitle")}
      />

      <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {flowSteps.map((item) => (
          <div
            key={item.step}
            className="space-y-3 rounded-xl border border-border bg-card p-6"
          >
            <span className="inline-block rounded-md bg-secondary px-2.5 py-1 font-mono text-xs font-semibold text-primary">
              {item.step}
            </span>
            <h2 className="text-lg font-semibold text-foreground">
              {item.title}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {item.body}
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-foreground">
          {t("public:howItWorks.verificationTitle")}
        </h2>
        <div className="space-y-3.5">
          {verificationSteps.map((step) => (
            <div key={step} className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-verified"
                aria-hidden="true"
              />
              <p className="text-sm leading-relaxed text-foreground sm:text-base">
                {step}
              </p>
            </div>
          ))}
        </div>
        <div className="pt-2">
          <Button asChild className="min-h-[44px]">
            <Link to="/explore">
              {t("common:nav.exploreVocabulary")}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
