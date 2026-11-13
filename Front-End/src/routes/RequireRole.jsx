import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Chặn trang theo vai trò: chưa đăng nhập hoặc sai vai trò thì về trang đăng nhập
export default function RequireRole({ roles, loginPath = '/dang-nhap' }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.roleName)) return <Navigate to={loginPath} replace />;
  return <Outlet />;
}
