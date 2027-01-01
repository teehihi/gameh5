# Nhịp giao đấu trên Bến Giao Triều

Người chơi cần đọc được ba điều ngay cả trên điện thoại 568 × 320. Ai ra tay? Đòn chạm ai? Điều gì thay đổi? Mỗi nhịp chỉ đưa một trong ba điểm đó lên trước. Không di chuyển camera hay vùng bấm để tạo cảm giác lực.

## Tư liệu đã đối chiếu

- **Duel Links** — Trong [loạt ảnh Tutorial và Duel Quiz của Konami](https://www.konami.com/yugioh/duel_links/en/guide/), lúc có thể đáp bằng bẫy, nguồn tấn công vẫn nằm trên bàn, còn lá đáp và hành động được đẩy ra tiền cảnh. Lúc chọn tư thế, lá và chỉ số đi cùng nhau. Đây là nhận xét từ ảnh, không đo thời gian từ ảnh tĩnh. Với bẫy tự lật của game này, chỉ cần cho thấy lá nào can thiệp và hậu quả của nó. Thêm một bước xác nhận sẽ đổi cách chơi.
- **Master Duel** — [Đội ngũ phát triển giải thích về góc máy và ánh sáng](https://unity3d.jp/game/konami-yugioh-masterduel/) trong cuộc phỏng vấn với Unity Nhật. Máy quay cố định giữ cảm giác nhìn xuống vật thể trên bàn. [Konami mô tả tuỳ chọn tắt cảnh triệu hồi và hiệu ứng](https://ja-support1.konami.com/hc/ja/articles/4415136335641). Tại Bến, sức nặng đến từ việc quái khuỵu xuống, lấy đà rồi đổi vận tốc đột ngột. Bóng tiếp xúc trên lá neo quái vào sân. Chỉ phần trình diễn được phép biến mất.
- **Shadowverse** — [Cygames, ghi chú CEDEC 2017](https://tech.cygames.co.jp/archives/3041/) đặt ngân sách cho **hiệu ứng** tấn công trong nửa giây, triệu hồi huyền thoại khoảng một đến hai giây. Đây là giới hạn sản xuất của bản gốc. Đối chiếu thêm [đoạn đấu lặp của Worlds Beyond](https://shadowverse-wb.com/en/system/cardbattle/battle/) dài 7,5 giây, 450 hình. Lấy mẫu cách 0,1 giây cho thấy khoảng 4,3–5,1 giây dành cho đường ngắm, khoảng 5,3 giây là chạm và hiện số ở đích, 5,8 giây có phản hồi thứ hai, khoảng 6,2 giây mới báo loại quân. Đường ngắm, trúng đòn và rời sân là ba thông tin riêng biệt. Thời gian chọn bằng tay trong clip không phải độ trễ cần thêm vào game.
- **Hearthstone** — [Hadidjah Chamberlin, The Art Behind THE SCIENCE](https://hearthstone.blizzard.com/en-us/news/22552047/developer-insights-the-art-behind-the-science) cho thấy vai trò của hình, vật liệu và màu trong nhận diện phe. Trong GIF SuperCollider, đọc ở 3 mẫu/giây, hướng đánh có trước chuyển động, quân thứ hai bị đẩy sau cú chạm đầu, số sát thương còn đọc được khi quân đã vỡ. Trong GIF Kangor's Endless Army, các bộ phận ráp vào vị trí lệch nhịp, từng quân có dáng dừng rõ. Có thể tạo lực bằng tư thế và phản lực. Hạt sáng chỉ hỗ trợ đường đi. GIF đã biên tập nên không dùng làm chuẩn tốc độ thực.
- **Legends of Runeterra** — [Bản 7.6](https://playruneterra.com/en-sg/news/game-updates/7-6-patch-notes/) ghi nhận tốc độ hoạt ảnh có thể tạo lợi thế về quỹ thời gian. Ở đây engine và đồng hồ giữ quyền xử lý. Không cho callback kết thúc hoạt ảnh quyết định lúc nhận input, bốc lá, trừ LP hay chuyển lượt.

## Kịch bản riêng cho Giao Triều

Bảng này là mục tiêu dàn cảnh. Mốc thời gian dành cho game này tính từ lúc nhận sự kiện, có thể rút ngắn khi hành động kế đến sớm. Tốc độ máy nhanh có thể chỉ cách nhau 420 ms trong pha chuẩn bị, 500 ms trong pha đánh.

| Sự kiện | Cần nhìn thấy | Nhịp dự kiến |
| --- | --- | --- |
| Triệu hồi | Lá đáp xuống, mực in thành khối nhô ngay từ mặt lá, bóng giữ chân. Quái có khớp mở dần đến tư thế nghỉ. | Đọc được vị trí ngay. Dáng chính trong 350–500 ms, dư âm dưới 1 giây. |
| Đánh thường | Co trước khi phóng, đi dọc đúng đoạn nối hai ô, dừng rất ngắn đúng điểm va, trở lại có quán tính. | Khoảng 1/4 lấy đà, 1/4 lao, một nhịp giữ rồi thu về trong nửa sau. |
| Phép | Thấy lá phép, sau đó dấu hiệu tại đúng ô nhận thay đổi. Hiệu ứng duy trì giữ chính lá ở hàng sau. | Đọc đích trong 300 ms. Tránh phủ toàn màn hình trong lượt. |
| Thủ | Tách động tác đỡ khỏi dấu trúng. Sống sót giữ nguyên khối, phá thủ mới tách mảnh. | Đỡ đúng lúc va chạm. Không hiện sát thương LP suy đoán từ ATK. |
| Bẫy | Lật từ đúng vị trí úp. Nếu ngăn đòn, giữ phản ứng ở điểm chặn và cho quái quay về. | Ưu tiên tên lá và chặn đòn trước các dấu phụ. |
| Phá hủy | Giữ hình cũ ngắn tới lúc chạm, mảnh vỡ có hướng và rơi khỏi đúng ô. | Vỡ sau chạm, tan trong khoảng 1/3 giây. |
| LP | Số có dấu neo ở thanh LP của đúng người. Tách khỏi động tác của quái. | Số cuối đúng ngay. Dấu thay đổi còn đọc được sau khi va chạm tan. |
| Cột Triều | Giữ nhãn hiện tại và dấu cột kế tiếp khi chọn mục tiêu. | Chỉ nhấn khi đổi cột. Không chạy ánh sáng liên tục dọc bàn. |

Chất liệu theo truyện gồm đường tơ và nếp giấy của Dệt Trăng, lông và lá thuốc của Vân Lộc, tia đồng nóng của Nhật Vệ, van và dòng nước của Hải Cơ. Một phe có thể dùng nhiều cách ra đòn. Hình dáng của chính quái quyết định cách chuyển động.

## Điều kiện xem lại

- Theo dõi chuyển động theo thời gian thực đã trôi, tránh cộng một khoảng cố định sau mỗi hình. Một nhịp chậm không được kéo dài lượt.
- Đo vị trí ô và thanh LP từ bố cục đang hiển thị. Kiểm tra cả chéo sân, đòn trực diện, mục tiêu biến mất, ngắt nhịp bằng nước tiếp theo, xoay máy.
- Đối chiếu giảm chuyển động, bỏ qua, mất WebGL và bản HTML ngoại tuyến với cùng nước đi. Tranh, chỉ số, thao tác và nhật ký phải đủ để hiểu ván đấu.
- Tách kết quả của Chromium dựng hình phần mềm khỏi phép đo trên thiết bị thật. Tần số của tệp ghi hình không phải số khung hình mà điện thoại dựng được.

Không đưa hình, video, âm thanh hay mã của các trò tham khảo vào bản phát hành.
