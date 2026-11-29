import {
  ArrowRight,
  BookOpen,
  Languages,
  MapPin,
  Mic,
  PlusCircle,
  Search,
  Sprout,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { DemoBanner } from "@/components/common/DemoBanner";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function FarmerHomePage() {
  const { t } = useTranslation(["farmer", "common"]);
  const {
    uiLanguage,
    speechLanguage,
    selectedDistrictId,
    districts,
    currentUser,
    products,
    contributions,
    knowledgeArticles,
  } = useAppSettings();

  const activeDistrict = districts.find((d) => d.id === selectedDistrictId);
  const districtName = activeDistrict
    ? uiLanguage === "ta"
      ? activeDistrict.nameTa
      : activeDistrict.nameEn
    : t("common:status.unassigned");

  const quickActions = [
    {
      to: "/farmer/identify",
      icon: Search,
      title: t("farmer:home.actions.identify"),
      desc: t("farmer:home.actions.identifyDesc"),
    },
    {
      to: "/farmer/vocabulary",
      icon: BookOpen,
      title: t("farmer:home.actions.vocabulary"),
      desc: t("farmer:home.actions.vocabularyDesc"),
    },
    {
      to: "/farmer/contribute",
      icon: PlusCircle,
      title: t("farmer:home.actions.contribute"),
      desc: t("farmer:home.actions.contributeDesc"),
    },
    {
      to: "/farmer/agri-help",
      icon: Sprout,
      title: t("farmer:home.actions.agriHelp"),
      desc: t("farmer:home.actions.agriHelpDesc"),
    },
  ];

  const publishedGuides = knowledgeArticles
    .filter((a) => a.reviewStatus === "published")
    .slice(0, 2);

  return (
    <div className="space-y-8">
      {/* Welcoming Voice-First Hero */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{currentUser.name}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {districtName}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-mono">
                <Languages className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {speechLanguage}
              </span>
            </div>

            <h1 className="font-tamil text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {t("farmer:home.greeting")}
            </h1>
            <p className="font-tamil text-lg text-foreground/90">
              {t("farmer:home.subtitle")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("farmer:home.englishHint")}
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
            <Button
              asChild
              size="lg"
              className="min-h-[56px] rounded-xl px-7 text-base font-tamil shadow-sm"
            >
              <Link to="/farmer/assistant">
                <Mic className="h-5 w-5" aria-hidden="true" />
                {t("farmer:home.startSpeaking")}
              </Link>
            </Button>
            <span className="text-center text-xs text-muted-foreground">
              {t("farmer:home.tapHint")}
            </span>
          </div>
        </div>
      </section>

      {/* Secondary Quick Actions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">
          {t("farmer:home.quickActionsTitle")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.to}
                to={action.to}
                className="group flex min-h-[100px] flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-secondary/40"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <ArrowRight
                    className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-4">
                  <p className="font-medium text-foreground">{action.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {action.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <DemoBanner />

      {/* Grounded Recent Crops, Contributions Summary & Knowledge */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">
              {t("farmer:home.recentProducts")}
            </h2>
            <Link
              to="/farmer/identify"
              className="text-xs font-medium text-primary hover:underline"
            >
              {t("common:actions.viewDetails")}
            </Link>
          </div>
          <div className="divide-y divide-border">
            {products.slice(0, 3).map((product) => (
              <Link
                key={product.id}
                to={`/explore/${product.id}`}
                className="flex min-h-[52px] items-center justify-between py-2.5 hover:text-primary"
              >
                <div>
                  <p className="font-tamil font-medium text-foreground">
                    {product.standardNameTa}{" "}
                    <span className="text-sm font-normal text-muted-foreground">
                      — {product.standardNameEn}
                    </span>
                  </p>
                </div>
                <Badge variant="secondary" className="text-xs">
                  {t(`common:categories.${product.category}`)}
                </Badge>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">
              {t("farmer:home.contributionsSummary")}
            </h2>
            <Link
              to="/farmer/contributions"
              className="text-xs font-medium text-primary hover:underline"
            >
              {t("farmer:home.submittedCount", { count: contributions.length })}
            </Link>
          </div>
          <div className="space-y-2.5">
            {contributions.slice(0, 2).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5"
              >
                <span className="font-tamil text-sm font-medium text-foreground">
                  {item.localName}
                </span>
                <StatusBadge status={item.status} />
              </div>
            ))}
          </div>

          <div className="border-t border-border pt-4 space-y-2">
            <h3 className="text-sm font-semibold text-foreground">
              {t("farmer:home.knowledgeTopics")}
            </h3>
            {publishedGuides.map((guide) => (
              <Link
                key={guide.id}
                to="/farmer/agri-help"
                className="block rounded-lg bg-secondary/50 px-3 py-2 text-xs text-foreground hover:bg-secondary"
              >
                {uiLanguage === "ta" ? guide.titleTa : guide.titleEn}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
