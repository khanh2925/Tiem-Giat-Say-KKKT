import { Routes, Route } from 'react-router-dom';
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

// Toàn bộ đường dẫn của web. Nhóm theo người dùng: khách, nhân viên quầy/quản lý, nhân viên dùng điện thoại.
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

      {/* Nhân viên quầy + quản lý (máy tính) */}
      <Route element={<RequireRole roles={['STAFF', 'ADMIN']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/quan-ly/don-hang" element={<DonHang />} />
          <Route path="/quan-ly/don-hang/:id" element={<ChiTietDon />} />
          <Route path="/quan-ly/tao-don" element={<TaoDon />} />
          <Route path="/quan-ly/tra-cuu" element={<TraCuu />} />
          <Route path="/quan-ly/ho-tro" element={<HoTro />} />
          <Route element={<RequireRole roles={['ADMIN']} />}>
            <Route path="/quan-ly/giao-nhan" element={<GiaoNhan />} />
            <Route path="/quan-ly/dich-vu" element={<DichVu />} />
            <Route path="/quan-ly/khuyen-mai" element={<KhuyenMai />} />
            <Route path="/quan-ly/thanh-toan" element={<ThanhToan />} />
            <Route path="/quan-ly/khach-hang" element={<KhachHang />} />
            <Route path="/quan-ly/danh-gia" element={<DanhGia />} />
            <Route path="/quan-ly/nhan-vien" element={<NhanVien />} />
            <Route path="/quan-ly/bao-cao" element={<BaoCao />} />
          </Route>
        </Route>
        {/* Nhân viên quầy dùng điện thoại */}
        <Route element={<MobileLayout />}>
          <Route path="/nhan-vien/hom-nay" element={<NVHomNay />} />
          <Route path="/nhan-vien/kiem-do/:id" element={<NVKiemDo />} />
        </Route>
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
