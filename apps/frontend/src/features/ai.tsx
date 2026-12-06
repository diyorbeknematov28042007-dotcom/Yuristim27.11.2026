import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Card,
  Composer,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
  Modal,
  Switch,
  Textarea,
  type YuristimModel,
} from "@yuristim/ui";
import {
  Archive,
  AudioLines,
  BookOpenCheck,
  CheckCircle2,
  FilePenLine,
  Image,
  Mic,
  Pencil,
  Pin,
  RotateCcw,
  Search,
  SquarePen,
  Trash2,
  Volume2,
} from "lucide-react";
import { useRef, useState } from "react";
import { ApiError, apiRequest, errorMessage, newIdempotencyKey } from "../lib/api";
import { SectionHeader } from "../components/shell";

type ModelStatus = {
  name: "Lite" | "Pro";
  available: boolean;
  providerConfigured: boolean;
  pricingConfigured: boolean;
  streaming: boolean;
};
type Conversation = {
  id: string;
  title: string;
  modelName: string;
  status: string;
  temporary: boolean;
  memoryEnabled: boolean;
  updatedAt: string;
};
type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  verificationStatus?: string;
  createdAt: string;
};
type StreamEvent = { event: string; data: Record<string, unknown> };

const parseFrames = (buffer: string): { events: StreamEvent[]; remainder: string } => {
  const frames = buffer.split(/\r?\n\r?\n/u);
  const remainder = frames.pop() ?? "";
  const events = frames.map((frame) => {
    const event =
      frame
        .split(/\r?\n/u)
        .find((line) => line.startsWith("event:"))
        ?.slice(6)
        .trim() ?? "message";
    const data = frame
      .split(/\r?\n/u)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .join("\n");
    try {
      return { event, data: JSON.parse(data) as Record<string, unknown> };
    } catch {
      return { event: "error", data: { message: "Streaming javobi o‘qilmadi" } };
    }
  });
  return { events, remainder };
};

const streamMessage = async (input: {
  conversationId: string;
  content: string;
  maxMicrocredits: number;
  signal: AbortSignal;
  onEvent: (event: StreamEvent) => void;
}) => {
  const response = await fetch(`/api/v1/ai/conversations/${input.conversationId}/stream`, {
    method: "POST",
    credentials: "include",
    signal: input.signal,
    headers: {
      "content-type": "application/json",
      "idempotency-key": newIdempotencyKey(),
      "x-csrf-token":
        document.cookie
          .split(";")
          .map((v) => v.trim())
          .find((v) => v.startsWith("__Host-yuristim_csrf="))
          ?.split("=")
          .slice(1)
          .join("=") ?? "",
    },
    body: JSON.stringify({ content: input.content, maxMicrocredits: input.maxMicrocredits }),
  });
  if (!response.ok || response.body === null) {
    const payload = (await response.json().catch(() => null)) as {
      error?: { code?: string; message?: string };
      meta?: { requestId?: string };
    } | null;
    throw new ApiError(
      payload?.error?.message ?? "Streaming boshlanmadi",
      payload?.error?.code ?? "REQUEST_FAILED",
      response.status,
      payload?.meta?.requestId ?? null,
    );
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    const parsed = parseFrames(buffer);
    buffer = parsed.remainder;
    parsed.events.forEach(input.onEvent);
  }
};

export const AiPage = ({ model }: { model: YuristimModel }) => {
  const client = useQueryClient();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [temporary, setTemporary] = useState(false);
  const [memory, setMemory] = useState(false);
  const [maxCredits, setMaxCredits] = useState("10000");
  const [streamText, setStreamText] = useState("");
  const [streamError, setStreamError] = useState<unknown>(null);
  const [streaming, setStreaming] = useState(false);
  const [documentOpen, setDocumentOpen] = useState(false);
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentContent, setDocumentContent] = useState("");
  const controller = useRef<AbortController | null>(null);
  const models = useQuery({
    queryKey: ["ai-models"],
    queryFn: () => apiRequest<{ models: ModelStatus[] }>("/api/v1/ai/models"),
  });
  const tools = useQuery({
    queryKey: ["ai-tools"],
    queryFn: () =>
      apiRequest<{ tools: { key: string; status: string }[]; backgroundExecution: string }>(
        "/api/v1/ai/tools",
      ),
  });
  const conversation = useQuery({
    queryKey: ["conversation", conversationId],
    enabled: conversationId !== null,
    queryFn: () =>
      apiRequest<{ conversation: Conversation; messages: ChatMessage[] }>(
        `/api/v1/ai/conversations/${conversationId}`,
      ),
  });
  const create = useMutation({
    mutationFn: () =>
      apiRequest<Conversation>("/api/v1/ai/conversations", {
        method: "POST",
        body: JSON.stringify({
          model: model === "lite" ? "Lite" : "Pro",
          title: content.slice(0, 80) || "Yangi suhbat",
          temporary,
          memoryEnabled: temporary ? false : memory,
        }),
      }),
  });
  const createDocument = useMutation({
    mutationFn: () =>
      apiRequest<{ id: string; title: string }>("/api/v1/ai/documents/create", {
        method: "POST",
        body: JSON.stringify({
          ...(conversationId === null ? {} : { conversationId }),
          title: documentTitle.trim(),
          content: documentContent.trim(),
        }),
      }),
    onSuccess: () => {
      setDocumentOpen(false);
      setDocumentTitle("");
      setDocumentContent("");
    },
  });
  const selected = models.data?.models.find((item) => item.name.toLowerCase() === model);
  const canSend =
    selected?.available === true && content.trim().length > 0 && Number(maxCredits) > 0;

  const submit = async () => {
    if (!canSend || streaming) return;
    setStreamError(null);
    setStreamText("");
    setStreaming(true);
    try {
      const id = conversationId ?? (await create.mutateAsync()).id;
      if (conversationId === null) setConversationId(id);
      const abort = new AbortController();
      controller.current = abort;
      await streamMessage({
        conversationId: id,
        content: content.trim(),
        maxMicrocredits: Math.round(Number(maxCredits) * 1_000_000),
        signal: abort.signal,
        onEvent: ({ event, data }) => {
          if (event === "delta" && typeof data.text === "string") {
            const delta = data.text;
            setStreamText((current) => current + delta);
          }
          if (event === "error")
            setStreamError(
              new Error(typeof data.message === "string" ? data.message : "AI javobi yakunlanmadi"),
            );
        },
      });
      setContent("");
      await client.invalidateQueries({ queryKey: ["conversation", id] });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setStreamError(error);
    } finally {
      setStreaming(false);
      controller.current = null;
    }
  };
  const messages = conversation.data?.messages ?? [];
  return (
    <div className="chat-layout">
      <div className="chat-toolbar">
        <label className="budget-field">
          Maksimal budjet (kredit)
          <Input
            inputMode="numeric"
            value={maxCredits}
            onChange={(event) => setMaxCredits(event.target.value.replace(/\D/gu, ""))}
          />
        </label>
        <Switch
          label="Temporary Chat"
          checked={temporary}
          onCheckedChange={(value) => {
            setTemporary(value);
            if (value) setMemory(false);
          }}
        />
        <Switch label="Memory" checked={memory} disabled={temporary} onCheckedChange={setMemory} />
      </div>
      <div className="chat-scroll" aria-live="polite">
        {models.isPending ? <LoadingIndicator label="AI holati tekshirilmoqda…" /> : null}
        {models.error !== null ? (
          <ErrorState title="AI holati olinmadi" description={errorMessage(models.error).detail} />
        ) : null}
        {selected !== undefined && !selected.available ? (
          <Card className="restricted-card">
            <strong>{model === "pro" ? "Pro AI" : "Lite AI"} hozircha ishlamaydi</strong>
            <p>
              {!selected.providerConfigured
                ? "AI provider sozlanmagan."
                : !selected.pricingConfigured
                  ? "Tasdiqlangan provider narxlashi mavjud emas."
                  : "Server capability tayyor emas."}
            </p>
            <span>Model avtomatik almashtirilmaydi.</span>
          </Card>
        ) : null}
        {messages.length === 0 && streamText.length === 0 ? (
          <EmptyState
            title="Huquqiy savolingizni bering"
            description="Javoblar huquqiy asos va tasdiqlangan manba holati bilan ko‘rsatiladi. AI javobi yurist maslahatini almashtirmaydi."
            extra={
              <div className="quick-actions">
                <Button variant="secondary" onClick={() => setDocumentOpen(true)}>
                  <FilePenLine className="size-4" />
                  Hujjat yaratish
                </Button>
                <Button
                  variant="secondary"
                  disabled={
                    tools.data?.tools.find((item) => item.key === "document_analysis")?.status !==
                    "available"
                  }
                >
                  <BookOpenCheck className="size-4" />
                  Hujjat tahlili
                </Button>
              </div>
            }
          />
        ) : null}
        {messages.map((message) => (
          <article className={`message message-${message.role}`} key={message.id}>
            <div>{message.content}</div>
            {message.role === "assistant" ? (
              <footer>
                <span>
                  {message.verificationStatus === "verified"
                    ? "Tasdiqlangan manbalar"
                    : "AI javobi — tekshirish talab qilinadi"}
                </span>
                <Button variant="ghost" size="sm">
                  <Volume2 className="size-4" />
                  O‘qib berish
                </Button>
                <Button variant="ghost" size="sm">
                  <RotateCcw className="size-4" />
                  Qayta yaratish
                </Button>
              </footer>
            ) : null}
          </article>
        ))}
        {streamText.length > 0 ? (
          <article className="message message-assistant">
            <div>{streamText}</div>
            <footer>Javob yaratilmoqda…</footer>
          </article>
        ) : null}
        {streamError === null ? null : (
          <ErrorState
            title={errorMessage(streamError).title}
            description={errorMessage(streamError).detail}
          />
        )}
      </div>
      <div className="composer-wrap">
        <div className="composer-extras">
          <Button
            variant="ghost"
            size="icon"
            disabled
            aria-label="Rasm biriktirish — storage mavjud emas"
          >
            <Image className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled
            aria-label="Ovozli kiritish — provider sozlanmagan"
          >
            <Mic className="size-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled
            aria-label="Live Voice — provider sozlanmagan"
          >
            <AudioLines className="size-5" />
          </Button>
          <span>{model === "lite" ? "Lite" : "Pro"} · budjetdan oshirilmaydi</span>
        </div>
        <Composer
          label="Huquqiy savol"
          placeholder="Huquqiy savolingizni yozing…"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          onSubmit={() => void submit()}
          onStop={() => controller.current?.abort()}
          streaming={streaming}
          sendDisabled={!canSend}
          onAttach={() => undefined}
        />
      </div>
      <Modal
        open={documentOpen}
        onOpenChange={setDocumentOpen}
        title="Huquqiy hujjat yaratish"
        description="Matn serverda sizning hisobingizga bog‘langan hujjat sifatida saqlanadi. PDF/DOCX eksport private storage yoqilmaguncha mavjud emas."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDocumentOpen(false)}>
              Bekor qilish
            </Button>
            <Button
              loading={createDocument.isPending}
              disabled={documentTitle.trim().length === 0 || documentContent.trim().length === 0}
              onClick={() => createDocument.mutate()}
            >
              Saqlash
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <Input
            label="Hujjat nomi"
            value={documentTitle}
            maxLength={255}
            onChange={(event) => setDocumentTitle(event.target.value)}
          />
          <Textarea
            label="Hujjat matni"
            value={documentContent}
            maxLength={100_000}
            onChange={(event) => setDocumentContent(event.target.value)}
          />
          {createDocument.error === null ? null : (
            <ErrorState
              title={errorMessage(createDocument.error).title}
              description={errorMessage(createDocument.error).detail}
            />
          )}
          {createDocument.isSuccess ? (
            <p className="success-note" role="status">
              <CheckCircle2 className="size-4" /> Hujjat saqlandi.
            </p>
          ) : null}
        </div>
      </Modal>
    </div>
  );
};

export const ConversationHistoryPage = () => {
  const client = useQueryClient();
  const [query, setQuery] = useState("");
  const [renameTarget, setRenameTarget] = useState<Conversation | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [nextTitle, setNextTitle] = useState("");
  const conversations = useQuery({
    queryKey: ["conversations", query],
    queryFn: () =>
      apiRequest<{ conversations: Conversation[] }>(
        `/api/v1/ai/conversations?limit=100${query ? `&q=${encodeURIComponent(query)}` : ""}`,
      ),
  });
  const rename = useMutation({
    mutationFn: () =>
      apiRequest<Conversation>(`/api/v1/ai/conversations/${renameTarget?.id ?? ""}`, {
        method: "PATCH",
        body: JSON.stringify({ title: nextTitle.trim() }),
      }),
    onSuccess: async () => {
      setRenameTarget(null);
      await client.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
  const archive = useMutation({
    mutationFn: (id: string) =>
      apiRequest<Conversation>(`/api/v1/ai/conversations/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "archived" }),
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["conversations"] }),
  });
  const remove = useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/api/v1/ai/conversations/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      setDeleteTarget(null);
      await client.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
  return (
    <div className="page-stack">
      <SectionHeader
        title="Suhbatlar tarixi"
        description="Qidirish, qayta nomlash, arxivlash va o‘chirish."
        icon={SquarePen}
      />
      <div className="search-row">
        <Search className="size-5" />
        <Input
          aria-label="Suhbatlarni qidirish"
          placeholder="Suhbat nomi…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {conversations.isPending ? (
        <LoadingIndicator />
      ) : conversations.data?.conversations.length === 0 ? (
        <EmptyState
          title="Suhbat topilmadi"
          description="Yangi suhbat boshlanganda shu yerda paydo bo‘ladi."
        />
      ) : (
        <div className="card-list">
          {conversations.data?.conversations.map((item) => (
            <Card key={item.id} className="list-card">
              <div>
                <strong>{item.title}</strong>
                <p>
                  {item.modelName} · {new Date(item.updatedAt).toLocaleString("uz-UZ")}
                </p>
              </div>
              <div className="row-actions">
                <Button
                  variant="ghost"
                  size="icon"
                  disabled
                  aria-label="Mahkamlash — backendda hali mavjud emas"
                >
                  <Pin className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Qayta nomlash"
                  onClick={() => {
                    setRenameTarget(item);
                    setNextTitle(item.title);
                  }}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Arxivlash"
                  loading={archive.isPending && archive.variables === item.id}
                  onClick={() => archive.mutate(item.id)}
                >
                  <Archive className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="O‘chirish"
                  onClick={() => setDeleteTarget(item)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
        title="Suhbat nomini o‘zgartirish"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenameTarget(null)}>
              Bekor qilish
            </Button>
            <Button
              loading={rename.isPending}
              disabled={nextTitle.trim().length === 0}
              onClick={() => rename.mutate()}
            >
              Saqlash
            </Button>
          </>
        }
      >
        <Input
          label="Suhbat nomi"
          value={nextTitle}
          maxLength={120}
          onChange={(event) => setNextTitle(event.target.value)}
        />
      </Modal>
      <Modal
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Suhbat o‘chirilsinmi?"
        description={`“${deleteTarget?.title ?? "Suhbat"}” va uning xabarlari qayta tiklanmaydi.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Bekor qilish
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              onClick={() => {
                if (deleteTarget !== null) remove.mutate(deleteTarget.id);
              }}
            >
              O‘chirish
            </Button>
          </>
        }
      >
        <p className="muted">
          Temporary va oddiy suhbatlar uchun bir xil xavfsiz o‘chirish ishlaydi.
        </p>
      </Modal>
    </div>
  );
};
