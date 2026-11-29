import { Menu } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet } from "react-router-dom";

import { BrandMark } from "@/components/common/BrandMark";
import { LanguageToggle } from "@/components/common/LanguageToggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/utils/cn";

/** Public marketing, vocabulary exploration, and authentication shell layout. */
export function PublicLayout() {
  const { t } = useTranslation("common");
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { to: "/", label: t("nav.home"), end: true },
    { to: "/about", label: t("nav.about") },
    { to: "/explore", label: t("nav.exploreVocabulary") },
    { to: "/how-it-works", label: t("nav.howItWorks") },
    { to: "/contact", label: t("nav.contact") },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3 shrink-0">
            <BrandMark size={36} />
            <div className="leading-tight">
              <p className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
                {t("brand.name")}
              </p>
              <p className="hidden text-[11px] text-muted-foreground sm:block">
                {t("brand.tagline")}
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-secondary text-primary"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <LanguageToggle />
            <Button asChild variant="ghost" size="sm" className="min-h-[40px]">
              <Link to="/login">{t("nav.login")}</Link>
            </Button>
            <Button asChild size="sm" className="min-h-[40px]">
              <Link to="/register">{t("nav.getStarted")}</Link>
            </Button>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <LanguageToggle compact />
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="min-h-[44px] min-w-[44px]"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px]">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2.5 text-left">
                    <BrandMark size={28} />
                    <span>{t("brand.name")}</span>
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-6 flex flex-col gap-2">
                  {navLinks.map((link) => (
                    <NavLink
                      key={link.to}
                      to={link.to}
                      end={link.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "text-foreground hover:bg-secondary",
                        )
                      }
                    >
                      {link.label}
                    </NavLink>
                  ))}
                  <div className="my-3 border-t border-border pt-4 flex flex-col gap-2">
                    <Button
                      asChild
                      variant="outline"
                      className="min-h-[44px] w-full"
                      onClick={() => setMobileOpen(false)}
                    >
                      <Link to="/login">{t("nav.login")}</Link>
                    </Button>
                    <Button
                      asChild
                      className="min-h-[44px] w-full"
                      onClick={() => setMobileOpen(false)}
                    >
                      <Link to="/register">{t("nav.getStarted")}</Link>
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <BrandMark size={30} />
              <span className="font-semibold text-foreground">{t("brand.name")}</span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("footer.summary")}
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              {t("footer.platform")}
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/about" className="hover:text-primary">
                  {t("nav.about")}
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-primary">
                  {t("nav.howItWorks")}
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-primary">
                  {t("nav.exploreVocabulary")}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-primary">
                  {t("nav.contact")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              {t("footer.workspaces")}
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/farmer" className="hover:text-primary">
                  {t("roles.farmer")}
                </Link>
              </li>
              <li>
                <Link to="/expert" className="hover:text-primary">
                  {t("roles.expert")}
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-primary">
                  {t("roles.admin")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              {t("footer.transparency")}
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("footer.transparencyNote")}
            </p>
          </div>
        </div>
        <div className="border-t border-border py-4">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <span>{t("footer.copyright")}</span>
            <Link to="/foundation" className="font-mono hover:text-primary">
              {t("footer.foundationLink")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
