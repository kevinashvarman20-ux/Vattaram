import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  History,
  LayoutDashboard,
  Menu,
  MessageSquareWarning,
  UserCheck,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Outlet } from "react-router-dom";

import { BrandMark } from "@/components/common/BrandMark";
import { LanguageToggle } from "@/components/common/LanguageToggle";
import { WorkspaceSwitcher } from "@/components/common/WorkspaceSwitcher";
import { SidebarNav, type NavItemConfig } from "@/components/navigation/SidebarNav";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAppSettings } from "@/contexts/AppSettingsContext";

/** Focused Agricultural Expert validation and referral workspace layout. */
export function ExpertLayout() {
  const { t } = useTranslation("common");
  const { contributions, referrals, currentUser } = useAppSettings();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pendingReviews = contributions.filter(
    (c) => c.status === "pending" || c.status === "clarification_required",
  ).length;
  const openReferrals = referrals.filter((r) => r.status !== "answered").length;

  const navItems: NavItemConfig[] = [
    { to: "/expert", label: t("nav.expert.overview"), icon: LayoutDashboard, end: true },
    {
      to: "/expert/validation",
      label: t("nav.expert.validation"),
      icon: CheckCircle2,
      badge: pendingReviews,
    },
    { to: "/expert/knowledge", label: t("nav.expert.knowledge"), icon: BookOpen },
    {
      to: "/expert/referrals",
      label: t("nav.expert.referrals"),
      icon: MessageSquareWarning,
      badge: openReferrals,
    },
    { to: "/expert/history", label: t("nav.expert.history"), icon: History },
    { to: "/expert/profile", label: t("nav.expert.profile"), icon: UserCheck },
  ];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
          <Link to="/expert" className="flex items-center gap-2.5">
            <BrandMark size={30} />
            <div>
              <p className="text-sm font-semibold text-foreground">
                {t("brand.shortName")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {t("roles.expert")}
              </p>
            </div>
          </Link>
        </div>

        <div className="mx-3 mt-3 rounded-lg border border-border bg-secondary/60 p-3 text-xs">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <ClipboardList className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>{t("nav.expert.validation")}</span>
          </div>
          <p className="mt-1 font-mono text-muted-foreground">
            {pendingReviews} · {t("status.pending")} / {openReferrals} ·{" "}
            {t("status.open")}
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <SidebarNav items={navItems} />
        </div>

        <div className="border-t border-border p-4 text-xs">
          <p className="font-medium text-foreground truncate">{currentUser.name}</p>
          <Link
            to="/"
            className="mt-2 inline-block font-medium text-primary hover:underline"
          >
            ← {t("nav.backToWebsite")}
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-xs">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="min-h-[44px] min-w-[44px] lg:hidden"
                    aria-label="Open expert menu"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72">
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2 text-left">
                      <BrandMark size={28} />
                      <span>{t("roles.expert")}</span>
                    </SheetTitle>
                  </SheetHeader>
                  <div className="mt-5">
                    <SidebarNav
                      items={navItems}
                      onNavigate={() => setMobileOpen(false)}
                    />
                  </div>
                </SheetContent>
              </Sheet>
              <span className="text-sm font-medium text-foreground">
                {t("roles.expert")}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <LanguageToggle compact />
              <WorkspaceSwitcher activeRole="expert" />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
