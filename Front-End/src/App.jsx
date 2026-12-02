import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Loading } from './components/common/ui';
import RequireRole from './routes/RequireRole';
import AdminLayout from './layouts/AdminLayout';
import CustomerLayout from './layouts/CustomerLayout';

// Mỗi màn tách thành một file JS riêng, chỉ tải khi mở tới (trang đầu tải nhanh hơn)
const DangNhap = lazy(() => import('./pages/auth/DangNhap'));
const KhachDangNhap = lazy(() => import('./pages/auth/KhachDangNhap'));
const DonHang = lazy(() => import('./pages/staff/DonHang'));
const TaoDon = lazy(() => import('./pages/staff/TaoDon'));
const ChiTietDon = lazy(() => import('./pages/staff/ChiTietDon'));
const TraCuu = lazy(() => import('./pages/staff/TraCuu'));
const HoTro = lazy(() => import('./pages/staff/HoTro'));
const NVKiemDo = lazy(() => import('./pages/staff/NVKiemDo'));
const Shipper = lazy(() => import('./pages/staff/Shipper'));
const GiaoNhan = lazy(() => import('./pages/admin/GiaoNhan'));
const DichVu = lazy(() => import('./pages/admin/DichVu'));
const KhuyenMai = lazy(() => import('./pages/admin/KhuyenMai'));
const ThanhToan = lazy(() => import('./pages/admin/ThanhToan'));
const KhachHang = lazy(() => import('./pages/admin/KhachHang'));
const DanhGia = lazy(() => import('./pages/admin/DanhGia'));
const NhanVien = lazy(() => import('./pages/admin/NhanVien'));
const BaoCao = lazy(() => import('./pages/admin/BaoCao'));
const TrangChu = lazy(() => import('./pages/customer/TrangChu'));
const GioHang = lazy(() => import('./pages/customer/GioHang'));
const DatLich = lazy(() => import('./pages/customer/DatLich'));
const DonCuaToi = lazy(() => import('./pages/customer/DonCuaToi'));
const TraCuuDon = lazy(() => import('./pages/customer/TraCuuDon'));
const KhachKhuyenMai = lazy(() => import('./pages/customer/KhachKhuyenMai'));
const KhachHoTro = lazy(() => import('./pages/customer/KhachHoTro'));
const KhachDanhGia = lazy(() => import('./pages/customer/KhachDanhGia'));
const TaiKhoan = lazy(() => import('./pages/customer/TaiKhoan'));
const KetQuaThanhToan = lazy(() => import('./pages/customer/KetQuaThanhToan'));
const NotFound = lazy(() => import('./pages/error/NotFound'));

// Trang vận hành ở quầy: chỉ nhân viên quầy (/employee). Quản lý không tạo đơn, xử lý đơn, kiểm đồ hay trả lời hỗ trợ (sơ đồ use case)
const counterPages = (
  <>
    <Route path="don-hang" element={<DonHang />} />
    <Route path="don-hang/:id" element={<ChiTietDon />} />
    <Route path="tao-don" element={<TaoDon />} />
    <Route path="giao-nhan" element={<GiaoNhan />} />
    <Route path="tra-cuu" element={<TraCuu />} />
    <Route path="ho-tro" element={<HoTro />} />
  </>
);
// Kiểm đồ lúc nhận (nhân viên hay mở bằng điện thoại, trang tự co giãn)
const phonePages = (
  <>
    <Route path="hom-nay" element={<Navigate to="../don-hang?view=cards" replace />} />
    <Route path="kiem-do/:id" element={<NVKiemDo />} />
  </>
);

// Toàn bộ đường dẫn của web:
//   /            khách hàng          /admin/...   quản lý
//   /employee/   nhân viên quầy      /shipper     shipper
export default function App() {
  return (
    <Suspense fallback={<Loading />}>
    <Routes>
      <Route path="/dang-nhap" element={<DangNhap />} />
      <Route path="/khach/dang-nhap" element={<KhachDangNhap />} />
      <Route path="/ket-qua-thanh-toan" element={<KetQuaThanhToan />} />

      {/* Khách hàng */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<TrangChu />} />
        <Route path="/tra-cuu-don" element={<TraCuuDon />} />
        <Route path="/khuyen-mai" element={<KhachKhuyenMai />} />
        <Route element={<RequireRole roles={['CUSTOMER']} loginPath="/khach/dang-nhap" />}>
          <Route path="/gio-hang" element={<GioHang />} />
          <Route path="/dat-lich" element={<DatLich />} />
          <Route path="/don-cua-toi" element={<DonCuaToi />} />
          <Route path="/ho-tro" element={<KhachHoTro />} />
          <Route path="/danh-gia" element={<KhachDanhGia />} />
          <Route path="/tai-khoan" element={<TaiKhoan />} />
        </Route>
      </Route>

      {/* Quản lý: /admin/... (chỉ các việc quản lý; giao nhận = khu vực, phí, buổi) */}
      <Route path="/admin" element={<RequireRole roles={['ADMIN']} />}>
        <Route index element={<Navigate to="bao-cao" replace />} />
        <Route element={<AdminLayout />}>
          <Route path="giao-nhan" element={<GiaoNhan />} />
          <Route path="tra-cuu" element={<TraCuu />} />
          <Route path="dich-vu" element={<DichVu />} />
          <Route path="khuyen-mai" element={<KhuyenMai />} />
          <Route path="thanh-toan" element={<ThanhToan />} />
          <Route path="khach-hang" element={<KhachHang />} />
          <Route path="danh-gia" element={<DanhGia />} />
          <Route path="nhan-vien" element={<NhanVien />} />
          <Route path="bao-cao" element={<BaoCao />} />
        </Route>
      </Route>

      {/* Nhân viên quầy: /employee/... (chỉ phần vận hành) */}
      <Route path="/employee" element={<RequireRole roles={['STAFF']} />}>
        <Route index element={<Navigate to="don-hang" replace />} />
        <Route element={<AdminLayout />}>{counterPages}{phonePages}</Route>
      </Route>

      {/* Shipper */}
      <Route element={<RequireRole roles={['SHIPPER']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/shipper" element={<Shipper />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
    </Suspense>
  );
}
