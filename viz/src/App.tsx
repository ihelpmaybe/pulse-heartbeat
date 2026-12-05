import { Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./ui/Shell";
import { ErrorBoundary } from "./ui/ErrorBoundary";
import { HubPage } from "./routes/HubPage";
import { BridgePage } from "./routes/BridgePage";
import { ValidatorsPage } from "./routes/ValidatorsPage";

export function App() {
  return (
    <Shell>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<HubPage />} />
          <Route path="/bridge" element={<BridgePage />} />
          <Route path="/validators" element={<ValidatorsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
    </Shell>
  );
}
