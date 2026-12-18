# HandMagination

**Link app:** https://vmltestlab.netlify.app/

Tạo dáng bằng bàn tay trước camera → app đồ lại hình bóng bàn tay → Claude tưởng tượng nó giống thứ gì và viết lời chúc → AI vẽ thành poster đồ hoạ hiện đại (từ khoá lời chúc to nhất, chữ rải rác).

Luồng chỉ 2 bước: **Scan tay → Ra hình**. Trong lúc chờ có màn hình động. Nút ⚙ là khu quản lý (xem prompt, tự xếp chữ, logo, khung).

> Tính năng "cụng bia 333" (nhận diện lon, train SKU) đã được cất đi: code vẫn còn trong `public/index.html`, đặt `HAND_ONLY = false` để bật lại.

## Ứng dụng con `/tech/`

`public/tech/index.html` – camera theo dõi 2 bàn tay theo thời gian thực, chạy hoàn toàn trên trình duyệt (không gọi API):
- **Tay trái → bông hoa**: mỗi đầu ngón là một cánh hoa, xoè tay hoa nở, nắm tay thành nụ; thân và lá đung đưa.
- **Tay phải → vũ công**: ngón trỏ và ngón út là hai tay, ngón giữa vẽ dải lụa, ngón áp út làm váy xoè, chân nhảy theo nhịp và tốc độ di chuyển.
- **5 combo** (bảng hướng dẫn trên màn hình, sáng lên + ✓ khi mở khoá):
  1. 🌸 Nở hoa – tay trái nắm rồi xoè nhanh
  2. 🌀 Xoay vũ điệu – tay phải xoay cổ tay nửa vòng
  3. 💞 Trao hoa – đưa hai bàn tay sát nhau
  4. 🎆 Pháo hoa – xoè cả hai tay giơ cao
  5. ✌️ Chiến thắng – cả hai tay làm chữ V
- Chụm ngón: hoa rắc cánh, vũ công rắc sao. Xoè đẩy / nắm hút mảng hình nền.
- Nút ⇄ đổi tay trái/phải nếu camera nhận ngược; chế độ demo tự diễn các combo.

## Game `/combat/`

`public/combat/index.html` – đối kháng thời gian thực 2 máy qua mã phòng 4 ký tự.
- **Kết nối**: ưu tiên WebRTC peer-to-peer (PeerJS tự host, nhiều STUN + TURN PeerJS). Nếu sau ~6,5 giây không nối thẳng được (NAT 4G…) hoặc máy chủ ghép phòng lỗi → **tự chuyển sang chuyển tiếp** qua máy chủ MQTT công cộng (WebSocket: HiveMQ → EMQX → Mosquitto, `mqtt.min.js` tự host). Phòng chờ hiện bảng chẩn đoán; HUD hiện `P2P`/`RELAY` + ping.
- **TURN riêng (tuỳ chọn, khuyên dùng cho sự kiện)**: đặt `CF_TURN_KEY_ID` + `CF_TURN_API_TOKEN` (Cloudflare Realtime TURN) trên Netlify, `/api/ice` sẽ cấp thêm TURN để P2P nối được qua 4G. Kênh `state` không gửi lại (vị trí ~45 lần/giây), kênh `event` chắc chắn (đòn đánh, KO). Nhân vật của mình phản hồi tức thì; đối thủ được dự đoán theo vận tốc để bù trễ. Hiển thị ping.
- **Điều khiển**: tay trái = joystick (sang trái/phải để chạy, giơ nhanh lên để nhảy, nắm để đỡ). Tay phải = ra đòn: ✊ + đẩy nhanh: Đấm (0⚡) · ✌️ + vung: Chém (15⚡) · ✋ + đẩy: Chưởng bay (30⚡) · ☝️ giữ 0,5s: Tuyệt chiêu (100⚡).
- **Ống năng lượng**: tự nạp theo thời gian, +7 khi đánh trúng, +4 khi bị đánh; đầy thì phát sáng "TUYỆT CHIÊU SẴN SÀNG".
- Máu 100, đồng hồ 99 giây, K.O. / hết giờ, đấu lại. Có bảng hướng dẫn thao tác, camera nhỏ hiển thị khung xương tay.
- Dự phòng: bàn phím (A D W S J K L U) / nút bấm trên màn hình; chế độ **tập với máy**.
- Test 2 tab trên 1 máy: mở `/combat/#local` ở hai cửa sổ.

## Cấu trúc

| Thư mục / file | Vai trò |
|---|---|
| `public/index.html` | Toàn bộ giao diện + logic trên trình duyệt (MediaPipe, camera, train SKU, shape guide, poster) |
| `netlify/edge-functions/analyze.js` | `POST /api/analyze` – gọi Claude (Anthropic API) để nhận diện lon 333, cú cụng, liên tưởng, lời chúc |
| `netlify/edge-functions/paint.js` | `POST /api/paint` – tải shape guide lên Higgsfield và gửi yêu cầu vẽ |
| `netlify/edge-functions/status.js` | `GET /api/status?id=` – hỏi trạng thái tranh |
| `netlify/edge-functions/image.js` | `GET /api/image?url=` – lấy tranh về cùng tên miền để ghép poster |
| `netlify/lib/shared.js` | Hàm dùng chung (đọc biến môi trường, mã truy cập, gọi Higgsfield) |

API key chỉ nằm trên Netlify (biến môi trường), không bao giờ gửi xuống trình duyệt.

## Biến môi trường trên Netlify

| Tên | Bắt buộc | Giá trị |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✔ | Key `sk-ant-...` từ console.anthropic.com |
| `HIGGSFIELD_API_KEY` | ✔ | Nguyên chuỗi API key copy từ open.higgsfield.ai (dán y nguyên, không thêm chữ `Key`) |
| `GEMINI_API_KEY` | tuỳ chọn | Key từ aistudio.google.com. Khi có biến này, app vẽ tranh bằng **Nano Banana Pro** (`gemini-3-pro-image`) thay cho Higgsfield |
| `GEMINI_IMAGE_MODEL` | tuỳ chọn | Mặc định `gemini-3-pro-image`. Muốn rẻ/nhanh hơn: `gemini-3.1-flash-image` (Nano Banana 2) |
| `GEMINI_IMAGE_SIZE` | tuỳ chọn | `1K`, `2K` (mặc định) hoặc `4K` |
| `IMAGE_PROVIDER` | tuỳ chọn | Đặt `higgsfield` để quay lại Higgsfield dù đã có GEMINI_API_KEY |
| `APP_PASSCODE` | tuỳ chọn | Chỉ dùng để khoá trang kiểm tra `/api/diag?pass=…`. App chính mở công khai, không hỏi mã. |
| `ANTHROPIC_MODEL` | tuỳ chọn | Mặc định `claude-sonnet-5-5` |
| `HIGGSFIELD_MODEL` | tuỳ chọn | Đường dẫn model Higgsfield, mặc định `xai/grok-imagine-image-2.0` (nhận ảnh tham chiếu). Có thể thử `ideogram/v4.0`. |

Sau khi thêm/sửa biến: **Deploys → Trigger deploy → Deploy site**.

## Cách dùng

1. **① Train SKU**: thêm 10–30 ảnh cho mỗi SKU 333 và ảnh bia khác vào lớp "Không phải 333", bấm *Train & đánh giá*. Dữ liệu lưu trên trình duyệt của máy đó; dùng *Xuất / Nhập dữ liệu train* để chuyển sang máy khác (vd máy ở booth).
2. **Giao diện chính**: chọn Dáng tay / Cụng lon → Bắt đầu scan → app tự nhận diện, tự tạo hình, hiện màn chờ động → ra poster (Lưu / Chia sẻ / Tạo lại). Train SKU và tuỳ chỉnh nằm trong nút ⚙.
3. **② Kiểm tra ảnh (trong ⚙)** – chọn chế độ:
   - **🍻 Cú cụng lon**: đọc hình dáng các lon đang cụng.
   - **🤟 Hình bàn tay**: tạo dáng bằng tay (chim, tim, hươu, hoa…) và giữ yên 1 giây; app đồ lại hình bóng bàn tay, Claude tưởng tượng nó giống thứ gì, Higgsfield vẽ thành tranh.
   - **🎥 Mở camera trực tiếp**: app theo dõi tay + lon, tự chụp đúng lúc các lon chạm nhau (hoặc bấm *📸 Chụp* / *⏱️ 3s*). Bật *Tự vẽ tranh* để tự gửi Higgsfield ngay.
   - Hoặc tải ảnh lên / chụp ảnh.
3. App hiện: kết quả nhận diện từng lon, shape guide, ý tưởng liên tưởng, prompt gửi Higgsfield, bản nháp và tranh hoàn chỉnh. Bấm *Lưu tranh* để tải về.

Camera chỉ chạy trên HTTPS (link `*.netlify.app` đã là HTTPS).

## Chạy thử trên máy

```bash
npm i -g netlify-cli
netlify dev        # cần file .env chứa các biến ở trên
```

## Game `/combatNew/` – Boxing bằng cả người

`public/combatNew/index.html` – đấm bốc 2 máy, 2 võ sĩ đứng 2 góc trái (XANH, chủ phòng) – phải (ĐỎ), nhìn ngang xoay 3/4.

- MediaPipe **PoseLandmarker** lấy `worldLandmarks` (mét, 3D, gốc giữa hông) → hệ cơ thể L (trái thật của người chơi) / F (phía trước) / U (lên). Không lật gương dữ liệu; điểm 11/13/15 luôn là vai/khuỷu/cổ tay TRÁI. Găng hiển thị chữ **T/P**; nút "⇄ đảo trái/phải" cho máy có camera tự lật ảnh.
- Chống giật: model `pose_landmarker_full` (tự hạ xuống `lite` nếu máy xử lý >42 ms/khung), chỉ xử lý khung hình mới, 2 tầng lọc One-Euro (đứng yên lọc mạnh, đánh nhanh lọc nhẹ), giữ điểm bị khuất, nội suy 60 fps cho võ sĩ của mình, bộ đệm nội suy ~50–140 ms cho tư thế đối thủ nhận qua mạng. Đòn chỉ tính khi nắm đấm đi ≥ 14 cm và ≥ 1,6 m/s.
- Bù độ sâu khi đấm thẳng về camera: biết chiều dài bắp tay/cẳng tay → độ sâu = √(dài² − hình chiếu²).
- Đòn nhận theo vận tốc nắm đấm: thẳng (tiến tới), móc (ngang, vào trong, khuỷu cao), móc ngược (lên), song chưởng (2 tay chập đẩy, 100⚡). Nâng 2 tay lên thủ không tính là đòn.
- Trúng/đỡ/né = **va chạm 3D thật**: đường đi của nắm đấm so với đầu (cầu), thân (khối trụ), cẳng tay + găng của đối thủ (đỡ). Bên bị đánh kiểm tra lại với tư thế hiện tại của mình rồi trả kết quả.
- Khi ra đòn thân xoay theo tay đánh; trúng đòn đầu giật ra sau.
- Gửi tư thế 11 điểm (cm) ~33 Hz. Mạng dùng chung với `/combat/` (PeerJS + Cloudflare TURN + MQTT relay).
- **Tập tư thế** (nút 🎯 ở sảnh): không cần đối thủ, hình nộm đứng yên + khung huấn luyện 13 bài (thủ thế, thẳng/móc/móc ngược từng tay, né trái/phải, cúi, đỡ & né đòn thật của hình nộm, combo), báo máy nhận đòn gì, tay nào, tốc độ m/s; sau đó tập tự do.
- Test: `/combatNew/#local` 2 cửa sổ, hoặc "Đấu thử với võ sĩ máy" (máy tự nâng thủ / lắc né bằng chính cơ thể).

## App `/move/` – cơ thể thành tranh

`public/move/index.html` – camera đọc cả người (MediaPipe PoseLandmarker full → lite nếu máy chậm), vẽ một hình người bằng mảng màu in lụa cử động theo, tay chân để lại vệt màu, bàn tay là bông hoa, vườn hoa quanh viền nở khi lại gần, bước chân mọc hoa, nền đổi theo năng lượng chuyển động.

- Chống giật: lọc One-Euro từng điểm, chỉ xử lý khung hình mới, giữ điểm bị khuất, nội suy 60 fps, tự căn khung (người luôn cao ~2/3 màn hình, vẫn thấy di chuyển ngang & nhảy).
- 7 combo: 🙌 Nở rộ (2 tay qua đầu), 🦋 Cánh bướm (dang tay vỗ 2 lần), 🌀 Vòng xoáy (quay tay tròn), 🌈 Cầu vồng (vung tay qua đầu sang bên kia – chờ 0,45 s để phân biệt với vòng xoáy), 🦘 Bật nhảy, 💃 Lắc lư (lắc hông trái–phải), 🙏 Hoa sen (chắp tay trước ngực 1 s).
- 🎵 **Nốt nhạc Jingle Bells** (bật mặc định, nút 🎵 để tắt): 51 nốt điệp khúc rơi theo nhịp 84 BPM trên 5 làn Đô–Mi–Sol–Fa–Rê (Mi và Fa ở hai bên người, Sol trên đầu). Bàn tay chạm nốt → chuông tổng hợp Web Audio (5 hoạ âm + lục lạc) + vòng sáng, sao lấp lánh, hoa bung, chữ tên nốt. Đếm nốt chạm, combo, hết bài tổng kết rồi chơi lại sau 5 giây. Demo tự chơi hết bài.
- Nút: 📸 lưu/chia sẻ ảnh, 🔄 camera trước/sau (vẽ người khác), 👁 camera nhỏ, 🧹 xoá hoa. Chế độ demo có vũ công ảo diễn đủ 7 combo.

## App `/play/` – đàn dây ảo bằng tay

`public/play/index.html` – MediaPipe HandLandmarker (2 tay, lọc One-Euro).

- Tạo dây có chủ đích: 2 điểm chụm phải sát nhau (< 22% cạnh ngắn màn hình), giữ yên 0,45 s (vòng vàng nạp đầy) rồi mới kéo ra → căng 1 dây (tối đa 10); nút "✏️ Kéo dây" khoá việc tạo dây khi chỉ muốn gảy; chụm 1 tay vào đầu dây để dời; kéo ra ngoài màn hình để xoá.
- Quẹt đầu ngón tay cắt ngang dây → gảy (1 lần/bàn tay/dây mỗi 110 ms); tốc độ quẹt = độ to. Dây ngắn = nốt cao (thang Ngũ cung / Đô trưởng / La thứ, 3 quãng tám).
- Tiếng: Guitar (Karplus–Strong), Đàn hạc (hoạ âm sine), Synth (saw + lọc); có reverb tự tạo.
- Hiệu ứng (đã tiết chế): dây gradient phát sáng nhẹ, rung theo điểm gảy rồi theo hoạ âm, vạch phím; chỉ khi gảy mới có 1–2 nốt ♪♫ bay ra; khung xương tay neon mảnh; nền camera hoặc nền vũ trụ, màu nền dịu.
- Quay video: MediaRecorder ghép `canvas.captureStream(30)` + âm thanh Web Audio (MP4 trên Safari/iOS, WebM trên Chrome/Android) → xem lại, lưu, chia sẻ.
- Demo: hai tay ảo tự kéo 3 dây và gảy.

## Game `/pickleball/` – tập pickleball với máy bắn bóng

`public/pickleball/index.html` – MediaPipe PoseLandmarker (full → lite), lọc One-Euro, hiển thị như gương.

- Vợt ảo gắn vào tay cầm vợt (chọn tay phải/trái): cán ở cổ tay, hướng = 60% cẳng tay + 40% bàn tay; mặt vợt cách cổ tay 0,8 vai. Không nhận diện vợt thật.
- Máy bắn 1 bóng/lần tới điểm đánh tính theo vị trí vai người chơi (thuận tay / trái tay); vòng báo co dần về cỡ bóng = lúc đánh. 5 bài: Hỗn hợp, Thuận tay, Trái tay, Dink, Volley nhanh.
- Chạm = đường đi mặt vợt cắt bóng trong cửa sổ k 0,90–1,14. Tốc độ vung (vai/giây): < 1,2 rúc lưới, 1,2–8,5 vào sân (càng mạnh càng sâu), > 8,5 ra ngoài; Dink: > 3,5 là mạnh quá. Lệch nhịp → bóng lệch ngang, quá ±150 ms ra biên. (Mô hình đơn giản hoá, không phải vật lý thật.)
- Siêu chiêu anime (+3 điểm, cần vung ≥ 4,5 vai/giây và lệch nhịp < 90 ms): 🔥 Hoả Long (bổ xuống), ⚡ Lôi Tốc (quét ngang), 🌪 Lốc Xoáy (hất lên). Hiệu ứng: băng tên chiêu chéo, vạch tốc độ manga, chớp màu, rung màn hình, vệt lửa / tia sét / xoáy, nổ khi bóng chạm sân. Vào sân thường +1; chuỗi ≥ 3 cộng thêm 1.
- Demo: người ảo tự đánh đủ các kiểu.

### Cập nhật 22/11: DragonPickleBall

- Đổi tên game thành **DragonPickleBall**; màn mở đầu "Đấu trường đỉnh cao" (chữ DRAGON / PICKLEBALL đập vào, VS Siêu Quỷ Pickleball, FIGHT!).
- Đối thủ **Siêu Quỷ Pickleball** thay máy bắn bóng: có thanh máu (20 + 8/level), bóng vào sân trừ 1 máu, siêu chiêu trừ 3, mana ≥ 60 nhân đôi; hạ quỷ +10×level điểm, quỷ hồi sinh level cao hơn và giao bóng nhanh hơn 6%/level.
- Chạm bóng tính theo **đỉnh tốc độ vung 3D** (worldLandmarks, tính cả chiều sâu khi vung từ sau ra trước) trong lúc vợt ở gần điểm đánh; không vung mà vợt chặn đúng đường bóng thì tính chạm nhẹ.
- Không vẽ đè lên mặt; khung xương là dòng năng lượng neon; vợt vẽ dáng thon dài mặt đen viền hồng → xanh (không có logo/chữ thương hiệu).
- Mana: tăng khi đánh chuẩn, tụt dần; ≥ 60 thì mắt xoẹt năng lượng và điểm ×2. Mọi cú vào sân đều có tia sáng, vòng sáng, vệt bóng.
- Nút ⏺ quay video (hình + hiệu ứng + tiếng), xem lại, lưu, chia sẻ.

## Công cụ `/testReal/` – đo độ trễ giữa 2 thiết bị

`public/testReal/index.html` – dùng lại khối mạng của game (PeerJS P2P + Cloudflare TURN + relay MQTT, tiền tố `hmtest`).

- **Máy A** (điện thoại): camera → PoseLandmarker lite → nhân vật 13 điểm; gửi mỗi khung (~30 gói/giây, kênh không gửi lại) kèm số thứ tự và giờ gửi. **Máy B** (laptop): nhập mã 4 ký tự, vẽ lại nhân vật.
- Đồng bộ đồng hồ kiểu NTP (B hỏi mỗi 0,4 s, lấy mẫu có khứ hồi nhỏ nhất) → B tính độ trễ một chiều từng gói: trung bình / min / max / p95 trong 5 giây, tính cả từ lúc A bắt đầu xử lý khung hình, tốc độ nhận, dao động, % rớt gói, gói sai thứ tự, biểu đồ 20 giây. B gửi số đo về để A cũng thấy.
- Hiện đường truyền thật: P2P trực tiếp (LAN / Internet), P2P qua TURN, hay chuyển tiếp MQTT (đọc từ `getStats`).
- Kiểm tra bằng mắt: nút "⚡ Chớp cả 2 máy"; đồng hồ mili-giây trên cả 2 màn hình (B hiện giờ-máy-A của hình đang vẽ → chụp chung 2 màn hình để thấy chênh lệch thật, gồm cả độ trễ màn hình); trên A có bóng trắng mờ = hình B đang thấy.
- Không đo được: độ trễ cảm biến camera của A (thường 30–80 ms) và độ trễ màn hình. `#local` = test 2 cửa sổ cùng máy với nhân vật giả lập; `#sim` = máy A không dùng camera.

### Cập nhật 22/11: `/combatNew/` thành AGENCY COMBAT

- Tên game **AGENCY COMBAT**; sảnh và phòng chờ kiểu 8-bit (font Press Start 2P, viền khối, màu rực). Bối cảnh trận đấu: **xứ Văn Phòng Phẩm** (trang vở kẻ dòng, giấy nhớ, thước, bút chì – tẩy – kẹp giấy khổng lồ, tấm lót cắt giấy).
- Luồng: tạo/vào phòng → đặt tên + chọn 1 trong 3 nhân vật → bật camera & sẵn sàng. Tên/nhân vật gửi kèm tin `ready`.
- 3 nhân vật (`CHARS`): **Art Director** (sải tay ×1,18, cân bằng), **Account** (thân ×1,2, đòn ×1,2, tốc độ ×0,7), **Planner** (thân ×0,86, sải tay ×0,88, tốc độ ×1,45, đòn ×0,88). Tư thế người chơi được co giãn theo nhân vật trước khi tính va chạm.
- Nhân vật luôn đủ đầu – mình – tay – chân: chân tự dựng và bước theo quãng đường di chuyển; có bảng tên, người chơi có mũi tên "BẠN" + vòng vàng dưới chân.
- Người chơi đứng xoay ngang → `faceFront` tự xoay tư thế cho thẳng (theo góc lệch 2 vai). Lọc mượt luôn bật.
- **Di chuyển:** nghiêng vai lệch khỏi hông > 4,5 cm → nhân vật đi về hướng đó (tốc độ theo nhân vật); khoảng cách 2 người 0,42 m – 1,9 m, phải áp sát mới đấm tới.
- **Mana:** +3 mỗi cú vung, +8 khi trúng, +6 khi đỡ/né, +22 mỗi mét di chuyển, +1/giây.
- **3 kỹ năng bằng động tác:** 🖐 Chưởng (chập 2 tay đẩy tới, 40 mana, 16 máu, cầu năng lượng bay tới), 🌪 Bay xoáy (dang thẳng 2 tay giữ 0,38 s, 35 mana, 14 máu, lao sát đối thủ), ⚡ Sấm sét (2 tay qua đầu giữ 0,38 s, 50 mana, 22 máu, báo trước 0,75 s – rời khỏi chỗ đó > 20 cm là né). Kỹ năng bị đỡ còn 40%.
- Sát thương: trúng đầu 100%, thân 65%, bị đỡ 15%.
- **Đấu máy 3 cấp** (`AIL`: Dễ / Vừa / Khó): khác nhau về nhịp ra đòn, độ chính xác, phản xạ đỡ/né, sát thương, di chuyển và tần suất dùng kỹ năng.

- (22/11, chỉnh độ khớp tay) Khuỷu/cổ tay lấy vị trí ngang–dọc từ **khung xương 2D trên ảnh camera** (đổi ra mét theo tỉ lệ vai), chiều sâu tính từ độ co ngắn của cánh tay; tự xoay thẳng chỉ sửa góc lệch kéo dài > 17° (không "xoay ngược" khi vai đưa ra lúc đấm); góc nhìn xoay 35° và trục trước–sau được kéo giãn ×1,65 khi vẽ; cú đấm được giữ hình ở điểm vươn xa nhất 0,26 s, có vệt găng và vạch gió.

### Cập nhật tối 22/11: AGENCY COMBAT chuyển sang điều khiển bằng HAI BÀN TAY

`public/combatNew/index.html` được dựng lại (bản dùng cả người trước đó nằm trong lịch sử git, commit `a1c5d9c`). Sảnh 8-bit và khối mạng giữ nguyên.

- **Nhận diện:** MediaPipe HandLandmarker 2 tay. Tay ở nửa trái khung hình = tay trái (di chuyển), nửa phải = tay phải (ra đòn); nút đảo vai trò. Thế tay: ✊ ✋ ✌️ ☝️ (lấy theo đa số 5 khung hình gần nhất).
- **Tay trái (cần điều khiển ảo):** tâm = chỗ tay xuất hiện (tự trôi chậm khi đứng yên); lệch ngang > 0,55 cỡ bàn tay → chạy, lệch xa → chạy nhanh ×1,35; hất lên > 1,15 → nhảy; nắm ✊ → đỡ.
- **Tay phải:** hất nhanh (> 4,2 cỡ tay/giây và đi > 0,75 cỡ tay, hoặc tay to lên > 20% = đẩy về camera) với ✊ → Đấm (hất lên → Móc lên), ✌️ → Bay xoáy (25), ✋ → Chưởng (30); ☝️ giữ 0,42 s → Sấm sét (50) hoặc Tuyệt chiêu khi mana 100. Lệnh được giữ 0,3 s nếu nhân vật đang bận.
- **Bàn phím** (thử trên laptop): A D đi, W nhảy, S đỡ, J đấm, U móc, K xoáy, L chưởng, I sấm/tuyệt chiêu.
- **Đấu trường** rộng 22 m, máy quay bám theo và tự thu phóng. Bối cảnh **văn phòng ngày tận thế**: trời đỏ lửa, thành phố cháy, khung kính vỡ, đèn tuýp chớp tắt, bàn ghế máy in đổ nát, lửa và tàn lửa, nổ ngẫu nhiên ở hậu cảnh.
- **8 nhân vật** (`CH`): Art Director (chí mạng 25%), Account (135 máu, đỡ chặn 92%), Planner (nhanh, hồi mana ×1,8), Copywriter (Chưởng rẻ và mạnh hơn), Designer (tầm đánh +35%), Creative Director (sát thương +30%, ra đòn chậm), Producer (nhảy 2 lần), Media (hút máu 30%). Mỗi người một tuyệt chiêu: Mưa màu, Chốt deal, Bão insight, Big idea, Pixel perfect, Reject!, Action!, Viral.
- **Phòng tập chiêu thức:** 11 bài (chạy trái/phải, nhảy, đỡ, đấm, móc, xoáy, chưởng, sấm, tuyệt chiêu, đỡ đòn bao cát) + tập tự do; mana hồi rất nhanh, bao cát không chết.
- Đấu máy 3 cấp; đấu 2 máy: mỗi máy tự mô phỏng nhân vật của mình, bên đánh tính trúng, bên bị đánh tính đỡ.

- (22/11, 19h) **Đổi cách di chuyển + hiện khung xương:** tay trái lái bằng **độ nghiêng của bàn tay** (dựng thẳng = đứng yên; nghiêng quá ±17° = chạy về bên đó, nghiêng ~41° = chạy nhanh; không còn "tâm" phải nhớ vị trí); nhảy = hất bàn tay lên nhanh; nắm ✊ = đỡ. Hai **bảng khung xương lớn** ở hai góc dưới màn hình: khung xương từng tay (chuẩn hoá, luôn ở giữa bảng), đồng hồ nghiêng ← | đứng | →, thế tay đang nhận và lệnh tương ứng, thanh tốc độ hất tay có vạch ngưỡng, vòng nạp khi giữ ☝️, bảng chớp sáng khi lệnh được nhận. Camera mặc định không lật ngang; có nút "⇋ lật ngang camera". Khung huấn luyện của phòng tập dời lên trên.

- (22/11, 23h) **Ra đòn bằng thế tay, không cần hất:** tay phải chỉ cần giơ đúng thế tay là ra đòn, giữ nguyên thì tự đánh lặp lại (đấm 0,42 s, móc 0,6 s, chưởng 0,8 s, xoáy 0,9 s, sấm 1,5 s): ✊ = Đấm; ✊ giơ cao (nửa trên khung hình, trên vạch cam trong ô camera) = Móc lên; ✌️ = Bay xoáy; 3 ngón 🤟 / 👌 / 🤘 = Chưởng; ☝️ = Sấm sét (Tuyệt chiêu khi mana 100); ✋ xoè = nghỉ. Tay trái thêm cách nhảy: giơ ☝️ hoặc ✌️. Thế tay tính bằng đếm ngón duỗi, có ngưỡng trễ từng ngón (duỗi khi tỉ lệ > 1,16, co khi < 1,02) và lấy đa số 4 khung hình. Bao cát trong phòng tập không bị đẩy lùi. Có móc kiểm thử `window.__fakeHands` để bơm điểm tay giả qua đúng đường nhận diện.

- (23/11) **Lịch sử lượt chơi** của AGENCY COMBAT: mỗi trận đấu máy hoặc đấu 2 máy kết thúc là được lưu vào `localStorage` (khoá `hmac-history`, tối đa 100 trận, chỉ trên máy/trình duyệt đó; phòng tập không tính). Mỗi trận ghi: thời điểm, chế độ, kết quả, thời lượng, tên + nhân vật + % máu còn lại của hai bên, số đòn trúng, sát thương gây ra / nhận vào, số lần đỡ, số chiêu, số tuyệt chiêu, combo dài nhất. Nút "📜 Lịch sử lượt chơi" ở sảnh: tổng trận, thắng/thua/hoà, tỉ lệ thắng, nhân vật dùng nhiều nhất, danh sách trận, nút xoá (bấm 2 lần).

## Database (Netlify Database – Postgres) – từ 24/11/2026

- `package.json` có gói `@netlify/database` → Netlify tự tạo database khi deploy và tự đặt biến `NETLIFY_DB_URL`. Cần gói Netlify tính theo credit; database đang chạy có tiêu credit.
- Cấu trúc bảng nằm trong `netlify/database/migrations/*.sql`, Netlify tự chạy khi deploy. **Không sửa hay xoá file migration đã chạy** – muốn đổi thì thêm file mới (tên `<số thời gian>_<mô tả>.sql`). Migration lỗi thì deploy thất bại và bản cũ vẫn chạy.
- `netlify/functions/ac.mjs` (Netlify Function, Node 22):
  - `POST /api/ac/matches` – lưu 1 trận AGENCY COMBAT (kiểm tra và giới hạn mọi trường, tối đa 1 trận / 5 giây / người chơi).
  - `GET /api/ac/matches?pid=…` – 100 trận gần nhất của một người chơi.
  - `GET /api/ac/leaderboard` – 30 người thắng nhiều nhất.
- Bảng `ac_matches`: mỗi dòng một trận của một người chơi (đấu 2 máy thì mỗi bên tự gửi dòng của mình). `player_id` là mã ngẫu nhiên sinh trên máy người chơi (`localStorage` khoá `hmac-pid`), không có đăng nhập nên kết quả gửi lên **không được xác thực** – đủ cho chơi vui nội bộ, chưa đủ cho giải có thưởng.
- Game vẫn lưu song song trên máy (`hmac-history`) và tự dùng bản đó khi không gọi được máy chủ.

## Game `/agcCombat/` – Đấu trường phép thuật Arcade (24/11)

Game đối kháng phép thuật 16-bit, chơi bằng bàn phím hoặc nút cảm ứng (không dùng camera). Làm theo brief "Đấu trường phép thuật Arcade".

- File: `public/agcCombat/index.html` (giao diện), `game.js` (khối mạng dùng chung + toàn bộ game), `atlas.png` (nền sân và 4 nhân vật; toạ độ khung hình nằm trong hằng `ATLAS`), `peerjs.min.js`, `mqtt.min.js`.
- Canvas logic 480×270, phóng to bằng CSS `image-rendering: pixelated`.
- Màn hình mở đầu: ô đặt tên, "Đấu với máy" (LV1–3), "Tạo phòng đấu 2 người", ô mã + "Vào phòng", "Hướng dẫn", "Bảng thông số".
- Phím: ← → đi, ↑ nhảy, ↓ cúi, F tia nhanh, G đòn nặng, C khiên, V phản đòn, B nạp MP. 18 phép combo nằm trong mảng `SP`, bậc phép trong `TIER`, ba đối thủ máy trong `OPP`.
- Đấu 2 người: người vào phòng dùng lại bộ khung hình pháp sư, lật ngang và phủ tím. Mỗi máy tự quyết định đòn nào trúng nhân vật của mình rồi gửi kết quả (`res`) cho máy kia; chủ phòng quyết định sang hiệp mới. Khi đấu 2 người, đòn G chạy sát sàn (phải nhảy để né) để có đủ đòn cao và thấp.
- Khác brief: thêm chế độ 2 người, trang hướng dẫn riêng, đặt tên; bảng thông số chuyển thành một trang riêng thay vì tab.
- Thắng/thua lưu trên máy (`localStorage` khoá `hmwiz-stats`), chưa ghi vào database.
- Test: `/agcCombat/#local` mở 2 cửa sổ cùng trình duyệt; `window.__wz` để soi trạng thái.

### Cập nhật 25/11: `/agcCombat/` thành AGC COMBAT – 4 nhân vật agency

- Bốn nhân vật (`CH` trong `game.js`): Đức Phan (Business Director), Việt Đinh (Creative Director), Nhân Ziku (Head of Art), Hiếu Thứ 3 (Strategy). Mỗi người có đòn F/G riêng và 8 skill riêng; cả bốn dùng chung 8 chuỗi phím (`KEYS`).
- Màn chọn nhân vật (`#pick`): lưới mặt ở giữa, poster P1 bên trái, CPU bên phải. Chạm lần 1 là người chơi, lần 2 là máy. Phòng 2 người chọn nhân vật trong phòng chờ.
- Máy 3 cấp (`LVL`); LV2 và LV3 biết ra skill, sát thương skill của máy nhân 0,55.
- Hình vẽ bằng Higgsfield: `sprites.png` (4 nhân vật × 12 khung, ô 190×150, cộng 32 đạo cụ ô 96×72 từ y=600), `bg.png` (nền văn phòng 480×270), `posters.png` (4 poster 360×480 xếp ngang).
- Ba file hình CHƯA nằm trong repo. `scripts/fetch-agc-assets.mjs` (lệnh build trong `netlify.toml`) tải chúng từ kho ảnh Higgsfield lúc deploy; nếu thiếu, game tự lấy thẳng từ kho đó. Nên tải ba file về và commit vào `public/agcCombat/` để không phụ thuộc kho ngoài.
- Đã bỏ trang "Bảng thông số" và các tên phép của bản đầu.

### Cập nhật 25/11 (lần 2): AGENCY COMBAT có 6 nhân vật, màn mở đầu arcade

- Tên game: AGENCY COMBAT. Màn mở đầu có logo, dải poster nhân vật chạy ngang, rồi tới menu.
- Thêm Phương Ngân (Creative Copy-based: Giật Tít, Chơi Chữ, Trà Sữa Giải Lao, Mái Tóc Trùm, Bút Đỏ Sửa Bài, Set Menu, Giơ Tay Ý Kiến, Mèo Khổng Lồ) và Khoa Đặng (Sr Art Director: Nói Nhiều, Bịa Chuyện, Xin Nghỉ Đi Du Lịch, Tắt Đèn, Vẽ Chuyện, Chuyến Bay Giá Rẻ, Kể Chuyện Ma, Bóng Tối Nuốt Chửng).
- Nhân Ziku: skill BBBF đổi từ "Layer Đè" sang "Tách Nền".
- Trong trận có nút "✕ Thoát" và "↻ Đấu lại" (đấu 2 người: chủ phòng đặt lại, khách gửi yêu cầu).
- `sprites.png` giờ có 6 hàng nhân vật (đạo cụ bắt đầu từ y = 900, 4 hàng × 16 ô); `posters.png` có 6 poster. Thêm nhân vật: thêm một mục vào `CH`, một hàng vào `sprites.png`, một ô vào `posters.png`, và sửa `background-size` (600%) trong CSS.

### Cập nhật 25/11 (lần 3 và 4): skill mới và nhân vật thứ 7

- Việt Đinh cầm cà phê phin; thêm Book Grab, Handsome Power, tối thượng là Brainstorm. Đức Phan: Cuộc Gọi Deadline là màn hình cuộc gọi phủ kín sân. Hiếu Thứ 3: Research Kính Lúp. Nhân Ziku: Cuốn Hút.
- Thêm Bao Tu (The Performative): Kính Loé Sáng, Hai Trứng, Protein Shake, Con Vịt, Sức Mạnh Đẹp Trai, Powerful Squat, Muscle Man, Performative.
- `sprites.webp` (trước là sprites.png): 7 hàng nhân vật, rồi 1 hàng khung hình đặc biệt (hằng `SR`: ô 0 = Bao Tu khoe cơ, ô 1 = Bao Tu dang tay ôm), rồi đạo cụ từ y = 1200 (6 hàng × 16 ô). `posters.png`: 7 poster, CSS `background-size:700%`.

### Cập nhật 25/11 (lần 5): màn chơi vừa một màn hình

- Màn trận đấu của `/agcCombat/` không còn phải cuộn: thanh nút, sân đấu, 8 nút skill, rồi nút di chuyển và F G C V B, tất cả nằm trong chiều cao màn hình (`100dvh`). Điện thoại cầm dọc: skill 4 cột × 2 hàng. Cầm ngang: sân ở giữa, nút hai bên, skill một hàng dưới đáy. Laptop: sân to theo chiều cao cửa sổ, skill một hàng 8 nút, ẩn nút cảm ứng.
- Nút skill mờ đi khi thiếu MP. Bỏ hàng chọn cấp máy trong trận (chọn ở màn chọn nhân vật).
- Hình chuyển sang WebP cho nhẹ: `sprites.webp` (~0,5 MB, trước 2,2 MB), `posters.webp` (~0,5 MB, trước 2,4 MB).

### Cập nhật 25/11 (lần 6): giảm sát thương

- Đòn thường F 6 → 4, G 13 → 8, phản đòn 15 → 9. Skill nhân thêm hệ số `CUT` theo bậc: cấp 1 ×0,6, cấp 2 ×0,55, cấp 3 ×0,5, tối thượng ×0,4 (90 → 36). Đòn thường của máy 8/11/14 → 5/7/9. Chỉnh trong `CUT`, `BASIC`, `LVL` ở `game.js`.

### Cập nhật 25/11 (lần 7): vòng đỡ, mana

- Phím V không còn là phản đòn. V là "vòng đỡ toàn diện": mở 0,5 giây (`WARD`), hồi 1,6 giây, chặn hết đòn thường và skill; skill tối thượng trúng lúc vòng đang mở chỉ còn 30% sát thương và không khống chế.
- Nút skill chỉ sáng khi đủ MP. MP đầy 100 quá 3 giây (`FULL_HOLD`) sẽ tuột về 40 (`FULL_DROP`).

### Cập nhật 25/11 (lần 8): nhân vật thứ 8

- Thêm Nguyên Cô Đơn (AI Designer): Thánh AI, Đơn Phương Crush, Ngồi Ngủ, Chúa Rớt Miếng, Lạc Tone, Ông Hoàng Tiệc Cưới, Nhiệt Huyết, Yêu Đơn Phương.
- "Ngồi Ngủ": người ra chiêu ngủ 3 giây và không dính đòn (`nap`); đối thủ ngủ 5 giây, bị đánh thì tỉnh.
- `sprites.webp`: 8 hàng nhân vật, hàng đặc biệt, rồi đạo cụ từ y = 1350 (7 hàng × 16 ô). `posters.webp`: 8 poster, CSS `background-size:800%`.

### Cập nhật 25/11 (lần 9): nhân vật thứ 9

- Thêm Thẳng Tính (Fashionista): Giày Móng Ngựa, Ăn Cắp (chôm MP), Giấu Đồ (khoá skill đối thủ 5 giây, trường `mute`), Đi Triển Lãm, Chọc Chửi, Chọc Bạo Hành, Sàn Diễn, Dê Xồm.
- `sprites.webp`: 9 hàng nhân vật, hàng đặc biệt, đạo cụ từ y = 1500 (8 hàng × 16 ô). `posters.webp`: 9 poster, CSS `background-size:900%`.
- Tên dài trên poster ở màn chọn nhân vật tự thu nhỏ chữ.

### Cập nhật 25/11 (lần 10): nhân vật thứ 10

- Thêm Lê Như (The Perfect Woman): Ánh Mắt Sắc Lẹm, Đẹp Không Góc Chết, Pose Dáng Điệu Đà, Quay TikTok, Snap Snap Pose Pose, Vẽ Tranh Sống Ảo, Filter Làm Đẹp, Thật Hoàn Hảo. Đòn thường là chính các dáng pose của nhân vật bay ra (`ic: -6`).
- `sprites.webp`: 10 hàng nhân vật, hàng đặc biệt `SR` (ô 2 = tượng nữ thần của Lê Như), đạo cụ từ y = 1650 (9 hàng × 16 ô). `posters.webp`: 10 poster, CSS `background-size:1000%`.
- Sửa ô mặt bị lệch ở lưới chọn nhân vật; điện thoại trong "Chọc Bạo Hành" to và cao hơn.

### Cập nhật 25/11 (lần 11): nhân vật thứ 11 và 12

- Thêm Thanh Hằng (Art Director · Siêu Mẫu): 10% Pin, Đánh Dập Bờ Vai, Tôm Boy, Nhăm Nhăm, Hút Bụi Liên Hồi, Tình Yêu Đà Lạt, Căn Lề Từng Pixel, Cạo Đầu.
- Thêm Jen Smiler (Copywriter · Người Yêu Nước): Yêu Biển Đảo, Chông Gai Anh Quen Rồi, Quốc Ca, Vũ Điệu Đan Len, Triệu Hồi Concert, Tự Hào Quá, Caption Triệu Like, Diễu Binh.
- `sprites.webp`: 12 hàng nhân vật, hàng đặc biệt `SR`, đạo cụ từ y = 1950 (11 hàng × 16 ô). `posters.webp`: 12 poster, CSS `background-size:1200%`. Lưới chọn nhân vật 4 cột.

### Cập nhật 25/11 (lần 12): nhân vật thứ 13

- Thêm Tuấn Huỳnh (Người Việt Gốc Thái): kính đen, hoodie rộng, quần boxing Thái, găng Muay. Skill: Quăng Xôi Xoài, Muay Thái Thần Công, Vòi Phun Trà Sữa Thái, Gã Săn Cá, Triệu Hồi Voi Thái, Đi Bangkok Liên Tục, Say Hi, Hít Dầu Thái (ultimate). Đòn thường: ném ớt hiểm (F), đấm găng (G).
- `sprites.webp`: 13 hàng nhân vật, hàng đặc biệt `SR`, đạo cụ từ y = 2100 (12 hàng × 16 ô). `posters.webp`: 13 poster, CSS `background-size:1300%`.
- Poster: tên dài tự thu nhỏ chữ, dòng vai trò chỉ hiện danh hiệu. "Diễu Binh": Jen đứng phía trước đoàn.

### Cập nhật 25/11 (lần 13): ba chế độ, phím mới, màn mở đầu và màn chọn nhân vật

- Ba chế độ ở màn mở đầu: **Test nhân vật** (`G.sub = "test"`: MP hồi nhanh, không tuột; đối thủ là bao cát `DUMMY` 300 HP hoặc máy đánh trả), **Tournament** (`G.sub = "tour"`: chọn một nhân vật, đấu 12 nhân vật còn lại theo thứ tự ngẫu nhiên, mỗi trận một hiệp, độ khó tăng đều qua `tourLv(s, n)`; thua thì đấu lại trận đó hoặc làm lại giải), **Đấu đôi** (phòng 2 người như cũ). Bỏ màn chọn LV1/LV2/LV3.
- Phím ra chiêu đổi thành **Q W E / S D**: S đòn nhanh, D đòn nặng, Q nạp MP, W khiên, E vòng đỡ. Mã bên trong vẫn là F G B C V (bảng `LB` đổi sang chữ hiển thị), nên `KEYS` và giao thức đấu đôi không đổi.
- Sửa lỗi: combo có phím nạp hoặc đòn nặng ở giữa (Q›S, Q›Q›Q›S, D›S, D›D›S, E›Q›D›W›S) trước đây không ra được bằng bàn phím vì nhân vật đang bận; giờ phím kế tiếp khớp chuỗi thì huỷ nạp và ra skill.
- Màn mở đầu: poster to gấp đôi; ba nút chế độ nằm một hàng; tạo phòng / nhập mã gọn trong ô Đấu đôi.
- Màn chọn nhân vật: ô mặt lớn (lưới 5 cột), cắt đúng trọn khuôn mặt theo bảng `FACE`; trên điện thoại hai poster nằm trên, lưới nằm dưới.
- Nguyên Cô Đơn: danh hiệu đổi thành "Đang tìm người yêu". Đức Phan: tối thượng là "Cuộc Gọi Tử Thần" (trước là skill đầu "Cuộc Gọi Deadline"); "Meeting Gấp" xuống ô skill đầu, bản nhẹ.
- Kết quả lưu trên máy: Tournament ghi số trận thắng xa nhất và số lần vô địch.

### Cập nhật 25/11 (lần 14): Tournament khó hơn, bảng xếp hạng, bộ skill mới của Khoa Đặng

- **Máy trong Tournament** (`tourLv` + `stepAI`): độ khó tăng nhanh ở nửa đầu (trận 6 ≈ 70% mức tối đa). Máy biết áp sát / lùi ra / nhảy (`roam`), cúi né đòn cao và nhảy qua đòn sát sàn (`dodge`), mở vòng đỡ trước skill Tối thượng (`ward`), đánh dồn 2–3 phát (`burst`), ra đòn sớm khi người chơi choáng hoặc đang nạp (`punish`); skill của máy mạnh dần từ ×0,5 lên ×0,9 (`sk`).
- **Điểm và bảng xếp hạng:** thắng trận thứ N được N × 100 + máu còn lại; đấu lại trận vừa thua thì điểm còn một nửa. Điểm gửi lên `POST /api/agc/scores` (hàm `netlify/functions/agc.mjs`, bảng `agc_scores`, migration `20261125000100`), xem ở `GET /api/agc/leaderboard` và màn "🏆 Xếp hạng" trong game. Mỗi người chơi (mã ngẫu nhiên `agc-pid` lưu trên máy) lấy lượt cao nhất. Không gọi được máy chủ thì game hiện điểm lưu trên máy (`agc-top`).
- **Khoa Đặng** đổi bộ skill: Book Vé 0 Đồng, Bão Cầu Lông, Tắt Đèn (giữ lại cho đủ 8 ô), Cầu Nguyện, Nấu Xói, Đụng Là Hát, Thần Vẽ, tối thượng Bịa Chuyện (drama đánh ghen). Đòn thường: Nói nhiều / Nói to hơn. `sprites.webp` thêm hàng đạo cụ thứ 13 (ô 192–207), cao 3036 px.
- (lần 15) Bảng 8 skill dưới sân không còn bấm được: chỉ hiện tổ hợp phím (chữ lớn) và tên chiêu, ô sáng khi đủ MP. Ra chiêu chỉ bằng tổ hợp Q W E / S D (bàn phím hoặc nút cảm ứng).
- (lần 16) Nhạc nền 16-bit: hai bài tự soạn, phát bằng Web Audio ngay trong `game.js` (`SONGS`, `musTick`), không có file nhạc. "menu" cho các màn ngoài trận, "fight" (nhanh hơn) cho trận đấu. Bật sau lần chạm / bấm phím đầu tiên; nút Âm thanh tắt cả nhạc lẫn tiếng động; tự im khi chuyển tab.

### Cập nhật 25/11 (lần 17): lối chơi kiểu arcade (thanh nộ, hướng + nút, hở sau chiêu, đòn thường cận chiến, vỡ khiên)

Giữ nguyên bộ skill của 13 nhân vật; chỉ đổi luật.

- **Thanh nộ thay MP tự hồi:** nộ không tự tăng. Đánh trúng đòn S +6, đòn D +9, skill +25% sát thương; bị đánh +70% sát thương nhận; đứng nạp Q khoảng +10 mỗi lần. Mỗi hiệp bắt đầu với 25. Luật "đầy 100 quá 3 giây thì tuột về 40" vẫn giữ. Chế độ Test vẫn hồi nhanh.
- **Ra skill bằng hướng + nút** (`KEYS`, `dirIn`, `SEQT = 0,38 s`): ↓ tới S · ↓ lui S · ↓ ↓ D (10) · tới ↓ tới S · lui ↓ lui D (20) · lui tới D · tới lui tới S (35) · ↓ tới ↓ tới E (55). "Tới" tính theo phía đối thủ; bảng skill vẽ mũi tên theo phía người chơi đứng. Giao thức đấu đôi không đổi (vẫn gửi số thứ tự skill).
- **Hở sau chiêu** (`REC`): ra skill xong đứng hình thêm 0,3 / 0,5 / 0,75 / 1 giây theo bậc, áp dụng cho cả máy.
- **Đòn thường cận chiến:** S với tới khoảng 85 px, D khoảng 100 px (`range`); hai nhân vật áp sát được tới 48 px (`GAP`, trước là 100). Máy muốn đánh thường phải chạy vào tầm (`a.want`), đuổi không tới thì thả đồ từ trần; né xong thì phản đòn; ăn 3 đòn thường liền thì thoát đòn.
- **Đỡ không miễn phí:** khiên W chặn hết đòn thường nhưng skill vẫn lọt 20%; mỗi lần đỡ hao sức khiên (`guard`, vạch nhỏ dưới thanh máu: −18 với đòn thường, −34 với skill, hồi 14/giây), hết thì vỡ khiên và choáng 1,2 giây. Vòng đỡ E không hao sức khiên.
- (lần 18) Điện thoại: trong trận khoá cuộn và zoom (viewport `user-scalable=no`, chặn `touchstart/touchmove/touchend`, `gesturestart`, `dblclick`), không bôi đen chữ, không hiện menu giữ-lâu (`user-select`, `-webkit-touch-callout`), giữ màn hình sáng bằng Wake Lock. Nút trong trận dùng pointer event nên vẫn nhận; thanh nút trên cùng và bảng Game Over được chừa ra. Bấm ↑ hai lần liền (dưới 0,32 giây) là nhảy cao gấp đôi (61 → 124 px).
- (lần 19) Ảnh nền màn mở đầu: poster nhóm 13 nhân vật (`wall-p.webp` 1080×1920 cho màn dọc, `wall-l.webp` 1920×1080 cho màn ngang). Ghép từ 13 poster nhân vật có sẵn trên nền văn phòng-đấu-trường vẽ bằng Higgsfield (script `wall.py` trong sandbox Higgsfield). Tải theo cùng cách với các hình khác (`scripts/fetch-agc-assets.mjs`, dự phòng lấy từ kho ảnh). Màn mở đầu thấy rõ ảnh, các màn khác phủ tối 86%, trong trận che hẳn. Dải card nhân vật vẫn chạy.

### Cập nhật 26/11 (lần 20): Boss cuối DEADLINE và nhạc mới

- **Boss cuối DEADLINE** (`CH` mục cuối, `boss: 1`; `NPC` = số nhân vật chọn được, `BOSS` = chỉ số boss): thần chết của deadline, mặt đồng hồ đỏ, lưỡi hái kim giờ. Không hiện ở lưới chọn, dải card, phòng đấu đôi hay trang hướng dẫn; chỉ xuất hiện ở trận 13 của Tournament (`startTour` thêm `BOSS` vào cuối `order`). Vẽ to hơn 20%.
- Thông số `BOSSLV`: 340 máu, đòn thường 12, skill mạnh ngang người chơi, né 50%, mở vòng đỡ 75% trước tối thượng, luôn kết chuỗi đòn thường bằng một skill. Dưới nửa máu thì nổi giận (đánh nhanh gấp rưỡi).
- **Kéo theo một nhân vật ngẫu nhiên** (`G.ally`): đứng sau boss, cứ 6–9 giây (nổi giận thì dày hơn) ra một skill bậc 1–3 của chính nhân vật đó (`doCast(1, si, false, ci)`), không đánh được vào đồng đội.
- 8 skill: Còn 5 Phút, ASAP ASAP, Dời Hạn Cho Mình, Thứ Sáu 5 Giờ Chiều, OT Xuyên Đêm, Chạy Deadline, Mưa Lịch Đỏ, tối thượng HẾT GIỜ (đồng hồ khổng lồ đếm ngược, fx `timeup`).
- `sprites.webp`: 14 hàng nhân vật (hàng 13 là boss), cao 3186 px; hàng đặc biệt và đạo cụ lùi xuống một hàng.
- **Nhạc mới, nhanh hơn:** menu 138 bpm, trận đấu 176 bpm (bass dồn từng nốt móc kép, trống bốn phách), thêm bài riêng cho boss 190 bpm.
- Sửa lỗi: KO xảy ra giữa lúc đang duyệt danh sách đòn làm văng lỗi một khung hình.
- (lần 21) Skill "Framework" của Hiếu Thứ 3 vẽ lại thành "ngôi nhà chiến lược" kiểu slide công ty (thanh Vision, thanh Mission, năm ô sứ mệnh, mái tam giác "Trụ cột chiến lược", sáu trụ) rơi xuống đè đối thủ, bắt đứng gồng làm "trụ thứ 7" (ctrl `house`). Bố cục lấy cảm hứng từ sơ đồ người dùng gửi; chữ trong sơ đồ là chữ đùa tự viết.
- (lần 22) "Nhăm Nhăm" của Thanh Hằng: không còn lao tới cạp sát người. Cái đầu phóng to bay lên cao phía trên đối thủ rồi thả chữ NHĂM rơi xuống đầu. Bỏ nhãn chữ đè lên sơ đồ ở skill Framework của Hiếu.
- (lần 23) Việt Đinh: danh hiệu "CD Đẹp Trai Thứ 3", bộ skill mới: Chém Gió (luồng gió mạnh), Seen Tin Nhắn (ctrl `seen`), Cà Cà Phê (fx `cafe`, cà cái phin lên đầu), Delay Timeline (ctrl `sand`: cát dâng 1,2 giây, giam 1 giây rồi nổ), Book Grab (giữ lại cho đủ 8 ô), Freelance (6 đòn tự tìm), Nhân Bản Vô Cực (fx `nine`: 9 ảo ảnh, một cái bay ra tung hoa hồng), tối thượng Sức Mạnh Đẹp Trai. Bỏ: Thả Bầy Mèo, Nhân Bản, Ảo Ảnh, Big Idea, Brainstorm.
- (lần 24) Danh hiệu: Phương Ngân "Taste Maker", Khoa Đặng "Ông Hoàng Bóng Đêm". Sửa bong bóng tin nhắn của "Seen Tin Nhắn" bị tràn chữ.
- (lần 25) Bốn skill đầu của mọi nhân vật có tầm với giới hạn (`SRANGE = [165, 165, 165, 205]` px tính từ người ra chiêu; sân rộng khoảng 410 px, hai bên xuất phát cách nhau 262 px). Đòn bay tự tan khi hết tầm, đòn không bay thì trượt nếu đối thủ đứng ngoài tầm, hiện "HỤT TẦM". Bốn skill sau vẫn đánh toàn sân. Máy và đồng đội của boss chỉ ra các skill này khi đang trong tầm.
- (lần 26) Sửa hình của bốn skill tầm ngắn khi đánh hụt: hiệu ứng của đòn không bay (lên gối, rơi đồ, kính lúp, ánh mắt, thiên thần…) giờ chỉ vươn tới điểm hết tầm (`TX` bị kẹp theo `a.rng`), không còn diễn ngay trên người đối thủ đứng xa. Lúc vận chiêu có vạch tầm với nhấp nháy trên sàn; hụt thì chữ "HỤT TẦM" và bụi hiện ở điểm hết tầm, chỉ một lần cho cả chuỗi đòn. Đòn nhiều nhịp (lên gối 4 lần) không còn hụt giữa chừng vì đối thủ bị đẩy lùi.

### Cập nhật 26/11 (lần 27): Final Act cho chiêu Tối thượng

- Ra chiêu Tối thượng (bậc 4) của bất kỳ nhân vật nào, kể cả máy và boss, sẽ chiếu màn dạo đầu `G.cut` (`startCut`, `stepCut`, `drawCut`) dài 2,75 giây, cả trận đứng hình: nền tối và tia tốc độ theo màu nhân vật, dải chéo zoom dần vào gương mặt người ra chiêu (cắt từ `posters.webp` theo bảng `PFACE`; boss không có poster nên phóng to mặt từ sprite), viền phim đen với nhãn "★ FINAL ACT ★", ba dòng kể chuyện riêng của từng nhân vật chạy chữ kiểu đánh máy (bảng `STORY`), tên chiêu đập vào màn hình, chớp trắng. Sau đó mới tới hiệu ứng kết liễu sẵn có; đòn trúng thì khựng hình một nhịp và hiện "FINAL ACT!". Bấm nút bất kỳ để bỏ qua.
- Thêm nhân vật mới thì thêm một mục vào `STORY` (theo `id`) và một cặp số vào `PFACE`.
- (lần 28) Final Act dùng tranh vẽ riêng: mỗi nhân vật (13 người + boss) có ba khung truyện 16:9 vẽ bằng Higgsfield theo đúng ba dòng trong `STORY`, lấy poster của từng người làm ảnh tham chiếu để giữ mặt và trang phục (boss vẽ theo mô tả). 42 khung ghép thành `story.webp` (1536×4032, mỗi hàng 3 ô 512×288, hàng = số thứ tự nhân vật; script `story.py` và các file `st/<ci>_<k>.png` trong sandbox Higgsfield). `drawCutFrames` chiếu lần lượt ba khung phủ kín màn hình (mỗi khung 0,95 giây, zoom dần, chớp trắng giữa các khung, chữ kể chuyện ở dưới), khung thứ ba là lúc tên chiêu đập vào. Ảnh chưa tải xong thì tự dùng kiểu cũ (zoom poster). Tải theo `scripts/fetch-agc-assets.mjs`, dự phòng lấy từ kho ảnh.
- (lần 29) Lồng tiếng Final Act, bản thử cho Đức Phan: ba câu thoại đọc bằng giọng AI của Higgsfield (model `seed_audio`, giọng có sẵn "Callum") và một tiếng động kết (model `mirelo_text_to_audio`), ghép thành `vox.mp3` (script `vox.py` trong sandbox Higgsfield: cắt khoảng lặng, chuẩn hoá âm lượng, nối file). Bảng `VOX[ci] = [mốc bắt đầu, dài câu 1, câu 2, câu 3, dài tiếng động]`. Nhân vật có trong `VOX` thì mỗi khung truyện kéo dài đúng bằng câu thoại, nhạc nền hạ xuống trong lúc đọc, bỏ qua thì tắt tiếng; nhân vật chưa có thì giữ nhịp cũ và tiếng bíp. Tắt "Âm thanh" thì không đọc.
- (lần 30) Lồng tiếng Final Act cho cả 13 nhân vật và boss. Mỗi người một giọng AI có sẵn của Higgsfield, nam cho nam, nữ cho nữ, không ai trùng ai: Đức Callum, Việt Arthur, Nhân Holden, Hiếu John, Ngân Brielle, Khoa Cillian, Bao Grady, Nguyên Benji, Thẳng Archie, Như Naomi, Hằng Emily, Jen Ainsley, Tuấn Fraser, Deadline Onyx. Mỗi người có thêm một tiếng động kết riêng theo chiêu. Tất cả nằm trong một file `vox.mp3` (108 giây, 860 KB), mốc thời gian ở bảng `VOX`. Nguồn và script (`mkvo.py`, `vox.py`) ở sandbox Higgsfield, thư mục `agc/vo`. Đây là giọng mẫu của dịch vụ, không phải giọng thật của đồng nghiệp.
- (lần 31) Thêm hai nhân vật không phải người: **Tủ Đông Sanaky** (`tudong`) và **Trứng Vịt Lộn** (`vitlon`), chèn trước boss nên boss thành `CH[15]`. Tủ đông lấy skill từ tính năng thật của dòng tủ: đông lạnh 360 độ, ba chế độ (làm mát, đông mềm, đông cứng), Smart Inverter, dàn lạnh đồng, khoá an toàn, bốn bánh xe, van xả đá, đông sâu −18°C. Hình tủ là tủ đông trắng hai nắp chung chung, không vẽ logo hãng. Trứng vịt lộn: Phun Muối Tiêu, Hột Vịt Dữa, Xả Xui, Rau Răm Quấn, Lộn Xui Lộn Ngược, Bắp Xào, Trứng Cút Lộn Xào Me, chiêu cuối Thiên Nga Trăm Trứng. Thêm ctrl `coil`, `ice`, `vine`, `upside` và fx `blizzard`, `swan`. Atlas `sprites.webp` giờ 2280×3630 (15 hàng nhân vật + boss + hàng đặc biệt, 15 hàng đạo cụ từ y = 2550, icon 208–239), `posters.webp` 15 poster (CSS `background-size:1500%`), `story.webp` 16 hàng, `vox.mp3` 16 đoạn (tủ đông giọng Knox, trứng giọng Dylan).
- (lần 32) Chỉ số riêng từng nhân vật (`STATS` trong `game.js`, theo `id`): `[tốc độ, sức mạnh, máu, năng lượng]`, thang 1–5, mỗi người tổng 12 điểm, nấc 3 là chuẩn cũ. `stK(ci, j)` trả hệ số nhân, `SK(i, j)` là hệ số của đấu thủ `i`. Áp vào trận: tốc độ đi (125 px/s ±10% mỗi nấc, cả máy), sát thương đòn thường và skill (±10% mỗi nấc, cả máy và đồng đội của boss), máu tối đa (100 ±10 mỗi nấc; máy nhân theo tỉ lệ, bao cát giữ 300), nộ đầu hiệp (25 ±5 mỗi nấc) và tốc độ lên nộ (±15% mỗi nấc). Boss không có chỉ số. Màn chọn nhân vật hiện 4 thanh 5 nấc trên poster của mỗi bên (`.post .st`) và dòng số thật dưới `#pickInfo`; trang Hướng dẫn có mục "Chỉ số nhân vật". Thưởng nộ đòn D giờ nhận theo `a.range >= 80` thay vì theo sát thương.
- (lần 33) Bảng chỉ số ở màn chọn nhân vật dời xuống dưới poster, nằm trên dải tên (`.post .st`, poster thu ngắn bằng `.post u{bottom:120px}`), không còn che mặt nhân vật. Trên điện thoại khung poster cao hơn (`min(76vw,310px)`).
- (lần 34) Thêm hai lá bài mặc đồ thời trang: **Lá Q Cơ** (`laq`, Nữ Hoàng Lên Đồ) và **Lá K Bích** (`lak`, Ông Vua Drip), chèn trước boss nên boss thành `CH[17]`. Skill chơi chữ từ các trò bài. Q: Đánh Đôi, Sảnh Son Môi, Thay Đồ, Úp Bài, Chặt Heo, Sảnh Rồng, Cháy Bài, Tứ Quý Bà. K: Xì Dách, Tố Hết, Fit Check, Thúi Heo, Cháy Túi, Cù Lũ, Mưa Kim Cương, Thùng Phá Sảnh. Thêm ctrl `card`, fx `tuquy`, `flush`, icon 240–271. Atlas `sprites.webp` 2280×4074 (đạo cụ từ y = 2850, 17 hàng), `posters.webp` 17 poster (`background-size:1700%`), `story.webp` 18 hàng, `vox.mp3` 18 đoạn (Q giọng Elodie, K giọng Desmond). Ô mặt ở lưới chọn của nhân vật không phải người lấy theo `FBOX[ci] = [tâm x, mép trên, cạnh ô]`.

## /XmasSongTree/ – hát để mọc cây thông 16-bit

Một file duy nhất `public/XmasSongTree/index.html`, không có máy chủ, không lưu gì: âm thanh chỉ xử lý trong trình duyệt.

- **Luồng:** bấm thu (micro, 2–20 giây) → `MediaRecorder` → `decodeAudioData` → `analyze()` → `makeTree()` → `scene(t)` phát lại cảnh giọng hát xây cây → "Lưu video" quay chính khung vẽ 720×1280 (`canvas.captureStream(30)`) cùng tiếng hát bằng `MediaRecorder` (ưu tiên mp4/H.264, không có thì webm), theo thời gian thật.
- **`analyze(samples, sr)`:** hạ mẫu về khoảng 12 kHz, đo cao độ từng khung 20 ms bằng hàm sai khác chuẩn hoá kiểu YIN, tách nốt (lệch quá 0,8 cung, ngắt tiếng, hoặc hụt hơi rồi lên lại), tính: nốt chủ `pc`, tông trung vị `med`, quãng `range`, nhịp `tempo` (nốt/giây), độ ngắt `gap`, độ sáng `bright`, độ rung `vib`, độ mạnh nhẹ `dyn`, hướng giai điệu `up/dn`, bước nhảy `leap`, `seed` băm từ chuỗi nốt. Không bắt được cao độ thì dựng "nốt giả" theo cụm âm lượng và độ sáng.
- **`makeTree(F)`:** nốt chủ → 1 trong 12 màu lá; tông → cây rộng hay thon; quãng → chiều cao; mỗi nốt là một lớp cành (nốt cao cành dài, nốt lâu lớp dày, nốt đầu ở gốc); nhịp, quãng, độ ngắt, độ sáng → 1 trong 6 loài (Tầng, Kim, Xoắn, Nốt Nhạc, Bụi, Pha Lê), kiểu đồ trang trí, tốc độ nháy đèn; độ sáng và mạnh nhẹ → 1 trong 5 bầu trời và tuyết phủ; nốt cao nhất → 1 trong 5 kiểu đỉnh cây; độ rung → cành uốn.
- **`scene(t)`** không giữ trạng thái (cùng `t` cùng hình): 1,2 giây mở đầu, rồi cây mọc từng hàng điểm ảnh đúng lúc nốt vang lên (hạt sáng bay từ dải cao độ lên hàng đó), rồi 5,5 giây kết (đỉnh cây rơi xuống, đèn, quà, tuyết, tên và thông số).
- Thử tự động: `window.__xst.fromSamples(Float32Array, sampleRate)` nạp thẳng mẫu âm thanh, `seek(t)` nhảy tới thời điểm t.
- `netlify.toml`: `Permissions-Policy` thêm `microphone=(self)`.
- (XmasSongTree lần 2) **Nhạc phối theo giọng:** `musicPlan(F)` dò giọng trưởng khớp nhất với các nốt đã hát, dò nhịp từ khoảng cách giữa các nốt, chọn hợp âm I/IV/V/vi cho từng ô nhịp; `scheduleMusic()` phát chuông lấp lánh đúng lúc và đúng cao độ từng nốt hát (kéo về ngũ cung của tông), hợp âm rải, bass, chuông xe tuần lộc, đoạn mở và đoạn kết. Trộn với giọng (giọng được đưa về cùng mức to) qua bộ nén, đi cả ra loa lẫn video; nút "Nhạc: bật/tắt". Trang không nhận dạng lời hát. **Cây xoay 3D:** vỏ cây là vòng `RC = 72` ô mỗi hàng (`T.ring`), `paintTree(T, n, th)` vẽ lại mỗi khung hình với vòng trượt theo góc `th = t * SPIN` còn ánh sáng đứng yên; đồ trang trí và dây đèn có góc `phi` quanh thân, khuất khi ra sau. **Hiệu ứng** (`fxStars`): chùm sao nổ theo từng nốt, bụi sao xoắn quanh ngọn đang mọc, sao băng, sao lớn nhấp nháy và nốt nhạc bay ở màn kết, người tuyết nhún theo nhịp.
- (XmasSongTree lần 3) **Máy quay điện ảnh** trong `scene(t)`: cảnh (trời, cây, sao, quà) vẽ qua một phép biến đổi `cam = {z, fx, fy, cx, cy}`; lớp phủ (tuyết, dải cao độ, chữ, hai dải đen kiểu phim) vẽ sau, không chịu máy quay. Ba vị trí: A toàn cảnh lúc mở, B cận cảnh bám theo ngọn đang mọc (ngọn được làm mượt, độ phóng tự tăng khi tán hẹp lại), C lùi ra xa sau khi cây đủ. `spinAt()` cho góc quay nhanh lúc mọc (2,1 rad/giây) rồi chậm dần; nền trời trượt ngang theo góc quay (`drawSky(..., pan)`). **Chữ màn kết** đổi từ thông số sang bài thơ 4 dòng `poemOf(F, top)`: mỗi dòng chọn theo một nét của giọng (tông, hướng giai điệu, nhịp/độ rung/quãng lặng, kiểu đỉnh cây). Phần mô tả dưới trang cũng chỉ còn bài thơ.
- (XmasSongTree lần 4) **Sửa lỗi mất tiếng và treo ở 100% khi lưu video:** từ lần 2, một chú thích `//` chèn giữa dòng trong `play()` đã vô tình vô hiệu các lệnh nối dây âm thanh, nên phát lại không có tiếng và bộ quay video (không nhận được tiếng) không ghi ra gì. Đã đổi sang `/* */`. `exportVideo()` giờ có thêm: một dao động cực nhỏ chạy suốt vào đường thu để bộ quay luôn có tín hiệu, không chờ sự kiện "đã dừng" quá 5 giây, tự quay lại bản không tiếng nếu bản có tiếng rỗng, và báo lỗi rõ thay vì đứng im. **Cây mọc theo dải xoắn 3D:** `paintTree(T, G, th)` vẽ khối nón nhìn hơi từ trên xuống (`TILT`, mỗi tầng là một vành cong), các ô hiện dần theo một dải xoắn quanh thân (`pitch` hàng mỗi vòng, đầu dải là `G = growAt()`), mép dải là dây đèn mang màu từng nốt, hai vòng liền nhau hai sắc lá. Góc nhìn `th` gắn với đầu dải nên máy quay đi một vòng quanh cây cho mỗi vòng xoắn. **Màn mở:** một cây mẫu (giai điệu do máy tạo, `makeDemo()`) tự mọc lặp lại sau lời mời "Giáng Sinh này, gửi một giọng hát thay cho lời chúc"; nút chính đổi thành "Gửi giọng hát của tôi" và có 3 bước hướng dẫn.

## /NhauOnline/ – quán nhậu online "Đầu Đường Xó Chợ"

Quán lề đường phong cách sang: mỗi người vào chọn tên, một trong 12 gương mặt, chọn ghế ở bàn 12 chỗ, kêu món, chạm thật nhanh vào dĩa để ăn, xem hoá đơn và tổng bill, bấm "Dzô!", cuối buổi "Tính tiền" bốc thăm một người bao. Tiền, bia và mồi đều là ảo.

- **File:** `public/NhauOnline/index.html` (toàn bộ giao diện), `netlify/functions/nhau.mjs` (máy chủ), `netlify/database/migrations/20261208000100_create_nhau.sql` (3 bảng `nhau_seats`, `nhau_dishes`, `nhau_rooms`).
- **Máy chủ:** một địa chỉ `POST /api/nhau` với `{ room, pid, act }`, `act` là `sync` (báo còn ngồi + gửi số miếng vừa ăn), `sit`, `leave`, `order`, `cheer`, `pay`. Lời gọi nào cũng trả về trạng thái mới nhất của bàn. Thực đơn, giá, số miếng do máy chủ giữ (`MENU`). Ghế tự trống sau 40 giây không có tín hiệu. Tối đa 8 món chưa ăn hết cùng lúc, 60 món một bill. Chỉ tính tiền khi đã ăn sạch.
- **Máy khách:** gọi `sync` mỗi 2 giây (bàn không đổi gì 30 giây thì 4 giây, tab ẩn thì ngừng). Ăn thì trừ ngay trên máy, số miếng dồn lại gửi ở lần `sync` kế. Mất ghế vì khoá máy thì tự ngồi lại nếu ghế còn trống.
- **Bàn:** mặc định mọi người vào chung bàn `chinh`; `?ban=mã` (chữ thường và số, tối đa 12 ký tự) là bàn riêng, có nút "Mở một bàn riêng" và "Mời bạn".
- **Hình (Higgsfield):** `bg.webp` nền quán có khung neon trống (chữ bảng hiệu là chữ HTML đặt đè lên), `chars.webp` 12 gương mặt lưới 4×3, `food.webp` 16 món lưới 4×4 theo đúng thứ tự `MENU`. Ba file chưa nằm trong repo: `scripts/fetch-agc-assets.mjs` tải về lúc build, thiếu thì trang lấy thẳng từ kho Higgsfield.
- Không có đăng nhập: "người chơi" là một trình duyệt (`nhau-pid`). Ai có link đều vào được bàn.
- Thử máy chủ trên máy: nạp file migration vào Postgres (pglite) rồi gọi `handle(req, sql)`.

## /vmlXmas/ – Sing Your Xmas Tree (VML Việt Nam, Giáng Sinh 2026)

Làm theo brief "Sing Your Xmas Tree" bản 1.0 (15/12/2026). Smart TV ở văn phòng mở màn TV; đồng nghiệp quét QR, nhập tên, hát hoặc nói tối đa 6 giây trên điện thoại; giọng biến thành một cây thông phát sáng 3D, lưu vào database, hiện trên TV trong màn giới thiệu riêng rồi nhập vào hàng cây trôi từ trái sang phải.

- **Hai đường dẫn:** TV `https://vmltestlab.netlify.app/vmlXmas/` (cũng mở được bằng `/vmlXmas/tv/`), điện thoại `https://vmltestlab.netlify.app/vmlXmas/sing/`, xem lại một cây `/vmlXmas/sing/?tree=ID`. Màn TV thêm `?q=0|1|2` để ép mức chất lượng, `?calm=1` để giảm chuyển động.
- **Chọn công nghệ:** không build, không framework. Màn TV viết bằng JavaScript ES5 (không `fetch`, `Promise`, `let/const`, hàm mũi tên), gọi máy chủ bằng `XMLHttpRequest`, vẽ bằng **Canvas 2D tự chiếu hình 3D** (không cần WebGL) vì trình duyệt Smart TV không phải Chrome hay Safari. `js/core.js` (ES5) dùng chung cho TV và điện thoại. Kiểm tra cú pháp ES5 bằng `acorn` (`ecmaVersion: 5`).
- **File:** `public/vmlXmas/index.html` (TV), `public/vmlXmas/sing/index.html` (điện thoại), `public/vmlXmas/js/core.js` (cấu hình, 12 bảng màu, 8 họ cây, `mapFeatures` đặc trưng giọng → công thức cây, `build` dựng hình 3D theo hạt giống, `draw` vẽ cây xoay, `cleanName`), `public/vmlXmas/js/qrcode.js` (thư viện QR của Kazuhiko Arase, MIT), `netlify/functions/xmas.mjs` (API + 64 lời chúc), `netlify/database/migrations/20261215000100_create_xmas_trees.sql` (bảng `xmas_trees`).
- **API:** `GET /api/xmas/event`, `GET /api/xmas/forest` (80 cây mới nhất + tổng + watermark), `GET /api/xmas/forest?after=SEQ` (cây sau con trỏ, có `nextCursor`, `hasMore`), `GET /api/xmas/forest?before=SEQ` (cây cũ hơn), `GET /api/xmas/tree?id=ID`, `POST /api/xmas/trees` `{ name, recipe, idem }`. Máy chủ kiểm recipe theo đúng khuôn (bỏ trường lạ, chặn giá trị ngoài khoảng), chọn lời chúc, cấp `seq`; cặp `(event_id, idem)` là duy nhất nên gửi lại cùng khoá trả đúng cây cũ. Không lưu âm thanh.
- **Điện thoại:** thu bằng `getUserMedia` + `AnalyserNode` (2048 mẫu, 50 ms/khung, đọc `sampleRate` thật): độ to, cao độ (YIN, chỉ giữ khung tin cậy), độ sáng phổ, độ đổi phổ, nhịp bật âm, đường bao 12 ô. Im lặng hoặc quá nhỏ thì mời thu lại. Không bắt được cao độ (giọng nói) vẫn ra cây. Gửi hỏng thì giữ công thức + khoá lượt trong máy, có nút "Gửi lại cây". Ảnh kỷ niệm PNG 1440×2560 dựng lại từ đúng công thức.
- **TV:** ảnh chụp lúc mở là bộ sưu tập (không diễn lại); cây mới sau con trỏ vào hàng đợi theo `seq`, mỗi cây giới thiệu một lần mỗi phiên (`sessionStorage`), con trỏ lưu `localStorage` để tải lại trang lấy bù tối đa 40 cây. Màn giới thiệu ~9 giây (6,5 giây khi đông người chờ) rồi chèn cây vào ô giữa hàng. Ít hơn 6 cây thật thì xen cây "Mẫu". Tự hạ chất lượng khi khung hình chậm, vẽ nội bộ tối đa 1920 điểm ảnh cạnh dài. Điều khiển bằng chuột, cảm ứng hoặc remote (mũi tên + OK, nút Back): dừng/chạy hàng cây, bật/tắt nhạc (hộp nhạc tự tổng hợp), cây tiếp, bộ sưu tập (chiếu lại thủ công), toàn màn hình, phóng QR.
- **Logo VML:** brief yêu cầu dùng đúng hai ảnh logo do chủ dự án cung cấp, nhưng hai ảnh đó chưa được gửi. Đặt `vml-wordmark.png` và `vml-symbol.png` vào `public/vmlXmas/assets/` (xem `assets/README.txt`); khi chưa có, chỗ logo để trống và tuyết chỉ là hạt chấm.
- **Thử trên máy:** nạp migration vào Postgres (pglite) rồi gọi `handle(req, sql)`; micro giả bằng Chrome `--use-fake-device-for-media-stream --use-file-for-fake-audio-capture=file.wav`.
- (vmlXmas lần 2) Màn TV bớt chữ: bỏ dòng "GIÁNG SINH 2026" dưới tiêu đề, dòng phụ dưới bộ đếm, chữ "Quét để góp giọng" và "cây số" trong hàng cây (vẫn giữ ở màn giới thiệu cây mới). Lời chúc trong hàng chỉ hiện ở cây gần giữa màn hình, mờ dần khi cây trôi đi. Mã QR chuyển sang góc dưới trái (`left: 1.2vw`), nhỏ đi 20%; nút "Phóng to mã" chỉ hiện cùng các nút điều khiển khi có thao tác.

## /NhaThoNoel/ – album "Thánh Đường Mùa Noel" (18/12/2026)

Trang kiểu báo in, chỉ ảnh mùa Noel 2026 (báo chí và ảnh người dùng Google Maps), lọc theo quận (địa giới cũ). Nhà thờ chưa có ảnh 2026 nằm trong `PENDING`.

- Ảnh không lưu trên site. Mỗi ảnh lấy thẳng từ link gốc của báo hoặc Wikimedia Commons, có tên báo, ngày và link bài gốc.
- Ảnh được thu nhỏ qua `images.weserv.nl` cho nhẹ; nếu proxy lỗi thì trang tự dùng link gốc.
- Dữ liệu ở `public/NhaThoNoel/data.js`: `SOURCES` (bài báo) và `CHURCHES` (mỗi ảnh là `[linkẢnh, chúThích, sốNguồn]`, `season` = năm của ảnh, 0 = ảnh kiến trúc).
- Thêm nhà thờ hoặc ảnh mới: chỉ sửa `data.js`, bố cục tự xếp lại.
