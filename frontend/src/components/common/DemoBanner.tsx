import { AlertCircle, Info, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import { cn } from "@/utils/cn";

interface DemoBannerProps {
  message?: string;
  className?: string;
}

/**
 * Displays live loading/error states when connected to Supabase + FastAPI,
 * hides automatically when live data succeeds, and clearly labels Demo Mode otherwise.
 */
export function DemoBanner({ message, className }: DemoBannerProps) {
  const { t } = useTranslation("common");
  const { isLiveBackend, isLoadingData, dataError, refreshLiveData } =
    useAppSettings();

  if (dataError) {
    return (
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-xs text-foreground",
          className,
        )}
      >
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
          <span>{dataError}</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refreshLiveData()}
          className="h-8 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          {t("actions.refresh")}
        </Button>
      </div>
    );
  }

  if (isLoadingData) {
    return (
      <div
        className={cn(
          "flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-4 py-2 text-xs text-muted-foreground",
          className,
        )}
      >
        <RefreshCw className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
        <span>{t("labels.loading")}</span>
      </div>
    );
  }

  if (isLiveBackend) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs text-muted-foreground",
        className,
      )}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="leading-relaxed">
        <span className="font-semibold text-foreground">
          {t("labels.demoBadge")}:
        </span>{" "}
        {message ?? t("labels.demoNotice")}
      </p>
    </div>
  );
}
