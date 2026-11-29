import { ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

import { DemoBanner } from "@/components/common/DemoBanner";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { useAppSettings } from "@/contexts/AppSettingsContext";

export function AdminConversationsPage() {
  const { t } = useTranslation(["admin", "common"]);
  const { conversations, uiLanguage, isLiveBackend } = useAppSettings();

  const consented = conversations.filter((c) => c.consentToStore);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin:conversations.title")}
        description={t("admin:conversations.subtitle")}
        badge={
          isLiveBackend
            ? t("common:labels.liveBadge")
            : t("common:labels.demoBadge")
        }
      />

      <DemoBanner />

      <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>{t("admin:conversations.consentFilterNote")}</span>
      </div>

      <div className="space-y-4">
        {consented.map((session) => (
          <article
            key={session.id}
            className="space-y-3 rounded-xl border border-border bg-card p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-semibold text-primary">
                  {session.anonymizedRef}
                </span>
                <span className="text-sm font-medium text-foreground">
                  {uiLanguage === "ta" ? session.topicTa : session.topicEn}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono text-xs">
                  {session.speechLanguage}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">
                  {session.createdAt}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {session.turns.map((turn) => (
                <div
                  key={turn.id}
                  className="rounded-lg border border-border bg-background p-3 text-sm font-tamil"
                >
                  <span className="mr-2 font-mono text-[11px] uppercase text-muted-foreground">
                    [{turn.sender}]
                  </span>
                  <span>{turn.text}</span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
