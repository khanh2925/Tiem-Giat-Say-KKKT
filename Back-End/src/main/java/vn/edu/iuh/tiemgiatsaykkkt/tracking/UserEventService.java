package vn.edu.iuh.tiemgiatsaykkkt.tracking;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Customer;
import vn.edu.iuh.tiemgiatsaykkkt.entities.OrderDetail;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.CustomerRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.OrderDetailRepository;
import vn.edu.iuh.tiemgiatsaykkkt.repositories.ServiceRepository;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * User tracking + gợi ý hot trend (phần Thanh).
 *
 * record(): ghi 1 hành vi. Front-End gọi khi khách XEM dịch vụ; CartService gọi khi THÊM GIỎ; OrderService gọi khi ĐẶT.
 * recommend(): MongoDB đếm 7 ngày -> cho điểm -> xếp hạng top 5 (phần này KHÔNG dùng AI),
 *              rồi đưa top 5 + lịch sử đơn của khách cho Gemini viết 2-3 câu gợi ý (phần này mới là AI).
 */
@Service
public class UserEventService {

    private final UserEventRepository userEventRepository;
    private final ServiceRepository serviceRepository;
    private final CustomerRepository customerRepository;
    private final OrderDetailRepository orderDetailRepository;
    private final ChatClient chatClient;   // ChatClient riêng, không gắn advisor/tool của chatbot
    // Trang khách gọi gợi ý mỗi lần tải; số liệu không đổi thì dùng lại lời AI đã viết trong 10 phút để đỡ tốn quota Gemini
    private static final Duration MESSAGE_TTL = Duration.ofMinutes(10);
    private final Map<String, CachedMessage> messageCache = new ConcurrentHashMap<>();

    private record CachedMessage(String text, Instant at) {
    }

    public UserEventService(UserEventRepository userEventRepository,
                            ServiceRepository serviceRepository,
                            CustomerRepository customerRepository,
                            OrderDetailRepository orderDetailRepository,
                            ChatClient.Builder chatClientBuilder) {
        this.userEventRepository = userEventRepository;
        this.serviceRepository = serviceRepository;
        this.customerRepository = customerRepository;
        this.orderDetailRepository = orderDetailRepository;
        this.chatClient = chatClientBuilder.build();
    }

    // ===================== GHI HÀNH VI =====================

    public UserEvent record(EventType type, Long serviceId, Long customerId, String sessionId) {
        vn.edu.iuh.tiemgiatsaykkkt.entities.Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy dịch vụ id = " + serviceId));

        UserEvent event = new UserEvent();
        event.setEventType(type);
        event.setServiceId(service.getId());
        event.setServiceName(service.getName());   // lưu kèm tên: MongoDB không join sang bảng dịch vụ của MariaDB
        event.setSessionId(sessionId);
        event.setCreatedAt(LocalDateTime.now());
        if (customerId != null && customerRepository.existsById(customerId)) {
            event.setCustomerId(customerId);   // id sai thì coi như khách chưa đăng nhập, không chặn
        }
        return userEventRepository.save(event);   // ghi vào MongoDB
    }

    // ===================== GỢI Ý =====================

    public RecommendationResponse recommend(Long customerId) {
        RecommendationResponse response = new RecommendationResponse();

        // 1. MongoDB đếm hành vi 7 ngày gần nhất, gom theo dịch vụ (aggregation)
        LocalDateTime from = LocalDateTime.now().minusDays(7);
        List<ServiceEventCount> counts = userEventRepository.countByServiceSince(from);

        Map<Long, RecommendationResponse.TrendItem> byService = new HashMap<>();
        for (ServiceEventCount c : counts) {
            RecommendationResponse.TrendItem item = byService.get(c.serviceId());
            if (item == null) {
                item = new RecommendationResponse.TrendItem();
                item.setServiceId(c.serviceId());
                item.setServiceName(c.serviceName());
                byService.put(c.serviceId(), item);
            }
            if (c.eventType() == EventType.VIEW_SERVICE) item.setViews(item.getViews() + c.count());
            if (c.eventType() == EventType.ADD_TO_CART) item.setAddToCarts(item.getAddToCarts() + c.count());
            if (c.eventType() == EventType.ORDER) item.setOrders(item.getOrders() + c.count());
        }

        // Chỉ gợi ý dịch vụ còn bán (dịch vụ đã ngừng vẫn còn sự kiện cũ trong MongoDB)
        List<Long> dangBan = serviceRepository.findByIdIn(byService.keySet()).stream()
                .filter(s -> Boolean.TRUE.equals(s.getIsActive())).map(s -> s.getId()).toList();
        byService.keySet().retainAll(dangBan);

        // 2. Cho điểm: xem 1, thêm giỏ 3, đặt 5. Sắp xếp giảm dần, lấy top 5
        List<RecommendationResponse.TrendItem> trending = new ArrayList<>(byService.values());
        for (RecommendationResponse.TrendItem item : trending) {
            item.setScore(item.getViews() * 1 + item.getAddToCarts() * 3 + item.getOrders() * 5);
        }
        trending.sort((a, b) -> Long.compare(b.getScore(), a.getScore()));
        if (trending.size() > 5) {
            trending = new ArrayList<>(trending.subList(0, 5));
        }
        response.setTrending(trending);

        // 3. Lịch sử đơn của khách (nếu đã đăng nhập)
        String customerName = null;
        if (customerId != null) {
            Customer customer = customerRepository.findById(customerId).orElse(null);
            if (customer != null) {
                customerName = customer.getName();
                Map<String, Integer> history = new HashMap<>();
                for (OrderDetail d : orderDetailRepository.findByOrderCustomerId(customerId)) {
                    String name = d.getService().getName();
                    history.put(name, history.getOrDefault(name, 0) + 1);
                }
                for (Map.Entry<String, Integer> e : history.entrySet()) {
                    response.getCustomerHistory().add(e.getKey() + " (" + e.getValue() + " lần)");
                }
            }
        }

        // 4. AI chỉ viết lời từ số liệu ở trên
        response.setMessage(vietGoiY(trending, customerName, response.getCustomerHistory()));
        return response;
    }

    private String vietGoiY(List<RecommendationResponse.TrendItem> trending, String customerName, List<String> history) {
        if (trending.isEmpty()) {
            return "Tuần này chưa có dữ liệu hành vi, hãy bấm xem vài dịch vụ rồi thử lại.";
        }
        StringBuilder data = new StringBuilder();
        for (RecommendationResponse.TrendItem t : trending) {
            data.append("- ").append(t.getServiceName())
                .append(": ").append(t.getViews()).append(" lượt xem, ")
                .append(t.getAddToCarts()).append(" lần thêm giỏ, ")
                .append(t.getOrders()).append(" lần đặt\n");
        }
        String prompt = "Bạn là trợ lý của Tiệm giặt sấy KKKT. Dưới đây là số liệu THẬT 7 ngày qua (đã đếm sẵn bằng truy vấn CSDL):\n"
                + data
                + (customerName == null ? "Khách chưa đăng nhập.\n"
                   : "Khách tên " + customerName + ", từng dùng: " + String.join(", ", history) + ".\n")
                + "Viết 2-3 câu gợi ý ngắn bằng tiếng Việt cho khách, dựa đúng số liệu trên, "
                + "chỉ nhắc dịch vụ có trong danh sách, không bịa thêm con số hay dịch vụ, xưng 'mình', gọi khách là 'bạn'.";

        CachedMessage cached = messageCache.get(prompt);   // cùng số liệu + cùng khách = cùng prompt
        if (cached != null && cached.at().plus(MESSAGE_TTL).isAfter(Instant.now())) {
            return cached.text();
        }
        try {
            String text = chatClient.prompt().user(prompt).call().content();
            messageCache.put(prompt, new CachedMessage(text, Instant.now()));
            return text;
        } catch (RuntimeException e) {
            // Gemini hết quota / quá tải: số liệu trending vẫn đúng (do MongoDB đếm), chỉ thay lời AI bằng câu soạn sẵn
            return "Tuần này khách của tiệm chọn nhiều nhất: " + trending.get(0).getServiceName()
                    + (trending.size() > 1 ? " và " + trending.get(1).getServiceName() : "") + ".";
        }
    }
}
