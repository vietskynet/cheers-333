/* ===================================================================================================
   SING YOUR XMAS TREE – lõi dùng chung cho màn TV và màn điện thoại.
   Viết bằng JavaScript đời cũ (ES5: chỉ var và function) vì màn chính là trình duyệt Smart TV, không phải Chrome hay Safari.

   Gồm: cấu hình sự kiện · 12 bảng màu · 8 họ cây · bộ biến đặc trưng giọng hát thành "công thức cây" (recipe)
        · dựng hình 3D từ recipe (cùng recipe luôn ra cùng cây) · vẽ cây xoay bằng Canvas 2D (tự chiếu 3D, không cần WebGL).
   =================================================================================================== */
var XT = (function () {
  "use strict";
  var TAU = Math.PI * 2;
  /* ---------- cấu hình sự kiện: đổi chữ ở đây không làm đổi cây đã lưu ---------- */
  var CONFIG = {
    eventId: "vml-xmas-2026",
    title: "Sing Your Xmas Tree",
    thanks: ["Cảm ơn bạn vì một năm đồng hành cùng VML", "và tất cả những phép màu bạn đã mang đến."],
    recordSeconds: 6, minSeconds: 1,
    introSeconds: 9, introShortSeconds: 6.5,      // màn giới thiệu cây mới; rút ngắn khi nhiều người chờ
    driftSeconds: 23,                              // hàng cây trôi một vị trí cây trong ngần này giây
    spinSeconds: 52,                               // cây xoay một vòng
    pollMs: 2500,
    api: "/api/xmas",
    singPath: "/vmlXmas/sing/",
    logoWordmark: "/vmlXmas/assets/vml-wordmark.png", logoSymbol: "/vmlXmas/assets/vml-symbol.png",
    recipeVersion: "voice-map-v1", geometryVersion: "tree-geometry-v1"
  };
  /* ---------- 12 bảng màu, xếp từ ấm tới lạnh. leaf: tán (tối, vừa, sáng) · orn: đồ treo · gar: dây · light/accent: đèn ---------- */
  var PALETTES = [
    { id: "amber", name: "Hổ phách", leaf: ["#b45a12", "#ffa733", "#ffe2a6"], orn: ["#fff1d0", "#c9792b"], gar: "#ffd27a", light: "#fff3cf", accent: "#ff8a3d" },
    { id: "ruby", name: "Hồng ngọc", leaf: ["#8f1230", "#f03d5c", "#ffb3bd"], orn: ["#ffd27a", "#ff7a45"], gar: "#ffc766", light: "#ffe9c2", accent: "#ff5a4a" },
    { id: "coral", name: "San hô", leaf: ["#b3483a", "#ff8a70", "#ffd3c4"], orn: ["#9ff0d2", "#f6e2b8"], gar: "#f6e2b8", light: "#fff0df", accent: "#7fe8c8" },
    { id: "peach", name: "Hồng đào", leaf: ["#b0506e", "#ff9fba", "#ffe0e8"], orn: ["#f3ddb0", "#fff3c9"], gar: "#f3ddb0", light: "#fff4e4", accent: "#ffd98a" },
    { id: "plum", name: "Mận chín", leaf: ["#6e1466", "#d43fc0", "#ff9df0"], orn: ["#ff9fd0", "#c58bff"], gar: "#ffb3e4", light: "#ffe3f7", accent: "#b97aff" },
    { id: "amethyst", name: "Thạch anh tím", leaf: ["#4a2a9c", "#9a6bff", "#dccbff"], orn: ["#ffc2dc", "#e6e9f2"], gar: "#e6d8ff", light: "#f4ecff", accent: "#ff9fc8" },
    { id: "lilac", name: "Tử đinh hương", leaf: ["#6a55b8", "#b7a2ff", "#ece4ff"], orn: ["#a8f0ff", "#f2eaff"], gar: "#cfe9ff", light: "#f3f0ff", accent: "#8fe9ff" },
    { id: "emerald", name: "Ngọc lục bảo", leaf: ["#0c6b43", "#2fd68a", "#baffdc"], orn: ["#ffd27a", "#fff4d6"], gar: "#ffe3a1", light: "#fff3cf", accent: "#ffcf70" },
    { id: "sea-jade", name: "Ngọc biển", leaf: ["#0b6f72", "#2fd9c8", "#b9fff2"], orn: ["#dfe7ee", "#a6ffd8"], gar: "#d9f7ee", light: "#eafff9", accent: "#9dffd0" },
    { id: "moonlight", name: "Ánh trăng", leaf: ["#8c8250", "#f2e6a8", "#fffbe6"], orn: ["#bcd9ff", "#ffffff"], gar: "#fff6cf", light: "#ffffff", accent: "#a9cdff" },
    { id: "indigo-silver", name: "Chàm bạc", leaf: ["#1d2f8f", "#4f6dff", "#c3ceff"], orn: ["#e3e8f2", "#ffd98a"], gar: "#d7def0", light: "#eef2ff", accent: "#ffd98a" },
    { id: "ice", name: "Băng lam", leaf: ["#0f5f9c", "#45c8ff", "#d2f3ff"], orn: ["#eef4fa", "#bfe6ff"], gar: "#e9f6ff", light: "#ffffff", accent: "#c8d6e6" }
  ];
  var FAMILIES = ["snowpine", "galaxy", "crystal", "firework", "starfall", "aurora", "bell", "orbit"];
  var FAMILY_NAMES = { snowpine: "Thông tuyết", galaxy: "Ngân hà", crystal: "Pha lê", firework: "Pháo hoa", starfall: "Mưa sao", aurora: "Cực quang", bell: "Chuông ngân", orbit: "Quỹ đạo" };
  var GARLANDS = ["none", "single-spiral", "double-spiral", "swag", "drape"];
  var ORNAMENTS = ["bauble", "crystal", "star", "bell", "bow", "lantern"];
  var TOPPERS = ["star", "burst", "snowflake", "spire"];
  var FAM_BASE = {   // dáng gốc của từng họ: [chiều cao, bán kính tán, hai loại đồ treo mặc định]
    snowpine: [0.92, 0.30, 0, 2], galaxy: [0.98, 0.27, 2, 1], crystal: [0.90, 0.28, 1, 0], firework: [0.70, 0.42, 5, 2],
    starfall: [1.10, 0.21, 2, 1], aurora: [0.90, 0.33, 5, 4], bell: [0.74, 0.38, 3, 4], orbit: [0.86, 0.34, 0, 5]
  };

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul ? Math.imul(a ^ (a >>> 15), 1 | a) : mul(a ^ (a >>> 15), 1 | a); t = (t + (Math.imul ? Math.imul(t ^ (t >>> 7), 61 | t) : mul(t ^ (t >>> 7), 61 | t))) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function mul(a, b) { var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff; return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0)) | 0; }   // Math.imul cho trình duyệt cũ
  function paletteOf(id) { for (var i = 0; i < PALETTES.length; i++) if (PALETTES[i].id === id) return PALETTES[i]; return PALETTES[7]; }

  /* ===================================================================================================
     ĐẶC TRƯNG GIỌNG HÁT -> CÔNG THỨC CÂY
     F: các số đã chuẩn hoá 0..1: pitch (cao độ trung vị, 0,5 nếu không rõ), pvar (độ biến thiên cao độ), prange (dải cao độ),
        loud (âm lượng tương đối), contrast (tương phản âm lượng), centroid (độ sáng phổ), flux (mật độ nhịp/onset),
        voiced (tỉ lệ có tiếng), period (độ tuần hoàn), env[] (đường bao âm lượng theo thời gian, 8–16 ô).
     Đây là quy ước nghệ thuật của ứng dụng, không phải kết luận gì về người hát.
     =================================================================================================== */
  function mapFeatures(F) {
    var q = function (v) { return Math.round(clamp(v, 0, 1) * 40); }, seed = 2166136261, ks = [F.pitch, F.pvar, F.prange, F.loud, F.contrast, F.centroid, F.flux, F.voiced, F.period], i;
    for (i = 0; i < ks.length; i++) seed = mul(seed ^ (q(ks[i]) + 7 * i), 16777619);
    for (i = 0; i < F.env.length; i++) seed = mul(seed ^ q(F.env[i]), 16777619);
    seed = seed >>> 0; var R = rng(seed);
    /* chọn họ cây: mỗi họ "hợp" với một kiểu giọng, cộng một chút ngẫu nhiên có hạt giống từ chính giọng */
    var sc = { snowpine: 0.72 + 0.3 * (1 - Math.abs(F.pitch - 0.5) * 2), galaxy: F.prange * 1.1 + F.period * 0.2, crystal: F.centroid * 0.9 + (1 - F.pvar) * 0.3,
      firework: F.loud * 0.55 + F.flux * 0.7, starfall: F.pitch * 0.8 + F.voiced * 0.35 - F.flux * 0.2, aurora: F.pvar + (1 - F.centroid) * 0.3,
      bell: (1 - F.pitch) * 0.9 + F.contrast * 0.2, orbit: (1 - F.voiced) * 1.3 + F.flux * 0.4 }, fam = "snowpine", best = -9;
    for (i = 0; i < FAMILIES.length; i++) { var s = sc[FAMILIES[i]] + R() * 0.25; if (s > best) { best = s; fam = FAMILIES[i]; } }
    var fb = FAM_BASE[fam], layers = Math.round(4 + 7 * clamp(0.45 * F.flux + 0.3 * F.contrast + 0.25 * F.voiced, 0, 1));
    var env = [], n = F.env.length, mx = 0.0001, a = 0, b = 0;
    for (i = 0; i < n; i++) { if (F.env[i] > mx) mx = F.env[i]; if (i < n / 2) a += F.env[i]; else b += F.env[i]; }
    for (i = 0; i < layers; i++) { var f = i / Math.max(1, layers - 1) * (n - 1), j = Math.floor(f), k = f - j; env.push(Math.round((0.25 + 0.75 * lerp(F.env[j], F.env[Math.min(n - 1, j + 1)], k) / mx) * 100) / 100); }
    var pos = clamp(1 - F.centroid + (R() - 0.5) * 0.3, 0, 0.999), pal = PALETTES[clamp(Math.floor((1 - pos) * PALETTES.length), 0, PALETTES.length - 1)];   // giọng sáng -> màu lạnh, giọng ấm -> màu ấm
    var gs = F.flux < 0.2 ? (R() < 0.5 ? "none" : "drape") : F.flux < 0.45 ? "swag" : F.flux < 0.7 ? "single-spiral" : "double-spiral";
    var t1 = ORNAMENTS[fb[2]], t2 = ORNAMENTS[R() < 0.55 ? fb[3] : Math.floor(R() * 6)]; if (t2 === t1) t2 = ORNAMENTS[(fb[2] + 1 + Math.floor(R() * 5)) % 6];
    var r2 = function (v) { return Math.round(v * 100) / 100; };
    return { recipeVersion: CONFIG.recipeVersion, geometryVersion: CONFIG.geometryVersion, seed: seed, family: fam,
      height: r2(clamp(fb[0] + (F.pitch - 0.5) * 0.3 + (F.pvar - 0.5) * 0.08, 0.65, 1.15)),
      baseRadius: r2(clamp(fb[1] + (F.loud - 0.5) * 0.16 + (R() - 0.5) * 0.04, 0.18, 0.46)),
      taper: r2(lerp(0.8, 1.5, clamp(F.prange, 0, 1))), layers: layers, twist: r2(clamp(F.prange * 0.7 + F.pvar * 0.3, 0, 1)),
      lean: r2(clamp((b - a) / (a + b + 0.0001) * 0.1, -0.04, 0.04)), paletteId: pal.id,
      garland: { style: gs, turns: Math.round(2 + 4 * clamp(F.flux, 0, 1)), drape: r2(clamp(F.contrast, 0, 1)) },
      ornaments: { types: [t1, t2], count: Math.round(20 + 50 * clamp(0.6 * F.voiced + 0.4 * F.loud, 0, 1)), size: r2(lerp(0.5, 1, clamp(F.loud, 0, 1))), cordLength: r2(lerp(0.01, 0.08, clamp((1 - F.voiced) * 0.6 + F.pvar * 0.4, 0, 1))) },
      lights: { density: r2(clamp(0.5 * F.loud + 0.5 * F.flux, 0, 1)), twinkleRate: r2(lerp(0.15, 0.9, clamp(F.flux, 0, 1))), accent: R() < 0.5 ? "light" : "accent" },
      topper: TOPPERS[(Math.floor(F.pitch * 3.99) + Math.floor(R() * 2)) % 4], layerEnvelope: env };
  }
  /* giọng giả lập có hạt giống: dùng cho cây mẫu trên TV, cây minh hoạ trên điện thoại và bảng thử độ đa dạng */
  function sampleFeatures(seed) { var R = rng(seed * 7919 + 13), env = [], i; for (i = 0; i < 12; i++) env.push(0.2 + R() * 0.8);
    return { pitch: R(), pvar: R(), prange: R(), loud: R(), contrast: R(), centroid: R(), flux: R(), voiced: 0.3 + R() * 0.7, period: R(), env: env }; }
  function sampleRecipe(seed) { return mapFeatures(sampleFeatures(seed)); }

  /* ===================================================================================================
     DỰNG HÌNH 3D. Đơn vị: H = 1 (chiều cao chuẩn). y hướng lên, gốc cây ở y = 0. Mọi chi tiết có toạ độ x, y, z thật.
     Kết quả là các mảng song song, xếp sẵn theo nhóm: hạt tán (K=0) · đèn (K=1) · đồ treo (K=2).
     =================================================================================================== */
  function build(rc) {
    var R = rng(rc.seed), pal = paletteOf(rc.paletteId), h = rc.height, L = rc.layers, fam = rc.family, tw = rc.twist;
    var dots = [], lights = [], orns = [], cols = [pal.leaf[0], pal.leaf[1], pal.leaf[2], pal.gar, pal.light, pal.accent, pal.orn[0], pal.orn[1], "#8d6b4a"];
    function dot(x, y, z, s, c, a) { dots.push([x, y, z, s, c, a, 0, 0]); }
    function light(x, y, z, s, c) { lights.push([x, y, z, s, c, 1, R() * TAU, 0]); }
    function line(ax, ay, az, bx, by, bz, n, c, s, a) { for (var i = 0; i < n; i++) { var k = (i + 0.5) / n; dot(lerp(ax, bx, k), lerp(ay, by, k), lerp(az, bz, k), s, c, a); } }
    function envAt(u) { var e = rc.layerEnvelope, f = (1 - u) * (e.length - 1), i = Math.floor(f); return lerp(e[i], e[Math.min(e.length - 1, i + 1)], f - i); }
    /* bán kính mặt tán ở độ cao u (0 = gốc, 1 = ngọn). Họ Chuông có dáng váy xoè riêng. */
    function surf(u) { var base = fam === "bell" ? (0.16 + 0.84 * Math.pow(1 - u, 0.55)) + 0.14 * Math.exp(-u * 9) : Math.pow(1 - u, rc.taper); return rc.baseRadius * base * (0.6 + 0.4 * envAt(u)); }
    function layerY(i) { return h * (1 - (i + 0.7) / (L + 0.45)); }           // i = 0 là tầng trên cùng
    function layerR(i) { return surf(layerY(i) / h) ; }
    var i, b, k, t, phi, y, rad, n;
    for (i = 0; i < 26; i++) dot(0, h * 0.98 * i / 26, 0, 0.006, 8, 0.5);    // thân

    if (fam === "snowpine") {
      for (i = 0; i < L; i++) { y = layerY(i); rad = layerR(i); var nb = 7 + Math.round(rad * 30);
        for (b = 0; b < nb; b++) { phi = b / nb * TAU + i * (0.5 + tw) + R() * 0.25; var tx = Math.cos(phi) * rad, tz = Math.sin(phi) * rad, ty = y - rad * (0.3 + 0.25 * rc.garland.drape), by = y + rad * 0.3; n = 5 + Math.round(rad * 18);
          for (k = 0; k < n; k++) { t = (k + 0.5) / n; var px = tx * t, pz = tz * t, py = lerp(by, ty, t * t); dot(px, py, pz, 0.008, t > 0.75 ? 2 : t > 0.35 ? 1 : 0, 0.9);
            if (k % 2 === 1) { var sx = -Math.sin(phi) * 0.022 * (1 - t * 0.5), sz = Math.cos(phi) * 0.022 * (1 - t * 0.5); dot(px + sx, py - 0.012, pz + sz, 0.006, 1, 0.6); dot(px - sx, py - 0.012, pz - sz, 0.006, 1, 0.6); } }
          if (R() < 0.35 + rc.lights.density * 0.5) light(tx, ty, tz, 0.012, 4); } }
    } else if (fam === "galaxy") {
      var nr = R() < 0.5 ? 1 : 2, turns = 1.6 + tw * 3.2; n = Math.round(380 / nr);
      for (b = 0; b < nr; b++) for (k = 0; k < n; k++) { t = k / n; var u = 0.03 + 0.93 * t; rad = surf(u); phi = t * turns * TAU + b * Math.PI; y = h * u; var w = 0.035 + 0.06 * (1 - t);
        for (i = -1; i <= 1; i++) dot(Math.cos(phi) * rad, y + i * w * 0.5, Math.sin(phi) * rad, i === 0 ? 0.009 : 0.006, t < 0.33 ? 0 : t < 0.7 ? 1 : 2, i === 0 ? 0.95 : 0.55);
        if (k % 9 === 0) light(Math.cos(phi) * rad * 1.02, y, Math.sin(phi) * rad * 1.02, 0.01, 4); }
      for (k = 0; k < 90; k++) { var uu = R(); rad = surf(uu) * R() * 0.8; phi = R() * TAU; dot(Math.cos(phi) * rad, h * uu, Math.sin(phi) * rad, 0.004, 2, 0.5); }   // bụi sao trong lòng dải
    } else if (fam === "crystal") {
      var sides = 5 + Math.floor(R() * 3), prev = null;
      for (i = 0; i < L; i++) { y = layerY(i); rad = layerR(i); var vs = [], apexY = i === 0 ? h : layerY(i - 1) + 0.01, apexR = i === 0 ? 0 : layerR(i - 1) * 0.42;
        for (b = 0; b < sides; b++) { phi = b / sides * TAU + (i % 2) * Math.PI / sides + tw * i * 0.2; vs.push([Math.cos(phi) * rad, y, Math.sin(phi) * rad, phi]); }
        for (b = 0; b < sides; b++) { var v = vs[b], v2 = vs[(b + 1) % sides]; n = 4 + Math.round(rad * 26);
          line(v[0], v[1], v[2], v2[0], v2[1], v2[2], n, 1, 0.008, 0.9); line(v[0], v[1], v[2], Math.cos(v[3]) * apexR, apexY, Math.sin(v[3]) * apexR, n, i % 2 ? 0 : 2, 0.007, 0.75);
          line(v[0], v[1], v[2], v[0] * 0.98, v[1] - 0.03 - rc.ornaments.cordLength * 0.6, v[2] * 0.98, 3, 2, 0.006, 0.8); light(v[0], v[1], v[2], 0.011, 4); } }
    } else if (fam === "firework") {
      for (i = 0; i < L; i++) { y = h * (0.97 - 0.62 * i / Math.max(1, L - 1)); rad = rc.baseRadius * (0.45 + 0.55 * (i + 1) / L) * (0.6 + 0.4 * rc.layerEnvelope[i]); var na = 8 + Math.round(rad * 14);
        for (b = 0; b < na; b++) { phi = b / na * TAU + i * 1.1 + tw * i * 0.4 + R() * 0.3; n = 7 + Math.round(rad * 14); var rise = rad * (0.35 + R() * 0.2), ex = 0, ey = 0, ez = 0;
          for (k = 0; k < n; k++) { t = (k + 1) / n; ex = Math.cos(phi) * rad * t; ez = Math.sin(phi) * rad * t; ey = Math.max(0.02, y + rise * t - rad * 1.05 * t * t); dot(ex, ey, ez, 0.009 - 0.004 * t, t < 0.4 ? 2 : t < 0.75 ? 1 : 0, 1 - t * 0.35); }
          light(ex, ey, ez, 0.013, b % 3 === 0 ? 5 : 4); } }
    } else if (fam === "starfall") {
      var ns = 20 + Math.round(rc.baseRadius * 44);
      for (b = 0; b < ns; b++) { var p0 = b / ns * TAU + R() * 0.12, len = 0.82 + R() * 0.16; n = 22;
        for (k = 0; k < n; k++) { t = (k + 0.5) / n * len; var us = 1 - t; rad = surf(us) * (1 + 0.05 * Math.sin(k * 0.9 + b)); phi = p0 + tw * t * 1.3; y = h * us + Math.sin(p0 * 3 + rc.seed % 7) * 0.035 * t; dot(Math.cos(phi) * rad, y, Math.sin(phi) * rad, 0.007, t < 0.3 ? 2 : t < 0.7 ? 1 : 0, 0.5 + 0.5 * (1 - t)); }
        t = len; rad = surf(1 - t); phi = p0 + tw * t * 1.3; y = h * (1 - t); line(Math.cos(phi) * rad, y, Math.sin(phi) * rad, Math.cos(phi) * rad, y - 0.03 - rc.ornaments.cordLength, Math.sin(phi) * rad, 3, 3, 0.005, 0.7); light(Math.cos(phi) * rad, y - 0.035 - rc.ornaments.cordLength, Math.sin(phi) * rad, 0.012, b % 2 ? 4 : 5); }
    } else if (fam === "aurora") {
      var dir = R() * TAU;
      for (i = 0; i < L; i++) { y = layerY(i); var nb2 = 5 + Math.round(layerR(i) * 14);
        for (b = 0; b < nb2; b++) { var ph0 = b / nb2 * TAU + i * 0.9; rad = layerR(i) * (1 + 0.28 * Math.cos(ph0 - dir)); n = 9 + Math.round(rad * 16);
          for (k = 0; k < n; k++) { t = (k + 0.5) / n; phi = ph0 + (0.5 + tw * 1.3) * t * t; var rr = rad * t, yy = y + rad * 0.3 * Math.sin(t * Math.PI) - rad * 0.2 * t; dot(Math.cos(phi) * rr, yy, Math.sin(phi) * rr, 0.009, t < 0.4 ? 0 : t < 0.75 ? 1 : 2, 0.85); dot(Math.cos(phi) * rr, yy + 0.016, Math.sin(phi) * rr, 0.006, t < 0.5 ? 1 : 5, 0.45); }
          if (R() < 0.3 + rc.lights.density * 0.5) light(Math.cos(ph0 + 0.5 + tw * 1.3) * rad, y - rad * 0.2, Math.sin(ph0 + 0.5 + tw * 1.3) * rad, 0.012, 5); } }
    } else if (fam === "bell") {
      var rip = 5 + Math.floor(R() * 5), ribs = 8 + Math.floor(R() * 5);
      for (i = 0; i < L; i++) { var ub = 1 - (i + 0.8) / (L + 0.3); rad = surf(ub); n = 22 + Math.round(rad * 110);
        for (k = 0; k < n; k++) { phi = k / n * TAU; var rr2 = rad * (1 + 0.07 * Math.sin(phi * rip + i * 1.3 + tw * 3)); dot(Math.cos(phi) * rr2, h * ub + 0.014 * Math.sin(phi * rip + i), Math.sin(phi) * rr2, 0.008, i === L - 1 ? 2 : i % 2, 0.9); } }
      for (b = 0; b < ribs; b++) { phi = b / ribs * TAU; for (k = 0; k < 20; k++) { var ur = 0.03 + 0.94 * k / 20; rad = surf(ur); dot(Math.cos(phi + tw * ur) * rad, h * ur, Math.sin(phi + tw * ur) * rad, 0.006, 0, 0.55); } light(Math.cos(phi) * surf(0.03), h * 0.03, Math.sin(phi) * surf(0.03), 0.012, 4); }
    } else {   // orbit: các vòng nghiêng lớn dần từ trên xuống
      for (i = 0; i < L; i++) { y = layerY(i); rad = layerR(i) * 1.05; var tilt = 0.18 + R() * 0.38, ax = R() * TAU + tw * i, ca = Math.cos(ax), sa = Math.sin(ax); n = 26 + Math.round(rad * 120);
        for (k = 0; k < n; k++) { var th = k / n * TAU, lx = Math.cos(th) * rad, lz = Math.sin(th) * rad, d = lx * ca + lz * sa, yo = d * Math.sin(tilt), dd = d * (Math.cos(tilt) - 1); dot(lx + ca * dd, y + yo, lz + sa * dd, 0.008, i % 3, 0.9);
          if (k % Math.max(5, Math.round(n / 7)) === 0) { light(lx + ca * dd, y + yo, lz + sa * dd, 0.012, i % 2 ? 4 : 5); } } }
    }

    /* dây trang trí: chuỗi đèn bám theo mặt tán */
    var g = rc.garland, gt;
    if (g.style === "single-spiral" || g.style === "double-spiral") { var strands = g.style === "double-spiral" ? 2 : 1; n = g.turns * 24;
      for (b = 0; b < strands; b++) for (k = 0; k < n; k++) { t = k / n; gt = 0.06 + 0.86 * t; rad = surf(gt) * 1.04; phi = t * g.turns * TAU + b * Math.PI; light(Math.cos(phi) * rad, h * gt - 0.02 * g.drape * Math.abs(Math.sin(t * g.turns * 6)), Math.sin(phi) * rad, 0.008, 3); }
    } else if (g.style === "swag") { for (i = 1; i < L; i += 1) { var us2 = layerY(i) / h; rad = surf(us2) * 1.03; var arcs = 4 + (i % 3); n = arcs * 7; for (k = 0; k < n; k++) { phi = k / n * TAU + i; var sag = Math.abs(Math.sin(k / n * arcs * Math.PI)); light(Math.cos(phi) * rad, h * us2 - sag * (0.02 + 0.05 * g.drape), Math.sin(phi) * rad, 0.008, 3); } }
    } else if (g.style === "drape") { var nd = g.turns * 3; for (b = 0; b < nd; b++) { phi = b / nd * TAU; for (k = 0; k < 12; k++) { gt = 0.9 - 0.76 * k / 12; rad = surf(gt) * 1.03; light(Math.cos(phi + 0.15 * Math.sin(k)) * rad, h * gt, Math.sin(phi + 0.15 * Math.sin(k)) * rad, 0.007, 3); } } }
    /* đèn rải trên tán */
    n = Math.round(24 + rc.lights.density * 110); for (k = 0; k < n; k++) { var ul = 0.04 + R() * 0.9; rad = surf(ul) * (0.72 + R() * 0.3); phi = R() * TAU; light(Math.cos(phi) * rad, h * ul, Math.sin(phi) * rad, 0.009, R() < 0.33 ? 5 : 4); }
    /* đồ treo: hai loại, gắn vào mặt tán, giữ khoảng cách để không dính thành khối */
    var placed = [], tries = 0, oc = rc.ornaments;
    while (placed.length < oc.count && tries < oc.count * 8) { tries++; var uo = 0.05 + (1 - Math.sqrt(R())) * 0.84; rad = surf(uo); if (rad < 0.03) continue; phi = R() * TAU; var ox = Math.cos(phi) * rad, oz = Math.sin(phi) * rad, oy = h * uo, ok = true;
      for (k = 0; k < placed.length; k++) { var pp = placed[k], dx = pp[0] - ox, dy = pp[1] - oy, dz = pp[2] - oz; if (dx * dx + dy * dy + dz * dz < 0.0032) { ok = false; break; } }
      if (!ok) continue; placed.push([ox, oy, oz]); var ti = placed.length % 2, cord = oc.cordLength * (0.5 + R());
      line(ox, oy, oz, ox, oy - cord, oz, 2, 3, 0.004, 0.6); orns.push([ox, oy - cord - 0.012, oz, 0.026 * oc.size * (0.8 + R() * 0.45), 6 + ti, 1, R() * TAU, ORNAMENTS.indexOf(oc.types[ti])]); }

    dots.sort(function (p, q2) { return p[4] - q2[4]; });   // gom hạt cùng màu để lúc vẽ ít phải đổi màu
    var all = dots.concat(lights, orns), N = all.length, m = { n: N, nd: dots.length, nl: dots.length + lights.length, h: h, r: rc.baseRadius, cols: cols, rate: 0.8 + rc.lights.twinkleRate * 3.2, topper: rc.topper, pal: pal, family: fam,
      X: new Array(N), Y: new Array(N), Z: new Array(N), S: new Array(N), C: new Array(N), A: new Array(N), P: new Array(N), T: new Array(N) };
    for (i = 0; i < N; i++) { var q3 = all[i], yy2 = q3[1]; m.X[i] = q3[0] + rc.lean * yy2 * yy2 / h; m.Y[i] = yy2; m.Z[i] = q3[2]; m.S[i] = q3[3]; m.C[i] = q3[4]; m.A[i] = q3[5]; m.P[i] = q3[6]; m.T[i] = q3[7]; }
    m.topX = rc.lean * h; return m;
  }

  /* ===================================================================================================
     VẼ. Ảnh nhỏ dựng sẵn: quầng sáng theo màu, đồ treo theo loại và màu, đỉnh cây.
     =================================================================================================== */
  var SPR = {};
  function cv(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function glow(col) { var key = "g" + col; if (SPR[key]) return SPR[key]; var c = cv(48, 48), x = c.getContext("2d"), g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, "#ffffff"); g.addColorStop(0.18, col); g.addColorStop(0.5, hexA(col, 0.28)); g.addColorStop(1, hexA(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 48, 48); SPR[key] = c; return c; }
  function hexA(hex, a) { var v = parseInt(hex.slice(1), 16); return "rgba(" + (v >> 16) + "," + ((v >> 8) & 255) + "," + (v & 255) + "," + a + ")"; }
  function starPath(x, cx, cy, n, r1, r2, rot) { x.beginPath(); for (var i = 0; i < n * 2; i++) { var a = i / (n * 2) * TAU + rot, r = i % 2 ? r2 : r1; if (i) x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); }
  function ornament(type, col) { var key = "o" + type + col; if (SPR[key]) return SPR[key]; var c = cv(64, 64), x = c.getContext("2d"), g;
    x.fillStyle = col; x.strokeStyle = col; x.lineWidth = 3;
    if (type === 0) { g = x.createRadialGradient(24, 26, 2, 32, 34, 24); g.addColorStop(0, "#ffffff"); g.addColorStop(0.3, col); g.addColorStop(1, hexA(col, 0.55)); x.fillStyle = g; x.beginPath(); x.arc(32, 36, 22, 0, TAU); x.fill(); x.fillStyle = "#f3e2b0"; x.fillRect(27, 8, 10, 8); }
    else if (type === 1) { g = x.createLinearGradient(20, 0, 44, 64); g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, col); g.addColorStop(1, hexA(col, 0.5)); x.fillStyle = g; x.beginPath(); x.moveTo(32, 2); x.lineTo(44, 24); x.lineTo(32, 62); x.lineTo(20, 24); x.closePath(); x.fill(); x.strokeStyle = "rgba(255,255,255,.7)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(32, 2); x.lineTo(32, 62); x.stroke(); }
    else if (type === 2) { starPath(x, 32, 34, 5, 27, 11, -Math.PI / 2); x.fill(); x.fillStyle = "rgba(255,255,255,.8)"; starPath(x, 32, 34, 5, 12, 5, -Math.PI / 2); x.fill(); }
    else if (type === 3) { x.beginPath(); x.moveTo(32, 8); x.bezierCurveTo(48, 10, 46, 38, 56, 48); x.lineTo(8, 48); x.bezierCurveTo(18, 38, 16, 10, 32, 8); x.fill(); x.fillStyle = "#fff3c9"; x.beginPath(); x.arc(32, 53, 6, 0, TAU); x.fill(); x.fillStyle = "rgba(255,255,255,.55)"; x.fillRect(22, 18, 5, 20); }
    else if (type === 4) { x.beginPath(); x.moveTo(32, 32); x.lineTo(6, 14); x.lineTo(6, 50); x.closePath(); x.fill(); x.beginPath(); x.moveTo(32, 32); x.lineTo(58, 14); x.lineTo(58, 50); x.closePath(); x.fill(); x.fillStyle = "#ffffff"; x.beginPath(); x.arc(32, 32, 7, 0, TAU); x.fill(); x.fillStyle = col; x.fillRect(27, 36, 4, 22); x.fillRect(34, 36, 4, 22); }
    else { g = x.createLinearGradient(0, 12, 0, 56); g.addColorStop(0, col); g.addColorStop(0.5, "#fff6d8"); g.addColorStop(1, col); x.fillStyle = g; x.beginPath(); x.moveTo(20, 12); x.lineTo(44, 12); x.bezierCurveTo(56, 26, 56, 42, 44, 56); x.lineTo(20, 56); x.bezierCurveTo(8, 42, 8, 26, 20, 12); x.fill(); x.fillStyle = "#6b4a1f"; x.fillRect(22, 6, 20, 6); x.fillRect(22, 56, 20, 5); }
    SPR[key] = c; return c; }
  function topper(type, col) { var key = "t" + type + col; if (SPR[key]) return SPR[key]; var c = cv(96, 96), x = c.getContext("2d"), i;
    x.fillStyle = "#fffbe8"; x.strokeStyle = "#fffbe8"; x.lineCap = "round";
    if (type === "star") { starPath(x, 48, 50, 5, 40, 16, -Math.PI / 2); x.fillStyle = col; x.fill(); starPath(x, 48, 50, 5, 22, 9, -Math.PI / 2); x.fillStyle = "#fffbe8"; x.fill(); }
    else if (type === "burst") { for (i = 0; i < 12; i++) { var a = i / 12 * TAU, r = i % 2 ? 26 : 44; x.lineWidth = i % 2 ? 2 : 3.5; x.strokeStyle = i % 2 ? col : "#fffbe8"; x.beginPath(); x.moveTo(48, 48); x.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); x.stroke(); } x.beginPath(); x.arc(48, 48, 8, 0, TAU); x.fill(); }
    else if (type === "snowflake") { x.lineWidth = 3.5; for (i = 0; i < 6; i++) { var a2 = i / 6 * TAU; x.beginPath(); x.moveTo(48, 48); x.lineTo(48 + Math.cos(a2) * 40, 48 + Math.sin(a2) * 40); x.stroke(); for (var j = -1; j <= 1; j += 2) { x.beginPath(); x.moveTo(48 + Math.cos(a2) * 24, 48 + Math.sin(a2) * 24); x.lineTo(48 + Math.cos(a2 + j * 0.45) * 36, 48 + Math.sin(a2 + j * 0.45) * 36); x.stroke(); } } x.fillStyle = col; x.beginPath(); x.arc(48, 48, 6, 0, TAU); x.fill(); }
    else { var g = x.createLinearGradient(30, 0, 66, 96); g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, col); g.addColorStop(1, "#ffffff"); x.fillStyle = g; x.beginPath(); x.moveTo(48, 2); x.lineTo(64, 56); x.lineTo(48, 92); x.lineTo(32, 56); x.closePath(); x.fill(); x.strokeStyle = "rgba(255,255,255,.8)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(48, 2); x.lineTo(48, 92); x.stroke(); }
    SPR[key] = c; return c; }

  /* vẽ một cây: (cx, gy) là chân cây trên màn hình, sc = số điểm ảnh cho 1 H, ang = góc xoay quanh trục đứng, t = giây.
     o.grow 0..1: cây mọc từ gốc lên · o.alpha · o.q: mức chất lượng 0 (đủ) / 1 / 2 (bỏ bớt hạt, không cộng sáng) */
  function draw(x, m, cx, gy, sc, ang, t, o) {
    o = o || {}; var grow = o.grow == null ? 1 : o.grow, al = o.alpha == null ? 1 : o.alpha, q = o.q || 0, ca = Math.cos(ang), sa = Math.sin(ang), F = 3.2, top = grow * m.h, lastC = -1, lastA = -1;
    var X = m.X, Y = m.Y, Z = m.Z, S = m.S, C = m.C, A = m.A, P = m.P, T = m.T, cols = m.cols, i, pass, xr, zr, p, sx, sy, s, a, d, step = q >= 2 ? 3 : q === 1 ? 2 : 1, rmax = m.r * 1.2 + 0.05;
    /* quầng sáng dưới chân và vệt phản chiếu */
    var gl = glow(m.pal.leaf[1]); x.globalCompositeOperation = q >= 2 ? "source-over" : "lighter"; x.globalAlpha = 0.32 * al * grow; x.drawImage(gl, cx - m.r * sc * 2.1, gy - m.r * sc * 0.42, m.r * sc * 4.2, m.r * sc * 0.84);
    if (q < 2) { x.globalAlpha = 0.1 * al * grow; x.drawImage(gl, cx - m.r * sc * 0.9, gy, m.r * sc * 1.8, m.h * sc * 0.42); }
    for (pass = 0; pass < 2; pass++) {
      for (i = 0; i < m.nd; i += step) { if (Y[i] > top) continue; zr = X[i] * sa + Z[i] * ca; if ((zr > 0) !== (pass === 0)) continue; xr = X[i] * ca - Z[i] * sa; p = F / (F + zr); d = 0.38 + 0.62 * (1 - (zr / rmax + 1) * 0.5); a = A[i] * d * al * 0.78;
        if (C[i] !== lastC) { lastC = C[i]; x.fillStyle = cols[lastC]; } if (a - lastA > 0.05 || lastA - a > 0.05) { lastA = a; x.globalAlpha = a > 1 ? 1 : a; }
        s = S[i] * sc * p * (step > 1 ? 1.5 : 1); if (s < 1.2) s = 1.2; x.fillRect(cx + xr * sc * p - s * 0.5, gy - Y[i] * sc * (0.94 + 0.06 * p) - s * 0.5, s, s); }
      lastA = -1;
      for (i = m.nd; i < m.nl; i++) { if (Y[i] > top) continue; zr = X[i] * sa + Z[i] * ca; if ((zr > 0) !== (pass === 0)) continue; if (q >= 1 && (i & 1) && pass === 0) continue; xr = X[i] * ca - Z[i] * sa; p = F / (F + zr); d = 0.35 + 0.65 * (1 - (zr / rmax + 1) * 0.5);
        x.globalAlpha = (0.42 + 0.4 * Math.sin(t * m.rate + P[i])) * d * al; s = S[i] * sc * p * 2.9; x.drawImage(glow(cols[C[i]]), cx + xr * sc * p - s, gy - Y[i] * sc * (0.94 + 0.06 * p) - s, s * 2, s * 2); }
      x.globalCompositeOperation = "source-over";
      for (i = m.nl; i < m.n; i++) { if (Y[i] > top) continue; zr = X[i] * sa + Z[i] * ca; if ((zr > 0) !== (pass === 0)) continue; xr = X[i] * ca - Z[i] * sa + Math.sin(t * 1.1 + P[i]) * 0.004; p = F / (F + zr); d = 0.45 + 0.55 * (1 - (zr / rmax + 1) * 0.5);
        x.globalAlpha = d * al; s = S[i] * sc * p; x.drawImage(ornament(T[i], cols[C[i]]), cx + xr * sc * p - s, gy - Y[i] * sc * (0.94 + 0.06 * p) - s, s * 2, s * 2); }
      if (q < 2) x.globalCompositeOperation = "lighter"; lastA = -1; lastC = -1;
    }
    if (grow > 0.96) { var k2 = clamp((grow - 0.96) / 0.04, 0, 1) * al, ts = (0.085 + 0.012 * Math.sin(t * 2.2)) * sc, tx = cx + m.topX * sc, ty = gy - (m.h + 0.035) * sc;   // đỉnh cây: luôn nằm trên trục, bật sáng khi cây mọc xong
      x.globalAlpha = 0.75 * k2; x.drawImage(glow(m.pal.gar), tx - ts * 2.2, ty - ts * 2.2, ts * 4.4, ts * 4.4); x.globalCompositeOperation = "source-over"; x.globalAlpha = k2; x.drawImage(topper(m.topper, m.pal.gar), tx - ts, ty - ts, ts * 2, ts * 2); }
    x.globalCompositeOperation = "source-over"; x.globalAlpha = 1;
  }

  /* chuẩn hoá tên: Unicode NFC, bỏ khoảng trắng thừa, tối đa 24 ký tự người dùng nhìn thấy */
  function cleanName(s) { s = String(s == null ? "" : s); if (s.normalize) s = s.normalize("NFC"); s = s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").replace(/^ | $/g, ""); var out = "", count = 0, i = 0;
    while (i < s.length && count < 24) { var c = s.charCodeAt(i), len = (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) ? 2 : 1, ch = s.substr(i, len); i += len; out += ch; if (!/[̀-ͯ‍️]/.test(ch)) count++; }
    while (i < s.length && /[̀-ͯ]/.test(s.charAt(i))) { out += s.charAt(i); i++; } return out.replace(/ $/, ""); }

  return { CONFIG: CONFIG, PALETTES: PALETTES, FAMILIES: FAMILIES, FAMILY_NAMES: FAMILY_NAMES, GARLANDS: GARLANDS, ORNAMENTS: ORNAMENTS, TOPPERS: TOPPERS,
    mapFeatures: mapFeatures, sampleFeatures: sampleFeatures, sampleRecipe: sampleRecipe, build: build, draw: draw, glow: glow, paletteOf: paletteOf, cleanName: cleanName, clamp: clamp, lerp: lerp, rng: rng };
})();
if (typeof module !== "undefined") module.exports = XT;
