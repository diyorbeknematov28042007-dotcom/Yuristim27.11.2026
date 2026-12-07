import { useQuery } from "@tanstack/react-query";
import {
  AppShell,
  Button,
  Header,
  ModelSelector,
  ProfileButton,
  Sheet,
  Sidebar,
  type NavigationItem,
  type YuristimModel,
} from "@yuristim/ui";
import {
  Calculator,
  CircleUserRound,
  FlaskConical,
  MessageSquarePlus,
  MessagesSquare,
  SearchCheck,
  Scale,
  Settings,
  UserSearch,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { appCopy } from "../lib/i18n";
import { frontendApi, type Account, type Locale } from "../lib/api";

const routeFor = (id: string): string =>
  ({
    ai: "/",
    lawyers: "/lawyers",
    research: "/research",
    interactive: "/interactive",
    history: "/history",
    profile: "/profile",
  })[id] ?? "/";

const currentId = (pathname: string): string => {
  if (pathname.startsWith("/lawyers")) return "lawyers";
  if (pathname.startsWith("/research")) return "research";
  if (pathname.startsWith("/interactive")) return "interactive";
  if (pathname.startsWith("/profile")) return "profile";
  if (pathname.startsWith("/history")) return "history";
  return "ai";
};

export const ProductShell = ({
  account,
  model,
  onModelChange,
  children,
}: {
  account: Account;
  model: YuristimModel;
  onModelChange: (model: YuristimModel) => void;
  children: ReactNode;
}) => {
  useEffect(() => window.__yuristimStartup?.report?.("app"), []);
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const locale: Locale = account.settings.locale;
  const services = useQuery({
    queryKey: ["services", locale],
    queryFn: () => frontendApi.services(locale),
  });
  const availability = Object.fromEntries(
    (services.data?.services ?? []).map((service) => [service.id, service.status]),
  );
  const active = currentId(location.pathname);
  const navigationItem = (
    input: Omit<NavigationItem, "badge"> & { badge?: string | undefined },
  ): NavigationItem => {
    const { badge, ...item } = input;
    return badge === undefined ? item : { ...item, badge };
  };
  const items = useMemo<NavigationItem[]>(
    () => [
      navigationItem({
        id: "ai",
        label: appCopy(locale, "ai"),
        icon: Scale,
        active: active === "ai",
        badge: availability["yuristim-ai"] === "available" ? undefined : "●",
        onSelect: () => {
          void navigate(routeFor("ai"));
        },
      }),
      navigationItem({
        id: "lawyers",
        label: appCopy(locale, "lawyers"),
        icon: UserSearch,
        active: active === "lawyers",
        badge: availability.lawyers === "available" ? undefined : "●",
        onSelect: () => {
          void navigate(routeFor("lawyers"));
        },
      }),
      navigationItem({
        id: "research",
        label: appCopy(locale, "research"),
        icon: FlaskConical,
        active: active === "research",
        badge: availability.research === "available" ? undefined : "●",
        onSelect: () => {
          void navigate(routeFor("research"));
        },
      }),
      navigationItem({
        id: "interactive",
        label: appCopy(locale, "interactive"),
        icon: Calculator,
        active: active === "interactive",
        badge: availability.interactive === "available" ? undefined : "●",
        onSelect: () => {
          void navigate(routeFor("interactive"));
        },
      }),
      navigationItem({
        id: "history",
        label: appCopy(locale, "history"),
        icon: MessagesSquare,
        active: active === "history",
        onSelect: () => {
          void navigate(routeFor("history"));
        },
      }),
    ],
    [
      active,
      availability.interactive,
      availability.lawyers,
      availability.research,
      availability["yuristim-ai"],
      locale,
      navigate,
    ],
  );
  const sidebar = (
    <Sidebar
      collapsed={collapsed}
      onCollapsedChange={setCollapsed}
      items={items}
      footer={
        <div className="grid gap-1">
          <Button
            variant="secondary"
            className="w-full justify-start"
            onClick={() => {
              void navigate("/");
            }}
          >
            <MessageSquarePlus className="size-5" />
            {collapsed ? (
              <span className="sr-only">{appCopy(locale, "newChat")}</span>
            ) : (
              appCopy(locale, "newChat")
            )}
          </Button>
          <ProfileButton
            name={account.displayName ?? account.telegramDisplayName ?? appCopy(locale, "profile")}
            onClick={() => {
              void navigate("/profile");
            }}
          />
        </div>
      }
    />
  );
  const mobileSidebar = (
    <Sidebar
      items={items}
      footer={
        <ProfileButton
          name={account.displayName ?? appCopy(locale, "profile")}
          onClick={() => {
            void navigate("/profile");
            setMobileOpen(false);
          }}
        />
      }
    />
  );
  const title = items.find((item) => item.id === active)?.label ?? appCopy(locale, "profile");
  return (
    <>
      {import.meta.env.DEV && document.documentElement.classList.contains("development-preview") ? (
        <div className="development-preview-banner">
          DEVELOPMENT PREVIEW · Faqat sintetik UI holatlari · real ma’lumot emas
        </div>
      ) : null}
      <AppShell
        sidebar={sidebar}
        header={
          <Header
            title={title}
            onMenu={() => setMobileOpen(true)}
            center={
              active === "ai" ? (
                <ModelSelector value={model} onValueChange={onModelChange} />
              ) : undefined
            }
            actions={
              <Button
                variant="ghost"
                size="icon"
                aria-label={appCopy(locale, "profile")}
                onClick={() => {
                  void navigate("/profile");
                }}
              >
                <CircleUserRound className="size-5" />
              </Button>
            }
          />
        }
        {...(active === "ai" ? { className: "ai-main" } : {})}
      >
        {children}
      </AppShell>
      <Sheet
        side="left"
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        title="Yuristim"
        description="Asosiy menyu"
      >
        {mobileSidebar}
      </Sheet>
    </>
  );
};

export const AvailabilityBadge = ({ status }: { status: string }) => (
  <span className={`status-badge status-${status}`}>
    <SearchCheck className="size-4" />
    {status === "available" ? "Mavjud" : status === "coming_soon" ? "Tayyorlanmoqda" : "Bloklangan"}
  </span>
);

export const SectionHeader = ({
  title,
  description,
  icon: Icon = Settings,
  action,
}: {
  title: string;
  description: string;
  icon?: typeof Settings;
  action?: ReactNode;
}) => (
  <div className="section-header">
    <div className="section-icon">
      <Icon aria-hidden="true" />
    </div>
    <div className="min-w-0 flex-1">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
    {action}
  </div>
);
