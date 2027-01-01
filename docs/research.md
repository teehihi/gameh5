# Nghiên cứu đối thủ và định vị

> Nghiên cứu lịch sử trước lần mở rộng 5+5. Luật hiện tại ở [game-design.md](game-design.md) và [realms-and-five-lanes.md](realms-and-five-lanes.md).

> Tài liệu nghiên cứu lịch sử của bản thử Atelier (3+2). Bến Giao Triều đã mở rộng sang 5+5; xem [sân và luật hiện tại](realms-and-five-lanes.md).

**Câu hỏi thiết kế.** Làm sao giữ được cảm giác lật thế trận bằng đúng một lá bẫy, khi người chơi chỉ có hai ngón cái và vài phút rảnh? Bản thử đưa ra hai lựa chọn dễ nhìn thấy trên sân. Bạn chọn vị trí quái cho lượt hiện tại hoặc lượt tới. Bạn dành một trong hai ô hàng sau cho sức mạnh công khai hoặc một lần phản ứng bí mật.

Đối tượng thử đầu tiên là người đã biết công, thủ và thích tự chọn mục tiêu, cùng người mới cần chơi được mà chưa phải tự dựng bộ. Mục tiêu thử với người thật là 5–9 phút một ván trên điện thoại ngang. Đây là giả thuyết sản phẩm. Chưa đo thời lượng người chơi, quy mô thị trường hay tỉ lệ quay lại.

## Đối chiếu hệ thống

Các nguồn được tra cứu ngày 31/12/2026 UTC. Tách luật giấy, tài liệu hướng dẫn và phiên bản số để tránh gán thông số của một chế độ cho mọi chế độ khác. Phần ứng dụng là nhận định thiết kế của dự án.

| Hệ thống | Quan sát có nguồn | Quyết định cho bản thử |
|---|---|---|
| Yu-Gi-Oh! TCG | Luật v10 quy định bộ chính 40–60 lá, thường tối đa ba bản. Quái, phép, bẫy có vai trò riêng. Chiến đấu chia bước và hiệu ứng có thể được đáp lại thành chuỗi. [Luật v10, phần 1, 3 và 4](https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf) | Giữ cơ hội phản công nhờ bẫy. Giảm số lần phải hỏi bằng cách ghi điều kiện trên lá, tự chọn một bẫy ưu tiên và chốt hai chỉ số một lần. Bỏ bộ phụ và pha chuẩn bị thứ hai để quyết định vào chiến đấu có trọng lượng. |
| Duel Links | Hướng dẫn tương tác dạy điều khiển, có công cụ chỉnh bộ và dựng bộ tự động. Konami mô tả luật Speed Duel giấy là gần với bản số. [Hướng dẫn Duel Links](https://www.konami.com/yugioh/duel_links/en/guide/), [FAQ của Konami](https://eu-support.konami.com/hc/en-gb/articles/9698452105751-Yu-Gi-Oh-TCG-Speed-Dueling) | Người mới chọn một trong bốn bộ đã ráp, xem ba lá phối hợp rồi vào trận. Hướng dẫn mở theo nhu cầu. Thông tin đi cùng lựa chọn hiện tại, kể cả khi lá chưa dùng được. |
| Speed Duel bản giấy | 4.000 LP, tay đầu bốn lá, bộ chính 20–30 lá, ba ô quái và ba ô phép/bẫy. [Tóm tắt luật](https://www.yugioh-card.com/eu/play/speed-duel-tutorials/speed-duel-tutorial-part-1/), [Sơ đồ sân](https://www.yugioh-card.com/eu/play/speed-duel-beginners-guide/) | Dùng tay đầu năm lá theo luật dự án. Ba ô quái cho phép một tuyến công, một quân thủ và một quân hỗ trợ. Hai ô sau tạo đánh đổi giữa phép duy trì và bẫy. Bỏ kỹ năng nhân vật đặc quyền. |
| Hearthstone | Hướng dẫn của đội thiết kế phân tích chi phí mana, đổi tay đầu, vai trò của quân sớm, tương tác giữa các lá và cân đối quân với phép. [Mike Donais về lượt mở đầu](https://hearthstone.blizzard.com/en-us/news/14397231), [Hướng dẫn xây bộ của Blizzard](https://hearthstone.blizzard.com/en-us/news/11347306) | Ở đây tài nguyên đầu lượt là lượt gọi thường, vị trí trống và số lá trong tay. Kiểm tra xác suất có quái gọi thường trước khi tăng sức mạnh chủ lực. Chưa cần đổi tay đầu hoặc thêm mana. |
| Shadowverse | Hướng dẫn gốc mô tả việc dùng điểm tiến hóa cho quân. Tài liệu cũ có thể chuyển sang trang bảo trì. [Getting Started with Shadowverse](https://shadowverse.com/articles/detail.php?id=post-149) | Một khoảnh khắc nâng sức mạnh dễ dự đoán có thể tạo nhịp phản công. Thử cho cả hai bên nhìn thấy ô sắp sáng thay vì thêm nút kích hoạt hay tiến hóa từng lá. |
| Shadowverse: Worlds Beyond | Bộ chuẩn có 40 lá theo lớp và lá trung lập. Có quân, phép và bùa. Tài nguyên mỗi lượt tăng dần, người đi sau có điểm thưởng dùng một lần và được tiến hóa sớm hơn. [Bộ bài và loại lá](https://shadowverse-wb.com/en/system/cardbattle/deck/), [Bố cục và nhịp lượt](https://shadowverse-wb.com/en/system/cardbattle/battle/) | Khởi đầu bằng bốn phe thuần để dễ tìm nguyên nhân khi có cặp đấu lệch. Đo riêng chênh lệch đi trước, vì bên đi sau của dự án đã được rút và tấn công trước. |
| MARVEL SNAP | Bộ 12 lá, tranh ba địa điểm, giữ hai nơi sau sáu lượt là đường thắng chính. [Giới thiệu trên Steam](https://store.steampowered.com/app/1997040/MARVEL_SNAP/) | Lấy bài học về giá trị của vị trí. Mỗi bên vẫn tự chọn đòn và mục tiêu trên toàn sân, thắng bằng LP. Chỉ có một quy tắc vị trí chung để người chơi không phải đọc ba hiệu ứng địa hình. |

## Chọn cơ chế đặc trưng

| Phương án | Người chơi tính điều gì | Chi phí học và rủi ro |
|---|---|---|
| **Cột Triều**, đã triển khai | Lấy +200 ATK/DEF bây giờ hay dành ô sáng kế tiếp cho quân thủ? Có nên đánh quân hỗ trợ trước để giảm chỉ số mục tiêu thứ hai? | Một mức cộng, một đường đi có thể nhìn trước. Cần báo rõ số trên sân đã cộng. |
| Dòng chảy đổi chỗ | Giữ ô trống để dời một quân sau khi kết lượt. | Thêm thời điểm di chuyển, chọn đích và giải quyết ô bị chiếm. Trên máy nhỏ dễ nhầm quân nào vừa đánh. |
| Chuông cộng hưởng | Dành một ô hàng sau để hoàn thành cặp biểu tượng mở thưởng. | Cần tra cặp hợp lệ, học thêm biểu tượng và cân bằng tổ hợp. Dễ giảm lựa chọn khi xây bộ. |

Cột Triều giải quyết được một tình huống cụ thể. Kỵ Thương 1.350 ATK không hạ được một quái công 1.450 ATK. Nếu vào đúng cột sáng và đối thủ đứng ngoài, Kỵ Thương lên 1.550, phá quái và gây 100 LP. Nếu cả hai cùng đứng trong cột sáng, hiệu số giữ nguyên. Chính việc chọn vị trí từ trước, để lại ô trống và đoán mục tiêu kế tiếp tạo khác biệt. [Luật và ngoại lệ mở trận](game-design.md)

## Kiểm chứng bằng bản chơi

- **Khả năng bắt đầu.** Xác suất không có quái gọi thường trong năm lá là 3,0% với Dệt Trăng và 1,9% với ba phe còn lại. Một số tay này vẫn có phép rút hoặc điều kiện gọi đặc biệt. Cần hỏi người mới họ hiểu vì sao lá chủ lực chưa sáng hay không.
- **Nhịp trận.** Trung vị 12 lượt đơn trong 20.000 ván máy. Có 2,2% ván kết thúc trong bốn lượt đầu. Khi thử với người thật cần ghi thời gian chọn lá đầu tiên, thời gian đọc bẫy và tỉ lệ kết lượt sớm do bấm nhầm. [Báo cáo mô phỏng](simulation.md)
- **Công bằng.** Người đi trước thắng 46,0% trong mẫu máy. Cặp lệch nhất là Nhật Vệ thắng Hải Cơ 56,1%. Thử cho cùng hai người đổi thứ tự đi trước với cùng bài mở, rồi đổi phe. So sánh cách giữ bẫy, cách để dành ô sáng và thời điểm phá hàng sau trước khi điều chỉnh chỉ số.
- **Học qua ván đầu.** Mời người thử tự vào trận, gọi một quân thủ ở cột sẽ sáng, nhận ra bẫy vừa đặt chưa lật được và dự đoán một đòn công gặp thủ. Người quan sát ghi lại vị trí họ tìm thông tin trước khi hướng dẫn. Nếu nhiều người cùng vấp một điểm, sửa gợi ý tại chỗ trước khi thêm hướng dẫn bắt buộc.

Phạm vi tiếp theo nên là một vòng thử có người chơi mới và người chơi quen đấu bài. Giữ nguyên số lá trong vòng đó để tách ảnh hưởng của luật, giao diện và độ quen bộ. Các mốc cần chốt được ghi trong [README](../README.md).
