import { lazy, Suspense, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LoadingIndicator, type YuristimModel } from "@yuristim/ui";
import { AuthBoundary } from "./components/auth";
import { ProductShell } from "./components/shell";
const AiPage = lazy(() => import("./features/ai").then((module) => ({ default: module.AiPage })));
const ConversationHistoryPage = lazy(() =>
  import("./features/ai").then((module) => ({ default: module.ConversationHistoryPage })),
);
const InteractivePage = lazy(() =>
  import("./features/interactive").then((module) => ({ default: module.InteractivePage })),
);
const LawyersPage = lazy(() =>
  import("./features/lawyers").then((module) => ({ default: module.LawyersPage })),
);
const ProfilePage = lazy(() =>
  import("./features/profile").then((module) => ({ default: module.ProfilePage })),
);
const ResearchPage = lazy(() =>
  import("./features/research").then((module) => ({ default: module.ResearchPage })),
);

export const App = () => {
  const [model, setModel] = useState<YuristimModel>("lite");
  return (
    <AuthBoundary>
      {(account) => (
        <ProductShell account={account} model={model} onModelChange={setModel}>
          <Suspense fallback={<LoadingIndicator label="Sahifa ochilmoqda…" />}>
            <Routes>
              <Route path="/" element={<AiPage model={model} />} />
              <Route path="/history" element={<ConversationHistoryPage />} />
              <Route path="/lawyers/*" element={<LawyersPage />} />
              <Route path="/research/*" element={<ResearchPage />} />
              <Route path="/interactive/*" element={<InteractivePage />} />
              <Route path="/profile/*" element={<ProfilePage account={account} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ProductShell>
      )}
    </AuthBoundary>
  );
};
