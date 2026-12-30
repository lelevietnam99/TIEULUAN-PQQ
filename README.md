# Thư viện tiểu luận Phật Quang Quyền

[Truy cập thư viện](https://lelevietnam99.github.io/TIEULUAN-PQQ/)

## Thêm hoặc sửa bài

1. Vào **Quản trị**, chọn **Thêm tiểu luận**, chọn võ đường và đăng nhập bằng mật khẩu quản trị võ đường hiện có.
2. Tìm võ sinh theo tên. Kiểm tra thứ tự, năm sinh và cấp đai khi trùng tên. Dấu ✓ chỉ người đã có liên kết.
3. Điền tên bài và dán liên kết HTTP hoặc HTTPS của tệp, thư mục Drive hoặc trang web. Chọn **Thêm tiểu luận** hoặc **Lưu thay đổi**.
4. Chọn **Đăng xuất** khi hoàn tất.

Mỗi võ sinh có một bài. **Gỡ bài** chỉ xóa nội dung hai cột Tên bài Tiểu luận và Link bài Tiểu luận. Hồ sơ võ sinh và tệp gốc trên Drive được giữ nguyên.

## Cập nhật bản công khai

1. Sau khi quản trị viên sửa bài, vào [Quản trị dữ liệu](https://lelevietnam99.github.io/TIEULUAN-PQQ/admin.html) và mở **Cập nhật dữ liệu qua GitHub → Mở GitHub Actions**. Nếu vừa sửa trực tiếp trong Sheets, chờ khoảng một phút để API CLB làm mới.
2. Đăng nhập tài khoản GitHub có quyền ghi vào repo. Bấm **Run workflow**, giữ nhánh **main**, rồi bấm **Run workflow** để xác nhận. Chỉ chọn cho phép danh sách trống nếu đã gỡ bài cuối cùng.
3. Quay lại trang quản trị để xem ngày giờ công bố mới. Nếu đã đóng trang, có thể mở lại và bấm **Kiểm tra lại**.
4. Nếu lượt chạy thất bại, mở nhật ký trên GitHub. Khi thiếu võ đường, thiếu cột hoặc link sai, sửa dữ liệu nguồn rồi chạy lại. Nếu chỉ bước xuất bản Pages lỗi, chạy lại bước đó.

## Tra cứu

Tìm theo họ tên hoặc nhan đề, có dấu hoặc không dấu. Có thể lọc theo võ đường và cấp đai môn phái. Chọn tên bài trong bảng để xem, sao chép liên kết hoặc mở tệp. Ảnh bị thiếu hoặc không tải được sẽ được thay bằng chữ cái đầu của tên.

## Dữ liệu và quyền riêng tư

- Nếu đã kết nối Web App, dùng mật khẩu quản trị tiểu luận trong mục Cập nhật thư viện. Máy chủ cần ESSAY_ACTIONS_TOKEN có quyền chạy Actions trên repo này. Không đưa thông tin xác thực vào mã trang web.
- Trang chính chỉ đọc `data.json`. Làm mới tải lại bản đã công bố. Quản lý bài dùng mật khẩu võ đường, ghi vào bảng nguồn và không tự đổi danh sách công khai.
- Tệp JSON và lịch sử GitHub là công khai. Chỉ xuất võ sinh có liên kết bài. Gỡ bài không xóa lịch sử Git hoặc thu hồi quyền trên Drive.
- Thông tin tác giả, ảnh, cấp đai, võ đường, tên bài và liên kết hiển thị công khai. Chỉ nhập nội dung được phép công bố, đặc biệt với võ sinh nhỏ tuổi. Chủ tài liệu quản lý quyền truy cập. Kiểm tra nội dung cả thư mục trước khi chia sẻ. Gỡ liên kết không thu hồi quyền đã cấp trên Drive.
- Trang không lưu mật khẩu trong mã nguồn. Phiên quản lý chỉ giữ trong bộ nhớ trang. API kiểm tra quyền theo võ đường và phiên bản hồ sơ khi cập nhật. Khi có xung đột, đăng xuất và đăng nhập lại để xem bản mới.
- Khi mở thêm võ đường, thêm đúng hai tiêu đề trên vào hàng 1 của tab mới. Trang nhận diện theo tiêu đề. Không dùng chung cột Link bài dự thi.

## Chạy thử

Chạy `python -m http.server 3000 --bind 127.0.0.1` từ thư mục repo rồi mở http://127.0.0.1:3000/. Trang dùng API thật. Không nhập dữ liệu giả vào hồ sơ thật.

## Xuất danh sách Excel

Chọn **Xuất Excel → Tải toàn bộ**. Nếu đang tìm kiếm hoặc lọc theo võ đường, cấp đai, bạn có thể chọn **Tải kết quả đã lọc**. Tệp bao gồm cả các bài chưa hiển thị trên màn hình. Trong cột Liên kết bài nộp, bấm **Mở liên kết** để đọc bài theo quyền được cấp.

Khi chưa có bài nào, nút xuất được vô hiệu hóa. Tệp được tạo trong trình duyệt và chỉ chứa danh sách cùng liên kết, không kèm tài liệu gốc.

