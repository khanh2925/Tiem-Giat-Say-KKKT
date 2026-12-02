package vn.edu.iuh.tiemgiatsaykkkt;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.data.mongodb.repository.config.EnableMongoRepositories;
import org.springframework.scheduling.annotation.EnableScheduling;

// Hai CSDL: repository JPA (MariaDB) nằm trong repositories/, repository MongoDB nằm trong tracking/ và orderlog/
@SpringBootApplication
@EnableScheduling
@EnableJpaRepositories(basePackages = "vn.edu.iuh.tiemgiatsaykkkt.repositories")
@EnableMongoRepositories(basePackages = {"vn.edu.iuh.tiemgiatsaykkkt.tracking", "vn.edu.iuh.tiemgiatsaykkkt.orderlog"})
public class TiemGiatSayKkktApplication {
    public static void main(String[] args) {
        SpringApplication.run(TiemGiatSayKkktApplication.class, args);
    }
}
