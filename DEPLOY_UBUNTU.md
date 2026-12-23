# Hướng dẫn Deploy Thiệp Giáng Sinh 3D Target Media lên Server Ubuntu

Project chạy thuần **Node.js built-in (0 thư viện ngoài, không cần `npm install`)** — hỗ trợ sẵn:
- Trang thiệp 3D + âm thanh + hoạt cảnh
- Đồng bộ trang trí cây thông Noel lưu file `data/ornaments.json`
- Mini-game dọn tuyết nhiều người chơi real-time qua SSE (`/api/events`)

---

## 1. Cài Node.js >= 18 trên Ubuntu (nếu chưa có)
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v
```

## 2. Upload mã nguồn lên server
Copy toàn bộ thư mục dự án (`index.html`, `server.js`, `package.json`, `js/`, `assets/`, `data/`, `deploy/`) lên `/var/www/targetmedia-xmas`:
```bash
sudo mkdir -p /var/www/targetmedia-xmas/data
# (Copy bằng scp / rsync / git pull vào /var/www/targetmedia-xmas)
sudo chown -R www-data:www-data /var/www/targetmedia-xmas
```

## 3. Chạy nền tự động bằng `systemd`
```bash
sudo cp /var/www/targetmedia-xmas/deploy/targetmedia-xmas.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now targetmedia-xmas
sudo systemctl status targetmedia-xmas
```
*(Muốn đổi cổng mặc định `8088`, sửa `Environment=PORT=...` trong file service rồi `sudo systemctl restart targetmedia-xmas`.)*

## 4. Cấu hình Nginx + HTTPS (khuyên dùng)
```bash
sudo apt-get install -y nginx
sudo cp /var/www/targetmedia-xmas/deploy/nginx-targetmedia-xmas.conf /etc/nginx/sites-available/targetmedia-xmas
# Sửa server_name thành domain/IP thực tế của bạn:
sudo nano /etc/nginx/sites-available/targetmedia-xmas

sudo ln -sf /etc/nginx/sites-available/targetmedia-xmas /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```
*(Nếu dùng domain thật, cài SSL miễn phí bằng `sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx -d xmas.targetmedia.vn`.)*

## 5. Xem danh sách Điều Ước riêng tư (Chỉ Admin)
- Mọi điều ước nhân viên gửi sẽ được lưu bí mật trong `data/wishes.json` (đã chặn tải trực tiếp từ bên ngoài).
- Đặt mật khẩu bí mật của bạn trong `/etc/systemd/system/targetmedia-xmas.service` ở dòng `Environment=ADMIN_KEY=...` rồi chạy `sudo systemctl daemon-reload && sudo systemctl restart targetmedia-xmas`.
- Truy cập `https://<domain-cua-ban>/admin/wishes` và nhập mật khẩu để xem toàn bộ điều ước hoặc tải file JSON.

## 6. Reset danh sách đồ trang trí trên cây thông (khi cần)
```bash
echo '[]' | sudo tee /var/www/targetmedia-xmas/data/ornaments.json
sudo systemctl restart targetmedia-xmas
```
