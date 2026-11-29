import { Languages } from "lucide-react";

import { useAppSettings } from "@/contexts/AppSettingsContext";
import { cn } from "@/utils/cn";

interface LanguageToggleProps {
  compact?: boolean;
  className?: string;
}

/**
 * Global bilingual switcher toggling immediately between English and தமிழ்,
 * persisted in localStorage across all layouts.
 */
export function LanguageToggle({
  compact = false,
  className,
}: LanguageToggleProps) {
  const { uiLanguage, setUiLanguage } = useAppSettings();

  return (
    <div
      role="group"
      aria-label="Language toggle"
      className={cn(
        "inline-flex items-center rounded-lg border border-border bg-secondary/80 p-0.5",
        className,
      )}
    >
      {!compact && (
        <Languages
          className="ml-2 mr-1 hidden h-3.5 w-3.5 text-muted-foreground sm:block"
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={() => setUiLanguage("ta")}
        aria-pressed={uiLanguage === "ta"}
        className={cn(
          "min-h-[44px] min-w-[44px] sm:min-h-[36px] rounded-md px-2.5 text-xs font-medium transition-colors font-tamil",
          uiLanguage === "ta"
            ? "bg-primary text-primary-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        தமிழ்
      </button>
      <button
        type="button"
        onClick={() => setUiLanguage("en")}
        aria-pressed={uiLanguage === "en"}
        className={cn(
          "min-h-[44px] min-w-[44px] sm:min-h-[36px] rounded-md px-2.5 text-xs font-medium transition-colors",
          uiLanguage === "en"
            ? "bg-primary text-primary-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        English
      </button>
    </div>
  );
}
