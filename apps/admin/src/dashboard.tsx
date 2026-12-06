import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Bot, Database, ShieldAlert, Sparkles, Users } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader, Skeleton, Surface } from "./components/ui";
import { adminApi } from "./lib/api";

const credits = (microcredits: number) =>
  new Intl.NumberFormat("uz-UZ", { maximumFractionDigits: 0 }).format(microcredits / 1_000_000);
const money = (value: number) =>
  new Intl.NumberFormat("uz-UZ", {
    style: "currency",
    currency: "UZS",
    maximumFractionDigits: 0,
  }).format(value);

export const DashboardPage = () => {
  const query = useQuery({ queryKey: ["admin-dashboard"], queryFn: adminApi.dashboard });
  if (query.isPending)
    return (
      <>
        <PageHeader
          title="Dashboard"
          description="Yuristim platformasining real operatsion ko‘rsatkichlari"
        />
        <div className="admin-metrics">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-32" />
          ))}
        </div>
      </>
    );
  if (query.error !== null)
    return (
      <Surface className="admin-error" role="alert">
        <ShieldAlert />
        <div>
          <strong>Ma’lumotni yuklab bo‘lmadi</strong>
          <span>{query.error.message}</span>
        </div>
        <button onClick={() => void query.refetch()}>Qayta urinish</button>
      </Surface>
    );
  const data = query.data;
  const metrics = [
    ["Jami foydalanuvchi", data.users.total, Users],
    ["DAU", data.users.dailyActive, Users],
    ["MAU", data.users.monthlyActive, Users],
    ["Pro", data.users.pro, Sparkles],
    ["AI so‘rovlari", data.ai.requests, Bot],
    ["Sarflangan kredit", credits(data.finance.creditsConsumedMicrocredits), ArrowUpRight],
    ["API xarajati", money(data.finance.directApiCostMicroUzs / 1_000_000), ArrowUpRight],
    ["Daromad", money(data.finance.revenueUzs), ArrowUpRight],
  ] as const;
  return (
    <div className="admin-page">
      <PageHeader
        title="Dashboard"
        description={`Backend snapshot · ${new Date(data.generatedAt).toLocaleString("uz-UZ")}`}
      />
      <div className="admin-metrics">
        {metrics.map(([label, value, Icon]) => (
          <Surface className="admin-metric" key={label}>
            <div>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
            <Icon aria-hidden="true" />
          </Surface>
        ))}
      </div>
      <div className="admin-chart-grid">
        <Surface>
          <div className="admin-card-heading">
            <div>
              <strong>7 kunlik faollik</strong>
              <span>Yangi foydalanuvchi va sessiyalar</span>
            </div>
          </div>
          <div className="admin-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.activity}>
                <defs>
                  <linearGradient id="emerald" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00865F" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00865F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tickFormatter={(value: string) => value.slice(5)} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="sessions"
                  stroke="#00865F"
                  fill="url(#emerald)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="newUsers"
                  stroke="#7C3AED"
                  fill="transparent"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Surface>
        <Surface>
          <div className="admin-card-heading">
            <div>
              <strong>Platformalar</strong>
              <span>Oxirgi 30 kun sessiyalari</span>
            </div>
          </div>
          <div className="admin-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.platforms}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="platform" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="sessions" fill="#00865F" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Surface>
      </div>
      <div className="admin-health-grid">
        <Health label="D1 database" value={data.health.database} ok />
        <Health
          label="Security alerts · 24h"
          value={String(data.health.securityAlertsLast24Hours)}
          ok={data.health.securityAlertsLast24Hours === 0}
        />
        <Health
          label="AI errors · 24h"
          value={String(data.ai.errorsLast24Hours)}
          ok={data.ai.errorsLast24Hours === 0}
        />
        <Health
          label="Research errors · 24h"
          value={String(data.health.researchErrorsLast24Hours)}
          ok={data.health.researchErrorsLast24Hours === 0}
        />
      </div>
    </div>
  );
};

const Health = ({ label, value, ok }: { label: string; value: string; ok: boolean }) => (
  <Surface className="admin-health">
    <span className={ok ? "health-ok" : "health-warning"}>
      {ok ? <Database /> : <ShieldAlert />}
    </span>
    <div>
      <strong>{label}</strong>
      <span>{value}</span>
    </div>
  </Surface>
);
