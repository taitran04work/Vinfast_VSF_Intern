# Nguồn tài nguyên (CREDITS)

Dự án thực tập, không phải website chính thức của VinFast. Tài nguyên bên dưới chỉ dùng cho mục đích học tập trong phạm vi bài tập.

## Ảnh

| Thư mục                 | Nguồn                                                                                        | Ghi chú                                                                                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/images/vinfast` | CDN của [vinfastauto.com](https://vinfastauto.com/vn_vi) (`static-cms-prod.vinfastauto.com`) | Bản quyền thuộc VinFast. Tải ngày 20/12/2026 bằng `npm run assets:fetch`; ảnh rộng hơn 2560px hoặc nặng hơn 300 KB được thu nhỏ và nén lại, nội dung giữ nguyên |

Tài liệu PDF (sổ bảo hành, hướng dẫn sử dụng ứng dụng) không lưu trong repo: trang web dẫn thẳng tới bản gốc trên CDN của VinFast.

## Mô hình 3D

Cả hai model dùng giấy phép [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/): được dùng và chỉnh sửa, bắt buộc ghi tên tác giả. Thiết kế xe thuộc VinFast.

| File                     | Model                                                                                                                             | Tác giả                                                            | Giấy phép |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------- |
| `public/models/vf-3.glb` | [Vinfast VF3 Plus 2026](https://sketchfab.com/3d-models/vinfast-vf3-plus-2026-aa87e1cd1fdd42ae92e5a397e3d5b125)                   | Hoàng Huy ([danghoanghuy69](https://sketchfab.com/danghoanghuy69)) | CC BY 4.0 |
| `public/models/vf-9.glb` | [Vinfast VF9 model (no interior)](https://sketchfab.com/3d-models/vinfast-vf9-model-no-interior-cac6cb95b9084d0abee37dccb46fa10b) | Giang Trần ([giangtnh2206](https://sketchfab.com/giangtnh2206))    | CC BY 4.0 |

**Chỉnh sửa so với bản gốc** (`npm run models:optimize`, xem `scripts/optimize-models.mjs`):

- Quy đổi về đơn vị mét theo chiều dài xe thật (VF 3: 3,19 m; VF 9: 5,118 m), đặt tâm xe ở gốc toạ độ, bánh chạm mặt đất.
- Gộp mesh và vật liệu trùng, giảm lưới (VF 3 giữ khoảng 50%, VF 9 khoảng 25% số đỉnh), nén hình học Draco, texture WebP tối đa 1024px. Dung lượng: VF 3 từ 14,7 MB còn 0,9 MB; VF 9 từ 40,5 MB còn 1,0 MB.
- Màu sơn thân xe được đổi khi hiển thị (vật liệu `Blue_Car_Paint.001` của VF 3, `Car_Paint.002` của VF 9).

File gốc tải từ Sketchfab (cần đăng nhập) đặt tại `assets-src/models/` với tên mặc định của Sketchfab, không commit.

## Thư viện chép vào `public`

| Thư mục        | Nguồn                                                                                                                | Giấy phép  |
| -------------- | -------------------------------------------------------------------------------------------------------------------- | ---------- |
| `public/draco` | Bộ giải nén [Draco](https://github.com/google/draco) của Google, chép nguyên từ `three/examples/jsm/libs/draco/gltf` | Apache-2.0 |
