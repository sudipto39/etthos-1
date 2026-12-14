"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Logo } from "@repo/ui/logo";
import {
  Search,
  Menu,
  X,
  ChevronDown,
  ExternalLink,
  LogIn,
  LogOut,
  LayoutDashboard,
  Send,
} from "lucide-react";
import { apiRequest } from "@/shared/api-client";
import { cn } from "@/shared/utils";

const navLinks = [
  { href: "/", label: "Home" },
  {
    label: "About",
    children: [
      { href: "/about", label: "About the Journal" },
      { href: "/about/aims-scope", label: "Aims & Scope" },
      { href: "/about/publisher", label: "Publisher Information" },
    ],
  },
  { href: "/editorial-board", label: "Editorial Board" },
  { href: "/issues", label: "Issues" },
  { href: "/guidelines", label: "Author Guidelines" },
  { href: "/policies", label: "Policies & Ethics" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    role: string;
    isReviewer?: boolean;
  } | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;

    async function loadUser() {
      try {
        const response = await apiRequest<{
          user: {
            id: string;
            email: string;
            firstName?: string | null;
            lastName?: string | null;
            role: string;
            isReviewer?: boolean;
          } | null;
        }>("/api/auth/me");

        if (!cancelled) {
          setCurrentUser(response.user);
        }
      } catch {
        if (!cancelled) {
          setCurrentUser(null);
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    }

    loadUser();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function handleLogout() {
    await apiRequest("/api/auth/logout", "POST");
    setCurrentUser(null);
    setMobileOpen(false);
    setAccountOpen(false);
    router.push("/");
    router.refresh();
  }

  const currentUserLabel =
    [currentUser?.firstName, currentUser?.lastName].filter(Boolean).join(" ") ||
    currentUser?.email ||
    "Account";
  const currentUserInitial =
    currentUser?.firstName?.[0] ||
    currentUser?.email?.[0]?.toUpperCase() ||
    "A";

  function isActiveHref(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const navItemClass = (active: boolean) =>
    cn(
      "whitespace-nowrap rounded-full px-3 py-1.5 text-[13.5px] 2xl:text-[14px] font-medium transition-colors",
      active
        ? "bg-[#1F605A]/10 text-[#1F605A] font-semibold"
        : "text-[#132238] hover:bg-black/5 hover:text-[#132238]",
    );

  return (
    <div suppressHydrationWarning className="w-full bg-[#FAF7F2]">
      {/* Top Institutional Bar */}
      <div className="bg-[#FAF7F2] text-[#132238] text-[11px] py-1.5 px-4 sm:px-6 lg:px-10 xl:px-12 border-b border-[#E6E0D4] select-none">
        <div className="w-full max-w-[1680px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs">
            <span>Published by</span>
            <a
              href="https://etthos.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#132238] hover:text-[#1F605A] transition-colors inline-flex items-center gap-1 group"
            >
              <span>Etthos Institute of Behavioral Research and Training Pvt. Ltd.</span>
              <ExternalLink className="w-3 h-3 text-[#1F605A] group-hover:translate-x-0.5 transition-transform" />
            </a>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-[12px] text-[#132238]">
            <span>ISSN: Pending (Online)</span>
            <span>|</span>
            <span className="font-semibold text-[#1F605A]">Open Access</span>
          </div>
        </div>
      </div>

      <nav className="sticky top-0 z-50 bg-[#FAF7F2] py-3 border-b border-[#E6E0D4] transition-all duration-300">
        <div className="w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between gap-3 lg:gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 sm:gap-3 text-left group shrink-0 focus:outline-none"
          >
            <div className="relative flex items-center justify-center h-9 sm:h-10 w-auto shrink-0">
              <Logo className="h-8 sm:h-9 w-auto text-primary" width={80} height={28} />
            </div>

            <div className="hidden md:block h-8 w-px bg-[#D6CEBF] shrink-0" />

            <div className="hidden md:block shrink-0">
              <div className="font-serif text-[1.1rem] font-semibold leading-tight text-[#132238]">
                Etthos Journal{" "}
                <span className="text-[0.75em] lowercase font-normal text-[#132238]">of</span>
              </div>
              <div className="text-[9.5px] font-medium uppercase tracking-[0.15em] text-[#132238] whitespace-nowrap">
                Health, Behavior and Applied Psychology
              </div>
            </div>
          </Link>

          <div className="hidden xl:flex items-center gap-0.5 2xl:gap-1">
            {navLinks.map((item) =>
              item.children ? (
                <div key={item.label} className="relative group">
                  <button
                    className={cn(
                      navItemClass(
                        item.children.some((child) => isActiveHref(child.href)),
                      ),
                      "flex items-center gap-1",
                    )}
                  >
                    {item.label}
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  <div className="invisible absolute left-0 top-full pt-1.5 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
                    <div className="w-64 rounded-2xl border border-[#E6E0D4] bg-[#FAF7F2] p-2 shadow-xl space-y-1">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          className={cn(
                            "block rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-colors",
                            isActiveHref(child.href)
                              ? "bg-[#1F605A]/10 text-[#1F605A]"
                              : "text-[#132238] hover:bg-black/5",
                          )}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href!}
                  className={navItemClass(isActiveHref(item.href!))}
                >
                  {item.label}
                </Link>
              ),
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {!authLoading && currentUser ? (
              <div className="relative hidden xl:block">
                <button
                  type="button"
                  onClick={() => setAccountOpen((open) => !open)}
                  className="flex max-w-[190px] items-center gap-2.5 rounded-full border border-[#D6CEBF] bg-[#FAF7F2] px-2 py-1 text-xs text-[#132238] transition-colors hover:bg-black/5 hover:border-[#1F605A]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1F605A]/10 text-xs font-semibold text-[#1F605A]">
                    {currentUserInitial}
                  </span>
                  <span className="min-w-0 flex-1 text-left leading-tight">
                    <span className="block truncate font-semibold">
                      {currentUserLabel}
                    </span>
                    <span className="block text-[9px] uppercase tracking-[0.18em] text-[#566479]">
                      {currentUser.role}
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#566479] transition-transform ${accountOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-[#E6E0D4] bg-[#FAF7F2] p-1.5 shadow-xl">
                    <Link
                      href="/dashboard"
                      className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#132238] transition-colors hover:bg-black/5"
                      onClick={() => setAccountOpen(false)}
                    >
                      <LayoutDashboard className="h-4 w-4 text-[#1F605A]" />
                      Dashboard
                    </Link>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#132238] transition-colors hover:bg-black/5"
                      onClick={handleLogout}
                    >
                      <LogOut className="h-4 w-4 text-[#1F605A]" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : !authLoading ? (
              <div className="hidden xl:flex items-center gap-2">
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold border border-[#D6CEBF] text-[#132238] hover:bg-black/5 hover:border-[#1F605A] transition-all shrink-0 whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#1F605A]" />
                  <span>User Login</span>
                </Link>
              </div>
            ) : null}
            <button
              type="button"
              className="p-2 rounded-full text-[#132238] hover:bg-black/5 hover:text-[#132238] transition-colors cursor-pointer shrink-0"
            >
              <Search className="h-4 w-4" />
              <span className="sr-only">Search</span>
            </button>
            <div className="hidden xl:block">
              {mounted && currentUser ? (
                <Link
                  href="/submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold text-white bg-gradient-to-r from-[#132238] via-[#1F605A] to-[#132238] hover:shadow-md hover:shadow-[#1F605A]/30 active:scale-95 transition-all duration-300 border border-[#B88944]/40 shrink-0 whitespace-nowrap"
                >
                  <Send className="w-3 h-3 text-[#D4A359]" />
                  <span>Submit Manuscript</span>
                </Link>
              ) : (
                <div className="flex flex-col items-end">
                  <button
                    type="button"
                    disabled
                    title="Login or signup first"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold text-white bg-gradient-to-r from-[#132238] via-[#1F605A] to-[#132238] border border-[#B88944]/40 shrink-0 whitespace-nowrap cursor-not-allowed opacity-100 disabled:opacity-100"
                  >
                    <Send className="w-3 h-3 text-[#D4A359]" />
                    <span>Submit Manuscript</span>
                  </button>
                  {!authLoading ? (
                    <p className="sr-only">Login or signup first</p>
                  ) : null}
                </div>
              )}
            </div>
            <button
              type="button"
              className="xl:hidden p-2 rounded-lg text-[#132238] hover:bg-black/5 transition-colors focus:outline-none cursor-pointer shrink-0"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
              <span className="sr-only">Menu</span>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="border-t border-border bg-white xl:hidden">
            <div className="container mx-auto px-4 py-4 space-y-1">
              {navLinks.map((item) =>
                item.children ? (
                  <div key={item.label}>
                    <button
                      onClick={() => setAboutOpen(!aboutOpen)}
                      className="flex w-full items-center justify-between rounded-full px-3 py-3 text-sm font-medium text-foreground/80 hover:bg-[#e7eee4] hover:text-primary"
                    >
                      {item.label}
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${aboutOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                    {aboutOpen && (
                      <div className="pl-4 space-y-1">
                        {item.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            className="block rounded-full px-3 py-2.5 text-sm text-foreground/75 hover:bg-[#e7eee4] hover:text-primary"
                            onClick={() => setMobileOpen(false)}
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href!}
                    className={cn(
                      "block rounded-full px-3 py-3 text-sm font-medium",
                      isActiveHref(item.href!)
                        ? "bg-[#e7eee4] text-primary"
                        : "text-foreground/80 hover:bg-[#e7eee4] hover:text-primary",
                    )}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </Link>
                ),
              )}
              <div className="pt-4 border-t border-border">
                {!authLoading && currentUser ? (
                  <div className="mb-3 space-y-2">
                    <div className="rounded-2xl border border-border bg-background/70 px-4 py-3 text-sm text-primary">
                      <p className="font-medium">{currentUserLabel}</p>
                      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                        {currentUser.role}
                      </p>
                    </div>
                    <Button
                      asChild
                      variant="outline"
                      className="w-full rounded-full border-border bg-white shadow-none hover:bg-[#e7eee4]"
                    >
                      <Link
                        href="/dashboard"
                        onClick={() => setMobileOpen(false)}
                      >
                        <LayoutDashboard className="h-4 w-4" />
                        Dashboard
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="w-full justify-center rounded-full text-foreground/75 hover:bg-[#e7eee4] hover:text-primary"
                      onClick={handleLogout}
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </Button>
                  </div>
                ) : !authLoading ? (
                  <Button
                    asChild
                    variant="outline"
                    className="mb-3 h-10 w-full rounded-full border-border bg-white text-primary shadow-none hover:bg-[#f4f6f3]"
                  >
                    <Link
                      href="/auth/login"
                      onClick={() => setMobileOpen(false)}
                    >
                      <LogIn className="h-4 w-4" />
                      User Login
                    </Link>
                  </Button>
                ) : null}
                {currentUser ? (
                  <Button
                    asChild
                    className="h-10 w-full rounded-full bg-primary text-primary-foreground shadow-none hover:bg-primary/90"
                  >
                    <Link href="/submit" onClick={() => setMobileOpen(false)}>
                      Submit Manuscript
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      disabled
                      className="h-10 w-full cursor-not-allowed rounded-full bg-primary text-primary-foreground opacity-100 shadow-none disabled:opacity-100"
                    >
                      Submit Manuscript
                    </Button>
                    {!authLoading ? (
                      <p className="mt-2 text-center text-xs text-muted-foreground">
                        Login or signup first
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>
    </div>
  );
}
