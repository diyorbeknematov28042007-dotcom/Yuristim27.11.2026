import { useQuery } from "@tanstack/react-query";
import { Button, Card, EmptyState, ErrorState, LoadingIndicator, Tabs } from "@yuristim/ui";
import {
  BookOpen,
  FileSearch,
  FlaskConical,
  FolderKanban,
  Library,
  LockKeyhole,
  NotebookPen,
  Plus,
  Quote,
  SearchCheck,
} from "lucide-react";
import { SectionHeader } from "../components/shell";
import { apiRequest, errorMessage } from "../lib/api";

type Capabilities = {
  activePro: boolean;
  execution: {
    available: boolean;
    featureEnabled: boolean;
    providerConfigured: boolean;
    pricingConfigured: boolean;
    durableExecutionConfigured: boolean;
  };
  infrastructure: Record<string, string>;
  limits: { parallelJobs: number; fileBytes: number; filesPerUpload: number };
};
type ResearchProject = {
  id: string;
  title: string;
  description: string;
  status: string;
  accessMode?: string;
  updatedAt: string;
};

const ModeCard = ({
  icon: Icon,
  title,
  description,
  locked,
}: {
  icon: typeof FileSearch;
  title: string;
  description: string;
  locked: boolean;
}) => (
  <Card interactive={!locked} className="mode-card">
    <div className="mode-icon">
      <Icon />
    </div>
    <div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
    {locked ? (
      <span className="blocked-label">
        <LockKeyhole className="size-4" />
        Execution bloklangan
      </span>
    ) : (
      <Button size="sm">Boshlash</Button>
    )}
  </Card>
);

export const ResearchPage = () => {
  const capabilities = useQuery({
    queryKey: ["research-capabilities"],
    queryFn: () => apiRequest<Capabilities>("/api/v1/research/capabilities"),
  });
  const projects = useQuery({
    queryKey: ["research-projects"],
    queryFn: () => apiRequest<{ projects: ResearchProject[] }>("/api/v1/research/projects"),
  });
  const executionBlocked = capabilities.data?.execution.available !== true;
  return (
    <div className="page-stack">
      <SectionHeader
        title="Yuridik izlanish"
        description="Professional manba izlash, chuqur tahlil va akademik research workspace."
        icon={FlaskConical}
        action={
          <Button disabled={executionBlocked}>
            <Plus className="size-4" />
            Yangi izlanish
          </Button>
        }
      />
      {capabilities.isPending ? (
        <LoadingIndicator label="Research capability tekshirilmoqda…" />
      ) : null}
      {capabilities.error !== null ? (
        <ErrorState
          title={errorMessage(capabilities.error).title}
          description={errorMessage(capabilities.error).detail}
        />
      ) : null}
      {executionBlocked && capabilities.data ? (
        <Card className="restricted-card">
          <strong>Real research execution hozir bloklangan</strong>
          <p>
            OpenAI kaliti va tasdiqlangan narxlash, Queue/Workflow hamda private storage tayyor
            emas. Workspace mavjud natijalarni o‘qish va boshqarish uchun ochiq qoladi.
          </p>
          <span>Model kuchsizroq modelga avtomatik almashtirilmaydi.</span>
        </Card>
      ) : null}
      <div className="mode-grid">
        <ModeCard
          icon={FileSearch}
          title="Source Finder"
          description="DOI, muallif, nashriyot va kirish darajasi bilan manbalar to‘plami."
          locked={executionBlocked}
        />
        <ModeCard
          icon={SearchCheck}
          title="Deep Research"
          description="Reja, budjet tasdig‘i, checkpoint va real progress bilan ko‘p bosqichli izlanish."
          locked={executionBlocked}
        />
        <ModeCard
          icon={BookOpen}
          title="Academic Research"
          description="Literature review, research gap va tekshirilgan bibliografiya."
          locked={executionBlocked}
        />
      </div>
      <Tabs
        label="Research workspace"
        items={[
          {
            value: "projects",
            label: "Loyihalar",
            content: projects.isPending ? (
              <LoadingIndicator />
            ) : projects.data?.projects.length === 0 ? (
              <EmptyState
                title="Research loyihasi yo‘q"
                description="Yangi loyiha faol Pro obuna va execution prerequisites tayyor bo‘lganda yaratiladi."
              />
            ) : (
              <div className="card-list">
                {projects.data?.projects.map((project) => (
                  <Card key={project.id} className="list-card">
                    <FolderKanban className="size-5" />
                    <div>
                      <strong>{project.title}</strong>
                      <p>{project.description || "Tavsif yo‘q"}</p>
                    </div>
                    <span>{project.accessMode ?? project.status}</span>
                  </Card>
                ))}
              </div>
            ),
          },
          {
            value: "library",
            label: "Kutubxona",
            content: (
              <EmptyState
                title="Kutubxona bo‘sh"
                description="Tekshirilgan manbalar loyiha doirasida shu yerga yig‘iladi."
                extra={<Quote className="size-8 muted" />}
              />
            ),
          },
          {
            value: "notes",
            label: "Qaydlar",
            content: (
              <EmptyState
                title="Qaydlar yo‘q"
                description="Izolyatsiyalangan loyiha qaydlari bu bo‘limda saqlanadi."
                extra={<NotebookPen className="size-8 muted" />}
              />
            ),
          },
          {
            value: "reports",
            label: "Hisobotlar",
            content: (
              <EmptyState
                title="Hisobot yo‘q"
                description="AI report generation prerequisites tayyor bo‘lmagani sabab real hisobot yaratilmaydi."
                extra={<Library className="size-8 muted" />}
              />
            ),
          },
        ]}
      />
    </div>
  );
};
