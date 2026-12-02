package vn.edu.iuh.tiemgiatsaykkkt.services;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import vn.edu.iuh.tiemgiatsaykkkt.tracking.EventType;
import org.springframework.transaction.annotation.Transactional;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.request.CartItemRequest;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.CartItemResponse;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.CartResponse;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Cart;
import vn.edu.iuh.tiemgiatsaykkkt.entities.CartDetail;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CartDetailRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CartRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;
import vn.edu.iuh.tiemgiatsaykkkt.tracking.UserEventService;

import java.util.ArrayList;

@Slf4j
@Service
@RequiredArgsConstructor
public class CartService {
    private final CartRepository cartRepository;
    private final CartDetailRepository detailRepository;
    private final CustomerRepository customerRepository;
    private final ServiceRepository serviceRepository;
    private final UserEventService userEventService;   // user tracking (phần Thanh)

    @Transactional
    public CartResponse getOrCreate(Long customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khách hàng id = " + customerId));
        Cart cart = cartRepository.findByCustomerId(customerId).orElseGet(() -> {
            Cart created = new Cart(); created.setCustomer(customer); created.setCartDetails(new ArrayList<>()); return cartRepository.save(created);
        });
        return toResponse(cart);
    }

    @Transactional
    public CartResponse addItem(Long customerId, CartItemRequest request) {
        if (request.getServiceId() == null) throw new IllegalArgumentException("serviceId hợp lệ là bắt buộc");
        Cart cart = getCartForUpdate(customerId);
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = serviceRepository.findById(request.getServiceId()).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy dịch vụ"));
        if (!Boolean.TRUE.equals(service.getIsActive())) throw new IllegalArgumentException("Dịch vụ đang tạm ngưng");
        QuantityRule.check(service, request.getQuantity());
        CartDetail detail = detailRepository.findByCartIdAndServiceId(cart.getId(), service.getId()).orElseGet(() -> {
            CartDetail created = new CartDetail(); created.setCart(cart); created.setService(service); created.setQuantity(0); return created;
        });
        double merged = Math.round((detail.getQuantity() + request.getQuantity()) * 10.0) / 10.0;
        QuantityRule.check(service, merged);
        detail.setQuantity(merged); detailRepository.save(detail);
        // Tracking MongoDB không được làm rollback giao dịch thêm giỏ hàng trên MariaDB
        try {
            userEventService.record(EventType.ADD_TO_CART, service.getId(), customerId, null);
        } catch (RuntimeException ex) {
            log.warn("Không ghi được sự kiện ADD_TO_CART vào MongoDB cho serviceId={}: {}", service.getId(), ex.getMessage());
        }
        return toResponse(cart);
    }

    @Transactional
    public CartResponse updateItem(Long customerId, Long detailId, CartItemRequest request) {
        Cart cart = getCartForUpdate(customerId);
        CartDetail detail = detailRepository.findByIdAndCartId(detailId, cart.getId()).orElse(null);
        if (detail == null) return null;
        QuantityRule.check(detail.getService(), request.getQuantity());
        detail.setQuantity(request.getQuantity()); detailRepository.save(detail); return toResponse(cart);
    }

    @Transactional
    public boolean removeItem(Long customerId, Long detailId) {
        Cart cart = getCartForUpdate(customerId);
        CartDetail detail = detailRepository.findByIdAndCartId(detailId, cart.getId()).orElse(null);
        if (detail == null) return false; detailRepository.delete(detail); return true;
    }

    @Transactional
    public void clear(Long customerId) { detailRepository.deleteAll(detailRepository.findByCartId(getCartForUpdate(customerId).getId())); }

    // Khoá dòng giỏ hàng (PESSIMISTIC_WRITE) để các request thêm/sửa đồng thời của cùng 1 khách chạy tuần tự, tránh trùng (cart_id, service_id)
    private Cart getCartForUpdate(Long customerId) {
        return cartRepository.findWithLockByCustomerId(customerId).orElseGet(() -> {
            Customer customer = customerRepository.findById(customerId).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khách hàng id = " + customerId));
            Cart cart = new Cart(); cart.setCustomer(customer); cart.setCartDetails(new ArrayList<>()); return cartRepository.save(cart);
        });
    }

    private CartResponse toResponse(Cart cart) {
        CartResponse response = new CartResponse(); response.setId(cart.getId()); response.setCustomerId(cart.getCustomer().getId());
        double total = 0;
        for (CartDetail detail : detailRepository.findByCartId(cart.getId())) {
            vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = detail.getService(); CartItemResponse item = new CartItemResponse();
            boolean active = Boolean.TRUE.equals(service.getIsActive());
            item.setId(detail.getId()); item.setServiceId(service.getId()); item.setServiceName(service.getName()); item.setUnit(service.getUnit());
            item.setUnitPrice(service.getPrice()); item.setQuantity(detail.getQuantity());
            item.setSubtotal(Math.round(detail.getQuantity() * service.getPrice()));
            item.setIsActive(active);
            if (active) total += item.getSubtotal();
            response.getItems().add(item);
        }
        response.setTotal(total); return response;
    }
}
