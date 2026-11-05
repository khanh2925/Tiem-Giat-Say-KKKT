package vn.edu.iuh.tiemgiatsaykkkt.tracking;

// Loại hành vi của khách được ghi lại (user tracking, phần Thanh).
// Mức quan tâm tăng dần: xem (1 điểm) < thêm giỏ (3 điểm) < đặt (5 điểm). Điểm dùng khi xếp hạng hot trend.
public enum EventType {
    VIEW_SERVICE, ADD_TO_CART, ORDER
}
