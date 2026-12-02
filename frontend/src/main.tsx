import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./styles.css";
import "./portal.css";
import { ProgressProvider } from "./store";
import { AuthProvider, useAuth } from "./auth";
import Shell from "./components/Shell";
import RequireRole, { AdminOnly } from "./components/RequireRole";
import Home from "./pages/Home";
import TopicPage from "./pages/Topic";
import ProblemPage from "./pages/Problem";
import Playground from "./pages/Playground";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import MyAssignments from "./pages/student/MyAssignments";
import AssignmentPage from "./pages/student/AssignmentPage";
import AssignmentWorkspace from "./pages/student/AssignmentWorkspace";
import AdminShell from "./pages/admin/AdminShell";
import Dashboard from "./pages/admin/Dashboard";
import People from "./pages/admin/People";
import AssignmentList from "./pages/admin/AssignmentList";
import AssignmentForm from "./pages/admin/AssignmentForm";
import AssignmentReview from "./pages/admin/AssignmentReview";

function App() {
  const { user, loading } = useAuth();
  if (loading) return <div className="boot">Loading…</div>;
  // each signed-in student gets their own saved code / progress on a shared browser
  const scope = user?.role === "student" ? user.id : undefined;
  return (
    <ProgressProvider key={user?.id ?? "local"} scope={scope} userId={user?.id}>
      <HashRouter>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route path="forgot" element={<ForgotPassword />} />
          <Route path="admin" element={<RequireRole role="admin"><AdminShell /></RequireRole>}>
            <Route index element={<Dashboard />} />
            <Route path="people" element={<People />} />
            <Route path="assignments" element={<AssignmentList />} />
            <Route path="assignments/new" element={<AssignmentForm />} />
            <Route path="assignments/:id" element={<AssignmentReview />} />
            <Route path="assignments/:id/edit" element={<AssignmentForm />} />
          </Route>
          <Route element={<Shell />}>
            <Route index element={<AdminOnly><Home /></AdminOnly>} />
            <Route path="topic/:topicId" element={<AdminOnly><TopicPage /></AdminOnly>} />
            <Route path="problem/*" element={<ProblemPage />} />
            <Route path="playground" element={<AdminOnly><Playground /></AdminOnly>} />
            <Route path="playground/:topicId" element={<AdminOnly><Playground /></AdminOnly>} />
            <Route path="assignments" element={<RequireRole role="student"><MyAssignments /></RequireRole>} />
            <Route path="assignments/:id" element={<RequireRole role="student"><AssignmentPage /></RequireRole>} />
            <Route path="assignments/:id/solve" element={<RequireRole role="student"><AssignmentWorkspace /></RequireRole>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ProgressProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
