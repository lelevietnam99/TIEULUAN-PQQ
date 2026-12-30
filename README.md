# Thư viện tiểu luận Phật Quang Quyền

[Truy cập thư viện](https://lelevietnam99.github.io/TIEULUAN-PQQ/)

## Thêm hoặc sửa bài

1. Chọn **Quản lý bài**, chọn võ đường và đăng nhập bằng mật khẩu quản trị võ đường hiện có.
2. Tìm võ sinh theo tên. Kiểm tra thứ tự, năm sinh và cấp đai khi trùng tên. Dấu ✓ chỉ người đã có liên kết.
3. Điền tên bài và dán liên kết chia sẻ của một tệp Google Drive hoặc Google Docs. Chọn **Thêm tiểu luận** hoặc **Lưu thay đổi**.
4. Chọn **Đăng xuất** khi hoàn tất.

Mỗi võ sinh có một bài. **Gỡ bài** chỉ xóa nội dung hai cột Tên bài Tiểu luận và Link bài Tiểu luận. Hồ sơ võ sinh và tệp gốc trên Drive được giữ nguyên.

## Tra cứu

Tìm theo họ tên hoặc nhan đề, có dấu hoặc không dấu. Có thể lọc theo võ đường và cấp đai môn phái. Chọn thẻ bài để xem, sao chép liên kết hoặc mở tệp. Ảnh bị thiếu hoặc không tải được sẽ được thay bằng chữ cái đầu của tên.

## Dữ liệu và quyền riêng tư

- Trang đọc danh sách qua API CLB của môn phái. Dữ liệu từng võ đường hiện dần. Chọn một võ đường để ưu tiên tải. Nút **Làm mới** bỏ qua bản lưu tạm 3 phút của tab. API CLB có thể lưu thông tin tối đa 60 giây khi sửa trực tiếp trên Google Sheets.
- Thông tin tác giả, ảnh, cấp đai, võ đường, tên bài và liên kết hiển thị công khai. Chỉ nhập nội dung được phép công bố, đặc biệt với võ sinh nhỏ tuổi. Quyền đọc tài liệu do chủ tệp quản lý trên Google Drive. Gỡ liên kết không thu hồi quyền đã cấp trên Drive.
- Mã nguồn trang tĩnh không chứa danh sách võ sinh hoặc mật khẩu. Phiên quản lý chỉ giữ trong bộ nhớ trang. API kiểm tra quyền theo võ đường và phiên bản hồ sơ khi cập nhật. Khi có xung đột, đăng xuất và đăng nhập lại để xem bản mới.
- Khi mở thêm võ đường, thêm đúng hai tiêu đề trên vào hàng 1 của tab mới. Trang nhận diện theo tiêu đề. Không dùng chung cột Link bài dự thi.

## Chạy thử

Chạy `python -m http.server 3000 --bind 127.0.0.1` từ thư mục repo rồi mở http://127.0.0.1:3000/. Trang dùng API thật. Không nhập dữ liệu giả vào hồ sơ thật.

## Xuất danh sách Excel

Sau khi trang tổng hợp xong, chọn **Xuất Excel → Tải toàn bộ**. Nếu đang tìm kiếm hoặc lọc theo võ đường, cấp đai, bạn có thể chọn **Tải kết quả đã lọc**. Tệp bao gồm cả các bài chưa hiển thị trên màn hình. Trong cột Google Drive, bấm **Mở bài trên Drive** để đọc bài theo quyền được cấp.

Nếu một số võ đường chưa tải được, trang sẽ cảnh báo trước khi xuất và ghi tên các võ đường đó ở cuối bảng. Bấm **Làm mới** để thử tải đủ. Khi chưa có bài nào, nút xuất được vô hiệu hóa. Tệp được tạo trong trình duyệt và chỉ chứa danh sách cùng liên kết, không kèm tài liệu gốc.
