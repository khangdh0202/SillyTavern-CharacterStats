# Lịch sử phiên bản — Character State

> [English](CHANGELOG.md) · **Tiếng Việt**

Những thay đổi đáng chú ý. Số phiên bản khớp với `manifest.json`.

## [3.7.3] — 2026-12-30

- **Đồng hồ chạy đúng nhịp hơn.** AI được dặn chỉ tính phần thời gian mà câu trả lời kể: khoảng 1–5 phút cho một đoạn trao đổi ngắn, 10–30 phút cho cảnh dài hơn, chỉ tính bằng giờ khi đi đường, ngủ, chờ hoặc tua truyện.
- **Mỗi câu trả lời chỉ tính giờ một lần.** Trước đây AI vừa dùng tool thời gian vừa viết giờ thì cả hai bị cộng dồn.
- **Cập nhật bằng thẻ chữ chạy được cả trong chat Storyline**, dành cho lúc tắt function calling. Cần Storyline 0.5.3 trở lên.
- **Update ghi tên persona của bạn giờ vào đúng sheet của bạn.** Khi không có function calling, AI hay viết tên thay cho {{user}} và thay đổi bị từ chối.
- **"Thay toàn bộ" giờ hoàn tác được.** Trước đây snapshot an toàn được chụp sau khi sheet đã bị xoá, nên khôi phục lại chỉ ra sheet trống.

## [3.7.2] — 2026-12-27

- **AI thiết kế sheet không còn làm mất dữ liệu custom.** Trước đây khi AI soạn một sheet, chỉ có chỉ số được ghi, phần custom bị bỏ đi mà không báo.
- **Cập nhật dữ liệu custom không còn dừng giữa chừng.** Khi JSON trong phần chữ custom có một giá trị đơn ở chỗ mà dữ liệu custom là object, thay đổi vẫn được ghi, nhưng phần chữ, lịch sử, nhật ký và thẻ sự kiện thì không.
- Code được tách thành nhiều module hơn. Prompt, cài đặt và giao diện giữ nguyên.

## [3.7.1] — 2026-12-07

- **Áp component** chạy lại được; trước đây lúc nào cũng báo *Clipboard does not contain a Character State schema* ([issue #1](https://github.com/khangdh0202/SillyTavern-CharacterStats/issues/1)). Chỉ thêm những chỉ số nhân vật chưa có.
- **Chọn** trong trình sửa chỉ số hiện lại các ô chọn ([issue #2](https://github.com/khangdh0202/SillyTavern-CharacterStats/issues/2)).
- Cửa sổ không còn bị cắt phần trên khi màn hình rộng từ 701 tới 1000 px.
- Trên điện thoại, bấm được mọi nút ở đầu sheet và trình sửa chỉ số không còn cuộn ngang.

## [3.7.0] — 2026-12-04

- **Character State trong bảng Extensions**, có nút mở nhanh.
- Đầu sheet hiện chế độ đang dùng (Đơn giản hay Nâng cao).
- Đèn sức khoẻ cảnh báo khi chưa kết nối API.
- Trau chuốt giao diện cho đồng bộ với các extension cùng bộ.

## [3.6.0] — 2026-11-28

- **Đèn sức khoẻ**: nay tính theo chuỗi lượt lỗi hiện tại, và nút **Đếm lại từ đây** để bắt đầu đếm mới. *Đối chiếu lại sheet* báo kết quả sau câu trả lời.
- Code được tách thành module, cách hoạt động không đổi.

## [3.5.0] — 2026-11-28

- **Giao diện Đơn giản / Nâng cao** — Đơn giản ẩn các điều khiển chuyên sâu, mọi thứ vẫn chạy bên dưới. Người cài mới bắt đầu ở Đơn giản, người dùng cũ giữ Nâng cao.
- **Thiết lập câu chuyện** — chọn thể loại, chọn sheet cho từng người trong chat, xem lại rồi bắt đầu. Chỉ ghi vào chat hiện tại và chụp snapshot trước.

## [3.4.0] — 2026-11-27

- **Đèn sức khoẻ model** — một chấm trên nút Bảng nhân vật cho biết 20 lượt gần nhất model theo đúng định dạng cập nhật tới đâu. Bảng của nó liệt kê lỗi, và **Đối chiếu lại sheet** soạn sẵn vào ô chat một yêu cầu cập nhật lại sheet (bạn tự bấm gửi).
- Cài đặt **Bộ tool** — *Gọn* (mặc định) bỏ một tool đã được tool khác lo trọn. *Đầy đủ* giữ danh sách cũ.

## [3.3.0] — 2026-11-27

- **Prompt chia làm hai** — luật và định nghĩa chỉ số nằm ở đầu prompt và không đổi giữa các lượt; giá trị hiện tại nằm trong một khối nhỏ cạnh tin mới nhất. Không bỏ bớt gì, và chat nhóm vẫn dùng một khối. *Bố cục prompt* cho phép quay về Cổ điển.

## [3.2.5] — 2026-11-26

- Dấu của thẻ sự kiện được ẩn khỏi prompt, và dấu giả còn lưu trong chat cũ được dọn.

## [3.2.4] — 2026-11-26

- Dấu thẻ sự kiện do model tự viết bị xoá, và model được báo là chưa có gì được ghi.

## [3.2.3] — 2026-11-15

- Trình sửa Custom có ô JSON cho dữ liệu custom lưu tách khỏi phần chữ luật. JSON hỏng thì không cho lưu, và xoá trống phần chữ luật không còn làm mất dữ liệu.

## [3.2.2] — 2026-11-15

- AI thêm được món đồ đang mặc hay đang cầm ở trạng thái đã trang bị.

## [3.2.1] — 2026-11-03

- Bảng nhân vật mở một sheet đã có dữ liệu khi sheet của thẻ đang chọn còn trống.
- Preset chỉ số nhớ phần có sẵn đang gập hay mở.

## [3.2.0] — 2026-11-02

- **Preset có sẵn cho 10 thể loại**, mỗi thể loại có nhân vật chính, bạn đồng hành và NPC phụ. Sheet trống sẽ mời bắt đầu từ một preset.

## [3.1.3] — 2026-10-31

- Bản công khai đầu tiên.
