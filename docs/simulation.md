# Kết quả mô phỏng

Bàn thử này có 5 ô quái + 5 ô phép/bẫy mỗi bên. Các trị số lá và bộ 24 lá giữ nguyên.

Chạy `npm run balance -- 1000 --save` để tái tạo tệp này. Mỗi cặp dùng 1000 hạt xáo bài, mỗi hạt đánh hai ván đổi bên đi trước với hai tay mở đầu giữ nguyên. Có cả bốn cặp cùng phe. Máy hai bên dùng cùng chính sách trong [ai.ts](../src/engine/ai.ts), đi ngay và không xem bài úp hay tay đối phương.

## Tỉ lệ thắng theo hàng

| Phe | Dệt Trăng | Vân Lộc | Nhật Vệ | Hải Cơ | Khác phe |
|:--|--:|--:|--:|--:|--:|
| Dệt Trăng | 50.0% | 44.0% | 51.1% | 49.1% | **48.1%** |
| Vân Lộc | 56.0% | 50.0% | 55.5% | 52.9% | **54.8%** |
| Nhật Vệ | 48.9% | 44.5% | 50.0% | 57.6% | **50.4%** |
| Hải Cơ | 50.9% | 47.1% | 42.4% | 50.0% | **46.8%** |

Đường chéo tính cả hai ghế nên luôn bằng 50%. Mỗi ô khác phe có 2000 ván. Cột cuối gộp ba đối thủ khác nhau, mỗi đối thủ có cùng trọng số.

## Ảnh hưởng của thứ tự đi

Chỉ tính đấu khác phe. Mỗi phe có 3000 ván cho mỗi thứ tự đi. Cột cuối tính số ván phe đó thua do rút hụt chia cho tổng số ván của phe đó.

| Phe | Thắng khi đi trước | Thắng khi đi sau | Thua do hết bài |
|:--|--:|--:|--:|
| Dệt Trăng | 42.2% | 53.9% | 1.6% |
| Vân Lộc | 50.3% | 59.3% | 0.0% |
| Nhật Vệ | 45.2% | 55.5% | 0.0% |
| Hải Cơ | 42.7% | 50.8% | 0.5% |

## Nhịp trận

- 20000 trận. Bên đi trước thắng 45.8%. Hết bài chiếm 1.0%.
- 11.68 lượt đơn mỗi trận. P10 / P50 / P90 lần lượt là 6 / 10 / 20. Khoảng quan sát 2–40 lượt.
- 1 ván kết thúc trước lượt 3. 3.2% kết thúc trong bốn lượt đầu. 1.8% tay mở đầu không có quái gọi thường.
- Trung bình mỗi trận có 11.75 đòn, 3.36 lượt triệu hồi đặc biệt và 2.43 lần lật bẫy.

## Cơ cấu bộ khởi đầu

| Phe | Quái | Phép | Bẫy | Gọi thường được | Thiếu quái thường | Có bẫy | Có chủ lực | Đủ bộ ba |
|:--|--:|--:|--:|--:|--:|--:|--:|--:|
| Dệt Trăng | 13 | 7 | 4 | 11 | 3.0% | 63.5% | 38.0% | 4.8% |
| Vân Lộc | 14 | 6 | 4 | 12 | 1.9% | 63.5% | 38.0% | 6.9% |
| Nhật Vệ | 14 | 6 | 4 | 12 | 1.9% | 63.5% | 38.0% | 4.8% |
| Hải Cơ | 14 | 6 | 4 | 12 | 1.9% | 63.5% | 38.0% | 3.4% |

Bốn cột cuối là xác suất lý thuyết trong năm lá đầu, trước mọi hiệu ứng. Tính bằng tích các lần rút không hoàn lại và nguyên lý bao hàm loại trừ. Đủ bộ ba nghĩa là có ít nhất một bản của từng lá trong phối hợp gợi ý, không tính các cách phối hợp tương đương.

Mô phỏng đo hành vi của một máy theo luật cố định, không dự báo tỉ lệ thắng của người chơi. Các cặp dùng lại hạt nên không coi toàn bộ ván là phép thử độc lập. Không suy ra thời lượng thực từ tốc độ máy.
