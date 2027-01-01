# Living Duel — tín hiệu chiến đấu và mô hình sống

## Phạm vi

Checkpoint tách từ `feat/tidebound-manga` (`45ec4be`), không đổi dữ liệu 44 lá, bốn bộ, lore, art atlas hoặc rule engine. Hai mô hình thật đã có được nâng thành các GLB có chín cụm khớp riêng mỗi con. Đây là rig theo cụm (segmented joints), không phải skeletal skinning hoàn chỉnh; các quái khác vẫn dùng lá minh họa 2D. Mô hình là tài sản gốc tạo bằng Blender; script và toàn bộ đường cong animation nằm trong repo.

- Hồ Ly: thân thở, đuôi vẫy, hai tai giật nhẹ độc lập, bốn chân lấy đà/duỗi, chuông lắc.
- Càng Đồng: cụm thân, hai chân bên, hai cánh tay càng và bốn ngón càng cử động riêng.
- Triệu hồi: nếp gập và nét mực ngắn mở từ lá bài, không tạo cổng không gian che HUD. Tấn công có dự bị, chuyển động lao về mục tiêu thật, chạm đích, lùi về; quân bị phá hủy phản ứng trước khi rời sân. Những lá chưa có mô hình dùng hiệu ứng 2D cùng luật.
- 27 âm thanh ngắn gốc, tổng hợp PCM 22,05 kHz qua Web Audio, không có nhạc nền hoặc bản thu bên thứ ba. Các phe có chất âm riêng. Tín hiệu tiếp xúc do renderer phát ra; nếu WebGL chậm hoặc rơi ngữ cảnh, timeout ngắn bảo đảm không kẹt âm thanh. Âm thanh trừ LP/phá hủy lấy trực tiếp từ sự kiện rule engine, không suy đoán từ animation.
- Phép/bẫy có biểu tượng âm thanh/nét mực riêng, bẫy hủy đòn không phát tiếng va chạm thông thường. Nút âm thanh tắt cả tín hiệu đang đợi.
- Một canvas dùng chung. Khớp idle nhẹ 10 Hz trên GPU phù hợp; chế độ tiết kiệm khung hình 4 Hz cho khoảng ngắn mỗi 4,2 giây khi dùng trình dựng hình phần mềm hoặc nhiều quái. Chế độ giảm chuyển động không diễn idle. Có thể tắt 3D, giữ nguyên đấu bài.

## Kiểm tra

```sh
npm ci
npm run check
npm run portable
npx playwright install chromium
npx playwright test e2e/living-duel.spec.ts
```

Ca thực tế seed 33: Vân Lộc đánh Hải Cơ, Hồ Ly gọi đặc biệt vào ô 0, tấn công Càng Đồng ở ô 3; Càng bị loại, địch còn 3950 LP. Ca seed 194: bẫy Xoáy Neo hủy đòn; có âm chặn nhưng không có âm va chạm thường hoặc trừ LP. Ca tắt âm thanh và WebGL không khả dụng xác minh luật không đổi. Các script quay hình có thể chạy thêm `CAPTURE=1 LIVING_VIDEO=1 CAPTURE_DIR=/path/to/output` trên project desktop; ảnh lấy trực tiếp từ gameplay và audio timeline ghi các cue thực tế. Có thể dựng PCM bằng `renderSoundTimeline` từ các cue, không phải ghi âm micro/trình duyệt.

62 Vitest và sáu kịch bản Chromium (ba kịch bản trên desktop, ba trên cảm ứng ngang 844×390) đã đạt; TypeScript, ESLint, kiểm tra dữ liệu và build/HTML độc lập đã đạt. Không đo FPS trên điện thoại thật hay kiểm thử âm thanh từ lần chạm đầu/khôi phục nền của iPhone Safari. Không tuyên bố toàn bộ 44 lá có mô hình động.
