package vn.edu.iuh.tiemgiatsaykkkt.dtos.response;

import lombok.Getter;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
public class CartResponse {
    private Long id;
    private Long customerId;
    private List<CartItemResponse> items = new ArrayList<>();
    private double total;
}
