package vn.edu.iuh.tiemgiatsaykkkt.ai.tools;

import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Component;
import vn.edu.iuh.tiemgiatsaykkkt.dtos.response.ServiceSearchResponse;
import vn.edu.iuh.tiemgiatsaykkkt.services.ServiceSearchService;

import java.util.List;

/**
 * Tool tìm dịch vụ cho chatbot (phần Khôi). Bot gọi hàm này khi khách mô tả đồ cần giặt
 * ("áo vest dính mực", "chăn lông") để lấy đúng tên dịch vụ và giá trong DB.
 */
@Component
public class ServiceTools {

    private final ServiceSearchService serviceSearchService;

    public ServiceTools(ServiceSearchService serviceSearchService) {
        this.serviceSearchService = serviceSearchService;
    }

    @Tool(description = "Tìm dịch vụ giặt phù hợp với mô tả đồ của khách (ví dụ: 'áo vest dính mực', 'chăn lông', 'giày thể thao'). Trả về tên dịch vụ, giá và đơn vị tính.")
    public String timDichVu(@ToolParam(description = "Mô tả đồ cần giặt hoặc tên dịch vụ khách hỏi") String moTa) {
        List<ServiceSearchResponse> found = serviceSearchService.search(moTa, 4);
        if (found.isEmpty()) {
            return "Không tìm thấy dịch vụ nào phù hợp với: " + moTa;
        }
        StringBuilder sb = new StringBuilder("Các dịch vụ phù hợp:\n");
        for (ServiceSearchResponse s : found) {
            sb.append("- ").append(s.getName())
              .append(" (nhóm ").append(s.getCategory()).append("): ")
              .append(String.format("%,.0f", s.getPrice())).append(" đ/").append(s.getUnit().toLowerCase())
              .append("\n");
        }
        return sb.toString();
    }
}
