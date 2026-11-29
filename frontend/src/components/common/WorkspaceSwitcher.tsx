import { ChevronDown, Shield, Sprout, UserCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppSettings } from "@/contexts/AppSettingsContext";
import type { UserRole } from "@/types/domain";

const ROLE_ROUTES: Record<UserRole, string> = {
  farmer: "/farmer",
  admin: "/admin",
  expert: "/expert",
};

/**
 * Interactive role switcher in Demo Mode; displays authoritative signed-in role
 * read-only when Supabase Auth is active to prevent client-side role spoofing.
 */
export function WorkspaceSwitcher({ activeRole }: { activeRole: UserRole }) {
  const { t } = useTranslation("common");
  const { setDemoRole, isSupabaseMode, currentUser, isAuthenticated } =
    useAppSettings();
  const navigate = useNavigate();

  if (isSupabaseMode) {
    const labelRole = isAuthenticated ? currentUser.role : activeRole;
    return (
      <Badge variant="outline" className="min-h-[34px] px-3 text-xs font-medium">
        {t(`roles.${labelRole}`)}
      </Badge>
    );
  }

  const switchTo = (role: UserRole) => {
    setDemoRole(role);
    navigate(ROLE_ROUTES[role]);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="min-h-[38px] gap-1.5">
          <span className="text-xs font-medium">{t(`roles.${activeRole}`)}</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t("roles.workspaceSwitcher")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => switchTo("farmer")} className="gap-2">
          <Sprout className="h-4 w-4 text-primary" />
          {t("roles.farmer")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => switchTo("expert")} className="gap-2">
          <UserCheck className="h-4 w-4 text-primary" />
          {t("roles.expert")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => switchTo("admin")} className="gap-2">
          <Shield className="h-4 w-4 text-primary" />
          {t("roles.admin")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
