# Bến Giao Triều · Sử ký bốn cõi

Nhánh thử nghiệm tiếp nối Atelier và mẫu triệu hồi 3D. Bốn cõi có một cuộc khủng hoảng riêng, nhưng cùng liên hệ với trận triều làm thay đổi các bến. Mỗi bộ 24 lá, 11 mẫu có một cốt truyện gồm ba chương. Câu chuyện và nguồn gốc nằm trong [realms.ts](../src/engine/realms.ts), độc lập với dữ liệu và logic thẻ.

| Bộ bài | Quê hương | Sử ký | Mối liên hệ với lối chơi |
|---|---|---|---|
| Dệt Trăng | Nguyệt Các | Đêm Đứt Tơ | Miên cần phép để hiện thân; Sổ Tơ và linh vật mang manh mối; Lưới và Nguyệt Thực níu đòn truy đuổi. |
| Vân Lộc | Lâm Cảnh | Cuộc Di Cư Rừng Mây | Hồ Ly tìm các bầy, Công soi lối, Hổ mạnh cùng đàn; Lộc Vương chỉ đến khi có bạn đường, Cội Mây chở che cả bầy. |
| Nhật Vệ | Thành Bình Nhật | Cửa Thành Chưa Khép | Kha không bỏ người chạy nạn; cần Khiên Son giữ thế thủ, Kỵ Thương và Kiếm Ban Mai phản công. |
| Hải Cơ | Hải Xưởng | Khởi Động Mẫu Số Chín | Thợ Máy cứu phụ tùng; Xưởng Nổi và thiết bị hàng sau đánh thức và tăng sức cho Số Chín. |

- Sảnh: chọn bộ rồi mở **Sử ký bộ bài**. Mỗi chương hiển thị đúng các lá liên quan, chạm từng lá để đọc xuất xứ, vai trò và quy tắc.
- Bộ sưu tập, chi tiết lá và thông tin trên sân: cùng một nguồn 44 lore; không thay tranh, ATK/DEF, giới hạn bản sao, deck hoặc hiệu ứng.
- Triệu hồi vẫn xuất phát **từ lá bài**. Mẫu 3D Hồ Ly Chuông Ngọc giữ model Blender và chuyển động hiện có; các lá khác là thẻ 2D. Không có cơ chế dịch chuyển qua cổng hoặc thêm luật theo cõi.

## Sân đấu

Từng bên có năm ô quái và năm ô phép/bẫy, không tính kho bài và khu đã dùng ở hai bệ biên. Chỉ số vị trí 0–4, bắt đầu triều ở giữa (2), tiếp theo 3, 4, 0, 1. Mọi lệnh và máy dùng chung hằng số `LANES` và `SLOTS`. Chỉ một lần gọi thường, gọi đặc biệt vẫn theo điều kiện và chỗ trống. Giữ 4.000 LP, tay đầu năm lá, 90 giây, không tấn công lượt một, sương mở trận và cơ chế chiến đấu. Không giới hạn đích tấn công theo cột.

Bản vẽ [bến đá khắc](../public/ui/realm-table.svg) được tạo từ [script SVG gốc](../scripts/modeling/create-realm-table.py): năm lối đá, rãnh triều trung tâm, bốn ấn cõi và bốn bệ kho/khu đã dùng. Các lá bài trên bàn quay về kiểu hình dọc với nhãn và chỉ số tương phản; model 3D nổi trên chính thẻ nằm nghiêng.

### Thử nghiệm cân bằng

[20.000 trận bot xác định](simulation.md), cùng chính sách máy, 1000 hạt mỗi cặp và hoán đổi bên đi trước: Dệt Trăng 48,1%, Vân Lộc 54,8%, Nhật Vệ 50,4%, Hải Cơ 46,8% khi đấu khác phe; bên đi trước 45,8%. Trung vị 10 lượt đơn. Mỗi ô khác phe có 2.000 trận. Những aura theo số đồng minh hoặc hỗ trợ có thể mạnh hơn khi có năm ô; đây là kết quả máy, **không phải cân bằng với người thật**. Chưa điều chỉnh chỉ số hoặc hiệu ứng.

### Thử nghiệm

56 Vitest, bảo toàn card identity và luật 5+5, các vị trí ngoài cùng, cấm thêm ô thứ sáu, xoay triều đầy năm cột và đủ 44 lore thuộc đúng 12 chương. Chromium chạy thao tác thực, kiểm tra desktop và mobile mô phỏng, không đo FPS thiết bị thật. Một ca hồi quy hiệu ứng phá thẻ (Nhật Vệ đấu Vân Lộc, hạt 700) vượt thời gian chờ 8,5 giây khi máy dựng WebGL trên CPU SwiftShader có hai Hồ Ly; cùng ca đạt khi tắt WebGL và khi chọn chế độ 2D trên cùng trình duyệt SwiftShader. Không thay đổi thời gian kiểm thử, hiệu ứng hoặc luật để bỏ qua lỗi. Người dùng thiết bị chậm có thể chọn 2D trong Tạm dừng; chưa có kết quả đo hiệu năng GPU thiết bị thật.

![Hai bên có đầy năm quái trong trận thật](screenshots/realms-five-desktop.jpg)
![Sử ký Vân Lộc](screenshots/realms-chronicle-desktop.jpg)
