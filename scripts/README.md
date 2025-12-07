# Sticker Image Downloader

Module để download tất cả hình ảnh từ các file JSON stickers Zalo.

## 📁 Cấu trúc thư mục

```
ai_portal_be/
├── zaloStickers/           # Thư mục chứa các file JSON stickers
├── zaloStickerImages/             # Thư mục output chứa hình ảnh đã download
└── scripts/
    ├── download-sticker-images.js    # Script download chính
    ├── run-downloader.js             # Script helper với config
    ├── check-downloaded-images.js    # Script kiểm tra kết quả
    └── README.md                     # File này
```

## 🚀 Cách sử dụng

### 1. Download tất cả hình ảnh

```bash
# Chạy script download chính
node scripts/download-sticker-images.js

# Hoặc chạy script helper với config
node scripts/run-downloader.js
```

### 2. Kiểm tra kết quả download

```bash
# Kiểm tra thư mục đã download
node scripts/check-downloaded-images.js
```

## 📊 Cấu trúc output

Sau khi chạy script, thư mục `zaloStickerImages/` sẽ có cấu trúc:

```
zaloStickerImages/
├── Ti_u_Vi_m___Hu_n_Nhi_T_t/
│   ├── info.json          # Thông tin sticker pack
│   ├── thumb.jpg          # Hình thumbnail
│   ├── icon.jpg           # Hình icon
│   ├── total.jpg          # Hình tổng quan
│   ├── qr.png            # QR code
│   ├── sticker_1.png     # Sticker 1
│   ├── sticker_2.png     # Sticker 2
│   └── ...
├── Olympic___H_X_Vinh/
│   ├── info.json
│   ├── thumb.jpg
│   └── ...
└── ...
```

## ⚙️ Cấu hình

### Trong `run-downloader.js`:

```javascript
const config = {
  concurrentDownloads: 3,        // Số download đồng thời
  timeout: 30000,               // Timeout mỗi request (30s)
  maxRetries: 3,                // Số lần retry
  delayBetweenRequests: 1000    // Delay giữa requests (1s)
}
```

## 🔧 Tính năng

### Download Script (`download-sticker-images.js`):

- ✅ **Tự động tạo thư mục** theo tên sticker
- ✅ **Download tất cả hình ảnh**: thumb, icon, total, qr, stickers
- ✅ **Xử lý lỗi**: Bỏ qua file lỗi, tiếp tục download
- ✅ **Timeout protection**: 30s timeout cho mỗi request
- ✅ **Progress tracking**: Hiển thị tiến trình download
- ✅ **Safe file names**: Chuyển đổi tên file an toàn

### Check Script (`check-downloaded-images.js`):

- ✅ **Thống kê tổng quan**: Số file, số hình ảnh
- ✅ **Chi tiết từng sticker**: Tên, tác giả, giá, số stickers
- ✅ **Top stickers**: Hiển thị stickers có nhiều hình nhất
- ✅ **Error reporting**: Báo cáo lỗi nếu có

## 📈 Báo cáo

Script sẽ hiển thị:

```
🚀 Bắt đầu download sticker images...
📊 Tìm thấy 85 file JSON
📁 Đang xử lý: sticker_0450e89dd4d83d8664c9_Ti_u_Vi_m___Hu_n_Nhi_T_t.json
  📥 Downloading 15 images...
  ✅ Hoàn thành: Ti_u_Vi_m___Hu_n_Nhi_T_t
...

📊 Kết quả download:
✅ Tổng stickers đã xử lý: 85
📥 Tổng hình ảnh đã download: 1275
❌ Số lỗi: 3
📁 Thư mục output: /path/to/zaloStickerImages
```

## ⚠️ Lưu ý

1. **Rate limiting**: Script có delay 1s giữa các request để tránh bị block
2. **Timeout**: Mỗi request có timeout 30s
3. **Error handling**: Script sẽ bỏ qua file lỗi và tiếp tục
4. **Disk space**: Đảm bảo có đủ dung lượng ổ cứng
5. **Network**: Cần kết nối internet ổn định

## 🛠️ Troubleshooting

### Lỗi thường gặp:

1. **"Thư mục zaloStickerImages không tồn tại"**
   - Chạy script download trước

2. **"Timeout"**
   - Tăng timeout trong config
   - Kiểm tra kết nối mạng

3. **"HTTP 404"**
   - URL hình ảnh có thể đã thay đổi
   - Kiểm tra lại file JSON

4. **"Permission denied"**
   - Kiểm tra quyền ghi thư mục
   - Chạy với quyền admin nếu cần

## 📝 Logs

Script sẽ tạo logs chi tiết:

- ✅ Thành công: `✅ Hoàn thành: [tên_sticker]`
- ❌ Lỗi: `❌ Lỗi download [filename]: [error]`
- 📊 Progress: `📥 Downloading [số] images...`
- 🔍 Check: `📊 Tìm thấy [số] thư mục sticker`