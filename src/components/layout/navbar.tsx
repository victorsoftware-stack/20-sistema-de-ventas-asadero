"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Flame,
  Globe,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sun,
  User,
  X,
} from "lucide-react";
import { useI18n } from "@/i18n/context";
import { useTheme } from "@/components/providers/theme-provider";
import { useCart } from "@/components/providers/cart-provider";
import { useAuth } from "@/components/providers/auth-provider";

export function Navbar() {
  const pathname = usePathname();
  const { locale, t, toggleLocale } = useI18n();
  const { theme, mounted, toggleTheme } = useTheme();
  const { totalItems, openCart } = useCart();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = (href: string) => {
    const active = pathname === href;
    return `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      active
        ? "bg-[#c8431f] text-white shadow-sm"
        : "text-[#4a372f] hover:bg-[#efe4d6] dark:text-[#e6d8ca] dark:hover:bg-[#2a201b]"
    }`;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#e2d4c5] bg-[#fbf7f2]/90 backdrop-blur-md dark:border-[#3a2b24] dark:bg-[#14100e]/90 no-print">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#211510] dark:text-[#f7efe5]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#d94e28] to-[#b83214] text-white shadow-md shadow-[#d94e28]/25">
            <Flame className="h-5 w-5" />
          </span>
          <span className="font-rustic text-xl">{t.brand.name}</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5" aria-label="Main">
          <Link href="/" className={navLinkClass("/")}>
            {t.nav.menu}
          </Link>
          {user && (
            <Link href="/orders" className={navLinkClass("/orders")}>
              {t.nav.orders}
            </Link>
          )}
          {user && (user.role === "CASHIER" || user.role === "ADMIN") && (
            <Link href="/pos" className={navLinkClass("/pos")}>
              <Store className="h-4 w-4" />
              {t.nav.pos}
            </Link>
          )}
          {user && user.role === "ADMIN" && (
            <Link href="/admin" className={navLinkClass("/admin")}>
              <ShieldCheck className="h-4 w-4" />
              {t.nav.admin}
            </Link>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="lang-toggle"
            onClick={toggleLocale}
            aria-label={locale === "es" ? "Switch to English" : "Cambiar a Español"}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#e2d4c5] bg-white/80 px-2.5 text-xs font-semibold text-[#3b261d] transition hover:border-[#c8431f] dark:border-[#3a2b24] dark:bg-[#1e1714] dark:text-[#f7efe5]"
          >
            <Globe className="h-3.5 w-3.5 text-[#d94e28]" />
            <span>{locale.toUpperCase()}</span>
          </button>

          <button
            type="button"
            data-testid="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? t.nav.themeLight : t.nav.themeDark}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e2d4c5] bg-white/80 text-[#3b261d] transition hover:border-[#c8431f] dark:border-[#3a2b24] dark:bg-[#1e1714] dark:text-[#f59e0b]"
          >
            {mounted && theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            data-testid="cart-button"
            onClick={openCart}
            className="relative inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#c8431f] px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#b23615]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">{t.nav.cart}</span>
            {totalItems > 0 && (
              <span
                data-testid="cart-badge"
                className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f59e0b] px-1.5 text-xs font-bold text-[#1a120e]"
              >
                {totalItems}
              </span>
            )}
          </button>

          {user ? (
            <div className="hidden md:flex items-center gap-2 pl-1">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#f3eae0] px-2.5 py-1.5 text-xs font-medium text-[#3b261d] dark:bg-[#281e1a] dark:text-[#f7efe5]">
                <User className="h-3.5 w-3.5 text-[#d94e28]" />
                <span className="max-w-[110px] truncate">{user.name.split(" ")[0]}</span>
                <span className="rounded bg-[#d94e28]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#c8431f] dark:text-[#f59e0b]">
                  {user.role}
                </span>
              </span>
              <button
                type="button"
                data-testid="logout-button"
                onClick={logout}
                title={t.nav.logout}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#e2d4c5] px-2.5 text-xs font-medium text-[#5c463c] hover:border-[#c8431f] hover:text-[#c8431f] dark:border-[#3a2b24] dark:text-[#bba99a]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              data-testid="nav-login-link"
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e2d4c5] bg-white/80 px-3 text-sm font-medium text-[#3b261d] transition hover:border-[#c8431f] dark:border-[#3a2b24] dark:bg-[#1e1714] dark:text-[#f7efe5]"
            >
              <User className="h-4 w-4 text-[#d94e28]" />
              {t.nav.login}
            </Link>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            data-testid="mobile-menu-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#e2d4c5] md:hidden dark:border-[#3a2b24]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Panel */}
      {mobileOpen && (
        <div className="border-t border-[#e2d4c5] bg-[#fbf7f2] px-4 py-3 md:hidden dark:border-[#3a2b24] dark:bg-[#14100e]">
          <nav className="flex flex-col gap-1.5">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass("/")}
            >
              {t.nav.menu}
            </Link>
            {user && (
              <Link
                href="/orders"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/orders")}
              >
                {t.nav.orders}
              </Link>
            )}
            {user && (user.role === "CASHIER" || user.role === "ADMIN") && (
              <Link
                href="/pos"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/pos")}
              >
                <Store className="h-4 w-4" />
                {t.nav.pos}
              </Link>
            )}
            {user && user.role === "ADMIN" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/admin")}
              >
                <ShieldCheck className="h-4 w-4" />
                {t.nav.admin}
              </Link>
            )}
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#c8431f] hover:bg-[#efe4d6] dark:hover:bg-[#281e1a]"
              >
                <LogOut className="h-4 w-4" />
                {t.nav.logout} ({user.name.split(" ")[0]})
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass("/login")}
              >
                <User className="h-4 w-4" />
                {t.nav.login}
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
