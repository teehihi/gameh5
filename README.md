# Game H5 · Đấu bài chiến thuật 1v1

Prototype web tiếng Việt, tên thương mại đang để mở. Bốn phe tranh quyền dẫn đường cho đoàn thuyền giữa một quần đảo trôi. Cột Triều dịch chuyển mỗi lượt, tăng 200 ATK và DEF cho cả hai phe ở vị trí sáng.

## Dữ liệu

Với Node.js 22.16+ hoặc 24 LTS, chạy `npm ci` rồi `npm run validate`. Có 44 mẫu lá và 4 bộ khởi đầu, mỗi bộ 24 lá. Schema Zod trong `src/engine/catalog.ts` kiểm tra dữ liệu khi nạp. Chạy `npm run validate -- --export` để cập nhật bản JSON Schema trong `docs`.

## Tiến độ

- [x] Dữ liệu thẻ, bộ khởi đầu, hình minh họa và kiểm tra schema
- [x] Luật thuần TypeScript, đối thủ máy, kiểm thử và cân bằng
- [x] Sàn đấu, bộ sưu tập, xây bài, hướng dẫn, PWA
- [ ] Kiểm thử trình duyệt, tài liệu thiết kế, ảnh desktop và mobile

## Chơi thử

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite hiện trong terminal. Chọn bộ, vào trận và chạm lá có viền sáng. Chọn tư thế rồi chọn ô, hoặc kéo trực tiếp lên sân. Dùng Hướng dẫn để xem các bước. Từ lượt 2, chọn Chiến đấu rồi chọn quái tấn công và mục tiêu. Khi sân địch trống ở lượt 2, chỉ quái tại Cột Triều đánh trực tiếp được. Từ lượt 3, mọi quái thế công đều có thể đánh trực tiếp nếu sân địch trống.

Chạy `npm run check` để kiểm tra dữ liệu, luật, lint, TypeScript và build. Cài Chromium lần đầu bằng `npx playwright install chromium` trước khi chạy `npm run test:e2e`. Dùng `npm run preview` sau build để thử bản production có bộ nhớ đệm ngoại tuyến.

Đọc [kết quả mô phỏng](docs/simulation.md) và [giấy phép thành phần](public/third-party-licenses.txt).
