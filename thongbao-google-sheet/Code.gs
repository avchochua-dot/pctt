/**
 * THÔNG BÁO VẬN HÀNH – Google Sheet → JSON cho trang pctt.avuonghydro.com
 * Công ty CP Thủy điện A Vương · v1.0 · 12/2026
 *
 * Cách cài (một lần):
 *  1. Tạo Google Sheet mới, đặt tên "AVC – Thông báo vận hành".
 *  2. Tiện ích mở rộng → Apps Script → xóa mã mẫu, dán toàn bộ file này → Lưu.
 *  3. Chạy hàm caiDat() một lần (cấp quyền khi được hỏi) → tạo trang tính "ThongBao" có sẵn tiêu đề và ô chọn.
 *  4. Triển khai → Triển khai mới → Loại: Ứng dụng web
 *       Thực thi với tư cách: Tôi · Người có quyền truy cập: Bất kỳ ai
 *     → Sao chép URL dạng https://script.google.com/macros/s/……/exec
 *  5. Dán URL đó vào noticeUrl trong ND_CONFIG (xem README).
 *  6. Chỉ chia sẻ quyền SỬA Sheet cho người được giao đăng thông báo.
 *
 * Cách dùng hằng ngày:
 *  - Thêm 1 dòng mới NGAY DƯỚI TIÊU ĐỀ (dòng 2) cho mỗi thông báo, đánh dấu ô "Hiển thị".
 *  - Trang web hiện dòng ĐẦU TIÊN (tính từ trên xuống) đang được đánh dấu "Hiển thị" và chưa hết hạn.
 *  - Kết thúc xả: thêm dòng loại "end", hoặc bỏ đánh dấu "Hiển thị" để ẩn hẳn.
 */

var SHEET = 'ThongBao';
var HEAD = ['Hiển thị', 'Loại', 'Tiêu đề (để trống = tự động)', 'Nội dung thông báo', 'Thời gian thông báo', 'Số văn bản', 'Hết hạn lúc (không bắt buộc)', 'Đơn vị phát hành', 'Người nhập', 'Ghi chú nội bộ (không hiển thị)'];

function doGet(e) {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('notice');
  var body = hit || JSON.stringify(readNotice_());
  if (!hit) cache.put('notice', body, 30); // giữ 30 giây để chịu tải đông người xem
  var out = ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
  return out;
}

function readNotice_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  if (!sh) return { active: false, error: 'Chưa có trang tính ThongBao' };
  var rows = sh.getDataRange().getValues();
  var now = new Date();
  for (var i = 1; i < rows.length; i++) {
    var r = rows[i];
    if (r[0] !== true) continue;
    if (!String(r[3] || '').trim()) continue;
    var exp = r[6] instanceof Date ? r[6] : null;
    if (exp && exp < now) continue;
    var t = r[4] instanceof Date ? r[4] : null;
    return {
      active: true,
      type: String(r[1] || 'other').trim().toLowerCase(),
      title: String(r[2] || ''),
      message: String(r[3]),
      noticeTime: t ? Utilities.formatDate(t, 'Asia/Ho_Chi_Minh', "yyyy-MM-dd'T'HH:mm:ss'+07:00'") : '',
      ref: String(r[5] || ''),
      expiresAt: exp ? Utilities.formatDate(exp, 'Asia/Ho_Chi_Minh', "yyyy-MM-dd'T'HH:mm:ss'+07:00'") : '',
      issuer: String(r[7] || 'Công ty CP Thủy điện A Vương'),
      updatedAt: Utilities.formatDate(now, 'Asia/Ho_Chi_Minh', "yyyy-MM-dd'T'HH:mm:ss'+07:00'")
    };
  }
  return { active: false };
}

/** Chạy một lần để tạo trang tính mẫu */
function caiDat() {
  var ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone('Asia/Ho_Chi_Minh');
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  sh.clear();
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#0b5fa5').setFontColor('#ffffff').setWrap(true);
  sh.setFrozenRows(1);
  var n = 200;
  sh.getRange(2, 1, n, 1).insertCheckboxes();
  sh.getRange(2, 2, n, 1).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(['start', 'change', 'end', 'other'], true).setAllowInvalid(false)
    .setHelpText('start = bắt đầu xả · change = thay đổi lưu lượng · end = kết thúc xả · other = thông tin khác').build());
  sh.getRange(2, 5, n, 1).setNumberFormat('HH:mm dd/MM/yyyy');
  sh.getRange(2, 7, n, 1).setNumberFormat('HH:mm dd/MM/yyyy');
  sh.getRange(2, 4, n, 1).setWrap(true);
  sh.setColumnWidth(1, 80); sh.setColumnWidth(2, 90); sh.setColumnWidth(3, 200); sh.setColumnWidth(4, 520);
  sh.setColumnWidths(5, 4, 150); sh.setColumnWidth(10, 220);
  sh.getRange(2, 1, 1, 9).setValues([[false, 'start', '',
    'Hồ thủy điện A Vương thông báo: bắt đầu xả nước qua đập tràn từ 14 giờ 00 ngày …/…/…, lưu lượng xả dự kiến từ … đến … m³/s. Đề nghị người dân vùng hạ du không xuống sông, không đánh bắt cá, chủ động phòng tránh.',
    new Date(), '…/TB-AVC', '', 'Công ty CP Thủy điện A Vương', '']]);
  SpreadsheetApp.getUi().alert('Đã tạo trang tính "ThongBao". Dòng 2 là mẫu (chưa hiển thị). Tiếp theo: Triển khai → Ứng dụng web.');
}

/** Kiểm tra nhanh: Chạy → xem Nhật ký thực thi */
function thuDoc() { Logger.log(JSON.stringify(readNotice_(), null, 2)); }
