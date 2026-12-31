# Game H5 · Đấu bài chiến thuật 1v1

Prototype web tiếng Việt, tên thương mại đang để mở. Bốn phe tranh quyền dẫn đường cho đoàn thuyền giữa một quần đảo trôi. Cột Triều dịch chuyển mỗi lượt, tăng 200 ATK và DEF cho cả hai phe ở vị trí sáng.

## Dữ liệu

Với Node.js 22.16+ hoặc 24 LTS, chạy `npm ci` rồi `npm run validate`. Có 44 mẫu lá và 4 bộ khởi đầu, mỗi bộ 24 lá. Schema Zod trong `src/engine/catalog.ts` kiểm tra dữ liệu khi nạp. Chạy `npm run validate -- --export` để cập nhật bản JSON Schema trong `docs`.

## Tiến độ

- [x] Dữ liệu thẻ, bộ khởi đầu, hình minh họa và kiểm tra schema
- [ ] Luật thuần TypeScript, đối thủ máy, kiểm thử và cân bằng
- [ ] Sàn đấu, bộ sưu tập, xây bài, hướng dẫn, PWA
- [ ] Kiểm thử trình duyệt, tài liệu thiết kế, ảnh desktop và mobile
