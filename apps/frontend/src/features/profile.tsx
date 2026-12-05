import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  ErrorState,
  LoadingIndicator,
  SegmentedControl,
  Switch,
  useTheme,
} from "@yuristim/ui";
import {
  Bell,
  CircleDollarSign,
  CreditCard,
  Database,
  Download,
  Globe2,
  HelpCircle,
  Info,
  Languages,
  Laptop,
  LogOut,
  Moon,
  Palette,
  ReceiptText,
  Shield,
  Sparkles,
  Sun,
  Trash2,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { SectionHeader } from "../components/shell";
import { apiRequest, errorMessage, frontendApi, type Account, type Locale } from "../lib/api";

type Balance = {
  availableMicrocredits: number;
  reservedMicrocredits: number;
  availableCredits: number;
  buckets: { sourceType: string; availableMicrocredits: number }[];
};
type Subscription = { plan: "free" | "pro"; active: { expiresAt?: string } | null };
type Session = {
  id: string;
  platform: string;
  deviceName: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

const formatCredits = (microcredits?: number): string =>
  microcredits === undefined
    ? "—"
    : new Intl.NumberFormat("uz-UZ").format(Math.floor(microcredits / 1_000_000));

export const ProfilePage = ({ account }: { account: Account }) => {
  const client = useQueryClient();
  const navigate = useNavigate();
  const { mode, setMode } = useTheme();
  const [locale, setLocale] = useState<Locale>(account.settings.locale);
  const balance = useQuery({
    queryKey: ["financial-balance"],
    queryFn: () => apiRequest<Balance>("/api/v1/financial/balance"),
  });
  const subscription = useQuery({
    queryKey: ["subscription"],
    queryFn: () => apiRequest<Subscription>("/api/v1/financial/subscription"),
  });
  const ledger = useQuery({
    queryKey: ["ledger"],
    queryFn: () => apiRequest<{ entries: unknown[] }>("/api/v1/financial/ledger?limit=20"),
  });
  const sessions = useQuery({
    queryKey: ["sessions"],
    queryFn: () =>
      apiRequest<{ sessions: Session[]; currentSessionId: string }>("/api/v1/account/sessions"),
  });
  const update = useMutation({
    mutationFn: (input: Record<string, unknown>) =>
      apiRequest("/api/v1/account/profile", { method: "PATCH", body: JSON.stringify(input) }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["account"] }),
  });
  const logout = useMutation({
    mutationFn: frontendApi.logout,
    onSuccess: () => {
      client.clear();
      void navigate("/");
      window.location.reload();
    },
  });
  const requestExport = useMutation({
    mutationFn: () =>
      apiRequest<{ status: string; reason: string }>("/api/v1/account/export", { method: "POST" }),
  });
  const total = balance.data?.availableMicrocredits;
  return (
    <div className="page-stack profile-page">
      <SectionHeader
        title="Profil va sozlamalar"
        description="Hisob, kreditlar, xavfsizlik, personalization va platforma sozlamalari."
        icon={UserRound}
      />
      <div className="profile-grid-main">
        <div className="page-stack">
          <Card className="profile-hero">
            <div className="profile-avatar">
              {(account.displayName ?? account.telegramDisplayName ?? "Y")
                .slice(0, 1)
                .toUpperCase()}
            </div>
            <div>
              <h2>
                {account.displayName ?? account.telegramDisplayName ?? "Yuristim foydalanuvchisi"}
              </h2>
              <p>
                {account.telegramUsername
                  ? `@${account.telegramUsername}`
                  : "Telegram orqali tasdiqlangan"}
              </p>
            </div>
            <span className="status-badge status-available">{account.status}</span>
          </Card>
          <SettingsGroup title="Til va ko‘rinish" icon={Palette}>
            <SettingRow icon={Languages} title="Interfeys tili" description="UZ / RU / EN">
              <SegmentedControl
                label="Til"
                value={locale}
                options={[
                  { value: "uz", label: "UZ" },
                  { value: "ru", label: "RU" },
                  { value: "en", label: "EN" },
                ]}
                onValueChange={(value) => {
                  setLocale(value);
                  update.mutate({ locale: value });
                }}
              />
            </SettingRow>
            <SettingRow
              icon={mode === "dark" ? Moon : Sun}
              title="Mavzu"
              description="Faqat shu qurilmada saqlanadi"
            >
              <SegmentedControl
                label="Mavzu"
                value={mode}
                options={[
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                  { value: "system", label: "System" },
                ]}
                onValueChange={setMode}
              />
            </SettingRow>
            <SettingRow
              icon={Bell}
              title="Bildirishnomalar"
              description="Notification adapter hozir sozlanmagan"
            >
              <Switch
                label="Bildirishnomalar"
                checked={account.settings.notificationsEnabled}
                onCheckedChange={(value) => update.mutate({ notificationsEnabled: value })}
              />
            </SettingRow>
          </SettingsGroup>
          <SettingsGroup title="Xavfsizlik va maxfiylik" icon={Shield}>
            <SettingRow
              icon={Laptop}
              title="Sessiyalar va qurilmalar"
              description={`${sessions.data?.sessions.length ?? 0} ta sessiya`}
            >
              <Button variant="secondary" size="sm">
                Ko‘rish
              </Button>
            </SettingRow>
            <SettingRow
              icon={Database}
              title="AI personalization va Memory"
              description="Rozilik asosida boshqariladi"
            >
              <Button variant="secondary" size="sm">
                Boshqarish
              </Button>
            </SettingRow>
            <SettingRow
              icon={Download}
              title="Ma’lumotlarni eksport qilish"
              description={
                requestExport.data?.status === "blocked_storage"
                  ? "Private storage mavjud emas"
                  : "ZIP/JSON eksport foundation"
              }
            >
              <Button
                variant="secondary"
                size="sm"
                loading={requestExport.isPending}
                onClick={() => requestExport.mutate()}
              >
                So‘rash
              </Button>
            </SettingRow>
            <SettingRow
              icon={Trash2}
              title="Hisobni o‘chirish"
              description="Qayta tasdiqlash va oqibatlarni ko‘rsatish talab qilinadi"
            >
              <Button variant="danger" size="sm">
                O‘chirish
              </Button>
            </SettingRow>
          </SettingsGroup>
          <SettingsGroup title="Yordam" icon={HelpCircle}>
            <SettingRow
              icon={HelpCircle}
              title="Yordam markazi"
              description="Ko‘p beriladigan savollar va bog‘lanish"
            >
              <Button variant="secondary" size="sm">
                Ochish
              </Button>
            </SettingRow>
            <SettingRow
              icon={Info}
              title="Platforma haqida"
              description="Yuristim v0.12.0 · Stage 12"
            >
              <span />
            </SettingRow>
          </SettingsGroup>
          <Button
            variant="secondary"
            size="lg"
            loading={logout.isPending}
            onClick={() => logout.mutate()}
          >
            <LogOut className="size-5" />
            Xavfsiz chiqish
          </Button>
        </div>
        <aside className="page-stack">
          <Card className="balance-card">
            <CircleDollarSign className="size-7" />
            <span>Umumiy balans</span>
            {balance.isPending ? (
              <LoadingIndicator />
            ) : balance.error ? (
              <ErrorState
                title="Balans olinmadi"
                description={errorMessage(balance.error).detail}
              />
            ) : (
              <strong>{formatCredits(total)} kredit</strong>
            )}
            <div className="balance-meta">
              <span>Free haftalik</span>
              <span>Pro obuna</span>
              <span>Xarid</span>
            </div>
          </Card>
          <Card>
            <div className="card-title">
              <Sparkles />
              <h3>Tarif</h3>
            </div>
            <p className="muted">{subscription.data?.plan === "pro" ? "Pro" : "Free"}</p>
            <Button className="w-full" disabled>
              <CreditCard className="size-4" />
              Pro sotib olish — Ishlanmoqda
            </Button>
          </Card>
          <Card>
            <div className="card-title">
              <ReceiptText />
              <h3>So‘nggi tranzaksiyalar</h3>
            </div>
            {ledger.isPending ? (
              <LoadingIndicator />
            ) : ledger.data?.entries.length === 0 ? (
              <p className="muted">Tranzaksiya yo‘q</p>
            ) : (
              <pre className="compact-json">
                {JSON.stringify(ledger.data?.entries.slice(0, 3), null, 2)}
              </pre>
            )}
          </Card>
          <Card>
            <div className="card-title">
              <Globe2 />
              <h3>To‘lovlar</h3>
            </div>
            <p className="muted">Real to‘lov va kredit paketlari backendda o‘chirilgan.</p>
            <span className="working-label">Ishlanmoqda</span>
          </Card>
        </aside>
      </div>
    </div>
  );
};

const SettingsGroup = ({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Shield;
  children: React.ReactNode;
}) => (
  <Card className="settings-group">
    <div className="card-title">
      <Icon />
      <h3>{title}</h3>
    </div>
    <div className="settings-list">{children}</div>
  </Card>
);
const SettingRow = ({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Shield;
  title: string;
  description: string;
  children: React.ReactNode;
}) => (
  <div className="setting-row">
    <Icon className="setting-icon" />
    <div>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
    <div className="setting-control">{children}</div>
  </div>
);
