import type { AdminPermission } from "@yuristim/admin";
import { YuristimLogo } from "@yuristim/ui";
import {
  Activity,
  Bell,
  Bot,
  BrainCircuit,
  Building2,
  Calculator,
  ChartNoAxesCombined,
  CircleDollarSign,
  Code2,
  Database,
  Headphones,
  LayoutDashboard,
  Menu,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import type { AdminContext } from "../lib/api";

const items: Array<{
  to: string;
  label: string;
  icon: typeof Activity;
  permission: AdminPermission;
}> = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard:read" },
  { to: "/users", label: "Foydalanuvchilar", icon: Users, permission: "users:read" },
  { to: "/ai", label: "AI boshqaruvi", icon: BrainCircuit, permission: "ai:read" },
  { to: "/lawyers", label: "Yuristlar", icon: Scale, permission: "lawyers:review" },
  { to: "/research", label: "Izlanish", icon: Search, permission: "research:manage" },
  {
    to: "/interactive",
    label: "Interaktiv xizmatlar",
    icon: Calculator,
    permission: "interactive:manage",
  },
  { to: "/finance", label: "Moliya", icon: CircleDollarSign, permission: "finance:read" },
  { to: "/legal", label: "Huquqiy baza", icon: Database, permission: "legal:manage" },
  {
    to: "/infrastructure",
    label: "Infratuzilma",
    icon: Building2,
    permission: "infrastructure:read",
  },
  {
    to: "/notifications",
    label: "Bildirishnomalar",
    icon: Bell,
    permission: "notifications:manage",
  },
  { to: "/support", label: "Support", icon: Headphones, permission: "support:manage" },
  { to: "/security", label: "Security Center", icon: ShieldCheck, permission: "security:read" },
  { to: "/analytics", label: "Analitika", icon: ChartNoAxesCombined, permission: "dashboard:read" },
  { to: "/settings", label: "Sozlamalar", icon: Settings, permission: "dashboard:read" },
  { to: "/development", label: "Development Tracker", icon: Code2, permission: "development:read" },
];

export const AdminShell = ({
  context,
  children,
}: {
  context: AdminContext;
  children: ReactNode;
}) => {
  const [open, setOpen] = useState(false);
  const visible = items.filter((item) => context.permissions.includes(item.permission));
  return (
    <div className="admin-layout">
      <a className="admin-skip-link" href="#admin-main">
        Asosiy kontentga o‘tish
      </a>
      <aside className={`admin-sidebar ${open ? "is-open" : ""}`} aria-label="Admin navigatsiyasi">
        <div className="admin-brand">
          <YuristimLogo fallback="text" />
          <div>
            <strong>Yuristim</strong>
            <span>Admin Panel</span>
          </div>
          <button
            aria-label="Menyuni yopish"
            className="admin-mobile-close"
            onClick={() => setOpen(false)}
          >
            <X />
          </button>
        </div>
        <nav aria-label="Admin navigatsiyasi">
          {visible.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <footer>
          <Bot aria-hidden="true" />
          <div>
            <strong>{context.roles.join(", ")}</strong>
            <span>TOTP tasdiqlangan</span>
          </div>
        </footer>
      </aside>
      {open ? (
        <button
          className="admin-overlay"
          aria-label="Menyuni yopish"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <div className="admin-workspace">
        <header className="admin-topbar">
          <button
            className="admin-menu-button"
            aria-label="Menyuni ochish"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <div>
            <Activity aria-hidden="true" />
            <span>V3 staging · real backend</span>
          </div>
          <BadgeStatus />
        </header>
        <main id="admin-main" className="admin-main">
          {children}
        </main>
      </div>
    </div>
  );
};

const BadgeStatus = () => (
  <span className="admin-live">
    <i /> Protected
  </span>
);
