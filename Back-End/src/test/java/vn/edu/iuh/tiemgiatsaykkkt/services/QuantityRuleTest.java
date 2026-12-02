package vn.edu.iuh.tiemgiatsaykkkt.services;

import org.junit.jupiter.api.Test;
import vn.edu.iuh.tiemgiatsaykkkt.entities.Service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class QuantityRuleTest {

    private Service service(String unit) {
        Service s = new Service();
        s.setName("Dịch vụ test");
        s.setUnit(unit);
        return s;
    }

    @Test
    void rejectsInvalidQuantities() {
        Service item = service("ITEM");
        Service kg = service("KG");

        assertThrows(IllegalArgumentException.class, () -> QuantityRule.check(item, 1.5));
        assertThrows(IllegalArgumentException.class, () -> QuantityRule.check(item, 0));
        assertThrows(IllegalArgumentException.class, () -> QuantityRule.check(item, 101));

        assertThrows(IllegalArgumentException.class, () -> QuantityRule.check(kg, 0.05));
        assertThrows(IllegalArgumentException.class, () -> QuantityRule.check(kg, 101));
        assertThrows(IllegalArgumentException.class, () -> QuantityRule.check(kg, 2.55));
    }

    @Test
    void acceptsValidQuantities() {
        Service item = service("ITEM");
        Service kg = service("KG");

        assertDoesNotThrow(() -> QuantityRule.check(kg, 2.5));
        assertDoesNotThrow(() -> QuantityRule.check(kg, 0.1));
        assertDoesNotThrow(() -> QuantityRule.check(kg, 100));
        assertDoesNotThrow(() -> QuantityRule.check(item, 3));
        assertDoesNotThrow(() -> QuantityRule.check(item, 1));
        assertDoesNotThrow(() -> QuantityRule.check(item, 100));
    }
}
