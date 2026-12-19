# VinFast Web Clone 3D — Đặc tả sản phẩm (SPEC)

> Phiên bản 1.0 · 19/12/2026 · Bài tập thực tập
> Nguồn: khảo sát trực tiếp vinfastauto.com/vn_vi và shop.vinfastauto.com/vn_vi (đã đăng nhập) ngày 19/12/2026.
> Mỗi yêu cầu có mã (`F-xx`, `NF-xx`) để PLAN và ticket tham chiếu.

---

## 1. Tổng quan

### 1.1 Mục tiêu

Dựng lại website bán hàng VinFast Việt Nam (giới thiệu sản phẩm, mua xe online, hậu mãi, trạm sạc, tài khoản), song ngữ vi/en, và **cải tiến trải nghiệm bằng 3D**. Site gốc chưa có 3D, chỉ có ảnh tĩnh đổi theo màu.

### 1.2 Hiện trạng site gốc (kết quả khảo sát)

| Hạng mục   | Site gốc                                                                                                                                         | Ghi chú cho bản clone                        |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| Kiến trúc  | 2 hệ thống: **vinfastauto.com** (Drupal: nội dung, trang xe) + **shop.vinfastauto.com** (Salesforce Commerce Cloud: đặt cọc, tài khoản, công cụ) | Gộp về **1 ứng dụng**, 1 domain              |
| Ngôn ngữ   | VN chỉ có tiếng Việt; "English" dẫn sang site các nước khác                                                                                      | Bản clone thêm `/en` thật                    |
| Font / màu | Font **Mulish**; màu chính `#1464F4`; chữ `#3C3C3C`; bo góc nút 3px                                                                              | Dùng làm design token                        |
| Bản đồ     | Google Maps                                                                                                                                      | Thay bằng Leaflet + OpenStreetMap (miễn phí) |
| Khác       | Chatbot "VinFast AI", reCAPTCHA, Google Analytics                                                                                                | Chatbot: Could; không cần reCAPTCHA thật     |

### 1.3 Người dùng

- **Khách vãng lai:** xem xe, so sánh, dự toán, tìm showroom/trạm sạc, đăng ký lái thử / tư vấn.
- **Khách có tài khoản:** đặt cọc, xem lịch sử giao dịch, xe của tôi, đặt lịch dịch vụ, gửi yêu cầu hỗ trợ.
- **Quản trị (tối giản):** xem đơn đặt cọc, lịch hẹn, yêu cầu hỗ trợ.

### 1.4 Ràng buộc bắt buộc

- Banner cố định _"Dự án thực tập — không phải website chính thức của VinFast"_; `noindex`; thanh toán **giả lập**; không thu CCCD hay thông tin thẻ thật (CCCD chỉ validate định dạng, có thể lưu dạng che).

---

## 2. Sơ đồ trang (Information Architecture)

Tiền tố `/[locale]` = `/vi` hoặc `/en`. Cột **Ưu tiên**: M = Must, S = Should, C = Could.

| #   | Route                                | Trang                                                                  | Nguồn gốc                                    | Ưu tiên |
| --- | ------------------------------------ | ---------------------------------------------------------------------- | -------------------------------------------- | ------- |
| 1   | `/`                                  | Trang chủ                                                              | `/vn_vi`                                     | M       |
| 2   | `/o-to`                              | Danh sách ô tô (mua trực tuyến)                                        | `/mua-xe-o-to-dien-truc-tuyen`               | M       |
| 3   | `/o-to/[slug]`                       | Chi tiết ô tô + **3D**                                                 | `/dat-coc-xe-vf8`…                           | M       |
| 4   | `/xe-may-dien`                       | Danh sách xe máy điện                                                  | `/mua-xe-may-dien-truc-tuyen`                | M       |
| 5   | `/xe-may-dien/[slug]`                | Chi tiết xe máy + **3D**                                               | `/xe-may-dien-vinfast-rasad`…                | M       |
| 6   | `/dat-coc/o-to`                      | Đặt cọc ô tô (3 bước)                                                  | shop `/dat-coc-o-to-dien-vinfast.html`       | M       |
| 7   | `/dat-coc/xe-may-dien`               | Đặt mua xe máy                                                         | shop `/dat-mua-xe-may-dien-vinfast`          | S       |
| 8   | `/dat-coc/ket-qua`                   | Kết quả thanh toán                                                     | —                                            | M       |
| 9   | `/lai-thu`                           | Đăng ký lái thử                                                        | shop `/dang-ky-lai-thu.html`                 | M       |
| 10  | `/dat-lich-dich-vu`                  | Đặt lịch dịch vụ bảo dưỡng                                             | shop `/dat-lich-dich-vu-bao-duong.html`      | M       |
| 11  | `/showroom-tram-sac`                 | Tìm showroom & trạm sạc (bản đồ)                                       | `/tim-kiem-showroom-tram-sac`                | M       |
| 12  | `/so-sanh`                           | So sánh xe                                                             | shop `/so-sanh-xe-vinfast`                   | S       |
| 13  | `/du-toan/lan-banh`                  | Dự toán chi phí lăn bánh                                               | shop `/chi-phi-lan-banh`                     | S       |
| 14  | `/du-toan/tra-gop`                   | Dự toán trả góp                                                        | shop `/du-toan-chi-phi-tra-gop`              | S       |
| 15  | `/du-toan/xe-may-dien`               | Tính chi phí sử dụng xe máy điện                                       | `/tinh-chi-phi-su-dung-xmd`                  | C       |
| 16  | `/pin-tram-sac/[slug]`               | Trạm sạc ô tô, thuê pin, tủ đổi pin… (nội dung)                        | `/tram-sac-oto-dien`, `/thue-pin-o-to-dien`… | S       |
| 17  | `/hau-mai/[slug]`                    | Bảo hành, bảo dưỡng, sửa chữa, cứu hộ, tài liệu (ô tô / xe máy / ebus) | `/chinh-sach-bao-hanh-oto`…                  | S       |
| 18  | `/phu-kien`                          | Danh mục phụ kiện (chỉ xem)                                            | shop `/phu-kien`                             | C       |
| 19  | `/tin-tuc`, `/tin-tuc/[slug]`        | Tin tức                                                                | `/tin-tuc/*`                                 | C       |
| 20  | `/gioi-thieu`                        | Về VinFast                                                             | `/ve-chung-toi`                              | S       |
| 21  | `/dieu-khoan`, `/chinh-sach-bao-mat` | Pháp lý                                                                | `/dieu-khoan-phap-ly`…                       | S       |
| 22  | `/tai-khoan/xe-cua-toi`              | Xe của tôi                                                             | shop `/tai-khoan/xe-cua-toi`                 | M       |
| 23  | `/tai-khoan/lich-su-giao-dich`       | Lịch sử giao dịch                                                      | shop `/lich-su-don-hang`                     | M       |
| 24  | `/tai-khoan/thong-tin`               | Thông tin cá nhân, đổi mật khẩu, email marketing                       | shop `/thong-tin-ca-nhan`                    | M       |
| 25  | `/tai-khoan/ho-tro`                  | Yêu cầu hỗ trợ                                                         | shop `/tai-khoan/yeu-cau-ho-tro`             | S       |
| 26  | `/tai-khoan/lien-he`                 | Liên hệ                                                                | shop `/tai-khoan/lien-he`                    | C       |
| 27  | `/admin`                             | Quản trị tối giản                                                      | —                                            | C       |

---

## 3. Thành phần dùng chung

### F-01 Header

- Logo · menu chính: **Giới thiệu, Ô tô, Xe máy điện, Phụ kiện xe, Dịch vụ hậu mãi, Pin và trạm sạc, Lưu trữ năng lượng** · nút "Tài khoản" · nút chính "Đăng ký lái thử" · nút hamburger.
- Header dính khi cuộn (sticky).
- **Mega menu Ô tô:** 3 tab (Xe cá nhân / Xe dịch vụ / Động cơ xăng). Mỗi xe là một card gồm ảnh, tên, số chỗ, phân khúc. Cột công cụ: So sánh xe, Đăng ký lái thử, Chi phí lăn bánh, Dự toán trả góp, Mua xe trực tuyến.
- **Mega menu Xe máy điện:** 3 tab (Cao cấp / Trung cấp / Phổ thông). Mỗi card có tên và giá "Từ … VNĐ". Công cụ: Tính chi phí sử dụng, Mua trực tuyến.
- **Mega menu Hậu mãi:** 3 nhóm (Ô tô / Xe máy điện / Ebus), mỗi nhóm có Bảo hành, Bảo dưỡng, Sửa chữa, Cứu hộ, Tài liệu, Đặt lịch dịch vụ, Tra cứu xưởng.
- **Mega menu Pin & trạm sạc:** Ô tô (Trạm sạc, Thuê pin) và Xe máy (Trạm sạc, Tủ đổi pin, Thuê pin).
- **Hamburger (modal):** Tiện ích · Mua sắm · Tin tức · Hỗ trợ (Tìm showroom, FAQ, Cộng đồng) · VinFast toàn cầu.
- Bộ chuyển ngôn ngữ vi/en (khác bản gốc).
- Mobile: menu dạng drawer với accordion.

### F-02 Footer

- Các cột: **Về VinFast** (Về VinFast, Về Vingroup) · **Tin tức** (Công ty, Ô tô điện, Xe máy điện) · **Showroom & Đại lý** · **Chính sách** (Bảo vệ dữ liệu, Vận chuyển, Đổi trả, Miễn trừ, Điều khoản đặt cọc, Hợp đồng, Quy trình khiếu nại) · **Liên hệ** (hotline, email, kênh tố giác).
- Thêm: logo công ty Vingroup, icon mạng xã hội, đăng ký nhận tin (nhập email).

### F-03 Modal đăng nhập / đăng ký (gốc dùng modal, không phải trang riêng)

- **Đăng nhập:** email, mật khẩu, "Ghi nhớ tài khoản", link quên mật khẩu.
- **Đăng ký:** họ tên, email, mật khẩu, nhập lại mật khẩu, checkbox đồng ý xử lý dữ liệu (bắt buộc), checkbox nhận tin (tuỳ chọn).
- **Quên mật khẩu:** nhập email, rồi màn "Kiểm tra email". Bản demo hiển thị link đặt lại trên màn hình hoặc log ra console.
- **Đổi mật khẩu:** mật khẩu cũ, mật khẩu mới, nhập lại.
- Quy tắc mật khẩu: tối thiểu 8 ký tự, có chữ và số.

### F-04 Form đăng ký tư vấn (lead form)

- Xuất hiện cuối trang xe và trang danh sách.
- Trường: họ tên*, số điện thoại*, email, mẫu xe, (thời gian dự kiến mua, hình thức thanh toán, tỉnh thành, ghi chú: tuỳ trang), checkbox đồng ý*.

### F-05 Khối dùng lại

- Hệ sinh thái (3 cột + nút "Tìm Showroom & Trạm sạc").
- Khối FAQ dạng accordion.
- Thanh CTA dính dưới trang xe: tên xe, "Đặt cọc ngay", "Đăng ký lái thử".
- Toast thông báo; banner thực tập (F-06).

### F-06 Banner thực tập

Cố định trên cùng, đóng được nhưng hiện lại ở phiên mới.

---

## 4. Đặc tả từng trang

### F-10 Trang chủ (thứ tự section giống bản gốc)

1. **Hero carousel:** banner lớn (ảnh hoặc video), có nút trái/phải và dots. Mỗi slide có CTA "Đặt cọc". Tự chạy, dừng khi hover. **Cải tiến:** slide đầu là cảnh 3D xe xoay chậm (F-30).
2. **Section ô tô:** tab Xe cá nhân / Xe dịch vụ. Dải tên xe để chọn. Xe đang chọn hiện ảnh lớn kèm 3 chỉ số (dòng xe, số chỗ, quãng đường) và giá niêm yết, nút "Xem chi tiết".
3. **Section xe máy điện:** tab Cao cấp / Trung cấp / Phổ thông. Bố cục tương tự, chỉ số là tốc độ tối đa, quãng đường mỗi lần sạc, công suất.
4. **Showcase hậu mãi:** "Đồng hành dài lâu". Hai nút bảo hành ô tô / xe máy. 3 thẻ: Bảo hành đến 10 năm, Cam kết thời gian sửa chữa, Xưởng dịch vụ toàn quốc.
5. **Reveal section:** "Mãnh liệt vì tương lai xanh", ảnh lộ dần theo cuộn trang.
6. **Hệ sinh thái** (F-05).
7. **Công cụ "Mua xe dễ dàng hơn":** 5 thẻ (Lái thử, So sánh, Lăn bánh, Chi phí xe máy, Trả góp).
8. **Phụ kiện "Nâng tầm phong cách":** 4 sản phẩm và nút "Khám phá ngay".

### F-11 Danh sách ô tô / xe máy điện

- Banner, khối "Dòng xe nổi bật", lưới xe có sắp xếp (giá, mới nhất) và lọc theo nhóm. Card xe gồm ảnh, tên, giá từ, nút "Xem chi tiết" và "Đặt cọc".
- Khối "Lợi thế khi mua online": giao dịch an tâm, quy trình thuận tiện…
- Khối "Quy trình mua xe trực tuyến" (các bước) và lead form F-04.

### F-12 Chi tiết ô tô (mẫu: VF 8)

Thanh tab dính, cuộn tới từng section: **Giới thiệu · Màu sắc · Diện mạo · Ngoại thất · Nội thất · Thông số kỹ thuật**.

1. **Hero:** tên xe, slogan, "Giá từ …", nút "Đặt cọc ngay".
2. **Màu sắc & phiên bản:** chọn màu (swatch kèm tên, ví dụ Infinity Blanc, Jet Black, Crimson Red, Ivy Green) và phiên bản (Eco / Plus). Hiển thị giá niêm yết, quãng đường (NEDC), công suất tối đa, bảo hành; nút "Đặt cọc ngay", "Tải Brochure" (PDF). **Cải tiến:** thay ảnh tĩnh bằng **3D viewer** (F-30).
3. **So sánh chi phí nhiên liệu với xe xăng/dầu** (F-13).
4. **Diện mạo / Ngoại thất / Nội thất:** các khối ảnh lớn kèm tiêu đề và mô tả (ví dụ "Thiết kế khí động học", "Cửa sổ trời toàn cảnh"). **Cải tiến:** hotspot 3D cho từng tính năng, nút chuyển góc nhìn nội thất.
5. **Thông số:** 3 tab (Kích thước / Pin & Sạc / Công nghệ trang bị), mỗi tab có bảng theo phiên bản, kèm ghi chú NEDC.
6. Hệ sinh thái (F-05) → FAQ (5 câu) → lead form F-04 → thanh CTA dính.

### F-13 Công cụ so sánh chi phí nhiên liệu (nhúng trong trang xe)

- Đầu vào: phiên bản xe; số km mỗi tháng; loại nhiên liệu (Xăng/Dầu); mức tiêu thụ (lít/100km, dùng dấu phẩy thập phân).
- Đầu ra: chi phí nhiên liệu xe xăng theo tháng, năm và 5 năm so với chi phí điện (0đ nếu trong thời gian miễn phí sạc), kèm số tiền tiết kiệm. Hiển thị dạng biểu đồ cột.
- Giá nhiên liệu cấu hình trong data (ví dụ E10 RON95: 21.150đ/l; Diesel: 30.090đ/l, ghi ngày cập nhật).

### F-14 Chi tiết xe máy điện (mẫu: Rasad)

- Hero, chọn màu, các section tính năng, thông số, nút "Đặt cọc ngay", "Đăng ký lái thử".
- Lead form có thêm tỉnh thành và kế hoạch sở hữu. Có 3D (F-30) nếu tìm được model.

### F-20 Đặt cọc ô tô (luồng chính, 3 bước)

Bố cục 2 cột: **trái** là xe (3D/ảnh, chỉ số, nút Ngoại thất/Nội thất, dải chọn mẫu xe theo tab Cá nhân/Dịch vụ); **phải** là stepper.

**Bước 1 – Lựa chọn xe**

- Phiên bản (radio card kèm giá "Chỉ từ …").
- Ngoại thất: _Màu cơ bản_ (theo giá xe) / _Màu nâng cao_ (+12.000.000đ).
- Nội thất (swatch).
- Dịch vụ pin đi kèm (Bao gồm pin / Thuê pin; áp dụng với một số mẫu).
- Link mở dự toán trả góp và dự toán lăn bánh dạng popup.
- Tổng "Giá xe kèm pin" (đã có VAT), cập nhật realtime.
- Nút "Bước tiếp theo" chỉ bật khi đã chọn đủ.

**Bước 2 – Nhập thông tin** (yêu cầu đăng nhập; nếu chưa đăng nhập thì mở F-03 và giữ lại lựa chọn)

- Loại khách hàng: Cá nhân / Doanh nghiệp (doanh nghiệp thêm tên công ty, mã số thuế).
- Họ và tên*, Số điện thoại*, Số CCCD* (12 số), Email* (tự điền từ tài khoản).
- Toggle "Chương trình ưu đãi" (chọn chương trình) và ô **Mã ưu đãi** (E-voucher) + nút "Áp dụng" (validate với bảng voucher).
- **Showroom nhận xe:** Tỉnh thành* → Showroom* (lọc theo tỉnh).
- Mã tư vấn bán hàng (tuỳ chọn).

**Bước 3 – Đặt cọc xe**

- Tóm tắt đơn: xe, phiên bản, màu, pin, showroom, ưu đãi, giá, **số tiền cọc** (cấu hình theo mẫu xe).
- Chọn phương thức: thẻ ATM / thẻ quốc tế / QR. Tất cả đều đi tới **cổng thanh toán giả lập**.
- Checkbox đồng ý "Điều khoản thỏa thuận đặt cọc"*. Nút "Thanh toán".
- Cổng giả lập có 2 nút: Thành công / Thất bại → `/dat-coc/ket-qua?status=…`.
- Thành công: tạo `Order(status=paid)`, hiện mã đơn, đơn xuất hiện ở F-41.
- Thất bại: `Order(status=failed)`, có nút thử lại.

### F-21 Đăng ký lái thử

Họ tên*, SĐT* (≥10 số), Email, Mẫu xe* (nhận `?modelId=` từ URL), Ngày* (không chọn được ngày quá khứ), Giờ* (khung giờ), Tỉnh thành*, Địa chỉ chi tiết, Ghi chú, Mã CBNV, checkbox nhận tin, checkbox đồng ý*. Không cần đăng nhập.

### F-22 Đặt lịch dịch vụ bảo dưỡng (3 khối)

1. Thông tin khách hàng: họ tên*, SĐT*, email.
2. Thông tin xe: mẫu xe*, số km*, biển số*.
3. Dịch vụ: cây checkbox 2 cấp. _Bảo dưỡng_ (định kỳ cấp nhỏ / trung bình / lớn, mỗi cấp có các hạng mục như dầu, lọc, gạt mưa…) và _Sửa chữa chung_ (phanh, má phanh, ABS…).
4. Xưởng dịch vụ (tỉnh → xưởng), ngày giờ, ghi chú.

### F-23 Tìm showroom & trạm sạc

- Cột trái: ô tìm theo tên địa điểm; Tỉnh thành → Phường xã; checkbox **Tìm theo nhu cầu** gồm 10 loại: Showroom ô tô, Showroom xe máy điện, Xưởng DV ô tô, Xưởng DV ô tô đối tác, Xưởng DV Bus, Xưởng DV GSM, Xưởng DV xe máy điện, Trạm sạc ô tô, Trạm sạc xe máy, Tủ đổi pin. Danh sách kết quả hiển thị tên, địa chỉ, giờ mở cửa, nút chỉ đường.
- Phải: bản đồ có marker gom cụm, icon theo loại. Bấm marker mở popup. Có nút định vị vị trí của tôi. Chọn tỉnh thì bản đồ zoom tới tỉnh đó.
- Mobile: chuyển đổi Bản đồ / Danh sách.
- Dữ liệu seed: tối thiểu 34 tỉnh/thành theo đơn vị hành chính mới, khoảng 150–300 điểm (toạ độ tạo hợp lý trong địa bàn).

### F-24 So sánh xe

- Chọn 2–3 xe (mỗi cột có ô chọn xe và phiên bản). Lọc: Tất cả / Giống nhau / Khác nhau.
- Nhóm thông số: Kích thước · Hệ thống truyền động · Ngoại thất · Nội thất · An ninh & An toàn · ADAS · Tính năng thông minh. Khoảng 40 dòng, lấy từ JSON specs.

### F-25 Dự toán chi phí lăn bánh

- Tab Ô tô / Xe máy.
- Ô tô: dòng xe → phiên bản → pin → màu; ưu đãi (thành viên VinClub, các chương trình); tỉnh đăng ký biển.
- Đầu ra: bảng giá xe, các khoản ưu đãi (âm), phí trước bạ (theo tỉnh; xe điện có thể 0%, để trong config), phí bảo trì đường bộ 1 năm, bảo hiểm TNDS 1 năm, phí biển số (theo tỉnh), phí đăng kiểm, phí khác, **tổng lăn bánh**.

### F-26 Dự toán trả góp

- Mẫu xe, phiên bản, pin; chọn tính theo giá niêm yết hoặc giá sau ưu đãi (nhập tay); gói vay; thời gian vay; số tiền trả trước (%); ngân hàng → lãi suất.
- Đầu ra: số tiền vay, lãi, tổng vay + lãi, VinFast hỗ trợ lãi, **bảng trả hàng tháng** (dư nợ giảm dần).

### F-27 Tính chi phí sử dụng xe máy điện

Thanh trượt số km, tỷ lệ sạc tại nhà → so sánh thuê pin với mua pin và với xe xăng.

### F-28 Trang nội dung (hậu mãi, pin & trạm sạc, giới thiệu, pháp lý)

Render từ Markdown/MDX theo template: banner, các section tiêu đề + nội dung, FAQ accordion, khối "Thông tin hỗ trợ". Trang pháp lý dùng accordion có anchor `?collapseId=`.

### F-30 Trình xem 3D (phần cải tiến)

- Xoay 360° bằng kéo chuột/vuốt, zoom có giới hạn, tự xoay khi không thao tác, nút reset góc nhìn.
- **Đổi màu realtime** đồng bộ với swatch: thay material thân xe và có hiệu ứng chuyển màu.
- **Hotspot** gắn vào model (đèn, gương, cửa sổ trời, mâm…). Bấm vào thì camera bay tới và hiện tooltip mô tả.
- Chế độ Ngoại thất / Nội thất (camera vào trong xe hoặc ảnh 360 nội thất).
- Môi trường: HDRI studio, bóng đổ dưới xe; nút mở/đóng cửa nếu model hỗ trợ.
- Loading: ảnh tĩnh làm placeholder, thanh tiến trình. Không có WebGL hoặc máy yếu thì dùng gallery ảnh tĩnh.
- Hiệu năng: model ≤ 8MB (Draco), lazy-load khi vào viewport, giữ 60fps trên laptop phổ thông.

### F-40 Xe của tôi

Sidebar tài khoản (lời chào, khối liên kết VinClub, nav: Xe của tôi · Lịch sử giao dịch · Thông tin cá nhân · Yêu cầu hỗ trợ · Liên hệ · Đổi mật khẩu · Đăng xuất). Trạng thái rỗng "Chưa có thông tin xe" kèm ảnh xe mờ. Có xe thì hiện danh sách xe (từ đơn đã thanh toán), lịch bảo dưỡng tiếp theo, nút đặt lịch dịch vụ.

### F-41 Lịch sử giao dịch

Bảng đơn đặt cọc gồm mã đơn, xe, ngày, số tiền cọc, trạng thái (badge). Bấm để xem chi tiết. Bao gồm cả lịch lái thử và lịch dịch vụ (tab).

### F-42 Thông tin cá nhân

Sửa họ tên, SĐT, ngày sinh, địa chỉ; đổi mật khẩu; Email Marketing (đăng ký / huỷ kèm lý do: 4 lý do + "Lý do khác").

### F-43 Yêu cầu hỗ trợ

- Danh sách yêu cầu (rỗng: "Không có yêu cầu chưa xử lý"). Tạo mới gồm: Tiêu đề*, Lĩnh vực, Phương tiện*, Chủ đề*, Tỉnh/TP, Xưởng dịch vụ / Trạm sạc* (theo chủ đề), Chi tiết*, file đính kèm, Họ tên*, SĐT*, Email*, Ưu tiên liên hệ qua* (Email / Điện thoại / Cả hai), Biển số.
- Trạng thái: Mới → Đang xử lý → Đã đóng.

### F-44 Liên hệ

Kênh gửi mail / gọi điện; textarea "Quý khách cần hỗ trợ gì?"; checkbox nhận thông báo.

### F-50 Admin (Could)

Đăng nhập role `admin`; 4 bảng: Orders, Bookings, Support tickets, Leads; đổi trạng thái; xuất CSV.

### F-60 Chatbot (Could)

Nút nổi góc phải "VinFast AI". Có thể dùng FAQ tĩnh hoặc gọi LLM API.

---

## 5. Mô hình dữ liệu

```
User(id, name, email UNIQUE, phone, passwordHash, role[user|admin], newsletter bool, createdAt)
VehicleModel(id, slug UNIQUE, type[car|scooter|bus], segment, group[personal|service|ice|premium|mid|basic],
             name, seats, tagline, basePrice, rangeKm, powerKw, warranty, depositAmount,
             modelUrl?, brochureUrl?, specs JSON, faq JSON, i18n JSON, order)
Variant(id, modelId, name, price, specs JSON)
Color(id, modelId, name, hex, tier[basic|premium], surcharge, imageUrl, type[exterior|interior])
BatteryOption(id, modelId, kind[included|rental], priceDelta, note)
Province(id, code, name)                   Ward(id, provinceId, name)
Location(id, type[10 loại F-23], name, address, provinceId, wardId?, lat, lng, phone?, openHours?)
Voucher(code PK, discount, type[amount|percent], validFrom, validTo, modelIds[])
Order(id, code UNIQUE, userId, modelId, variantId, extColorId, intColorId, batteryOptionId,
      customerType, fullName, phone, idNumberMasked, email, companyName?, taxCode?,
      provinceId, showroomId, voucherCode?, salesCode?, price, depositAmount,
      paymentMethod, status[pending|paid|failed|cancelled], paidAt?, createdAt)
Booking(id, userId?, kind[test_drive|service], modelId, fullName, phone, email?,
        date, timeslot, provinceId, address?, locationId?, odoKm?, licensePlate?,
        services JSON?, note?, status[new|confirmed|done|cancelled], createdAt)
SupportTicket(id, userId, title, sector, vehicle, subject, provinceId?, locationId?,
              detail, attachmentUrl?, contactChannel, licensePlate?, status, createdAt)
Lead(id, source, fullName, phone, email?, modelId?, payload JSON, createdAt)
FeeConfig(provinceId, registrationTaxPct, plateFee, inspectionFee, roadFee, insuranceFee)
LoanConfig(bankId, name, rate, maxTermMonths, maxLtvPct)
```

## 6. API (Next.js Route Handlers / Server Actions)

| Method   | Path                                                                               | Auth     | Mô tả                      |
| -------- | ---------------------------------------------------------------------------------- | -------- | -------------------------- |
| POST     | `/api/auth/register`, `/login`, `/logout`, `/forgot`, `/reset`, `/change-password` | — / user | Xác thực                   |
| GET      | `/api/models?type=&group=` · `/api/models/[slug]`                                  | —        | Danh mục xe                |
| GET      | `/api/locations?type=&province=&ward=&q=&bbox=`                                    | —        | Showroom / trạm sạc        |
| POST     | `/api/vouchers/validate`                                                           | user     | Kiểm tra mã ưu đãi         |
| POST     | `/api/orders` · GET `/api/orders` · GET `/api/orders/[code]`                       | user     | Đặt cọc                    |
| POST     | `/api/payments/mock/[orderCode]`                                                   | user     | Kết quả thanh toán giả lập |
| POST     | `/api/bookings` (lái thử / dịch vụ) · GET (của tôi)                                | — / user | Đặt lịch                   |
| POST/GET | `/api/support-tickets`                                                             | user     | Hỗ trợ                     |
| POST     | `/api/leads`, `/api/newsletter`                                                    | —        | Lead, đăng ký tin          |
| PATCH    | `/api/me`                                                                          | user     | Cập nhật thông tin         |
| *        | `/api/admin/*`                                                                     | admin    | Quản trị                   |

Mọi input validate bằng **Zod** dùng chung cho client và server; lỗi trả về `{ error: { code, message, fields } }`.

---

## 7. Yêu cầu phi chức năng

| Mã    | Yêu cầu                                                                                                                                            |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| NF-01 | Responsive 375 / 768 / 1024 / 1440px; mobile-first                                                                                                 |
| NF-02 | Lighthouse Performance ≥ 85 (trang có 3D ≥ 70), SEO ≥ 90, A11y ≥ 90                                                                                |
| NF-03 | LCP < 2.5s trên trang chủ; ảnh dạng `next/image` (AVIF/WebP), lazy-load                                                                            |
| NF-04 | i18n: toàn bộ chuỗi UI trong `messages/{vi,en}.json`; dữ liệu xe có trường i18n; định dạng tiền `1.079.000.000 ₫` (vi) / `VND 1,079,000,000` (en)  |
| NF-05 | Bảo mật: mật khẩu bcrypt, cookie session `httpOnly` `secure`, CSRF (Server Actions), rate-limit cho auth và form, CCCD lưu dạng che `********1234` |
| NF-06 | A11y: điều hướng bằng bàn phím trong mega menu và stepper, `aria-*` cho tab/accordion, tương phản AA                                               |
| NF-07 | SEO: metadata theo trang, OG image, sitemap.xml; **`noindex` trên môi trường deploy** (bài tập)                                                    |
| NF-08 | Trình duyệt: Chrome, Edge, Safari, Firefox bản mới nhất; iOS Safari 16+                                                                            |
| NF-09 | Mã nguồn: TypeScript strict, ESLint + Prettier, CI build pass                                                                                      |

## 8. Nội dung & tài sản

- **Ảnh, logo, brochure:** lấy từ site VinFast (được phép trong phạm vi bài tập); lưu tại `public/images/...`, nén lại.
- **Model 3D:** tìm trên Sketchfab, Poly Haven… với license CC0/CC-BY; ghi credit trong `CREDITS.md`. Ưu tiên VF 8, VF 3 và 1 xe máy. Thiếu model thì dùng model xe điện tương tự và ghi chú rõ.
- **Dữ liệu xe:** khoảng 13 ô tô cá nhân, 6 xe dịch vụ, khoảng 22 xe máy điện (danh sách lấy từ mega menu gốc). Có đầy đủ specs cho ≥ 5 xe ô tô và ≥ 3 xe máy; các xe còn lại dùng specs rút gọn.

## 9. Ngoài phạm vi

Thanh toán thật, gửi email/SMS thật (dùng log hoặc giả lập), tích hợp VinClub, cửa hàng phụ kiện có giỏ hàng, VF eStore, cộng đồng/diễn đàn, site các nước khác.

## 10. Tiêu chí nghiệm thu (Demo)

1. Trang chủ đủ 8 section, mega menu hoạt động trên desktop và mobile, đổi vi/en.
2. Trang VF 8: xoay 3D, đổi 4 màu, bấm 3 hotspot, xem thông số theo tab, tính so sánh nhiên liệu.
3. Chưa đăng nhập → đặt cọc VF 8 Plus màu nâng cao → được yêu cầu đăng ký → quay lại đúng bước, lựa chọn vẫn giữ → áp voucher → thanh toán thành công → thấy đơn trong Lịch sử giao dịch và xe trong "Xe của tôi".
4. Thanh toán thất bại → đơn ở trạng thái `failed`, thử lại được.
5. Đăng ký lái thử và đặt lịch dịch vụ thành công, hiện trong tài khoản (nếu đã đăng nhập).
6. Bản đồ: lọc Hà Nội và Trạm sạc ô tô → marker và danh sách cập nhật.
7. So sánh 3 xe với lọc "Khác nhau"; dự toán lăn bánh và trả góp ra số đúng theo config.
8. Trang deploy truy cập được qua HTTPS, có banner thực tập.
