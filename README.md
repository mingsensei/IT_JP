# IT日本語

SPA học tiếng Nhật kỹ thuật theo [lộ trình Java Backend 4 tháng (16 tuần)](public/roadmap.js). Tuần 1 có sáu buổi học và một ngày nghỉ. Tuần 2–16 có mục tiêu, đầu ra và từ khóa tìm video. Hãy xác minh tài nguyên từng tuần trước khi đưa vào bài.

## Mở trên máy

Tại thư mục dự án, chạy:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory public
```

Mở [localhost:4173](http://127.0.0.1:4173). SPA dùng ES modules và chạy qua HTTP.

## Đưa lên Vercel

Đẩy thư mục dự án lên Git, sau đó import repository trong Vercel. Chọn thư mục chứa `vercel.json` làm **Root Directory**. Cấu hình dùng preset **Other**, phục vụ thư mục `public` và không cần build hay cài dependency. Nếu giao diện Vercel đã có lệnh build riêng, bỏ lệnh đó. Với Vercel CLI đã được đăng nhập, có thể chạy `vercel --prod` từ thư mục dự án.

## Học và lưu tiến độ

- Trang đầu mở buổi tiếp theo của tuần 1. Điểm danh, mở từng bước theo thứ tự, làm test cuối buổi và ghi lại lỗi cần ôn. Dùng **Lộ trình** để xem các tuần hoặc mở lại một buổi.
- Điểm danh tạo lịch ôn +1, +3, +7, +14 và +30 ngày. Mở **Tiến độ** để luyện lại và đánh dấu từng mốc.
- Trong **Phỏng vấn**, trả lời từng câu, xem mẫu rồi tự chấm. Với bản ghi, tải xuống trước khi rời câu hỏi để lưu audio. Điểm trôi chảy chỉ dùng khi có bài nói.
- Dữ liệu được lưu cục bộ theo từng trình duyệt và tên miền. Dùng **Tiến độ → Xuất bản sao** để chuyển dữ liệu từ localhost sang Vercel hoặc giữa các thiết bị. Tệp JSON không chứa audio.
- Nội dung lộ trình nằm trong `public/roadmap.js`. Bài giảng, bài tập, từ vựng, test và nguồn đã xác minh của tuần 1 nằm trong `public/week1.js`.
