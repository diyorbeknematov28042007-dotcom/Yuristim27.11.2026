import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  ErrorState,
  Input,
  LoadingIndicator,
  YuristimLogo,
  yuristimStickerAssets,
} from "@yuristim/ui";
import { Send } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ApiError, errorMessage, frontendApi, type Account } from "../lib/api";
import { isMiniApp, miniAppInitData } from "../lib/telegram";

const AuthLayout = ({ children }: { children: ReactNode }) => (
  <main className="auth-layout">
    <div className="auth-brand">
      <YuristimLogo fallback="text" />
    </div>
    {children}
    <p className="auth-footnote">
      Telegram — yagona autentifikatsiya usuli. Parol, email yoki SMS ishlatilmaydi.
    </p>
  </main>
);

const WebLogin = () => {
  const login = useMutation({
    mutationFn: frontendApi.webLoginStart,
    onSuccess: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
  });
  const message = login.error === null ? null : errorMessage(login.error);
  return (
    <AuthLayout>
      <Card className="auth-card">
        <picture>
          <source srcSet={yuristimStickerAssets["telegram-verification"].webp} type="image/webp" />
          <img
            src={yuristimStickerAssets["telegram-verification"].png}
            alt="Telegram orqali tasdiqlash"
            className="auth-sticker"
          />
        </picture>
        <div className="grid gap-2 text-center">
          <h1 className="page-title">Yuristimga xush kelibsiz</h1>
          <p className="muted">Xavfsiz kirish Telegram orqali amalga oshiriladi.</p>
        </div>
        {message === null ? null : (
          <div className="inline-error" role="alert">
            <strong>{message.title}</strong>
            <span>{message.detail}</span>
          </div>
        )}
        <Button size="lg" onClick={() => login.mutate()} loading={login.isPending}>
          <Send aria-hidden="true" className="size-5" /> Telegram orqali kirish
        </Button>
      </Card>
    </AuthLayout>
  );
};

const Callback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const client = useQueryClient();
  const [failure, setFailure] = useState<unknown>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const query = new URLSearchParams(location.search);
    const code = query.get("code");
    const state = query.get("state");
    if (code === null || state === null) {
      setFailure(new Error("Telegram callback parametrlari to‘liq emas"));
      return;
    }
    void frontendApi
      .webLoginComplete(code, state)
      .then(async () => {
        await client.invalidateQueries({ queryKey: ["account"] });
        void navigate("/", { replace: true });
      })
      .catch(setFailure);
  }, [client, location.search, navigate]);
  if (failure !== null) {
    const message = errorMessage(failure);
    return (
      <AuthLayout>
        <ErrorState
          title={message.title}
          description={message.detail}
          action={{
            label: "Qaytish",
            onClick: () => {
              void navigate("/");
            },
          }}
        />
      </AuthLayout>
    );
  }
  return (
    <AuthLayout>
      <LoadingIndicator label="Telegram kirishi tasdiqlanmoqda…" />
    </AuthLayout>
  );
};

const MiniAppLogin = ({ onComplete }: { onComplete: (result: { account: Account }) => void }) => {
  const [failure, setFailure] = useState<unknown>(null);
  const started = useRef(false);
  const retry = () => {
    setFailure(null);
    const initData = miniAppInitData();
    if (initData === null) {
      setFailure(new Error("Telegram Mini App kirish ma’lumoti yo‘q"));
      return;
    }
    void frontendApi.miniAppLogin(initData, "Telegram Mini App").then(onComplete).catch(setFailure);
  };
  const webLogin = useMutation({
    mutationFn: frontendApi.webLoginStart,
    onSuccess: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
  });
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const initData = miniAppInitData();
    if (initData === null) {
      setFailure(new Error("Telegram Mini App kirish ma’lumoti yo‘q"));
      return;
    }
    void frontendApi.miniAppLogin(initData, "Telegram Mini App").then(onComplete).catch(setFailure);
  }, [onComplete]);
  if (failure !== null) {
    const message = errorMessage(failure);
    return (
      <AuthLayout>
        <Card className="auth-card">
          <ErrorState
            title={message.title}
            description={message.detail}
            action={{ label: "Qayta urinish", onClick: retry }}
          />
          {message.requestId === undefined ? null : (
            <p className="muted">Xato raqami: {message.requestId}</p>
          )}
          <p className="muted">
            Avtomatik kirish bajarilmadi. Telegram orqali qayta kirishingiz mumkin.
          </p>
          {webLogin.error === null ? null : (
            <p role="alert">{errorMessage(webLogin.error).detail}</p>
          )}
          <Button size="lg" onClick={() => webLogin.mutate()} loading={webLogin.isPending}>
            <Send aria-hidden="true" className="size-5" /> Telegram orqali kirish
          </Button>
        </Card>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout>
      <LoadingIndicator label="Telegram hisobingiz tekshirilmoqda…" />
    </AuthLayout>
  );
};

const Onboarding = ({ account }: { account: Account }) => {
  const client = useQueryClient();
  const [name, setName] = useState(account.displayName ?? account.telegramDisplayName ?? "");
  const mutation = useMutation({
    mutationFn: () => frontendApi.onboarding(name.trim()),
    onSuccess: () => client.invalidateQueries({ queryKey: ["account"] }),
  });
  return (
    <AuthLayout>
      <Card className="auth-card">
        <picture>
          <source srcSet={yuristimStickerAssets["profile-setup"].webp} type="image/webp" />
          <img
            src={yuristimStickerAssets["profile-setup"].png}
            alt="Profilni sozlash"
            className="auth-sticker"
          />
        </picture>
        <div className="grid gap-2 text-center">
          <h1 className="page-title">Sizni kim deb chaqirsak bo‘ladi?</h1>
          <p className="muted">Bu nom Yuristim ichidagi murojaatlarda ishlatiladi.</p>
        </div>
        <Input
          label="Murojaat nomi"
          value={name}
          maxLength={64}
          autoComplete="name"
          onChange={(event) => setName(event.target.value)}
        />
        {mutation.error === null ? null : (
          <p className="field-error" role="alert">
            {errorMessage(mutation.error).detail}
          </p>
        )}
        <Button
          size="lg"
          disabled={name.trim().length === 0}
          loading={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          Tushundim
        </Button>
      </Card>
    </AuthLayout>
  );
};

export const AuthBoundary = ({ children }: { children: (account: Account) => ReactNode }) => {
  const client = useQueryClient();
  const native = isMiniApp();
  const [nativeReady, setNativeReady] = useState(false);
  const account = useQuery({
    queryKey: ["account"],
    queryFn: frontendApi.account,
    retry: false,
    staleTime: 30_000,
    enabled: !native || nativeReady,
  });
  const completeNative = (result: { account: Account }) => {
    client.clear();
    client.setQueryData(["account"], result.account);
    setNativeReady(true);
  };
  const path = window.location.pathname;
  if (path === "/auth/callback") return <Callback />;
  if (native && !nativeReady) return <MiniAppLogin onComplete={completeNative} />;
  if (account.isPending)
    return (
      <AuthLayout>
        <LoadingIndicator label="Yuristim ochilmoqda…" />
      </AuthLayout>
    );
  if (account.error instanceof ApiError && account.error.status === 401) {
    return native ? <MiniAppLogin onComplete={completeNative} /> : <WebLogin />;
  }
  if (account.error !== null) {
    const message = errorMessage(account.error);
    return (
      <AuthLayout>
        <ErrorState
          title={message.title}
          description={message.detail}
          action={{ label: "Qayta urinish", onClick: () => void account.refetch() }}
        />
      </AuthLayout>
    );
  }
  if (account.data.onboardingCompleted === false) return <Onboarding account={account.data} />;
  return children(account.data);
};
