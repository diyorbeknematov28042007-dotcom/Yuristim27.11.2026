import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
  SegmentedControl,
} from "@yuristim/ui";
import {
  Baby,
  Banknote,
  BellRing,
  Briefcase,
  Calculator,
  CalendarClock,
  Car,
  Gavel,
  HeartHandshake,
  Home,
  Info,
  Landmark,
  ListRestart,
  Scale,
  ShieldAlert,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { SectionHeader } from "../components/shell";
import { apiRequest, errorMessage, newIdempotencyKey } from "../lib/api";

type ServiceCode =
  | "alimony"
  | "state_duty"
  | "labor"
  | "deadline"
  | "inheritance"
  | "fine"
  | "jurisdiction"
  | "mortgage";
type ServiceInfo = { code: ServiceCode; title: string; availability?: string };
type Field = {
  name: string;
  label: string;
  type?: "number" | "date" | "select" | "checkbox";
  options?: { value: string; label: string }[];
  defaultValue?: string;
};
type Result = {
  status: string;
  operation: string;
  summary?: string;
  formula?: string;
  effectiveAt: string;
  appliedParameters?: Record<string, unknown>;
  legalBasis?: { title?: string; article?: string; url?: string }[];
  limitations?: string[];
  values?: Record<string, unknown>;
  schedule?: unknown[];
  creditCost: 0;
  aiUsed: false;
  blocker?: string;
};

const cards: { code: ServiceCode; title: string; description: string; icon: typeof Baby }[] = [
  {
    code: "alimony",
    title: "Aliment",
    description: "Ulush, minimal miqdor, qat’iy summa, qarzdorlik va indeksatsiya",
    icon: Baby,
  },
  {
    code: "state_duty",
    title: "Davlat boji",
    description: "Tasdiqlangan stavka reyestri mavjud bo‘lganda hisoblash",
    icon: Landmark,
  },
  {
    code: "labor",
    title: "Mehnat",
    description: "Ish haqi, ta’til, ortiqcha, tungi va bayram kunlari",
    icon: Briefcase,
  },
  {
    code: "deadline",
    title: "Huquqiy muddatlar",
    description: "Kun, ish kuni, oy va yil bo‘yicha muddatlar",
    icon: CalendarClock,
  },
  {
    code: "inheritance",
    title: "Meros",
    description: "Er-xotin mulki, qarzlar, teng va majburiy ulush",
    icon: HeartHandshake,
  },
  {
    code: "fine",
    title: "Jarimalar",
    description: "Tasdiqlangan huquqbuzarlik reyestri mavjud bo‘lganda",
    icon: Car,
  },
  {
    code: "jurisdiction",
    title: "Sudlovlilik",
    description: "Taalluqlilik va bog‘liq talablar bo‘yicha aniqlash",
    icon: Gavel,
  },
  {
    code: "mortgage",
    title: "Ipoteka",
    description: "Annuitet/differensial jadval va muddatidan oldin to‘lash",
    icon: Home,
  },
];

const fields: Record<ServiceCode, Field[]> = {
  alimony: [
    {
      name: "operation",
      label: "Hisob turi",
      type: "select",
      defaultValue: "share",
      options: [
        { value: "share", label: "Daromaddan ulush" },
        { value: "fixed", label: "Qat’iy summa" },
        { value: "indexation", label: "Indeksatsiya" },
        { value: "schedule", label: "To‘lov jadvali" },
      ],
    },
    { name: "monthlyIncomeUzs", label: "Oylik daromad (UZS)", type: "number" },
    { name: "children", label: "Bolalar soni", type: "number", defaultValue: "1" },
  ],
  state_duty: [],
  fine: [],
  labor: [
    {
      name: "operation",
      label: "Hisob turi",
      type: "select",
      defaultValue: "salary",
      options: [
        { value: "salary", label: "Oddiy ish haqi" },
        { value: "overtime", label: "Ortiqcha ish" },
        { value: "night", label: "Tungi ish" },
        { value: "holiday", label: "Bayram/dam olish kuni" },
        { value: "leave", label: "Ta’til" },
        { value: "unused_leave", label: "Foydalanilmagan ta’til" },
        { value: "termination", label: "Ishdan bo‘shatish" },
      ],
    },
    { name: "hourlyRateUzs", label: "Soatlik stavka (UZS)", type: "number" },
    { name: "hours", label: "Soatlar", type: "number" },
  ],
  deadline: [
    { name: "startDate", label: "Boshlanish sanasi", type: "date" },
    { name: "amount", label: "Muddat miqdori", type: "number" },
    {
      name: "unit",
      label: "Birlik",
      type: "select",
      defaultValue: "days",
      options: [
        { value: "days", label: "Kun" },
        { value: "business_days", label: "Ish kuni" },
        { value: "months", label: "Oy" },
        { value: "years", label: "Yil" },
      ],
    },
  ],
  inheritance: [
    { name: "grossEstateUzs", label: "Merosning umumiy qiymati (UZS)", type: "number" },
    {
      name: "debtsAndExpensesUzs",
      label: "Qarz va xarajatlar (UZS)",
      type: "number",
      defaultValue: "0",
    },
    { name: "heirs", label: "Vorislar soni", type: "number", defaultValue: "1" },
    { name: "commonMaritalProperty", label: "Er-xotin umumiy mulki", type: "checkbox" },
  ],
  jurisdiction: [
    {
      name: "claimTypes",
      label: "Talab turi",
      type: "select",
      defaultValue: "civil",
      options: [
        { value: "civil", label: "Fuqarolik" },
        { value: "economic", label: "Iqtisodiy" },
        { value: "administrative", label: "Ma’muriy" },
        { value: "civil,economic", label: "Fuqarolik + iqtisodiy" },
        { value: "civil,administrative", label: "Fuqarolik + ma’muriy" },
      ],
    },
  ],
  mortgage: [
    { name: "propertyPriceUzs", label: "Uy narxi (UZS)", type: "number" },
    { name: "downPaymentUzs", label: "Boshlang‘ich badal (UZS)", type: "number" },
    { name: "annualRateBps", label: "Yillik foiz (basis points, 18%=1800)", type: "number" },
    { name: "months", label: "Muddat (oy)", type: "number", defaultValue: "240" },
    {
      name: "paymentType",
      label: "To‘lov turi",
      type: "select",
      defaultValue: "annuity",
      options: [
        { value: "annuity", label: "Annuitet" },
        { value: "differential", label: "Differensial" },
      ],
    },
    {
      name: "monthlyPrepaymentUzs",
      label: "Oylik qo‘shimcha to‘lov (UZS)",
      type: "number",
      defaultValue: "0",
    },
  ],
};

const buildPayload = (service: ServiceCode, form: HTMLFormElement): Record<string, unknown> => {
  const data = new FormData(form);
  const payload: Record<string, unknown> = { locale: "uz" };
  for (const field of fields[service]) {
    const value = data.get(field.name);
    if (field.type === "checkbox") payload[field.name] = value === "on";
    else if (field.name === "claimTypes")
      payload[field.name] = (typeof value === "string" ? value : "").split(",");
    else if (
      field.name === "children" ||
      field.name === "hours" ||
      field.name === "amount" ||
      field.name === "heirs" ||
      field.name === "months" ||
      field.name === "annualRateBps"
    )
      payload[field.name] = Number(value);
    else payload[field.name] = value;
  }
  return payload;
};

export const InteractivePage = () => {
  const [view, setView] = useState<"services" | "history" | "reminders">("services");
  const [selected, setSelected] = useState<ServiceCode | null>(null);
  const services = useQuery({
    queryKey: ["interactive-services"],
    queryFn: () =>
      apiRequest<{ services: ServiceInfo[]; pricing: { creditCost: 0 }; aiUsed: false }>(
        "/api/v1/interactive/services?locale=uz",
      ),
  });
  const calculate = useMutation({
    mutationFn: ({
      service,
      payload,
    }: {
      service: ServiceCode;
      payload: Record<string, unknown>;
    }) =>
      apiRequest<Result>(`/api/v1/interactive/calculate/${service}`, {
        method: "POST",
        idempotencyKey: newIdempotencyKey(),
        body: JSON.stringify(payload),
      }),
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selected !== null)
      calculate.mutate({ service: selected, payload: buildPayload(selected, event.currentTarget) });
  };
  const blocked = selected === "state_duty" || selected === "fine";
  return (
    <div className="page-stack">
      <SectionHeader
        title="Interaktiv huquqiy xizmatlar"
        description="AI ishlatmaydigan, 0 kreditli va serverdagi tasdiqlangan versiyalangan qoidalar asosidagi hisob-kitoblar."
        icon={Calculator}
      />
      <SegmentedControl
        label="Interaktiv xizmatlar bo‘limi"
        value={view}
        options={[
          { value: "services", label: "Xizmatlar" },
          { value: "history", label: "Tarix" },
          { value: "reminders", label: "Eslatmalar" },
        ]}
        onValueChange={setView}
      />
      {view === "services" ? (
        <>
          {services.isPending ? (
            <LoadingIndicator />
          ) : services.error !== null ? (
            <ErrorState
              title={errorMessage(services.error).title}
              description={errorMessage(services.error).detail}
            />
          ) : null}
          <div className="service-grid">
            {cards.map(({ code, title, description, icon: Icon }) => (
              <button
                className={`service-card ${selected === code ? "selected" : ""}`}
                type="button"
                key={code}
                onClick={() => {
                  setSelected(code);
                  calculate.reset();
                }}
              >
                <span>
                  <Icon />
                </span>
                <strong>{title}</strong>
                <small>{description}</small>
                <em>0 kredit · AI ishlatilmaydi</em>
              </button>
            ))}
          </div>
          {selected === null ? (
            <EmptyState
              title="Xizmatni tanlang"
              description="Hisoblash formasi va huquqiy cheklovlar shu yerda ochiladi."
            />
          ) : (
            <Card className="calculator-panel">
              <div className="calculator-form">
                <h3>{cards.find((item) => item.code === selected)?.title}</h3>
                {blocked ? (
                  <div className="blocked-panel">
                    <ShieldAlert />
                    <div>
                      <strong>Tasdiqlangan stavka reyestri mavjud emas</strong>
                      <p>
                        Frontend stavka yoki formulani o‘ylab topmaydi. Ushbu hisob backendda
                        fail-closed holatda.
                      </p>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={submit} className="dynamic-form">
                    {fields[selected].map((field) =>
                      field.type === "select" ? (
                        <label key={field.name} className="select-field">
                          <span>{field.label}</span>
                          <select name={field.name} defaultValue={field.defaultValue}>
                            {field.options?.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      ) : field.type === "checkbox" ? (
                        <label key={field.name} className="checkbox-field">
                          <input type="checkbox" name={field.name} />
                          <span>{field.label}</span>
                        </label>
                      ) : (
                        <Input
                          key={field.name}
                          name={field.name}
                          label={field.label}
                          required
                          type={field.type ?? "text"}
                          inputMode={field.type === "number" ? "numeric" : undefined}
                          defaultValue={field.defaultValue}
                          min={field.type === "number" ? 0 : undefined}
                        />
                      ),
                    )}
                    <Button type="submit" loading={calculate.isPending}>
                      Hisoblash
                    </Button>
                  </form>
                )}
              </div>
              <div className="calculator-result" aria-live="polite">
                {calculate.error !== null ? (
                  <ErrorState
                    title={errorMessage(calculate.error).title}
                    description={errorMessage(calculate.error).detail}
                  />
                ) : calculate.data ? (
                  <ResultView result={calculate.data} />
                ) : (
                  <div className="result-placeholder">
                    <Scale />
                    <p>
                      Natija, formula, parametrlar, huquqiy asos va cheklovlar shu yerda
                      ko‘rsatiladi.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          )}
        </>
      ) : view === "history" ? (
        <InteractiveHistory />
      ) : (
        <InteractiveReminders />
      )}
    </div>
  );
};

const ResultView = ({ result }: { result: Result }) => (
  <div className="result-view">
    <span className={`status-badge status-${result.status}`}>{result.status}</span>
    <h3>{result.summary ?? "Hisoblash natijasi"}</h3>
    {result.formula ? (
      <Card>
        <strong>Formula</strong>
        <code>{result.formula}</code>
      </Card>
    ) : null}
    <dl>
      <div>
        <dt>Amal qilish sanasi</dt>
        <dd>{new Date(result.effectiveAt).toLocaleDateString("uz-UZ")}</dd>
      </div>
      <div>
        <dt>Kredit sarfi</dt>
        <dd>{result.creditCost}</dd>
      </div>
      <div>
        <dt>AI</dt>
        <dd>{result.aiUsed ? "Ha" : "Yo‘q"}</dd>
      </div>
    </dl>
    {result.values ? <pre>{JSON.stringify(result.values, null, 2)}</pre> : null}
    {result.legalBasis?.map((basis, index) => (
      <a
        key={`${basis.url ?? "basis"}-${index}`}
        href={basis.url}
        target="_blank"
        rel="noreferrer"
        className="legal-basis"
      >
        <Banknote className="size-4" />
        {basis.title} {basis.article}
      </a>
    ))}
    {result.limitations?.map((item) => (
      <p className="limitation" key={item}>
        <Info className="size-4" />
        {item}
      </p>
    ))}
  </div>
);

type HistoryItem = {
  id: string;
  service: ServiceCode;
  operation: string;
  status: string;
  result: Result;
  effectiveAt: string;
  createdAt: string;
};

const InteractiveHistory = () => {
  const history = useQuery({
    queryKey: ["interactive-history"],
    queryFn: () => apiRequest<{ items: HistoryItem[] }>("/api/v1/interactive/history?limit=50"),
  });
  if (history.isPending) return <LoadingIndicator label="Hisob-kitoblar tarixi olinmoqda…" />;
  if (history.error !== null)
    return (
      <ErrorState
        title={errorMessage(history.error).title}
        description={errorMessage(history.error).detail}
        action={{ label: "Qayta urinish", onClick: () => void history.refetch() }}
      />
    );
  if (history.data.items.length === 0)
    return (
      <EmptyState
        title="Hisob-kitoblar tarixi bo‘sh"
        description="Backend orqali bajarilgan hisob-kitoblar shu yerda ko‘rsatiladi."
        extra={<ListRestart className="size-8 muted" />}
      />
    );
  return (
    <div className="card-list">
      {history.data.items.map((item) => (
        <Card key={item.id} className="list-card history-result-card">
          <div>
            <strong>
              {cards.find((card) => card.code === item.service)?.title ?? item.service}
            </strong>
            <p>
              {item.operation} · {new Date(item.createdAt).toLocaleString("uz-UZ")}
            </p>
          </div>
          <span className={`status-badge status-${item.status}`}>{item.status}</span>
        </Card>
      ))}
    </div>
  );
};

type Reminder = {
  id: string;
  title: string;
  remind_at: string;
  timezone: string;
  offsets_json: string;
  status: string;
};

const InteractiveReminders = () => {
  const client = useQueryClient();
  const [title, setTitle] = useState("");
  const [remindAt, setRemindAt] = useState("");
  const reminders = useQuery({
    queryKey: ["interactive-reminders"],
    queryFn: () =>
      apiRequest<{ items: Reminder[]; delivery: string }>("/api/v1/interactive/reminders"),
  });
  const create = useMutation({
    mutationFn: () =>
      apiRequest<{ id: string; status: string; blocker: string }>("/api/v1/interactive/reminders", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), remindAt, offsetsDays: [7, 3, 1, 0] }),
      }),
    onSuccess: async () => {
      setTitle("");
      setRemindAt("");
      await client.invalidateQueries({ queryKey: ["interactive-reminders"] });
    },
  });
  const cancel = useMutation({
    mutationFn: (id: string) =>
      apiRequest<{ cancelled: true }>(`/api/v1/interactive/reminders/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["interactive-reminders"] }),
  });
  return (
    <div className="page-stack">
      <Card className="reminder-form-card">
        <div className="card-title">
          <BellRing />
          <h3>Yangi eslatma</h3>
        </div>
        <p className="muted">
          Eslatma saqlanadi, ammo notification adapter sozlanmagani uchun yuborish hozir bloklangan.
        </p>
        <div className="reminder-form-grid">
          <Input
            label="Eslatma nomi"
            value={title}
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Input
            label="Sana va vaqt"
            type="datetime-local"
            value={remindAt}
            onChange={(event) => setRemindAt(event.target.value)}
          />
          <Button
            loading={create.isPending}
            disabled={title.trim().length === 0 || remindAt.length === 0}
            onClick={() => create.mutate()}
          >
            Saqlash
          </Button>
        </div>
        {create.error === null ? null : (
          <ErrorState
            title={errorMessage(create.error).title}
            description={errorMessage(create.error).detail}
          />
        )}
      </Card>
      {reminders.isPending ? <LoadingIndicator label="Eslatmalar olinmoqda…" /> : null}
      {reminders.error !== null ? (
        <ErrorState
          title={errorMessage(reminders.error).title}
          description={errorMessage(reminders.error).detail}
        />
      ) : null}
      {reminders.data?.items.length === 0 ? (
        <EmptyState
          title="Eslatma yo‘q"
          description="Yaratilgan eslatmalar delivery holati bilan shu yerda ko‘rsatiladi."
        />
      ) : (
        <div className="card-list">
          {reminders.data?.items.map((item) => (
            <Card key={item.id} className="list-card">
              <div>
                <strong>{item.title}</strong>
                <p>
                  {new Date(item.remind_at).toLocaleString("uz-UZ")} · {item.timezone}
                </p>
              </div>
              <span className={`status-badge status-${item.status}`}>{item.status}</span>
              <Button
                variant="ghost"
                size="sm"
                disabled={item.status === "cancelled"}
                loading={cancel.isPending && cancel.variables === item.id}
                onClick={() => cancel.mutate(item.id)}
              >
                Bekor qilish
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
