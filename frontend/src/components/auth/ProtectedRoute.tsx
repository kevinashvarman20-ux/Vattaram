import { Loader2, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import type { UserRole } from "@/types/domain";

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

/**
 * Enforces Supabase Auth session and server-authoritative role checks when connected
 * to Supabase, while keeping offline Demo Mode browsable across preview workspaces.
 */
export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { t } = useTranslation("common");
  const {
    isSupabaseMode,
    hasResolvedAuth,
    isAuthenticated,
    currentUser,
  } = useAppSettings();

  if (!isSupabaseMode) {
    return <>{children}</>;
  }

  if (!hasResolvedAuth) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-6">
        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          <span>{t("labels.loading")}</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <div className="space-y-4 rounded-2xl border border-destructive/30 bg-card p-6 text-center">
          <ShieldAlert className="mx-auto h-8 w-8 text-destructive" aria-hidden="true" />
          <h1 className="text-xl font-semibold text-foreground">
            {t("labels.accessDeniedTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("labels.accessDeniedBody")}
          </p>
          <Button asChild className="min-h-[44px]">
            <Link to={`/${currentUser.role}`}>{t("labels.goToMyPortal")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
