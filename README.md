# Nâng cấp truyền thông cộng đồng — pctt.avuonghydro.com

Gói v2.3 · 19/12/2026

**v2.3 (V9.16):**
- Tab **Hồ A Vương** (`hoavuong-tab.js`, `#hoavuong`, đứng sau Tổng quan): ảnh toàn cảnh `img/hoavuong-toancanh-*.jpg` gắn số liệu trực tiếp (mực nước hồ, lưu lượng về hồ, xả tràn, qua nhà máy, tổng xả hạ du), dung tích nội suy theo đường đặc tính lòng hồ, biểu đồ 24 giờ, thước mực nước, thông số công trình. Số liệu từ `/api/qt1865-compliance?mode=pctt-hydro`.
- Tab **Truyền thông** (`truyenthong-tab.js`, `#truyenthong`, cuối thanh tab): 48 bài về A Vương trên evngenco2.vn, lọc theo chủ đề, tìm kiếm. Thêm/sửa bài trong `truyenthong.json`.
- Thanh tab: tự co giãn, cuộn ngang khi chật (style `v916-nav-fit` trong index.html).

**v2.2 (V9.16):** thêm tab **Bản đồ mưa** (`rain-tab.js`, link `#bandomua`, `#bandomua/24h|48h|72h`):
- **Mưa thực đo hôm nay**: 92 trạm đo mưa VRAIN công khai trên địa bàn TP Đà Nẵng (gồm lưu vực Vu Gia – Thu Bồn), lấy qua API Vercel `av-monitor-reservoir.vercel.app/api/rain?source=vrain-public&city=32` (VRAIN chặn gọi trực tiếp từ trình duyệt nên phải qua máy chủ).
- **Dự báo 24h / 48h / 72h**: mô hình châu Âu ECMWF IFS 9 km (Open-Meteo) tại đúng vị trí các trạm, qua `?source=ecmwf-map` (máy chủ lưu đệm 30 phút). Nếu API chưa cập nhật, trang tự gọi thẳng Open-Meteo.
- Cần push thêm repo **av-monitor-reservoir** (file `api/rain.js` có 2 nguồn mới) để Vercel triển khai; không thêm hàm mới nên không vượt giới hạn 12 hàm của gói Vercel miễn phí.

**v2.1:** đã đưa video **V7** (Hướng dẫn xem trang Tổng quan – chỉ ở tab Video hướng dẫn, nhóm “Hướng dẫn sử dụng trang số liệu”) và **V8** (Hướng dẫn dùng tab An toàn hạ du – hiện ở cả tab Video và mục Video của tab An toàn hạ du) vào `video/`. Tab An toàn hạ du: các mục xếp nối tiếp, bấm nút cuộn tới mục, cuộn tay nút tự sáng.

**v2.0 (V9.15):** tab **An toàn hạ du** thành một ứng dụng nhiều mục: thanh chọn nhanh ở đầu (Tình hình hôm nay · 5 điều cần nhớ · Video · Khi có lũ, làm gì? · Mốc báo động · Hỏi – đáp · Liên hệ khẩn cấp · Lưu & chia sẻ). Bấm mục nào nội dung hiện ngay trong tab, không chuyển trang; thanh chọn dính dưới thanh đầu trang khi cuộn. `nguoidan.html` dùng chung đúng giao diện này (một nguồn, sửa một nơi).
- **Nội dung chữ** (5 điều, tình huống, mốc báo động, hỏi – đáp, **danh bạ khẩn cấp**) chuyển sang `antoan-noidung.json`. Số điện thoại sửa ở mục `contacts` của file này (không còn ở nguoidan.html).
- Link mở thẳng từng mục: trang chính `#antoan/hoi-dap`, `#antoan/lien-he`, `#antoan/video-V3`…; trang riêng `nguoidan.html#hoi-dap`… (link cũ vẫn dùng được).

**v1.6 (V9.14):** thêm tab **Video hướng dẫn** ngay sau tab An toàn hạ du (file `video-tab.js`, link `#video`, từng video `#video-V1`…). Video chưa có `src`/`youtube` hiện ô “Sắp có” (V7 – hướng dẫn trang Tổng quan đang thực hiện). Trường mới `group` trong `videos.json` để xếp nhóm. Icon tab An toàn hạ du và Video hướng dẫn đổi sang biểu tượng đơn sắc cho đồng bộ với các tab khác. Sửa tiêu đề, mô tả và ảnh chia sẻ của trang chính (`og-tongquan.jpg`); Zalo lưu bộ nhớ đệm bản xem trước cũ, khi gửi lần đầu nên dùng link `https://pctt.avuonghydro.com/?v=3`.

**v1.5:** đã đưa 6 video V1–V6 vào thư mục `video/` (MP4 + ảnh bìa JPG). Mục 🎬 Video: video nổi bật (`featured`) hiện to, các video khác xếp lưới; xem ngay trên trang, tự gợi ý “Xem tiếp”, nút Chia sẻ và Tải về. Tab An toàn hạ du có thêm nút 🎬 Video hướng dẫn. Đổi video nổi bật: sửa `featured` trong `videos.json`. Nếu lượt xem tăng mạnh (GitHub Pages khuyến nghị dưới 100 GB/tháng), đưa video lên YouTube rồi điền `youtube` thay cho `src`.

**v1.4:** giao diện sáng/tối (mặc định tối), trang rộng tới 1560 px.

**v1.3:** thêm mục **🎬 Video hướng dẫn** trên `nguoidan.html`, đọc từ `videos.json` (V1–V6). Mục tự ẩn khi chưa có video; điền `src` (file `video/V1.mp4`, dưới 25 MB) hoặc `youtube` (mã hay link) là hiện. Link chia sẻ từng video: `nguoidan.html#video-V1`.

**v1.2 (V9.13):** tab đổi tên thành **🛟 An toàn hạ du**; link chia sẻ chính `pctt.avuonghydro.com/#antoan` (link cũ `#nguoidan` vẫn dùng được); trang `nguoidan.html` đổi tiêu đề thành “An toàn hạ du sông Vu Gia” (giữ tên file để QR đã in không hỏng). · Thủy điện A Vương

**v1.1 (V9.12):** logo EVNGENCO2 – A Vương bo góc ở đầu trang chính, trang người dân, tờ rơi và ảnh chia sẻ; tab Người dân chuyển xuống cuối thanh tab (có chấm màu theo mức báo động, tự cuộn tới trên điện thoại); trang `nguoidan.html` có nút 🏠 Trang chủ ở đầu trang, trong phần mở đầu, cuối trang và thanh nút nổi trên điện thoại.

Mục tiêu: giữ nguyên trang số liệu chuyên sâu (AVC Hydro Monitor V9.10). Bổ sung thêm một **lớp dành cho người dân**: dễ hiểu, xem tốt trên điện thoại, chia sẻ được qua Zalo, có hướng dẫn an toàn. Cách làm học theo trang cộng đồng của Thủy điện Bản Vẽ, nhưng có thêm số liệu thời gian thực.

**Không sửa mã gốc 258 KB của `index.html`.** Chỉ thêm 2 khối nhỏ (xem Bước 2).

---

## 1. Danh sách file

| File | Công dụng |
|---|---|
| `nguoidan.js` | Module chính. Tự chèn tab **🛟 An toàn hạ du** vào đầu thanh tab của trang hiện có, đồng thời vẽ khối "Tình hình sông hôm nay" trên `nguoidan.html`. |
| `nguoidan.html` | Trang người dân: tình hình sông, 5 điều cần nhớ, xử lý 6 tình huống, mốc báo động, công cụ "Nhà tôi ngập ở mức nào?", hỏi – đáp 16 câu (có ô tìm kiếm), danh bạ khẩn cấp, mã QR, nút cài ứng dụng. |
| `thongbao.json` | Thông báo vận hành dạng file tĩnh (cách A, đơn giản nhất). |
| `thongbao-google-sheet/Code.gs` | Thông báo vận hành từ Google Sheet (cách B, nên dùng mùa lũ). |
| `manifest.json`, `sw.js`, `icons/` | PWA: cài ra màn hình chính, mở được khi mạng yếu. |
| `og-image.jpg` | Ảnh xem trước khi gửi link qua Zalo, Facebook. |
| `qr-nguoidan.png`, `poster.html` | Mã QR và tờ rơi A4 để in, dán ở nhà văn hóa thôn, đầu cầu, ngầm tràn. |
| `them-vao-index.html` | 2 khối mã cần thêm vào `index.html`. |

## 2. Triển khai (khoảng 15 phút)

> **Đã thực hiện ngày 18/12/2026 (V9.11):** các file đã có trong repo, `index.html` đã được sửa sẵn Phần 1 và Phần 2. Chỉ còn commit và push.

1. **Upload các file** lên thư mục gốc của repo GitHub Pages đang chạy `pctt.avuonghydro.com`, cùng cấp với `index.html`. Giữ nguyên thư mục `icons/`.
2. **Sửa `index.html`** theo `them-vao-index.html`:
   - *Phần 1:* thay dòng `<title>…</title>` bằng khối title, meta mô tả, Open Graph và manifest.
   - *Phần 2:* dán ngay trước `</body>` cuối cùng.
3. Commit, đợi GitHub Pages build xong (1–2 phút). Sau đó kiểm tra:
   - `https://pctt.avuonghydro.com/` → có tab **🛟 An toàn hạ du** đứng đầu. Trên điện thoại, trang tự mở tab này.
   - `https://pctt.avuonghydro.com/#antoan` → mở thẳng tab An toàn hạ du. Dùng link này khi gửi cho người dân.
   - `https://pctt.avuonghydro.com/nguoidan.html` → trang hướng dẫn đầy đủ.
   - Dán link vào Zalo để xem có hiện ảnh `og-image.jpg` không. Zalo lưu bộ nhớ đệm, nếu chưa hiện thì thêm `?v=2` vào cuối link.
4. Muốn mở tab "Tổng quan" như cũ trên điện thoại: đặt `openOnMobile: false` trong `ND_CONFIG`.

## 3. Đăng thông báo vận hành (xả lũ)

**Cách A — file `thongbao.json`** (không cần cài gì):
sửa file trên GitHub (nút ✏️), đổi `"active": true`, ghi `message`, `noticeTime`, `ref`, rồi Commit.
GitHub Pages lưu bộ nhớ đệm tối đa khoảng 10 phút, nên thông báo có thể hiện chậm.

**Cách B — Google Sheet** (khuyến nghị cho mùa lũ, hiện sau khoảng 1 phút):
1. Làm theo hướng dẫn ở đầu file `thongbao-google-sheet/Code.gs`: tạo Sheet, dán mã, chạy `caiDat()`, triển khai Ứng dụng web.
2. Trong `index.html` (Phần 2) và `nguoidan.html` (thêm `window.ND_CONFIG = { noticeUrl: '…/exec' }` trước dòng nạp `nguoidan.js`), thay `noticeUrl` bằng URL `…/exec`.
3. Người trực chỉ cần thêm dòng mới ở dòng 2 của Sheet, rồi đánh dấu ô "Hiển thị".

Trang tự hỏi thông báo mỗi 60 giây. Có thông báo mới thì tab Người dân hiện **chấm đỏ**. Nút **Chia sẻ** gửi nội dung thông báo kèm link sang Zalo bằng một chạm.

> ⚠ Nên ban hành quy định nội bộ: ai soạn, ai duyệt, nội dung phải khớp văn bản gửi cơ quan PCTT.

## 4. Những phần cần anh bổ sung (đang để trống)

- [ ] **Danh bạ khẩn cấp** trong `nguoidan.html`: khối `window.ND_CONTACTS` (số trực ca nhà máy, BCH PCTT thành phố, UBND/BCH xã hạ du). Số nào để trống sẽ hiện "Đang cập nhật". Nhớ điền cả trên `poster.html`.
- [ ] **Câu hỏi "Nhà máy có xả lén không?"**: ghi rõ cách A Vương thông báo (văn bản, còi, loa, tin nhắn…) và thời gian báo trước. Chỗ này đang đánh dấu vàng.
- [ ] **Rà soát hỏi – đáp** về chuyên môn, đặc biệt câu nguyên tắc "không làm tăng lũ hạ du". Nếu muốn, điền số hiệu quyết định của quy trình liên hồ hiện hành.
- [ ] Logo chính thức của Công ty, nếu muốn thay biểu tượng giọt nước trong `icons/` và `og-image.jpg`.
- [ ] Ảnh và video thực tế (đập tràn, hạ du, tập huấn) cho giai đoạn sau.
- [ ] Nếu vùng hạ du có đồng bào Cơ Tu: bản dịch hoặc ghi âm "5 điều cần nhớ".

## 5. Việc nên làm thêm trong `index.html` (không bắt buộc)

- Tên trang ghi "AI +4h", nhưng chú thích biểu đồ ghi "Dự báo +4h (mô hình cũ)". Nên thống nhất cách gọi.
- **Dự báo RF V2 đang trễ:** lúc kiểm tra (09:45 ngày 18/12), bản dự báo mới nhất trong Supabase phát hành lúc 00:00 (17:00 UTC), tức đã gần 10 giờ. Tab Người dân tự ẩn dự báo cũ hơn 3 giờ, nên hiện không hiển thị dòng "Tham khảo". Nên kiểm tra workflow `rf-downstream-v2-shadow`.
- **Số liệu hồ A Vương** trên API PCTT bị trống lúc 08:00–09:00. Tab Người dân tự lấy giá trị gần nhất (07:00) và ghi rõ giờ.

## 6. Thông số chỉnh được (`window.ND_CONFIG`)

| Khóa | Mặc định | Ý nghĩa |
|---|---|---|
| `noticeUrl` | `thongbao.json` | Nguồn thông báo (file hoặc URL Apps Script). Để `''` thì tắt. |
| `openOnMobile` | `true` | Điện thoại mở trang sẽ vào tab Người dân. |
| `refreshMs` | `120000` | Chu kỳ làm mới số liệu (ms). |
| `staleMs` | 3 giờ | Số đo cũ hơn mức này bị ghi "số liệu chậm". |
| `watchMarginM` | `0.5` | Cách BĐ I dưới 0,5 m thì chuyển sang "Cần theo dõi". |
| `rfMaxAgeMs`, `rfMaxHorizon` | 3 giờ, 4 | Chỉ hiện dự báo còn mới, tối đa +4 giờ. |
| `bigSpillM3s` | `50` | Xả tràn từ mức này trở lên thì tô cảnh báo. |
| `stations` | Hội Khách, Ái Nghĩa | Mốc BĐ I–III và đỉnh lũ 2025, lấy từ cấu hình hiện tại của trang. |

Mỗi lần sửa `nguoidan.js`: tăng `?v=` ở thẻ script. Nếu sửa `sw.js` thì tăng `VERSION` để điện thoại người dân nhận bản mới.

## 7. Nguồn dữ liệu (chỉ đọc, giống trang chính)

- Trạm hạ du: Supabase `downstream_manual_observations` (khóa publishable).
- Dự báo: Supabase `rf_downstream_shadow_forecasts`, model `RF_DOWNSTREAM_V2_SEQ6_20261020_R1`.
- 4 hồ: `av-monitor-reservoir.vercel.app/api/qt1865-compliance?mode=pctt-hydro`.
- Số liệu gần nhất được lưu trong máy người xem, nên khi mất mạng trang vẫn hiện số cũ, kèm dòng ghi rõ là số lưu lần trước.
