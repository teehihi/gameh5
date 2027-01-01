# Kết quả mô phỏng

Chạy `npm run balance -- 1000 --save` để tái tạo tệp này. Mỗi cặp dùng 1000 hạt xáo bài, mỗi hạt đánh hai ván đổi bên đi trước với hai tay mở đầu giữ nguyên. Có cả bốn cặp cùng phe. Máy hai bên dùng cùng chính sách trong [ai.ts](../src/engine/ai.ts), đi ngay và không xem bài úp hay tay đối phương.

## Tỉ lệ thắng theo hàng

| Phe | Dệt Trăng | Vân Lộc | Nhật Vệ | Hải Cơ | Khác phe |
|:--|--:|--:|--:|--:|--:|
| Dệt Trăng | 50.0% | 46.8% | 51.5% | 46.8% | **48.3%** |
| Vân Lộc | 53.3% | 50.0% | 54.4% | 50.4% | **52.7%** |
| Nhật Vệ | 48.5% | 45.6% | 50.0% | 56.1% | **50.1%** |
| Hải Cơ | 53.3% | 49.6% | 43.9% | 50.0% | **48.9%** |

Đường chéo tính cả hai ghế nên luôn bằng 50%. Mỗi ô khác phe có 2000 ván. Cột cuối gộp ba đối thủ khác nhau, mỗi đối thủ có cùng trọng số.

## Ảnh hưởng của thứ tự đi

Chỉ tính đấu khác phe. Mỗi phe có 3000 ván cho mỗi thứ tự đi. Cột cuối tính số ván phe đó thua do rút hụt chia cho tổng số ván của phe đó.

| Phe | Thắng khi đi trước | Thắng khi đi sau | Thua do hết bài |
|:--|--:|--:|--:|
| Dệt Trăng | 43.6% | 53.0% | 4.4% |
| Vân Lộc | 48.4% | 56.9% | 0.0% |
| Nhật Vệ | 44.7% | 55.5% | 0.0% |
| Hải Cơ | 45.2% | 52.7% | 1.9% |

## Nhịp trận

- 20000 trận. Bên đi trước thắng 46.0%. Hết bài chiếm 3.0%.
- 13.32 lượt đơn mỗi trận. P10 / P50 / P90 lần lượt là 6 / 12 / 23. Khoảng quan sát 3–40 lượt.
- 0 ván kết thúc trước lượt 3. 2.2% kết thúc trong bốn lượt đầu. 1.8% tay mở đầu không có quái gọi thường.
- Trung bình mỗi trận có 12.43 đòn, 3.38 lượt triệu hồi đặc biệt và 2.42 lần lật bẫy.

## Cơ cấu bộ khởi đầu

| Phe | Quái | Phép | Bẫy | Gọi thường được | Thiếu quái thường | Có bẫy | Có chủ lực | Đủ bộ ba |
|:--|--:|--:|--:|--:|--:|--:|--:|--:|
| Dệt Trăng | 13 | 7 | 4 | 11 | 3.0% | 63.5% | 38.0% | 4.8% |
| Vân Lộc | 14 | 6 | 4 | 12 | 1.9% | 63.5% | 38.0% | 6.9% |
| Nhật Vệ | 14 | 6 | 4 | 12 | 1.9% | 63.5% | 38.0% | 4.8% |
| Hải Cơ | 14 | 6 | 4 | 12 | 1.9% | 63.5% | 38.0% | 3.4% |

Bốn cột cuối là xác suất lý thuyết trong năm lá đầu, trước mọi hiệu ứng. Tính bằng tích các lần rút không hoàn lại và nguyên lý bao hàm loại trừ. Đủ bộ ba nghĩa là có ít nhất một bản của từng lá trong phối hợp gợi ý, không tính các cách phối hợp tương đương.

Mô phỏng đo hành vi của một máy theo luật cố định, không dự báo tỉ lệ thắng của người chơi. Các cặp dùng lại hạt nên không coi toàn bộ ván là phép thử độc lập. Không suy ra thời lượng thực từ tốc độ máy.
