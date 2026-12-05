import { useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import type { YuristimModel } from "@yuristim/ui";
import { AuthBoundary } from "./components/auth";
import { ProductShell } from "./components/shell";
import { AiPage, ConversationHistoryPage } from "./features/ai";
import { InteractivePage } from "./features/interactive";
import { LawyersPage } from "./features/lawyers";
import { ProfilePage } from "./features/profile";
import { ResearchPage } from "./features/research";

export const App = () => {
  const [model, setModel] = useState<YuristimModel>("lite");
  return (
    <AuthBoundary>
      {(account) => (
        <ProductShell account={account} model={model} onModelChange={setModel}>
          <Routes>
            <Route path="/" element={<AiPage model={model} />} />
            <Route path="/history" element={<ConversationHistoryPage />} />
            <Route path="/lawyers/*" element={<LawyersPage />} />
            <Route path="/research/*" element={<ResearchPage />} />
            <Route path="/interactive/*" element={<InteractivePage />} />
            <Route path="/profile/*" element={<ProfilePage account={account} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ProductShell>
      )}
    </AuthBoundary>
  );
};
