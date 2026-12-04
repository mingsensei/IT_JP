export const weeksPerMonth = 4;

export const phases = [
  'Java nền tảng',
  'Spring Boot và SQL',
  'Dữ liệu và triển khai',
  'Tích hợp và phỏng vấn',
];

export const roadmap = [
  ['Java nền tảng', 'Java, JVM, JDK, kiểu dữ liệu, stack/heap, String', 'Giải thích luồng thực thi Java', 'Java JVM JDK 基本 解説'],
  ['Lập trình hướng đối tượng', 'OOP, SOLID, abstract class, interface, overload/override', 'Giải thích bốn nguyên lý OOP bằng một ví dụ Java', 'Java オブジェクト指向 SOLID'],
  ['Collections và Streams', 'List, Set, HashMap, equals/hashCode, generics, lambda và Stream', 'Chọn cấu trúc dữ liệu rồi giải thích lựa chọn bằng tiếng Nhật', 'Java コレクション List Map Set Stream'],
  ['Ngoại lệ và đa luồng', 'Exception, thread, synchronization và GC cơ bản', 'Viết một bài test cho ngoại lệ rồi giải thích một ví dụ chia sẻ dữ liệu giữa các luồng', 'Java 例外処理 スレッド 同期'],
  ['REST API với Spring Boot', 'HTTP, REST, status code, Maven, MVC, DTO, IoC/DI và validation', 'Tạo một endpoint và giải thích luồng xử lý từ request đến response', 'Spring Boot REST API DI 入門'],
  ['SQL và thiết kế dữ liệu', 'PostgreSQL, khóa, JOIN, GROUP BY, truy vấn con, chuẩn hóa, index, EXPLAIN và phân trang', 'Viết truy vấn, đọc EXPLAIN và giải thích vì sao chọn một index', 'PostgreSQL SQL JOIN インデックス EXPLAIN'],
  ['JPA và Hibernate', 'JDBC, ánh xạ entity, repository, lazy/eager, N+1 và ranh giới giao dịch', 'Đọc SQL sinh ra khi tải một quan hệ và so sánh trước/sau khi sửa N+1', 'Spring Data JPA Hibernate N+1 トランザクション'],
  ['Xác thực và phân quyền', 'Spring Security, JWT, phân quyền theo vai trò, 401/403 và xử lý ngoại lệ', 'Vẽ luồng xác thực và kiểm tra API với người dùng đủ quyền và thiếu quyền', 'Spring Security JWT 認証 認可'],
  ['Giao dịch và đặt bàn đồng thời', 'ACID, isolation, khóa, deadlock và race condition', 'Kiểm tra hai yêu cầu đặt cùng một bàn và giải thích cách bảo vệ dữ liệu', 'トランザクション ACID 排他制御'],
  ['Redis và vòng đời cache', 'Cache-aside, TTL, invalidation, hit/miss', 'Mô phỏng truy cập cache và cập nhật thực đơn', 'Redis キャッシュ 入門'],
  ['Docker và triển khai', 'Dockerfile, Compose, EC2, DNS, HTTPS và Nginx reverse proxy', 'Chạy API và PostgreSQL bằng Compose rồi vẽ đường đi của một request khi triển khai', 'Docker Compose AWS EC2 Nginx 入門'],
  ['Git, kiểm thử và CI/CD', 'Branch, merge, kiểm thử API, GitHub Actions, logs, release và rollback', 'Chạy test trong CI và giải thích cách xác nhận một lần rollback', 'GitHub Actions CI CD テスト ロールバック'],
  ['SSE, WebSocket và webhook', 'Cập nhật realtime từ backend, xác thực webhook, idempotency và rate limiting', 'So sánh SSE với WebSocket và vẽ cách backend xử lý một webhook gửi lặp', 'SSE WebSocket Webhook 仕組み'],
  ['Giới thiệu và kể về thực tập', 'Tự giới thiệu, động lực, FPT, Intra-mart, đặc tả và báo cáo công việc', 'Giới thiệu 90 giây và kể về kỳ thực tập trong 2–3 phút bằng tiếng Nhật', 'ITエンジニア 新卒 面接 自己紹介 報連相'],
  ['Trình bày backend của dự án', 'Kiến trúc Riverside, đặt bàn, cache, kiểm thử, đánh đổi và RAG nếu phù hợp với phần thực tế đã làm', 'Trình bày kiến trúc trong 5 phút và trả lời hai câu hỏi đào sâu', 'システム設計 説明 エンジニア 面接'],
  ['Phỏng vấn thử và củng cố', 'Phỏng vấn tiếng Nhật, câu hỏi tiếp nối và ôn các chủ đề còn yếu', 'Phỏng vấn thử 30–45 phút và chọn hai điểm cần ôn lại', 'ITエンジニア ビジネス日本語 模擬面接'],
];
