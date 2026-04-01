"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Building2, KeyRound, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { clearAccessToken, getAccessToken } from "@/lib/auth-store";
import { companyService } from "@/services/company-service";
import { CompanySidebar, CompanySidebarTrigger } from "@/components/company-sidebar";
import { ChangePasswordModal } from "@/components/change-password-modal";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const SIDEBAR_COLLAPSED_KEY = "talent_hub_company_sidebar_collapsed";

function getSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  const v = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
  return v === "true";
}

function setSidebarCollapsed(value: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(value));
}

export function CompanyLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setSidebarCollapsedState(getSidebarCollapsed());
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  function toggleSidebarCollapsed() {
    setSidebarCollapsedState((prev) => {
      const next = !prev;
      setSidebarCollapsed(next);
      return next;
    });
  }

  const router = useRouter();
  const token = getAccessToken();

  const { data: company } = useQuery({
    queryKey: ["company", "me"],
    queryFn: () => companyService.findMe(),
    enabled: !!mounted && !!token,
  });

  useEffect(() => {
    if (mounted && !token) {
      router.replace("/login/company");
    }
  }, [mounted, token, router]);

  function handleLogout() {
    clearAccessToken();
    setMobileOpen(false);
    router.push("/login/company");
  }

  if (!mounted || !token) {
    return <div className="min-h-screen bg-background" suppressHydrationWarning />;
  }

  return (
    <div className="min-h-screen bg-background">
      <CompanySidebar
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        collapsed={sidebarCollapsed}
      />
      <button
        type="button"
        aria-hidden
        tabIndex={-1}
        onClick={() => setMobileOpen(false)}
        className={cn(
          "fixed inset-0 z-30 bg-black/50 md:hidden",
          mobileOpen ? "block" : "hidden"
        )}
      />
      <header
        className={cn(
          "fixed top-0 right-0 left-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-border bg-background px-4 transition-[left] duration-200",
          sidebarCollapsed ? "md:left-16" : "md:left-64"
        )}
      >
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden md:flex"
            onClick={toggleSidebarCollapsed}
            aria-label={sidebarCollapsed ? "Expandir menu" : "Recolher menu"}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </Button>
          <CompanySidebarTrigger open={mobileOpen} onToggle={() => setMobileOpen(!mobileOpen)} />
          <div className="flex items-center gap-2 md:hidden">
            <Building2 className="h-6 w-6 text-primary" />
            <span className="font-semibold text-foreground">Talent Hub - Empresas</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="truncate max-w-[140px] sm:max-w-[200px] text-sm text-muted-foreground">
            {company?.tradeName ?? "…"}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="sm" className="gap-1.5">
                <span className="hidden sm:inline">Sessão</span>
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onSelect={() => setChangePasswordOpen(true)}>
                <KeyRound className="h-4 w-4" />
                Alterar senha
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ChangePasswordModal open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />
        </div>
      </header>
      <main
        className={cn(
          "pt-14 min-h-screen transition-[padding-left] duration-200",
          sidebarCollapsed ? "md:pl-16" : "md:pl-64"
        )}
      >
        <div className="p-4 md:p-6">{children}</div>
      </main>
    </div>
  );
}
