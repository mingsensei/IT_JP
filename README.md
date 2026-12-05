# IT日本語

SPA học tiếng Nhật kỹ thuật theo [lộ trình Java Backend 4 tháng (16 tuần)](public/roadmap.js). Tuần 1 có sáu buổi học và một ngày nghỉ. Tuần 2–16 có mục tiêu, đầu ra và từ khóa tìm video. Hãy xác minh tài nguyên từng tuần trước khi đưa vào bài.

## Mở trên máy

Tại thư mục dự án, chạy:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory public
```

Mở [localhost:4173](http://127.0.0.1:4173). SPA dùng ES modules và chạy qua HTTP.

## Đưa lên Vercel

Đẩy thư mục dự án lên Git, sau đó import repository trong Vercel. Chọn thư mục chứa `vercel.json` làm **Root Directory**. Cấu hình dùng preset **Other**. Vercel phục vụ thư mục `public` và cài driver PostgreSQL cho hàm `api/progress.mjs`. Nếu giao diện Vercel đã có lệnh build riêng, bỏ lệnh đó. Với Vercel CLI đã được đăng nhập, có thể chạy `vercel --prod` từ thư mục dự án.

## Học và lưu tiến độ

- Trang đầu mở buổi tiếp theo của tuần 1. Điểm danh rồi làm lần lượt Hiểu bài, Từ vựng, Thử code, Luyện nói và Tự kiểm tra. Tích checklist ngay trong bước và dùng nút Tiếp theo khi sẵn sàng. Dùng **Lộ trình** để xem các tuần hoặc mở lại một buổi. Mở **Từ vựng** để tra và tự đánh giá toàn bộ từ của tuần 1.
- Điểm danh tạo lịch ôn +1, +3, +7, +14 và +30 ngày. Bộ 7 câu What, Why, How, When, Pros & Cons, Comparison và Example nằm cuối bước Luyện nói của mỗi buổi. Chọn trả lời bằng **Nói** (ghi âm từng câu) hoặc **Viết** (câu viết được lưu cùng tiến độ). Trong **Tiến độ**, **Ôn 7 câu** mở thẳng phần này để ôn rồi đánh dấu từng mốc. Câu hỏi và câu mẫu nằm trong trường `review` của `public/week1.js`.
- Trong **Phỏng vấn**, trả lời từng câu, xem mẫu rồi tự chấm. Với bản ghi, tải xuống trước khi rời câu hỏi để lưu audio. Điểm trôi chảy chỉ dùng khi có bài nói.
- Mở app bằng liên kết riêng một lần để trình duyệt có quyền vào workspace cá nhân. Tiến độ ghi trực tiếp vào Supabase. Audio tải xuống trong phần luyện nói.
- Nội dung lộ trình nằm trong `public/roadmap.js`. Bài giảng, bài tập, từ vựng, test và nguồn đã xác minh của tuần 1 nằm trong `public/week1.js`.

## Chấm câu trả lời bằng AI

Trong bộ 7 câu ôn tập, nút **Chấm bằng AI** gửi câu viết hoặc bản ghi tới `api/grade.mjs`. Hàm này dùng Groq: `whisper-large-v3-turbo` chép lời bản ghi tiếng Nhật, sau đó `openai/gpt-oss-120b` chấm theo các tiêu chí tự chấm, nhận xét bằng tiếng Việt và đưa câu đã sửa. Kết quả được lưu cùng tiến độ.

Đặt `GROQ_API_KEY` trên Vercel và chỉ giữ ở phía máy chủ. Có thể đổi model bằng `GROQ_MODEL` và `GROQ_SPEECH_MODEL`. Hàm chỉ chấm cho trình duyệt đã mở workspace bằng liên kết riêng.

## Cấu hình lưu tiến độ

Chạy `db/progress.sql` bằng quyền quản trị. Đặt mật khẩu cho role `itnihongo_app` và cấu hình `DATABASE_URL` trên Vercel bằng kết nối **Transaction pooler** của Supabase (cổng 6543) với role này. Đặt `DATABASE_CA_CERT` thành nội dung PEM của chứng chỉ CA Supabase. Giữ cả hai biến ở phía máy chủ.

Cấp liên kết riêng bằng cách tạo một mã hex ngẫu nhiên 64 ký tự, sau đó thêm một hàng vào `itnihongo.progress` với `key_hash` là SHA-256 của mã và `snapshot` là `{"version":1,"days":{},"words":{},"reviews":{},"interviews":{}}`. Dùng mã ở cuối liên kết dạng `https://itjp.vercel.app/#mo/<mã>`. Khi mở lần đầu, app thiết lập cookie truy cập. Hàm tiến độ chỉ đọc và cập nhật các hàng đã được cấp.
