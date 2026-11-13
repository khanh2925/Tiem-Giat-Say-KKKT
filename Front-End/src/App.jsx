import { Routes, Route, Navigate } from 'react-router-dom';
import RequireRole from './routes/RequireRole';
import AdminLayout from './layouts/AdminLayout';
import CustomerLayout from './layouts/CustomerLayout';
import MobileLayout from './layouts/MobileLayout';

import DangNhap from './pages/auth/DangNhap';
import KhachDangNhap from './pages/auth/KhachDangNhap';
import DonHang from './pages/staff/DonHang';
import TaoDon from './pages/staff/TaoDon';
import ChiTietDon from './pages/staff/ChiTietDon';
import TraCuu from './pages/staff/TraCuu';
import HoTro from './pages/staff/HoTro';
import NVHomNay from './pages/staff/NVHomNay';
import NVKiemDo from './pages/staff/NVKiemDo';
import Shipper from './pages/staff/Shipper';
import GiaoNhan from './pages/admin/GiaoNhan';
import DichVu from './pages/admin/DichVu';
import KhuyenMai from './pages/admin/KhuyenMai';
import ThanhToan from './pages/admin/ThanhToan';
import KhachHang from './pages/admin/KhachHang';
import DanhGia from './pages/admin/DanhGia';
import NhanVien from './pages/admin/NhanVien';
import BaoCao from './pages/admin/BaoCao';
import TrangChu from './pages/customer/TrangChu';
import GioHang from './pages/customer/GioHang';
import DatLich from './pages/customer/DatLich';
import DonCuaToi from './pages/customer/DonCuaToi';
import TraCuuDon from './pages/customer/TraCuuDon';
import KhachHoTro from './pages/customer/KhachHoTro';
import KhachDanhGia from './pages/customer/KhachDanhGia';
import TaiKhoan from './pages/customer/TaiKhoan';
import NotFound from './pages/error/NotFound';

// Trang vận hành ở quầy: quản lý và nhân viên quầy cùng dùng (gắn dưới /admin và /employee)
const counterPages = (
  <>
    <Route path="don-hang" element={<DonHang />} />
    <Route path="don-hang/:id" element={<ChiTietDon />} />
    <Route path="tao-don" element={<TaoDon />} />
    <Route path="tra-cuu" element={<TraCuu />} />
    <Route path="ho-tro" element={<HoTro />} />
  </>
);
// Trang nhân viên quầy dùng trên điện thoại (kiểm đồ lúc nhận)
const phonePages = (
  <>
    <Route path="hom-nay" element={<NVHomNay />} />
    <Route path="kiem-do/:id" element={<NVKiemDo />} />
  </>
);

// Toàn bộ đường dẫn của web:
//   /            khách hàng          /admin/...   quản lý
//   /employee/   nhân viên quầy      /shipper     shipper
export default function App() {
  return (
    <Routes>
      <Route path="/dang-nhap" element={<DangNhap />} />
      <Route path="/khach/dang-nhap" element={<KhachDangNhap />} />

      {/* Khách hàng */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<TrangChu />} />
        <Route path="/tra-cuu-don" element={<TraCuuDon />} />
        <Route element={<RequireRole roles={['CUSTOMER']} loginPath="/khach/dang-nhap" />}>
          <Route path="/gio-hang" element={<GioHang />} />
          <Route path="/dat-lich" element={<DatLich />} />
          <Route path="/don-cua-toi" element={<DonCuaToi />} />
          <Route path="/ho-tro" element={<KhachHoTro />} />
          <Route path="/danh-gia" element={<KhachDanhGia />} />
          <Route path="/tai-khoan" element={<TaiKhoan />} />
        </Route>
      </Route>

      {/* Quản lý: /admin/... (thấy mọi trang) */}
      <Route path="/admin" element={<RequireRole roles={['ADMIN']} />}>
        <Route index element={<Navigate to="bao-cao" replace />} />
        <Route element={<AdminLayout />}>
          {counterPages}
          <Route path="giao-nhan" element={<GiaoNhan />} />
          <Route path="dich-vu" element={<DichVu />} />
          <Route path="khuyen-mai" element={<KhuyenMai />} />
          <Route path="thanh-toan" element={<ThanhToan />} />
          <Route path="khach-hang" element={<KhachHang />} />
          <Route path="danh-gia" element={<DanhGia />} />
          <Route path="nhan-vien" element={<NhanVien />} />
          <Route path="bao-cao" element={<BaoCao />} />
        </Route>
        <Route element={<MobileLayout />}>{phonePages}</Route>
      </Route>

      {/* Nhân viên quầy: /employee/... (chỉ phần vận hành) */}
      <Route path="/employee" element={<RequireRole roles={['STAFF']} />}>
        <Route index element={<Navigate to="don-hang" replace />} />
        <Route element={<AdminLayout />}>{counterPages}</Route>
        <Route element={<MobileLayout />}>{phonePages}</Route>
      </Route>

      {/* Shipper */}
      <Route element={<RequireRole roles={['SHIPPER', 'ADMIN']} />}>
        <Route element={<MobileLayout />}>
          <Route path="/shipper" element={<Shipper />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
