# Thử nghiệm giao chiến 3D — Bến Giao Triều
Nhánh riêng `feat/tidebound-clash`, dựa trên `feat/tidebound-realms`. Không thay đổi luật, dữ liệu thẻ, chỉ số, năm ô, lore hoặc AI.

## Hai tranh, hai mô hình
- Hai hình minh họa manga đã được chủ dự án xem thử: **Hồ Ly Chuông Ngọc** và **Miên Dệt Nguyệt**. Hai phần ảnh được tách từ mẫu gốc được duyệt. Chưa thay 42 hình còn lại.
- Hồ Ly dùng GLB từ Blender tạo sẵn, chuyển sắc thành cel/ink mờ. **Càng Kẹp Đồng** là GLB mới, tự dựng hình khối theo con cua cơ khí nguyên bản: thân giáp đồng, càng mở thật, khớp chân và mắt thấu kính xanh. Nguồn [generator](../scripts/modeling/create-cang.py).
- Hai model là mesh 3D có thể tích, không phải ảnh nổi phẳng. Mới dùng diễn hoạt biến đổi nhóm mesh có trọng lượng (lấy đà, lao, nghiêng, phản chấn), chưa phải animation rig/xương chi tiết.
- Khi người chơi chọn đích, model di chuyển trên tọa độ thật của sân; đòn bị bẫy chặn dừng sớm. Model bị phá vẫn hiện trên sân tới lúc va chạm rồi co/dissolve; mảnh thẻ và dấu vuốt xuất hiện tại đúng ô. Quái sống sót trở lại vị trí. Hiệu ứng phép/vũ khí xa có vệt đạn khác, và thẻ chưa có model vẫn dùng 2D.
- Luật xử lý ngay. Không có timer trong renderer áp dụng sát thương lại. Dấu LP và mảnh thẻ trễ theo điểm va chạm, còn số LP thật đúng ngay khi engine trả về.

## Khả năng chạy trên máy yếu
Một canvas WebGL2 duy nhất, chỉ vẽ khi thay đổi vị trí, trạng thái hoặc diễn hoạt, không quay loop liên tục. GPU phần mềm giảm tần số/tỉ lệ vẽ; trong lượt máy giữ thẻ 2D để tránh khóa luồng chính, rồi hiện model khi tới lượt người chơi. Khi không hỗ trợ WebGL2, hình 2D vẫn đủ chức năng. Tạm dừng → Mô hình triệu hồi · 3D/2D. Giảm chuyển động dùng mô hình tĩnh. Chưa đo hiệu năng máy điện thoại thật.

## Thử trận
Vào Vân Lộc đấu Hải Cơ. Triệu hồi Hồ Ly từ lá bài rồi chọn đánh Càng Kẹp Đồng. Video kiểm thử là trận thực với tay bài xác định được bằng seed 33, vào lượt 3, Hồ Ly đánh chéo từ ô 1 sang ô 4; Càng Kẹp Đồng bị phá, Hải Cơ mất 50 LP còn 3950. Đó là kết quả luật thật, không phải đoạn cinematic dựng sẵn.

Tùy chọn HTML chơi độc lập: `npm run build`, `node --import tsx scripts/portable.ts`, rồi mở `dist/gameh5-offline.html`. Bản ZIP nén lại cho nhẹ, giải nén trên máy tính trước khi mở.

## Kết quả kiểm chứng
- 58 Vitest, gồm hai ca đường cong lấy đà/chạm/thu về; ESLint, TypeScript, Vite và HTML độc lập đạt.
- 4 ca Playwright thực tế đạt trên Chromium desktop và cảm ứng ngang 844×390: mẫu 3D động tác chéo ba ô, 2 model xuất hiện, phản ứng/phá hủy, LP 3950 khớp engine; cùng đòn trong 2D khi không có WebGL. Dùng SwiftShader, không phải iPhone vật lý. Trước tối ưu, desktop renderer CPU có lúc chậm chờ lượt máy; sau trì hoãn khởi tạo và vẽ theo nhu cầu, ca đích đạt cả hai viewport. Không suy ra FPS phần cứng.
- Clip 7 giây là các frame của trò chơi thật, lấy mẫu đồng hồ mô phỏng 70–100ms rồi xuất video 25fps; phần animation CSS được đồng bộ để không chạy trước/sau khi browser tạm dừng lúc ghi frame. Không dùng nhạc hay thay đổi kết quả trận.
- Bộ luật và dữ liệu gốc không sửa. Chưa đánh giá bộ 3D lớn hơn hai model, chưa chạy toàn bộ browser suite của các trình duyệt khác.
