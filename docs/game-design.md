# Game Design Document v1 · Đấu bài trên quần đảo trôi

**Trạng thái** · Đây là bộ luật áp dụng cho bản thử v1. Đấu trường là tên màn hình. Tên thương mại đang mở. Các thông số có thể thử nghiệm tiếp được đánh dấu ở cuối, để mọi thay đổi sau này đều có thể đối chiếu.

## 1. Trải nghiệm cần đạt

Một người dẫn đường chọn một trong bốn đoàn thuyền và thách đấu người giữ hải đăng. Cả hai biết cột nào sắp sáng. Chỉ chủ bẫy biết kẻ tấn công sắp gặp điều gì. Đưa LP đối thủ về 0 để giành quyền dẫn đoàn tàu qua vịnh.

- **Người chơi** tự chọn bộ, vị trí, thế công hoặc thủ, thời điểm vào chiến đấu, thứ tự đòn và mục tiêu. Một ván độc lập gồm hai bên thay phiên nhau, không có điểm nâng cấp giữa các ván.
- **Vòng chơi** đi từ chọn hoặc chỉnh bộ tới đấu máy, đọc lịch sử, đấu lại hoặc đổi phe. Bốn bộ mở sẵn. Người mới có thể đi thẳng từ sảnh vào trận. Thử nghiệm mục tiêu 5–9 phút một ván với người thật.
- **Bản thử** chạy cục bộ bằng tiếng Việt, ưu tiên màn hình ngang và desktop. Chọn máy ngẫu nhiên sẽ loại phe của người chơi. Chọn bằng tay cho phép đối đầu cùng phe. Tốc độ ×2 rút ngắn thời gian máy suy nghĩ, giữ nguyên luật và đồng hồ. Đấu lại xáo mới, giữ phe đối thủ và áp dụng lại tùy chọn đi trước.
- **Chưa thuộc v1** gồm tài khoản, tiến độ, tiền tệ, gacha, cửa hàng, đấu xếp hạng, ghép trận trực tuyến và ứng dụng native. [Nghiên cứu](research.md) · [Thế giới và mỹ thuật](identity.md)

## 2. Bàn đấu và tài nguyên

![Bến Giao Triều với cả hai tuyến quân đầy năm ô](screenshots/realms-five-desktop.jpg)

| Khu vực | Luật công khai |
|---|---|
| LP | Mỗi bên 4.000 LP. Hồi tối đa 4.000. Mất đến 0 xử thua ngay, không để số âm. |
| Bộ bài | 24 lá cùng phe. Mỗi mã tối đa ba bản, huyền thoại tối đa hai. Thứ tự rút bí mật. Xáo rồi rút năm lá mỗi bên, còn 19 lá trong kho. Không đổi tay đầu. |
| Tay | Chỉ chủ sở hữu biết lá, cả hai biết số lượng. Không giới hạn tay. Có nút xem trọn tay nếu màn hình hẹp. |
| Tuyến trước | Năm ô quái mỗi bên, một quái mỗi ô. Tất cả ngửa, ở thế công hoặc thủ. Không đổi cột hay tự hiến quân. |
| Hàng sau | Năm ô chung cho phép duy trì và bẫy mỗi bên. Phép ngửa, bẫy úp. Không đặt đè. Phép tức thì dùng từ tay kể cả khi cả năm ô đã đầy. |
| Khu đã dùng | Quái bị phá, phép đã dùng hoặc rời sân, bẫy đã lật hoặc bị phá đều vào đây, công khai. Chưa có lá tái chế hoặc hồi sinh. |

Quái có ATK và DEF. Phép và bẫy không có hai chỉ số này. Cấp độ không cần thiết trong v1 vì điều kiện gọi, vị trí và số lá trong tay đã giới hạn tài nguyên. Độ hiếm thể hiện bằng một, hai hoặc ba hình thoi. Chủ lực huyền thoại phải đáp ứng điều kiện gọi đặc biệt như ghi trên lá. [Dữ liệu và phân tích từng phe](decks.md)

## 3. Sơ đồ xử lý lượt

Lượt là lượt đơn của một người. Lượt 1 thuộc bên đi trước, lượt 2 là lượt đầu của bên kia. Mỗi lượt chỉ có hai khoảng nhận lệnh là chuẩn bị và chiến đấu. Rút bài và kết thúc là bước tự động không mở hộp thoại.

```mermaid
flowchart TD
    Setup["Chốt hai bộ, xáo, mỗi bên 4.000 LP và 5 lá"] --> Start["Bắt đầu lượt · đặt Cột Triều và 90 giây"]
    Start --> First{"Lượt 1?"}
    First -->|Có| Prep["Chuẩn bị"]
    First -->|Không| Draw{"Rút được 1 lá?"}
    Draw -->|Có| Prep
    Draw -->|Không| Lose["Chốt kết quả và khóa lệnh"]
    Prep -->|Gọi, dùng phép, đặt bẫy, bỏ phép, đổi thế| Resolve["Xác thực, xử lý hiệu ứng và bẫy"]
    Resolve -->|Trận còn tiếp tục| Prep
    Resolve -->|Không đủ bài rút| Lose
    Prep -->|Có đòn hợp lệ và chọn chiến đấu| Fight["Chiến đấu"]
    Fight -->|Chọn quân và đích hợp lệ| Hit["Tiêu đòn, xét bẫy, tính chỉ số và kết quả"]
    Hit -->|Có bên hết LP| Lose
    Hit -->|Còn chơi| Fight
    Prep -->|Kết lượt| End["Xóa hiệu ứng đến hết lượt"]
    Fight -->|Kết lượt| End
    Prep -->|Hết 90 giây| Timer{"Lần thứ hai liên tiếp của bên này?"}
    Fight -->|Hết 90 giây| Timer
    Timer -->|Có| Lose
    Timer -->|Không| End
    End --> Next["Đổi bên, tăng số lượt, trả quyền gọi thường"]
    Next --> Start
```

Người đi trước do thiết lập trận quyết định, mặc định là người chơi để thuận tiện học. Người đi trước **không rút thêm đầu lượt 1 và không được tấn công ở lượt 1**. Hiệu ứng rút ghi trên lá vẫn áp dụng khi dùng lá. Từ lượt 2, người bắt đầu lượt rút một lá. Chọn kết lượt có thể bỏ qua chiến đấu hoặc bỏ các đòn còn lại. Không trở lại bước chuẩn bị sau khi đã vào chiến đấu.

## 4. Cột Triều và sương mở trận

- Từ góc nhìn cố định của bàn, năm cột có chỉ số 0, 1, 2, 3, 4 từ trái sang phải. Cột sáng là `(lượt + 1) % 5`, tức **giữa → phải trong → phải ngoài → trái ngoài → trái trong → giữa**. Cột thay đổi sau mỗi lượt đơn. HUD chỉ rõ cột hiện tại và cột kế.
- Quái của cả hai bên tại cột sáng nhận +200 ATK và +200 DEF khi còn ở đó. Đây là hiệu ứng sân động. Điểm cộng mất ngay khi triều đi qua. Con số trên sân đã bao gồm mọi thay đổi. Có thể tấn công chéo cột.
- **Sương mở trận** là quy tắc sân thử nghiệm chống dồn sát thương quá sớm. Riêng lượt 2, khi sân đối phương trống, chỉ quái ở cột sáng được đánh trực tiếp. Mọi quái thế công còn đòn đều được đánh quái đối phương. Nếu một đòn vừa dọn sạch tuyến trước, xét lại điều kiện trực tiếp trước đòn kế. Từ lượt 3 không còn sương.
- Ví dụ ở lượt 2, nếu quân bên trái dọn quái cuối cùng thì quân còn đòn ở cột phải trong được đánh vào LP. Đổi thứ tự hai quân có thể làm mất cơ hội đánh trực tiếp. Đòn do bẫy chặn vẫn đã tiêu.

## 5. Triệu hồi, phép và tư thế

1. **Triệu hồi thường.** Tối đa một lần mỗi lượt của mình trong chuẩn bị, chỉ từ tay, vào một ô quái trống. Chọn luôn công hoặc thủ.
2. **Triệu hồi đặc biệt.** Không có hạn mức số lần theo lượt. Mỗi lần dùng một lá trên tay, phải thỏa điều kiện ở thời điểm ra lệnh và còn ô trống. Không dùng mất lượt gọi thường. Nếu có cả hai cách gọi, giao diện cho chọn và mặc định đặc biệt. Tự nguyện gọi thường có thể tránh bẫy chỉ bắt triệu hồi đặc biệt.
3. **Đổi thế.** Trong chuẩn bị của mình, mỗi quái còn trên sân từ lượt trước được đổi một lần, khi chưa đổi hay đánh trong lượt này. Quái vừa gọi chưa được tự đổi. Phép hoặc bẫy có thể buộc đổi và ghi nhận lượt đổi. Bước chiến đấu không đổi thế. Một quái đổi sang công được đánh nếu đáp ứng các điều kiện khác.
4. **Phép tức thì.** Chọn đích hợp lệ trước khi trả lá. Nếu không có đích, lệnh bị từ chối và lá vẫn trên tay. Phép được đưa vào khu đã dùng, sau đó hiệu ứng giải quyết một lần. Phép tăng cả đội dạng tức thì chỉ tác động các quái đang ở sân khi dùng.
5. **Phép duy trì.** Đặt ngửa vào ô trống. Mỗi bên chỉ duy trì một bản của cùng mã. Hiệu ứng tính lại cả cho quân vào sân sau. Chủ phép có thể bỏ phép trong chuẩn bị để giải phóng ô. Cả hai dạng phép đều tính là đã dùng phép trong lượt. Bỏ phép không xóa lần dùng đó.
6. **Bẫy.** Đặt úp trong chuẩn bị. Không được tự bỏ bẫy hoặc lật tùy ý. Bẫy chỉ đủ điều kiện khi lượt đặt nhỏ hơn lượt hiện tại. Các bản bẫy cùng mã được phép chiếm các ô khác nhau trong giới hạn bộ bài và năm ô. Phá bẫy úp sẽ lộ lá trong khu đã dùng và bỏ qua kích hoạt.

## 6. Chiến đấu

Sau lượt 1, mỗi quái ở thế công được tuyên bố tối đa một đòn trong lượt của mình, kể cả vừa triệu hồi. Khi đối thủ có ít nhất một quái, chọn một trong số đó. Khi không còn quái, chọn chân dung đối thủ hoặc nút đánh trực tiếp nếu sân cho phép. Hàng sau không chặn việc chọn LP. Quái thủ không tấn công.

Gọi A là ATK bên đánh. B là ATK mục tiêu công hoặc DEF mục tiêu thủ. Lấy chỉ số sau khi xử lý bẫy.

| Mục tiêu | A so với B | Quái rời sân | LP bị mất |
|---|---|---|---|
| Công | A > B | Mục tiêu | Bên thủ mất A − B |
| Công | A = B | Cả hai, kể cả khi đều 0 | Không mất |
| Công | A < B | Quái đánh | Bên đánh mất B − A |
| Thủ | A > B | Mục tiêu | Không mất |
| Thủ | A = B | Không quái nào | Không mất |
| Thủ | A < B | Không quái nào | Bên đánh mất B − A |
| Trực tiếp | Không có mục tiêu quái | Không quái nào | Đối thủ mất A |

Ví dụ trong [ảnh chọn đích](screenshots/target-mobile.jpg), Kha có 1.700 ATK nhờ đồng đội thủ. Đánh Hồ Ly 1.250 DEF chỉ phá quái. Đánh Long Mộc 1.650 ATK sẽ gây 50 LP nếu bẫy không can thiệp. Con số cạnh đích là dự báo từ trạng thái công khai.

## 7. Thứ tự ưu tiên và xung đột

| Sự kiện | Thứ tự xử lý |
|---|---|
| Nhận lệnh | Xét hạn giờ trước, sau đó kiểm tra ghế, phiên bản trận và lệnh có trong tập hành động hợp lệ. Lệnh sai không tiêu bài. |
| Quái vào sân | Đặt quái, ghi quyền gọi đã dùng, xử lý hiệu ứng vào sân. Rút trước, hồi sau. Nếu gọi đặc biệt và trận còn tiếp tục, xét bẫy gọi đặc biệt của đối thủ. Bẫy buộc về thủ bỏ qua quân đã thủ. |
| Tuyên bố đòn | Ghi quái đã đánh, xét bẫy chặn mọi đòn hoặc bẫy phù hợp đích quái hay LP. Nếu chặn thì hồi theo lá và dừng đòn. Nếu sửa chỉ số, áp dụng trước so sánh. |
| Nhiều bẫy | Mỗi sự kiện dùng đúng một bẫy nếu có bẫy hợp lệ. Chọn lượt đặt cũ nhất, hòa thì chọn ô trái trước. Lật và chuyển vào khu đã dùng trước khi tính hệ quả, kể cả ảnh hưởng đến chỉ số Hải Cơ. Bẫy còn lại chờ sự kiện khác. |
| Chỉ số | Cộng giá trị in, Cột Triều, hiệu ứng còn hạn và hiệu ứng duy trì đang thỏa. Chặn tối thiểu 0 sau khi cộng hết. Các hiệu ứng duy trì đọc trạng thái sân, không lấy chỉ số đã cộng của nhau làm đầu vào. |
| Hủy và sát thương | Chốt đồng thời A và B trước khi dời một trong hai quân. Dời các quân bị phá, trừ LP theo bảng, kiểm tra thắng ngay. Mất nguồn cộng không thay đổi kết quả vừa chốt, có thể đổi đòn sau. |
| Kết lượt | Hết các thay đổi đến cuối lượt của cả hai bên. Hiệu ứng theo quân còn đến khi quân rời sân. Reset số phép đã dùng và quyền gọi thường, đổi người, dịch triều và rút. |

Bản thử không cho xếp chồng phản ứng tùy ý. Mỗi lệnh giải quyết trọn vẹn. Không hiệu ứng nào hồi sinh, trả quái từ sân về tay hay cho thêm lượt. Mỗi lần gọi tiêu một lá và một ô, mỗi lần tấn công đánh dấu một quân. Không có sát thương từ hiệu ứng, khóa cả tay, khóa cả lượt hay phá kho. Cấu trúc hiện tại loại bỏ chuỗi triệu hồi vô hạn và thắng bằng sát thương ngay lượt 1. Không suy rộng điều đó thành bảo đảm cho mọi tổ hợp ở lượt 2 hoặc lá bổ sung sau này.

## 8. Hết bài, đồng hồ và kết nối

- Chỉ thua khi phải rút mà không đủ bài, kể cả rút do hiệu ứng. Rút lá cuối cùng vẫn hợp lệ. Nếu rút thất bại, dừng trước hồi LP hoặc phản ứng tiếp theo.
- Mỗi lượt dùng chung 90 giây. Vào chiến đấu không cấp thêm giờ. Chạm đúng hạn cũng tính hết giờ. Lần đầu tự kết lượt. Hết giờ ở hai lượt cá nhân liên tiếp bị xử thua. Kết lượt chủ động đặt lại số lần hết giờ của người đó. Có thể đầu hàng kể cả trong lượt máy.
- Chơi máy cho phép dừng đồng hồ và máy khi mở hướng dẫn, lịch sử, xem chồng bài, chi tiết hoặc hộp thoại. Chọn lá ngay trên sân không dừng. Chuyển tab không phải thao tác tạm dừng, đồng hồ xét thời gian trôi khi quay lại. Tải lại trang bỏ ván đang chơi.
- **Khi tích hợp PvP**, máy chủ giữ bộ bài, hạt xáo, thời gian và bản trạng thái đầy đủ. Dùng `presence` để ghi nhận ngắt hoặc nối lại, `settle` trước mỗi lệnh và tại hạn gần nhất. Không dừng lượt khi ngắt mạng. Mỗi lần mất kết nối liên tục có 30 giây để trở lại. Báo mất lặp không gia hạn. Hết cửa sổ bị xử thua kể cả chưa đến lượt. Nếu cả hai cùng mất, xét hạn sớm hơn. Hai hạn kết nối bằng nhau thì mã hiện tại ưu tiên xử lý ghế 0 trước, một quyết định kỹ thuật cần chốt lại trước khi đấu xếp hạng.
- Khi hạn lượt trùng hạn kết nối, xử lý hết giờ và bước rút trước, giữ nguyên kết quả nếu ván đã kết thúc. Kết nối lại trước hạn nhận `viewFor` mới gồm dữ liệu công khai và tay của chính họ, không có kho, tay địch hay danh tính bẫy úp bên kia. Hạt xáo của bản offline phục vụ tái lập thử nghiệm. Bản PvP cần nguồn ngẫu nhiên và lưu trạng thái do máy chủ kiểm soát, xác thực ghế, truyền tin và kiểm tra dữ liệu mạng. Không có máy chủ đang hoạt động.

## 9. Giao diện và kiểm chứng

Viền xanh đánh dấu lá và ô hợp lệ. Kiếm vàng báo quân có thể đánh. Khi chọn, tóm tắt hiệu ứng ở một bên, thao tác và lý do chưa hợp lệ ở bên còn lại. Chạm quân hoặc thả lá vào ô, phóng to để đọc chữ. Khi chuyển sang chiến đấu, giao diện tự chọn quân nếu chỉ có một quân hợp lệ. Khi bỏ qua đòn hoặc để trống sân dù còn cách gọi, người chơi có cơ hội hủy thao tác. Phím Escape bỏ chọn hoặc mở tạm dừng. Tắt âm thanh hay giảm chuyển động không đổi kết quả.

Luật chuẩn nằm ở [trạng thái](../src/engine/model.ts), [điều kiện hợp lệ](../src/engine/rules.ts), [xử lý lệnh](../src/engine/match.ts) và [kết nối](../src/engine/session.ts). Mức cộng 200, sương ở lượt 2, số ô, 24 lá, thời hạn, thứ tự bẫy và giới hạn bản sao là thông số thiết kế của v1. Đo các thay đổi này riêng trong vòng thử tiếp theo, giữ nguyên các luật nền về LP, rút, triệu hồi và chiến đấu. [Kết quả thử](testing.md)
