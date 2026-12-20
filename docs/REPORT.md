# Báo cáo tiến độ so với SPEC và PLAN

> Tối CN 20/12/2026 · Demo 12:00 T2 21/12/2026 · Đối chiếu [SPEC.md](SPEC.md) (§2 sơ đồ trang, §10 tiêu chí nghiệm thu), [PLAN.md](PLAN.md) (§6 backend, §7 backlog) với code và lịch sử git trên nhánh `nguyenquoctoan0310`. Mọi mục ghi "xong" đã chạy trên staging (`https://vfast.japaneast.cloudapp.azure.com`).

**Tóm tắt:**

- Backend B0 → B6 đã xong, kể cả admin. Admin là việc mức Could; sau khi mở rộng, admin còn sửa được giá và danh mục.
- Phía giao diện còn 3 việc Must làm hỏng tiêu chí demo: trang chi tiết xe máy (T-16), trang VF 8 đầy đủ có 3D, và so sánh chi phí nhiên liệu (T-15).

## 1. Tiêu chí nghiệm thu (SPEC §10)

| #   | Tiêu chí                                                                                        | Trạng thái                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 1   | Trang chủ đủ 8 section, mega menu desktop và mobile, đổi vi/en                                  | Đạt                                                                                                                         |
| 2   | Trang VF 8: xoay 3D, đổi 4 màu, 3 hotspot, thông số theo tab, so sánh nhiên liệu                | **Chưa đạt.** 3D chỉ có VF 3 và VF 9 (chưa có model VF 8 hợp lệ); trang VF 8 mới là trang khung; chưa có so sánh nhiên liệu |
| 3   | Đặt cọc khi chưa đăng nhập → đăng ký → quay lại đúng bước → voucher → thanh toán → có đơn và xe | Đạt, đã thử trên staging với VF WILD (chưa thử đúng VF 8 Plus)                                                              |
| 4   | Thanh toán thất bại → `failed` → thử lại được                                                   | Đạt                                                                                                                         |
| 5   | Đăng ký lái thử và đặt lịch dịch vụ, hiện trong tài khoản                                       | Đạt                                                                                                                         |
| 6   | Bản đồ lọc Hà Nội + Trạm sạc ô tô                                                               | Đạt                                                                                                                         |
| 7   | So sánh 3 xe với lọc "Khác nhau", dự toán lăn bánh và trả góp đúng config                       | Đạt                                                                                                                         |
| 8   | HTTPS, có banner thực tập                                                                       | Đạt                                                                                                                         |

## 2. Ticket (PLAN §7)

**Đã xong:**

- Nền tảng và giao diện chung: T-01 → T-11.
- 3D và trang chi tiết ô tô: T-12, T-13, T-14 (chỉ VF 3 và VF 9 đủ section).
- So sánh xe, dự toán lăn bánh, dự toán trả góp: T-17, T-18, T-19.
- Backend và các luồng: T-20 → T-32, T-35, T-36, T-37.

**Còn lại:**

| Ticket          | Ưu tiên              | Việc còn lại                                                                                                             |
| --------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| T-16            | M                    | Chưa có route `/xe-may-dien/[slug]`. Mọi thẻ xe máy trong mega menu và trang danh sách đang dẫn tới trang 404            |
| T-15            | S (thuộc tiêu chí 2) | Chưa có khối so sánh chi phí nhiên liệu trên trang chi tiết ô tô (code mới có chú thích chỗ chèn)                        |
| T-14, T-12 VF 8 | M (tiêu chí 2)       | VF 8 chưa có model 3D. Phương án nhanh: kịch bản demo dùng VF 9 (đã có 3D, hotspot, đổi màu), ghi chú lý do trong README |
| T-34            | M                    | QA theo checklist nghiệm thu, Lighthouse, README, kịch bản demo, tag `v1.0`                                              |
| T-33            | C                    | Chatbot FAQ chưa làm, có thể bỏ                                                                                          |

## 3. Route trong SPEC §2 chưa có

| Route                        | Ưu tiên | Ghi chú                                                                           |
| ---------------------------- | ------- | --------------------------------------------------------------------------------- |
| `/xe-may-dien/[slug]` (#5)   | M       | Xem T-16                                                                          |
| `/chinh-sach-bao-mat` (#21)  | S       | Form lái thử có link tới trang này nên đang ra 404; làm giống `/dieu-khoan` (MDX) |
| `/du-toan/xe-may-dien` (#15) | C       | Mega menu xe máy có link tới, đang 404                                            |
| `/phu-kien` (#18)            | C       | Header có link tới, đang 404                                                      |
| `/tin-tuc` (#19)             | C       | Menu hamburger có link tới, đang 404                                              |

## 4. Quy trình (PLAN §8)

- Chưa merge vào nhánh chính `taitran`. Toàn bộ code nằm trên `nguyenquoctoan0310` và staging deploy từ nhánh này. Cần chốt với team có mở PR merge trước giờ demo hay không.
- Bản đồ chưa lọc được theo Phường/xã vì chưa có dữ liệu phường (ngoài tiêu chí demo).

## 5. Đề xuất thứ tự đến 12:00 T2

1. **T-16 trang chi tiết xe máy** (khoảng 2 giờ): trang khung từ catalog như các ô tô khác (hero, phiên bản/màu, thông số, lead form). Việc này xoá các link 404 mức Must.
2. **T-15 so sánh nhiên liệu** (khoảng 1,5 giờ), nhúng vào trang chi tiết ô tô.
3. **Tiêu chí 2:** dùng VF 9 trong kịch bản demo, thay vì tìm model VF 8 (rủi ro cao, có thể không có model hợp lệ).
4. **Dọn link 404:** thêm `/chinh-sach-bao-mat`. Với phụ kiện, tin tức và tính chi phí xe máy, làm trang "đang cập nhật" hoặc tạm ẩn link.
5. **T-34:** chạy lại 8 tiêu chí trên staging, viết README và kịch bản demo, tag `v1.0`, cập nhật PLAN §6.5.
