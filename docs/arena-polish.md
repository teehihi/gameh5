# Atelier · hoàn thiện bàn đấu ngày 01/01/2027

Mục tiêu: biến phong cách tranh khắc màu của 44 mẫu thẻ thành mặt bàn chơi có bản sắc, dễ đọc trên điện thoại. Tiếp tục từ checkpoint [de35af7](https://github.com/teehihi/gameh5/tree/de35af73796bc89383668337e2699e210c8692ec); toàn bộ thay đổi nằm ở nhánh riêng `feat/tidebound-atelier`.

![Trận Nhật Vệ – Vân Lộc ở lượt 5](screenshots/battle.jpg)

## Thay đổi nhìn thấy trong game

- Một mặt bàn gỗ khắc đồng với thảm xanh sẫm, đường chỉ, la bàn và bóng đổ có chiều sâu. Kích thước bàn chiếm khoảng 58% chiều ngang ở 1440 × 900 và 59% ở 844 × 390, so với khoảng 45% trước đó.
- Mỗi quái trên sân có tranh gần vuông không bị cắt quá sâu, tên trên giấy sáng và hai chỉ số công/thủ xếp dọc. Huy hiệu tư thế, phe, độ hiếm và trạng thái đã đánh dùng chung hệ nhận diện của thẻ cầm tay. Giữ nguyên 44 hình minh họa, bộ bài, nội dung thẻ và màu phe.
- Bài trên tay đối thủ hiển thị một cụm bài úp nhỏ có số lá thật; không xuất hiện nửa lá bị cắt trên mép. Tay bài người chơi có khoảng hở an toàn dưới khung nhìn. Các điều khiển vẫn thao tác được qua chuột, kéo cảm ứng và chạm.
- Khi chọn tấn công, nguồn có nhãn **Ra đòn**, đích viền đỏ kèm dự báo, Cột Triều giữ +200/kế tiếp nhưng giảm độ nổi. Dự báo không che tên và chỉ số.
- Các hoạt cảnh khác biệt: triệu hồi đặt bài và in con dấu, phép xuất hiện bằng thẻ, bẫy lật hai mặt, đòn đánh bằng nhát mực, bài bị phá tách mảnh, số LP thay đổi trên ô riêng. Bẫy không bị cắt khỏi viewport; LP không che chỉ số hay các mục trong lịch sử. Chuyển động không chặn thực thi luật. Có chế độ giảm chuyển động.

| Màn hình | Ảnh từ bản production |
|---|---|
| Sảnh | [Desktop](screenshots/lobby.jpg) · [Ngang](screenshots/lobby-mobile.jpg) |
| Bàn đấu | [Desktop](screenshots/battle.jpg) · [Ngang](screenshots/battle-mobile.jpg) |
| Đích tấn công | [Desktop](screenshots/target.jpg) · [Ngang](screenshots/target-mobile.jpg) |
| Nguồn chỉ số | [Desktop](screenshots/stats.jpg) · [Ngang](screenshots/stats-mobile.jpg) |
| Bộ bài | [Sưu tập](screenshots/collection.jpg) · [Chi tiết](screenshots/detail.jpg) · [Xây bộ](screenshots/builder.jpg) |

## Kiểm chứng

Đã xem trực tiếp ảnh chụp gameplay ở các viewport 1440 × 900, 932 × 430, 844 × 390, 667 × 375, 568 × 320, 390 × 844 và 320 × 568. Kịch bản chơi từ sảnh tới lượt 5, quay màn hình trong khi chọn đích và thực thi đòn đánh ở viewport nhỏ nhất. Các ca mới còn kiểm tra vị trí bẫy lật, điểm neo đòn/bài vỡ, cập nhật LP đúng và lịch sử không bị ảnh hưởng.

- ESLint, kiểm tra dữ liệu 44 mẫu (4 bộ 24 lá), TypeScript, Vite build: đạt.
- Vitest: 55/55.
- Chromium desktop + cảm ứng ngang: 34 ca Playwright đạt, 2 ca bỏ qua có điều kiện (chuột/cảm ứng). Gồm 2 ca chụp, 2 ca layout 7 kích thước, 4 ca kiểm tra hoạt cảnh và toàn bộ ca gameplay trước.
- PWA ngoại tuyến, cùng bản HTML một tệp: 4.324.593 byte; có thể chơi hết ván không yêu cầu mạng.
- Rule engine, các tham số cân bằng, JSON thẻ và bộ bài không thay đổi. Không suy ra cân bằng với người thật từ các ca thử.

Chưa chạy lại Firefox, WebKit hay thử trên iPhone/Android thật trong đợt này. Chưa đo FPS trên máy yếu. Bản chơi thử vẫn là đấu máy offline; chưa có mạng PvP hoặc cửa hàng. Phần ảnh chụp và gói HTML được tạo từ bản production, không phải mockup.

Các phép thử thêm: [layout](../e2e/arena-layout.spec.ts) · [hoạt cảnh](../e2e/arena-motion.spec.ts) · [gameplay](../e2e/game.spec.ts).
