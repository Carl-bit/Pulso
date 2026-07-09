import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../stores/auth";

/** Route guard for /app/*: presenter areas require a (fake) session. */
export default function AppLayout() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}
