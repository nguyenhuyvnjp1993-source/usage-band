# usage-band

Mod cho Claude Code: một dải hai dòng ngay trên ô nhập lệnh.

```
5 giờ ▓░░░░░░░ 13% · reset 9:40    Tuần ▓▓▓▓▓▓▓▓ 95% 🔴 · reset 21:00
Phiên này: 370k token (vào 365k · ra 5k) · ≈ $0.63 · ≈ ¥95 · ngữ cảnh 93k/1M
```

- Dòng 1: hạn mức 5 giờ và hạn mức tuần của gói thuê bao, kèm giờ reset (giờ Nhật). Vàng từ 75%, đỏ từ 90%.
- Dòng 2: token của phiên đang mở (đếm từ lúc mod được nạp), chi phí ước tính theo giá API quy ra USD và JPY, và mức đầy của ngữ cảnh.

Số tiền chỉ là ước tính quy đổi, không phải tiền bị trừ thật khi dùng gói thuê bao. Tỷ giá cố định 150 ¥/$, sửa hằng số `JPY_PER_USD` trong `hooks/register.tsx`.

## Cài đặt

Trong một phiên terminal của Claude Code:

```
/plugin install usage-band --marketplace nguyenhuyvnjp1993-source/usage-band
```

Từ shell:

```bash
claude plugin install usage-band --marketplace nguyenhuyvnjp1993-source/usage-band
```

Trong app desktop: bấm + cạnh ô nhập lệnh, chọn Plugins, Add marketplace với `nguyenhuyvnjp1993-source/usage-band`, rồi Add plugin.
