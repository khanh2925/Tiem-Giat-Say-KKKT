package vn.edu.iuh.tiemgiatsaykkkt.ai;

import com.google.genai.errors.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;

/**
 * Xoay vòng nhiều API key Gemini (phần Khánh).
 *
 * Mỗi key có một model riêng (delegates). Gọi bằng key đang dùng; nếu Google báo hết quota (429),
 * key hỏng (401/403) hay đang quá tải (5xx) thì chuyển ngay sang key kế tiếp. Key chạy được
 * thì giữ lại cho lần sau, nên chỉ đổi key khi key hiện tại có vấn đề.
 */
public class GeminiKeyRotator<M> {

    private static final Logger log = LoggerFactory.getLogger(GeminiKeyRotator.class);
    private static final Set<Integer> ROTATE_CODES = Set.of(401, 403, 429, 500, 503, 504);

    private final String name;
    private final List<M> delegates;
    private final AtomicInteger current = new AtomicInteger();

    public GeminiKeyRotator(String name, List<M> delegates) {
        if (delegates.isEmpty()) {
            throw new IllegalArgumentException("Chưa có API key Gemini nào (GEMINI_API_KEYS trong Back-End/.env)");
        }
        this.name = name;
        this.delegates = delegates;
    }

    public M first() {
        return delegates.get(0);
    }

    public <T> T call(Function<M, T> action) {
        int n = delegates.size();
        int start = current.get();
        RuntimeException last = null;
        for (int i = 0; i < n; i++) {
            int idx = (start + i) % n;
            try {
                T result = action.apply(delegates.get(idx));
                current.set(idx);
                return result;
            } catch (RuntimeException e) {
                Integer code = errorCode(e);
                if (code == null || !ROTATE_CODES.contains(code)) {
                    throw e;   // lỗi khác (câu hỏi sai định dạng...) đổi key cũng không hết
                }
                last = e;
                log.warn("Gemini {}: key #{} lỗi {}, chuyển sang key #{}", name, idx + 1, code, (idx + 1) % n + 1);
            }
        }
        throw last;   // mọi key đều hết quota / quá tải
    }

    // Tìm mã HTTP của lỗi Google trong chuỗi cause (Spring AI hay bọc ApiException trong RuntimeException)
    private static Integer errorCode(Throwable e) {
        for (Throwable t = e; t != null; t = t.getCause()) {
            if (t instanceof ApiException api) {
                return api.code();
            }
            String msg = t.getMessage();
            if (msg != null && (msg.contains("RESOURCE_EXHAUSTED") || msg.contains("429"))) {
                return 429;
            }
        }
        return null;
    }
}
