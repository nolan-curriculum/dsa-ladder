import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth";
import type { Role } from "../lib/api";

export default function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (user.role !== role) return <Navigate to={user.role === "admin" ? "/admin" : "/assignments"} replace />;
  return <>{children}</>;
}

/** Question bank: admins only. Guests go to sign-in, students to their assignments. */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/assignments" replace />;
  return <>{children}</>;
}
