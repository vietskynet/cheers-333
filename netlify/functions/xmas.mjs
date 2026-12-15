// /vmlXmas/ – Sing Your Xmas Tree: lưu và phát cây cho TV.
//   GET  /api/xmas/event                       cấu hình công khai của sự kiện
//   GET  /api/xmas/forest                      ảnh chụp: 80 cây mới nhất + tổng số + watermark (seq lớn nhất)
//   GET  /api/xmas/forest?after=SEQ            cây mới sau con trỏ (tăng dần), có nextCursor và hasMore
//   GET  /api/xmas/forest?before=SEQ           cây cũ hơn (cho bộ sưu tập)
//   GET  /api/xmas/tree?id=PUBLIC_ID           xem lại một cây
//   POST /api/xmas/trees  { name, recipe, idem }   lưu một cây. Gửi lại cùng idem thì trả đúng cây cũ.
// Máy chủ chọn lời chúc từ danh sách đã biên tập và kiểm tra recipe theo đúng khuôn: không nhận trường lạ.
import { getDatabase } from "@netlify/database";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
export const EVENT = "vml-xmas-2026", MAX_TREES = 3000, PAGE = 80;
const FAMILIES = ["snowpine", "galaxy", "crystal", "firework", "starfall", "aurora", "bell", "orbit"];
const PALETTES = ["amber", "ruby", "coral", "peach", "plum", "amethyst", "lilac", "emerald", "sea-jade", "moonlight", "indigo-silver", "ice"];
const GARLANDS = ["none", "single-spiral", "double-spiral", "swag", "drape"], ORNAMENTS = ["bauble", "crystal", "star", "bell", "bow", "lantern"], TOPPERS = ["star", "burst", "snowflake", "spire"];

export const WISHES = [
  "Chúc da bạn căng bóng, còn công việc bớt căng.",
  "Mong lương về sớm hơn dự tính, muộn phiền về nhầm nhà.",
  "Chúc bạn tan làm khi trời còn nắng, về nhà khi cơm còn nóng.",
  "Mong Noel này, má hồng vì lạnh, lòng ấm vì thương.",
  "Mong những lần sửa cuối của bạn thật sự là lần cuối.",
  "Chúc tóc bạn vào nếp, mọi chuyện cũng thế.",
  "Chúc mọi cuộc họp cuối năm đều ngắn hơn một bài hát Giáng sinh.",
  "Mong bạn có một mùa bình an, đến giấc mơ cũng được nghỉ.",
  "Chúc bạn mở hộp thư ra chỉ thấy hai chữ “Duyệt rồi!”.",
  "Mong có người nhớ bạn thích ăn gì và tiện đường mang tới.",
  "Chúc bạn nhận quà mỏi tay, cười đến mỏi má.",
  "Mong những gì bạn gieo cả năm sẽ nở hoa đúng mùa này.",
  "Chúc bạn đi đâu cũng gặp đèn xanh, về đâu cũng gặp người thương.",
  "Mong những ngày bận rộn nhất vẫn có chỗ cho một cái ôm.",
  "Chúc bạn được khen nhiều đến mức phải tập cách nhận lời khen.",
  "Mong mùa này có thật nhiều người nói “Để đó, mình làm cho”.",
  "Chúc bạn xinh cả lúc chụp lén, vui cả sáng thứ Hai.",
  "Mong mỗi ngày về nhà, bạn đều có chuyện vui để kể.",
  "Chúc bạn mở mắt thấy nắng, mở cửa thấy quà, mở lòng thấy thương.",
  "Mong bạn nhận lại thật nhiều yêu thương đã cho đi.",
  "Chúc deadline của bạn biết điều, tự lùi lại nhường chỗ cho tiệc tùng.",
  "Mong ly cà phê sáng nào cũng đúng vị, ngày nào cũng đúng ý.",
  "Chúc bạn ngủ một giấc thật sâu, sáng ra thấy việc khó đã tự dễ.",
  "Mong bài thuyết trình nào của bạn cũng kết thúc bằng tiếng vỗ tay.",
  "Chúc bạn có một kỳ nghỉ mà điện thoại cũng biết im lặng.",
  "Mong ý tưởng đến với bạn nhanh như người giao hàng mùa sale.",
  "Chúc brief nào tới tay bạn cũng rõ ràng như trời sau mưa.",
  "Mong bạn luôn có người rủ đi ăn đúng lúc bụng vừa kêu.",
  "Chúc nụ cười của bạn sáng hơn mọi dây đèn trong văn phòng.",
  "Mong năm mới, điều bạn chờ sẽ đến trước cả khi bạn kịp sốt ruột.",
  "Chúc bạn gặp toàn người dễ thương, kể cả trong thang máy giờ cao điểm.",
  "Mong chiếc ghế của bạn luôn êm, còn những cuộc trò chuyện thì luôn ấm.",
  "Chúc file của bạn lưu kịp lúc, máy không treo, lòng không rối.",
  "Mong bạn được về quê sớm một ngày và ở lại lâu thêm một bữa cơm.",
  "Chúc bạn hát sai nhịp vẫn có người hát theo.",
  "Mong mỗi sáng thức dậy, bạn đều thấy mình có thêm một lý do để vui.",
  "Chúc bạn mặc gì cũng hợp, nói gì cũng có người gật đầu.",
  "Mong những điều bạn lo hoá ra chỉ là chuyện nhỏ như hạt tuyết.",
  "Chúc bạn có đủ bình tĩnh cho ngày bận và đủ bánh ngọt cho ngày vui.",
  "Mong mùa này, tin nhắn đến với bạn toàn là tin vui.",
  "Chúc khách hàng của bạn dễ tính như ông già Noel.",
  "Mong bạn luôn tìm thấy chỗ đậu xe ngay lần vòng đầu tiên.",
  "Chúc bạn cười nhiều tới mức quên mất mình từng mệt.",
  "Mong những người bạn thương đều khoẻ, đều vui, đều ở gần.",
  "Chúc bạn một năm mới mà kế hoạch nào cũng chạy đúng như bản vẽ.",
  "Mong bạn có thật nhiều buổi tối không phải mở laptop.",
  "Chúc bạn gói quà khéo như cách bạn gói ghém mọi việc cả năm qua.",
  "Mong may mắn tìm bạn nhanh hơn cả email nhắc việc.",
  "Chúc bạn sáng nào cũng kịp ăn sáng, tối nào cũng kịp ngắm trăng.",
  "Mong lời khen dành cho bạn được nói ra, không chỉ được nghĩ trong đầu.",
  "Chúc bạn có một mùa Noel thơm mùi quế, ấm mùi nhà.",
  "Mong những việc bạn làm thầm lặng đều được ai đó nhìn thấy.",
  "Chúc bạn luôn đủ pin, điện thoại lẫn tinh thần.",
  "Mong bạn gặp lại một người bạn cũ và thấy như chưa từng xa.",
  "Chúc ước mơ của bạn lớn nhanh như cây thông vừa mọc trên màn hình.",
  "Mong năm tới, bạn chỉ phải chọn giữa điều tốt và điều tốt hơn.",
  "Chúc bạn có ai đó pha sẵn một ly ấm vào đúng ngày trời trở gió.",
  "Mong feedback đến với bạn nhẹ như tuyết và rõ như ban ngày.",
  "Chúc bạn tự tin như ngôi sao trên đỉnh cây: đứng đâu cũng sáng.",
  "Mong bạn có thêm một sở thích mới và đủ thời gian để mê nó.",
  "Chúc bạn tiêu tiền vui vẻ, tiết kiệm nhẹ nhàng, ngủ ngon đều đặn.",
  "Mong mọi chuyến đi của bạn đều đúng giờ và có chỗ ngồi cạnh cửa sổ.",
  "Chúc tiếng cười của bạn vang xa hơn tiếng chuông báo thức.",
  "Mong bạn luôn có một bàn tay để nắm lúc pháo hoa lên."
];

const num = (v, lo, hi) => typeof v === "number" && isFinite(v) && v >= lo && v <= hi;
const int = (v, lo, hi) => num(v, lo, hi) && Math.floor(v) === v;
// kiểm tra recipe và dựng lại một bản sạch: chỉ giữ đúng các trường đã định nghĩa, đúng kiểu, đúng khoảng
export function cleanRecipe(r) {
  if (!r || typeof r !== "object") return null;
  const g = r.garland || {}, o = r.ornaments || {}, l = r.lights || {}, e = r.layerEnvelope;
  const ok = r.recipeVersion === "voice-map-v1" && r.geometryVersion === "tree-geometry-v1" && int(r.seed, 0, 4294967295) && FAMILIES.includes(r.family)
    && num(r.height, 0.65, 1.15) && num(r.baseRadius, 0.18, 0.46) && num(r.taper, 0.8, 1.5) && int(r.layers, 4, 11) && num(r.twist, 0, 1) && num(r.lean, -0.04, 0.04) && PALETTES.includes(r.paletteId)
    && GARLANDS.includes(g.style) && int(g.turns, 2, 6) && num(g.drape, 0, 1)
    && Array.isArray(o.types) && o.types.length === 2 && o.types.every(t => ORNAMENTS.includes(t)) && int(o.count, 20, 70) && num(o.size, 0.5, 1) && num(o.cordLength, 0.01, 0.08)
    && num(l.density, 0, 1) && num(l.twinkleRate, 0.15, 0.9) && (l.accent === "light" || l.accent === "accent") && TOPPERS.includes(r.topper)
    && Array.isArray(e) && e.length === r.layers && e.every(v => num(v, 0, 1));
  if (!ok) return null;
  return { recipeVersion: r.recipeVersion, geometryVersion: r.geometryVersion, seed: r.seed, family: r.family, height: r.height, baseRadius: r.baseRadius, taper: r.taper, layers: r.layers, twist: r.twist, lean: r.lean, paletteId: r.paletteId,
    garland: { style: g.style, turns: g.turns, drape: g.drape }, ornaments: { types: [o.types[0], o.types[1]], count: o.count, size: o.size, cordLength: o.cordLength },
    lights: { density: l.density, twinkleRate: l.twinkleRate, accent: l.accent }, topper: r.topper, layerEnvelope: e.slice() };
}
// tên: Unicode NFC, bỏ ký tự điều khiển và khoảng trắng thừa, 1–24 ký tự người dùng nhìn thấy
export function cleanName(s) {
  s = String(s ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  const parts = typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter("vi", { granularity: "grapheme" }).segment(s)].map(x => x.segment) : [...s];
  return parts.slice(0, 24).join("").trim();
}
const row = t => ({ id: t.id, sequence: Number(t.seq), displayName: t.name, recipe: JSON.parse(t.recipe), wishId: t.wish_id, wishText: t.wish_text, createdAt: t.created_at });
const newId = () => { let s = ""; const a = "abcdefghijkmnpqrstuvwxyz23456789"; for (const b of crypto.getRandomValues(new Uint8Array(10))) s += a[b % a.length]; return s; };

export async function handle(req, sql) {
  const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "");
  if (req.method === "GET" && path.endsWith("/event")) return json({ ok: true, eventId: EVENT, title: "Sing Your Xmas Tree", recordSeconds: 6, wishes: WISHES.length });
  if (req.method === "GET" && path.endsWith("/tree")) {
    const t = (await sql`SELECT * FROM xmas_trees WHERE id = ${String(url.searchParams.get("id") || "").slice(0, 40)} AND event_id = ${EVENT} AND NOT hidden`)[0];
    return t ? json({ ok: true, tree: row(t) }) : json({ ok: false, error: "Không tìm thấy cây này." }, 404);
  }
  if (req.method === "GET" && path.endsWith("/forest")) {
    const after = url.searchParams.get("after"), before = url.searchParams.get("before");
    const meta = (await sql`SELECT count(*) AS total, COALESCE(max(seq), 0) AS wm FROM xmas_trees WHERE event_id = ${EVENT} AND NOT hidden`)[0], total = Number(meta.total), watermark = Number(meta.wm);
    let rows;
    if (after !== null) rows = await sql`SELECT * FROM xmas_trees WHERE event_id = ${EVENT} AND NOT hidden AND seq > ${Math.max(0, Math.floor(Number(after)) || 0)} ORDER BY seq ASC LIMIT ${PAGE + 1}`;
    else if (before !== null) rows = (await sql`SELECT * FROM xmas_trees WHERE event_id = ${EVENT} AND NOT hidden AND seq < ${Math.max(0, Math.floor(Number(before)) || 0)} ORDER BY seq DESC LIMIT ${PAGE + 1}`);
    else rows = (await sql`SELECT * FROM xmas_trees WHERE event_id = ${EVENT} AND NOT hidden ORDER BY seq DESC LIMIT ${PAGE + 1}`);
    const hasMore = rows.length > PAGE; rows = rows.slice(0, PAGE); if (after === null) rows.reverse();
    const trees = rows.map(row), nextCursor = after !== null ? (trees.length ? trees[trees.length - 1].sequence : Math.max(0, Math.floor(Number(after)) || 0)) : (trees.length ? trees[0].sequence : 0);
    return json({ ok: true, trees, total, watermark, nextCursor, hasMore });   // after: nextCursor = seq cuối đã trả; before/ảnh chụp: seq nhỏ nhất, dùng để lùi tiếp
  }
  if (req.method === "POST" && path.endsWith("/trees")) {
    const raw = await req.text();
    if (raw.length > 4000) return json({ ok: false, error: "Dữ liệu quá lớn." }, 413);
    let b; try { b = JSON.parse(raw); } catch { return json({ ok: false, error: "Dữ liệu không hợp lệ." }, 400); }
    const idem = String(b.idem || req.headers.get("idempotency-key") || ""), name = cleanName(b.name), recipe = cleanRecipe(b.recipe);
    if (!/^[A-Za-z0-9_-]{12,64}$/.test(idem)) return json({ ok: false, error: "Thiếu khoá lượt gửi." }, 400);
    if (!name) return json({ ok: false, error: "Bạn chưa nhập tên." }, 400);
    if (!recipe) return json({ ok: false, error: "Công thức cây không hợp lệ." }, 400);
    const old = (await sql`SELECT * FROM xmas_trees WHERE event_id = ${EVENT} AND idem = ${idem}`)[0];
    if (old) return json({ ok: true, tree: row(old), repeat: true });
    const n = Number((await sql`SELECT count(*) AS n FROM xmas_trees WHERE event_id = ${EVENT}`)[0].n);
    if (n >= MAX_TREES) return json({ ok: false, error: "Khu rừng đã đầy. Cảm ơn bạn đã ghé!" }, 429);
    const wishId = (recipe.seed + n) % WISHES.length;   // rải đều danh sách lời chúc, vẫn gắn với hạt giống của cây
    const ins = await sql`INSERT INTO xmas_trees (id, event_id, idem, name, recipe, wish_id, wish_text) VALUES (${newId()}, ${EVENT}, ${idem}, ${name}, ${JSON.stringify(recipe)}, ${wishId}, ${WISHES[wishId]})
                          ON CONFLICT (event_id, idem) DO NOTHING RETURNING *`;
    const t = ins[0] || (await sql`SELECT * FROM xmas_trees WHERE event_id = ${EVENT} AND idem = ${idem}`)[0];   // hai lần gửi cùng lúc: lần thua lấy lại cây của lần thắng
    return json({ ok: true, tree: row(t), repeat: !ins[0] });
  }
  return json({ ok: false, error: "Không có đường dẫn này." }, 404);
}

export default async req => {
  try { const { sql } = getDatabase(); return await handle(req, sql); }
  catch (e) { return json({ ok: false, error: "Máy chủ chưa sẵn sàng: " + (e?.message || e) }, 503); }
};
export const config = { path: ["/api/xmas/event", "/api/xmas/forest", "/api/xmas/tree", "/api/xmas/trees"] };
