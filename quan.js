// ===== QUÁN NƯỚC VỈA HÈ =====
const Q = new URLSearchParams(location.search);
let C = loadCfg(), T = 0, paused = false, panel = window.opener;
let KS = 1; // độ nét khung vẽ, điện thoại yếu tự hạ xuống
const post = o => { if (window.MOBILE) return MOBILE.post && MOBILE.post(o); try { panel && panel.postMessage(o, '*'); } catch (e) {} };
const stat = { conn: 'Đang tìm TikFinity…', ok: false, viewers: 0, fps: 0, cmt: 0, like: 0, fol: 0, coin: 0, xien: 0, tra: 0, xx: 0, luot: 0 };

// ---------- MẶT BẰNG ----------
const scaleAt = y => clamp(.7 + (y - 985) * .0001, .69, .77);
// 5 hàng x 3 bàn x 2 ghế = 30 chỗ. YS: lối phụ quán, YD: chỗ đứng chờ, YL: lối đi ngang, DL: lối trước mỗi hàng
const YS = 862, YD = 872, YL = 902, DL = 36;
const ROW = [985, 1143, 1301, 1459, 1617].map(y => ({ y, s: scaleAt(y) })), TX = [190, 540, 890], SEATS = [];
ROW.forEach((r, i) => TX.forEach((x, j) => [-1, 1].forEach(d => SEATS.push({ x: x + d * 88, y: r.y, s: r.s, d, row: i, tx: x, p: null }))));
const STAND = [262, 90, 838, 1000].map(x => ({ x, y: 836, s: .6, d: x < 540 ? -1 : 1, stand: true, p: null }));
let hideT = 0; // >0: bàn ghế đang được giấu đi

// ---------- KHÁCH ----------
const P = new Map(), folk = [], NPCN = ['Khách quen', 'Khách vãng lai'];
let badRe = null;
function buildBad() { const w = C.badWords.split(',').map(s => s.trim()).filter(Boolean).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); badRe = w.length ? new RegExp('(^|[^\\p{L}])(' + w.join('|') + ')(?=$|[^\\p{L}])', 'giu') : null; }
buildBad();
function clean(s) { s = String(s || '').normalize('NFC').replace(/https?:\S+|www\.\S+/gi, '').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ''); return badRe ? s.replace(badRe, '$1***') : s; }
function person(o) { return Object.assign({ x: 0, y: 0, st: 'off', path: [], dir: 1, seat: null, plates: [], eat: 0, gut: 0, say: '', sayT: -9, act: T, last: T, seed: rnd(9), jump: 0, ftT: -99, likes: 0, paid: 0, t0: 0, coins: 0 }, o); }
// NAM / NỮ: TikTok không cho biết giới tính nên chỉ đoán theo tên hiển thị, không rõ thì ngẫu nhiên; khách gõ "nam" / "nữ" để tự chọn, game nhớ lại
// nhân vật: 0-3 khach1, 4-7 khach2 (bỏ 4 chú áo nâu, 6 cô áo tím vì user không muốn người già), 8-11 khach3, 12-15 khach4, 16-19 khach5, 20-23 khach6 (khách trẻ mới)
const NV = { m: [1, 3, 7, 9, 11, 13, 15, 17, 19, 21, 23], f: [0, 2, 5, 8, 10, 12, 14, 16, 18, 20, 22] }, ALLC = [...NV.m, ...NV.f], TEN = {
  f: ' huong hoa lan hue trang thao nga hang nhung ly my vy vi yen trinh tram thuy thu nhi uyen uyn diem kieu loan mai dao cuc oanh nguyet tuyet bich lien thi chi quynh ngan dung_ ',
  m: ' hung cuong tuan dat duc long manh hieu huy hoang quang quan thang trung tung vinh phuc khoa kien nghia son tai toan truong nam quoc loc loi luan phong phat thinh tin tri khang khoi dang duy kiet hau '
};
function guessSex(name) {
  const w = String(name || '').normalize('NFC').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean); if (!w.length) return '';
  if (w.some(x => ['chị', 'cô', 'mẹ', 'bà', 'dì', 'nữ', 'gái', 'girl', 'miss', 'mrs', 'lady', 'queen', 'thị'].includes(x))) return 'f';
  if (w[0] === 'anh' && w.length > 1 || w.some(x => ['chú', 'bố', 'ông', 'trai', 'mr', 'boy', 'king', 'văn', 'dũng'].includes(x))) return 'm';
  for (const x of w.reverse()) { if (x === 'vân') return 'f'; const k = ' ' + noMark(x) + ' '; if (TEN.f.includes(k)) return 'f'; if (TEN.m.includes(k)) return 'm'; } return ''; // tên chính nằm cuối
}
let CHON = {}; try { CHON = JSON.parse(localStorage.getItem('quannuoc_nv') || '{}') || {}; } catch (e) {}
function setCh(p, ch) { p.ch = ch; if (!p.id || /^thu_/.test(p.id)) return; delete CHON[p.id]; CHON[p.id] = ch; const k = Object.keys(CHON); if (k.length > 3000) delete CHON[k[0]]; try { localStorage.setItem('quannuoc_nv', JSON.stringify(CHON)); } catch (e) {} }
function who(u) {
  let p = P.get(u.id);
  if (!p) {
    let h = 0; for (const c of u.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const name = clean(u.name).trim() || 'Bạn xem';
    p = person({ id: u.id, name, short: cut(name, 13), av: face0(name, h * 137 % 360), ch: ALLC.includes(CHON[u.id]) ? CHON[u.id] : guessSex(name) ? NV[guessSex(name)][h % NV[guessSex(name)].length] : ALLC[h % ALLC.length], isNew: true }); if (TIM[u.id] && nhoTim(u.id)) p.likes = TIM[u.id][0] % C.timTra || 0; P.set(u.id, p);
    if (P.size > 3000) for (const [k, q] of P) { if (q.st === 'off' && T - q.last > 900) P.delete(k); if (P.size < 2500) break; }
  }
  if (u.pic && u.pic !== p.pic) { p.pic = u.pic; const im = new Image(); im.referrerPolicy = 'no-referrer'; im.onload = () => p.av = faceImg(im); im.src = u.pic; }
  p.last = T; return p;
}
const here = p => p.st !== 'off', guests = () => folk.filter(p => !p.npc);
// XẾP GHẾ. Chỉ bình luận (hoặc tặng quà) mới được vào ngồi. Vắng: ngồi tới khi thoát live.
// Kín chỗ mà có người chờ: người tặng quà luôn được ưu tiên; người chỉ bình luận ngồi ít nhất 20 giây rồi nhường cho người chờ kế tiếp theo thứ tự.
// Người tặng quà ngồi ít nhất 30 giây, chỉ nhường cho người tặng nhiều hơn.
const MINSIT = 20, MINPAID = 30; let yT = -9, O_WAIT = [];
// THỨ TỰ ƯU TIÊN (user chốt 2026-12-23): quà to > quà nhỏ > thả đủ tim được trà > chỉ bình luận; cùng hạng thì ai chờ trước vào trước
const TIMSIT = 60, hang = p => p.paid > 0 ? 1 + p.paid : p.tim ? .5 : 0;
// UỐNG TRÀ: uống lần lượt từng ly, mỗi ly 60 giây; từ 6 ly trở lên uống nhanh hơn để cả bàn xong trong khoảng 5 phút. Còn ly thì người bình luận không giành ghế được
const LYS = 60, LYMAX = 300, uong = n => Math.min(LYS, LYMAX / Math.max(1, n)), soLy = p => p.plates.reduce((a, q) => a + (q.k ? 0 : q.n), 0);
const minSit = q => q.paid ? MINPAID : MINSIT, quota = q => 60 + 20 * Math.sqrt(q.paid); // gọi món (tặng quà) được ngồi lâu: hoa hồng ~1 phút 20, 30 xu ~3 phút, 199 xu ~6 phút, 500 xu ~8 phút; còn đang ăn (món trên bàn) thì không phải nhường
const pending = () => new Set([...O.q, ...O.ready, ...STAFF.map(w => w.o), ...(O.cook ? O.cook.b : [])].filter(Boolean).map(o => o.p));
// ai phải nhường ghế cho người đang chờ (v = số xu người chờ đã tặng):
//  - người chỉ bình luận: ngồi đủ 20 giây là nhường, ai vào trước nhường trước
//  - người tặng ít hơn người chờ: ngồi đủ 30 giây là nhường
//  - người tặng quà đã hết giờ ngồi của mức quà: nhường cho người tặng quà khác; im lặng (không tim, không bình luận) quá 90 giây thì nhường cả người bình luận (thường là đã thoát live)
// luôn chọn người ưu tiên THẤP NHẤT: chỉ bình luận → thả tim (ít ly trước) → tặng quà nhỏ. Người thấp hơn vừa vào, chưa ngồi yên thì chờ vài giây chứ không đuổi người cao hơn thay
const hangN = q => !q.paid && q.tim && !soLy(q) && q.t0 && T - Math.max(q.t0, q.timT || 0) >= TIMSIT ? 0 : hang(q); // người thả tim uống hết ly rồi thì ngang người chỉ bình luận
function yielder(v) { const pd = pending(), c = folk.filter(q => { if (q.npc || !q.seat || q.seat.stand || q.st !== 'sit' || !q.t0 || pd.has(q) || T - q.t0 < (v > 0 && !q.paid ? 5 : minSit(q))) return false; if (!q.paid) return v > 0 || !soLy(q) && (!q.tim || T - Math.max(q.t0, q.timT || 0) >= TIMSIT); const an = q.plates.length > 0, het = !an && T - Math.max(q.t0, q.gT || 0) >= quota(q); return q.paid < v && !an || het && (v > 0 || T - q.act > 90); }).sort((a, b) => hangN(a) - hangN(b) || soLy(a) - soLy(b) || a.t0 - b.t0)[0]; return c && hangN(c) > 0 && folk.some(q => !q.npc && q.seat && !q.seat.stand && !q.paid && hangN(q) < hangN(c) && (v > 0 || !soLy(q)) && !pd.has(q) && (q.st === 'walk' || q.st === 'sit')) ? undefined : c; }
const waiting = () => folk.filter(q => q.seat && q.seat.stand && q.st === 'sit').concat(O_WAIT.map(w => w.p));
function freeSeat(npc, v) {
  const f = SEATS.filter(s => !s.p); if (npc) return f.length > 6 ? pickOne(f) : null;
  if (f.length) { const m = Math.min(...f.map(s => s.row)); return pickOne(f.filter(s => s.row === m)); } // ngồi hàng trên trước vì hàng dưới bị bình luận TikTok che
  const o = folk.find(p => p.npc && p.seat && p.st === 'sit') || (hideT <= 0 && yielder(v)); if (!o) return null;
  const s = o.seat, tim = o.tim, ly = o.npc ? 0 : soLy(o); if (!o.npc) talkUp(o, ly ? `Nhường ghế chút, cô giữ ${ly} ly cho nha!` : 'Nhường ghế nha, bình luận để vào lại!', 4); leave(o); if (ly) { o.tim = tim; o.wq = luot(); O_WAIT.push({ p: o, t: T }); } yT = T; return s; // còn ly thì tự xếp hàng vào lại, không cần bình luận
}
function queueStep() { // người đang chờ (đứng hoặc chưa vào được) lần lượt vào ghế, quà to trước
  O_WAIT = O_WAIT.filter(w => T - w.t < (w.p.paid ? 900 : 240) && (!here(w.p) || w.p.st === 'out')); if (T - yT < .5 || hideT > 0) return;
  // hai lớp chờ: vài người đứng cạnh quầy vào ghế trước, chỗ đứng trống thì người chờ kế tiếp mới ra quầy đứng
  const hon = (a, b) => hang(b) - hang(a) || (a.wq || 0) - (b.wq || 0), sau = O_WAIT.map(w => w.p).filter(q => !here(q)).sort(hon)[0];
  if (sau && !SEATS.some(q => !q.p) && STAND.some(q => !q.p || q.p.st === 'sit' && hang(q.p) < hang(sau))) enter(sau, false, false, 'dung');
  const dung = STAND.filter(q => q.p).map(q => q.p), p = dung.length ? dung.filter(q => q.st === 'sit' || q.st === 'walk').sort(hon)[0] : O_WAIT.map(w => w.p).sort(hon)[0]; if (!p) return; // quà to trước, cùng hạng thì ai chờ trước vào trước
  if (here(p) && p.seat && p.seat.stand) { const s = freeSeat(false, p.paid); if (!s) return; if (p.seat) p.seat.p = null; p.seat = s; s.p = p; p.t0 = 0; go(p, [[p.x, YL], [s.x < p.x ? s.tx + 175 : s.tx - 175, YL], [s.x < p.x ? s.tx + 175 : s.tx - 175, s.y + DL], [s.x, s.y + DL], [s.x, s.y]]); }
  else enter(p, false, false, true); yT = T;
}
let soLuot = 0; const luot = () => T + ++soLuot * 1e-6; // giờ bắt đầu chờ, tới cùng lúc vẫn phân biệt trước sau
const side = x => x < 540 ? -110 : W + 110;
function go(p, pts, st, fast) { p.path = pts; p.st = st || 'walk'; p.fast = fast || 1; }
function enter(p, soft, vip, goi) { // goi: queueStep đã gọi tới lượt // khách bước vào quán
  const ret = p.st === 'out'; if (here(p) && !ret) return true; if (ret && p.npc) return false; const xep = !goi && !p.npc && !SEATS.some(q => !q.p) && waiting().some(q => q !== p && hang(q) >= hang(p)); let s = xep || goi === 'dung' ? null : freeSeat(p.npc, p.paid); // kín chỗ mà đã có người chờ ngang hạng hoặc cao hơn: xếp hàng, không chen (kể cả người vừa nhường ghế bình luận lại)
  if (!s && !p.npc) { s = (goi || !O_WAIT.some(w => w.p !== p && hang(w.p) >= hang(p))) && STAND.find(q => !q.p) || null; if (!s) { const q = STAND.map(q => q.p).filter(q => q && q.st === 'sit' && hang(q) < hang(p)).sort((a, b) => hang(a) - hang(b) || soLy(a) - soLy(b) || b.wq - a.wq)[0]; if (q) { s = q.seat; const v = q.paid, m = q.tim; leave(q); q.paid = v; q.tim = m; q.wq = q.wq || luot(); O_WAIT.push({ p: q, t: T }); } } if (!s) { const w = O_WAIT.find(w => w.p === p); if (w) w.t = T; else { if (O_WAIT.length >= 200) O_WAIT.splice(O_WAIT.findIndex(w => !w.p.paid) >>> 0, 1); p.wq = luot(); O_WAIT.push({ p, t: T }); } } } if (!s) return false; const wq = s.stand ? (O_WAIT.some(w => w.p === p) ? p.wq : luot()) : 0; O_WAIT = O_WAIT.filter(w => w.p !== p);
  p.seat = s; s.p = p; p.plates = p.con && T - p.conT < 900 ? [{ k: 0, n: p.con, t: uong(p.con), d: uong(p.con), b: 5 }] : []; if (p.plates.length) p.tim = 1; p.con = 0; p.goi = 1; p.conM = []; p.gut = 0; p.act = T; p.t0 = 0; p.wq = wq; if (!ret) { p.x = side(s.x); p.y = s.y + DL; } { const L = p.x < 540 ? 365 : 715; go(p, [...(ret ? [[L, p.y], [L, s.y + DL]] : []), [s.x, s.y + DL], [s.x, s.y]], 'walk', s.stand ? 1.6 : 1); } if (!folk.includes(p)) folk.push(p); if (!p.npc && !ret) { stat.luot++; sfx('in'); }
  if (p.due && p.due.length) { const d = p.due; p.due = []; for (const o of d) order(p, o.k, o.n, true, o.from); } // món đã tặng lúc còn chờ ghế: giờ mới vào bếp
  return true;
}
function leave(p, fast) { if (!p.npc && p.seat && p.plates.length) { p.con = soLy(p); p.conT = T; p.conM = p.plates.filter(q => q.k); p.plates = []; p.goi = 0; } p.paid = 0; p.tim = 0; const s = p.seat; if (s) { s.p = null; p.seat = null; } go(p, [[p.x, p.y + DL], [side(p.x), p.y + DL]], 'out', fast); }
function back(p) { const s = p.seat; if (s) go(p, [[s.x, s.y + DL], [s.x, s.y]], 'walk', 1.5); else { p.st = 'out'; p.path = [[side(p.x), p.y]]; } }
function talkUp(p, s, t = 4.5, auto) { if (auto && folk.filter(q => T < q.sayT).length > 3) return; p.say = cut(s, 46); p.sayT = T + t; }
function walkStep(p, dt) {
  const w = p.path[0]; if (!w) return true; const dx = w[0] - p.x, dy = w[1] - p.y, d = Math.hypot(dx, dy), v = 175 * (p.fast || 1) * dt * scaleAt(p.y) / .64; if (Math.abs(dx) > 3) p.dir = dx > 0 ? 1 : -1;
  if (d <= v) { p.x = w[0]; p.y = w[1]; p.path.shift(); } else { p.x += dx / d * v; p.y += dy / d * v; } return !p.path.length;
}

// ---------- CÔ CHỦ + BẾP + PHỤ QUÁN ----------
const O = { pose: 0, poseT: 0, say: '', sayT: -9, q: [], cook: null, ready: [], late: [], card: null, ban: [], banT: 0 };
const STAFF = [0, 1, 2].map(i => ({ x: 520 + i * 60, y: YS, st: 'idle', path: [], dir: 1, seed: i, o: null, home: 520 + i * 60 }));
// voice: 0 không đọc, 1 thường (đông thì bỏ), 2 quan trọng, 3 khẩn. ngan: câu đọc ngắn hơn khi cô đang bận nói
function owner(s, pose = 2, voice = 1, t = 4.5, ngan) { O.say = s; O.sayT = T + t; O.pose = pose; O.poseT = T + Math.min(t, 3); if (voice) speak(ngan && (speaking || vq.length) ? ngan : s, voice - 1); }
const hi = ['{n} ghé quán à, ngồi đi con, có trà mát lạnh nha!', '{n} vào rồi, cô mời chọn một ly nào!', 'Ghế xanh của {n} đây, ngồi chờ cô rót nước nha!', 'Chào {n}, uống nhiều đá hay ít đá nào?', 'A {n} tới rồi, đúng lúc cô vừa pha trà xong!'];
// lời cô chủ khi bán từng món
const tk = k => k === 0 ? ['Trà đá của {n} đây, cô tặng thêm đĩa hướng dương cắn chơi nha!', '{n} gọi trà đá, có liền! Kèm hướng dương nè!'] : k === 1 ? ['{n} gọi trà chanh, cô vắt chanh tươi liền nha!', 'Trà chanh cho {n}, chua chua ngọt ngọt mát lạnh!'] : k === 3 ? ['Trà sữa của {n} đây, cô cho thêm trân châu nha!', '{n} gọi trà sữa, có liền có liền!'] : k > 4 ? ['Ly khổng lồ cho {n} đây! Uống tới mai chưa hết!', '{n} chịu chơi ghê, {m} ra liền!'] : ['Cảm ơn {n}, {m} của con đây, mát lạnh luôn!', '{n} gọi {m}, có liền có liền!', '{n} sành uống ghê, {m} ra liền!'];
const giftTen = m => giftImg(m.g) ? ((QUA.find(q => q.n === m.g) || {}).v || m.g) : 'quà ' + m.c + ' xu'; // tên quà tiếng Việt, quà chưa có hình thì nói số xu
const fill = (a, o) => pickOne(a).replace(/\{(\w)\}/g, (_, k) => o[k]);
function order(p, k, n, gift, from) {
  if (!enter(p, false, gift)) { if (gift) { p.due = p.due || []; if (!p.due.length) p.dueT = T; const d = p.due.find(q => q.k === k && q.from === from); if (d) d.n += n; else p.due.push({ k, n, from }); } return; } // chưa có ghế: giữ đơn, có ghế là làm ngay, không mất đơn
  const same = O.q.find(q => q.p === p && q.k === k && q.gift === gift); if (same) { if (gift) same.n += n; return; }
  const o = { p, k, n, gift, from }; if (gift) { const v = q => C.menu[q.k].c * q.n, i = O.q.findIndex(q => !q.gift || v(q) < v(o)); i < 0 ? O.q.push(o) : O.q.splice(i, 0, o); } else if (O.q.length < 8 && O.ready.length < 8) O.q.push(o);
}
function keepDue(o) { if (!o.gift || o.p.npc) return; const p = o.p; p.due = p.due || []; if (!p.due.length) p.dueT = T; const d = p.due.find(q => q.k === o.k && q.from === o.from); if (d) d.n += o.n; else p.due.push({ k: o.k, n: o.n, from: o.from }); } // khách bị mời đứng dậy lúc món chưa tới: giữ món, ngồi lại là mang ra
function served(o) { // món đã tới bàn: giữ đủ các món khách đã gọi (tối đa 4 loại)
  const p = o.p; if (!here(p) || p.st === 'out') return keepDue(o); const m = C.menu[o.k], e = p.plates.find(q => q.k === o.k); if (e) { e.n += o.n; e.d = uong(e.n); e.t = Math.min(e.t, e.d); } else { p.plates.push({ k: o.k, n: o.n, t: uong(o.n), d: uong(o.n), b: 5 }); if (p.plates.length > 4) p.plates.splice(p.plates.findIndex(q => q.k === Math.min(...p.plates.map(z => z.k))), 1); } for (const q of p.plates) if (q.k && q.n < 2) q.t = Math.max(q.t, 40); if (!o.k && o.gift && p.tim) p.timT = T;
  const pt = (o.gift ? m.p : Math.min(1, m.p)) * o.n; p.eat += pt; p.gut += pt; if (o.k) stat.xien += o.n; else if (o.gift) stat.tra += o.n; if (o.k === 1 && o.gift) stat.xx += o.n; sfx('tra'); pop(p.x, p.y - 190 * scaleAt(p.y), o.k ? '+' + Math.max(1, pt) + ' điểm' : 'mát lạnh!', GOLD);
  if (o.from && o.from !== p) talkUp(p, 'Cảm ơn ' + o.from.short + ' đã mời nha!', 4, 1); else if (Math.random() < .5) talkUp(p, pickOne(!o.k ? ['Mát quá cô ơi!', 'Trà đá đúng vị luôn!', 'Đã khát ghê!'] : ['Ngon quá cô ơi!', 'Mát tới tận óc!', 'Uống là ghiền luôn!', 'Cho con thêm đá!', 'Đúng vị vỉa hè!']), 3, 1);
}
function kitchen(dt) {
  if (hideT > 0) { for (const w of STAFF) { if (w.o) { O.ready.push(w.o); w.o = null; } if (w.st !== 'idle') { if (w.st !== 'home') { w.st = 'home'; w.path = [[w.home, YS]]; } w.fast = 2.6; if (walkStep(w, dt)) { w.st = 'idle'; w.dir = 1; } } } return; }
  // đông đơn thì cô nướng nhiều phần một lượt, nướng nhanh hơn: không để khách chờ lâu
  if (!O.cook && O.q.length) { const b = O.q.splice(0, clamp(1 + Math.floor(O.q.length / 2), 1, 6)); O.cook = { o: b[0], b, t: clamp(1.8 - O.q.length * .25, .3, 1.8) }; O.pose = b.some(o => o.k) ? 0 : 1; O.poseT = 0; }
  if (O.cook && (O.cook.t -= dt) <= 0) { O.ready.push(...O.cook.b); O.cook = null; }
  for (const w of STAFF) {
    if (w.st === 'idle') {
      const i = O.ready.findIndex(o => o.p.st === 'sit' && o.p.seat || o.p.st === 'off' || o.p.st === 'out' && !o.p.seat); if (i < 0) continue; const o = O.ready.splice(i, 1)[0]; if (o.p.st !== 'sit') { keepDue(o); continue; } if (w !== STAFF[0] && O.ready.length < 1 && STAFF[0].st === 'idle') { O.ready.push(o); continue; }
      const s = o.p.seat, X = s.stand ? s.x - s.d * 47 : s.x - s.d * 24; w.o = o; w.st = 'go'; w.path = s.row > 0 ? [[X < w.x ? s.tx - 175 : s.tx + 175, w.y + 20], [X < w.x ? s.tx - 175 : s.tx + 175, s.y + 23], [X, s.y + 23]] : [[X, s.y + 19]]; w.fast = 1.8 + Math.min(1.6, (O.ready.length + O.q.length) * .2);
    } else if (w.st === 'go') { if (walkStep(w, dt)) { w.st = 'put'; w.t = .5; w.dir = w.o.p.seat ? w.o.p.seat.d * -1 : 1; if (here(w.o.p) && w.o.p.x < w.x) w.dir = -1; } }
    else if (w.st === 'put') { if ((w.t -= dt) <= 0) { const row = w.o.p.seat && w.o.p.seat.row; served(w.o); O.ready = O.ready.filter(o => { if (o.p.st === 'sit' && o.p.seat && o.p.seat.row === row) { served(o); return false; } return true; }); w.o = null; w.st = 'home'; w.path = [[w.x < 365 || w.x > 540 && w.x < 715 ? 365 : 715, w.y], [w.x < 365 || w.x > 540 && w.x < 715 ? 365 : 715, YL - 10], [w.home, YS]]; w.fast = 2.2; } }
    else if (w.st === 'home' && walkStep(w, dt)) { w.st = 'idle'; w.dir = 1; }
  }
}

// ---------- SỰ KIỆN VUI ----------
const E = { k: '', t: 0, next: 45, i: 0, off: [], likes: 0, need: 0, rain: 0 };
const EV = ['rat', 'sing', 'boypho', 'hot', 'raid', 'rain']; // boypho = thả tim cho boy phố đi, không bạo lực; bản ném ghế đã bỏ vì TikTok cảnh cáo
function startEv(k) {
  if (E.k) return false;
  if (FUN[k]) { E.k = k; if (FUN[k].start()) return true; E.k = ''; return false; }
  if (k === 'raid') {
    if (folk.length < 4) return false; E.k = 'raid'; E.st = 'warn'; E.t = RAID_T; E.likes = 0; E.need = raidNeed(); sfx('coi'); owner('Trật tự tới! Cả nhà thả tim xin chú bỏ qua cho quán đi!', 3, 3, 8);
    E.off = [0, 1].map(i => ({ x: W + 130 + i * 110, y: 862 + i * 32, dir: -1, seed: i, path: [[800 + i * 120, 862 + i * 32]], fast: .42 })); return true;
  }
  if (k === 'rain') { E.k = 'rain'; E.t = 24; owner('Mưa rồi bà con ơi, ngồi nép vào bạt, uống trà ngắm mưa nha!', 2, 2, 6); return true; }
  return false;
}
// TRẬT TỰ: cả phòng thả tim xin chú bỏ qua. Đủ tim: chú quay về, quán bán tiếp. Thiếu tim: cả quán ôm ghế chạy.
// Số tim cần tính theo tốc độ thả tim thật của phòng trong 1 phút qua (phòng đông cần nhiều hơn, phòng vắng ít thôi).
// TikTok gom tim lại gửi chậm vài giây, nên hết giờ vẫn chờ thêm vài giây để đếm nốt tim tới muộn.
const RAID_T = 25, RAID_CHO = 4; let LK = [];
function raidNeed() { LK = LK.filter(l => T - l[0] < 60); const r = LK.reduce((a, l) => a + l[1], 0) / 60; return clamp(Math.round(Math.max(30, r * RAID_T * .55, stat.viewers * .2) / 10) * 10, 30, 600); }
function raidAdd(n) {
  if (E.k !== 'raid' || E.st !== 'warn' && E.st !== 'count') return; E.likes += n; if (E.likes < E.need) return;
  E.st = 'win'; E.t = 7; sfx('win'); confetti(); owner('Dạ con cảm ơn chú! Cảm ơn cả nhà thả tim xin giùm quán!', 2, 3, 6);
  E.off[0].say = pickOne(['Thấy cả phòng xin quá, lần này chú bỏ qua!', 'Thôi được, tim nhiều thế chú tha!']); E.off[0].sayT = T + 4;
  for (const w of E.off) { w.path = [[W + 220, w.y]]; w.fast = .9; }
  folk.forEach(p => { if (p.st === 'sit' && Math.random() < .4) talkUp(p, pickOne(['Hú hồn!', 'Cảm ơn chú!', 'Uống tiếp thôi!', 'Thả tim cứu quán thành công!']), 4); });
}
function events(dt) {
  if (!E.k) { E.next -= dt; if (E.next <= 0) { for (let i = 0; i < EV.length && !E.k; i++) { const k = EV[E.i++ % EV.length]; if (C[k]) startEv(k); } E.next = E.k ? C.event * rnd(.8, 1.25) : 15; } }
  hideT = Math.max(0, hideT - dt); E.rain += ((E.k === 'rain' ? 1 : 0) - E.rain) * dt * 1.2;
  if (FUN[E.k]) FUN[E.k].step(dt);
  if (E.k === 'rain' && (E.t -= dt) <= 0) E.k = '';
  if (E.k === 'raid') {
    E.t -= dt; for (const w of E.off) { const d = walkStep(w, dt); if (E.st === 'lose') w.stop = d; }
    if (E.st === 'warn' && Math.floor(E.t) !== E.tk) { E.tk = Math.floor(E.t); if (E.tk % 5 === 0) sfx('coi'); }
    if (E.st === 'warn' && E.t <= 0) { E.st = 'count'; E.t = RAID_CHO; }
    if (E.st === 'count' && E.t <= 0) { E.st = 'lose'; E.t = 7; hideT = 6.4; sfx('coi'); owner('Chạy đi bà con ơi! Ôm ghế chạy!', 3, 3, 6); folk.forEach(p => { if (p.st === 'sit' || p.st === 'walk') go(p, [[p.x, p.y + 30], [side(p.x) + (p.x < 540 ? -rnd(120) : rnd(120)), p.y + 30]], 'run', 2.7); }); E.off[0].say = 'Từ từ, coi chừng đổ nước!'; E.off[0].sayT = T + 4; }
    if (E.t <= 0 && (E.st === 'win' || E.st === 'lose')) { const w = E.st; E.k = ''; folk.forEach(p => { if (p.st === 'fake') p.st = 'sit'; }); if (w === 'win') { E.bye = 8; } else { folk.forEach(p => { if (p.st === 'run') back(p); }); owner('Êm rồi, quay lại uống tiếp đi mấy đứa!', 2, 2); E.off.forEach(o => { o.path = [[W + 200, o.y]]; o.fast = 1.2; }); E.bye = 6; } }
  }
  if (E.bye > 0) { E.bye -= dt; for (const w of E.off) walkStep(w, dt); }
}
let goalAt = 0;
function treatAll(p, k) { folk.forEach(q => { if (q !== p && q.st === 'sit' && !q.npc || q.npc && Math.random() < .6 && q.st === 'sit') served({ p: q, k, n: 1, gift: true, from: p }); }); }

// ---------- XỬ LÝ BÌNH LUẬN / QUÀ ----------
const pk = (...a) => a.find(v => v !== undefined && v !== null && v !== ''), streak = new Map();
// dò trên: chữ bỏ dấu + '|' + chữ còn dấu. Tên tắt dễ nhầm (trà/trả, chanh/chảnh, sữa/sửa) thì phải có dấu hoặc đứng một mình
const ASK = [[/bao (ca )?quan|bao het/, 7], [/sua khong lo|sữa (to|bự) /, 5], [/khổng lồ|(tra|chanh|ly|coc) khong lo|dai gia/, 6], [/tra sua|\|.* sữa | sua \|/, 3], [/tra chanh|\|.* chanh | chanh \|/, 1], [/tra tac|tra quat|\|.* (tắc|quất) (?!đường)| tac \|/, 2], [/tra dao|\|.* đào | dao \|/, 4], [/tra da | trà | tra \|/, 0], [/\|.* nước | nuoc \|| khat | uong (di|gi) /, 1]];
const askText = s => ' ' + noMark(s).replace(/[^a-z0-9]+/g, ' ').trim() + ' | ' + String(s).normalize('NFC').toLowerCase().replace(/[^\p{L}0-9]+/gu, ' ').trim() + ' ';
function askDish(s) { const t = askText(s).replace(/ (kiểm|điều|thanh) tra /g, ' '), one = !/ .* \|/.test(t.replace(/^ /, '')); for (const [r, i] of ASK) { const m = r.exec(t); if (m && (!/ \|$/.test(m[0]) || one || / (cho|ly|coc|phan|goi|them|1|mot|em|co) \S+ \|/.test(t))) return i; } return -1; }
function comment(p, s) {
  const k = ' ' + noMark(s).replace(/[^a-z0-9@._ ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ', was = here(p); p.act = T; enter(p); if (!s) return; talkUp(p, s); sfx('chat');
  if (FUN[E.k] && FUN[E.k].hear(p, k)) return; if (/ (xin|tha|bo qua|chay|nup) /.test(k)) raidAdd(4);
  if (/ (d?z+o+|1 ?2 ?3|(cung|nang|can) ly) /.test(k) || /^ (do+|vo+|yo+|z+|dz+) $/.test(k)) return dzo(p);
  if (/ tinh tien | ve day | di ve /.test(k)) { if (p.st === 'sit') { owner(`${p.name} hết ${Math.max(5, p.eat * 5)} nghìn, cô ghi sổ nha, mai ghé tiếp!`, 2, 1); leave(p); } return; }
  if (/ doi (nv|nhan vat|nguoi) /.test(k)) { setCh(p, pickOne((NV.m.includes(p.ch) ? NV.m : NV.f).filter(c => c !== p.ch))); return; } const sx = /^ (toi la |em la |minh la |doi |chon )?(nam|trai|con trai|boy) $/.test(k) ? 'm' : /^ (toi la |em la |minh la |doi |chon )?(nu|gai|con gai|girl) $/.test(k) ? 'f' : ''; if (sx) { if (!NV[sx].includes(p.ch)) setCh(p, pickOne(NV[sx])); else setCh(p, p.ch); return; }
  if (/ doi cho /.test(k) && p.st === 'sit' && !hideT) { const f = SEATS.filter(q => !q.p); if (f.length) { const n = pickOne(f); p.seat.p = null; p.seat = n; n.p = p; go(p, [[p.x, p.y + DL], [n.x, n.y + DL], [n.x, n.y]]); } return; }
  const m = k.match(/ (?:moi|tang|bao) @?([a-z0-9._ ]{2,40})/);
  if (m && !/ca quan/.test(k)) { const sach = x => noMark(x).replace(/[^a-z0-9._ ]/g, ' ').replace(/\s+/g, ' ').trim(), t = m[1].trim(), hop = x => { const a = sach(x.name), b = noMark(x.id); return b && (t + ' ').startsWith(b + ' ') ? 100 : a && (t + ' ').startsWith(a + ' ') ? 50 + a.length : a.startsWith(t) ? 1 : 0; }, q = guests().filter(x => x !== p && hop(x)).sort((a, b) => hop(b) - hop(a))[0]; if (q) { p.inv = q; p.invT = T + 90; owner(`${p.name} muốn mời ${q.name}! Tặng quà bây giờ là món về bàn ${q.name} nha!`, 2, 1); return; } }
  const i = askDish(s); if (i >= 0) { if (T - p.ftT > 3 || p.ftI !== i) { p.ftT = T; p.ftI = i; const d = C.menu[i], s = `${p.name} ơi, ${i ? 'tặng ' + giftTen(d) : 'thả ' + C.timTra + ' tim'} là có ${d.n.toLowerCase()} liền!`; owner(s, 2, 1, 5); O.card = { p, s, t: T, k: i }; O.hoi = { p, k: i, g: d.g, t: T }; sfx('hoi'); O.sayT = T; } return; } // món nào cũng phải tặng quà, riêng trà đá thì thả đủ tim
  if (was && / (hi|hello|alo|chao|xin chao) /.test(k)) greet(p, true); else camOn(p, 'cmt');
}
function greet(p, f) { if (!f && !p.isNew) return; p.isNew = false; const s = fill(hi, { n: p.name }); owner(s, 2, C.greet ? 1 : 0); O.card = { p, s, t: T }; }
let dzoT = -99;
function dzo(p) { if (T - dzoT < 8) return; dzoT = T; sfx('dzo'); folk.forEach(q => { if (q.st === 'sit') q.jump = .9 + rnd(.3); }); big('Zôôô!', `${p.short} hô cả quán`); speak('Một hai ba, dzô!', 1); }
function gift(p, each, n, name, url) {
  p.act = T; const coins = Math.max(1, each) * n, L = C.menu; let k = L.findIndex(m => m.g && (!each || each >= m.c) && [m.g, (QUA.find(q => q.n === m.g) || {}).v].some(q => q && noMark(q) === noMark(name).trim()));
  if (k < 0) { k = 1; L.forEach((m, i) => { if (i && each >= m.c && m.c >= L[k].c) k = i; }); } if (coins >= L[7].c) k = 7; // quà lạ: lấy món đắt nhất mà giá quà đủ
  const to = p.inv && T < p.invT && here(p.inv) ? p.inv : p; to.paid += coins; to.gT = T; if (to !== p) { p.paid += coins; enter(p); } p.inv = null; p.isNew = false; sfx('gift', coins);
  const cu = O.ban.find((b, i) => b.p === p && b.name === name && b.k === k && (i > 0 || b.t < 2)); // tặng liên tiếp cùng quà: gộp số lượng, không xếp hàng dài
  if (cu) cu.n += n; else { O.ban.push({ p, name, n, k, t: 0, im: giftImg(name, url) }); if (O.ban.length > 6) O.ban.splice(1, O.ban.length - 6); }
  if (!cu || k > 3) { const s = k === 7 ? `${p.name} bao cả quán! Đại gia tới rồi bà con ơi!` : fill(tk(k), { n: p.name, m: L[k].n.toLowerCase() }); owner(s, 2, k > 3 ? 3 : 2, 5, 'Cảm ơn ' + p.name + '!'); O.card = { p, s, t: T, k }; }
  if (k === 7) { enter(p); big('Bao cả quán!', p.name); confetti(); sfx('win'); treatAll(p, 4); order(p, 6, 1, true); p.eat += L[7].p; } else order(to, k, n, true, to !== p ? p : null);
}
// SỔ TIM: nhớ số tim lẻ của từng người 6 tiếng, đóng mở lại game không bị đếm lại từ 0
let TIM = {}, timDirty = false; const nhoTim = id => !Q.has('pre') && !Q.has('test') && !/^thu_/.test(id);
if (!Q.has('pre') && !Q.has('test')) { try { TIM = JSON.parse(localStorage.getItem('quannuoc_tim') || '{}') || {}; } catch (e) {} for (const k in TIM) if (!(Date.now() - TIM[k][1] < 216e5)) delete TIM[k];
  setInterval(() => { if (!timDirty) return; timDirty = false; const k = Object.keys(TIM); if (k.length > 4000) k.sort((a, b) => TIM[a][1] - TIM[b][1]).slice(0, k.length - 3000).forEach(i => delete TIM[i]); try { localStorage.setItem('quannuoc_tim', JSON.stringify(TIM)); } catch (e) {} }, 3000); }
// BÙ TIM: live đông TikTok không gửi hết tin thả tim. So tổng tim cả phòng với số tim game nhận được để biết hụt bao nhiêu phần, rồi cộng bù theo tỉ lệ (tối đa gấp 3)
const BU = { base: 0, last: 0, got: 0, t: -99, le: 0 };
function buTim(n, tong) {
  if (!(tong > 0)) return n; if (!BU.last || T - BU.t > 30 || tong < BU.last * .5) { BU.base = BU.last = tong; BU.got = 0; BU.t = T; return n; }
  BU.last = Math.max(BU.last, tong); BU.got += n; BU.t = T; if (BU.got > 1500) { BU.got /= 2; BU.base = BU.last - (BU.last - BU.base) / 2; }
  const k = BU.got < 50 ? 1 : clamp((BU.last - BU.base) / BU.got, 1, 3); BU.le += n * k; const r = Math.floor(BU.le + 1e-6); BU.le -= r; return Math.max(n, r);
}
// mỗi người cứ đủ C.timTra tim (100) là được 1 trà đá; đếm riêng từng người, không cộng chung
function timTra(p, n) {
  const M = C.timTra, a = p.likes; p.likes += n; const ly = Math.floor(p.likes / M) - Math.floor(a / M);
  if (p.id && nhoTim(p.id)) { TIM[p.id] = [p.likes % M, Date.now()]; timDirty = true; } if (ly > 0) post({ k: 'log', s: `🥤 ${p.name}: đủ ${M} tim, tặng ${ly} trà đá` });
  if (ly > 0) { p.isNew = false; p.tim = 1; p.timT = T; order(p, 0, ly, true); sfx('hoi'); if (here(p)) pop(clamp(p.x, 170, W - 170), p.y - 215 * scaleAt(p.y), `${M} tim = 1 trà đá!`, GOLD, 32); }
  else if (here(p) && Math.floor(p.likes / (M / 4)) > Math.floor(a / (M / 4))) pop(clamp(p.x, 170, W - 170), p.y - 215 * scaleAt(p.y), `${p.likes % M}/${M} tim`, '#ffb3b3', 28);
  return ly > 0;
}
function like(p, n, tong) { p.act = T; sfx('tim'); const duTra = timTra(p, buTim(n, tong)); LK.push([T, n]); if (LK.length > 400) LK.splice(0, 100); raidAdd(n); if (E.k === 'boypho') FUN.boypho.tim(n); // thả tim: được cảm ơn, chưa có ghế (bình luận mới được vào ngồi)
  if (!duTra) camOn(p, 'tim'); if (here(p)) for (let i = 0; i < Math.min(3, n); i++) hearts.push({ x: p.x + rnd(-20, 20), y: p.y - 210 * scaleAt(p.y), l: 1, s: rnd(22, 38), v: rnd(60, 130), w: rnd(6) }); if (hearts.length > 70) hearts.splice(0, 10); }
// TikTok không báo ai thoát, chỉ báo số người đang xem: khách nhiều hơn số đó thì người vắng tên / im lâu nhất đứng dậy về
let overT = 0; const real = () => guests().filter(p => !/^thu_/.test(p.id) && (p.st === 'sit' || p.st === 'walk' || p.st === 'fake' || p.st === 'run' && !p.wc && !(E.k === 'raid' || E.k === 'hot')));
// QUÁ ĐÔNG, chờ ghế hơn 20 giây: cô gói món mang về luôn, khách tặng quà không bao giờ bị lỡ món
// gói toàn trà đá thì chỉ hiện chữ, cô không đọc (người xem thả tim nhiều, đọc hết thì không nói được gì khác)
function mangVe(p) { const d = p.due; p.due = []; let s = ''; for (const o of d) { const m = C.menu[o.k]; p.eat += m.p * o.n; if (o.k) stat.xien += o.n; else stat.tra += o.n; if (o.k === 1) stat.xx += o.n; s += (s ? ', ' : '') + (o.n > 1 ? o.n + ' ' : '') + m.n.toLowerCase(); }
  sfx('serve', 1); pop(716, 740, '🛍 ' + p.short + ': mang về', GOLD, 30); if (d.every(o => !o.k)) return; const c = `Quán kín ghế, cô gói ${s} mang về cho ${p.name} nha!`; owner(c, 2, 2, 5, 'Quán kín ghế, cô gói mang về cho ' + p.name + ' nha!'); O.card = { p, s: c, t: T, k: d[d.length - 1].k }; }
// TỰ SỬA mỗi giây: live dài 3–4 tiếng không để khách nào kẹt đứng / kẹt ghế
// KHÁCH RỜI ĐI mà trên bàn còn đồ (thoát live, tính tiền, chờ ghế lâu quá): cô gói hết mang về. Có món quà thì cô đọc tên, chỉ có trà đá thì hiện chữ. Quay lại trong 15 phút vẫn uống tiếp số ly còn
function goiVe(p) { p.goi = 1; const L = [...(p.conM || []).map(q => ({ k: q.k, n: q.n })), ...(p.con ? [{ k: 0, n: p.con }] : [])]; p.conM = []; if (!L.length) return; const s = L.map(q => (q.n > 1 ? q.n + ' ' : '') + C.menu[q.k].n.toLowerCase()).join(', ');
  sfx('serve', 1); pop(716, 740, `🛍 ${p.short}: mang về ${s}`, GOLD, 30); pops[pops.length - 1].l = 2.4; if (L.some(q => q.k)) owner(`Cô gói ${s} mang về cho ${p.name} nha, mai ghé tiếp!`, 2, 2, 5, 'Cô gói đồ mang về cho ' + p.name + ' nha!'); }
function heal() {
  for (const p of P.values()) if (p.goi === 0 && !p.seat && (p.st === 'off' || p.st === 'out') && !O_WAIT.some(w => w.p === p)) { goiVe(p); break; }
  for (const s of [...SEATS, ...STAND]) if (s.p && (s.p.seat !== s || !here(s.p) || s.p.st === 'out')) s.p = null;
  for (let i = folk.length - 1; i >= 0; i--) {
    const p = folk[i]; if (folk.indexOf(p) !== i || p.st === 'off') { folk.splice(i, 1); continue; }
    if (p.seat && p.seat.p !== p) { if (p.seat.p) { p.seat = null; if (p.st !== 'out' && p.st !== 'run') leave(p); } else p.seat.p = p; }
    if ((p.st === 'sit' || p.st === 'walk' || p.st === 'fake') && !p.seat) { leave(p); continue; }
    if (p.st === 'fake' && hideT <= 0 && E.k !== 'raid') p.st = 'sit'; // kẹt "giả vờ" sau trật tự
    if (p.st === 'walk' && !p.path.length) p.path = [[p.seat.x, p.seat.y]];
    if (p.st === 'run' && !p.path.length && !p.wc && E.k !== 'raid' && !(E.k === 'hot' && FUN.hot.p === p)) back(p); // chạy xong mà không ai gọi về
    if (p.st === 'out') { p.outT = (p.outT || 0) + 1; if (p.outT > 25) { p.st = 'off'; p.outT = 0; folk.splice(i, 1); } } else p.outT = 0;
    if (!isFinite(p.x) || !isFinite(p.y)) { p.x = side(540); p.y = YL; if (p.seat) { p.seat.p = null; p.seat = null; } p.st = 'off'; folk.splice(i, 1); }
  }
  for (const w of STAFF) { w.stuck = w.st !== 'idle' && w.x === w.lx && w.y === w.ly && w.st !== 'put' ? (w.stuck || 0) + 1 : 0; w.lx = w.x; w.ly = w.y; if (w.stuck > 4 || !isFinite(w.x)) { if (w.o) O.ready.push(w.o); w.o = null; w.x = w.home; w.y = YS; w.path = []; w.st = 'idle'; w.stuck = 0; } }
  if (E.k === 'boypho' && !(E.t > -25)) E.k = '';
  if (O.cook && !(O.cook.t < 30)) { O.ready.push(...(O.cook.b || [O.cook.o])); O.cook = null; }
  if (E.k === 'raid' && !(E.t > -20)) { E.k = ''; hideT = 0; folk.forEach(p => { if (p.st === 'fake') p.st = 'sit'; else if (p.st === 'run') back(p); }); }
  if (speaking && Date.now() - spT > 15000) { try { ss.cancel(); } catch (e) {} speaking = false; vol(); } // giọng đọc treo
  // khách không có mặt mà còn món nợ (kể cả người đã rời hàng chờ): quà chờ 20 giây thì gói mang về; trà đá do thả tim thì chờ có ghế tới 90 giây
  for (const p of new Set([...O_WAIT.map(w => w.p), ...P.values()])) if (p.due && p.due.length && !here(p) && T - (p.dueT || 0) > (p.due.some(d => d.k) || !p.tim ? 20 : 90)) { mangVe(p); break; }
  if (P.size > 1500) for (const [k, q] of P) { if (q.st === 'off' && !folk.includes(q) && !O_WAIT.some(w => w.p === q) && T - q.last > 300 && !(q.due && q.due.length)) P.delete(k); if (P.size < 1200) break; }
}
const vang = p => T - p.act > 180 && !p.plates.length; // im lặng quá 3 phút, bàn trống: nhiều khả năng đã thoát live, về trước
function roomSync(n, top) {
  const g = real(), now = new Set(top); for (const p of g) if (now.has(p.id)) p.top = 1; else if (p.top === 1) p.top = -1;
  const over = g.length - n; if (over <= 0) { overT = 0; return; } if (!overT) overT = T; const w = T - overT; if (n && w < 4) return;
  g.filter(p => !n || T - p.act > 8 && (!now.has(p.id) || w > 25)).sort((a, b) => now.has(a.id) - now.has(b.id) || vang(b) - vang(a) || hang(a) - hang(b) || !!a.plates.length - !!b.plates.length || (a.top || 0) - (b.top || 0) || a.act - b.act).slice(0, over).forEach(p => leave(p));
}
// người mới bấm vào live: cô chủ gọi tên mời vào quán, lần lượt, đông thì gộp 3 tên một câu
let DEN = []; const LOI = {
  moi: ['{n} ơi, vào quán ngồi chơi! Bình luận bất kì là có ghế nha!', 'Chào {n}! Bình luận một câu là cô mời vào ghế ngồi liền!', '{n} mới ghé hả? Bình luận đi, cô xếp ghế cho ngồi nè!'],
  tim: ['Cô cảm ơn {n} đã thả tim nha!', '{n} thả tim dễ thương ghê, cô cảm ơn nhiều!', 'Cảm ơn tim của {n} nha!'],
  tim2: ['Cô cảm ơn {n} đã thả tim! Bình luận bất kì để vào quán ngồi nha!', 'Cảm ơn tim của {n}! Bình luận một câu là có ghế liền!'],
  fol: ['Cảm ơn {n} đã follow quán nha!'], fol2: ['Cảm ơn {n} đã follow quán! Bình luận bất kì để vào ngồi nha!'],
  share: ['Cảm ơn {n} rủ thêm bạn tới quán!'], share2: ['Cảm ơn {n} chia sẻ quán! Bình luận bất kì để vào ngồi nha!'],
  cmt: ['Cảm ơn {n} đã bình luận nha!', '{n} nói chuyện vui ghê, cô cảm ơn nha!', 'Cô cảm ơn {n} ghé quán bình luận nha!']
};
function camOn(p, k) { if (/^(tim|fol|share)$/.test(k) && !here(p)) k += '2'; p.isNew = false; p.co = p.co || {}; if (T - (p.co[k] || -999) < 30) return; p.co[k] = T; DEN = DEN.filter(d => d.p !== p || d.k !== 'moi'); DEN.push({ p, t: T, k }); if (DEN.length > 12) DEN.shift(); } // cùng 1 người: 30 giây mới cảm ơn lại
// ---------- CÔ CHỦ MỜI BẤM GIỎ HÀNG ----------
const GIO = [
  'Cả nhà ơi, thích {m} thì bấm vào giỏ hàng góc dưới màn hình ủng hộ cô nha!',
  'Ngồi quán mà buồn miệng thì mở giỏ hàng, có {m} cho cả nhà đó!',
  'Cô có để {m} trong giỏ hàng, ai thích thì bấm vào mua ủng hộ cô với!',
  'Xem live mà khát nước quá thì bấm giỏ hàng, rinh {m} về nhà nha!',
  'Ai chưa ghé giỏ hàng thì bấm vào xem thử {m} nha, cô cảm ơn cả nhà!',
  'Mua ủng hộ cô {m} trong giỏ hàng, vừa xem live vừa nhâm nhi nào!',
  'Bà con ơi, giỏ hàng ở góc dưới màn hình đó, bấm vào có {m} liền!',
  'Cảm ơn cả nhà đã ghé quán! Tiện tay bấm giỏ hàng xem {m} giúp cô nha!'
];
let gioT = Q.has('test') ? 1e9 : 30, gioI = Math.floor(Math.random() * GIO.length);
function moiGio() { O.gioN = (O.gioN || 0) + 1; gioT = T + C.gioS * rnd(.85, 1.2); owner(fill([GIO[gioI++ % GIO.length]], { m: C.gioM || 'trà và đồ uống' }), 2, 2, 6.5); O.gioSay = O.say; }
function gioStep() { // tới giờ thì đợi cô rảnh miệng mới mời; đợi quá 6 giây thì chen vào, trừ lúc trật tự / sự kiện đang cần khách bình luận
  if (!C.gio || T < gioT || hideT > 0 || E.k && E.k !== 'rain') return;
  if (T < gioT + 6 && (T < O.sayT + .4 || speaking || O.ban.length || O.hoi && T - O.hoi.t < 6)) return; moiGio();
}
function inviteStep() {
  if (!DEN.length) return; DEN = DEN.filter(d => T - d.t < 45 && (d.k !== 'moi' || !here(d.p))); if (!DEN.length || T < O.sayT + .4 || speaking || O.ban.length || hideT > 0 || E.k === 'raid') return;
  const k = DEN[0].k, g = DEN.filter(d => d.k === k).slice(0, DEN.length > 2 ? 3 : 1), a = g.map(d => d.p); DEN = DEN.filter(d => !g.includes(d));
  const s = fill(LOI[k], { n: a.length > 1 ? a.slice(0, -1).map(p => p.short).join(', ') + ' và ' + a[a.length - 1].short : a[0].name }); owner(s, 2, k !== 'moi' || C.greet ? 1 : 0, 4.5); O.card = { p: a[0], s, t: T };
}
function onRaw(m) {
  const d = m.data || {}, u = d.user || {}, ev = m.event; if (ev === 'roomUser') { stat.viewers = +d.viewerCount || 0; if (d.viewerCount !== undefined) roomSync(stat.viewers, (d.topViewers || []).map(v => { const q = v.user || v; return String(pk(q.uniqueId, q.userId, '')); })); return; }
  if (ev === 'liveStatusChange' && d.isLive === false || ev === 'streamEnd') { real().forEach(p => { leave(p); p.goi = 1; }); return; }
  const id = pk(d.uniqueId, u.uniqueId, d.userId, u.userId); if (!id || !['chat', 'gift', 'like', 'member', 'follow', 'share', 'subscribe'].includes(ev)) return;
  const pp = u.profilePicture || {}, p = who({ id: String(id), name: pk(d.nickname, u.nickname, id), pic: pk(d.profilePictureUrl, u.profilePictureUrl, pp.url, (pp.urls || [])[0]) });
  if (ev === 'chat') { const s = clean(pk(d.comment, d.text, '')).trim(); stat.cmt++; post({ k: 'log', s: `💬 ${p.name}: ${s}` }); comment(p, s); }
  else if (ev === 'like') { const n = clamp(+pk(d.likeCount, d.count, 1) || 1, 1, 1000); stat.like += n; like(p, n, +pk(d.totalLikeCount, d.totalLikes, d.total, 0) || 0); }
  else if (ev === 'gift') {
    const gd = d.giftDetails || {}, x = d.extendedGiftInfo || {}, type = +pk(d.giftType, gd.giftType, x.type, 0), rc = Math.max(1, +pk(d.repeatCount, 1) || 1), end = [true, 1, '1', 'true'].includes(d.repeatEnd), each = Math.max(0, +pk(d.diamondCount, gd.diamondCount, x.diamond_count, 0) || 0);
    let n = rc; if (type === 1) { const key = [id, pk(d.giftId, gd.giftName, ''), pk(d.groupId, '')].join('|'), o = streak.get(key), prev = o && rc >= o.rc && T - o.t < 60 ? o.rc : 0; n = rc - prev; if (end) streak.delete(key); else streak.set(key, { rc, t: T }); if (streak.size > 500) streak.delete(streak.keys().next().value); }
    if (n <= 0) return; stat.coin += each * n; p.coins += each * n; const nm = clean(pk(d.giftName, gd.giftName, x.name, 'quà')); post({ k: 'log', s: `🎁 ${p.name}: ${nm} x${n} (${each * n} xu)` }); gift(p, each, n, nm, pk(d.giftPictureUrl, gd.giftPictureUrl, (gd.giftImage || {}).giftPictureUrl, ''));
  } else if (ev === 'follow' || ev === 'subscribe') { stat.fol++; p.act = T; camOn(p, 'fol'); }
  else if (ev === 'share') { p.act = T; camOn(p, 'share'); }
  else if (ev === 'member' && !here(p) && !p.moi) { p.moi = 1; sfx('moi'); DEN.push({ p, t: T, k: 'moi' }); if (DEN.length > 12) DEN.shift(); } // vào xem thôi thì chưa có ghế
}
let nhanT = 0; // lần cuối nhận tin từ buổi live
function connect() {
  if (window.MOBILE) return; // bản điện thoại nối bằng m.js
  let ws; try { ws = new WebSocket(`ws://127.0.0.1:${C.port}/`); } catch (e) { return setTimeout(connect, 3000); } ws.onopen = () => { stat.conn = 'ĐÃ KẾT NỐI TikFinity'; stat.ok = true; };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!/^(config|state_update)$/.test(m.event)) nhanT = Date.now(); try { onRaw(m); } catch (x) { post({ k: 'log', s: '⚠ Lỗi xử lý sự kiện: ' + x.message }); } }; ws.onclose = () => { stat.conn = 'Chưa kết nối – hãy mở TikFinity Desktop'; stat.ok = false; setTimeout(connect, 3000); };
}

// ---------- HIỆU ỨNG ----------
let hearts = [], pops = [], conf = [], smoke = [], leaves = [], bigT = null;
function pop(x, y, s, c, z = 32) { if (pops.length > 24) pops.shift(); pops.push({ x, y, s, c, z, l: 1 }); }
function big(a, b) { bigT = { a, b, t: 0 }; }
function confetti() { for (let i = 0; i < 120; i++) conf.push({ x: rnd(W), y: rnd(-600, 0), vx: rnd(-40, 40), vy: rnd(260, 460), r: rnd(6, 12), c: pickOne(['#ffe45c', '#17a78f', '#ff8f2b', '#ff7ab8', '#fff']), a: rnd(6), l: 5 }); if (conf.length > 300) conf.splice(0, 100); }

function step(dt) {
  T += dt; const hour = folk.filter(p => p.npc).length;
  if (T > (O.npcT || 0)) { O.npcT = T + rnd(2.5, 7); const want = Math.min(C.npc, Math.max(0, SEATS.length - 2 - guests().length)); if (hour < want && hideT <= 0 && !(E.k === 'raid' && E.st !== 'win')) { const n = person({ npc: true, ch: pickOne(ALLC), stay: rnd(60, 160) }); if (enter(n)) n.wish = T + rnd(7, 14); } }
  for (const p of [...folk]) {
    p.jump = Math.max(0, p.jump - dt);
    if (p.st === 'walk') { if (walkStep(p, dt)) { p.st = 'sit'; p.dir = -p.seat.d; p.sit = T; if (!p.seat.stand && !p.t0) p.t0 = T; if (hideT > 0) p.st = 'fake'; } }
    else if (p.st === 'out') { if (walkStep(p, dt)) { p.st = 'off'; folk.splice(folk.indexOf(p), 1); } }
    else if (p.st === 'run') { if (walkStep(p, dt) && p.wc) { p.wc -= dt; if (p.wc <= 0) { p.wc = 0; back(p); talkUp(p, 'Nhẹ cả người! Cho xin thêm ly nữa!', 4); } } }
    else if (p.st === 'sit') {
      for (const q of p.plates) { q.t -= dt; if (q.t <= 0 && q.n > 1) { q.n--; q.t += q.d || LYS; } } p.plates = p.plates.filter(q => q.t > 0);
      if (p.npc) { if (p.wish && T > p.wish) { p.wish = T + rnd(35, 60); if (O.q.length < 3) order(p, 0, 1); } if ((p.stay -= dt) < 0) leave(p); else if (Math.random() < dt * .012) talkUp(p, pickOne(['Cô ơi trà này ngon ghê!', 'Quán này mát có tiếng đó!', 'Uống xong mai tính!', 'Ghế thấp mà ngồi đã ghê!', 'Cho thêm đá cô ơi!']), 3.5, 1); }
      else {
        if (!p.seat.stand && p.gut >= C.gut && T - p.sit > 3 && p.plates.length && !E.k && Math.random() < dt * .25) { p.gut = 0; talkUp(p, 'Uống nhiều quá… mắc quá! Tránh đường!', 4); sfx('bung'); p.wc = 5; go(p, [[p.x, p.y + DL], [side(p.x), p.y + DL]], 'run', 3); owner(`${p.name} uống khoẻ quá, chạy đi vệ sinh không kịp luôn!`, 3, 1); }
        else if (T - p.act > C.idle * .75 && !p.asked) { p.asked = 1; owner(`${p.name} ơi, uống thêm gì không con?`, 2, 0); } else if (T - p.act < 5) p.asked = 0;
      }
    }
  }
  queueStep(); gioStep(); inviteStep(); kitchen(dt); events(dt);
  if (!goalAt) goalAt = C.goal; if (stat.xx >= goalAt) { goalAt = (Math.floor(stat.xx / C.goal) + 1) * C.goal; big('Cô mời cả quán!', `đủ ${goalAt - C.goal} trà chanh, mời trà đá`); confetti(); sfx('win'); owner('Bán được nhiều trà chanh quá, cô mời cả quán trà đá nha!', 2, 3); folk.forEach(q => { if (q.st === 'sit') { const e = stat.xien; served({ p: q, k: 0, n: 1, gift: false }); stat.xien = e; } }); }
  if (T > O.poseT && T > (O.idT || 0)) { O.idT = T + rnd(2.5, 5); if (!O.cook) O.pose = O.pose === 1 ? 0 : 1; }
  if (O.ban.length && O.hoi) O.hoi.t = Math.max(O.hoi.t, Math.min(T, O.hoi.t + dt)); // chờ bảng cảm ơn xong mới tính giờ
  if (O.ban.length) { O.ban[0].t += dt; if (O.ban[0].t > (O.ban.length > 4 ? .9 : O.ban.length > 2 ? 1.6 : 3.4)) O.ban.shift(); }
  if ((O.healT = (O.healT || 0) - dt) <= 0) { O.healT = 1; heal(); }
  for (const h of hearts) { h.y -= h.v * dt; h.l -= dt * .7; } hearts = hearts.filter(h => h.l > 0); for (const q of pops) { q.y -= 55 * dt; q.l -= dt * .8; } pops = pops.filter(q => q.l > 0);
  for (const q of conf) { q.x += q.vx * dt; q.y += q.vy * dt; q.l -= dt; } conf = conf.filter(q => q.l > 0 && q.y < H);
  for (const q of smoke) { q.y -= 80 * dt; q.x += (q.v + sin(T * 1.5 + q.r) * 12) * dt; q.r += 24 * dt; q.l -= dt * .42; } smoke = smoke.filter(q => q.l > 0);
  if (Math.random() < dt * .35) leaves.push({ x: rnd(W), y: 180, v: rnd(60, 110), s: rnd(9, 15), w: rnd(6), c: pickOne(['#e83fa8', '#f27cc6', '#7fae3c']), e: rnd(1000, 1650) }); for (const q of leaves) { if (q.y < q.e) { q.y += q.v * dt; q.x += sin(T * 2 + q.w) * 40 * dt; } else q.s -= dt * 2; } leaves = leaves.filter(q => q.s > 1);
  if (bigT && (bigT.t += dt) > 2.8) bigT = null; if (bots) botStep(dt);
}

// ---------- VẼ ----------
let BGC = null;
// thu nhỏ cả góc quán cho vừa tỉ lệ người (BW ngang, BS dọc). Chỉ lật gương phần gốc cây bên trái và mẩu tường trơn bên phải (51 px, chưa tới cây quạt)
const BS = .58, BW = .67, BX = 170, BY = 155;
function buildBG() { BGC = layer(W, H, () => {
  const i = IMG.nen, y1 = 1250, h1 = y1 * BS, x1 = BX + 1024 * BW, t = BY / BS; g.imageSmoothingQuality = 'high';
  const wall = () => { g.drawImage(i, 0, 0, 1024, y1, BX, 0, 1024 * BW, h1); g.drawImage(i, 1015, 0, 8, y1, x1 - 1, 0, 60, h1); // tường chính + nối thêm mẩu tường trơn
    g.save(); g.scale(-1, 1); g.drawImage(i, 0, 0, 88, y1, -BX - 1, 0, BX / 2 + 1.5, h1); g.restore(); g.drawImage(i, 0, 0, 88, y1, 0, 0, BX / 2 + 1, h1); // mép trái lật gương
    const w = W - x1 + 6, r = layer(w, h1, () => { const k = w / 2; g.save(); g.scale(-1, 1); g.drawImage(i, 0, 0, 88, y1, -k - .5, 0, k + 1, h1); g.restore(); g.drawImage(i, 0, 0, 88, y1, k, 0, k, h1); g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 0, 50, 0); q.addColorStop(0, 'transparent'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, w, h1); }); g.drawImage(r, x1 - 6, 0); };
  const T0 = layer(W, h1, wall); g.save(); g.translate(0, BY); g.scale(1, -1); g.drawImage(T0, 0, 0, W, t * BS, 0, 0, W, BY); g.restore(); g.drawImage(T0, 0, BY);
  const y0 = Math.round(BY + 993 * BS); g.drawImage(layer(W, 1604 - y0, () => gach(1604 - y0)), 0, y0); datXe(T0); // nền gạch chạy tới chân tường, xe đặt lên trên
  g.drawImage(i, 0, 1312, 1024, 224, 0, 1600, W, 320);
}); }
function fade(h, fn, n = 70) { const c = layer(W, h, fn), o = g; g = c.getContext('2d'); g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 0, 0, n); q.addColorStop(0, 'transparent'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, W, h); g = o; return c; }

const SH = c => 'khach' + (1 + (c >> 2)), NORM = c => c >= 4 && c < 8 ? .91 : 1;
function walkFrame(t) { return [0, 1, 2, 1][Math.floor(t) & 3]; }
function shadow(x, y, s, w = 62) { ell(x, y + 1, w * s, 13 * s, 'rgba(25,8,4,.38)'); }
function drawPerson(p) {
  const s = scaleAt(p.y) * NORM(p.ch), r = (p.ch % 4) * 4, sh = SH(p.ch), dn = p.dance > T, hop = p.jump > 0 ? Math.abs(sin(p.jump * 9)) * 34 : dn ? Math.abs(sin(T * 8 + p.seed)) * 30 : partyT > T ? Math.abs(sin(T * 5.6 + p.seed * .4)) * 9 : 0, lean = dn ? sin(T * 8 + p.seed) * .13 : 0;
  if (p.st === 'sit' && !p.seat.stand) { shadow(p.x, p.y, s, 74); const e = p.plates.length ? sin(T * 3.4 + p.seed) : sin(T * 1.3 + p.seed) * .5; spr(sh + 't', r + 3, p.x, p.y - hop, s, p.dir < 0, e * .014 + lean, 1 + e * .008); }
  else if (p.st === 'sit' || p.st === 'fake') { shadow(p.x, p.y, s, 48); spr(sh, r + 1, p.x, p.y - hop - (p.st === 'fake' ? Math.abs(sin(T * 4 + p.seed)) * 14 : 0), s, p.dir < 0); }
  else { const f = p.fast || 1, t = T * 5.2 * Math.min(2, f) + p.seed; shadow(p.x, p.y, s, 60); spr(sh, r + walkFrame(t), p.x, p.y - Math.abs(sin(t * Math.PI / 2)) * 5 * f, s, p.dir < 0, f > 2 ? p.dir * .1 : 0); if (p.st === 'run' && !p.wc && E.k === 'raid') spr('nhanvien', 15, p.x + p.dir * 27, p.y - 120 * s, s * .43, false, p.dir * .3); }
}
function tag(p) {
  const cho = p.seat && p.seat.stand, y = cho ? p.y - 226 * scaleAt(p.y) * 1.5 : p.y - 26, big1 = p === king; g.font = `600 19px ${UI}`; const w = Math.min(153, g.measureText(p.short).width + 42 + (big1 ? 22 : 0)), x = clamp(p.x - w / 2, 4, W - w - 4); shade(1, 8, .4); g.fillStyle = cho ? GOLD : big1 ? CHILI : 'rgba(6,62,55,.92)'; rr(x, y - 14, w, 28, 14); g.fill(); shade(0); g.strokeStyle = big1 ? GOLD : 'rgba(255,228,92,.45)'; g.lineWidth = 2; g.stroke();
  ava(p, x + 15, y, 10.5); txt(p.short, x + 31, y + 1, 19, cho ? INK : CREAM, { max: w - 38 - (big1 ? 22 : 0) }); if (big1) txt('👑', x + w - 27, y, 17, '#fff', { f: '"Segoe UI Emoji"' });
}
function bubble(s, x, y, o = {}) { // bóng thoại, y = đỉnh đuôi
  const z = o.z || 21, L = wrap(s, z, o.max || 215, 2); g.font = `600 ${z}px ${UI}`; const w = Math.max(...L.map(l => g.measureText(l).width)) + 34, h = L.length * z * 1.3 + 20, bx = clamp(x - w / 2, 8, W - w - 8); shade(1); g.fillStyle = PAPER; rr(bx, y - h - 12, w, h, 18); g.fill(); shade(0); g.beginPath(); g.moveTo(clamp(x - 10, bx + 14, bx + w - 34), y - 13); g.lineTo(clamp(x, bx + 22, bx + w - 22), y); g.lineTo(clamp(x + 10, bx + 34, bx + w - 14), y - 13); g.fill(); L.forEach((l, i) => txt(l, bx + w / 2, y - h - 12 + 10 + z * .68 + i * z * 1.3, z, INK, { a: 'center' }));
}
let king = null;
// bày món trên nửa bàn của mỗi khách: 1–4 món, món sau đứng trước (dx từ giữa bàn ra, dy xuống dưới, z cỡ)
const BAY = [[], [[25, 0, 1]], [[10, -6, .86], [44, 4, .86]], [[8, -10, .78], [42, -10, .78], [25, 6, .78]], [[8, -12, .72], [42, -12, .72], [10, 6, .72], [44, 6, .72]]];
function draw() {
  g.setTransform(KS, 0, 0, KS, 0, 0); g.globalAlpha = 1; g.drawImage(BGC, 0, 0);
  const cx = 640, bob = sin(T * (O.pose === 1 ? 9 : 3)) * (O.pose === 3 ? 5 : 2.5); // cô chủ đứng sau xe
  if (O.throwT > T && IMG.vui) vsp(11, cx + 7, 619, VUI[11][1] * O_THROW * .845, false, sin((O.throwT - T) * 9) * .07); else spr('nhanvien', O.pose, cx + (O.pose === 3 ? sin(T * 30) * 3 : 0), 619 + bob, .44, false, O.pose === 2 ? sin(T * 7) * .025 : 0);
  g.drawImage(BGC, 500, 607, 280, 50, 500, 607, 280, 50); // quầy che phần dưới
  for (const q of smoke) { g.globalAlpha = q.l * .2; ell(q.x, q.y, q.r, q.r * .9, '#f4ead8'); } g.globalAlpha = 1;
  const L = [], hid = clamp(hideT > .4 ? 1 - (hideT > 6 ? (hideT - 6) * 1 : 0) : hideT / .4, 0, 1);
  if (hid < 1) ROW.forEach((r, i) => TX.forEach(x => { L.push([r.y - 11, () => { g.globalAlpha = 1 - hid; shadow(x, r.y - 11, r.s, 48); spr('nhanvien', 14, x, r.y - 8, r.s * .6); for (const s of SEATS) if (s.tx === x && s.row === i && s.p && s.p.st === 'sit') { const ps = s.p.plates, L4 = BAY[Math.min(4, ps.length)] || []; ps.slice(-4).forEach((q, j) => { const [dx, dy, z] = L4[j], fx = x + s.d * dx * .95, fy = r.y - 8 - 158 * r.s * .6 + dy * r.s; foodOn(q.k, fx, fy, (q.k > 4 ? 100 : q.k ? 78 : 74) * r.s * z); if (q.n > 1) txt('x' + q.n, fx, fy - 74 * r.s * z, 19, GOLD, { a: 'center', w: 800, s: 5 }); }); } g.globalAlpha = 1; }]); }));
  if (hid < 1) for (const s of SEATS) if (!s.p || s.p.st !== 'sit') L.push([s.y - 1, () => { g.globalAlpha = 1 - hid; shadow(s.x, s.y, s.s, 38); spr('nhanvien', 15, s.x, s.y, s.s * .43); g.globalAlpha = 1; }]);
  for (const p of folk) L.push([p.y, () => { drawPerson(p); if (p.st === 'sit' && p.seat && p.seat.stand) p.plates.slice(-2).forEach((q, j) => food(q.k, p.x + p.dir * (28 + j * 24), p.y - (175 - j * 30) * scaleAt(p.y), 38)); }]);
  for (const w of STAFF) if (hideT <= 0 || w.st !== 'idle') L.push([w.y + (w.st === 'put' ? 4 : 0), () => { if (w.st === 'idle' && w !== STAFF[0]) return; const s = scaleAt(w.y) * .95, t = T * 6.5 + w.seed; shadow(w.x, w.y, s); const di = w.st !== 'put' && w.st !== 'idle', f = w.st === 'put' ? 7 : di ? 4 + walkFrame(t) : 5, n = di ? Math.abs(sin(t * Math.PI / 2)) * 5 : 0; spr('nhanvien', f, w.x, w.y - n, s, w.dir < 0); if (w.o) foodOn(w.o.k, w.x + w.dir * (f === 7 ? 70 : 42) * s, w.y - n - (f === 7 ? 130 : 238) * s, (w.o.k > 4 ? 120 : 92) * s); }]);
  if (FUN[E.k] && FUN[E.k].draw) FUN[E.k].draw(L);
  if (E.k === 'raid' || E.bye > 0) for (const w of E.off) L.push([w.y, () => { const s = scaleAt(w.y) * .98, t = T * 5 + w.seed; shadow(w.x, w.y, s); const st = !w.path.length || (E.st === 'warn' && E.t % 4 < 1.2); spr('nhanvien', st ? 11 : 8 + walkFrame(t), w.x, w.y - (st ? 0 : Math.abs(sin(t * Math.PI / 2)) * 4), s, w.dir < 0); }]);
  L.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
  for (const q of leaves) { g.save(); g.translate(q.x, q.y); g.rotate(q.w + (q.y < q.e ? T * 2 : 0)); ell(0, 0, q.s, q.s * .45, q.c); g.restore(); }
  // trời tối dần rồi sáng lại, mưa
  const n = E.rain * .45; // chỉ có ban ngày (user bỏ ngày đêm 2026-12-22) if (n > .02) { g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(48,52,105,${n * .72})`; g.fillRect(0, 0, W, H); g.restore(); for (const [x, y] of [[362, 428], [748, 441]]) { glow(x, y, 330, '#ffb04a', n * .75); glow(x, y, 90, '#fff0c0', n * .8); } glow(560, 960, 640, '#c96a1f', n * .3); }
  if (E.rain > .03) { g.strokeStyle = `rgba(215,228,245,${.42 * E.rain})`; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 130; i++) { const x = (i * 97.3 + T * 160) % (W + 80) - 40, y = (i * 311.7 + T * 1900) % (H + 100) - 60; g.moveTo(x, y); g.lineTo(x - 7, y + 46); } g.stroke(); for (let i = 0; i < 26; i++) { const k = (T * 2.2 + i * .37) % 1; g.strokeStyle = `rgba(230,240,255,${(1 - k) * .4 * E.rain})`; g.beginPath(); g.ellipse((i * 263 + Math.floor(T * 2.2 + i * .37) * 131) % W, 1000 + (i * 97 + Math.floor(T * 2.2 + i * .37) * 57) % 800, k * 22, k * 7, 0, 0, TAU); g.stroke(); } }
  king = guests().filter(p => p.eat > 0).sort((a, b) => b.eat - a.eat)[0] || null; const V = [...folk].sort((a, b) => a.y - b.y);
  const rats = E.k === 'rat' ? FUN.rat.r : [];
  for (const p of V) if (!p.npc && p.x > -10 && p.x < W + 10) { g.globalAlpha = rats.some(r => Math.abs(r.x - p.x) < 115 && Math.abs(r.y - p.y - 14) < 12) ? .22 : 1; tag(p); } g.globalAlpha = 1;
  for (const p of V) if (T < p.sayT && p.x > 20 && p.x < W - 20) bubble(p.say, p.x, p.y - (p.st === 'sit' && !p.seat.stand ? 235 : p.seat && p.seat.stand ? 372 : 305) * scaleAt(p.y));
  if (FUN[E.k] && FUN[E.k].top) FUN[E.k].top();
  for (const w of E.off) if (T < w.sayT && E.k === 'raid') bubble(w.say, w.x, w.y - 340 * scaleAt(w.y), { z: 28 });
  for (const h of hearts) { g.globalAlpha = Math.min(1, h.l * 1.6); txt('❤️', h.x + sin(T * 3 + h.w) * 12, h.y, h.s, '#f33', { a: 'center', f: '"Segoe UI Emoji"' }); } g.globalAlpha = 1;
  for (const q of pops) { g.globalAlpha = Math.min(1, q.l * 2); txt(q.s, clamp(q.x, 90, W - 90), q.y, q.z, q.c, { a: 'center', w: 800, s: 7 }); } g.globalAlpha = 1;
  if (T < O.sayT) bubble(O.say, cx, 500, { z: O.hoi && T - O.hoi.t < 6 ? 21 : 26, max: O.ban.length || O.hoi && T - O.hoi.t < 6 || O.say === O.gioSay ? 900 : 560 });
  hud(); for (const q of conf) { g.save(); g.translate(q.x, q.y); g.rotate(q.a + T * 4); g.fillStyle = q.c; g.fillRect(-q.r, -q.r / 2, q.r * 2, q.r); g.restore(); }
  if (bigT) { const k = clamp(Math.min(bigT.t * 5, (2.8 - bigT.t) * 4), 0, 1), z = 1 + (1 - k) * .6; g.save(); g.globalAlpha = k; g.translate(540, 830); g.rotate(-.04); g.scale(z, z); txt(bigT.a, 0, 0, 150, GOLD, { a: 'center', f: SIGN, w: 400, s: 26, sc: '#07564c', max: 980 }); txt(bigT.b, 0, 104, 44, CREAM, { a: 'center', w: 700, s: 11, sc: '#07564c', max: 900 }); g.restore(); }
}
function hud() {
  // bảng hiệu + thực đơn gộp một khối
  panelR(36, 52, 1008, 266, 26); txt(C.shop, 66, 89, 46, GOLD, { f: SIGN, w: 400, max: 500 });
  bar(596, 70, 424, 38, (stat.xx - (goalAt - C.goal)) / C.goal, `${stat.xx}/${goalAt || C.goal} trà chanh · cô mời trà đá`, 23);
  g.fillStyle = PAPER; rr(48, 122, 984, 184, 17); g.fill();
  if (!hud.z || hud.key !== C.menu.map(m => m.n).join()) { hud.key = C.menu.map(m => m.n).join(); g.font = `700 24px ${UI}`; hud.z = Math.min(24, Math.floor(24 * 116 / Math.max(...C.menu.map(m => g.measureText(m.n).width)))); hud.z = Math.max(15, hud.z); }
  C.menu.forEach((m, i) => {
    const x = 109.5 + i * 123; if (i) { g.fillStyle = 'rgba(10,122,104,.2)'; g.fillRect(x - 62, 142, 2, 144); }
    if (O.cook && O.cook.o.k === i) { g.fillStyle = 'rgba(255,159,58,.32)'; rr(x - 57, 127, 114, 174, 13); g.fill(); }
    food(i, x, 176, 86); txt(m.n, x, 236, hud.z, INK, { a: 'center', w: 700, max: 116 });
    if (!i) { txt('❤️', x - 24, 277, 32, '#e2392b', { a: 'center', f: '"Segoe UI Emoji"' }); txt(C.timTra, x - 2, 278, 28, CHILI, { w: 800, max: 56 }); return; } // trà đá: chỉ bằng tim
    if (drawGift(giftImg(m.g), x, 276, 54)) return; // chip(giftImg(m.g) ? m.g : m.c + ' xu', x, 276, 19, 104);
  });
  // cảm ơn quà
  if (O.ban.length) {
    const b = O.ban[0], k = clamp(b.t * 5, 0, 1), y = 326 - (1 - k) * 40, M = b.im ? 420 : 530; g.save(); g.globalAlpha = k; panelR(110, y, 860, 112, 24); ava(b.p, 178, y + 56, 38);
    txt('Quán cảm ơn', 238, y + 24, 21, GOLD, { w: 600 }); txt(b.p.name, 238, y + 56, 37, CREAM, { w: 800, max: M }); txt(`${b.name} × ${b.n} · ${C.menu[b.k].n}`, 238, y + 89, 23, '#d3f7ea', { w: 500, max: M });
    if (drawGift(b.im, 744, y + 56, 88)) txt('→', 812, y + 56, 34, GOLD, { a: 'center', w: 700 }); food(b.k, 894, y + 56, 88); g.restore();
  }
  else if (O.hoi && T - O.hoi.t < 6) { // khách gõ món mất phí: chỉ rõ cần bấm quà nào
    const b = O.hoi, k = clamp((T - b.t) * 5, 0, 1), y = 326 - (1 - k) * 40; g.save(); g.globalAlpha = k; panelR(110, y, 860, 132, 24); ava(b.p, 178, y + 66, 38);
    txt(b.p.name, 238, y + 32, 27, CREAM, { w: 700, max: 400 }); txt('Muốn ' + C.menu[b.k].n.toLowerCase() + '?', 238, y + 66, 25, '#d3f7ea', { w: 600, max: 400 }); txt(b.k ? 'Tặng ' + giftTen(C.menu[b.k]) : `Thả ${C.timTra} tim`, 238, y + 102, 34, GOLD, { w: 800, max: 400 });
    const z = 112 + sin(T * 6) * 8; if (b.k ? drawGift(giftImg(b.g), 724, y + 66, z) : (txt('❤️', 724, y + 68, z * .72, '#e2392b', { a: 'center', f: '"Segoe UI Emoji"' }), 1)) txt('→', 808, y + 66, 38, GOLD, { a: 'center', w: 700 }); food(b.k, 894, y + 66, 98); g.restore();
  }
  else { // hướng dẫn nhận trà miễn phí, luôn hiện khi không có bảng quà
    panelC(40, 326, 1000, 62, 31); const em = { a: 'center', f: '"Segoe UI Emoji"' }, z = 30 + Math.max(0, sin(T * 4)) * 4;
    txt('💬', 78, 358, z, INK, em); txt('Bình luận', 104, 359, 26, INK, { w: 700, max: 122 }); txt('→', 246, 357, 30, CHILI, { a: 'center', w: 800 }); txt('vào ngồi', 268, 359, 26, CHILI, { w: 800, max: 108 });
    g.fillStyle = '#8fd3c0'; g.fillRect(390, 340, 2, 34); txt('❤️', 424, 358, z, '#e2392b', em); txt(C.timTra + ' tim', 450, 359, 26, INK, { w: 700, max: 96 }); txt('→', 566, 357, 30, CHILI, { a: 'center', w: 800 }); txt('1 trà đá', 588, 359, 26, CHILI, { w: 800, max: 112 });
    g.fillStyle = '#8fd3c0'; g.fillRect(714, 340, 2, 34); txt('🎁', 750, 358, 28, INK, em); txt('Tặng quà gọi món', 778, 359, 26, INK, { w: 700, max: 240 });

  }
  // báo động: phủ lên thực đơn trong lúc cần cả phòng cùng làm
  if (E.k === 'raid' && (E.st === 'warn' || E.st === 'count')) alertBox(() => { txt('Thả tim xin trật tự bỏ qua', -20, -36, 54, GOLD, { a: 'center', f: SIGN, w: 400, max: 760 }); txt(E.st === 'count' ? 'đếm…' : Math.ceil(E.t) + 's', 432, -36, 44, CREAM, { a: 'center', w: 800, max: 110 }); bar(-455, 12, 910, 46, E.likes / E.need, `${Math.min(E.likes, E.need)} / ${E.need} tim`, 28); });
  if (FUN[E.k]) FUN[E.k].hud();
  // thẻ dưới
  const c = O.card, y = 1698; panelC(50, y, 980, 126, 24);
  // dòng dưới: chỉ gợi ý cách chơi; cứ 10 giây hiện 1 lần (4 giây) hiện bảng xếp hạng. Không hiện tin tương tác ở đây nữa
  void c; if (T % 10 > 6 && guests().some(p => p.eat > 0)) { txt('Vua Trà', 80, y + 63, 46, CHILI, { f: SIGN, w: 400, max: 190 }); guests().filter(p => p.eat > 0).sort((a, b) => b.eat - a.eat).slice(0, 3).forEach((p, i) => { const x = 326 + i * 240; ava(p, x, y + 63, 33); txt(`${i + 1}. ${p.short}`, x + 46, y + 46, 25, INK, { w: 700, max: 146 }); txt(p.eat + ' điểm', x + 46, y + 80, 23, CHILI, { w: 600 }); }); }
  else [['bình luận', 'vào ghế ngồi'], ['zo', 'cả quán nâng ly'], ['mời @bạn', 'đãi món'], ['đổi chỗ', 'sang bàn khác'], ['nam / nữ', 'chọn nhân vật'], ['tính tiền', 'ra về']].forEach(([a, b], i) => { const x = 138 + i * 160.8; chip(a, x, y + 43, 25, 146); txt(b, x, y + 90, 20, INK, { a: 'center', w: 500, max: 152 }); });
}

// ---------- NGƯỜI XEM ẢO + BẢNG ĐIỀU KHIỂN ----------
let bots = 0, botAcc = 0; const BN = ['Minh Anh', 'Tuấn Kiệt', 'Bé Na', 'Hoàng Long', 'Thu Trang', 'Chị Hoa Tạp Hoá', 'Quốc Bảo', 'Ngọc Hân', 'Anh Ba Miền Tây', 'Linh Chi', 'Đức Phúc', 'Mai Phương', 'Cô Tư', 'Khánh Vy', 'Hải Đăng', 'Bảo Ngọc'];
const GIFTS = ['Rose', 'Rose', 'Rose', 'Rose', 'Finger Heart', 'Rosa', 'Doughnut', 'Perfume', 'Paper Crane', 'Sunglasses'].map(n => QUA.find(q => q.n === n)).map(q => [q.n, q.c]);
function fake(ev, i, x = {}) { if (i === undefined) i = Math.floor(rnd(Math.max(8, bots))); onRaw({ event: ev, data: Object.assign({ uniqueId: 'thu_' + i, nickname: BN[i % BN.length] + (i >= BN.length ? ' ' + i : '') }, x) }); }
function botStep(dt) { botAcc += dt * bots * .07; while (botAcc > 1) { botAcc--; const r = Math.random(); if (r < .5) fake('chat', undefined, { comment: pickOne(['trà chanh', 'cho 1 ly cô ơi', 'trà sữa', 'trà đá', 'ngon quá', 'zo', 'đuổi', 'nhảy', 'ấm', 'trà đào', 'quán ở đâu vậy cô', 'cho xin cái ghế', 'haha', 'trà tắc', 'mời Minh Anh']) }); else if (r < .8) fake('like', undefined, { likeCount: Math.floor(rnd(1, 15)) }); else if (r < .92) fake('member'); else if (r < .95) fake('follow'); else { const q = pickOne(GIFTS); fake('gift', undefined, { giftName: q[0], diamondCount: q[1], repeatCount: 1, giftType: 0 }); } } }
addEventListener('message', e => { if (window.opener && e.source === window.opener && e.data) { panel = e.source; cmd(e.data); } });
function cmd(m) {
  audio();
  if (m.k === 'cfg') { C = Object.assign(loadCfg(), m.cfg); buildBad(); vol(); goalAt = (Math.floor(stat.xx / C.goal) + 1) * C.goal; }
  if (m.k === 'pause') paused = !paused; if (m.k === 'bots') { bots = m.v; if (!bots) folk.forEach(p => { if (/^thu_/.test(p.id || '') && p.st !== 'out') leave(p); }); } if (m.k === 'fake') fake(m.ev, m.i, m.x); if (m.k === 'say') owner(m.v, 2, 3, 6);
  if (m.k === 'gio') moiGio(); if (m.k === 'ev' && !startEv(m.v)) post({ k: 'log', s: E.k ? '⚠ Đang có sự kiện khác, chờ xong rồi bấm lại.' : '⚠ Quán đang ít khách hoặc chưa ai có món, chưa chạy được sự kiện này.' });
}
addEventListener('pointerdown', () => { audio(); if (AC) AC.resume(); });
setInterval(() => post({ k: 'state', im: stat.ok && Date.now() - nhanT > 45000, stat, folk: folk.length, guests: guests().length, wait: O.q.length + O.ready.length, paused, bots, voices: voices.map(v => v.name) }), 1000);

function selfTest() {
  const r = [], ok = (n, a, b) => { if (a !== b) r.push(`${n}: ${a} khác ${b}`); }; bots = 0; for (const k of EV) C[k] = false; E.k = ''; const c0 = stat.coin, f = (rc, end) => onRaw({ event: 'gift', data: { uniqueId: 'z', nickname: 'Z', giftId: 5655, giftName: 'Rose', giftType: 1, diamondCount: 1, repeatCount: rc, repeatEnd: end } });
  f(1, false); f(3, false); f(7, false); f(7, true); ok('combo', stat.coin - c0, 7); const z = P.get('z'); for (let i = 0; i < 1200; i++) step(1 / 30); ok('đã phục vụ đủ 7 trà chanh', z.eat, 14);
  for (let i = 0; i < 40; i++) fake('chat', 100 + i, { comment: 'hi' }); for (let i = 0; i < 300; i++) step(1 / 30); fake('gift', 999, { giftName: 'G', diamondCount: 30, repeatCount: 2 }); for (let i = 0; i < 1500; i++) step(1 / 30); ok('hết ghế vẫn phục vụ quà', P.get('thu_999').eat, 30);
  for (const [s, w] of [['zo', 1], ['Zô', 1], ['dzôôô', 1], ['123', 1], ['cụng ly', 1], ['do', 1], ['quán ở đó', 0], ['vợ tôi thích', 0], ['trà đá', 0]]) { dzoT = -99; comment(z, s); ok('zo ' + s, dzoT > 0 ? 1 : 0, w); }
  { const a = who({ id: 'kin', name: 'Kin Cho' }); comment(a, 'trà đào'); ok('kín chỗ không hứa trà', !here(a) && /trà đá/.test(O.card.s) ? 1 : 0, 0); }
  for (const p of [...folk]) if (p !== z && p.seat) leave(p); for (let i = 0; i < 400; i++) step(1 / 30);
  const a = who({ id: 'kx', name: 'Khong Xu' }); for (const s of ['trà chanh', 'trà đào', 'trà sữa khổng lồ', 'bao cả quán', 'cho ly trà sữa']) { let mon = 0, tra = 0; if (here(a)) leave(a); for (let i = 0; i < 400; i++) step(1 / 30); comment(a, s); for (let i = 0; i < 900; i++) { step(1 / 30); if ([...O.q, ...O.ready, ...STAFF.map(w => w.o), O.cook && O.cook.o].some(o => o && o.p === a && o.k)) mon = 1; if (a.plates.some(e => !e.k)) tra = 1; } ok('gõ ' + s + ' ra món', mon, 0); ok('gõ ' + s + ' không ra trà', tra, 0); }
  fake('gift', 77, { giftName: 'Doughnut', diamondCount: 30, repeatCount: 1 }); { let mon = 0; for (let i = 0; i < 900; i++) { step(1 / 30); if (P.get('thu_77').plates.some(e => e.k === 4)) mon = 1; } ok('tặng Doughnut ra trà đào', mon, 1); }
  { real().forEach(p => leave(p)); const run = s => { for (let i = 0; i < s * 30; i++) step(1 / 30); }, ru = (n, ...t) => onRaw({ event: 'roomUser', data: { viewerCount: n, topViewers: t.map(i => ({ user: { uniqueId: i } })) } }), at = i => here(P.get(i)) && P.get(i).st !== 'out' ? 1 : 0; run(10);
    for (const i of ['va', 'vb', 'vc']) onRaw({ event: 'member', data: { uniqueId: i, nickname: i } }); run(5); ok('chỉ vào xem chưa ngồi', at('va') + at('vb') + at('vc'), 0);
    for (const i of ['va', 'vb', 'vc']) onRaw({ event: 'chat', data: { uniqueId: i, nickname: i, comment: 'hay' } }); run(12); ok('bình luận thì ngồi', at('va') + at('vb') + at('vc'), 3); ok('ngồi chỉ có trà', ['va', 'vb', 'vc'].some(i => P.get(i).plates.some(e => e.k)) ? 1 : 0, 0);
    ru(3, 'va', 'vb', 'vc'); run(2); ru(3, 'va', 'vb', 'vc'); ok('đang xem thì ở lại', at('va') + at('vb') + at('vc'), 3); ru(2, 'va', 'vc'); run(5); ru(2, 'va', 'vc'); run(.2); ok('người thoát đứng dậy', at('vb'), 0); ok('người khác ở lại', at('va') + at('vc'), 2);
    run(5); ru(0); run(.2); ok('hết người xem', at('va') + at('vc'), 0); }
  { const b = who({ id: 'tr', name: 'Tra' }), dem = (f, s = 15) => { let c = 0; const o = b.plates.reduce((x, e) => x + e.n, 0); f(); for (let i = 0; i < s * 30; i++) step(1 / 30); return b.plates.reduce((x, e) => x + (e.k ? 100 : 1) * e.n, 0) - o; }, on = (ev, x) => () => onRaw({ event: ev, data: Object.assign({ uniqueId: 'tr', nickname: 'Tra' }, x) }), ve = () => { leave(b); b.plates = []; for (let i = 0; i < 400; i++) step(1 / 30); };
    ok('vào xem không có trà', dem(on('member'), 4), 0); ok('tim không có trà', dem(on('like', { likeCount: 5 })), 0); ok('tim chưa được ngồi', b.seat ? 1 : 0, 0); ok('follow chưa được ngồi', (dem(on('follow')), b.seat ? 1 : 0), 0); ok('gõ trà đá không có trà miễn phí', dem(on('chat', { comment: 'cho em trà đá' })), 0); ok('bình luận thì được ngồi', b.seat ? 1 : 0, 1); ok('tặng hoa hồng ra 1 trà chanh', dem(on('gift', { giftName: 'Rose', diamondCount: 1, repeatCount: 1 })), 100); ve();
    ok('bình luận khác không có trà', dem(on('chat', { comment: 'hay' })), 0); ok('bình luận được ngồi', b.seat ? 1 : 0, 1); ok('chia sẻ không ra nước', dem(on('share')), 0); ok('tặng Bắn tim ra 1 trà tắc', dem(on('gift', { giftName: 'Finger Heart', diamondCount: 5, repeatCount: 1 })), 100); }
  { const clr = () => { O_WAIT = []; O.late = []; [...folk].forEach(p => { if (p.seat) leave(p); }); O_WAIT = []; run(12); }, run = s => { for (let i = 0; i < s * 30; i++) step(1 / 30); }, ch = i => onRaw({ event: 'chat', data: { uniqueId: i, nickname: i, comment: 'hay' } }), q = (i, c) => onRaw({ event: 'gift', data: { uniqueId: i, nickname: i, giftName: 'Q' + c, diamondCount: c, repeatCount: 1 } }), gh = i => { const p = P.get(i); return p && p.seat && !p.seat.stand ? 1 : 0; }, dem = (a, n) => { let c = 0; for (let i = 0; i < n; i++) c += gh(a + i); return c; };
    clr(); for (let i = 0; i < SEATS.length; i++) ch('f' + i); run(14); ok('đủ ghế', dem('f', SEATS.length), SEATS.length); run(400); ok('vắng thì ngồi mãi', dem('f', SEATS.length), SEATS.length);
    clr(); for (let i = 0; i < SEATS.length; i++) ch('g' + i); run(4); q('g0', 30); ch('m0'); run(4); ok('chưa đủ 20 giây thì chưa nhường', dem('g', SEATS.length), SEATS.length); run(30); ok('khách mới có ghế', gh('m0'), 1); ok('chỉ 1 người nhường', dem('g', SEATS.length), SEATS.length - 1);
    for (let i = 1; i < 12; i++) ch('m' + i); run(70); ok('khách mới vào hết', dem('m', 12), 12); ok('người tặng quà giữ ghế', gh('g0'), 1);
    goalAt = 1e9; clr(); for (let i = 0; i < SEATS.length; i++) q('h' + i, 5); run(8); for (let i = 0; i < 6; i++) ch('n' + i); run(3); q('nho', 1); q('vua', 99); q('to', 199); run(80); ok('quà to có ghế', gh('to') + gh('vua'), 2); ok('quà bé hơn phải chờ', gh('nho') + dem('n', 6), 0); ok('món vẫn tới người chờ', P.get('to').plates.length + P.get('to').eat > 0 ? 1 : 0, 1); clr(); }
  for (const [s, w] of [['Thanh Tùng', 'm'], ['Thu Trang', 'f'], ['Hoàng Yến', 'f'], ['Chị Hoa Tạp Hoá', 'f'], ['Anh Ba Miền Tây', 'm'], ['Hiếu(MrBue)', 'm'], ['Nguyễn Văn Linh', 'm'], ['Minh Anh', ''], ['user8837261', ''], ['🌸🌸', '']]) ok('đoán ' + s, guessSex(s), w);
  { const p = who({ id: 'thu_sx', name: 'Minh Anh' }); comment(p, 'nữ'); ok('chọn nữ', NV.f.includes(p.ch) ? 1 : 0, 1); comment(p, 'Nam'); ok('chọn nam', NV.m.includes(p.ch) ? 1 : 0, 1); const c = p.ch; comment(p, 'đổi người'); ok('đổi người vẫn là nam', NV.m.includes(p.ch) && p.ch !== c ? 1 : 0, 1); comment(p, 'nữ'); const d = p.ch; comment(p, 'tôi yêu việt nam'); ok('việt nam không đổi', p.ch, d); }
  { DEN = []; O.ban = []; O.sayT = T; for (const n of ['An', 'Bi', 'Cu', 'Do']) onRaw({ event: 'member', data: { uniqueId: 'den_' + n, nickname: n } }); const noi = []; let cu = ''; for (let i = 0; i < 900; i++) { speaking = false; step(1 / 30); if (O.say !== cu) noi.push(cu = O.say); } const t = noi.join(' | '); ok('mời đủ tên', ['An', 'Bi', 'Cu', 'Do'].every(n => t.includes(n)) ? 1 : t, 1); ok('mời có nhắc bình luận', noi.some(s => /ình luận/.test(s)) ? 1 : 0, 1); }
  { const nghe = (ev, x, re, ten) => { DEN = []; O.ban = []; O.sayT = T; const i = 'co_' + ten; onRaw({ event: ev, data: Object.assign({ uniqueId: i, nickname: ten }, x) }); let c = 0, cu = ''; for (let j = 0; j < 450; j++) { if (O.say !== cu && re.test(O.say) && O.say.includes(ten)) c++; cu = O.say; speaking = false; step(1 / 30); } return c ? 1 : 0; }; ok('cảm ơn tim', nghe('like', { likeCount: 3 }, /tim/, 'Xoài'), 1); ok('cảm ơn bình luận', nghe('chat', { comment: 'quán đẹp quá' }, /ảm ơn/, 'Ổi'), 1); ok('cảm ơn follow', nghe('follow', {}, /ảm ơn.*follow/, 'Mít'), 1); }
  for (const [s, w] of [['trà', 0], ['Trà!', 0], ['tra', 0], ['cho em ly trà', 0], ['cho ly tra', 0], ['trà đá', 0], ['tra da', 0], ['trả lại đây', -1], ['kiểm tra', -1], ['trà chanh', 1], ['tra chanh', 1], ['chanh', 1], ['chảnh ghê', -1], ['nước', 1], ['trà tắc', 2], ['tra tac', 2], ['tắc đường quá', -1], ['trà sữa', 3], ['tra sua', 3], ['cho em trà sữa', 3], ['sữa', 3], ['sửa đi', -1], ['trà đào', 4], ['tra dao', 4], ['đào', 4], ['trà sữa khổng lồ', 5], ['tra sua khong lo', 5], ['trà chanh khổng lồ', 6], ['tra chanh khong lo', 6], ['ly khổng lồ', 6], ['không lo đâu', -1], ['bao cả quán', 7], ['bao quán', 7], ['bao nhiêu', -1], ['quán đẹp quá', -1], ['chào cô', -1], ['cả nhà ơi', -1]]) ok('món "' + s + '"', askDish(s), w);
  ok('từ xấu', clean('đồ vcl nhé'), 'đồ *** nhé'); for (const s of SEATS) if (s.p && s.p.seat !== s) r.push('ghế lệch'); for (const p of folk) if (p.seat && p.seat.p !== p) r.push('khách lệch ghế'); if (new Set(folk).size !== folk.length) r.push('khách trùng');
  return r.length ? 'SAI: ' + r.join(' | ') : 'TEST OK';
}
Promise.all([loadImgs(), window.MOBILE ? Promise.race([document.fonts.load('60px Lobster', 'Trà Đá Cô Thắm ạ').catch(() => {}), new Promise(k => setTimeout(k, 4000))]) : document.fonts.load('60px "Bien Quan"', 'Trà Đá Cô Thắm ạ').catch(() => {}), ...['500', '600', '700', '800'].map(w => document.fonts.load(w + ' 24px "Baloo 2"', 'Trà Đá Cô Thắm ạ'))]).then(() => {
  buildBG(); if (Q.has('bots')) bots = +Q.get('bots');
  for (let i = 0; i < Math.min(5, C.npc); i++) { const n = person({ npc: true, ch: ALLC[i * 3 % ALLC.length], stay: rnd(60, 160) }); if (enter(n)) { n.x = n.seat.x; n.y = n.seat.y; n.path = []; n.wish = T + rnd(2, 9); } }
  if (Q.has('pre')) { // kiểm thử: chạy nhanh N giây rồi vẽ 1 khung
    const n = Math.round(+Q.get('pre') * 30), at = n - Math.round(30 * (+Q.get('at') || 2)); let e = '', seen = {}; try { for (let i = 0; i < n; i++) { if (i === at) { if (Q.has('gift')) fake('gift', 3, { giftName: (QUA.find(q => q.c === +Q.get('gift')) || { n: 'Quà lạ' }).n, diamondCount: +Q.get('gift'), repeatCount: 1 }); if (Q.has('ev')) { E.k = ''; e = String(startEv(Q.get('ev'))); } } step(1 / 30); if (E.k) seen[E.k + (E.k === 'raid' ? '.' + E.st : '')] = Math.round(T); } if (Q.has('test')) e = selfTest(); draw(); } catch (x) { e = x.stack; }
    document.title = JSON.stringify({ e, gio: O.gioN || 0, noi: O.say, seen, folk: folk.length, g: guests().length, wait: O.q.length + O.ready.length, wc: folk.filter(p => p.wc).length, stat }); return;
  }
  audio(); connect(); let last = performance.now(), fr = 0; setInterval(() => { stat.fps = fr; fr = 0; }, 1000); let loiT = -99; const baoLoi = (x, o) => { window.LOI = (o || '') + x.message; if (T - loiT > 20) { loiT = T; post({ k: 'log', s: '⚠ Lỗi ' + (o || '') + ': ' + x.message + ' (game tự chạy tiếp)' }); } try { heal(); } catch (e) {} };
  // khung hình nào lỗi thì bỏ qua khung đó, vòng chạy không bao giờ dừng (trước đây 1 lỗi nhỏ làm đứng cả quán)
  const loop = n => { requestAnimationFrame(loop); fr++; const dt = Math.min(.05, Math.max(0, (n - last) / 1000)); last = n; if (!paused) try { step(dt); } catch (x) { baoLoi(x, 'step '); } try { draw(); } catch (x) { baoLoi(x, 'vẽ '); try { for (let i = 0; i < 12; i++) g.restore(); g.globalAlpha = 1; } catch (e) {} } }; requestAnimationFrame(loop);
  setInterval(() => { if (performance.now() - last > 3000 && !paused) try { step(.05); } catch (x) { baoLoi(x, 'step '); } }, 1000); // cửa sổ bị che mà trình duyệt ngừng vẽ: vẫn cho quán chạy
}).catch(e => { g.fillStyle = '#fff'; g.font = '40px sans-serif'; g.fillText(e.message, 40, 200); });
