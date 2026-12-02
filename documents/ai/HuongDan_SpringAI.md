# Phần Spring AI của đồ án KKKT: cách chạy, ai làm gì, trả lời cô thế nào

> Bài thuyết trình chương 7. Cô hỏi **từng người phần mình làm**, phải chỉ được **vị trí cấu hình**, giải thích **mục đích từng trường dữ liệu**, và **demo trực tiếp**, không cần slide.

## 1. Chạy lần đầu (ai cũng phải làm được)

1. `git pull` nhánh `main`, mở `Back-End/pom.xml` → Reload Maven (tải Spring AI 1.1.8, mất vài phút lần đầu).
2. Kiểm tra MariaDB: HeidiSQL chạy `SELECT VERSION();`. Cần **11.7 trở lên** (vector lưu trong MariaDB). Thấp hơn thì xem mục 6.
3. Mật khẩu DB: `application.properties` ghi sẵn `root` / `sapassword`. MariaDB máy bạn khác mật khẩu thì sửa dòng `spring.datasource.password` (đừng commit mật khẩu của mình lên).
4. Lấy API key Gemini (miễn phí, không cần thẻ): https://aistudio.google.com → Get API key. **Mỗi người tự lấy 1 key**: dùng chung key thì quota cũng chung (gemini-3.5-flash chỉ 20 request/ngày/key nên app dùng gemini-3.5-flash-lite, một câu có gọi tool tốn 2–3 request).
5. Tạo file `Back-End/.env` (đã gitignore), ghi một dòng `GEMINI_API_KEY=key_cua_ban`. Key hết quota trong ngày thì thay bằng key khác rồi chạy lại app. **Không** dán key vào `application.properties` (file này lên GitHub).
6. Run app **lần 1** để Hibernate tạo bảng. DB còn trống nên console báo nạp 0 dịch vụ, chưa phải lỗi.
7. HeidiSQL chạy `database/sample-data/sample_data.sql` để có dữ liệu mẫu (file này xoá dữ liệu cũ trong các bảng nghiệp vụ rồi nạp lại).
8. Tắt app, run **lần 2**. Console phải có 2 dòng:
   ```
   [AI] Đã nạp 55 dịch vụ vào vector store.
   [AI] Đã nạp 13 đoạn quy tắc vào vector store.
   ```
   HeidiSQL: `SELECT COUNT(*) FROM vector_store;` ra 68. Bảng này do Spring AI tự tạo.
9. Mở http://localhost:8080 (web khách) hoặc http://localhost:8080/ai-demo.html (demo cả 3 phần).

## 2. Vị trí cấu hình AI (cô hỏi là chỉ ngay)

Toàn bộ code AI nằm trong `ai/`: `search` (Khánh), `chat` (Khôi), `rag` (Kha), `tools` (mỗi người một tool). User tracking nằm trong `tracking/` (Thanh).


| Ở đâu | Có gì |
|---|---|
| `Back-End/pom.xml` | `spring-ai-bom` 1.1.8 + 4 dependency: `starter-model-google-genai` (chat), `starter-model-google-genai-embedding` (embedding), `starter-vector-store-mariadb` (vector DB), `spring-ai-advisors-vector-store` (RAG) |
| `application.properties` | key `spring.ai.google.genai.api-key=${GEMINI_API_KEY}`, model chat `gemini-3.5-flash-lite` (không đặt `thinking-budget` vì bản lite báo lỗi 400, `temperature=0.2`; bản flash thường chỉ 20 request/ngày/key nên đổi sang lite), model embedding `gemini-embedding-001` 768 chiều, `spring.ai.retry.max-attempts=1`, giới hạn chờ `kkkt.chat.timeout-seconds`, bảng `vector_store` tự tạo. Spring AI tự tạo `ChatModel` + `EmbeddingModel` từ các dòng này, không có class Java nào |
| `ai/chat/AiConfig.java` | bean `ChatClient`: system prompt + 2 advisor + 3 nhóm tool |
| `ai/rag/ChatMemoryConfig.java` | bean `ChatMemory` (nhớ 20 tin) và `QuestionAnswerAdvisor` (RAG, topK 4) |
| `ai/search/ServiceVectorLoader.java`, `ai/rag/RuleVectorLoader.java` | nạp dịch vụ và quy tắc vào vector store lúc khởi động |
| `resources/ai/quy-tac-tiem.md` | kiến thức tiệm cho RAG, mỗi mục `## ` là 1 đoạn |

## 3. Ai làm gì, test ở đâu

### Thanh: user tracking + gợi ý hot trend

Thư mục: `tracking/` (`EventType`, `UserEvent`, `UserEventRepository`, `UserEventService`, `UserEventController`, `UserEventRequest`, `ServiceEventCount`, `RecommendationResponse`). Thêm 1 dòng gọi `record(...)` trong `CartService.addItem` và `OrderService.saveOrder`.

| Test | Gọi | Mong đợi |
|---|---|---|
| Ghi 1 lần xem | `POST /api/events` body `{"eventType":"VIEW_SERVICE","serviceId":2,"sessionId":"abc"}` | 201, có `id`, `createdAt` |
| Ghi thêm giỏ qua API thật | `POST /api/carts/1/items` body `{"serviceId":2,"quantity":1}` | bảng `user_event` có thêm dòng ADD_TO_CART, customer_id = 1 |
| Gợi ý | `GET /api/recommendations` | `trending` xếp theo `score`, `message` là 2–3 câu tiếng Việt |
| Gợi ý có cá nhân hoá | `GET /api/recommendations?customerId=1` | thêm `customerHistory` của khách 1 |

Trả lời cô:
- **Thu thập gì?** Ba hành vi: xem dịch vụ, thêm giỏ, đặt hàng. Mỗi dòng ghi dịch vụ nào, khách nào (hoặc sessionId nếu chưa đăng nhập), lúc nào.
- **created_at để làm gì?** Để chỉ đếm 7 ngày gần nhất và chứng minh xu hướng theo mùa. Không có updated_at vì sự kiện đã xảy ra thì không sửa.
- **AI gợi ý thế nào?** SQL `GROUP BY` đếm số lần mỗi loại, Java cho điểm xem 1 / giỏ 3 / đặt 5, xếp hạng top 5. AI **không đếm**, AI chỉ nhận top 5 + lịch sử khách rồi viết 2–3 câu. Hỏi "sao biết nó đếm đúng" thì trả lời: con số từ `@Query`, mở HeidiSQL đếm lại được.
- **sessionId?** Front-End sinh 1 chuỗi ngẫu nhiên lưu localStorage để gom hành vi khách chưa đăng nhập, giống client id của Google Analytics.

### Khánh: kết nối Gemini, vector database, tìm theo nghĩa

Thư mục: `ai/search/` (`ServiceVectorLoader`, `ServiceSearchService`, `ServiceSearchController`, `ServiceSearchResponse`) cộng tool `ai/tools/ServiceTools`, cộng phần cấu hình nối Gemini: khối Spring AI trong `application.properties`, file `Back-End/.env`, 2 dependency Gemini trong `pom.xml`.

| Test | Gọi | Mong đợi |
|---|---|---|
| Tìm theo nghĩa | `GET /api/services/search?q=áo dính mực` | có "Tẩy đồ", score cao nhất |
| Lệch chữ hoàn toàn | `GET /api/services/search?q=đồ đi tiệc cưới` | "Giặt ủi vest", "Giặt ủi váy cưới" |
| Không liên quan | `GET /api/services/search?q=bán xe máy` | `[]` hoặc score thấp |

Trả lời cô:
- **Embedding là gì?** Model đổi một đoạn chữ thành dãy 768 số (vector). Hai đoạn gần nghĩa thì hai dãy số gần nhau. "Áo dính mực" và "Tẩy đồ, làm sạch vết bẩn" không chung chữ nào nhưng vector gần nhau.
- **Vector database ở đâu?** Bảng `vector_store` trong MariaDB, cột `embedding` kiểu VECTOR(768), so bằng cosine similarity. `vectorStore.add()` gọi Gemini embedding rồi INSERT; `similaritySearch()` đổi câu hỏi thành vector rồi `ORDER BY` khoảng cách.
- **Nạp lúc nào?** `ServiceVectorLoader` chạy mỗi lần khởi động app (ApplicationRunner). Nó đếm số dòng dịch vụ trong `vector_store`: đủ bằng số dịch vụ đang bán thì bỏ qua (đỡ tốn quota), không khớp thì xoá bản cũ theo id `svc-<id>` rồi nạp lại, nên không nhân đôi.
- **Nối Gemini ở đâu, sao không thấy class nào?** Có starter `spring-ai-starter-model-google-genai` trong `pom.xml` thì Spring AI tự tạo bean `ChatModel` và `EmbeddingModel` (auto-config), chỉ cần ghi key, tên model, số chiều trong `application.properties`. Key nằm ở `.env` để không lên GitHub.
- **Hết quota thì sao?** Gói miễn phí giới hạn request mỗi ngày cho từng key. Hết thì Gemini trả 429, chatbot báo "đang quá tải"; đổi key khác trong `.env` rồi chạy lại. `spring.ai.retry.max-attempts=1` để báo lỗi ngay thay vì chờ thử lại nhiều lần.

### Kha: RAG quy tắc tiệm + tool giao nhận, khuyến mãi + trí nhớ chat

Thư mục: `ai/rag/` (`RuleVectorLoader`, `ChatMemoryConfig`), cộng `resources/ai/quy-tac-tiem.md`, tool `ai/tools/DeliveryTools`, `repositories/PromotionRepository`.

| Test (qua `POST /api/chat`) | Mong đợi |
|---|---|
| "Giao hụt 2 lần thì sao?" | trả lời đúng: tiệm không giao nữa, đồ để tại tiệm, khách tự tới lấy (lấy từ đoạn "Giao không thành công") |
| gửi tiếp cùng `sessionId`: "Vậy giao về Phường 3 phí bao nhiêu?" | gọi tool `phiShip` → 20.000 đ/lượt, 2 lượt 40.000 đ; bot hiểu "vậy" nhờ trí nhớ |
| "Có khuyến mãi gì không?" | gọi tool `maKhuyenMai` → "Giặt từ 10 kg giảm 10%" |
| "Ship tới Quận 1 được không?" | Quận 1 tạm ngưng → liệt kê khu vực đang giao |

Trả lời cô:
- **RAG là gì?** Retrieval-Augmented Generation: trước khi hỏi Gemini, tìm trong vector store 4 đoạn gần nghĩa nhất rồi dán vào prompt làm "thông tin tham khảo". Bot trả lời theo tài liệu tiệm, không bịa. `QuestionAnswerAdvisor` làm việc này tự động.
- **Advisor là gì?** Lớp chặn giữa, chạy trước/sau mỗi lần gọi model: `MessageChatMemoryAdvisor` thêm lịch sử chat, `QuestionAnswerAdvisor` thêm tài liệu.
- **Trí nhớ lưu ở đâu?** RAM (`InMemoryChatMemoryRepository`), 20 tin gần nhất mỗi `conversationId`. Tắt app là mất, đủ cho demo; muốn lưu DB thì đổi repository.

### Khôi: chatbot, tool đơn hàng, trang demo

Thư mục: `ai/chat/` (`AiConfig`, `ChatController`, `ChatService`, `ChatRequest`, `ChatResponse`), cộng `pom.xml`, `application.properties`, tool `ai/tools/OrderTools`, `static/ai-demo.html`.

| Test (qua `POST /api/chat`) | Mong đợi |
|---|---|
| "Áo vest của tôi dính mực, giặt hết bao nhiêu, mấy ngày xong?" | gọi `timDichVu` → Giặt ủi vest 120.000 đ + Tẩy đồ 20.000 đ, 3 ngày |
| `customerId: 1` + "Đơn của tôi tới đâu rồi?" | gọi `donCuaToi`, chỉ ra đơn của khách 1 |
| "Đơn số 3 sao rồi?" | gọi `traCuuDon(3)` → đang giặt, 95.000 đ |
| "Hôm nay thời tiết sao?" | từ chối lịch sự (system prompt giới hạn) |

Trả lời cô:
- **Tool calling là gì?** Khai báo hàm Java bằng `@Tool(description=...)`. Gemini đọc mô tả, khi cần số liệu nó yêu cầu gọi hàm, Spring AI chạy hàm, trả kết quả cho Gemini viết câu trả lời. Giá và trạng thái đơn vì thế là số thật trong DB.
- **Sao khách không xem được đơn người khác?** `customerId` do server đặt vào `toolContext`, tool `donCuaToi` đọc từ đó, khách không gửi được id người khác qua câu chat.
- **System prompt?** Trong `AiConfig`, là "luật" cố định gửi kèm mọi câu hỏi: chỉ nói về tiệm, giá phải lấy từ tool, không biết thì nói không biết.

## 4. Kịch bản demo (8–10 phút)

1. Khôi: mở 3 chỗ cấu hình (`pom.xml`, `application.properties`, `AiConfig`). Khánh: chỉ khối Spring AI trong `application.properties` (key lấy từ `.env`, model chat, model embedding 768 chiều).
2. Thanh: trang demo, cả nhóm bấm "Giặt chăn" vài lần → HeidiSQL `SELECT * FROM user_event` → "Xem gợi ý": chăn lên top + câu AI.
3. Khánh: HeidiSQL `SELECT COUNT(*) FROM vector_store` (55 dịch vụ + các đoạn quy tắc), rồi gõ "áo dính mực" → Tẩy đồ; "đồ đi tiệc cưới" → vest, váy cưới.
4. Kha: hỏi "Giao hụt 2 lần thì sao?" rồi "Vậy Phường 3 phí bao nhiêu?".
5. Khôi: "Vest dính mực giá sao?", chọn khách 1 hỏi "Đơn của tôi tới đâu rồi?", rồi "Hôm nay thời tiết sao?".
6. Chốt: console IntelliJ thấy log tool được gọi.

Chuẩn bị: câu hỏi có sẵn trên trang demo, chạy thử ở nhà bằng 4G.

## 5. Mục đích từng trường của `user_event` (cô sẽ hỏi)

| Trường | Để làm gì |
|---|---|
| `event_type` | phân biệt xem / thêm giỏ / đặt, cho điểm khác nhau |
| `service_id` | hành vi rơi vào dịch vụ nào, gợi ý theo dịch vụ |
| `customer_id` (null được) | cá nhân hoá cho khách đã đăng nhập |
| `session_id` | gom hành vi khách chưa đăng nhập |
| `created_at` | chỉ đếm 7 ngày gần nhất, chứng minh theo mùa |
| không có `updated_at` | sự kiện không bao giờ sửa |

## 6. Nếu gặp lỗi

| Lỗi | Sửa |
|---|---|
| App không lên, báo `VECTOR` không hiểu | MariaDB dưới 11.7. Cài MariaDB mới (brew/installer), hoặc tạm đổi sang `SimpleVectorStore`: bỏ dependency `starter-vector-store-mariadb`, thêm bean `SimpleVectorStore.builder(embeddingModel).build()` trong `AiConfig` |
| 401 / API key invalid | chưa có `GEMINI_API_KEY` trong `Back-End/.env`, hoặc key sai |
| 404 model not found | tên model đã đổi; vào https://ai.google.dev/gemini-api/docs/models xem tên hiện tại, sửa 2 dòng model trong properties |
| 429 / chatbot báo "đang quá tải" | key hết quota trong ngày; thay key khác trong `Back-End/.env` rồi chạy lại |
| `dimensions` không khớp | `spring.ai.vectorstore.mariadb.dimensions` phải bằng `embedding.text.options.dimensions` (768). Đổi số thì `DROP TABLE vector_store` rồi chạy lại |
| Bot trả lời tiếng Anh / bịa giá | sửa `SYSTEM_PROMPT` trong `AiConfig`, hạ `temperature` |
| Lần đầu chạy chậm 10–20 giây | đang gọi embedding cho 68 đoạn, bình thường |
