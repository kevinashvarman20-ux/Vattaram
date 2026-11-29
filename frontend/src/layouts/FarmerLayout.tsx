import {
  BookOpen,
  History,
  Home,
  Languages,
  MapPin,
  Mic,
  MoreHorizontal,
  PlusCircle,
  Search,
  Sprout,
  User,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet } from "react-router-dom";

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

/**
 * Mobile-first Farmer workspace layout:
 * - Desktop: compact left sidebar + top header with district and speech indicator
 * - Mobile: compact top header + fixed 44px+ bottom navigation bar + "More" drawer
 */
export function FarmerLayout() {
  const { t } = useTranslation("common");
  const {
    uiLanguage,
    speechLanguage,
    selectedDistrictId,
    districts,
    currentUser,
  } = useAppSettings();
  const [moreOpen, setMoreOpen] = useState(false);

  const activeDistrict = districts.find((d) => d.id === selectedDistrictId);
  const districtLabel = activeDistrict
    ? uiLanguage === "ta"
      ? activeDistrict.nameTa
      : activeDistrict.nameEn
    : t("status.unassigned");

  const navItems: NavItemConfig[] = [
    { to: "/farmer", label: t("nav.farmer.home"), icon: Home, end: true },
    { to: "/farmer/assistant", label: t("nav.farmer.assistant"), icon: Mic },
    { to: "/farmer/identify", label: t("nav.farmer.identify"), icon: Search },
    { to: "/farmer/agri-help", label: t("nav.farmer.agriHelp"), icon: Sprout },
    { to: "/farmer/vocabulary", label: t("nav.farmer.vocabulary"), icon: BookOpen },
    { to: "/farmer/contribute", label: t("nav.farmer.contribute"), icon: PlusCircle },
    { to: "/farmer/contributions", label: t("nav.farmer.contributions"), icon: Languages },
    { to: "/farmer/history", label: t("nav.farmer.history"), icon: History },
    { to: "/farmer/profile", label: t("nav.farmer.profile"), icon: User },
  ];

  const bottomTabs = [
    { to: "/farmer", label: t("nav.farmer.home"), icon: Home, end: true },
    { to: "/farmer/assistant", label: t("nav.farmer.assistant"), icon: Mic },
    { to: "/farmer/identify", label: t("nav.farmer.identify"), icon: Search },
    { to: "/farmer/contribute", label: t("nav.farmer.contribute"), icon: PlusCircle },
  ];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
        <div className="flex items-center gap-2.5 border-b border-border px-5 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size={32} />
            <div>
              <p className="text-sm font-semibold text-foreground">
                {t("brand.shortName")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {t("roles.farmer")}
              </p>
            </div>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          <SidebarNav items={navItems} />
        </div>

        <div className="border-t border-border p-4 text-xs">
          <p className="font-medium text-foreground truncate">{currentUser.name}</p>
          <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>{districtLabel}</span>
          </p>
          <Link
            to="/"
            className="mt-3 inline-block text-xs font-medium text-primary hover:underline"
          >
            ← {t("nav.backToWebsite")}
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-xs">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 md:hidden">
              <Link to="/farmer" className="flex items-center gap-2">
                <BrandMark size={30} />
                <span className="text-sm font-semibold">{t("brand.shortName")}</span>
              </Link>
            </div>

            <div className="hidden items-center gap-3 md:flex">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 py-1 text-xs font-medium text-foreground">
                <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                {districtLabel}
              </span>
              <span className="rounded-full border border-border bg-background px-3 py-1 font-mono text-xs text-muted-foreground">
                {t("language.speechLanguage")}: {speechLanguage}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <LanguageToggle compact />
              <div className="hidden sm:block">
                <WorkspaceSwitcher activeRole="farmer" />
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 pb-24 sm:p-6 md:pb-10 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (44px+ touch targets) */}
      <nav
        aria-label="Mobile farmer navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/98 backdrop-blur-xs md:hidden"
      >
        <div className="grid grid-cols-5">
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground",
                  )
                }
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="max-w-full truncate">{tab.label}</span>
              </NavLink>
            );
          })}

          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                className="flex h-[56px] w-full flex-col items-center justify-center gap-1 rounded-none px-1 text-[11px] font-medium text-muted-foreground"
              >
                <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                <span>{t("nav.farmer.profile")}</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-2xl pb-8">
              <SheetHeader>
                <SheetTitle className="flex items-center justify-between text-left">
                  <span>{t("roles.farmer")}</span>
                  <WorkspaceSwitcher activeRole="farmer" />
                </SheetTitle>
              </SheetHeader>
              <div className="mt-4">
                <SidebarNav
                  items={navItems}
                  onNavigate={() => setMoreOpen(false)}
                />
                <div className="mt-4 border-t border-border pt-3">
                  <Link
                    to="/"
                    onClick={() => setMoreOpen(false)}
                    className="flex min-h-[44px] items-center px-3 text-sm font-medium text-primary"
                  >
                    ← {t("nav.backToWebsite")}
                  </Link>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </div>
  );
}
