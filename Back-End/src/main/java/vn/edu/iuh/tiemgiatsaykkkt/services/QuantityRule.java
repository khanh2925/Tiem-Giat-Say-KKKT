package vn.edu.iuh.tiemgiatsaykkkt.services;

import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;

/**
 * Quy tắc chung kiểm tra số lượng dịch vụ ở server (khớp với giao diện).
 * KG: 0,1 đến 100, tối đa 1 chữ số lẻ.
 * ITEM: số nguyên từ 1 đến 100.
 */
public final class QuantityRule {
    public static final double MIN_KG = 0.1;
    public static final double MAX_KG = 100.0;
    public static final int MIN_ITEM = 1;
    public static final int MAX_ITEM = 100;

    private QuantityRule() {
    }

    public static void check(Service service, double quantity) {
        String name = service != null && service.getName() != null ? service.getName() : "";
        boolean isKg = service != null && "KG".equalsIgnoreCase(service.getUnit());

        if (isKg) {
            if (!Double.isFinite(quantity) || quantity < MIN_KG || quantity > MAX_KG) {
                throw new IllegalArgumentException(
                        "Dịch vụ " + name + " tính theo kg, số kg phải từ 0,1 đến 100");
            }
            if (Math.abs(quantity * 10.0 - Math.round(quantity * 10.0)) > 1e-9) {
                throw new IllegalArgumentException(
                        "Dịch vụ " + name + " tính theo kg, số kg phải từ 0,1 đến 100 (tối đa 1 chữ số lẻ)");
            }
            return;
        }

        if (!Double.isFinite(quantity)
                || quantity < MIN_ITEM
                || quantity > MAX_ITEM
                || Math.abs(quantity - Math.round(quantity)) > 1e-9) {
            throw new IllegalArgumentException(
                    "Dịch vụ " + name + " tính theo món, số lượng phải là số nguyên từ 1 đến 100");
        }
    }
}
