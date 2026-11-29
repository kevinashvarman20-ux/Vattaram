import {
  BarChart3,
  BookOpenCheck,
  CheckSquare,
  GitCompare,
  LayoutDashboard,
  Languages,
  Map,
  Menu,
  MessageSquare,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Outlet, useLocation } from "react-router-dom";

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
import { cn } from "@/utils/cn";

/** Professional collapsible SaaS management layout for Administrators. */
export function AdminLayout() {
  const { t } = useTranslation("common");
  const { contributions } = useAppSettings();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const pendingCount = contributions.filter(
    (c) => c.status === "pending" || c.status === "clarification_required",
  ).length;

  const navItems: NavItemConfig[] = [
    { to: "/admin", label: t("nav.admin.overview"), icon: LayoutDashboard, end: true },
    { to: "/admin/products", label: t("nav.admin.products"), icon: Package },
    { to: "/admin/vocabulary", label: t("nav.admin.vocabulary"), icon: Languages },
    {
      to: "/admin/verification",
      label: t("nav.admin.verification"),
      icon: CheckSquare,
      badge: pendingCount,
    },
    { to: "/admin/districts", label: t("nav.admin.districts"), icon: Map },
    { to: "/admin/farmers", label: t("nav.admin.farmers"), icon: Users },
    { to: "/admin/knowledge", label: t("nav.admin.knowledge"), icon: BookOpenCheck },
    { to: "/admin/conversations", label: t("nav.admin.conversations"), icon: MessageSquare },
    { to: "/admin/regions", label: t("nav.admin.regions"), icon: GitCompare },
    { to: "/admin/analytics", label: t("nav.admin.analytics"), icon: BarChart3 },
    { to: "/admin/settings", label: t("nav.admin.settings"), icon: Settings },
  ];

  const activeItem = navItems.find((item) =>
    item.end
      ? location.pathname === item.to
      : location.pathname.startsWith(item.to),
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-card transition-all duration-200 lg:flex",
          collapsed ? "w-[74px]" : "w-64",
        )}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
          <Link to="/admin" className="flex items-center gap-2.5 overflow-hidden">
            <BrandMark size={30} className="shrink-0" />
            {!collapsed && (
              <div className="truncate">
                <p className="text-sm font-semibold text-foreground">
                  {t("brand.shortName")}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {t("roles.admin")}
                </p>
              </div>
            )}
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <SidebarNav items={navItems} collapsed={collapsed} />
        </div>

        <div className="border-t border-border p-3">
          {!collapsed && (
            <Link
              to="/"
              className="block px-2 py-1.5 text-xs font-medium text-primary hover:underline"
            >
              ← {t("nav.backToWebsite")}
            </Link>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-xs">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="hidden h-9 w-9 lg:inline-flex"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label="Toggle sidebar"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </Button>

              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="min-h-[44px] min-w-[44px] lg:hidden"
                    aria-label="Open admin menu"
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72 overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle className="flex items-center gap-2 text-left">
                      <BrandMark size={28} />
                      <span>{t("roles.admin")}</span>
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

              <div className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                <span className="hidden sm:inline">{t("roles.admin")}</span>
                <span className="hidden sm:inline">/</span>
                <span className="font-medium text-foreground">
                  {activeItem?.label ?? t("nav.admin.overview")}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <LanguageToggle compact />
              <WorkspaceSwitcher activeRole="admin" />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
