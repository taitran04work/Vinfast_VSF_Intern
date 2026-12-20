# VinFast Web Clone 3D — Đặc tả sản phẩm (SPEC)

> Phiên bản 1.2 · 20/12/2026 · Bài tập thực tập (1.2: backend là service FastAPI riêng, viết lại §5 và §6)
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

| #   | Route                                            | Trang                                                                  | Nguồn gốc                                    | Ưu tiên |
| --- | ------------------------------------------------ | ---------------------------------------------------------------------- | -------------------------------------------- | ------- |
| 1   | `/`                                              | Trang chủ                                                              | `/vn_vi`                                     | M       |
| 2   | `/o-to`                                          | Danh sách ô tô (mua trực tuyến)                                        | `/mua-xe-o-to-dien-truc-tuyen`               | M       |
| 3   | `/o-to/[slug]`                                   | Chi tiết ô tô + **3D**                                                 | `/dat-coc-xe-vf8`…                           | M       |
| 4   | `/xe-may-dien`                                   | Danh sách xe máy điện                                                  | `/mua-xe-may-dien-truc-tuyen`                | M       |
| 5   | `/xe-may-dien/[slug]`                            | Chi tiết xe máy + **3D**                                               | `/xe-may-dien-vinfast-rasad`…                | M       |
| 6   | `/dat-coc/o-to`                                  | Đặt cọc ô tô (3 bước)                                                  | shop `/dat-coc-o-to-dien-vinfast.html`       | M       |
| 7   | `/dat-coc/xe-may-dien`                           | Đặt mua xe máy                                                         | shop `/dat-mua-xe-may-dien-vinfast`          | S       |
| 8   | `/dat-coc/thanh-toan/[code]`, `/dat-coc/ket-qua` | Cổng thanh toán giả lập, kết quả thanh toán                            | —                                            | M       |
| 9   | `/lai-thu`                                       | Đăng ký lái thử                                                        | shop `/dang-ky-lai-thu.html`                 | M       |
| 10  | `/dat-lich-dich-vu`                              | Đặt lịch dịch vụ bảo dưỡng                                             | shop `/dat-lich-dich-vu-bao-duong.html`      | M       |
| 11  | `/showroom-tram-sac`                             | Tìm showroom & trạm sạc (bản đồ)                                       | `/tim-kiem-showroom-tram-sac`                | M       |
| 12  | `/so-sanh`                                       | So sánh xe                                                             | shop `/so-sanh-xe-vinfast`                   | S       |
| 13  | `/du-toan/lan-banh`                              | Dự toán chi phí lăn bánh                                               | shop `/chi-phi-lan-banh`                     | S       |
| 14  | `/du-toan/tra-gop`                               | Dự toán trả góp                                                        | shop `/du-toan-chi-phi-tra-gop`              | S       |
| 15  | `/du-toan/xe-may-dien`                           | Tính chi phí sử dụng xe máy điện                                       | `/tinh-chi-phi-su-dung-xmd`                  | C       |
| 16  | `/pin-tram-sac/[slug]`                           | Trạm sạc ô tô, thuê pin, tủ đổi pin… (nội dung)                        | `/tram-sac-oto-dien`, `/thue-pin-o-to-dien`… | S       |
| 17  | `/hau-mai/[slug]`                                | Bảo hành, bảo dưỡng, sửa chữa, cứu hộ, tài liệu (ô tô / xe máy / ebus) | `/chinh-sach-bao-hanh-oto`…                  | S       |
| 18  | `/phu-kien`                                      | Danh mục phụ kiện (chỉ xem)                                            | shop `/phu-kien`                             | C       |
| 19  | `/tin-tuc`, `/tin-tuc/[slug]`                    | Tin tức                                                                | `/tin-tuc/*`                                 | C       |
| 20  | `/gioi-thieu`                                    | Về VinFast                                                             | `/ve-chung-toi`                              | S       |
| 21  | `/dieu-khoan`, `/chinh-sach-bao-mat`             | Pháp lý                                                                | `/dieu-khoan-phap-ly`…                       | S       |
| 22  | `/tai-khoan/xe-cua-toi`                          | Xe của tôi                                                             | shop `/tai-khoan/xe-cua-toi`                 | M       |
| 23  | `/tai-khoan/lich-su-giao-dich`                   | Lịch sử giao dịch                                                      | shop `/lich-su-don-hang`                     | M       |
| 24  | `/tai-khoan/thong-tin`                           | Thông tin cá nhân, đổi mật khẩu, email marketing                       | shop `/thong-tin-ca-nhan`                    | M       |
| 25  | `/tai-khoan/ho-tro`                              | Yêu cầu hỗ trợ                                                         | shop `/tai-khoan/yeu-cau-ho-tro`             | S       |
| 26  | `/tai-khoan/lien-he`                             | Liên hệ                                                                | shop `/tai-khoan/lien-he`                    | C       |
| 27  | `/admin`                                         | Quản trị tối giản                                                      | —                                            | C       |
| 28  | `/dat-lai-mat-khau?token=`                       | Đặt lại mật khẩu (từ link quên mật khẩu, F-03)                         | —                                            | M       |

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
- Cổng giả lập `/dat-coc/thanh-toan/[code]` có 2 nút: Thành công / Thất bại → `/dat-coc/ket-qua?code=…` (quy tắc ở §6.8).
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
- Đã làm (T-28): Leaflet + OSM, gom cụm bằng `leaflet.markercluster`; tìm không dấu theo từng từ; danh sách sắp theo khoảng cách khi đã định vị; nút "Chỉ đường" mở Google Maps. Chưa có lọc Phường xã (chưa có dữ liệu phường).
- Dữ liệu (T-28): trạm sạc, showroom, cửa hàng xe máy điện và vài xưởng VinFast / V-GREEN lấy từ OpenStreetMap qua Overpass API bằng `scripts/import-osm-locations.py` (ODbL, ghi "© OpenStreetMap contributors" trên trang và bản đồ). OSM thiếu nhiều (13 tỉnh chưa có trạm sạc): tỉnh đó giữ một trạm minh hoạ; showroom, xưởng minh hoạ ban đầu được giữ cho luồng đặt cọc và đặt lịch. Mỗi điểm hiện nguồn "OpenStreetMap" hoặc "Minh hoạ". Seed xoá địa điểm không còn trong catalog, trừ điểm đơn hay lịch hẹn còn tham chiếu.
- Dữ liệu seed: tối thiểu 34 tỉnh/thành theo đơn vị hành chính mới, khoảng 150–300 điểm (toạ độ tạo hợp lý trong địa bàn).

### F-24 So sánh xe

- Chọn 2–3 xe (mỗi cột có ô chọn xe và phiên bản). Lọc: Tất cả / Giống nhau / Khác nhau.
- Nhóm thông số: Kích thước · Hệ thống truyền động · Ngoại thất · Nội thất · An ninh & An toàn · ADAS · Tính năng thông minh. Khoảng 40 dòng, lấy từ JSON specs.
- Đã làm (T-17): `/so-sanh`, 42 dòng trong `data/catalog/car-specs.json` (giá, số chỗ, quãng đường, thuê pin lấy từ `vehicles.json`). Thông số tham khảo; xe mới ra mắt (VF WILD, EC Van, VF 5/6/8 mới…) còn nhiều ô "Chưa có". Lọc Giống nhau / Khác nhau bỏ qua dòng mà mọi xe chưa có dữ liệu.

### F-25 Dự toán chi phí lăn bánh

- Tab Ô tô / Xe máy.
- Ô tô: dòng xe → phiên bản → pin → màu; ưu đãi (thành viên VinClub, các chương trình); tỉnh đăng ký biển.
- Đầu ra: bảng giá xe, các khoản ưu đãi (âm), phí trước bạ (theo tỉnh; xe điện có thể 0%, để trong config), phí bảo trì đường bộ 1 năm, bảo hiểm TNDS 1 năm, phí biển số (theo tỉnh), phí đăng kiểm, phí khác, **tổng lăn bánh**.
- Đã làm (T-18): `/du-toan/lan-banh`, biểu phí trong `data/catalog/fees.json` (ô tô điện 0% trước bạ đến 28/02/2027, biển số theo khu vực I/II/III, xe bán tải và van tính phí như xe chở hàng; xe máy 5%/2% và biển theo mức giá). Ưu đãi VinClub và chương trình là minh hoạ. Công thức ở `src/lib/estimate.ts`, test bằng `npm test`.

### F-26 Dự toán trả góp

- Mẫu xe, phiên bản, pin; chọn tính theo giá niêm yết hoặc giá sau ưu đãi (nhập tay); gói vay; thời gian vay; số tiền trả trước (%); ngân hàng → lãi suất.
- Đầu ra: số tiền vay, lãi, tổng vay + lãi, VinFast hỗ trợ lãi, **bảng trả hàng tháng** (dư nợ giảm dần).
- Đã làm (T-19): `/du-toan/tra-gop` (nhận `?model=&variant=` từ trang lăn bánh), gói vay trong `data/catalog/loans.json`: 6 ngân hàng lãi tham khảo cố định rồi thả nổi; gói VinFast hỗ trợ lãi cho ô tô (khách trả 6%/năm trong 36 tháng đầu). Gốc chia đều, lãi tính trên dư nợ đầu kỳ.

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

Đăng nhập role `admin`, trang `/admin` có các tab:

- **Giao dịch:** 4 bảng Orders, Bookings, Support tickets, Leads (gồm cả liên hệ F-44); tìm kiếm, lọc trạng thái, phân trang; đổi trạng thái; xuất CSV (ô bắt đầu bằng `= + - @` được thêm dấu nháy để chặn công thức Excel).
- **Danh mục** (DB là nguồn chuẩn, §6.1): xe kèm phiên bản, màu, pin (giá, phụ phí, thứ tự, ẩn/hiện); địa điểm; voucher; biểu phí lăn bánh và gói vay (sửa dạng JSON, API kiểm tra cấu trúc). Bản ghi đã có đơn hoặc lịch hẹn tham chiếu thì không xoá được (409 `inUse`); xe thì ẩn (`active=false`). Không đổi được slug / mã sau khi tạo.
- Lưu xong, trang admin gọi `POST /api/revalidate` của Next.js để trang công khai lấy dữ liệu mới.

### F-60 Chatbot (Could)

Nút nổi góc phải "VinFast AI". Có thể dùng FAQ tĩnh hoặc gọi LLM API.

---

## 5. Mô hình dữ liệu

Dữ liệu chia làm hai nhóm, đọc ở hai nơi khác nhau (lý do ở §6.1). Tên bảng và cột dưới đây viết dạng logic; trong Python và DB dùng snake_case.

- **Danh mục**: xe, phiên bản, màu, pin, tỉnh/phường, địa điểm, biểu phí, gói vay. Nguồn chuẩn là PostgreSQL, admin sửa qua `/admin` (F-50). `data/catalog/*.json` là dữ liệu ban đầu để seed DB mới, và là dữ liệu dự phòng khi Next.js build mà chưa có API. Tỉnh/thành, thông số so sánh (`car-specs.json`) và cây dịch vụ (`services.json`) không sửa qua admin, vẫn đọc từ JSON.
- **Giao dịch**: người dùng, đơn đặt cọc, lịch hẹn, yêu cầu hỗ trợ, lead, đăng ký nhận tin. Chỉ nằm trong PostgreSQL.

Khoá chính dùng UUID v4, trừ những chỗ ghi khác. Mọi bảng giao dịch có `createdAt`; bảng có sửa thì thêm `updatedAt`.

```
# Danh mục (seed từ repo lần đầu; sau đó admin sửa trong DB)
VehicleModel(id, slug UNIQUE, type[car|scooter|bus], segment, group[personal|service|ice|premium|mid|basic],
             name, seats, tagline, basePrice, rangeKm, powerKw, warranty, depositAmount,
             modelUrl?, brochureUrl?, specs JSON, faq JSON, i18n JSON, order, active bool)
Variant(id, modelId, slug, name, price, specs JSON)                 UNIQUE(modelId, slug)
Color(id, modelId, slug, name, hex, tier[basic|premium], surcharge, imageUrl, type[exterior|interior])
BatteryOption(id, modelId, kind[included|rental], priceDelta, note)
Province(code PK, name)                     Ward(code PK, provinceCode, name)
Location(id, slug UNIQUE, type[10 loại F-23], name, address, provinceCode, wardCode?, lat, lng, phone?, openHours?)
# FeeConfig, LoanConfig: chỉ là file danh mục cho công cụ dự toán (F-25, F-26) chạy ở client, không có bảng

# Giao dịch
User(id, name, email UNIQUE (lưu chữ thường), phone?, birthDate?, address?, passwordHash,
     role[user|admin], newsletter bool, sessionVersion int default 0, createdAt, updatedAt)
PasswordResetToken(id, userId, tokenHash UNIQUE, expiresAt, usedAt?, createdAt)
Voucher(code PK, discount, type[amount|percent], maxDiscount?, validFrom, validTo,
        modelSlugs String[], usageLimit?, usedCount int default 0, active bool)
Order(id, code UNIQUE, userId, modelId, variantId, extColorId, intColorId, batteryOptionId?,
      customerType[individual|business], fullName, phone, idNumberMasked, email, companyName?, taxCode?,
      provinceCode, showroomId, promotionId?, voucherCode?, salesCode?,
      priceBreakdown JSON, totalPrice, depositAmount, paymentMethod[atm|card|qr]?,
      status[pending|paid|failed|cancelled], expiresAt, paidAt?, createdAt, updatedAt)
Booking(id, userId?, kind[test_drive|service], modelId, fullName, phone, email?,
        date, timeslot, provinceCode, address?, locationId?, odoKm?, licensePlate?,
        services JSON?, note?, staffCode?, status[new|confirmed|done|cancelled], createdAt, updatedAt)
SupportTicket(id, userId, title, sector?, vehicle, subject, provinceCode?, locationId?, detail,
              attachmentPath?, fullName, phone, email, contactChannel[email|phone|both], licensePlate?,
              status[new|in_progress|closed], createdAt, updatedAt)
Lead(id, source, locale, fullName, phone, email?, modelSlug?, payload JSON, createdAt)
Subscriber(email PK, locale, source, unsubscribedAt?, unsubscribeReason?, createdAt, updatedAt)
```

Ghi chú:

- `Order.priceBreakdown` lưu lại cách tính giá lúc đặt (giá phiên bản, phụ phí màu, chênh lệch pin, giảm giá), để giá trong lịch sử giao dịch không đổi khi bảng giá đổi.
- `Order.idNumberMasked` chỉ lưu dạng `********1234`. Số CCCD đầy đủ được kiểm tra định dạng rồi bỏ đi, không ghi vào DB hay log.
- `User.sessionVersion` tăng khi đổi hoặc đặt lại mật khẩu, làm mọi phiên đăng nhập cũ hết hiệu lực (§6.4).
- Index: `Order(userId, createdAt)`, `Booking(userId, date)`, `SupportTicket(userId, status)`, `Location(provinceCode, type)`.

---

## 6. Backend

### 6.1 Kiến trúc

Backend là một **service Python riêng (FastAPI)**, nằm trong cùng repo ở thư mục `backend/`. Frontend Next.js chỉ lo giao diện. Cả hai chạy chung một domain nhờ Caddy, nên không cần xử lý CORS.

```
Trình duyệt ──HTTPS──▶ Caddy ($DOMAIN)
                         ├── /api/v1/*  ──▶ api:8000   FastAPI (Python 3.12)  ──▶ db:5432 PostgreSQL 17
                         └── còn lại    ──▶ app:3000   Next.js (giao diện)
                                               │
                                               └── Server Component gọi http://api:8000/api/v1/...
                                                   (mạng nội bộ Docker, chuyển tiếp cookie của người dùng)
```

- **Trình duyệt** gọi thẳng `/api/v1/*` (cùng origin) cho mọi thao tác ghi: đăng nhập, đặt cọc, đặt lịch, gửi form.
- **Next.js trên server** gọi API qua `API_INTERNAL_URL` để lấy dữ liệu của người dùng khi render trang tài khoản, kết quả thanh toán…, có chuyển tiếp header `Cookie`. Next.js không kết nối DB.
- **Danh mục** (xe, phiên bản, màu, pin, địa điểm, phí, vay) nằm trong DB, admin sửa được. Trang công khai vẫn prerender tĩnh:
  - `src/lib/catalog` lấy `GET /api/v1/catalog` trong hàm `"use cache"` gắn tag `catalog` (`cacheLife("hours")`).
  - Admin lưu xong thì trình duyệt gọi `POST /api/revalidate` (route của Next.js). Route này hỏi `GET /api/v1/me` bằng cookie của người gọi, chỉ role admin mới được, rồi `revalidateTag("catalog", { expire: 0 })`. Vài giây sau trang công khai có dữ liệu mới.
  - Lúc `next build` không có API (CI, Docker): dùng `data/catalog/*.json` làm dữ liệu dự phòng với `revalidate` 60 giây, nên sau khi deploy trang tự lấy lại dữ liệu từ API.
  - `proxy.ts` lấy danh sách slug ô tô từ API (nhớ 60 giây) để xe admin thêm mới không bị 404.
  - Giá "từ" ở trang chủ, `/o-to`, `/xe-may-dien` lấy theo `basePrice` trong danh mục; xe bị ẩn thì không hiện; xe admin thêm mới được nối vào cuối lưới. Menu header vẫn dùng giá tĩnh trong `src/config/navigation.ts`.
  - Nhiều container Next.js thì mỗi container có cache riêng: cần cache handler dùng chung (hiện chỉ chạy 1 container).

Cấu trúc `backend/`:

```
backend/
  pyproject.toml, uv.lock, Dockerfile, alembic.ini
  alembic/versions/            # migration
  app/
    main.py                    # tạo app, gắn router, middleware, xử lý lỗi
    config.py                  # đọc biến môi trường (pydantic-settings)
    db.py                      # engine, session SQLAlchemy
    models/                    # bảng (SQLAlchemy 2.0, kiểu Mapped[])
    schemas/                   # Pydantic: dữ liệu vào/ra của từng endpoint
    routers/                   # auth, me, orders, bookings, tickets, leads, locations, admin
    services/                  # nghiệp vụ: pricing, orders, vouchers (hàm thuần, test được không cần DB)
    security.py                # hash mật khẩu, JWT, dependency current_user / require_admin
    ratelimit.py, catalog.py, seed.py
  tests/                       # pytest
```

Quy tắc giữa các lớp:

1. Router chỉ đọc input (schema Pydantic), gọi dependency kiểm tra quyền, gọi service, trả schema đầu ra. Không viết nghiệp vụ trong router.
2. Response luôn là schema Pydantic khai báo rõ trường (`response_model`), không trả thẳng đối tượng ORM, để không bao giờ lộ `password_hash` hay `token_hash`.
3. Quy tắc tính giá và chuyển trạng thái đơn là hàm thuần trong `services/`.

### 6.2 Công nghệ

| Hạng mục          | Chọn                                                           | Ghi chú                                                                                 |
| ----------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Ngôn ngữ          | Python 3.12, quản lý gói bằng **uv**                           | `uv sync`, `uv run …`; khoá phiên bản trong `uv.lock`                                   |
| Web framework     | **FastAPI** + Uvicorn                                          | Tự sinh OpenAPI ở `/api/v1/docs`; chạy **1 worker** (rate-limit nằm trong bộ nhớ, §6.9) |
| Validate          | Pydantic v2 (+ `email-validator`)                              | Nguồn chuẩn của quy tắc dữ liệu                                                         |
| ORM / migration   | SQLAlchemy 2.0 (đồng bộ) + **Alembic**, driver `psycopg` 3     | Đồng bộ cho đơn giản; tải của bài tập không cần async                                   |
| Mật khẩu          | `bcrypt`, cost 10                                              |                                                                                         |
| Phiên             | JWT HS256 (`PyJWT`) trong cookie `httpOnly`                    | §6.4                                                                                    |
| Upload            | `python-multipart`                                             | File đính kèm F-43                                                                      |
| Kiểm thử          | `pytest` + `httpx` (TestClient), DB test là Postgres trong CI  | Lint bằng `ruff`                                                                        |
| Kiểu cho frontend | `openapi-typescript` sinh `src/lib/api/schema.d.ts` từ OpenAPI | `npm run api:types`; commit file sinh ra để frontend build không cần API                |

### 6.3 Cách frontend dùng API

- `src/lib/api/client.ts` (chạy trên trình duyệt): bọc `fetch` cho `/api/v1/*`, gửi JSON, gửi kèm cookie (`credentials: "same-origin"`), trả `{ data } | { error }` theo §6.6.
- `src/lib/api/server.ts` (`import "server-only"`): gọi `API_INTERNAL_URL` từ Server Component, chuyển tiếp `Cookie`, `cache: "no-store"`. Chỉ gọi trong `<Suspense>`, vì đọc `cookies()` ngoài Suspense là lỗi build khi bật Cache Components.
- Trạng thái đăng nhập trên header: `AuthProvider` (client) gọi `GET /api/v1/me` sau khi trang tải, nên trang công khai vẫn prerender tĩnh, không đọc cookie trên server. Modal F-03 nằm trong provider; `?login=1&next=` trên URL (do `proxy.ts` chuyển tới) tự mở modal.
- Form dùng component client: validate nhẹ ngay khi nhập (bắt buộc, độ dài, cùng regex với §6.6) cho trải nghiệm tốt. **Server mới là nơi quyết định**: lỗi theo từng trường từ API được dịch qua `messages/{vi,en}.json` và hiện dưới ô nhập.
- Hai Server Action đang có (`submitLead`, `subscribeNewsletter`) chuyển thành gọi `/api/v1/leads` và `/api/v1/newsletter` từ client. Mã lỗi giữ nguyên để không phải dịch lại.
- Sau khi ghi thành công, trang cần dữ liệu mới thì gọi `router.refresh()`.
- Dev: `next.config.ts` thêm rewrite `/api/v1/:path*` → `http://localhost:8000/api/v1/:path*`, **chỉ khi chạy dev**. Production do Caddy chuyển.

### 6.4 Xác thực và phiên đăng nhập

| Việc           | Quy tắc                                                                                                                                                                                                                                                                                                           |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Đăng ký        | Validate (F-03), email chuyển chữ thường. Email đã có → lỗi `emailTaken`. Hash bcrypt, tạo user, đặt cookie (đăng nhập luôn). Tick "nhận tin" thì `newsletter = true` và upsert `Subscriber`.                                                                                                                     |
| Đăng nhập      | Sai email hay sai mật khẩu đều trả cùng một lỗi `invalidCredentials`. Email không tồn tại vẫn chạy `bcrypt.checkpw` với một hash giả để thời gian phản hồi như nhau.                                                                                                                                              |
| Cookie         | `vf_session`, `HttpOnly`, `Secure` (production), `SameSite=Lax`, `Path=/`. Có "Ghi nhớ tài khoản" → `Max-Age` 30 ngày; không có → cookie phiên, token vẫn hết hạn sau 1 ngày.                                                                                                                                     |
| Nội dung token | `{ sub: userId, role, ver: sessionVersion, exp }`, ký HS256 bằng `AUTH_SECRET` (≥ 32 byte). Không chứa tên, email hay dữ liệu cá nhân.                                                                                                                                                                            |
| Kiểm tra phiên | Dependency `current_user`: xác minh chữ ký và hạn → đọc user từ DB → so `ver` với `session_version`. Lệch thì trả 401.                                                                                                                                                                                            |
| Đăng xuất      | `POST /auth/logout` xoá cookie.                                                                                                                                                                                                                                                                                   |
| Đổi mật khẩu   | Cần mật khẩu cũ. Thành công → tăng `session_version` (đăng xuất mọi thiết bị khác) rồi cấp cookie mới cho phiên hiện tại.                                                                                                                                                                                         |
| Quên mật khẩu  | Luôn trả 202 "Kiểm tra email". Có user thì tạo token ngẫu nhiên 32 byte (`secrets.token_urlsafe`), lưu **SHA-256** của token, hạn 30 phút, dùng một lần. Link `/[locale]/dat-lai-mat-khau?token=…` được log ra server; khi `ENV != production` thì trả thêm trong response để màn hình demo hiện được (F-03, §9). |
| Đặt lại        | Token hợp lệ, chưa dùng, chưa hết hạn → đặt mật khẩu mới, đánh dấu `used_at`, tăng `session_version`.                                                                                                                                                                                                             |

**Chống CSRF.** Cookie là `SameSite=Lax`. Mọi request `POST/PUT/PATCH/DELETE` phải có header `Origin` trùng `SITE_URL`, sai hoặc thiếu thì trả 403 `invalidOrigin`. Request có body phải là `application/json` hoặc `multipart/form-data` (upload), sai thì trả 415 `unsupportedMediaType`. Next.js gọi từ server thì tự đặt `Origin` (`src/lib/api/server.ts`).

### 6.5 Phân quyền

- **Ở Next.js (`proxy.ts`), lọc sơ bộ:** vào `/[locale]/tai-khoan/*` hoặc `/[locale]/admin/*` mà không có cookie `vf_session` thì chuyển về trang chủ kèm `?login=1&next=<đường dẫn>` để mở modal F-03. Bước này chỉ để trải nghiệm tốt hơn, không phải kiểm tra quyền.
- **Ở API, kiểm tra thật:** endpoint cần đăng nhập khai báo `Depends(current_user)`, endpoint admin khai báo `Depends(require_admin)`.
- **Quyền sở hữu:** đơn, lịch hẹn và ticket luôn truy vấn kèm điều kiện `user_id = current_user.id`. Bản ghi của người khác trả **404** (không trả 403, để không lộ bản ghi có tồn tại).
- **Admin:** `role = admin`, chỉ tạo bằng seed.

### 6.6 Validate, lỗi và ghi log

- Mọi body và query đều có schema Pydantic. Trường thừa bị từ chối (`extra="forbid"`). Không nhận giá tiền từ client.
- **Định dạng lỗi thống nhất.** Ghi đè handler mặc định của FastAPI (kể cả lỗi 422 validation) để mọi lỗi có dạng:
  `{ "error": { "code": "invalidInput", "message": "...", "fields": { "phone": "phoneInvalid" } } }`
  Mã lỗi theo trường dùng tên camelCase giống frontend đang dùng (`nameRequired`, `phoneInvalid`, `emailInvalid`, `consentRequired`…).
- Mã HTTP:

  | Mã  | Khi nào                             |
  | --- | ----------------------------------- |
  | 400 | Dữ liệu sai                         |
  | 401 | Chưa đăng nhập                      |
  | 403 | Sai `Origin`, hoặc không phải admin |
  | 404 | Không thấy, hoặc không có quyền xem |
  | 409 | Xung đột trạng thái                 |
  | 413 | File quá lớn                        |
  | 415 | Body không phải JSON hoặc multipart |
  | 429 | Vượt rate-limit                     |
  | 500 | Lỗi khác                            |

- JSON dùng camelCase (alias của Pydantic). Trong Python và DB dùng snake_case.
- Log dạng JSON một dòng ra stdout: `{ ts, level, request_id, path, status, ms }`. Lỗi không lường trước thì log kèm stack trace ở server, client chỉ nhận `500 internalError`. Không log mật khẩu, CCCD, token, cookie.
- Quy tắc định dạng (giống nhau ở Pydantic và phần kiểm tra nhẹ phía client):
  - SĐT: bỏ dấu cách, chấm, gạch; `+84` → `0`; khớp `^0\d{9}$`.
  - Email: chữ thường, tối đa 254 ký tự.
  - CCCD: `^\d{12}$`.
  - Mật khẩu: tối thiểu 8 ký tự, có chữ và số, tối đa 72 byte (giới hạn của bcrypt).
  - Biển số: chữ hoa, khớp dạng `^\d{2}[A-Z]{1,2}-?\d{3,5}(\.\d{2})?$`.
  - Mã số thuế: 10 hoặc 13 số.
  - Ngày hẹn: tính theo giờ `Asia/Ho_Chi_Minh`, không nhỏ hơn hôm nay, không quá 60 ngày tới. Khung giờ phải thuộc danh sách cấu hình.

### 6.7 Danh sách endpoint

Tiền tố chung `/api/v1`. Auth: `—` công khai, `user` cần đăng nhập, `admin` cần quyền admin.

| Method  | Path                                                     | Auth  | Mô tả                                                                           | Spec             |
| ------- | -------------------------------------------------------- | ----- | ------------------------------------------------------------------------------- | ---------------- |
| GET     | `/health`                                                | —     | `{ status, db }`; DB không trả lời trong 2 giây thì 503                         | Deploy           |
| POST    | `/auth/register` · `/auth/login` · `/auth/logout`        | —     | Đăng ký, đăng nhập (đặt cookie), đăng xuất                                      | F-03             |
| POST    | `/auth/forgot-password` · `/auth/reset-password`         | —     | Quên, đặt lại mật khẩu                                                          | F-03             |
| POST    | `/auth/change-password`                                  | user  | Đổi mật khẩu                                                                    | F-03, F-42       |
| GET     | `/me` · PATCH `/me`                                      | user  | Thông tin cá nhân, cập nhật                                                     | F-42             |
| PUT     | `/me/newsletter`                                         | user  | `{ subscribed, reason?, reasonText? }` (`reason`: 4 lý do hoặc `other`)         | F-42             |
| GET     | `/me/vehicles`                                           | user  | Xe của tôi (đơn `paid`) + lịch bảo dưỡng tiếp theo                              | F-40             |
| POST    | `/vouchers/validate`                                     | user  | Lựa chọn xe + `code` → `{ code, discount, price }` (chỉ xem trước)              | F-20             |
| POST    | `/orders/quote`                                          | —     | Tính giá theo lựa chọn (trả `priceBreakdown`), để kiểm tra số hiển thị ở bước 1 | F-20             |
| POST    | `/orders`                                                | user  | Tạo đơn `pending`, trả `{ code }`                                               | F-20             |
| GET     | `/orders` · `/orders/{code}`                             | user  | Lịch sử, chi tiết (của chính mình)                                              | F-41, F-20       |
| POST    | `/orders/{code}/mock-payment`                            | user  | `{ outcome: "success" \| "failure" }` → đơn với trạng thái mới                  | F-20             |
| POST    | `/orders/{code}/retry`                                   | user  | Đơn `failed` quay về `pending`                                                  | F-20             |
| POST    | `/bookings`                                              | —     | Lái thử / dịch vụ (`kind`); có cookie hợp lệ thì gắn `userId`                   | F-21, F-22       |
| GET     | `/bookings`                                              | user  | Lịch của tôi                                                                    | F-41             |
| POST    | `/support-tickets` (multipart) · GET                     | user  | Tạo, xem danh sách ticket                                                       | F-43             |
| GET     | `/support-tickets/{id}/attachment`                       | user  | Tải file đính kèm (chủ ticket hoặc admin)                                       | F-43             |
| POST    | `/leads` · `/contact` · `/newsletter`                    | —     | Lead, liên hệ, đăng ký nhận tin                                                 | F-04, F-44, F-02 |
| GET     | `/locations?type=&province=&ward=&q=&bbox=`              | —     | Showroom, trạm sạc, xưởng (`Cache-Control: public, max-age=3600`)               | F-23             |
| GET     | `/catalog`                                               | —     | Danh mục cho Next.js: xe đang bán, địa điểm, biểu phí, gói vay (`no-store`)     | §6.1             |
| GET     | `/admin/stats`                                           | admin | Số đơn, lịch hẹn, ticket theo trạng thái; số lead                               | F-50             |
| GET     | `/admin/{orders\|bookings\|tickets\|leads}`              | admin | Danh sách có phân trang (`?page=&status=&q=`, bookings/leads thêm `kind`)       | F-50             |
| PATCH   | `/admin/{orders\|bookings\|tickets}/{id}`                | admin | Đổi trạng thái                                                                  | F-50             |
| GET     | `/admin/export/{table}.csv`                              | admin | Xuất CSV                                                                        | F-50             |
| CRUD    | `/admin/vehicles[/{slug}]`                               | admin | Xe kèm phiên bản, màu, pin (PUT thay cả xe); 409 `inUse` nếu đơn còn dùng       | F-50             |
| CRUD    | `/admin/locations[/{slug}]` · `/admin/vouchers[/{code}]` | admin | Địa điểm (có phân trang, lọc), voucher                                          | F-50             |
| GET/PUT | `/admin/settings/{fees\|loans}`                          | admin | Biểu phí lăn bánh, gói vay (tài liệu JSON, kiểm tra cấu trúc)                   | F-50             |

`/api/health` của Next.js giữ nguyên để `deploy.sh` kiểm tra container app. API có health riêng ở `/api/v1/health`.

### 6.8 Quy tắc nghiệp vụ

**Đặt cọc (F-20)**

1. **Giá luôn tính lại trên server** (`services/pricing.py`) từ slug phiên bản, màu, pin mà client gửi lên:
   `total = variant.price + ext_color.surcharge + battery.price_delta − discount`, trong đó `discount` lấy từ voucher (loại `percent` bị chặn bởi `max_discount`) và tổng không nhỏ hơn 0.
   Bước 1 hiển thị giá tính ngay trên client từ catalog JSON (cùng công thức) cho nhanh. Số tiền trong đơn luôn là số server tính.
2. Kiểm tra tính nhất quán: phiên bản, màu và pin phải thuộc đúng mẫu xe; showroom phải là showroom ô tô (`showroom_car`, cả xe buýt) hoặc showroom xe máy (`showroom_scooter`) theo loại xe, và nằm trong tỉnh đã chọn. Lỗi lựa chọn trả 400 với mã trường `invalidChoice`.
3. **Voucher:** còn `active`, trong khoảng `valid_from..valid_to`, áp dụng cho mẫu xe (`model_slugs` rỗng nghĩa là áp dụng mọi xe), chưa hết `usage_limit`. `/vouchers/validate` chỉ xem trước. `POST /orders` kiểm tra lại và tăng `used_count` **trong cùng transaction** với lệnh tạo đơn (`UPDATE … WHERE used_count < usage_limit`, không có dòng nào được cập nhật thì trả 409 `voucherExhausted`).
4. **Mã đơn:** `VF` + `yyMMdd` + `-` + 4 ký tự base32 không dễ nhầm (bỏ `0 O 1 I`), ví dụ `VF261220-K7Q2`. Trùng thì sinh lại, tối đa 3 lần.
5. **Số tiền cọc** = `deposit_amount` của mẫu xe, chụp lại vào đơn lúc tạo, cùng với `price_breakdown`.
6. **Trạng thái đơn:**

   ```
   pending ──mock-payment(success)──▶ paid
      │  └──mock-payment(failure)──▶ failed ──retry──▶ pending
      └──quá expires_at (15 phút)──▶ cancelled   (xét khi đọc đơn, không cần job chạy nền)
   ```

   `mock-payment` cập nhật có điều kiện: `UPDATE orders SET status=… WHERE code=:code AND user_id=:uid AND status='pending' AND expires_at > now()`. Nếu không có dòng nào được cập nhật thì trả 409. Nhờ vậy bấm hai lần không thanh toán hai lần. `paid` và `cancelled` là trạng thái cuối. Đơn chuyển sang `cancelled` thì hoàn lại lượt voucher.

7. **Trang kết quả** (`/dat-coc/ket-qua?code=`) lấy trạng thái từ `GET /orders/{code}`, không tin tham số trên URL.
8. **"Xe của tôi" (F-40)** = các đơn `paid`. "Lịch bảo dưỡng tiếp theo" = lịch dịch vụ sắp tới nếu có, nếu không thì gợi ý `paid_at + 6 tháng`.

**Đặt lịch (F-21, F-22)**

- Không bắt buộc đăng nhập. Có cookie hợp lệ thì gắn `user_id` để lịch hiện trong F-41.
- `modelSlug` phải là xe đang bán. `timeslot` phải là khung giờ cấu hình. Riêng lịch dịch vụ: `locationSlug` phải là xưởng dịch vụ trong tỉnh đã chọn, `services` chỉ chứa mã hạng mục (mã lá) có trong cây dịch vụ (ít nhất 1 mã), `odoKm` từ 0 đến 1.000.000. Khung giờ và cây dịch vụ nằm ở `data/catalog/services.json`, dùng chung cho Next.js (hiển thị) và API (kiểm tra).

**Hỗ trợ (F-43)**

- File đính kèm: tối đa 1 file, ≤ 5 MB, chỉ JPG, PNG hoặc PDF (kiểm tra cả đuôi file và magic bytes). Lưu vào volume `/data/uploads` với tên ngẫu nhiên.
- Trạng thái `new → in_progress → closed`, chỉ admin đổi được.

**Lead, liên hệ, nhận tin (F-04, F-44, F-02)**

- Lưu `Lead` với `source` là đường dẫn trang gửi (frontend gửi kèm).
- Nhận tin: upsert `Subscriber` theo email. Email đã đăng ký vẫn trả "thành công", để không lộ email nào đã có. Huỷ đăng ký thì ghi `unsubscribed_at` và lý do (F-42).

### 6.9 Chống lạm dụng

| Đối tượng                                                  | Giới hạn        | Khoá đếm    |
| ---------------------------------------------------------- | --------------- | ----------- |
| Đăng nhập                                                  | 5 lần / 15 phút | IP + email  |
| Đăng ký                                                    | 3 lần / giờ     | IP          |
| Quên mật khẩu                                              | 3 lần / giờ     | IP và email |
| Form công khai (lead, lái thử, dịch vụ, liên hệ, nhận tin) | 5 lần / 10 phút | IP          |
| Kiểm tra voucher                                           | 10 lần / phút   | userId      |
| Tạo đơn, ticket                                            | 10 lần / giờ    | userId      |

- Bộ đếm cửa sổ trượt nằm trong bộ nhớ process, nên Uvicorn chạy 1 worker. Nếu cần nhiều worker thì chuyển bộ đếm sang bảng Postgres.
- IP lấy từ `X-Forwarded-For` do Caddy đặt. Chỉ tin header này khi request đến từ Caddy: Uvicorn chạy với `--proxy-headers --forwarded-allow-ips` là IP của container Caddy. Container API không publish cổng ra ngoài.
- Vượt giới hạn: trả 429 `rateLimited` kèm `Retry-After`.
- Form công khai có thêm một ô ẩn làm bẫy bot (honeypot, trường `website`). Ô đó có giá trị thì bỏ qua yêu cầu nhưng vẫn trả 201. SPEC §1.2 đã chốt không dùng reCAPTCHA thật.

### 6.10 Migration, seed và triển khai

- Migration bằng **Alembic** trong `backend/alembic/versions`, commit cùng code. Tạo bằng `uv run alembic revision --autogenerate -m "<tên>"`, đọc lại file sinh ra trước khi commit.
- **Seed** (`uv run python -m app.seed`) chạy lại bao nhiêu lần cũng ra cùng kết quả:
  - danh mục từ `data/catalog/*.json`: chỉ đồng bộ toàn bộ khi bảng `catalog_settings` còn trống (DB mới, hoặc DB có từ trước khi có admin) hoặc khi chạy `--reset-catalog`. Các lần deploy sau seed không ghi đè bản admin đã sửa. Muốn đưa thay đổi trong JSON lên DB đã chạy thì sửa qua `/admin`, hoặc chạy `python -m app.seed --reset-catalog` (ghi đè mọi chỉnh sửa của admin);
  - voucher demo: `VFDEMO5` giảm 5%, tối đa 20.000.000đ; `INTERN10M` giảm 10.000.000đ;
  - 2 tài khoản: `demo@example.com` và `admin@example.com`. Mật khẩu lấy từ biến môi trường `SEED_DEMO_PASSWORD` và `SEED_ADMIN_PASSWORD`; thiếu biến thì không tạo tài khoản.
- **Docker:** `backend/Dockerfile` dựa trên `python:3.12-slim` với uv, cài theo `uv.lock`, chép `app/`, `alembic/` và `data/catalog/` (build context là gốc repo). Chạy bằng user không phải root.
- **Compose production** (`deploy/compose.yml`) thêm service `api`:
  - image `ghcr.io/<repo>-api:<sha>`, `env_file: .env`, không publish cổng;
  - volume `uploads:/data/uploads`;
  - `depends_on: db (healthy)`;
  - healthcheck `GET /api/v1/health`.
- **Caddyfile:** thêm `handle /api/v1/* { reverse_proxy api:8000 }` trước `reverse_proxy app:3000`.
- **Workflow:** build và đẩy thêm image `-api`. Job CI mới cho `backend/`: `ruff check`, `pytest` với service Postgres.
- **`deploy.sh`**, theo thứ tự:
  1. kéo image mới;
  2. `docker compose run --rm api alembic upgrade head`; lỗi thì dừng, giữ bản cũ;
  3. chạy seed;
  4. đổi container `api`, đợi `/api/v1/health`;
  5. đổi container `app` như hiện tại.
- Next.js build không cần API hay DB (§6.1). `API_INTERNAL_URL=http://api:8000` chỉ đọc lúc chạy.

### 6.11 Biến môi trường

| Biến                                        | Dùng ở     | Bắt buộc | Ghi chú                                                                          |
| ------------------------------------------- | ---------- | -------- | -------------------------------------------------------------------------------- |
| `DATABASE_URL`                              | api        | Có       | Dạng `postgresql+psycopg://user:pass@db:5432/vinfast`                            |
| `AUTH_SECRET`                               | api        | Có       | ≥ 32 byte. Production thiếu hoặc vẫn để giá trị mặc định thì API không khởi động |
| `SITE_URL`                                  | api        | Có       | Origin hợp lệ để chống CSRF, và dùng để dựng link đặt lại mật khẩu               |
| `ENV`                                       | api        | Có       | `development` / `production`                                                     |
| `SEED_DEMO_PASSWORD`, `SEED_ADMIN_PASSWORD` | api (seed) | Không    |                                                                                  |
| `UPLOAD_DIR`                                | api        | Không    | Mặc định `/data/uploads`                                                         |
| `API_INTERNAL_URL`                          | app        | Có       | `http://api:8000` (compose) / `http://localhost:8000` (dev)                      |

Next.js không còn cần `DATABASE_URL` hay `AUTH_SECRET`.

### 6.12 Kiểm thử và nghiệm thu backend

- **pytest:**
  - `services/pricing` (đủ tổ hợp phiên bản, màu nâng cao, thuê pin, voucher % có trần);
  - chuyển trạng thái đơn (kể cả chuyển không hợp lệ);
  - schema (SĐT, CCCD, biển số, ngày quá khứ);
  - API test qua TestClient với Postgres thật: đăng ký → đăng nhập → tạo đơn → thanh toán; xem đơn của người khác → 404; thanh toán hai lần → 409; sai `Origin` → 403.
- **Kiểm thử tay theo SPEC §10 tiêu chí 3–5**, thêm: sửa giá trong request bằng DevTools thì đơn vẫn đúng giá; đổi mật khẩu thì phiên ở trình duyệt khác bị đăng xuất; đăng nhập sai 6 lần bị chặn.
- Tài liệu API tự sinh ở `/api/v1/docs`. Chỉ bật khi `ENV != production`, hoặc chỉ admin xem được.

---

## 7. Yêu cầu phi chức năng

| Mã    | Yêu cầu                                                                                                                                                                      |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NF-01 | Responsive 375 / 768 / 1024 / 1440px; mobile-first                                                                                                                           |
| NF-02 | Lighthouse Performance ≥ 85 (trang có 3D ≥ 70), SEO ≥ 90, A11y ≥ 90                                                                                                          |
| NF-03 | LCP < 2.5s trên trang chủ; ảnh dạng `next/image` (AVIF/WebP), lazy-load                                                                                                      |
| NF-04 | i18n: toàn bộ chuỗi UI trong `messages/{vi,en}.json`; dữ liệu xe có trường i18n; định dạng tiền `1.079.000.000 ₫` (vi) / `VND 1,079,000,000` (en)                            |
| NF-05 | Bảo mật: mật khẩu bcrypt, cookie session `httpOnly` `secure`, CSRF (kiểm tra `Origin` + `SameSite=Lax`, §6.4), rate-limit cho auth và form, CCCD lưu dạng che `********1234` |
| NF-06 | A11y: điều hướng bằng bàn phím trong mega menu và stepper, `aria-*` cho tab/accordion, tương phản AA                                                                         |
| NF-07 | SEO: metadata theo trang, OG image, sitemap.xml; **`noindex` trên môi trường deploy** (bài tập)                                                                              |
| NF-08 | Trình duyệt: Chrome, Edge, Safari, Firefox bản mới nhất; iOS Safari 16+                                                                                                      |
| NF-09 | Mã nguồn: TypeScript strict, ESLint + Prettier; backend Python có type hint, `ruff`, `pytest`; CI pass                                                                       |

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
