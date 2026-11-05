package vn.edu.iuh.tiemgiatsaykkkt.ai.gemini;

import com.google.genai.errors.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;

/**
 * Xoay vòng nhiều API key (và nhiều model) Gemini (phần Khánh).
 *
 * delegates xếp theo thứ tự ưu tiên, ví dụ: flash/key1, flash/key2, ..., flash-lite/key1, ...
 * Gọi bằng cái đang dùng; nếu Google báo hết quota (429), key hỏng (401/403) hay quá tải (5xx)
 * thì chuyển ngay sang cái kế tiếp. Cái chạy được thì giữ lại cho lần sau.
 * Quota miễn phí tính theo ngày, nên cứ 30 phút lại thử lại từ đầu danh sách (model tốt nhất)
 * để khi quota hồi thì tự quay về.
 */
public class GeminiKeyRotator<M> {

    private static final Logger log = LoggerFactory.getLogger(GeminiKeyRotator.class);
    private static final Set<Integer> ROTATE_CODES = Set.of(401, 403, 429, 500, 503, 504);
    private static final Duration BACK_TO_FIRST = Duration.ofMinutes(30);

    private final String name;
    private final List<M> delegates;
    private final List<String> labels;   // để ghi log: "gemini-3.5-flash key #2"
    private final AtomicInteger current = new AtomicInteger();
    private volatile Instant leftFirstAt = Instant.MAX;

    public GeminiKeyRotator(String name, List<M> delegates, List<String> labels) {
        if (delegates.isEmpty()) {
            throw new IllegalArgumentException("Chưa có API key Gemini nào (GEMINI_API_KEYS trong Back-End/.env)");
        }
        this.name = name;
        this.delegates = delegates;
        this.labels = labels;
    }

    public M first() {
        return delegates.get(0);
    }

    public <T> T call(Function<M, T> action) {
        int n = delegates.size();
        if (current.get() != 0 && Instant.now().isAfter(leftFirstAt.plus(BACK_TO_FIRST))) {
            current.set(0);   // thử lại model / key ưu tiên nhất
        }
        int start = current.get();
        RuntimeException last = null;
        int idx = start, tried = 0;
        while (tried < n) {
            try {
                T result = action.apply(delegates.get(idx));
                if (idx != current.getAndSet(idx)) {
                    leftFirstAt = idx == 0 ? Instant.MAX : Instant.now();
                }
                return result;
            } catch (RuntimeException e) {
                Integer code = errorCode(e);
                if (code == null || !ROTATE_CODES.contains(code)) {
                    throw e;   // lỗi khác (câu hỏi sai định dạng...) đổi key cũng không hết
                }
                last = e;
                // 429/401/403 là chuyện của từng key -> key kế tiếp.
                // 5xx / không trả lời kịp là cả model đang quá tải -> bỏ qua các key còn lại của model đó
                int next = (idx + 1) % n;
                tried++;
                if (code >= 500) {
                    while (tried < n && modelOf(next).equals(modelOf(idx))) {
                        next = (next + 1) % n;
                        tried++;
                    }
                }
                log.warn("Gemini {}: {} lỗi {}, chuyển sang {}", name, labels.get(idx), code, labels.get(next));
                idx = next;
            }
        }
        throw last;   // mọi key / model đều hết quota hoặc quá tải
    }

    // nhãn dạng "gemini-3.5-flash key #2" -> "gemini-3.5-flash"
    private String modelOf(int idx) {
        String label = labels.get(idx);
        int cut = label.indexOf(" key #");
        return cut < 0 ? label : label.substring(0, cut);
    }

    // Tìm mã HTTP của lỗi Google trong chuỗi cause (Spring AI hay bọc ApiException trong RuntimeException)
    private static Integer errorCode(Throwable e) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof ApiException api) {
                return api.code();
            }
            if (t instanceof java.io.InterruptedIOException && !Thread.currentThread().isInterrupted()) {
                return 504;   // Google không trả lời kịp (hết timeout của client): coi như quá tải, đổi key
            }
            String msg = t.getMessage();
            if (msg != null && (msg.contains("RESOURCE_EXHAUSTED") || msg.contains("429"))) {
                return 429;
            }
        }
        return null;
    }
}
