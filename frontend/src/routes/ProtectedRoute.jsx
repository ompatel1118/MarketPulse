import { Navigate, Outlet } from 'react-router-dom';
import useAuth from '../context/useAuth';
import { LoadingState } from '../components/UI';

export default function ProtectedRoute({ roles }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingState label="Checking your session" />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user?.role)) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
