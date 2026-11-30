package vn.edu.iuh.tiemgiatsaykkkt.ai.chat;

import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.OrderRequest;

/**
 * Đơn nháp chatbot soạn giúp khách (CHƯA lưu vào DB).
 * Khung chat hiện thành thẻ có nút "Đặt đơn này"; khách bấm thì frontend gửi `request` lên POST /api/orders
 * (đúng API trang Đặt lịch đang dùng). Người bấm đặt là khách, không phải AI.
 */
public record DonNhap(String dichVu, String hen, String noiLay, double tamTinh, OrderRequest request) {
}
