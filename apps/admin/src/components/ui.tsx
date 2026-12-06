import { cn } from "@yuristim/ui";
import type { HTMLAttributes, ReactNode } from "react";

export const Surface = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("admin-surface", className)} {...props} />
);

export const Badge = ({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "warning" | "danger" | "pro";
  children: ReactNode;
}) => <span className={`admin-badge admin-badge-${tone}`}>{children}</span>;

export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden="true" className={cn("admin-skeleton", className)} />
);

export const Empty = ({ title, description }: { title: string; description: string }) => (
  <Surface className="admin-empty">
    <strong>{title}</strong>
    <span>{description}</span>
  </Surface>
);

export const PageHeader = ({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) => (
  <header className="admin-page-header">
    <div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
    {actions}
  </header>
);
