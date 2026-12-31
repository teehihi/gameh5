# Danh mục thẻ và số bản trong bộ khởi đầu

Tệp này dùng cùng dữ liệu và cách diễn đạt hiệu ứng với trò chơi. Chạy `npm run validate -- --export` để cập nhật. Xem [phân tích từng bộ](decks.md) và [luật kích hoạt](game-design.md).

Chỉ số là giá trị gốc trước hiệu ứng sân. Mọi quái trừ chủ lực đều có thể gọi thường. Bẫy úp chờ ít nhất đến lượt kế tiếp. Phép duy trì chiếm một ô hàng sau.

## Dệt Trăng · 24 lá

| Lá và mã | Số bản | Loại | Độ hiếm | ATK / DEF | Triệu hồi và hiệu ứng |
|:--|--:|:--|:--|--:|:--|
| **Miên Dệt Nguyệt**<br>`moon-mien` | 2 | Quái chủ lực | Huyền thoại | 1600 / 1300 | Chỉ gọi đặc biệt khi đã dùng phép trong lượt này. Lá này được +200 ATK trong lượt bạn đã dùng phép. |
| **Nhạc Sư Tơ Bạc**<br>`moon-dan` | 3 | Quái | Thường | 1200 / 1200 | Triệu hồi thường. Lá này được +400 ATK trong lượt bạn đã dùng phép. |
| **Thỏ Se Chỉ**<br>`moon-tho` | 2 | Quái | Thường | 750 / 1500 | Triệu hồi thường. Khi vào sân, hồi 350 LP. |
| **Hạc Giấy Đêm**<br>`moon-hac` | 2 | Quái | Hiếm | 950 / 850 | Có thể gọi đặc biệt khi đã dùng phép trong lượt này. |
| **Ngài Tơ Tím**<br>`moon-buom` | 2 | Quái | Thường | 1050 / 1100 | Triệu hồi thường. Khi vào sân, rút 1 lá. |
| **Ẩn Sư Bán Diện**<br>`moon-an` | 2 | Quái | Thường | 1450 / 900 | Triệu hồi thường. |
| **Suốt Tơ Hồng**<br>`moon-suot` | 2 | Phép tức thì | Thường | — | 1 quái đối thủ nhận −600 ATK/DEF đến hết lượt. |
| **Gương Nguyệt**<br>`moon-guong` | 2 | Phép duy trì | Hiếm | — | Mọi quái bên mình được +150 ATK/DEF. |
| **Sổ Tơ**<br>`moon-so` | 3 | Phép tức thì | Thường | — | Rút 1 lá và hồi 250 LP. |
| **Lưới Ngân Tuyến**<br>`moon-luoi` | 2 | Bẫy | Hiếm | — | Khi quái mình bị đánh, quái tấn công nhận −600 ATK đến hết lượt. |
| **Nguyệt Thực**<br>`moon-thuc` | 2 | Bẫy | Hiếm | — | Chặn đòn đầu tiên của đối thủ. |

## Vân Lộc · 24 lá

| Lá và mã | Số bản | Loại | Độ hiếm | ATK / DEF | Triệu hồi và hiệu ứng |
|:--|--:|:--|:--|--:|:--|
| **Lộc Vương Vân Đỉnh**<br>`wild-loc` | 2 | Quái chủ lực | Huyền thoại | 1550 / 1250 | Chỉ gọi đặc biệt khi có một quái khác bên mình. Lá này được +150 ATK và +100 DEF với mỗi đồng đội khác. |
| **Hồ Ly Chuông Ngọc**<br>`wild-ly` | 3 | Quái | Hiếm | 1000 / 1050 | Có thể gọi đặc biệt khi có một quái khác bên mình. |
| **Hổ Vân**<br>`wild-ho` | 3 | Quái | Thường | 1400 / 1000 | Triệu hồi thường. Lá này được +100 ATK với mỗi đồng đội khác. |
| **Gấu Lá Sen**<br>`wild-gau` | 2 | Quái | Thường | 700 / 1600 | Triệu hồi thường. Khi vào sân, hồi 300 LP. |
| **Long Mộc**<br>`wild-long` | 2 | Quái | Thường | 1500 / 850 | Triệu hồi thường. |
| **Công Lưu Ly**<br>`wild-cong` | 2 | Quái | Hiếm | 1100 / 1200 | Triệu hồi thường. Các quái khác bên mình được +250 ATK và +150 DEF. |
| **Sáo Gọi Bầy**<br>`wild-sao` | 2 | Phép tức thì | Thường | — | Mọi quái đang có bên mình nhận +350 ATK đến hết lượt. |
| **Cội Mây**<br>`wild-cay` | 2 | Phép duy trì | Hiếm | — | Mọi quái bên mình được +150 ATK và +200 DEF. |
| **Sen Mở Sương**<br>`wild-sen` | 2 | Phép tức thì | Thường | — | Đổi tư thế của 1 quái đối thủ. |
| **Vòng Mây Gai**<br>`wild-gai` | 2 | Bẫy | Hiếm | — | Khi đối thủ gọi đặc biệt ở thế công, chuyển quái đó sang thủ. |
| **Mắt Rừng**<br>`wild-mat` | 2 | Bẫy | Thường | — | Chặn đòn trực tiếp đầu tiên của đối thủ và hồi 400 LP. |

## Nhật Vệ · 24 lá

| Lá và mã | Số bản | Loại | Độ hiếm | ATK / DEF | Triệu hồi và hiệu ứng |
|:--|--:|:--|:--|--:|:--|
| **Kha Giữ Bình Minh**<br>`sun-kha` | 2 | Quái chủ lực | Huyền thoại | 1550 / 1400 | Chỉ gọi đặc biệt khi có quái bên mình đang thủ. Lá này được +150 ATK và +100 DEF nếu có đồng đội khác đang thủ. |
| **Vệ Binh Khiên Son**<br>`sun-khien` | 3 | Quái | Thường | 800 / 1600 | Triệu hồi thường. |
| **Kỵ Thương**<br>`sun-thuong` | 3 | Quái | Thường | 1350 / 1000 | Triệu hồi thường. Lá này được +300 ATK nếu có đồng đội khác đang thủ. |
| **Ưng Lửa**<br>`sun-ung` | 2 | Quái | Hiếm | 950 / 800 | Có thể gọi đặc biệt khi số quái bên mình ít hơn đối thủ. |
| **Cung Thủ Nắng**<br>`sun-cung` | 2 | Quái | Thường | 1250 / 1200 | Triệu hồi thường. Lá này được +200 ATK/DEF khi ở Cột Triều. |
| **Lão Tướng Búa Đồng**<br>`sun-bua` | 2 | Quái | Thường | 1400 / 1350 | Triệu hồi thường. |
| **Kiếm Ban Mai**<br>`sun-kiem` | 2 | Phép tức thì | Thường | — | 1 quái bên mình nhận +600 ATK đến hết lượt. |
| **Lũy Mặt Trời**<br>`sun-thanh` | 2 | Phép duy trì | Hiếm | — | Mọi quái bên mình được +100 ATK và +150 DEF. |
| **Cờ Hiệu Phá Vây**<br>`sun-co` | 2 | Phép tức thì | Thường | — | Phá hủy 1 phép hoặc bẫy trên sân đối thủ, kể cả bài úp. |
| **Vòm Lửa**<br>`sun-vom` | 2 | Bẫy | Thường | — | Chặn đòn trực tiếp đầu tiên của đối thủ và hồi 400 LP. |
| **Khiên Sư Tử**<br>`sun-su` | 2 | Bẫy | Hiếm | — | Khi quái mình bị đánh, quái bị đánh nhận +300 ATK và +400 DEF đến hết lượt. |

## Hải Cơ · 24 lá

| Lá và mã | Số bản | Loại | Độ hiếm | ATK / DEF | Triệu hồi và hiệu ứng |
|:--|--:|:--|:--|--:|:--|
| **Hải Khôi Số Chín**<br>`gear-khoi` | 2 | Quái chủ lực | Huyền thoại | 1450 / 1400 | Chỉ gọi đặc biệt khi có ít nhất một lá trên hàng phép và bẫy. Lá này được +150 ATK với mỗi lá ở hàng sau bên mình. |
| **Quy Máy**<br>`gear-rua` | 3 | Quái | Thường | 900 / 1500 | Triệu hồi thường. Lá này được +100 DEF với mỗi lá ở hàng sau bên mình. |
| **Đuối Phản Lực**<br>`gear-duoi` | 2 | Quái | Hiếm | 1050 / 900 | Có thể gọi đặc biệt khi có ít nhất hai lá trong khu bài đã dùng. |
| **Thợ Máy San Hô**<br>`gear-tho` | 3 | Quái | Thường | 1050 / 1000 | Triệu hồi thường. Khi vào sân, rút 1 lá. |
| **Càng Kẹp Đồng**<br>`gear-cang` | 2 | Quái | Thường | 1350 / 950 | Triệu hồi thường. Lá này được +150 ATK với mỗi lá ở hàng sau bên mình. |
| **Máy Soi Đáy**<br>`gear-den` | 2 | Quái | Thường | 1350 / 1250 | Triệu hồi thường. Lá này được +200 ATK khi là quái duy nhất bên mình. |
| **Lõi Tăng Áp**<br>`gear-loi` | 2 | Phép tức thì | Thường | — | 1 quái bên mình nhận +500 ATK đến hết lượt. |
| **Xưởng Nổi**<br>`gear-xuong` | 2 | Phép duy trì | Hiếm | — | Mọi quái bên mình được +100 ATK và +150 DEF. |
| **Siết Khớp**<br>`gear-siet` | 2 | Phép tức thì | Thường | — | 1 quái bên mình nhận +200 ATK/DEF đến khi rời sân. |
| **Xoáy Neo**<br>`gear-neo` | 2 | Bẫy | Hiếm | — | Chặn đòn đầu tiên của đối thủ. |
| **Xích Quá Tải**<br>`gear-xich` | 2 | Bẫy | Hiếm | — | Quái đối phương vừa được gọi đặc biệt nhận −450 ATK/DEF đến khi rời sân. |
