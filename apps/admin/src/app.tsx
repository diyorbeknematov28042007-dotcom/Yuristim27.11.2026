import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AdminAuthBoundary } from "./components/auth";
import { AdminShell } from "./components/shell";
import { Skeleton } from "./components/ui";

const DashboardPage = lazy(() =>
  import("./dashboard").then((module) => ({ default: module.DashboardPage })),
);
const AdminPages = lazy(() => import("./pages"));

export const App = () => (
  <AdminAuthBoundary>
    {(context) => (
      <AdminShell context={context}>
        <Suspense fallback={<Skeleton className="h-96" />}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/*" element={<AdminPages />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AdminShell>
    )}
  </AdminAuthBoundary>
);
