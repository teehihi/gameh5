# Dữ liệu thẻ và bốn bộ khởi đầu

[Danh mục đầy đủ 44 mẫu, số bản và hiệu ứng](card-list.md) · [Thông số thẻ](../src/data/cards.json) · [Bộ mẫu](../src/data/decks.json) · [Báo cáo mô phỏng](simulation.md)

## Hợp đồng dữ liệu

Mỗi bộ có 24 lá, chọn trong 11 mẫu cùng phe gồm sáu quái, ba phép và hai bẫy. Mỗi mã được dùng tối đa ba bản, riêng huyền thoại tối đa hai. Sửa bộ ở sảnh không sửa dữ liệu gốc. Bộ tùy chỉnh phải thỏa kích thước, phe và số bản. Các tỉ lệ quái, phép, bẫy trong bộ khởi đầu là gợi ý.

| Trường | Ý nghĩa và kiểm tra |
|---|---|
| `id`, `name`, `flavor` | Mã ổn định gồm chữ thường và dấu gạch, tên hiện trên lá, một dòng truyện. Mỗi bản vật lý được gán `uid` riêng khi tạo trận. |
| `kind`, `faction`, `rarity` | Loại quái, phép hoặc bẫy. Mã phe `moon`, `wild`, `sun`, `gear`. Độ hiếm `common`, `rare` hoặc `legend`. Huyền thoại là chủ lực ở dữ liệu v1. |
| `art` | Tên bảng tranh và cặp cột, hàng từ 0. Không dùng trùng ô. Cột phải khớp phe. |
| `atk`, `def` | Chỉ bắt buộc và chỉ có trên quái. Số nguyên từ 0 đến 3.000 trước hiệu ứng. Không dùng cấp độ. |
| `summon.normal`, `summon.special` | Cờ gọi thường và điều kiện gọi đặc biệt của quái. Mỗi lần gọi dùng đúng một lá trong tay. Không có trường hợp cấm cả hai cách. |
| `ability.when` | `none`, `summoned`, `present`, `played`, `attack`, `direct`, `targeted` hoặc `special`. Kiểu lá quyết định cách ghép thời điểm với hiệu ứng. |
| `ability.effect.op` | `gain` rút hoặc hồi, `aura` cộng liên tục, `alter` sửa chỉ số trong thời hạn, `rotate` đổi thế, `break` phá hàng sau, `cancel` chặn đòn. Không chạy mã tùy ý trong JSON. |
| `target`, `scale`, `duration` | Đích có thể là bản thân, đồng đội, cả đội, đối phương, ô hỗ trợ hoặc hai quân giao chiến. Hiệu ứng cố định như rút bài có đích ngầm định. Hiệu ứng liên tục tính lại theo nguồn. Thay đổi `turn` hết ở cuối lượt, `field` bám quân đến khi rời sân. |
| Giới hạn | Số bản theo độ hiếm. Phép tức thì và bẫy dùng một lần trên mỗi bản. Phép duy trì chỉ có một bản hoạt động mỗi bên cho mỗi mã. Mỗi quái đánh một lần và chỉ tự đổi thế một lần khi hợp lệ. Xem [luật v1](game-design.md). |
| Bộ bài | `cards` là bảng mã → số bản. `combo` liệt kê hai hoặc ba mã trong bộ. `story`, `identity`, `style`, `tactic` và `weakness` cung cấp nội dung sảnh. |

Điều kiện đặc biệt đang dùng là đã dùng phép, có đồng đội, có quân thủ, có lá hàng sau, ít quân hơn đối thủ hoặc có ít nhất hai lá đã dùng. `never` khóa cách gọi đặc biệt. `tide` và `injured` được bộ luật hỗ trợ nhưng chưa có trong bộ mẫu.

Quy tắc kiểu dữ liệu nằm trong [Zod](../src/engine/catalog.ts). Hai bản [JSON Schema thẻ](cards.schema.json) và [JSON Schema bộ](decks.schema.json) phục vụ công cụ nhập liệu. Kiểm tra liên kết giữa các lá, tổng số bản, tọa độ và giới hạn huyền thoại còn chạy thêm ở TypeScript. Chạy `npm run validate -- --export` sau khi sửa dữ liệu hoặc mẫu chữ, rồi `npm run check`. Lệnh kiểm tra cũng bắt trường hợp tài liệu sinh từ dữ liệu đã cũ. Tên và con số trong [chữ hiệu ứng](../src/engine/text.ts) được suy từ dữ liệu thật.

## Dệt Trăng · Phép thuật và kiểm soát

- **Bộ 13 quái, 7 phép, 4 bẫy.** Miên Dệt Nguyệt chỉ gọi đặc biệt sau khi dùng phép. Nhạc Sư Tơ Bạc hưởng lợi từ phép. Ngài Tơ Tím bù lá đã dùng, Thỏ Se Chỉ câu giờ và hồi LP.
- **Phối hợp.** Sổ Tơ rút một lá, hồi tối đa 250 LP và mở điều kiện gọi Miên cùng Hạc Giấy Đêm. Gọi cả hai theo cách đặc biệt vẫn giữ được lượt gọi thường. Miên có 1.800 ATK ngoài Cột Triều trong lượt này. Nếu chỉ cần hai lá, dùng Gương Nguyệt rồi gọi Miên để thêm 150 ATK/DEF liên tục.
- **Thời điểm.** Có thể dùng Suốt Tơ Hồng giảm 600 ATK/DEF trước khi chọn đích. Lưới Ngân Tuyến phạt đối thủ đánh vào quái. Nguyệt Thực chặn một đòn bất kể đích.
- **Điểm yếu và đối sách.** Dễ mất ưu thế khi hết phép hoặc rút quá sâu. Dùng một đòn ít quan trọng để thử bẫy. Nhật Vệ có thể phá Gương, Vân Lộc có thể ép Ẩn Sư sang thủ. Khi chơi Dệt Trăng, kiểm tra số lá trong kho trước khi gọi Ngài.

## Vân Lộc · Triệu hồi và hợp lực

- **Bộ 14 quái, 6 phép, 4 bẫy.** Hổ Vân và Lộc Vương Vân Đỉnh mạnh lên khi đàn đông. Hồ Ly Chuông Ngọc giúp lấp ô bằng gọi đặc biệt. Công Lưu Ly cộng cho các quái khác.
- **Phối hợp.** Gọi Hổ Vân thường, thêm Hồ Ly và Lộc Vương bằng hai lần gọi đặc biệt. Ngoài triều, khi đủ ba quái, Hổ có 1.600 ATK, Lộc Vương có 1.850 ATK và 1.450 DEF. Chỉ cần Hổ hoặc một đồng đội khác cũng đủ mở Lộc Vương. Không nhất thiết phải dùng hết tay.
- **Thời điểm.** Sáo Gọi Bầy chỉ tăng ATK của quái đang ở sân nên dùng sau lần gọi cuối. Sen Mở Sương lật tư thế mục tiêu trước chiến đấu. Vòng Mây Gai đẩy quân gọi đặc biệt thế công sang thủ. Mắt Rừng bảo hiểm khi đàn bị dọn sạch.
- **Điểm yếu và đối sách.** Quân hỗ trợ mất khiến chỉ số quân còn lại giảm ngay. Hạ Công Lưu Ly hoặc Hồ Ly trước rồi kiểm tra lại sức Lộc Vương. Nếu ngờ có Vòng Mây Gai, có thể gọi đặc biệt một quân ở thế thủ hoặc dùng cách gọi thường khi được phép.

## Nhật Vệ · Phòng thủ và phản công

- **Bộ 14 quái, 6 phép, 4 bẫy.** Vệ Binh Khiên Son cung cấp 1.600 DEF và điều kiện cho Kha Giữ Bình Minh. Kỵ Thương có thêm 300 ATK khi một đồng đội khác thủ. Ưng Lửa giúp giành lại quân số khi bị áp đảo.
- **Phối hợp.** Gọi Vệ Binh ở thế thủ, gọi đặc biệt Kha ở cột sáng, rồi dùng Kiếm Ban Mai vào Kha. Khi đủ điều kiện, ATK là 1.550 + 150 + 200 + 600 = 2.500. Nếu đang ở lượt 1 hãy giữ kiếm cho lượt được tấn công. Điểm cộng của kiếm chỉ tồn tại đến cuối lượt.
- **Thời điểm.** Khiên Sư Tử tăng chỉ số quân bị nhắm trước khi so sánh. Vòm Lửa chặn đòn trực tiếp và hồi tối đa 400 LP. Cờ Hiệu Phá Vây gỡ cả phép lẫn bẫy, nên chọn đích trước khi vào chiến đấu.
- **Điểm yếu và đối sách.** Khi Vệ Binh là quân thủ duy nhất, đổi thế hoặc loại nó sẽ làm Kha và Kỵ Thương mất cộng hưởng. Dệt Trăng có thể giảm DEF trước khi đánh. Vân Lộc có thể đổi thế bằng Sen Mở Sương. [Ví dụ chỉ số Kha trong trận](screenshots/stats.jpg).

## Hải Cơ · Lắp ráp và nâng cấp

- **Bộ 14 quái, 6 phép, 4 bẫy.** Hải Khôi Số Chín chỉ gọi đặc biệt khi đã có lá hàng sau. Càng Kẹp Đồng và Quy Máy cũng dựa vào số ô hàng sau có bài. Thợ Máy San Hô rút một lá. Đuối Phản Lực vào sân khi khu đã dùng đủ hai lá.
- **Phối hợp.** Đặt Xưởng Nổi, gọi Hải Khôi ở cột sáng và gắn Siết Khớp. Với một lá hàng sau, Hải Khôi có 1.450 + 150 + 100 + 200 + 200 = 2.100 ATK và 1.950 DEF. Thay Xưởng bằng một bẫy vẫn mở được Hải Khôi nhưng mất phần cộng của Xưởng.
- **Thời điểm.** Siết Khớp theo quân tới khi rời sân. Lõi Tăng Áp chỉ dùng trong lượt. Xoáy Neo chặn đòn. Xích Quá Tải làm quái đối thủ vừa gọi đặc biệt mất 450 ATK/DEF chừng nào còn trên sân.
- **Điểm yếu và đối sách.** Bẫy vừa lật làm trống một ô nên sức của nhiều máy có thể giảm. Đánh thử rồi tính lại. Cờ Hiệu Phá Vây gỡ Xưởng trước đòn sẽ lấy đi cả phần cộng chung và một phần cộng tính theo số ô.

Các con số minh họa giả định không còn nguồn tăng giảm khác và bẫy đối phương không can thiệp. [Kiểm thử bốn phối hợp](../tests/starters.test.ts) dùng tay mở đầu bình thường đã xáo, đưa từng hành động qua cùng bộ luật với ứng dụng.

## Cân bằng v1

| Phe | Thắng trước ba phe khác | Thắng khi đi trước | Thắng khi đi sau | Rủi ro chính cần thử |
|---|---:|---:|---:|---|
| Dệt Trăng | 48,3% | 43,6% | 53,0% | Thua do rút hụt chiếm 4,4% số ván khác phe của mình. Máy có thể dùng phép rút quá sớm. |
| Vân Lộc | 52,7% | 48,4% | 56,9% | Có lợi thế khi nhiều quân sống qua lượt. Thử đối thủ chủ động đánh vào nguồn cộng trước. |
| Nhật Vệ | 50,1% | 44,7% | 55,5% | Phụ thuộc thứ tự đi nhiều nhất trong mẫu. Thử giữ Vệ Binh cho cột sẽ sáng và để dành Kiếm Ban Mai. |
| Hải Cơ | 48,9% | 45,2% | 52,7% | Chỉ thắng Nhật Vệ 43,9%. Kiểm tra hiệu quả phá hàng sau và thời điểm lật bẫy riêng biệt. |

Mỗi hàng theo 6.000 ván khác phe, mỗi bên đi trước 3.000 lần. Các cặp dùng cùng dãy hạt và đổi người mở lượt với tay giữ nguyên. Cả bốn phe đi sau đều thắng nhiều hơn. Nếu tính thêm các ván cùng phe, bên đi trước thắng 46,0% trong 20.000 ván. [Xem ma trận và phương pháp](simulation.md).

- **Mở trận.** Với N lá gọi thường trong bộ, xác suất không gặp lá nào là C(24 − N, 5) / C(24, 5). Ví dụ Dệt Trăng có 11 lá gọi thường, xác suất thiếu là 3,0%. Ba phe khác có 12 lá và mức 1,9%. Không có quái gọi thường vẫn có thể dùng phép, đặt bẫy hoặc tạo điều kiện gọi đặc biệt.
- **Tính ổn định.** Bốn bẫy cho 63,5% cơ hội có ít nhất một bẫy trên tay đầu. Hai bản chủ lực cho 38,0% cơ hội mở có chủ lực. Xác suất đủ đúng ba mã phối hợp gợi ý chỉ 3,4–6,9%. Vì thế mỗi bộ cần nhiều cặp thay thế, không nên dạy người mới chờ đủ ba lá.
- **Các vòng điều chỉnh.** Ở vòng thăm dò 1.600 ván, Vân Lộc chỉ thắng 27,5% trong các ván khác phe còn Nhật Vệ thắng 67,3%. Đã nâng sức độc lập của Hồ Ly và Hổ Vân, tăng hỗ trợ từ Công Lưu Ly, hạ DEF của Vệ Binh và hiệu quả tăng chỉ số của vài lá Hải Cơ. Luật sân có thêm sương lượt 2. Vòng thăm dò có cỡ mẫu nhỏ hơn và thay đổi đồng thời nhiều thông số, nên không thể gán toàn bộ chênh lệch cho một lá.
- **Thử thay cách máy đi.** Với cùng 1.000 hạt mỗi cặp, nếu máy luôn bỏ qua các lệnh triệu hồi tiếp theo khi đã có quân ở lượt 1, tỉ lệ thắng của bên đi trước tăng lên 47,6%, nhưng Vân Lộc gặp Nhật Vệ tăng từ 54,4% lên 59,6%. Giữ hành vi hiện tại để giảm lệch giữa các phe. Đây là thử nghiệm của máy, không có giới hạn gọi đặc biệt nào được thêm vào luật.
- **Vòng thử tiếp theo.** Đo từng cặp với người chơi thực, đổi cả người cầm bộ và thứ tự đi. Xem lại các ván kết trong bốn lượt đầu và các ván rút hụt. Chỉ thử một thay đổi mỗi đợt, ví dụ giảm một bản rút của Dệt Trăng hoặc thay một Cờ Hiệu Phá Vây bằng quân hỗ trợ của Nhật Vệ. So sánh cả sáu cặp chéo, lợi thế đi trước và độ dài trận. Chưa thay các bộ mẫu theo các giả thuyết này.
