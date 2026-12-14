"use client";

import { Button, LoadingSkeleton, StatusBadge } from "@/components/ui";
import { useAuth } from "@/features/auth/auth-context";
import { ROLE_HOME_PATH, ROLE_LABEL, type UserRole } from "@/features/auth/types";
import { cn } from "@/lib/cn";
import { LogOut, Menu, Plane, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

interface NavItem {
  label: string;
  href: string;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  PELANGGAN: [
    { label: "Beranda", href: "/pelanggan" },
    { label: "Cari Penerbangan", href: "/" },
    { label: "Notifikasi", href: "/notifikasi" },
  ],
  PETUGAS_CHECKIN: [{ label: "Portal Check-in", href: "/checkin" }],
  ADMIN: [
    { label: "Ringkasan", href: "/admin" },
    { label: "Data Master", href: "/admin/master" },
    { label: "Jadwal & Tarif", href: "/admin/penerbangan" },
    { label: "Refund", href: "/admin/refund" },
  ],
  MANAJEMEN: [{ label: "Dashboard Manajemen", href: "/manajemen" }],
};

interface AppShellProps {
  requiredRole: UserRole;
  title: string;
  children: React.ReactNode;
}

export function AppShell({ requiredRole, title, children }: AppShellProps) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace("/masuk");
      return;
    }
    if (user.role !== requiredRole) {
      router.replace(ROLE_HOME_PATH[user.role]);
    }
  }, [isLoading, user, requiredRole, router]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  if (isLoading || !user || user.role !== requiredRole) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <LoadingSkeleton lines={3} />
        </div>
      </div>
    );
  }

  const navItems = ROLE_NAV_ITEMS[user.role];

  const handleLogout = async () => {
    await logout();
    router.push("/masuk");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="container mx-auto flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-control border border-border bg-surface text-foreground hover:bg-background transition-colors"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link
              href={ROLE_HOME_PATH[user.role]}
              className="flex items-center gap-2.5 rounded-control"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-control bg-primary text-white">
                <Plane className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-lg font-bold tracking-tight text-foreground">AeroTiket</span>
            </Link>

            <StatusBadge variant="primary" className="hidden sm:inline-flex">
              {ROLE_LABEL[user.role]}
            </StatusBadge>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <p className="text-sm font-semibold leading-tight text-foreground">{user.nama}</p>
              <p className="text-xs text-secondary">{user.email}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleLogout} className="h-9">
              <LogOut className="h-4 w-4 text-secondary" aria-hidden="true" />
              <span>Keluar</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col md:flex-row container mx-auto gap-6 py-6">
        <aside
          aria-label="Navigasi peran"
          className={cn(
            mobileMenuOpen ? "block" : "hidden",
            "md:block w-full md:w-60 shrink-0 rounded-card border border-border bg-surface p-3 h-fit"
          )}
        >
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center rounded-control px-3 py-2.5 text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-primary-soft text-primary"
                      : "text-secondary hover:bg-background hover:text-foreground"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="flex-1 min-w-0">
          <h1 className="text-[28px] sm:text-[32px] font-bold leading-[1.15] tracking-[-0.01em] text-foreground mb-6">
            {title}
          </h1>
          {children}
        </main>
      </div>
    </div>
  );
}
