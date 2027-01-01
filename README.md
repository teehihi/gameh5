# Game H5 · Đấu bài chiến thuật 1v1

Bản chơi thử tiếng Việt cho máy tính và điện thoại ngang. Chọn một trong bốn phe trên quần đảo trôi, chỉnh bộ 24 lá rồi đấu với máy. Mỗi lượt, một **Cột Triều** sáng lên và tăng 200 ATK lẫn DEF cho quân ở đó của cả hai bên. Bạn có thể lấy lợi thế ngay hoặc đặt quân thủ vào cột sẽ sáng khi đối thủ hành động.

![Bến Giao Triều trên màn hình ngang](docs/screenshots/realms-five-landscape.jpg)

[Tải mã nguồn bản Living Duel (ZIP)](https://github.com/teehihi/gameh5/archive/refs/heads/feat/tidebound-living-duel.zip) · [Luật và sơ đồ lượt](docs/game-design.md) · [Danh mục 44 mẫu](docs/card-list.md) · [Kết quả kiểm thử](docs/testing.md)

## Chạy trên máy

Dùng Node.js 24 hoặc Node.js 22 từ 22.16, kèm npm. Thực hiện từ thư mục chứa `package.json`. Nếu đã tải ZIP, giải nén và bỏ qua hai lệnh đầu.

```sh
git clone --branch feat/tidebound-living-duel https://github.com/teehihi/gameh5.git
cd gameh5
npm ci
npm run dev
```

Mở địa chỉ Vite in trong terminal, thường là `http://localhost:5173/`. Không cần tài khoản, khóa API hay máy chủ trò chơi.

### Hai cách chơi ngoại tuyến

- **Một tệp HTML.** Chạy `npm run portable`, rồi mở `dist/gameh5-offline.html` trong trình duyệt trên máy tính. Tệp này chứa trò chơi, chữ, tranh và thông báo giấy phép. Có thể chép riêng tệp sang máy khác. Trình xem trước tệp trên điện thoại có thể không chạy JavaScript. Khả năng lưu thiết lập của tệp cục bộ tùy trình duyệt.
- **PWA.** Chạy `npm run build` rồi `npm run preview`. Mở địa chỉ localhost được in ra, đợi lần tải đầu và cài bộ nhớ đệm hoàn tất trước khi ngắt mạng. Để chơi trên điện thoại qua mạng, phục vụ nội dung `dist/` bằng HTTPS. Địa chỉ HTTP của máy khác trong mạng LAN có thể chơi trực tuyến nhưng thường không hỗ trợ service worker. Bản dev không bật service worker. Không mở trực tiếp `dist/index.html` bằng giao thức tệp.

## Chơi ván đầu

1. Ở **Đấu trường**, chọn Nhật Vệ để thử phòng thủ hoặc Vân Lộc để thử gọi nhiều quân. Nút **Sử ký bộ bài** mở ba chương lore của phe; **Xem bộ bài** giải thích cách phối hợp. Thiết lập cho phép chọn máy, bên đi trước và tốc độ máy.
2. Chọn **Vào trận**. Mỗi bên có 4.000 LP và năm lá. Bên mở trận không rút thêm, không tấn công ở lượt 1. Từ lượt sau, mỗi bên tự rút một lá đầu lượt của mình.
3. Chạm lá có viền sáng, chọn **Công** hoặc **Thủ**, rồi chạm ô sáng. Có thể kéo thả bằng chuột hoặc cảm ứng. Chọn lá mờ để xem lý do. Một lượt có một lần gọi thường và có thể gọi đặc biệt nhiều lần khi thỏa điều kiện, còn chỗ trong năm ô quái mỗi bên.
4. Đặt bẫy úp ở hàng sau. Từ lượt kế, bẫy phù hợp tự lật. Phép tức thì dùng trực tiếp từ tay. Phép duy trì dùng chung năm ô hàng sau với bẫy; kho bài và khu đã dùng ở hai bệ riêng.
5. Chọn **Chiến đấu** để khóa bước chuẩn bị, chọn quân có kiếm vàng rồi chạm đích đỏ. Bẫy có thể thay đổi dự báo. Khi đối phương hết quái, đánh vào chân dung. Riêng lượt 2, sương chỉ cho quân ở cột sáng đánh trực tiếp. Đánh quái không bị giới hạn theo cột.
6. Chọn **Kết lượt**. Mỗi lượt có 90 giây. Bạn thua khi hết giờ hai lượt liên tiếp của mình, không đủ lá khi phải rút, đầu hàng hoặc LP về 0. Mở hướng dẫn, lịch sử, chi tiết hoặc tạm dừng sẽ dừng cả máy lẫn đồng hồ trong chế độ offline.

Chạm quái trên sân và mở **Xem chi tiết** để đọc nguồn từng thay đổi chỉ số. Nút đếm lá trên avatar của bạn mở cả tay. **Bộ sưu tập** tìm được tên không dấu. **Xây bộ bài** cho phép chỉnh, lưu hoặc phục hồi bộ gốc từng phe. Trình duyệt lưu bộ và tùy chọn bằng `localStorage` nếu được phép. Tải lại trang sẽ bỏ ván đang chơi.

## Tranh và giao chiến

Bốn phe có **44 tranh manga** gắn với 12 chương Sử ký. Hồ Ly Chuông Ngọc và Càng Kẹp Đồng có mô hình 3D thật. Các lá khác dùng minh họa 2D. Hoạt ảnh lấy kết quả từ luật đã xử lý và không trừ LP thêm lần nào. Xem [nghiên cứu chuyển động](docs/manga-motion.md) và [nguồn mỹ thuật](docs/identity.md).

![Tranh theo từng hàng Dệt Trăng, Vân Lộc, Nhật Vệ và Hải Cơ](docs/screenshots/manga-44.webp)

## Living Duel · quái sống, âm thanh và va chạm

Hai mô hình Hồ Ly Chuông Ngọc và Càng Đồng có các khớp rời chuyển động thực sự trên sân: đuôi, tai, chân, chuông, càng và hai ngón càng. Triệu hồi nhô từ lá bài; đánh có nhịp lấy đà, chạm đích, phản ứng và trở về. 27 âm thanh gốc ngắn được tổng hợp ngay trong trình duyệt, cùng các nét hiệu ứng riêng cho bốn phe. [Chi tiết kỹ thuật và cách kiểm thử](docs/living-duel.md). Bộ 44 tranh manga giữ nguyên.

## Bến Giao Triều và sử ký bốn cõi

Bàn đấu có năm ô quái + năm ô phép/bẫy mỗi bên, Cột Triều xoay qua năm cột. Đọc sử ký 12 chương, mỗi lá trong 44 mẫu có vai trò và xuất xứ riêng. [Tổng quan thế giới và sân đấu](docs/realms-and-five-lanes.md)

## Giao diện thực tế

![Cả hai tuyến quái đầy năm ô, mobile ngang](docs/screenshots/realms-five-landscape.jpg)

| Màn hình | Ảnh từ bản production 5+5 |
|---|---|
| Sử ký | [Desktop](docs/screenshots/realms-chronicle-desktop.jpg) · [Mobile ngang](docs/screenshots/realms-chronicle-landscape.jpg) |
| Trận đấu 10 quái | [Desktop](docs/screenshots/realms-five-desktop.jpg) · [Mobile ngang](docs/screenshots/realms-five-landscape.jpg) |
| Lore của Hồ Ly | [Chi tiết lá](docs/screenshots/realms-fox-lore.jpg) |

## Tài liệu bàn giao

| Nội dung | Nơi xem |
|---|---|
| Phân tích năm dòng game, định vị và thử nghiệm cơ chế sân | [Nghiên cứu](docs/research.md) |
| GDD v1, sơ đồ lượt, chiến đấu, ưu tiên bẫy, mất kết nối | [Luật chính thức của bản thử](docs/game-design.md) |
| Tám tên đề xuất, ba hướng mỹ thuật, cốt truyện, tài sản và rủi ro IP | [Nhận diện](docs/identity.md) · [Tranh](public/art) · [Khung và biểu tượng](public/ui) |
| Bốn bộ, chuỗi phối hợp, cách đối phó, giới hạn và xác suất | [Phân tích](docs/decks.md) · [44 mẫu lá](docs/card-list.md) · [20.000 ván máy](docs/simulation.md) |
| Dữ liệu có thể sửa và hợp đồng dữ liệu | [Thẻ](src/data/cards.json) · [Bộ](src/data/decks.json) · [Schema thẻ](docs/cards.schema.json) · [Schema bộ](docs/decks.schema.json) |
| Kiểm chứng và giới hạn | [Bến Giao Triều](docs/realms-and-five-lanes.md) · [Kiểm thử Atelier](docs/arena-polish.md) · [Các phép thử bản gốc](docs/testing.md) · [Giấy phép thành phần](public/third-party-licenses.txt) |

## Kiểm thử và thay đổi dữ liệu

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npm run balance -- 1000
```

- `npm run check` chạy ESLint, kiểm tra JSON và tài liệu sinh tự động, Vitest, TypeScript cùng bản build Vite. Có thể chạy riêng `npm run lint`, `npm run validate`, `npm test` và `npm run build`.
- `npm run test:e2e` dựng cả bản PWA và HTML độc lập, tự mở máy chủ xem thử cổng 4187 rồi chạy Playwright desktop và cảm ứng ngang. Xem [hướng dẫn chạy thêm Firefox, WebKit và chụp lại ảnh](docs/testing.md).
- Sau khi sửa thẻ, chạy `npm run validate -- --export` để tái tạo schema và danh mục. Chạy `npm run balance -- 1000 --save` để cập nhật báo cáo. Đổi thứ tự đi trước trên cùng tay mở đầu để giảm ảnh hưởng của hạt xáo bài.

**Bản Bến Giao Triều.** 56 Vitest đạt; sáu ca browser mới chạy thật trên Chromium desktop và cảm ứng ngang, kiểm tra đúng năm ô của từng hàng, bảy kích thước, 10 quái trên sân và 12 chương lore. 20.000 ván máy có trung vị 10 lượt đơn; tỷ lệ thắng khi đấu khác phe 46,8%–54,8%, bên đi trước 45,8%. Xem [kết quả thử mới](docs/realms-and-five-lanes.md) và [mô phỏng](docs/simulation.md). Chưa đo FPS hoặc cân bằng với người thật trên điện thoại vật lý. Máy không có WebGL2 tự giữ thẻ 2D; nếu trình duyệt dùng bộ dựng hình bằng CPU gây chậm, mở Tạm dừng → Mô hình triệu hồi · 3D để chuyển sang 2D mà không đổi luật. Có thể bật lại bất cứ lúc nào.

## Kiến trúc và phạm vi

[Rule engine](src/engine) là TypeScript thuần. `newMatch` nhận hai bộ, hạt xáo, thời gian và thứ tự. `legal` sinh lệnh hợp lệ. `submit` kiểm tra ghế, phiên bản và thời hạn. `tick` xử lý hết giờ. `viewFor` ẩn bài và `presence`, `settle` xử lý cửa sổ nối lại ở mức mô hình. Dữ liệu không chứa mã thực thi. React điều khiển [sảnh và bộ bài](src/ui), [trận đấu](src/battle), [CSS và hiệu ứng](src/styles). Phông chữ, tranh và biểu tượng phục vụ từ cùng bản build.

Bản thử đấu máy tại chỗ, không có dịch vụ PvP, ghép trận, tài khoản, gacha hay cửa hàng. Nếu đóng gói Capacitor sau này, dùng bản build web, kiểm tra vùng an toàn, thao tác quay lại, vòng đời ứng dụng và lưu dữ liệu trên thiết bị thật. Bản PvP tương lai cần đồng hồ, xáo bài, xác thực và lưu trạng thái do máy chủ kiểm soát.

## Quyết định còn mở

- Chọn tên quốc tế sau khi thử phát âm và tra cứu nhãn hiệu tại thị trường dự kiến. **Chưa chốt tên thương mại.**
- Đo với người thật trước khi chốt 24 lá, giới hạn bản sao, mức +200, sương lượt 2, năm ô hàng sau, mật độ quái và ưu tiên bẫy tự động.
- Kiểm tra lại chênh lệch đi trước, cặp Nhật Vệ gặp Hải Cơ, thời lượng 90 giây và quy tắc hai lần hết giờ.
- Xác nhận chính sách hai bên cùng mất kết nối và cửa sổ 30 giây trước khi làm PvP. Chọn thiết bị mục tiêu, cách phân phối và quy trình duyệt quyền tài sản trước khi phát hành.
