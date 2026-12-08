// /NhauOnline/ – quán nhậu online. Một địa chỉ duy nhất: POST /api/nhau
//   Mọi lời gọi đều kèm { room, pid, act } và đều trả về trạng thái mới nhất của bàn, nên máy khách chỉ cần gọi đều đặn act = "sync".
//   act: "sync" (báo còn ngồi + gửi số miếng vừa ăn) · "sit" (chọn ghế) · "leave" · "order" (kêu món) · "cheer" (dzô) · "pay" (tính tiền, xoá bill)
// Thực đơn, giá và số miếng do máy chủ giữ: máy khách chỉ gửi mã món.
import { getDatabase } from "@netlify/database";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const int = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
const txt = (v, max) => String(v ?? "").replace(/[\u0000-\u001f<>&]/g, "").trim().slice(0, max);
const PID = /^[a-z0-9-]{8,40}$/i, ROOM = /^[a-z0-9]{1,12}$/;
export const SEATS = 12, STALE = 40, MAX_OPEN = 8, MAX_BILL = 60;   // số ghế · giây im lặng thì mất ghế · số món chưa ăn hết cùng lúc · số món tối đa một bill
// mã món: [giá (nghìn đồng), số miếng]
export const MENU = { biathap: [180, 12], biaxo: [120, 8], khomuc: [150, 6], dauphong: [30, 5], goixoai: [95, 6], ochuong: [165, 8], ngheu: [85, 8], changa: [110, 6],
  bolalot: [125, 6], lauthai: [320, 14], tomnuong: [190, 6], mixao: [115, 8], trungcut: [65, 8], nemchua: [75, 6], raumuong: [55, 5], traicay: [70, 6] };

async function state(sql, room, pid) {
  const seats = await sql`SELECT seat, name, ch, eaten, (player_id = ${pid}) AS me FROM nhau_seats WHERE room = ${room} ORDER BY seat`;
  const dishes = await sql`SELECT id, dish, price, bites, left_bites AS left, by_name AS by FROM nhau_dishes WHERE room = ${room} ORDER BY id`;
  const r = (await sql`SELECT cheer_n, cheer_by, pay_n, pay_total, pay_payer FROM nhau_rooms WHERE room = ${room}`)[0] || { cheer_n: 0, cheer_by: "", pay_n: 0, pay_total: 0, pay_payer: "" };
  return { ok: true, seats, dishes: dishes.map(d => ({ ...d, id: Number(d.id) })), total: dishes.reduce((a, d) => a + d.price, 0), room: r };
}

export async function handle(req, sql) {
  if (req.method !== "POST") return json({ ok: false, error: "method" }, 405);
  const raw = await req.text();
  if (raw.length > 2000) return json({ ok: false, error: "dữ liệu quá lớn" }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json({ ok: false, error: "JSON không hợp lệ" }, 400); }
  const pid = String(b.pid || ""), room = String(b.room || "chinh").toLowerCase(), act = String(b.act || "sync");
  if (!PID.test(pid) || !ROOM.test(room)) return json({ ok: false, error: "pid hoặc mã bàn không hợp lệ" }, 400);

  // dọn ghế của người đã im lặng quá lâu, rồi ghi nhận người gọi còn ngồi
  await sql`DELETE FROM nhau_seats WHERE room = ${room} AND seen_at < now() - make_interval(secs => ${STALE})`;
  const mine = (await sql`UPDATE nhau_seats SET seen_at = now() WHERE room = ${room} AND player_id = ${pid} RETURNING seat, name`)[0];
  let note = "";

  if (act === "sit") {
    const seat = int(b.seat, 0, SEATS - 1), name = txt(b.name, 14) || "Khách lạ", ch = int(b.ch, 0, 11);
    // bàn vắng hơn 20 phút mà còn bill cũ: dọn bàn cho lượt nhậu mới
    const active = await sql`SELECT 1 FROM nhau_seats WHERE room = ${room} LIMIT 1`;
    if (!active.length) await sql`DELETE FROM nhau_dishes WHERE room = ${room} AND NOT EXISTS (SELECT 1 FROM nhau_rooms WHERE room = ${room} AND active_at > now() - interval '20 minutes')`;
    await sql`DELETE FROM nhau_seats WHERE room = ${room} AND player_id = ${pid}`;   // đổi ghế: bỏ ghế cũ
    const got = await sql`INSERT INTO nhau_seats (room, seat, player_id, name, ch) VALUES (${room}, ${seat}, ${pid}, ${name}, ${ch}) ON CONFLICT (room, seat) DO NOTHING RETURNING seat`;
    if (!got.length) note = "Ghế này vừa có người ngồi. Chọn ghế khác nhé.";
  } else if (act === "leave") {
    await sql`DELETE FROM nhau_seats WHERE room = ${room} AND player_id = ${pid}`;
  } else if (mine) {
    // các việc chỉ người đang ngồi mới làm được
    if (act === "sync" && b.eat && typeof b.eat === "object") {
      let ate = 0;
      for (const [id, n] of Object.entries(b.eat).slice(0, MAX_OPEN)) {
        const r = await sql`
          WITH o AS (SELECT id, left_bites FROM nhau_dishes WHERE id = ${int(id, 0, 2e9)} AND room = ${room} FOR UPDATE)
          UPDATE nhau_dishes d SET left_bites = o.left_bites - LEAST(o.left_bites, ${int(n, 0, 20)}) FROM o WHERE d.id = o.id
          RETURNING LEAST(o.left_bites, ${int(n, 0, 20)}) AS ate`;
        if (r.length) ate += Number(r[0].ate);
      }
      if (ate) await sql`UPDATE nhau_seats SET eaten = eaten + ${ate} WHERE room = ${room} AND player_id = ${pid}`;
    } else if (act === "order") {
      const m = MENU[String(b.dish)];
      if (!m) note = "Quán chưa có món này.";
      else {
        const c = (await sql`SELECT count(*) FILTER (WHERE left_bites > 0) AS open, count(*) AS all FROM nhau_dishes WHERE room = ${room}`)[0];
        if (Number(c.open) >= MAX_OPEN) note = "Bàn hết chỗ rồi, ăn bớt đi đã!";
        else if (Number(c.all) >= MAX_BILL) note = "Bill dài quá rồi, tính tiền rồi kêu tiếp nhé.";
        else await sql`INSERT INTO nhau_dishes (room, dish, price, bites, left_bites, by_name, by_pid) VALUES (${room}, ${String(b.dish)}, ${m[0]}, ${m[1]}, ${m[1]}, ${mine.name}, ${pid})`;
      }
    } else if (act === "cheer") {
      await sql`INSERT INTO nhau_rooms (room, cheer_n, cheer_by, cheer_at) VALUES (${room}, 1, ${mine.name}, now())
                ON CONFLICT (room) DO UPDATE SET cheer_n = nhau_rooms.cheer_n + 1, cheer_by = ${mine.name}, cheer_at = now(), active_at = now()`;
    } else if (act === "pay") {
      const t = (await sql`SELECT COALESCE(sum(price), 0) AS total, count(*) FILTER (WHERE left_bites > 0) AS open FROM nhau_dishes WHERE room = ${room}`)[0];
      if (Number(t.total) <= 0) note = "Chưa kêu gì thì chưa có gì để tính.";
      else if (Number(t.open) > 0) note = "Còn món chưa ăn hết, ăn cho sạch rồi tính tiền!";
      else {
        const payer = (await sql`SELECT name FROM nhau_seats WHERE room = ${room} ORDER BY random() LIMIT 1`)[0];   // bốc thăm người "bao"
        await sql`INSERT INTO nhau_rooms (room, pay_n, pay_total, pay_payer, pay_at) VALUES (${room}, 1, ${Number(t.total)}, ${payer ? payer.name : mine.name}, now())
                  ON CONFLICT (room) DO UPDATE SET pay_n = nhau_rooms.pay_n + 1, pay_total = ${Number(t.total)}, pay_payer = ${payer ? payer.name : mine.name}, pay_at = now(), active_at = now()`;
        await sql`DELETE FROM nhau_dishes WHERE room = ${room}`;
        await sql`UPDATE nhau_seats SET eaten = 0 WHERE room = ${room}`;
      }
    }
  } else if (act !== "sync") note = "Bạn phải ngồi vào bàn trước đã.";

  if (mine || act === "sit") await sql`INSERT INTO nhau_rooms (room) VALUES (${room}) ON CONFLICT (room) DO UPDATE SET active_at = now()`;
  const st = await state(sql, room, pid);
  return json(note ? { ...st, note } : st);
}

export default async req => {
  try { const { sql } = getDatabase(); return await handle(req, sql); }
  catch (e) { return json({ ok: false, error: "Database chưa sẵn sàng: " + (e?.message || e) }, 503); }
};
export const config = { path: "/api/nhau" };
