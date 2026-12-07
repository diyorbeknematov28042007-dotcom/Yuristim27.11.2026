import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, Input, YuristimLogo } from "@yuristim/ui";
import { KeyRound, Send, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { adminApi, ApiError, type AdminContext } from "../lib/api";

const AuthLayout = ({ children }: { children: ReactNode }) => (
  <main className="admin-auth-layout">
    <div className="admin-auth-brand">
      <YuristimLogo fallback="text" />
      <div>
        <strong>Yuristim</strong>
        <span>Secure Administration</span>
      </div>
    </div>
    {children}
    <p className="admin-auth-footnote">
      Telegram birinchi faktor. Administrator amallari uchun TOTP 2FA majburiy va serverda
      tekshiriladi.
    </p>
  </main>
);

const Login = () => {
  const login = useMutation({
    mutationFn: adminApi.webLoginStart,
    onSuccess: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
  });
  return (
    <AuthLayout>
      <Card className="admin-auth-card">
        <div className="admin-auth-icon">
          <ShieldCheck aria-hidden="true" />
        </div>
        <div>
          <h1>Admin Panelga kirish</h1>
          <p>Faqat tasdiqlangan administrator Telegram hisobi uchun.</p>
        </div>
        {login.error === null ? null : (
          <p className="admin-error" role="alert">
            {login.error.message}
          </p>
        )}
        <Button size="lg" loading={login.isPending} onClick={() => login.mutate()}>
          <Send aria-hidden="true" className="size-5" /> Telegram orqali kirish
        </Button>
      </Card>
    </AuthLayout>
  );
};

const Callback = () => {
  const client = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const query = new URLSearchParams(location.search);
    const code = query.get("code");
    const state = query.get("state");
    if (code === null || state === null) {
      setError("Telegram callback parametrlari to‘liq emas");
      return;
    }
    void adminApi
      .webLoginComplete(code, state)
      .then(async () => {
        await client.invalidateQueries({ queryKey: ["admin-context"] });
        return navigate("/", { replace: true });
      })
      .catch((value: unknown) =>
        setError(value instanceof Error ? value.message : "Kirish bajarilmadi"),
      );
  }, [client, location.search, navigate]);
  return (
    <AuthLayout>
      <Card className="admin-auth-card">
        {error === null ? (
          <>
            <div className="admin-auth-icon">
              <ShieldCheck />
            </div>
            <h1>Telegram tekshirilmoqda…</h1>
          </>
        ) : (
          <>
            <h1>Kirish bajarilmadi</h1>
            <p className="admin-error" role="alert">
              {error}
            </p>
            <Button
              onClick={() => {
                void navigate("/");
              }}
            >
              Qaytish
            </Button>
          </>
        )}
      </Card>
    </AuthLayout>
  );
};

const TotpGate = ({ refresh }: { refresh: () => void }) => {
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const verify = useMutation({
    mutationFn: () => (setup === null ? adminApi.verifyTotp(code) : adminApi.confirmTotp(code)),
    onSuccess: refresh,
  });
  const setupMutation = useMutation({ mutationFn: adminApi.setupTotp, onSuccess: setSetup });
  return (
    <AuthLayout>
      <Card className="admin-auth-card">
        <div className="admin-auth-icon">
          <KeyRound aria-hidden="true" />
        </div>
        <div>
          <h1>TOTP 2FA tasdig‘i</h1>
          <p>Authenticator ilovangizdagi 6 xonali kodni kiriting.</p>
        </div>
        {setup === null ? null : (
          <div className="admin-setup-secret">
            <span>Authenticator secret</span>
            <code>{setup.secret}</code>
            <small>Secretni xavfsiz saqlang. U qayta ko‘rsatilmasligi mumkin.</small>
          </div>
        )}
        <Input
          label="6 xonali kod"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/gu, ""))}
        />
        {verify.error === null ? null : (
          <p className="admin-error" role="alert">
            {verify.error.message}
          </p>
        )}
        <Button
          size="lg"
          disabled={!/^\d{6}$/u.test(code)}
          loading={verify.isPending}
          onClick={() => verify.mutate()}
        >
          Tasdiqlash
        </Button>
        <Button
          variant="secondary"
          loading={setupMutation.isPending}
          onClick={() => setupMutation.mutate()}
        >
          Yangi TOTP sozlash
        </Button>
        <small className="admin-muted">
          Agar sizda admin roli bo‘lmasa, server kirishni rad etadi.
        </small>
      </Card>
    </AuthLayout>
  );
};

export const AdminAuthBoundary = ({
  children,
}: {
  children: (context: AdminContext) => ReactNode;
}) => {
  const client = useQueryClient();
  const context = useQuery({
    queryKey: ["admin-context"],
    queryFn: adminApi.context,
    retry: false,
  });
  if (window.location.pathname === "/auth/callback") return <Callback />;
  if (context.isPending)
    return (
      <AuthLayout>
        <Card className="admin-auth-card">
          <h1>Admin muhiti tekshirilmoqda…</h1>
        </Card>
      </AuthLayout>
    );
  if (context.error instanceof ApiError && context.error.status === 401) return <Login />;
  if (context.error instanceof ApiError && context.error.status === 403)
    return (
      <TotpGate refresh={() => void client.invalidateQueries({ queryKey: ["admin-context"] })} />
    );
  if (context.error !== null)
    return (
      <AuthLayout>
        <Card className="admin-auth-card">
          <h1>Admin Panel mavjud emas</h1>
          <p className="admin-error">{context.error.message}</p>
          <Button onClick={() => void context.refetch()}>Qayta urinish</Button>
        </Card>
      </AuthLayout>
    );
  return children(context.data);
};
