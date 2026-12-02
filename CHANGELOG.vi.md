# Nhật ký thay đổi

[English](CHANGELOG.md) | Tiếng Việt

> Bản dịch của `CHANGELOG.md`. Khi hai bản khác nhau, bản tiếng Anh là bản chuẩn.

Mọi thay đổi đáng chú ý của termi được ghi ở đây. Định dạng theo [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/), đánh số phiên bản theo [Semantic Versioning](https://semver.org/lang/vi/).

## [Unreleased]

## [1.24.0] - 2026-12-02

### Thêm
- Sửa file chữ nhỏ (tới 256KB) ngay trong khung xem file: nút "Sửa" mở trình soạn có số dòng, Ctrl/⌘+S để lưu; nếu file đã bị thay đổi ở nơi khác kể từ lúc mở, termi hỏi trước khi ghi đè. File được ghi nguyên khối và giữ nguyên quyền truy cập.
- Giữ lâu một phím trên hàng phím cảm ứng để gửi phím phụ (ghi nhỏ ở góc phím): Esc → `~`, Tab → `/`, ⇧Tab → `|`, ^C → ^R, ^D → ^L, ⏎ → Alt+Enter (xuống dòng trong Claude Code), PgUp → Home, PgDn → End.
- Dải chip phiên phía trên terminal hiện mọi phiên kèm trạng thái, chạm một lần để chuyển; có bàn phím thì Alt+Shift+1…9 nhảy tới chín phiên đầu.

## [1.23.0] - 2026-12-02

### Thêm
- Ô tìm trong tab File có chế độ "Chữ trong file" để tìm bên trong nội dung file (không phân biệt hoa thường, bỏ qua file bị ignore, `node_modules` và file nhị phân); chạm vào kết quả sẽ mở file đúng dòng đó và tô sáng.

### Thay đổi
- Hàng phím cảm ứng thành lưới phím cố định, tô màu theo nhóm (phím bổ trợ, phím điều khiển, điều hướng, soạn thảo, công cụ), cụm mũi tên gom về bên phải, thấy hết phím mà không phải cuộn ngang; terminal nằm trong khung bo góc có lề.
- Bảng Thao tác nhanh mở được cả ở phiên chưa chạy agent, nên chạy được lệnh của project từ một phiên shell thường.
- Phiên `run-<project>` nằm yên ở dấu nhắc shell, không ai mở, quá 30 phút sẽ tự đóng.

### Sửa
- Lệnh của project không còn hiện hai lần trong terminal của phiên `run-<project>` mới tạo; termi chờ shell hiện dấu nhắc rồi mới gõ lệnh.

## [1.22.0] - 2026-11-30

### Thêm
- Lệnh của project: bảng Thao tác nhanh và bảng lệnh liệt kê các script trong `package.json` (npm, pnpm, yarn hoặc bun, chọn theo file lock) và các target trong Makefile của project đang mở; một chạm là chạy trong phiên shell `run-<project>` và mở terminal của phiên đó, phiên đang bận thì không bị chen ngang.
- Hộp thoại nhập liệu riêng của app thay cho hộp prompt của trình duyệt khi tạo thư mục, đổi tên, tạo nhánh và đặt tên phiên, báo tên sai ngay khi gõ.

### Thay đổi
- Xoá file hoặc thư mục trong tab File giờ chuyển vào Thùng rác (`~/.Trash` trên macOS, thùng rác chuẩn freedesktop trên Linux) thay vì xoá hẳn; nếu không chuyển được thì file vẫn giữ nguyên.

## [1.21.1] - 2026-11-30

### Sửa
- Panel Git: bấm vào thư mục chưa theo dõi (như `backup/`) giờ mở thư mục đó ở tab File thay vì báo lỗi "Đường dẫn không hợp lệ hoặc nằm ngoài TERMI_ROOTS"; repo chưa có commit nào hiện đúng tên nhánh thay vì "No commits yet on …".

## [1.21.0] - 2026-11-30

### Thêm
- Màn Đồ thị Git: cây nhánh (bấm vào nhánh để nhảy tới commit của nó), tìm commit, lọc theo nhánh, các nút Fetch/Pull/Push/Stash, và trên màn hình rộng có khung chi tiết hiện file và diff của commit ngay cạnh danh sách; màn này nhớ commit đang chọn và vị trí cuộn.
- Git: chuột phải hoặc giữ lâu một commit để tạo nhánh từ commit đó, chép mã, mở diff trong tab mới hoặc chuyển sang nhánh của nó; nút + tạo nhánh mới từ HEAD.
- Panel Git: bỏ thay đổi chưa stage của một file, stash mọi thay đổi và lấy lại stash, sửa commit cuối (để trống nội dung để giữ nội dung cũ).
- File: nút + tạo thư mục mới hoặc tải file lên thư mục đang xem; chuột phải hoặc giữ lâu một dòng để đổi tên, chép đường dẫn hoặc xoá.
- File, diff, Đồ thị Git và log pipeline giờ mở thành tab ở đầu vùng xem, tối đa 8 tab.
- Bảng lệnh (Ctrl/⌘+K): tìm file của project đang mở theo tên, mở Đồ thị Git và chạy fetch, pull, push hoặc stash.

## [1.20.0] - 2026-11-30

### Thêm
- Git: màn Đồ thị toàn chiều rộng (nút Đồ thị mới phía trên Lịch sử) hiện mỗi commit một dòng, chia cột nhánh/tag, đồ thị, nội dung, tác giả, commit và thời gian, nhãn nhánh tô theo màu làn, có dòng "Thay đổi chưa commit" ở đầu, màn hình nhỏ thì bớt cột.

## [1.19.0] - 2026-11-30

### Thay đổi
- Giao diện mới kiểu IDE: tông xám trung tính (zinc) ở cả theme tối và sáng, màu nhấn mặc định là chàm (vẫn chọn lại được màu cam trong Cài đặt), góc bo nhỏ hơn, nút và chữ nhỏ hơn, nút phẳng trên thanh công cụ của panel bên, chip vuông tô màu nhấn khi chọn, đồ thị git nhiều màu tươi hơn và hàng pipeline gọn hơn.

## [1.18.1] - 2026-11-30

### Sửa
- Lần chạy Azure đang chờ hoặc đang chạy nay hiện trong Pipelines; trước đây danh sách sắp theo thời điểm kết thúc nên lần chạy chưa xong bị đẩy ra ngoài 40 lần được lấy.
- Màn Tiến độ hiện cả các job Azure ở stage sau chưa bắt đầu, và bước chưa tới có màu xám thay vì vàng.

## [1.18.0] - 2026-11-30

### Thêm
- Pipelines: màn Tiến độ cho mọi lần chạy, liệt kê từng job và bước kèm trạng thái và thời gian, tự làm mới mỗi 10 giây khi lần chạy chưa xong.
- Lần chạy đang chạy hoặc đang chờ có thời gian tự đếm từng giây, lần chạy đã phải chờ hàng đợi hiện thời gian đã chờ.

## [1.17.0] - 2026-11-30

### Thay đổi
- Duyệt file dạng cây: chạm vào thư mục để mở ngay tại chỗ, thư mục đang mở vẫn mở sau khi tải lại, nháy đúp vẫn vào hẳn thư mục.
- Trên màn hình rộng (từ 900 px), panel File và Git gọn hơn: hàng thấp hơn, thanh công cụ nhỏ hơn, hàng commit cao 44 px, nên thấy thêm khoảng một nửa số dòng.

### Sửa
- Ô chọn nhánh trong panel Git không còn bị co lại chỉ hiện dấu "." khi thanh công cụ chật.

## [1.16.0] - 2026-11-30

### Thêm
- Hàng phím của terminal có Ctrl và Alt áp dụng cho phím gõ kế tiếp (Ctrl+R, Ctrl+W, Alt+B…), và nút `#+=` hiện thêm hàng ký hiệu khó gõ trên bàn phím điện thoại cùng Home, End, Del.

### Thay đổi
- Giữ phím mũi tên hoặc Del để lặp; hàng phím gõ thẳng vào terminal thay vì qua máy chủ nên phím tới nhanh hơn và bàn phím điện thoại không bị đóng.

### Sửa
- Lớp phủ "Mất kết nối" nay hiện khi ttyd mất kết nối; trước đó một lỗi gõ nhầm làm bước kiểm tra bị lỗi.

## [1.15.0] - 2026-11-27

### Thêm
- `scripts/vscode-proxy.mjs` nén dữ liệu của VS Code web (lần đầu từ khoảng 25 MB còn 6 MB) để mở nhanh khi Tailscale phải đi qua máy trung chuyển; xem `docs/GUIDE-v1.1-vscode-web.md`.

### Thay đổi
- Khi đã đặt địa chỉ VS Code web, thanh đầu của phiên có nút VS Code mở thư mục của phiên.
- Hộp Lịch sử báo "Đang tìm…" trong lúc tìm theo nội dung.

### Sửa
- Nhãn trạng thái phiên ("Rảnh", "Đang chạy · 2 phút") không còn bị cắt khi tên phiên dài; tên phiên được rút gọn thay vào đó.

## [1.14.1] - 2026-11-27

### Sửa
- Panel Files mở khi chưa chọn phiên (ví dụ trên iPad) hiện thư mục được phép đầu tiên thay vì báo lỗi "nằm ngoài TERMI_ROOTS".

## [1.14.0] - 2026-11-27

### Thêm
- Tìm trong lịch sử: gõ vào hộp Lịch sử hội thoại để tìm hội thoại cũ theo nội dung đã trao đổi, kèm dòng khớp hiện dưới mỗi tiêu đề.
- Nút "Tiếp tục hội thoại này" trong trình xem hội thoại mở lại hội thoại đó ở một phiên mới.
- Mở trong VS Code: điền địa chỉ VS Code web trong Cài đặt, panel Files sẽ có nút mở thư mục đang xem ở đó. `docs/GUIDE-v1.1-vscode-web.md` hướng dẫn chạy `code serve-web` trong tailnet.

### Sửa
- Nút "Xem" trong hộp Lịch sử không còn che tiêu đề dài.

## [1.13.0] - 2026-11-27

### Thêm
- Thông báo đẩy khi pipeline của project đang có phiên chạy xong hoặc lỗi (GitHub và Azure DevOps). Bật tắt trong Cài đặt › Báo khi.
- `npm run check` báo trùng class CSS: một class được định nghĩa như thành phần riêng ở hai file CSS, hoặc class chỉ dành cho máy tính/điện thoại nhưng bị file khác style lại.

### Tài liệu
- Tổng quan kiến trúc nay là `docs/ARCH-v1.7-overview.md`, thêm bộ theo dõi pipeline và kiểm tra class CSS.

## [1.12.1] - 2026-11-27

### Sửa
- Pipelines: hàng lọc pipeline xuống dòng để thấy đủ mọi pipeline, tên nhánh dài được cắt gọn thay vì làm panel rộng ra.
- Ô tìm phiên khi focus chỉ đổi viền sang màu nhấn, không còn viền dày đè sát hàng lọc.

## [1.12.0] - 2026-11-27

### Thêm
- Thẻ công cụ trong Chat liệt kê các file agent đã sửa hoặc tạo; bấm để mở diff (hoặc mở file nếu là file mới).
- Pipelines: bấm một lần chạy để mở trên web, chạy lại (GitHub chỉ chạy lại job lỗi), huỷ lần đang chạy, hoặc xem log của bước lỗi (GitHub và Azure DevOps).
- Xem lại hội thoại cũ ngay trong app mà không cần mở lại: nút con mắt trên dòng hội thoại ở panel bên, hoặc "Xem" trong Lịch sử.
- Thao tác nhanh riêng cho từng project: trình sửa có nút chọn "Dùng chung" / "Riêng project", thao tác riêng hiện trước.

### Sửa
- Trình sửa thao tác nhanh không còn bị ép thành hai cột, nút và ô chọn nằm ngang trên máy tính.

### Tài liệu
- Tổng quan kiến trúc nay là `docs/ARCH-v1.6-overview.md`, thêm thao tác CI, chip file thay đổi và trình xem hội thoại.

## [1.11.0] - 2026-11-27

### Thêm
- Panel bên trên máy tính kéo mép để đổi độ rộng (bấm đúp để về mặc định), thu lại bằng Ctrl/Cmd+B hoặc bấm lại icon đang chọn; nhớ trên từng máy.
- Thanh trạng thái trên máy tính: kết nối, máy, nhánh, số file chưa commit, trạng thái pipeline, hạn mức hoặc ngữ cảnh và phiên bản. Chấm kết nối và chip usage rời khỏi header.
- Theme "Xanh đêm" (nền xanh-đen) và mục chọn màu nhấn (cam, tím, xanh dương, xanh lục) trong Cài đặt; con trỏ terminal theo màu nhấn.
- Trang chào mới: tiếp tục phiên gần nhất, project gần đây dạng dòng gọn kèm nút agent, danh sách bắt đầu nhanh (thông báo đẩy, hạn mức Claude, thêm máy) có thể ẩn, và dòng phiên bản.

## [1.10.0] - 2026-11-27

### Thay đổi
- Bố cục máy tính kiểu VS Code: thanh icon dọc bên trái (Phiên, File, Git, Pipelines; Lịch sử, Thông báo, Cài đặt ở dưới), panel bên hiện nội dung theo icon đang chọn, vùng chính chỉ còn Chat | Terminal của phiên đang mở. File và diff mở ở vùng chính. Huy hiệu chuyển lên các icon.
- Máy tính gọn hơn: chữ 13,5 px, header mỏng hơn.

### Bỏ
- Hàng tab phiên dưới header (chuyển phiên bằng panel bên hoặc Ctrl/Cmd+K).
- Chế độ chia đôi File/Git cạnh terminal trên màn hình rất rộng, thay bằng panel bên.
- Hàng phím tắt trên màn hình ở thiết bị có chuột và bàn phím (vẫn giữ trên màn hình cảm ứng).

## [1.9.0] - 2026-11-27

### Thêm
- Pipelines thành tab riêng (Chat · Terminal · File · Git · Pipelines), có ô chọn repo riêng; bỏ nút chuyển Git / Pipelines trong tab Git.
- Điện thoại: thanh dưới còn Phiên · Chat · Terminal · Code; Code mở lại tab dùng gần nhất trong File, Git, Pipelines, chuyển qua lại bằng thanh tab con ở đầu màn hình.
- Mỗi phiên nhớ tab đang xem lần cuối.
- Huy hiệu trên tab: Chat có chấm khi có trả lời chưa xem, Git hiện số file chưa commit, Pipelines có chấm đỏ khi lần chạy gần nhất của nhánh hiện tại lỗi hoặc chấm xanh dương khi đang chạy (kiểm tra nền mỗi phút).
- Phím tắt trên máy tính Alt+1…5 cho Chat, Terminal, File, Git, Pipelines, dùng được cả khi đang ở trong terminal.

## [1.8.0] - 2026-11-27

### Thêm
- Pipelines trong tab Git (nút chuyển Git / Pipelines): các lần chạy GitHub Actions và Azure Pipelines của repo đang chọn, đọc bằng `gh` và `az` đã đăng nhập sẵn trên máy (`GET /api/ci`). Lọc theo pipeline (kèm 3 kết quả gần nhất) và theo nhánh hiện tại, chia nhóm đang chờ / đang chạy / đã xong, có lý do chạy, người chạy, nhánh, commit, thời điểm và thời lượng; bấm một lần chạy để mở trên web. Tự làm mới mỗi 15 giây khi đang xem.

## [1.7.0] - 2026-11-27

### Thêm
- Ngôn ngữ giao diện: tiếng Việt hoặc tiếng Anh, đổi trong Cài đặt → Ngôn ngữ · Language (trang tự tải lại). Ngày giờ, nhập bằng giọng nói và thông báo đẩy theo ngôn ngữ đã chọn; thông báo từ máy chủ hiện trong app cũng được dịch. Chữ giao diện mới viết bằng tiếng Việt trong `t()` kèm bản tiếng Anh trong `public/js/en-*.mjs`, có `test/i18n.test.mjs` kiểm tra.

### Thay đổi
- Tổng quan kiến trúc cập nhật thành `docs/ARCH-v1.5-overview.md`, thêm các module mới từ bản 1.0.

## [1.6.0] - 2026-11-27

### Thêm
- Thông báo sự cố (đẩy lên điện thoại và hiện trong hộp thông báo): máy không trả lời quá 5 phút và khi có lại, ổ chứa thư mục nhà dùng trên 95 % hoặc còn dưới 5 GB (tối đa một lần mỗi ngày), termi tự chạy lại sau khi dừng bất thường, ttyd bị watchdog khởi động lại. Có ô "Sự cố…" mới trong cài đặt thông báo để tắt.

## [1.5.0] - 2026-11-27

### Thêm
- Chế độ nhúng: khi đặt `TERMI_TOKEN`, termi nhận request mang token trong `X-Termi-Token` thay cho danh tính Tailscale, để chạy được sau reverse proxy của một ứng dụng khác (ví dụ mỗi người một container sandbox). Xem `docs/GUIDE-v1.5-embedded-mode.md`.
- Chế độ nhúng: token phải dài ít nhất 32 ký tự và không bao giờ được chuyển tiếp sang máy khác hay sang ttyd.

### Thay đổi
- Web app dùng URL tương đối nên chạy được khi đặt dưới một tiền tố đường dẫn như `/sandbox/ui/`.

## [1.4.0] - 2026-11-27

### Thay đổi
- Trạng thái phiên được máy chủ đẩy xuống qua luồng (`GET /api/stream`): phiên mới, "chờ bạn" và câu trả lời xong hiện trong khoảng một giây; app chỉ hỏi định kỳ 15 giây một lần để dự phòng, đỡ tốn pin điện thoại.

## [1.3.0] - 2026-11-27

### Thêm
- WSL: script cài giữ bản Linux luôn chạy khi đăng nhập Windows, nên máy không còn biến mất khỏi danh sách khi đóng cửa sổ Ubuntu.
- macOS: máy chủ tự xoay vòng `~/Library/Logs/termi.*.log` khi quá 5 MB.

### Thay đổi
- Ghi chú cài đặt đổi tên thành `docs/NOTES-v1.9-implementation-notes.md`, thêm lý do của các thay đổi trong bản này.
- Lúc termi đang khởi động lại (ví dụ khi nâng cấp), app hiện trang "đang kết nối" rồi tự vào lại thay vì trang lỗi 502 của trình duyệt; các lệnh gọi API coi đó là mất kết nối.

## [1.2.0] - 2026-11-27

### Thêm
- Chuyển phiên giữ sẵn tối đa bốn terminal đang kết nối ở nền, quay lại là hiện ngay, không tải lại.
- Chấm kết nối trên header (xanh / vàng / đỏ) cho biết máy chủ và terminal có kết nối không và dữ liệu mới nhất cách đây bao lâu.
- Tin gửi lúc mất mạng được giữ lại, hiện phía trên ô nhắn và tự gửi khi có mạng lại.

### Thay đổi
- Có bản termi mới không còn tự tải lại trang khi bạn đang dùng; thay vào đó hiện thanh "Có bản termi mới · Tải lại".

## [1.1.0] - 2026-11-27

### Thêm
- Danh sách phiên: hàng lọc (Tất cả / Chờ bạn / Đang chạy / Rảnh) kèm số lượng, nút đổi tên/đóng phiên hiện khi rê chuột.
- Lịch sử git nhóm theo ngày ("Hôm nay", "Hôm qua", rồi ngày cụ thể) và có avatar chữ cái đầu của tác giả.
- Diff hai cột tô đúng phần chữ đã đổi trong mỗi dòng sửa.
- Tab File: đường dẫn bấm được, tìm file theo tên trong cả thư mục (`GET /api/find`), số dòng khi xem code.
- Điện thoại: hộp thoại dạng sheet trượt từ dưới lên, vuốt từ mép trái để quay lại, kéo xuống để làm mới chat, file, git và danh sách phiên, rung nhẹ khi gửi, chuyển tab và đóng phiên.

### Thay đổi
- Tên phiên dài giữ phần đuôi phân biệt (`BSR-Digi…-3`) thay vì bị cắt ở cuối.
- Cột chat vẫn rộng 820px nhưng cuộn được ở cả khung, không chỉ trong cột.

### Sửa lỗi
- `npm run check` không còn báo lỗi vì file AppleDouble (`._*`) của macOS sinh ra trên ổ exFAT.

## [1.0.1] - 2026-11-27

### Sửa lỗi
- Cài đặt → "Báo khi": ô tích nằm lệch phía trên chữ và mỗi ô giờ yên lặng chiếm trọn một dòng; giờ đã thẳng hàng, và trên điện thoại khoảng giờ xuống dòng nguyên khối.

## [1.0.0] - 2026-11-27

### Thêm
- Quy tắc kỹ thuật cho agent viết code trong `AGENTS.md` (tiếng Việt: `AGENTS.vi.md`), Claude Code nạp qua `CLAUDE.md`.
- Kế hoạch refactor kiến trúc `plan/PLAN-v1.8-architecture-refactor.md`.
- Ghi chú cài đặt `docs/NOTES-v1.9-implementation-notes.md`, chứa lý do trước đây nằm trong comment.
- `npm run check`: kiểm tra comment, độ dài file và dòng, cú pháp và tên tài liệu, không cần dependency; có allowlist cho file cũ và danh sách này chỉ được thu hẹp.
- `npm run verify` (kiểm tra + test) và CI trên GitHub Actions cho Ubuntu và macOS.
- `.editorconfig`.
- Biến môi trường `TERMI_DATA` để chọn thư mục dữ liệu (mặc định `~/.termi`).
- Nhật ký thay đổi bằng tiếng Anh và tiếng Việt.

### Thay đổi
- README chuyển sang tiếng Anh, bản tiếng Việt ở `README.vi.md`.
- Ảnh chụp chuyển vào `docs/assets/screenshots/`.
- Tài liệu trong `docs/` và `plan/` đặt tên theo quy tắc `<TIỀN_TỐ>-v<MAJOR>.<MINOR>-<slug>.md`.
- Commit, release và changelog viết bằng tiếng Anh.
- File trạng thái trong thư mục dữ liệu được ghi nguyên tử và lần lượt theo từng file.
- File trạng thái bị hỏng được chuyển sang `<tên>.corrupt-<thời điểm>` và ghi log, thay vì bị thay thế âm thầm.
- `vapid.json` bị hỏng thì server dừng với thông báo rõ ràng, thay vì sinh khoá mới làm hỏng mọi đăng ký thông báo đẩy.
- `src/server.mjs` giờ chỉ là điểm khởi động; code server chuyển sang `src/app.mjs`, cấu hình ở `src/config.mjs`, lưu trữ ở `src/store.mjs`.
- Phần kiểm tra dữ liệu, xử lý chữ, git và tmux tách khỏi `src/app.mjs` sang `src/validate.mjs`, `src/text.mjs`, `src/git/` và `src/tmux/`, mỗi phần có test riêng.
- Code riêng của từng agent (Claude Code, Codex, Antigravity) chuyển vào adapter riêng trong `src/agents/`.
- Không còn `src/app.mjs`: lớp HTTP nằm trong `src/http/`, API chia mỗi nhóm một file trong `src/routes/`, Web Push trong `src/push/`; phiên, bản lưu phiên, máy trong tailnet và watchdog ttyd có module riêng; `src/start.mjs` nối chúng lại.
- Log của server viết bằng tiếng Anh.
- Giao diện web tách thành `public/css/` (10 file CSS) và `public/js/` (ES module gốc của trình duyệt); `index.html` chỉ còn markup. Sửa bất kỳ file giao diện nào cũng làm các trang đang mở tự tải lại.
- Đã bỏ comment khỏi mọi file mã nguồn, kể cả script cài đặt, service worker và statusline của Claude; lý do được chuyển sang `docs/NOTES-v1.9-implementation-notes.md`. Allowlist của bộ kiểm tra quy tắc đã rỗng.
- Mọi hàm đều không quá 40 dòng; module client không còn đụng tới trình duyệt lúc nạp, nên phần logic có unit test.
- Các script shell có quyền thực thi ngay trong repo.
- `docs/ARCH-v1.5-overview.md` mô tả sơ đồ module.

### Hiệu năng
- Danh sách phiên được dựng tối đa một lần mỗi giây và dùng chung cho mọi thiết bị đang mở cùng bộ theo dõi thông báo; 5 request cùng lúc với 10 phiên agent giảm từ khoảng 65 ms xuống 19 ms.
- Usage, Chat và màn hình chép chữ chỉ tra một phiên thay vì dựng lại cả danh sách (18 ms xuống 7 ms với 10 phiên).

### Sửa lỗi
- `npm test` lỗi trên Node 24 (`MODULE_NOT_FOUND`) và không chạy test nào.
- Test không còn ghi vào `~/.termi` thật.
- Thiếu số liệu Usage của Claude khi server chạy với `TERMI_DATA` khác `~/.termi`; statusline giờ ghi vào cạnh bản đã cài của nó.
- Chế độ Chat không còn lỗi khi tham số của một lần gọi công cụ là giá trị JSON `null`.
- Đóng phiên, khôi phục phiên và bản lưu định kỳ có thể ghi đè thay đổi của nhau trong `sessions.json`.

## [0.12.0] - 2026-11-26

### Thay đổi
- Chat kiểu Claude: câu trả lời không khung, khối code có thanh ngôn ngữ và nút chép, thẻ các bước gọn.
- Terminal dùng cùng bảng màu với app, có lề trong và con trỏ dạng thanh.
- Màn hình chào có lời chào và gợi ý tiếp tục hội thoại gần nhất.
- Chọn agent bằng thẻ có logo.

## [0.11.0] - 2026-11-26

### Thay đổi
- Giao diện mới: font Be Vietnam Pro và JetBrains Mono (cả terminal), bảng màu tối giản, thanh "đang làm" thành viên nhỏ trên header.

### Sửa lỗi
- Danh sách đánh số trong câu trả lời của agent bị nhận nhầm thành bảng chọn.

## [0.10.5] - 2026-11-26

### Sửa lỗi
- WSL: dùng cổng 7690/7691 vì Windows đã giữ 7680, ttyd gắn đúng 127.0.0.1 ở chế độ mạng mirrored.

## [0.10.4] - 2026-11-26

### Thêm
- Bôi đen chữ trong terminal là chép ra clipboard (nhận mã OSC 52 từ tmux).

### Bỏ
- Hàng câu đã gửi gần đây phía trên ô nhắn (vẫn gọi lại câu vừa gửi bằng phím ↑).

## [0.10.3] - 2026-11-26

### Sửa lỗi
- Chớp màn hình: khi nghi kết nối đứng thì nhờ tmux vẽ lại để kiểm tra, chỉ nạp lại khi thật sự đứng.

## [0.10.2] - 2026-11-26

### Sửa lỗi
- Chớp màn hình: terminal tự nạp lại vô cớ mỗi khi bấm chuột hoặc gõ phím không ra chữ.

## [0.10.1] - 2026-11-26

### Thêm
- Dán ảnh hoặc kéo thả file vào ô chat.

### Sửa lỗi
- Nháy do thanh xác nhận ẩn hiện làm terminal đổi cỡ liên tục.

## [0.10.0] - 2026-11-26

### Thêm
- Trả lời menu chọn nhiều ngay trong app.
- Tự sửa danh sách thao tác nhanh.
- Một danh sách phiên cho mọi máy.
- Tuỳ chỉnh thông báo.

### Sửa lỗi
- Terminal tự lấy lại đủ cỡ khi quay lại cửa sổ sau khi điện thoại ép khung nhỏ.

## [0.9.0] - 2026-11-26

### Thêm
- Chat hiện các bước agent làm.
- Bảng lệnh (Ctrl/Cmd+K).
- Thanh "agent đang làm gì".
- Danh sách thao tác nhanh.

### Sửa lỗi
- Thanh xác nhận bị nháy.

## [0.8.1] - 2026-11-26

### Thêm
- Tên hội thoại như trong Claude, hiện model đang dùng.

### Sửa lỗi
- Mất thanh tab sau khi gửi tin nhắn.

## [0.8.0] - 2026-11-26

### Thêm
- Cây project giống Claude Code desktop.
- Chế độ Chat.
- Nút xác nhận nhanh.
- Nhập bằng giọng nói.
- Trang Cài đặt.

## [0.7.0] - 2026-11-26

### Thay đổi
- Khung tmux theo cỡ của thiết bị đang được chạm hoặc gõ, không chỉ lúc mở terminal.
- Giao diện giống app thật hơn, chuyển phiên nhanh, xem code đẹp hơn.

## [0.6.0] - 2026-11-26

### Thêm
- Cài không cần clone: `scripts/get.sh` tải file cài từ bản phát hành mới nhất.
- Chia đôi màn hình trên máy tính, ô nhắn thông minh, thẻ phiên sống động, hộp thông báo.

## [0.5.0] - 2026-11-26

### Thêm
- Thẻ phiên xem trước câu trả lời gần nhất của agent.
- Xem commit có danh sách file; tab Git gọn đẹp hơn.
- Nhóm phiên theo thư mục project, nút + tạo phiên trong project, lịch sử lọc theo thư mục của phiên.
- Khôi phục phiên sau khi khởi động lại máy.

### Sửa lỗi
- Terminal không còn đứng im sau khi điện thoại ngủ hoặc đổi mạng.
- Dọn ttyd rò pty, nối lại bền hơn.
- Phiên đã đóng bị tạo lại khi mở đường dẫn cũ hoặc tự kết nối lại.

## [0.4.0] - 2026-11-26

### Thay đổi
- Terminal vừa khung; tab File có icon và trạng thái git; danh sách phiên và màn hình chào mới.

## [0.3.0] - 2026-11-26

### Thêm
- Icon agent trên thẻ phiên và lịch sử (Claude, OpenAI Codex, Antigravity, shell).
- Nút 📋 Chép mở chữ của phiên để chọn và copy.
- Lệnh ngắn `npm run claude-usage`.

### Thay đổi
- Bảng Usage có icon, nút đóng cố định ở đầu; nút gửi một chạm là gửi.

### Bảo mật
- Chỉ chủ máy được vào termi.
- Chặn WebSocket từ trang lạ.
- Trang khác không nhúng được termi.

## [0.2.1] - 2026-11-26

### Thêm
- Gửi thử thông báo hiện kết quả; đăng ký cũ đã chết thì tự đăng ký lại.

## [0.2.0] - 2026-11-26

### Thêm
- Usage trên header: hạn mức gói agent, ngữ cảnh phiên, tài nguyên máy.

### Thay đổi
- Header gọn hơn, dòng phụ chỉ ghi agent · trạng thái · tên thư mục.

## [0.1.0] - 2026-11-26

### Thêm
- Web app quản lý phiên Claude Code trong tmux từ điện thoại.
- Tạo phiên ở thư mục bất kỳ, gợi ý thư mục gần đây.
- Cây git dạng đồ thị: làn màu, đường merge, nhãn branch.
- Xem trước Markdown trong trình xem file, hiện được ảnh SVG và sơ đồ Mermaid.
- Giao diện Tự động / Sáng / Tối.
- Terminal vuốt để cuộn, chỉnh cỡ chữ, chạm hoặc tự kết nối lại.
- Giữ màn hình sáng khi đang mở app (Screen Wake Lock).
- Nút ⚡ thao tác nhanh gửi yêu cầu soạn sẵn cho Claude.
- Nhiều agent: Claude Code, Codex và Antigravity.
- Điều khiển nhiều máy trong tailnet, kèm script cài cho Linux và WSL.
- Nút gửi ảnh mở bộ sưu tập; file đính kèm hiện dạng ô thu nhỏ.
- Trang tự tải lại khi có bản mới.
- README có logo, tech stack, ảnh chụp, kiến trúc và hướng dẫn cài đặt.

### Thay đổi
- Chuẩn hoá cấu trúc thư mục: `src/`, `scripts/`, `test/`, `package.json`.

### Sửa lỗi
- Bấm phím trên thanh công cụ không còn bật bàn phím điện thoại.
- Cỡ chữ terminal không còn về mặc định khi tải lại.
- Ô nhắn bị bàn phím đè khi mở.
- Font terminal trên Android (bỏ Courier khỏi danh sách font).
- Bỏ qua file rác `._*` của macOS trên ổ NTFS.

[Unreleased]: https://github.com/hoangtu0812/termi/compare/v1.11.0...HEAD
[1.11.0]: https://github.com/hoangtu0812/termi/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/hoangtu0812/termi/compare/v1.9.0...v1.10.0
[1.9.0]: https://github.com/hoangtu0812/termi/compare/v1.8.0...v1.9.0
[1.8.0]: https://github.com/hoangtu0812/termi/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/hoangtu0812/termi/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/hoangtu0812/termi/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/hoangtu0812/termi/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/hoangtu0812/termi/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/hoangtu0812/termi/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/hoangtu0812/termi/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/hoangtu0812/termi/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/hoangtu0812/termi/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/hoangtu0812/termi/compare/v0.12.0...v1.0.0
[0.12.0]: https://github.com/hoangtu0812/termi/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/hoangtu0812/termi/compare/v0.10.5...v0.11.0
[0.10.5]: https://github.com/hoangtu0812/termi/compare/v0.10.4...v0.10.5
[0.10.4]: https://github.com/hoangtu0812/termi/compare/v0.10.3...v0.10.4
[0.10.3]: https://github.com/hoangtu0812/termi/compare/v0.10.2...v0.10.3
[0.10.2]: https://github.com/hoangtu0812/termi/compare/v0.10.1...v0.10.2
[0.10.1]: https://github.com/hoangtu0812/termi/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/hoangtu0812/termi/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/hoangtu0812/termi/compare/v0.8.1...v0.9.0
[0.8.1]: https://github.com/hoangtu0812/termi/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/hoangtu0812/termi/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/hoangtu0812/termi/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/hoangtu0812/termi/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/hoangtu0812/termi/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/hoangtu0812/termi/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/hoangtu0812/termi/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/hoangtu0812/termi/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/hoangtu0812/termi/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/hoangtu0812/termi/releases/tag/v0.1.0
