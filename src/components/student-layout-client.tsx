"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, GraduationCap, KeyRound, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { clearAccessToken, getUserId } from "@/lib/auth-store";
import { studentService } from "@/services/student-service";
import { StudentSidebar, StudentSidebarTrigger } from "@/components/student-sidebar";
import { ChangePasswordModal } from "@/components/change-password-modal";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const SIDEBAR_COLLAPSED_KEY = "talent_hub_sidebar_collapsed";

function getSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  const v = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
  return v === "true";
}

function setSidebarCollapsed(value: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(value));
}

export function StudentLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  useEffect(() => {
    setSidebarCollapsedState(getSidebarCollapsed());
  }, []);

  function toggleSidebarCollapsed() {
    setSidebarCollapsedState((prev) => {
      const next = !prev;
      setSidebarCollapsed(next);
      return next;
    });
  }

  const router = useRouter();
  const userId = getUserId();

  const { data: student } = useQuery({
    queryKey: ["student", "layout", userId],
    queryFn: () => studentService.findMe(),
    enabled: !!userId,
  });

  const { data: profilePercentage } = useQuery({
    queryKey: ["student", "profile-completation-percentage"],
    queryFn: () => studentService.getProfileCompletationPercentage(),
    enabled: !!userId,
  });

  function handleLogout() {
    clearAccessToken();
    setMobileOpen(false);
    router.push("/login/student");
  }

  return (
    <div className="min-h-screen bg-background">
      <StudentSidebar
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        collapsed={sidebarCollapsed}
      />
      {/* Overlay quando sidebar aberta no mobile */}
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
      {/* Appbar: esquerda = menu + logo (mobile) | direita = nome + Sair */}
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
          <StudentSidebarTrigger open={mobileOpen} onToggle={() => setMobileOpen(!mobileOpen)} />
          <div className="flex items-center gap-2 md:hidden">
            <GraduationCap className="h-6 w-6 text-primary" />
            <span className="font-semibold text-foreground">Talent Hub</span>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-1 min-w-0 justify-end">
          {profilePercentage != null && (
            <div
              className="flex items-center gap-2 min-w-0 flex-1 max-w-[180px] sm:max-w-[220px]"
              title={`Perfil ${Math.round(profilePercentage)}% completo`}
            >
              <span className="text-sm font-medium text-muted-foreground shrink-0">
                Perfil
              </span>
              <div className="flex-1 min-w-0 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, profilePercentage))}%` }}
                />
              </div>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums text-foreground">
                {Math.round(profilePercentage)}%
              </span>
            </div>
          )}
          {student?.fullName && (
            <span className="truncate max-w-[140px] sm:max-w-[200px] text-sm text-muted-foreground" title={student.fullName}>
              {student.fullName}
            </span>
          )}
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
      {/* Conteúdo principal */}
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
