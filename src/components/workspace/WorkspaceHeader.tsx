import { BrandLockup } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate } from "react-router";

function initialsFor(name: string | null | undefined, email: string | null | undefined) {
  const source = name?.trim() || email?.trim() || "Crew";
  const words = source.split(/[\s@._-]+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

export function WorkspaceHeader({
  active = "dashboard",
}: {
  active?: "dashboard" | "mission" | "admin";
}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const displayName = user?.name || user?.email?.split("@")[0] || "Crew member";
  const initials = initialsFor(user?.name, user?.email);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const links = [
    { id: "dashboard" as const, label: "Overview", to: "/dashboard" },
    { id: "admin" as const, label: "Admin", to: "/admin" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#070b11]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-[1360px] items-center gap-3 px-4 sm:px-6">
        <Link to="/dashboard" aria-label="OUTPOST ZERO team workspace" className="shrink-0">
          <BrandLockup />
        </Link>

        <nav className="ml-5 hidden items-center gap-0.5 md:flex">
          {links.map((link) => (
            <Link
              key={link.id}
              to={link.to}
              className={cn(
                "rounded-lg px-3 py-2 text-[11px] transition-colors",
                active === link.id
                  ? "bg-white/[0.045] text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {link.label}
            </Link>
          ))}
          <Link
            to="/command"
            className="ml-1 flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <Rocket className="size-3" />
            Console
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-[#74c9a4]/20 bg-[#74c9a4]/[0.06] px-2.5 py-1 text-[9px] uppercase tracking-[0.13em] text-[#a7e3c8] sm:flex">
            <span className="size-1.5 rounded-full bg-[#74c9a4]" />
            Internal team
          </span>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-9 gap-2 rounded-full px-1.5 pr-2.5 text-[10.5px] text-muted-foreground hover:text-foreground"
              >
                <span className="flex size-6 items-center justify-center rounded-full border border-[#6fd9e4]/25 bg-[#6fd9e4]/10 text-[9px] font-semibold tracking-[0.04em] text-[#a9edf3]">
                  {initials || "OZ"}
                </span>
                <span className="hidden max-w-28 truncate sm:block">{displayName}</span>
                <ChevronDown className="size-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel className="space-y-0.5">
                <span className="block text-[11px] font-medium text-foreground">{displayName}</span>
                <span className="block truncate text-[9px] font-normal text-muted-foreground">
                  {user?.email ?? "Guest session · local saves"}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate("/dashboard")}>
                <LayoutDashboard className="size-3.5" /> Team overview
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/admin")}>
                <ShieldCheck className="size-3.5" /> Admin workspace
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("/command")}>
                <Rocket className="size-3.5" /> Mission console
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="size-3.5" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 md:hidden"
              aria-label="Open workspace navigation"
            >
              <Menu className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onClick={() => navigate("/dashboard")}>
              <LayoutDashboard className="size-3.5" /> Overview
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/admin")}>
              <ShieldCheck className="size-3.5" /> Admin workspace
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate("/command")}>
              <Rocket className="size-3.5" /> Mission console
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
