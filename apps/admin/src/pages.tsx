import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Input } from "@yuristim/ui";
import { AlertTriangle } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useParams } from "react-router-dom";
import { adminApi, type AdminUser } from "./lib/api";
import { Badge, Empty, PageHeader, Skeleton, Surface } from "./components/ui";

const credits = (microcredits: number) =>
  new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 0 }).format(microcredits / 1_000_000);

export const UsersPage = () => {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [plan, setPlan] = useState("");
  const queryString = useMemo(
    () =>
      new URLSearchParams({
        ...(search ? { q: search } : {}),
        ...(status ? { status } : {}),
        ...(plan ? { plan } : {}),
        limit: "50",
      }).toString(),
    [search, status, plan],
  );
  const users = useQuery({
    queryKey: ["admin-users", queryString],
    queryFn: () => adminApi.users(queryString),
  });
  return (
    <div className="admin-page">
      <PageHeader
        title="Foydalanuvchilar"
        description="Yagona hisob, tarif, balans, sessiya va rollar"
      />
      <Surface className="admin-filters">
        <Input
          aria-label="Foydalanuvchini qidirish"
          placeholder="Ism, username yoki UUID"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          aria-label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">Barcha statuslar</option>
          <option value="active">Active</option>
          <option value="restricted">Restricted</option>
          <option value="suspended">Suspended</option>
          <option value="banned">Banned</option>
          <option value="deletion_pending">Deletion pending</option>
        </select>
        <select aria-label="Tarif" value={plan} onChange={(event) => setPlan(event.target.value)}>
          <option value="">Barcha tariflar</option>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
        </select>
      </Surface>
      {users.isPending ? (
        <Skeleton className="h-80" />
      ) : users.error !== null ? (
        <ErrorPanel error={users.error} retry={() => void users.refetch()} />
      ) : users.data.users.length === 0 ? (
        <Empty
          title="Foydalanuvchi topilmadi"
          description="Filtrlarni o‘zgartirib qayta urinib ko‘ring."
        />
      ) : (
        <Surface className="admin-table-wrap">
          <table>
            <caption className="sr-only">Foydalanuvchilar ro‘yxati</caption>
            <thead>
              <tr>
                <th>Foydalanuvchi</th>
                <th>Status</th>
                <th>Tarif</th>
                <th>Balans</th>
                <th>Rol</th>
                <th>Oxirgi kirish</th>
              </tr>
            </thead>
            <tbody>
              {users.data.users.map((user) => (
                <UserRow key={user.id} user={user} />
              ))}
            </tbody>
          </table>
          <footer>{users.data.total} ta real hisob</footer>
        </Surface>
      )}
    </div>
  );
};

const UserRow = ({ user }: { user: AdminUser }) => (
  <tr>
    <td>
      <div className="admin-user">
        <span>{user.displayName.slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>
            <Link to={`/users/${user.id}`}>{user.displayName}</Link>
          </strong>
          <small>
            {user.telegramUsername === null ? user.id.slice(0, 8) : `@${user.telegramUsername}`}
          </small>
        </div>
      </div>
    </td>
    <td>
      <Badge
        tone={
          user.status === "active" ? "success" : user.status === "banned" ? "danger" : "warning"
        }
      >
        {user.status}
      </Badge>
    </td>
    <td>
      <Badge tone={user.plan === "pro" ? "pro" : "neutral"}>{user.plan.toUpperCase()}</Badge>
    </td>
    <td>{credits(user.balanceMicrocredits)}</td>
    <td>{user.roles.join(", ")}</td>
    <td>{new Date(user.lastAuthenticatedAt).toLocaleDateString("uz-UZ")}</td>
  </tr>
);

export const UserDetailPage = () => {
  const { accountId = "" } = useParams();
  const [grantId, setGrantId] = useState<string>();
  const queryClient = useQueryClient();
  const profile = useQuery({
    queryKey: ["admin-user", accountId, grantId],
    queryFn: () => adminApi.user(accountId, grantId),
    enabled: accountId.length > 0,
  });
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin-user", accountId] });
    await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
  };
  const statusMutation = useMutation({
    mutationFn: ({ status, reason }: { status: string; reason: string }) =>
      adminApi.updateUserStatus(accountId, status, reason),
    onSuccess: refresh,
  });
  const revokeMutation = useMutation({
    mutationFn: (sessionId: string) => adminApi.revokeUserSession(accountId, sessionId),
    onSuccess: refresh,
  });
  const revealMutation = useMutation({
    mutationFn: (reason: string) => adminApi.grantSensitiveAccess(accountId, reason),
    onSuccess: ({ id }) => setGrantId(id),
  });
  if (profile.isPending) return <Skeleton className="h-96" />;
  if (profile.error !== null)
    return <ErrorPanel error={profile.error} retry={() => void profile.refetch()} />;
  const user = profile.data;
  const changeStatus = (status: "active" | "restricted" | "suspended" | "banned") => {
    if (!window.confirm(`Hisob statusini “${status}” holatiga o‘zgartirasizmi?`)) return;
    const reason = window.prompt("Audit uchun asosni kiriting (kamida 8 belgi):")?.trim();
    if (reason === undefined || reason.length < 8) return;
    statusMutation.mutate({ status, reason });
  };
  const revealIdentity = () => {
    const reason = window.prompt("Maxfiy Telegram ID’ga kirish asosini kiriting:")?.trim();
    if (reason === undefined || reason.length < 12) return;
    revealMutation.mutate(reason);
  };
  return (
    <div className="admin-page">
      <PageHeader
        title={user.displayName ?? user.telegramDisplayName ?? "Foydalanuvchi"}
        description={`Hisob ${user.id}`}
        actions={<Link to="/users">← Ro‘yxatga qaytish</Link>}
      />
      <div className="admin-module-grid">
        <Surface>
          <div className="admin-card-heading">
            <div>
              <strong>Hisob holati</strong>
              <span>Tarif, balans va xavfsiz identifikatsiya</span>
            </div>
            <Badge tone={user.status === "active" ? "success" : "warning"}>{user.status}</Badge>
          </div>
          <dl className="admin-data-grid">
            <div>
              <dt>Telegram username</dt>
              <dd>{user.telegramUsername === null ? "—" : `@${user.telegramUsername}`}</dd>
            </div>
            <div>
              <dt>Telegram ID</dt>
              <dd>{user.telegramUserId}</dd>
            </div>
            <div>
              <dt>Balans</dt>
              <dd>{credits(user.balanceMicrocredits)} kredit</dd>
            </div>
            <div>
              <dt>Rollar</dt>
              <dd>{user.roles.join(", ")}</dd>
            </div>
          </dl>
          {!user.sensitiveIdentityRevealed ? (
            <Button
              variant="secondary"
              disabled={revealMutation.isPending}
              onClick={revealIdentity}
            >
              15 daqiqaga Telegram ID’ni ochish
            </Button>
          ) : (
            <Badge tone="warning">Vaqt bilan cheklangan maxfiy kirish</Badge>
          )}
        </Surface>
        <Surface>
          <div className="admin-card-heading">
            <div>
              <strong>Moderatsiya</strong>
              <span>Har bir amal sabab bilan audit qilinadi</span>
            </div>
          </div>
          <div className="admin-actions">
            <Button variant="secondary" onClick={() => changeStatus("active")}>
              Faollashtirish
            </Button>
            <Button variant="secondary" onClick={() => changeStatus("restricted")}>
              Cheklash
            </Button>
            <Button variant="secondary" onClick={() => changeStatus("suspended")}>
              To‘xtatish
            </Button>
            <Button variant="secondary" onClick={() => changeStatus("banned")}>
              Bloklash
            </Button>
          </div>
          {statusMutation.error === null ? null : (
            <p role="alert">{statusMutation.error.message}</p>
          )}
        </Surface>
      </div>
      <Surface>
        <div className="admin-card-heading">
          <div>
            <strong>Faol sessiyalar</strong>
            <span>Qaytarib bo‘lmaydigan bekor qilish tasdiq talab qiladi</span>
          </div>
        </div>
        {user.sessions.length === 0 ? (
          <Empty title="Sessiya yo‘q" description="Faol yoki tarixiy sessiya topilmadi." />
        ) : (
          <div className="admin-data-list">
            {user.sessions.map((session) => (
              <div key={session.id} className="admin-session-row">
                <div>
                  <strong>{session.platform}</strong>
                  <span>{session.device_name ?? "Noma’lum qurilma"}</span>
                </div>
                {session.revoked_at === null ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      if (window.confirm("Ushbu sessiyani darhol bekor qilasizmi?"))
                        revokeMutation.mutate(session.id);
                    }}
                  >
                    Sessiyani bekor qilish
                  </Button>
                ) : (
                  <Badge tone="neutral">Bekor qilingan</Badge>
                )}
              </div>
            ))}
          </div>
        )}
      </Surface>
      <Surface>
        <div className="admin-card-heading">
          <div>
            <strong>Ledger tarixi</strong>
            <span>Moliyaviy yozuvlar faqat o‘qish uchun</span>
          </div>
        </div>
        <DataView value={user.ledger} />
      </Surface>
    </div>
  );
};

type Endpoint = { key: string; label: string; path: string };
const endpoints: Record<string, Endpoint[]> = {
  ai: [
    {
      key: "models",
      label: "Model registry va provider availability",
      path: "/api/v1/admin/ai/models",
    },
    { key: "usage", label: "Token va xarajat statistikasi", path: "/api/v1/admin/ai/usage" },
  ],
  lawyers: [
    { key: "stats", label: "Katalog statistikasi", path: "/api/v1/admin/lawyers/statistics" },
    {
      key: "verification",
      label: "Verifikatsiya navbati",
      path: "/api/v1/admin/lawyers/verifications",
    },
    { key: "complaints", label: "Shikoyatlar", path: "/api/v1/admin/lawyers/complaints" },
  ],
  research: [
    { key: "status", label: "Izlanish tizimi holati", path: "/api/v1/admin/research/status" },
    { key: "sources", label: "Manba providerlari", path: "/api/v1/admin/research/sources" },
  ],
  interactive: [
    {
      key: "rules",
      label: "Formula va qoidalar versiyalari",
      path: "/api/v1/admin/interactive/rules",
    },
    {
      key: "parameters",
      label: "BHM / MHEKM parametrlari",
      path: "/api/v1/admin/interactive/parameters",
    },
  ],
  finance: [
    { key: "analytics", label: "Moliyaviy analitika", path: "/api/v1/admin/financial/analytics" },
    {
      key: "reconciliation",
      label: "Reconciliation",
      path: "/api/v1/admin/financial/reconciliation",
    },
  ],
  legal: [
    { key: "sources", label: "Rasmiy manbalar", path: "/api/v1/admin/legal/sources" },
    { key: "runs", label: "Ingestion holati", path: "/api/v1/admin/legal/ingestion-runs" },
    { key: "quarantine", label: "Karantin", path: "/api/v1/admin/legal/quarantine" },
  ],
  infrastructure: [
    {
      key: "resources",
      label: "Cloudflare resurslari",
      path: "/api/v1/admin/panel/infrastructure",
    },
  ],
  notifications: [
    {
      key: "status",
      label: "Notification delivery",
      path: "/api/v1/admin/panel/notifications/status",
    },
  ],
  support: [
    { key: "tickets", label: "Support navbati", path: "/api/v1/admin/panel/support/tickets" },
  ],
  security: [
    {
      key: "overview",
      label: "Security events va append-only audit",
      path: "/api/v1/admin/panel/security/overview",
    },
    { key: "roles", label: "RBAC vakolatlari", path: "/api/v1/admin/panel/security/roles" },
  ],
  analytics: [
    { key: "analytics", label: "Platform analitikasi", path: "/api/v1/admin/panel/analytics" },
  ],
  settings: [
    {
      key: "settings",
      label: "Global sozlamalar va feature flags",
      path: "/api/v1/admin/panel/settings",
    },
  ],
};
const titles: Record<string, [string, string]> = {
  ai: ["AI Management", "Lite/Pro registri, narxlar, token sarfi va emergency controls"],
  lawyers: ["Lawyers Management", "Arizalar, verifikatsiya, sharh va shikoyatlar"],
  research: ["Research Management", "Source Finder, Deep Research va Academic Research holati"],
  interactive: ["Interactive Services", "8 xizmat, server-side formulalar, parametr va rollback"],
  finance: ["Financial Management", "Append-only ledger, tarif, xarajat va reconciliation"],
  legal: ["Legal Knowledge Base", "Rasmiy manbalar, versiyalar, ingestion va karantin"],
  infrastructure: ["Infrastructure", "Faqat real ulangan Cloudflare resurslari"],
  notifications: ["Notifications", "UZ/RU/EN shablon va delivery capability"],
  support: ["Support", "Murojaatlar, biriktirish, status va tarix"],
  security: ["Security Center", "Adminlar, sessiyalar, rate limit, audit va ogohlantirishlar"],
  analytics: ["Analytics", "Foydalanuvchi, platforma, servis va moliya kesimi"],
  settings: ["Settings", "Feature flags, maintenance, lokalizatsiya va theme"],
};

export const ModulePage = ({ module }: { module: keyof typeof endpoints }) => {
  const [title, description] = titles[module] ?? [module, ""];
  const moduleEndpoints = endpoints[module] ?? [];
  const queries = useQueries({
    queries: moduleEndpoints.map((endpoint) => ({
      queryKey: ["admin-module", endpoint.key, endpoint.path],
      queryFn: () => adminApi.generic<unknown>(endpoint.path),
      retry: false,
    })),
  });
  return (
    <div className="admin-page">
      <PageHeader title={title} description={description} />
      <div className="admin-module-grid">
        {moduleEndpoints.map((endpoint, index) => {
          const query = queries[index];
          return (
            <Surface key={endpoint.key} className="admin-module-card">
              <div className="admin-card-heading">
                <div>
                  <strong>{endpoint.label}</strong>
                  <span>{endpoint.path}</span>
                </div>
                {query?.error === null ? (
                  <Badge tone="success">Real API</Badge>
                ) : (
                  <Badge tone="warning">Unavailable</Badge>
                )}
              </div>
              {query?.isPending ? (
                <Skeleton className="h-40" />
              ) : query?.error !== null && query?.error !== undefined ? (
                <div className="admin-unavailable">
                  <AlertTriangle />
                  <strong>Ma’lumot olinmadi</strong>
                  <span>{query.error.message}</span>
                </div>
              ) : (
                <DataView value={query?.data} />
              )}
            </Surface>
          );
        })}
      </div>
    </div>
  );
};

const DataView = ({ value }: { value: unknown }) => {
  if (value === null || value === undefined)
    return <Empty title="Ma’lumot yo‘q" description="Backend hech qanday yozuv qaytarmadi." />;
  if (Array.isArray(value))
    return value.length === 0 ? (
      <Empty title="Navbat bo‘sh" description="Soxta yozuv yaratilmagan." />
    ) : (
      <div className="admin-data-list">
        {(value as unknown[]).slice(0, 12).map((item, index) => (
          <DataView key={index} value={item} />
        ))}
      </div>
    );
  if (typeof value === "object")
    return (
      <dl className="admin-data-grid">
        {Object.entries(value as Record<string, unknown>)
          .slice(0, 24)
          .map(([key, item]) => (
            <div key={key}>
              <dt>{key.replaceAll("_", " ")}</dt>
              <dd>
                {typeof item === "object" && item !== null ? (
                  <DataView value={item} />
                ) : (
                  <DataScalar value={item} />
                )}
              </dd>
            </div>
          ))}
      </dl>
    );
  return <DataScalar value={value} />;
};
const DataScalar = ({ value }: { value: unknown }) =>
  typeof value === "boolean" ? (
    <Badge tone={value ? "success" : "warning"}>{value ? "Enabled" : "Disabled"}</Badge>
  ) : (
    <span>{String(value)}</span>
  );

export const DevelopmentPage = () => {
  const tracker = useQuery({
    queryKey: ["development-tracker"],
    queryFn: () =>
      adminApi.generic<{
        sourceOfTruth: string;
        repository: string;
        productionReadiness: string;
        stages: Array<{
          number: number;
          name: string;
          status: string;
          pullRequestUrl: string | null;
        }>;
        stage15Backlog: string[];
      }>("/api/v1/admin/panel/development/tracker"),
  });
  if (tracker.isPending) return <Skeleton className="h-96" />;
  if (tracker.error !== null)
    return <ErrorPanel error={tracker.error} retry={() => void tracker.refetch()} />;
  return (
    <div className="admin-page">
      <PageHeader
        title="Development Tracker"
        description="README.md — yagona ishonchli loyiha manbasi"
        actions={<Badge tone="warning">Production: not ready</Badge>}
      />
      <Surface className="admin-stage-list">
        {tracker.data.stages.map((stage) => (
          <div key={stage.number}>
            <span>{String(stage.number).padStart(2, "0")}</span>
            <div>
              <strong>{stage.name}</strong>
              <small>
                {stage.pullRequestUrl === null ? (
                  "PR kutilmoqda"
                ) : (
                  <a href={stage.pullRequestUrl} target="_blank" rel="noreferrer">
                    Pull Request ↗
                  </a>
                )}
              </small>
            </div>
            <Badge
              tone={
                stage.status === "accepted"
                  ? "success"
                  : stage.status === "in_progress"
                    ? "warning"
                    : "neutral"
              }
            >
              {stage.status}
            </Badge>
          </div>
        ))}
      </Surface>
      <Surface>
        <div className="admin-card-heading">
          <div>
            <strong>Stage 15 backlog</strong>
            <span>Oldingi bosqichlardan qoldirilgan integratsiyalar</span>
          </div>
        </div>
        <ul className="admin-backlog">
          {tracker.data.stage15Backlog.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Surface>
    </div>
  );
};

const ErrorPanel = ({ error, retry }: { error: Error; retry: () => void }) => (
  <Surface className="admin-unavailable">
    <AlertTriangle />
    <strong>Ma’lumotni yuklab bo‘lmadi</strong>
    <span>{error.message}</span>
    <Button variant="secondary" onClick={retry}>
      Qayta urinish
    </Button>
  </Surface>
);

const AdminPages = () => (
  <Routes>
    <Route path="users" element={<UsersPage />} />
    <Route path="users/:accountId" element={<UserDetailPage />} />
    <Route path="ai" element={<ModulePage module="ai" />} />
    <Route path="lawyers" element={<ModulePage module="lawyers" />} />
    <Route path="research" element={<ModulePage module="research" />} />
    <Route path="interactive" element={<ModulePage module="interactive" />} />
    <Route path="finance" element={<ModulePage module="finance" />} />
    <Route path="legal" element={<ModulePage module="legal" />} />
    <Route path="infrastructure" element={<ModulePage module="infrastructure" />} />
    <Route path="notifications" element={<ModulePage module="notifications" />} />
    <Route path="support" element={<ModulePage module="support" />} />
    <Route path="security" element={<ModulePage module="security" />} />
    <Route path="analytics" element={<ModulePage module="analytics" />} />
    <Route path="settings" element={<ModulePage module="settings" />} />
    <Route path="development" element={<DevelopmentPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default AdminPages;
