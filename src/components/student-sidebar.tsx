"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Briefcase,
  Building2,
  FileCheck,
  FileText,
  GraduationCap,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const navItems = [
  { href: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/student/resume", label: "Perfil e Currículo", icon: FileText },
  { href: "/student/jobs", label: "Vagas", icon: Briefcase },
  { href: "/student/companies", label: "Empresas", icon: Building2 },
  { href: "/student/applications", label: "Candidaturas", icon: FileCheck },
] as const;

type StudentSidebarProps = {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  collapsed?: boolean;
};

export function StudentSidebar({
  mobileOpen = false,
  onMobileClose,
  collapsed = false,
}: StudentSidebarProps) {
  const pathname = usePathname();

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar)] text-[var(--sidebar-foreground)]",
          "transition-[width] duration-200 ease-out md:translate-x-0",
          "max-md:pt-14 max-md:shadow-xl max-md:w-64",
          "w-64",
          collapsed ? "md:w-16" : "md:w-64",
          mobileOpen ? "max-md:translate-x-0" : "max-md:-translate-x-full"
        )}
        id="student-sidebar"
      >
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-[var(--sidebar-border)] px-4",
            collapsed ? "md:justify-center md:px-0" : "gap-2 max-md:justify-center"
          )}
        >
          <GraduationCap className="h-7 w-7 text-[var(--sidebar-primary)] shrink-0" />
          <span
            className={cn(
              "font-semibold",
              collapsed ? "md:hidden" : "max-md:sr-only"
            )}
          >
            Talent Hub - Estudantes
          </span>
        </div>
        <nav
          className={cn(
            "flex-1 space-y-1 overflow-y-auto p-3",
            collapsed && "md:px-2 md:py-3"
          )}
        >
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive =
              pathname === href ||
              (href !== "/student/dashboard" && pathname.startsWith(href));
            const linkContent = (
              <Link
                href={href}
                onClick={onMobileClose}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  collapsed && "md:justify-center md:px-2",
                  isActive
                    ? "bg-[var(--sidebar-accent)] text-[var(--sidebar-accent-foreground)]"
                    : "hover:bg-[var(--sidebar-accent)]/70 hover:text-[var(--sidebar-accent-foreground)]"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className={cn(collapsed && "md:hidden")}>{label}</span>
              </Link>
            );
            return (
              <div key={href}>
                {collapsed ? (
                  <Tooltip>
                    <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                    <TooltipContent side="right">{label}</TooltipContent>
                  </Tooltip>
                ) : (
                  linkContent
                )}
              </div>
            );
          })}
        </nav>
      </aside>
    </TooltipProvider>
  );
}

export function StudentSidebarTrigger({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="md:hidden"
      onClick={onToggle}
      aria-label={open ? "Fechar menu" : "Abrir menu"}
    >
      {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
    </Button>
  );
}
