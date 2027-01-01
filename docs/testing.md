# Kiểm thử bản chơi v1

> Đây là hồ sơ kiểm thử bản gốc. Xem [Bến Giao Triều 5+5](realms-and-five-lanes.md) cho bản hiện tại hoặc [đợt Atelier](arena-polish.md) cho lần trước.

Đợt kiểm tra cuối chạy ngày 31/12/2026 UTC, tức rạng sáng 01/01/2027 tại Việt Nam. [Mã ứng dụng đã kiểm tra](https://github.com/teehihi/gameh5/tree/b8f844fbe1bd38eaaabd81e7358290eb29039bd3) dùng Node.js 24.22.3, npm 11.19.1, TypeScript 5.9.3, Vite 8.4.6, Vitest 4.1.12 và Playwright 1.60.0 trên Linux. Bộ cài lấy từ `package-lock.json` trong một bản sao mới của kho.

## Kết quả

| Hạng mục | Kết quả quan sát |
|---|---|
| `npm ci` | Cài 196 gói. npm có cảnh báo xét duyệt script cài đặt của esbuild. Các bước sau chạy được với cấu hình mặc định. |
| `npm run lint` và `npm run validate` | Không có cảnh báo ESLint. Cả 44 mẫu, bốn bộ 24 lá, tham chiếu hình, schema và danh mục sinh tự động đều qua kiểm tra. |
| `npm test` | 55 ca đạt trong 6 tệp. Có thử cả lệnh không hợp lệ, trạng thái ẩn và các hạn thời gian trùng nhau. |
| `npm run build` | Kiểm tra kiểu và dựng production thành công. Gói JavaScript 416,41 kB trước nén, 127,37 kB sau gzip. |
| `npm run portable` | Dựng được một tệp HTML 4.717.973 byte. Kết quả từ bản sao mới trùng từng byte với bản đóng gói ban đầu. |
| `npm audit --audit-level=moderate` | npm báo 0 lỗ hổng trong lần tra cứu này. Đây chỉ là kết quả cho các gói đã cài. |
| `npm run balance -- 1000 --save` | Chạy lại 20.000 ván cho cùng [báo cáo 3+2 lưu trữ](simulation-atelier.md). 0 ván kết thúc trước lượt 3, trung vị 12 lượt đơn, bên đi trước thắng 46,0%. |

### Trình duyệt

Mỗi cấu hình đăng ký 14 ca. **51 ca đạt, 5 ca không áp dụng, 0 ca lỗi** trên bốn cấu hình. Hai dòng Chromium cũng là phạm vi của lệnh mặc định. Bảng chỉ tính mỗi cấu hình một lần.

| Cấu hình Playwright | Kích thước ban đầu | Đạt | Bỏ qua có điều kiện |
|---|---|---:|---|
| Chromium · desktop | 1440 × 900 | 13 | 1 ca kéo bằng cảm ứng |
| Chromium · landscape | 844 × 390 cảm ứng | 13 | 1 ca kéo bằng chuột |
| Firefox · desktop | 1440 × 900 | 13 | 1 ca kéo bằng cảm ứng |
| WebKit · mobile | 844 × 390 cảm ứng | 12 | 1 ca kéo bằng chuột và 1 ca dùng giao thức cảm ứng riêng của Chromium |

Thao tác chạm thông thường chạy trên cả hai cấu hình cảm ứng. Kéo bằng chuột có thử thả sai hàng rồi thả đúng. Kéo cảm ứng đi từ lúc đặt ngón tay qua 15 điểm di chuyển tới khi nhả. Ca xoay màn hình bật chuyển động, đổi lần lượt 667 × 375 → 320 × 568 → 390 × 844 → 568 × 320 và đo nút điều khiển theo khung nhìn. Các ca khác ưu tiên giảm chuyển động để ổn định thời gian.

Trên bản dev, kiểm tra bổ sung với Chromium bật hiệu ứng ở 568 × 320, 667 × 375, 740 × 360, 844 × 390, 390 × 844, 1280 × 720 và 1920 × 1080. Cả bảy khung đều đi được từ hướng dẫn tới gọi quân thủ, gọi chủ lực, xem chỉ số, kết lượt, đầu hàng và trở về sảnh. Đã sửa lỗi hàng nút nằm dưới mép màn hình dọc và kiểm tra lại sau khi sửa. Đợt kiểm tra bổ sung này không cộng vào bảng trên.

### Những tình huống đã đi qua

- **Ván hoàn chỉnh.** Từ sảnh chọn phe, đối thủ và tốc độ, rồi chơi đến chiến thắng, mở lịch sử và đấu lại. Hạt xáo của Dệt Trăng gặp Nhật Vệ là 93, Vân Lộc gặp Hải Cơ là 178, Nhật Vệ gặp Vân Lộc là 509 và Hải Cơ gặp Dệt Trăng là 670. Các hạt được chọn để tới màn hình chiến thắng, không dùng tính tỉ lệ thắng. [Trình điều khiển](../e2e/driver.ts) dự đoán lệnh bằng cùng bộ luật và thao tác qua giao diện. Phép tính sát thương có kiểm tra riêng với giá trị kỳ vọng cố định.
- **Đi sau và hai bẫy.** Ở hạt 42, Dệt Trăng bắt đầu lượt 2 với sáu lá, còn 18 lá trong kho. Dùng Sổ Tơ rồi triệu hồi đặc biệt Miên Dệt Nguyệt vào cột phải. Xích Quá Tải lật, Miên còn 1.550 ATK và 1.050 DEF sau khi tính cả triều. Quyền gọi thường vẫn còn. Bảng chỉ số không lộ Xoáy Neo. Bẫy thứ hai chỉ lật khi Miên tấn công, đòn bị chặn và đã tiêu.
- **Tương tác khác.** Chọn thủ, đặt úp, đầu hàng, lọc sưu tập, xem chi tiết, thêm bớt lá, lưu, tải lại, phục hồi bộ gốc và bỏ bản nháp. Đồng hồ giả lập chạy qua 120 giây khi xem hướng dẫn và 200 giây khi xác nhận kết lượt, sau đó xét mốc 90 giây trong lúc ván đang chạy.
- **PWA.** Dựng máy chủ cục bộ riêng ở đường dẫn con `/gameh5/`, chờ service worker giành quyền điều khiển, tắt hẳn máy chủ rồi tải lại. Chromium còn bật cờ mất mạng. Kiểm tra 44 lá, giải mã năm tệp tranh, đo biểu tượng SVG và bắt đầu ván với năm lá. Danh sách bộ đệm gồm 31 tệp, tổng 3.764.199 byte trước nén, không bao gồm tệp HTML độc lập.
- **HTML độc lập.** Mở bằng `file://` trong ngữ cảnh mới, giải mã ảnh nhúng, đợi phông chữ, đo SVG, chơi hết ván Vân Lộc gặp Hải Cơ và kiểm tra không có yêu cầu tài nguyên ngoài. WebKit chặn HTTP(S) từ trước khi mở tệp và bật mô phỏng mất mạng khi vào ván. Chromium và Firefox bật mất mạng từ đầu. SHA-256 của tệp bàn giao là `1ebba9f3d155fdbbeac31467002a2ecd80e2daaf31eea78a460d112ab660e0d4`.

### Bộ luật và dữ liệu

| Nơi kiểm tra | Tình huống tiêu biểu |
|---|---|
| [Lượt và phiên](../tests/match.test.ts) | 4.000 LP, năm lá, bỏ rút và cấm đánh đúng lượt 1, đổi bên, hết bộ, lọc thông tin, quá giờ, mất kết nối. |
| [Chiến đấu](../tests/combat.test.ts) | Sáu kết quả công–công và công–thủ, đòn trực tiếp, số đòn, đổi thế, tuổi và thứ tự ưu tiên của bẫy. |
| [Hiệu ứng](../tests/effects.test.ts) | Một lần gọi thường, nhiều lần gọi đặc biệt, điều kiện từng cách gọi, bẫy bắt triệu hồi đặc biệt, phép tức thì và phép duy trì. |
| [Tương tác](../tests/invariants.test.ts) | Sương sau khi dọn quân cuối, Cột Triều tính cho cả hai phía, mất nguồn cộng, 160 ván chọn ngẫu nhiên lệnh hợp lệ. Kiểm tra từng lá còn duy nhất và tổng thay đổi ATK/DEF khớp chỉ số cuối. |
| [Bốn bộ](../tests/starters.test.ts) | Dùng các lá phối hợp theo đúng điều kiện và xác minh kết quả của từng phe. |
| [Dữ liệu và máy](../tests/catalog.test.ts) | Mã trùng, bộ sai phe, giới hạn bản sao, ảnh hưởng của bài ẩn tới quyết định của máy, bảo toàn lá qua 64 ván. |

## Chạy lại

Từ thư mục gốc của kho, với Node.js và npm đã cài, chạy các lệnh sau. Cổng 4187 cần trống khi Playwright tự mở máy chủ.

```sh
npm ci
npm run check
npx playwright install chromium
npm run test:e2e
npm run balance -- 1000
```

Trên Linux mới, có thể cần quyền cài thư viện hệ thống. Để chạy thêm Firefox và WebKit, dùng lệnh sau trong shell hỗ trợ gán biến môi trường trước lệnh.

```sh
npx playwright install --with-deps chromium firefox webkit
CROSS_BROWSER=1 npm run test:e2e -- --timeout=120000
```

Có thể tách nhóm với `--project=firefox --workers=1` hoặc `--project=desktop --project=landscape --project=webkit` sau dấu `--`. Lần xác nhận dùng hai nhóm này, gồm cả thử bản build dưới đường dẫn con của một máy chủ tệp tĩnh. Xem [cấu hình](../playwright.config.ts) và [ca kiểm thử](../e2e/game.spec.ts). Khi cần chạy Playwright trên một máy chủ production đã mở, dựng `npm run portable` ở máy kiểm thử trước rồi dùng `TEST_URL=http://127.0.0.1:8080/gameh5/ npx playwright test`. Giữ dấu gạch cuối đường dẫn.

### Chụp lại giao diện

```sh
CAPTURE=1 npm run test:e2e -- e2e/capture.spec.ts
```

[Lệnh chụp](../e2e/capture.spec.ts) ghi 11 tệp JPEG vào [thư mục ảnh](screenshots). Đặt thêm `CAPTURE_DIR` để xuất sang nơi khác. Trận minh họa bắt đầu từ sảnh với hạt 700, chơi tới lượt 5 giữa Nhật Vệ và Vân Lộc rồi chọn mục tiêu và mở bảng chỉ số. Lệnh kiểm thử thông thường không thay đổi ảnh.

## Giới hạn kiểm chứng

Điện thoại được mô phỏng bằng kích thước, cử chỉ và chế độ mobile của trình duyệt. Chưa thử trên iPhone hoặc Android thật, cài lên màn hình chính, bàn phím và vùng khuyết của từng máy, hay gián đoạn do hệ điều hành đóng tiến trình. Cần thử các trường hợp này cùng hiệu năng trên máy yếu trước khi phát hành. Việc nối lại của PvP được kiểm tra bằng mô hình thời gian trong bộ luật. Bản này không có đường truyền PvP. Kết quả máy đấu máy chưa thay thế việc đo độ khó, nhịp trận và cân bằng với người thật.
