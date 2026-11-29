import { useTranslation } from "react-i18next";

import { PageHeader } from "@/components/common/PageHeader";

export function AboutPage() {
  const { t } = useTranslation("public");
  const sections = t("about.sections", { returnObjects: true }) as Array<{
    title: string;
    body: string;
  }>;

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 md:py-16 lg:px-8">
      <PageHeader
        eyebrow={t("about.eyebrow")}
        title={t("about.title")}
        description={t("about.subtitle")}
      />

      <div className="grid gap-x-10 gap-y-10 md:grid-cols-2">
        {sections.map((section, idx) => (
          <section key={section.title} className="space-y-2.5 border-t border-border pt-6">
            <span className="font-mono text-xs text-primary">0{idx + 1}</span>
            <h2 className="text-xl font-semibold text-foreground">
              {section.title}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
