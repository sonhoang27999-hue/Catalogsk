# Sửa dữ liệu catalog (rà soát 10/12/2026)

Tài liệu cho người nhập liệu trong trang quản trị catalog. Phần 1 là quy ước, áp dụng cho mọi xe thêm mới. Phần 2 là danh sách chỗ cần sửa ở các xe đang có.

Mọi lần sửa đều ghi vào mục **Lịch sử** của trang quản trị và quay lại được. **Xoá thì không quay lại được**: chuyển hết sản phẩm sang chỗ mới rồi mới xoá.

Từ bản 10/12, sửa tên hãng, đời xe, năm sản xuất **không còn đổi đường dẫn**. Link từ sklight.vn và link đã gửi khách vẫn mở được.

## 1. Quy ước khi thêm xe

### Tên đời xe
- Dạng "Tên xe năm đầu-năm cuối". Đời đang bán thì ghi "nay". Ví dụ: `Camry 2019-2024`, `CRV 2024-nay`.
- Năm theo **năm bán tại Việt Nam**, không theo năm của Mỹ.
- Dùng gạch ngang thường `-`.
- Giữ cách viết khách hay gõ: `CRV`, `HRV`, `CX5`, `VF3`. Ô tìm kiếm chỉ tìm đúng chuỗi chữ: viết "CR-V" thì khách gõ "crv" không thấy.
- Hai đời xe khác form (khác taplo, khác ốp cửa) thì tách **hai đời xe**, không để chung một trang.
- Khi hãng ra đời mới: đổi "nay" của đời cũ thành năm cuối, rồi thêm đời mới.
- Mỗi xe chỉ một trang. Không tạo đời xe mang tên hãng (ví dụ "Lexus" trong hãng Lexus).

### Tên năm sản xuất
Tầng dưới đời xe. Nếu chỉ có một, đặt trùng tên đời xe.

### Tên sản phẩm
- Ghi rõ món và số chi tiết: `Ốp Taplo`, `Vành loa 6 inch (4 chi tiết)`, `Gói 22 chi tiết`.
- Không lặp đoạn chung như "( 21 đến 33 chi tiết )".
- Kiểu dùng chung ghi rõ `S2Pro` hoặc `S3Pro` trong tên.
- Xếp thứ tự: gói ốp theo xe từ ít đến nhiều chi tiết, rồi món lẻ, rồi bộ dùng chung.

### Ảnh và link
- Mỗi sản phẩm có ảnh của SK. Không dán link ảnh từ trang khác (Bing, kho ảnh shop khác): ảnh có thể mất bất cứ lúc nào và dính bản quyền.
- Xe có trang trên sklight.vn thì điền link dạng `https://sklight.vn/mau-xe/.../` để hiện nút "Xem sản phẩm lên xe thực tế".

### Giá
Giá catalog là giá đúng, đã gồm VAT và công lắp. Đổi giá khuyến mãi thì đổi cùng lúc với web.

## 2. Đổi tên đời xe (đường dẫn giữ nguyên)

Làm sau khi bản 10/12 đã lên Vercel. Đổi cả tên năm sản xuất bên dưới và phần xe + năm trong tên sản phẩm.

| Đường dẫn | Tên hiện tại | Tên mới | Ghi chú |
|---|---|---|---|
| toyota/camry-19-24 | Camry 19-24 | Camry 2019-2024 | |
| toyota/camry-25 | Camry 25 | Camry 2025-nay | |
| toyota/corolla-altis | Corolla Altis | Corolla Altis 2022-nay | Tên sản phẩm đang ghi 2020-2023 |
| toyota/corolla-cross | Corolla Cross | Corolla Cross 2020-nay | |
| toyota/fortuner | Fortuner | Fortuner 2017-nay | |
| toyota/inova | Inova | Innova 2016-2023 | Chuyển 2 món "Innova Cross" sang đời xe mới |
| *(mới)* | | Innova Cross 2023-nay | |
| honda/city-21-26 | City 21-26 | City 2021-nay | **Chờ chủ**: bộ hiện tại có vừa City nâng cấp 10/2026 không |
| honda/civic-gen-10 | Civic gen 10 | Civic 2016-2021 | |
| honda/civic-gen-11 | Civic gen 11 | Civic 2022-nay | |
| honda/crv-18-23 | CRV 18-23 | CRV 2018-2023 | |
| honda/crv-24-27 | CRV 24-27 | CRV 2024-nay | |
| honda/hrv-22-25 | HRV 22-25 | HRV 2022-nay | |
| honda/accord-19-24 | Accord 19-24 | Accord 2019-2025 | Honda VN ngừng bán Accord đầu 2026 |
| mazda/cx5-cx8-18-24 | Cx5-Cx8 18-24 | CX5 - CX8 2018-nay | |
| mazda/mazda3-15-19 | Mazda3 15-19 | Mazda3 2015-2019 | |
| mazda/mazda3-20-24 | Mazda3 20-24 | Mazda3 2020-nay | |
| ford/next-gen-22-25 | Next Gen 22-25 | Ranger 2022-nay | |
| ford/everest | Everest | Everest 2022-nay | **Chờ chủ** xác nhận đời |
| lexus/lexus-es | Lexus ES | Lexus ES 2018-2025 | |
| lexus/lexus-rx | Lexus RX | Lexus RX 2016-2022 | Chuyển món "RX 2023 - 2025" sang đời xe mới |
| *(mới)* | | Lexus RX 2023-nay | |
| hyundai/elantra | Elantra | Elantra 2022-nay | Sửa "Huyndai" trong tên sản phẩm |
| mg/mg5-2022-2025 | MG5 2022 - 2025 | MG5 2022-nay | |
| mitsubishi/xpander-2022-2025 | Xpander 2022 - 2025 | Xpander 2022-nay | |
| mitsubishi/xpander-2017-2021 | Xpander 2017-2021 | Xpander 2018-2022 | |
| mercedes/mercedes-c-glc-w205-w253 | Mercedes C/GLC (w205/w253) | Mercedes C W205 / GLC X253 | GLC là mã X253 |
| vinfast/limo-greenmvp | Limo greenMVP | Limo Green | |
| bmw/bmw | BMW | **Chờ chủ** | Bộ cho BMW đời nào |
| porsche/... | Panamera / Macan / Cayenne | **Chờ chủ** | Bộ cho đời nào |

## 3. Sửa sản phẩm và dòng xe

Ưu tiên: **Cao** (khách đọc sai giá hoặc món), **Vừa** (trông lộn xộn), **Thấp**.

| Chỗ | Đang sai | Sửa thành | Ưu tiên |
|---|---|---|---|
| toyota/camry-19-24 | 3 món tên "… - 1 / 2 / 4 chi tiết", chỉ ảnh mới biết là gì | `Ốp Taplo`, `Loa Taplo`, `Vành loa 6 inch (4 chi tiết)` | Cao |
| toyota/camry-19-24 | Món 2,7 tr: ảnh ghi "Ốp Taplo", web ghi "Ốp Yên Ngựa" | **Chờ chủ xác nhận** | Cao |
| mazda/mazda3-20-24 | Hai gói "21 chi tiết": 4,8 tr và 7,6 tr | Gói 7,6 tr giữ "Gói 21 chi tiết"; gói 4,8 tr **chờ chủ xác nhận** (giá trùng S2Pro 18 chi tiết) | Cao |
| Mọi dòng có cả ốp theo xe và dùng chung | Trộn chung, thứ tự lộn xộn | Xếp theo quy ước ở phần 1 | Vừa |
| Honda | Hai trang City: "City 21-26" và "Honda City 2021-2026" | Chuyển sản phẩm còn thiếu sang "City 21-26", rồi xoá trang thứ hai | Vừa |
| toyota/corolla | Gộp sản phẩm của Altis và Cross | Kiểm hai trang riêng đã đủ, rồi xoá | Vừa |
| Lexus, MG, Mitsubishi, Mercedes, Porsche | Mỗi hãng có đời xe mang tên hãng, lặp sản phẩm, không ảnh | Chuyển món còn thiếu sang đúng đời xe, rồi xoá | Vừa |
| Danh mục "Khác" | Chứa S2Pro/S3Pro y hệt "Dùng chung mọi xe" | Xoá sau khi kiểm | Vừa |
| Tên sản phẩm | "Inova", "Huyndai", "Cx5-Cx8", "21chi tiết", "RX 2016 - 2022 - RX chi tiết" | Theo quy ước | Vừa |
| S2Pro (10 món), S3Pro (6 món) | Không có ảnh | Dùng tờ ảnh 12 gói trên sklight.vn | Cao |
| Món "Điều khiển bằng giọng nói AI" | Hầu như không có ảnh | Thêm một ảnh dùng chung | Vừa |
| Khoảng 99/200 thẻ | "Hình sản phẩm chưa có" | Thêm ảnh SK | Vừa |
| Toyota (ảnh Bing), Honda (ảnh shop khác) | Ảnh ngoài, đã hỏng một phần | Thay ảnh SK | Vừa |
| 24/44 đời xe | Chưa có nút "Xem sản phẩm lên xe thực tế" | Điền link `/mau-xe/.../` nếu web có trang | Thấp |
| Mục "Tesssss" | Mục thử còn sót | Kiểm rồi xoá | Thấp |

## 4. Tên mẫu xe trên sklight.vn lệch năm (để sửa tiêu đề trong WordPress nếu muốn)

Chỉ sửa tiêu đề, **không đổi đường dẫn** của trang web.

| Trên web | Nên ghi |
|---|---|
| Camry 2018-2024 | Camry 2019-2024 |
| Mazda 3 2019-2025 | Mazda 3 2020-nay |
| LEXUS ES Gen 6 | Lexus ES thế hệ 7 (2018-2025) |

Các mẫu xe khác trên web: so tên với bảng ở phần 2.
