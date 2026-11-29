import { AlertCircle, Loader2, Lock, MessageSquare, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { DemoBanner } from "@/components/common/DemoBanner";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import {
  type ApiConversationMessage,
  type ApiConversationSession,
  vattaramApi,
} from "@/services/vattaramApi";

interface LoadedLiveSession {
  session: ApiConversationSession;
  messages: ApiConversationMessage[];
}

export function ConversationHistoryPage() {
  const { t } = useTranslation(["farmer", "common"]);
  const {
    consentToStore,
    conversations,
    uiLanguage,
    isLiveBackend,
    isAuthenticated,
    refreshLiveData,
  } = useAppSettings();

  const [liveSessions, setLiveSessions] = useState<LoadedLiveSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!isLiveBackend || !isAuthenticated || !consentToStore) {
      setLiveSessions([]);
      return;
    }
    setIsLoading(true);
    setApiError(null);
    try {
      const sessions = await vattaramApi.listConversations();
      const detailed = await Promise.all(
        sessions.map(async (session) => {
          const messages = await vattaramApi.getConversationMessages(session.id);
          return { session, messages };
        }),
      );
      setLiveSessions(detailed);
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : t("farmer:history.errorRequest"),
      );
    } finally {
      setIsLoading(false);
    }
  }, [isLiveBackend, isAuthenticated, consentToStore, t]);

  useEffect(() => {
    if (!isLiveBackend || !isAuthenticated || !consentToStore) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        void loadHistory();
      }
    });
    return () => {
      active = false;
    };
  }, [isLiveBackend, isAuthenticated, consentToStore, loadHistory]);

  const handlePauseSessionConsent = async (sessionId: string) => {
    try {
      await vattaramApi.updateConversationConsent(sessionId, false);
      setLiveSessions((prev) =>
        prev.filter((item) => item.session.id !== sessionId),
      );
      void refreshLiveData();
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : t("farmer:history.errorRequest"),
      );
    }
  };

  const visibleDemoSessions = consentToStore
    ? conversations.filter((c) => c.consentToStore)
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("farmer:history.title")}
        description={t("farmer:history.subtitle")}
        badge={
          consentToStore
            ? t("farmer:history.consentActive")
            : t("farmer:history.consentPaused")
        }
        actions={
          isLiveBackend && isAuthenticated && consentToStore ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[40px]"
              onClick={() => void loadHistory()}
              disabled={isLoading}
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {t("farmer:history.refreshButton")}
            </Button>
          ) : undefined
        }
      />

      <DemoBanner />

      {!consentToStore ? (
        <EmptyState
          icon={Lock}
          title={t("farmer:history.consentPausedTitle")}
          description={t("farmer:history.consentPausedBody")}
          action={
            <Button asChild className="min-h-[44px]">
              <Link to="/farmer/profile">{t("farmer:history.goToSettings")}</Link>
            </Button>
          }
        />
      ) : isLiveBackend ? (
        <div className="space-y-4">
          {isLoading && (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
              <span>{t("farmer:history.loading")}</span>
            </div>
          )}

          {apiError && (
            <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{apiError}</span>
            </div>
          )}

          {!isLoading && liveSessions.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title={t("farmer:history.emptyTitle")}
              description={t("farmer:history.emptyBody")}
              action={
                <Button asChild className="min-h-[44px]">
                  <Link to="/farmer/assistant">{t("common:nav.farmer.assistant")}</Link>
                </Button>
              }
            />
          ) : (
            liveSessions.map(({ session, messages }) => (
              <article
                key={session.id}
                className="space-y-4 rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary" aria-hidden="true" />
                    <h2 className="font-medium font-tamil text-foreground">
                      {session.title}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {messages[0] && (
                      <Badge variant="outline" className="font-mono text-xs">
                        {messages[0].language}
                      </Badge>
                    )}
                    <span className="font-mono text-xs text-muted-foreground">
                      {(session.created_at || "").slice(0, 10)}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs text-muted-foreground"
                      onClick={() => void handlePauseSessionConsent(session.id)}
                    >
                      {t("farmer:history.revokeConsent")}
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  {messages.map((turn) => (
                    <div
                      key={turn.id}
                      className={
                        turn.sender === "farmer"
                          ? "rounded-lg bg-secondary/70 p-3 text-sm font-tamil"
                          : "rounded-lg border border-border bg-background p-3 text-sm font-tamil"
                      }
                    >
                      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {turn.sender === "farmer"
                          ? t("common:roles.farmer")
                          : "VATTARAM"}
                      </p>
                      <p className="whitespace-pre-line leading-relaxed text-foreground">
                        {turn.message_text}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleDemoSessions.map((session) => (
            <article
              key={session.id}
              className="space-y-4 rounded-xl border border-border bg-card p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary" aria-hidden="true" />
                  <h2 className="font-medium text-foreground">
                    {uiLanguage === "ta" ? session.topicTa : session.topicEn}
                  </h2>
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

              <div className="space-y-3">
                {session.turns.map((turn) => (
                  <div
                    key={turn.id}
                    className={
                      turn.sender === "farmer"
                        ? "rounded-lg bg-secondary/70 p-3 text-sm font-tamil"
                        : "rounded-lg border border-border bg-background p-3 text-sm font-tamil"
                    }
                  >
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {turn.sender === "farmer"
                        ? t("common:roles.farmer")
                        : "VATTARAM"}
                    </p>
                    <p className="leading-relaxed text-foreground">{turn.text}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
