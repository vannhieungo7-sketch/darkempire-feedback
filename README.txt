DARK EMPIRE - WEBSITE GÓP Ý + TRANG QUẢN TRỊ

CẤU TRÚC
- server.js: Backend API
- package.json: cấu hình Node.js
- public/index.html: trang gửi góp ý
- public/admin.html: trang quản trị tại /admin

CẦN CÓ
- GitHub repository
- Render Web Service
- PostgreSQL database (ví dụ tạo PostgreSQL trên Render hoặc nhà cung cấp PostgreSQL khác)

BIẾN MÔI TRƯỜNG CẦN ĐẶT TRÊN RENDER
- DATABASE_URL: Internal Database URL nếu PostgreSQL được tạo cùng Render; hoặc connection string do nhà cung cấp DB cấp.
- ADMIN_PASSWORD: tự đặt mật khẩu quản trị trong phần Environment của Render. Không ghi mật khẩu vào HTML, GitHub hoặc gửi cho người khác.
- SESSION_SECRET: chuỗi ngẫu nhiên dài, tự tạo và giữ bí mật.

CẤU HÌNH RENDER WEB SERVICE
- Runtime: Node
- Build Command: npm install
- Start Command: npm start
- Root Directory: để trống nếu server.js nằm ở thư mục gốc.

QUAN TRỌNG
- Không tải thư mục node_modules lên GitHub.
- Không đưa DATABASE_URL, ADMIN_PASSWORD hoặc SESSION_SECRET lên GitHub.
- Dùng HTTPS của Render.
- Gói miễn phí có thể ngủ và cơ sở dữ liệu miễn phí có giới hạn/thời hạn; hãy kiểm tra điều khoản hiện tại của nhà cung cấp.
- Trang gửi góp ý và trang admin dùng chung domain của Backend. Nếu dùng website frontend ở domain khác, cần cấu hình CORS trước.
- Đây là mã nguồn mẫu; trước khi mở công khai nên bổ sung CAPTCHA/chống spam và sao lưu dữ liệu định kỳ.
