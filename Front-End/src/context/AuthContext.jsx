import { createContext, useContext, useState } from 'react';
import { api } from '../services/api';

// Lưu người đang đăng nhập (nhân viên / quản lý / shipper / khách) trong localStorage để giao diện biết vai trò.
// Quyền thật nằm ở phiên trên server (cookie JSESSIONID): sửa localStorage cũng không gọi được API của vai khác
// user = { id, name, email, phoneNumber, roleName: 'ADMIN' | 'STAFF' | 'SHIPPER' | 'CUSTOMER' }
const AuthContext = createContext(null);
const KEY = 'kkkt_user';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(load);

  const save = (u) => {
    setUser(u);
    try { u ? localStorage.setItem(KEY, JSON.stringify(u)) : localStorage.removeItem(KEY); } catch { /* bỏ qua */ }
  };

  const login = async (username, password) => {
    const u = await api.post('/api/auth/login', { username, password });
    save(u);
    return u;
  };

  // Đăng xuất: xóa phiên trên server rồi xóa người dùng đã lưu
  const logout = () => {
    api.post('/api/auth/logout').catch(() => {});
    save(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, setUser: save }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

// Trang mặc định sau khi đăng nhập theo vai trò
export function homeOf(user) {
  if (!user) return '/dang-nhap';
  switch (user.roleName) {
    case 'ADMIN': return '/admin/bao-cao';
    case 'STAFF': return '/employee/don-hang';
    case 'SHIPPER': return '/shipper';
    default: return '/';
  }
}

// Đầu đường dẫn trang làm việc theo vai trò: quản lý /admin, nhân viên quầy /employee
export function useBase() {
  const { user } = useAuth();
  return user?.roleName === 'ADMIN' ? '/admin' : '/employee';
}
