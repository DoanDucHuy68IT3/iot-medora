# Medora AI - Angular 21 (thư mục src)
Copy thư mục `src/` này đè vào project tạo bằng `ng new medora --style=css` (standalone, không SSR).
- Đổi `API_URL` trong `src/app/core/api.config.ts` (mặc định http://localhost:8080).
- Spring Boot cần bật CORS cho http://localhost:4200.
- Ảnh detect-person: model đọc `imageUrl | imagePath | image` (chỉnh trong `models/log.model.ts` nếu backend dùng tên khác).
- Auth: đọc `id|userId`, `name`, `email`, `token|accessToken` từ response /api/login.
