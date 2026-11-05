package vn.edu.iuh.tiemgiatsaykkkt.services;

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

@Service
public class CartService {
    private final CartRepository cartRepository;
    private final CartDetailRepository detailRepository;
    private final CustomerRepository customerRepository;
    private final ServiceRepository serviceRepository;
    private final UserEventService userEventService;   // user tracking (phần Thanh)

    public CartService(CartRepository cartRepository, CartDetailRepository detailRepository,
                       CustomerRepository customerRepository, ServiceRepository serviceRepository,
                       UserEventService userEventService) {
        this.cartRepository = cartRepository; this.detailRepository = detailRepository;
        this.customerRepository = customerRepository; this.serviceRepository = serviceRepository;
        this.userEventService = userEventService;
    }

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
        if (request.getServiceId() == null || request.getQuantity() <= 0) throw new IllegalArgumentException("serviceId hợp lệ và quantity phải lớn hơn 0");
        Cart cart = getCart(customerId);
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = serviceRepository.findById(request.getServiceId()).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy dịch vụ"));
        if (!service.getIsActive()) throw new IllegalArgumentException("Dịch vụ đang tạm ngưng");
        CartDetail detail = detailRepository.findByCartIdAndServiceId(cart.getId(), service.getId()).orElseGet(() -> {
            CartDetail created = new CartDetail(); created.setCart(cart); created.setService(service); created.setQuantity(0); return created;
        });
        detail.setQuantity(detail.getQuantity() + request.getQuantity()); detailRepository.save(detail);
        userEventService.record(EventType.ADD_TO_CART, service.getId(), customerId, null);   // ghi hành vi thêm giỏ
        return toResponse(cart);
    }

    @Transactional
    public CartResponse updateItem(Long customerId, Long detailId, CartItemRequest request) {
        if (request.getQuantity() <= 0) throw new IllegalArgumentException("quantity phải lớn hơn 0");
        Cart cart = getCart(customerId);
        CartDetail detail = detailRepository.findByIdAndCartId(detailId, cart.getId()).orElse(null);
        if (detail == null) return null;
        detail.setQuantity(request.getQuantity()); detailRepository.save(detail); return toResponse(cart);
    }

    @Transactional
    public boolean removeItem(Long customerId, Long detailId) {
        Cart cart = getCart(customerId);
        CartDetail detail = detailRepository.findByIdAndCartId(detailId, cart.getId()).orElse(null);
        if (detail == null) return false; detailRepository.delete(detail); return true;
    }

    @Transactional
    public void clear(Long customerId) { detailRepository.deleteAll(detailRepository.findByCartId(getCart(customerId).getId())); }

    private Cart getCart(Long customerId) {
        return cartRepository.findByCustomerId(customerId).orElseGet(() -> {
            Customer customer = customerRepository.findById(customerId).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy khách hàng id = " + customerId));
            Cart cart = new Cart(); cart.setCustomer(customer); cart.setCartDetails(new ArrayList<>()); return cartRepository.save(cart);
        });
    }

    private CartResponse toResponse(Cart cart) {
        CartResponse response = new CartResponse(); response.setId(cart.getId()); response.setCustomerId(cart.getCustomer().getId());
        double total = 0;
        for (CartDetail detail : detailRepository.findByCartId(cart.getId())) {
            vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = detail.getService(); CartItemResponse item = new CartItemResponse();
            item.setId(detail.getId()); item.setServiceId(service.getId()); item.setServiceName(service.getName()); item.setUnit(service.getUnit());
            item.setUnitPrice(service.getPrice()); item.setQuantity(detail.getQuantity()); item.setSubtotal(detail.getQuantity() * service.getPrice());
            total += item.getSubtotal(); response.getItems().add(item);
        }
        response.setTotal(total); return response;
    }
}
