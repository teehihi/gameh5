# Thử nghiệm triệu hồi quái 3D · Hồ Ly Chuông Ngọc

Nhánh thử nghiệm độc lập từ bản Atelier, không thay luật, LP, hiệu ứng thẻ hoặc deck.

- Model GLB thật, tạo từ hình học 3D gốc bằng Blender (24.080 tam giác, 12.440 đỉnh, 13 nhóm vật liệu; ~706 KB). Thân, đuôi, ruff, tai, chân, mắt, vòng đồng và chuông ngọc có thể tích. Màu sơn được tô theo đỉnh và hình dáng dựa trên thẻ minh họa **Hồ Ly Chuông Ngọc**, không lấy mesh/IP bên ngoài. Nguồn tạo: [scripts/modeling/create-summons.py](../scripts/modeling/create-summons.py).
- Khi triệu hồi, thẻ nằm nghiêng trên ô; mô hình nổi lên và xoay nhẹ, bóng đổ xuống lá. Nhãn tên/ATK/DEF vẫn đọc được. Các thẻ không có model tiếp tục dùng giao diện 2D đang có.
- Một WebGL2 canvas trong bàn đấu, render riêng từng ô theo tọa độ DOM, không chặn cảm ứng/chuột hay thay logic. Giới hạn 24fps và DPR 1,35, tự hạ xuống 8fps và chỉ cập nhật lúc cần trên GPU phần mềm/chậm. Giảm chuyển động vẫn cho thấy mô hình tĩnh. WebGL lỗi sẽ dùng hình 2D.
- Tạm dừng → **Mô hình triệu hồi · 3D/2D** để tắt hoặc bật, được lưu theo trình duyệt (các cài đặt từ phiên bản trước vẫn đọc được). Đây là mẫu thử 1 lá, chưa phải 44 mô hình hoặc diễn hoạt xương.

## Xem thử

Chọn bộ Vân Lộc, triệu hồi Hồ Ly Chuông Ngọc lên ô quái. Chơi ngoại tuyến bằng bản HTML độc lập `npm run build`, rồi `node --import tsx scripts/portable.ts`.

- Browser E2E thực hiện đặt quân bài qua thao tác UI, kiểm tra WebGL2/khả năng chọn ô, chuyển 2D/3D, xoay màn hình và bản offline; kiểm tra dự phòng khi vô hiệu WebGL.
- Chromium thử với WebGL2 phần mềm (SwiftShader), không phải iPhone/Android vật lý. Không suy ra FPS thật của điện thoại từ đây.

Nguồn: three.js (MIT), Blender thực thi script tạo model; thông báo giấy phép nằm trong `public/third-party-licenses.txt`.

### Ảnh trong trận đấu thật
![Hồ Ly xuất hiện trên sân, desktop](screenshots/summon-3d-desktop.jpg)
![Hồ Ly trên màn hình cảm ứng ngang 844 × 390](screenshots/summon-3d-landscape.jpg)
