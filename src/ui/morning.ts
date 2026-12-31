import type { App, Screen } from '../app/app.ts';
import { isRide, DEF, OYSTERS } from '../sim/catalog.ts';
import { STANCE, type Placed, type Stance } from '../sim/day.ts';
import { HAPPENING } from '../sim/happenings.ts';
import { HAND } from '../sim/hands.ts';
import { KIND, KINDS } from '../sim/kinds.ts';
import { EXTRA, GOODS, GOODS_NAME, isHot, JUG, PACKS, packCost, type Goods } from '../sim/lemonade.ts';
import { POSTERS } from '../sim/posters.ts';
import { clamp } from '../sim/rng.ts';
import { WIND_NAME } from '../sim/weather.ts';
import { coach } from './coach.ts';
import { glass } from './glass.ts';
import { cash, fill, h, icon, num, plural, twice, type Kid } from './h.ts';
import { awning, keepPlace, kindFace, skyPic, stepper } from './parts.ts';
import { skyWords, SURE } from './words.ts';

type Tab = 'mix' | 'stock' | 'stalls' | 'bill';
const TART = ['', 'A hint', 'Faint', 'Mild', 'Gentle', 'Bright', 'Tart', 'Sharp', 'Fierce', 'Wild'], SWEET = ['', 'Dry', 'Barely', 'Light', 'Gentle', 'Sweet', 'Very sweet', 'Rich', 'Sticky', 'Syrup'], ICE = ['None', 'One cube', 'Two cubes', 'Three cubes', 'Four cubes', 'Five cubes', 'To the brim'];
const FLAW: Record<string, string> = { sour: 'too sour', sweet: 'too sweet', weak: 'too weak', strong: 'too strong', warm: 'not cold enough', icy: 'too icy', dear: 'too dear' };
/** What was bought since the gate last closed, so that it can go back to the shop. */
export interface Cart { spent: number; got: Record<Goods, number>; day: number; town: number }

export function morning(app: App, open: { build: () => void; stall: (id: number) => void; book: (tab: string) => void }): Screen {
  const g = app.game, W = g.world, sheet = h('section.sheet.morning'), body = h('div.body'), foot = h('div.foot'), p = () => g.pier; sheet.append(awning(), body, foot); if (app.cart.day !== p().day || app.cart.town !== p().town) app.cart = { spent: 0, got: { lemons: 0, sugar: 0, ice: 0, cups: 0 }, day: p().day, town: p().town };
  const f = g.forecast(), S = g.sip(f); let tab: Tab = app.tab && tabs().includes(app.tab) ? app.tab : 'mix', want = 0;
  function tabs(): Tab[] { const t: Tab[] = ['mix', 'stock']; if (g.pier.buildings.some((b) => DEF[b.def].picks) || g.knows('stance')) t.push('stalls'); if (g.knows('posters')) t.push('bill'); return t; }
  const guess = (): number => Math.max(p().town === 0 && p().day === 1 ? 15 : 10, Math.round(g.guessCups(f) / 5) * 5);

  // ---- The board ----
  const board = (): HTMLElement => {
    const lamps = g.has().lamps >= 3, names = ['Morning', 'Afternoon', 'Evening'], n = g.crowd(f), t = g.forecast(1), top = [...KINDS].sort((a, b) => n.by[b] - n.by[a]).slice(0, 3), q = g.happening();
    return h('div.chalk', null, h('div.row', null, h('div.parts', null, f.parts.slice(0, lamps ? 3 : 2).map((s, i) => h('div.part', null, skyPic(app, s, i === 2), names[i]))), h('div.grow', null, h('b.temp', null, `${f.temp}°`), h('div', null, WIND_NAME[f.wind]), h('small.soft', null, SURE[f.sure])), h('div.next', null, h('small.soft', null, 'Tomorrow'), h('div.row', null, app.snap.pic(t.parts[1]), h('b', null, `${t.temp}°`)), h('small.soft', null, SURE[t.sure]))),
      h('div.who', null, top.map((k) => h('span', null, kindFace(app, k), h('b', null, Math.round(n.by[k])), h('small', null, KIND[k].name))), q ? h('span.hap', null, icon('star'), q.h.name) : null));
  };

  // ---- Something on the calendar ----
  const calendar = (): Kid => {
    const q = p().hap; if (!q || !q.told) return null; const H = HAPPENING[q.id], left = q.start - p().day, on = left <= 0, when = left > 1 ? `In ${left} days` : left === 1 ? 'Tomorrow' : H.len > 1 ? `Day ${1 - left} of ${H.len}` : 'Today';
    const done = H.preps.find((x) => x.id === q.prep), more = h('div.col'); if (on && !done) return h('div.note', null, h('b', null, `${when}: ${H.name}. `), H.tip);
    if (done) return h('div.note', null, h('b', null, `${when}: ${H.name}. `), done.id === 'none' ? H.tip : `You chose: ${done.name}. ${done.line}`);
    for (const x of H.preps) { const c = g.prepCost(x.id); more.append(h('button.bill.tap', { disabled: c > p().cash, onclick: () => { if (g.prepare(x.id)) { app.sound.play('coin'); app.changed(); draw(); } } }, h('b', null, x.name), h('span', null, c ? cash(c) : 'Free'), h('span.small', null, x.line))); }
    return h('div.note', null, h('b', null, `${when}: ${H.name}. `), H.tip, more);
  };

  // ---- Lemonade ----
  const mix = (): HTMLElement => {
    const r = p().recipe, jar = h('div.glass'), says = h('div.taste'), hot = () => isHot(r, S), show = (): void => { jar.innerHTML = glass(r, hot()); };
    const word = (): [string, string] => { const k = p().price / g.fairCup(f); return k < 0.62 ? ['A gift', 'low'] : k < 0.84 ? ['Cheap', 'low'] : k < 1.04 ? ['Fair', 'ok'] : k < 1.28 ? ['Dear', 'high'] : ['Very dear', 'bad']; };
    const cost = (): number => { const R = g.rates(), L = Math.max(1, Math.round(r.lemon * (p().works.includes('press') ? 0.8 : 1))); return (packCost('lemons', 1, R.lemons) / 40) * L / JUG + (packCost('sugar', 1, R.sugar) / 40) * r.sugar / JUG + (packCost('ice', 1, R.ice) / 100) * r.ice + packCost('cups', 1, R.cups) / 100 + EXTRA[r.extra].cost; };
    const line = h('small.soft'), w = h('span.tag'), upd = (): void => { const [a, b] = word(); w.textContent = a; w.className = `tag ${b}`; line.textContent = `Costs ${Math.round(cost())}¢ to make`; show(); footer(); app.save(); };
    const dial = (pic: string, name: string, words: string[], key: 'lemon' | 'sugar' | 'ice', lo: number, hi: number, unit: string): HTMLElement => {
      const sub = h('small'), pips = h('div.pips'), put = (): void => { sub.textContent = words[r[key]]; pips.replaceChildren(...Array.from({ length: hi - lo + (lo ? 1 : 0) }, (_, i) => h(`i${i < r[key] - (lo ? lo - 1 : 0) ? '.on' : ''}`))); };
      const s = stepper({ less: `Less ${name.toLowerCase()}`, more: `More ${name.toLowerCase()}`, show: () => r[key], step: (by) => { r[key] = clamp(r[key] + by, lo, hi); app.sound.play(key === 'ice' ? 'ice' : key === 'sugar' ? 'pour' : 'squeeze', 0.5); put(); upd(); }, can: (by) => (by < 0 ? r[key] > lo : r[key] < hi) }); put();
      return h('div.dial', null, app.snap.pic(pic), h('div.lab', null, h('span', null, name, h('em', null, unit)), sub, pips), s.less, s.out, s.more);
    };
    const price = stepper({ less: 'Lower the price', more: 'Raise the price', show: () => cash(p().price), step: (by) => { p().price = clamp(p().price + by * (p().price >= 200 || (by > 0 && p().price >= 200) ? 10 : 5), 5, 600); app.sound.play('tick', 0.6); upd(); } });
    const last = p().last, seen = ((): Kid => { if (!last || !last.cups) return null; const n = last.tally.n, good = n.lovely ?? 0, bad = Object.keys(FLAW).map((k) => [k, (n as Record<string, number>)[k] ?? 0] as const).filter((x) => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 2), q = Math.round((last.cupQ / last.cups) * 100); return h('div.says', null, h('span', { title: 'Average quality yesterday' }, icon('star'), `Yesterday: ${q}`), good ? h('span', null, icon('lovely'), `${good} loved it`) : null, bad.map(([k, c]) => h('span', null, icon(k), `${c} said ${FLAW[k]}`))); })();
    const xs = g.extras, chips = xs.length ? h('div.chips', null, ['', ...xs].map((x) => h(`button.chip.tap${r.extra === x ? '.on' : ''}`, { onclick: () => { r.extra = x; app.sound.play('tick'); draw(); } }, EXTRA[x].name, x ? h('small', null, ` ${EXTRA[x].cost}¢`) : null))) : null; if (r.extra) says.append(EXTRA[r.extra].hint);
    const el = h('div.page', null, seen, h('div.mix', null, jar, h('div', null, dial('lemons', 'Lemons', TART, 'lemon', 1, 9, ' a jug'), dial('sugar', 'Sugar', SWEET, 'sugar', 1, 9, ' a jug'), dial('ice', 'Ice', ICE, 'ice', 0, 6, ' a cup'))), chips, r.extra ? h('div.small.soft', null, EXTRA[r.extra].hint) : null, h('div.price', null, h('div.grow', null, h('div', null, 'Price ', w), line), price.el)); upd(); return el;
  };

  // ---- Stock ----
  const stock = (): HTMLElement => {
    const R = g.rates(), have: Record<Goods, number> = { lemons: p().lemons.reduce((a, b) => a + b, 0), sugar: p().sugar, ice: p().ice, cups: p().cups }, pour = g.canPour(), keep = 4 + g.mods().lemonDays; if (!want) want = Math.max(guess(), 10);
    const cost = (): number => g.stockCost(want), step = (): number => (want >= 200 ? 25 : want >= 60 ? 10 : 5), all = h('button.btn.tap'), draws = (): void => { const c = cost(); fill(all, c === 0 ? ['You have enough'] : ['Buy the lot ', h('b', null, cash(c))]); (all as HTMLButtonElement).disabled = c === 0 || c > p().cash; all.classList.toggle('gold', c > 0); };
    all.addEventListener('click', () => { const was = { ...have }; const c0 = p().cash; if (!g.stockFor(want)) return; app.cart.spent += c0 - p().cash; for (const k of GOODS) app.cart.got[k] += (k === 'lemons' ? p().lemons.reduce((a, b) => a + b, 0) : p()[k]) - was[k]; app.sound.play('coin'); app.changed(); draw(); });
    const n = stepper({ less: 'Fewer cups', more: 'More cups', show: () => num(want), step: (by) => { const s = by < 0 && want === 60 ? 5 : by < 0 && want === 200 ? 10 : step(); want = clamp(Math.round((want + by * s) / s) * s, 5, 1500); draws(); } }); draws();
    const soft = p().lemons[keep - 1] ?? 0, note: Record<Goods, string> = { lemons: soft ? `${soft} go soft tonight` : p().day > 1 && have.lemons ? 'Keep a few days' : '', sugar: '', ice: g.mods().iceKeep > 0.05 ? `${Math.round(g.mods().iceKeep * 100)}% lasts` : 'Melts tonight', cups: '' };
    const rows = GOODS.map((k) => { const r = R[k], t = r <= 0.85 ? h('span.tag', null, 'Cheap') : r >= 1.2 ? h('span.tag.bad', null, 'Dear') : null; return h('div.goods', null, app.snap.pic(k), h('div', null, h('b', null, num(have[k])), h('small', null, t ?? note[k] ?? GOODS_NAME[k])), PACKS[k].map(([size], i) => { const c = packCost(k, i, r); return h('button.pack.tap', { disabled: c > p().cash, 'aria-label': `Buy ${size} ${GOODS_NAME[k].toLowerCase()} for ${cash(c)}`, onclick: () => { if (g.buy(k, i)) { app.cart.spent += c; app.cart.got[k] += size; app.sound.play('coin', 0.7); app.changed(); draw(); } } }, `+${size}`, h('small', null, cash(c))); })); });
    const back = app.cart.spent ? h('button.btn.plain.slim.tap', { onclick: () => { p().cash += app.cart.spent; for (const k of GOODS) { const q = app.cart.got[k]; if (k === 'lemons') { p().lemons[0] = Math.max(0, p().lemons[0] - q); } else p()[k] = Math.max(0, p()[k] - q); app.cart.got[k] = 0; } app.cart.spent = 0; app.sound.play('paper'); app.changed(); draw(); } }, icon('undo'), `Return it all, ${cash(app.cart.spent)}`) : null;
    const order = W.crew.length ? h('label.check', null, h('input', { type: 'checkbox', checked: p().order.on, onchange: (e: Event) => { p().order.on = (e.target as HTMLInputElement).checked; p().order.cups = want; if (!p().order.on) p().order.follow = false; app.save(); draw(); } }), h('span', null, `Order for ${num(p().order.on ? p().order.cups : want)} cups every morning`)) : null, follow = p().order.on ? h('label.check', null, h('input', { type: 'checkbox', checked: p().order.follow, onchange: (e: Event) => { p().order.follow = (e.target as HTMLInputElement).checked; app.save(); } }), h('span', null, 'Set the ice by the heat')) : null;
    const lend = g.broke ? h('div.note.alert', null, 'Short of money? The corner shop will put it on the slate, and keep a quarter of what you take until it is paid.', h('br'), h('button.btn.slim.tap', { onclick: () => { const n2 = g.borrow(); app.sound.play('coin'); void n2; app.changed(); draw(); } }, 'Buy on the slate')) : p().slate ? h('div.small.soft', null, `On the slate: ${cash(p().slate)}. A quarter of each day goes to the shop.`) : null;
    return h('div.page', null, lend, h('div.lot', null, h('div.grow', null, h('div', null, 'Enough for'), h('small.soft', null, `A good guess: ${guess()}`)), n.el, h('span.soft', null, 'cups')), all, h('div.have', null, pour.cups ? h('span', null, 'You can pour ', h('b', null, plural(pour.cups, 'cup')), pour.cups < 1e6 ? `. ${GOODS_NAME[pour.first]} run${pour.first === 'sugar' || pour.first === 'ice' ? 's' : ''} out first.` : '') : 'Nothing to pour yet.'), rows, back, order, follow);
  };

  // ---- Stalls ----
  const by = g.crowd(f).by, pickRow = (b: Placed, look: boolean): HTMLElement => {
    const d = DEF[b.def], cur = b.def === 'sweet' ? b.next ?? b.pick : b.pick, q = d.picks!.find((x) => x.id === cur)!, who = b.id === p().post ? 'You' : b.hand ? HAND[b.hand].name.split(' ')[0] : '';
    return h(`div.pickrow${look ? '.look' : ''}`, null, h('button.tap', { onclick: () => open.stall(b.id), 'aria-label': d.name }, app.snap.building(b.def, b.level, b.paint)), h('div', null, h('div.row', null, h('b.grow', null, d.name), who ? h('small.soft', null, who) : null), h('div.small.soft', null, d.ask), h('div.opts', null, d.picks!.map((x) => h(`button.opt.tap${x.id === cur ? '.on' : ''}`, { onclick: () => { g.setPick(b.id, x.id); app.sound.play('tick'); app.changed(); draw(); } }, x.name))), h('div.small.soft', null, b.def === 'oyster' ? `${q.hint} ${cash(Math.round(OYSTERS[cur] * 185 * g.rates().oyster))} this morning.` : q.hint)));
  };
  let all = false; const stalls = (): HTMLElement => {
    const look = first, rest = p().buildings.filter((b) => DEF[b.def].picks && !look.includes(b.id)), el = h('div.page'); if (g.knows('stance')) el.append(h('div.row.stance', null, h('div.grow', null, h('b', null, 'Prices on the pier'), h('div.small.soft', null, 'Everything but the lemonade')), (Object.keys(STANCE) as Stance[]).map((s) => h(`button.opt.tap${p().stance === s ? '.on' : ''}`, { onclick: () => { p().stance = s; app.sound.play('tick'); app.save(); draw(); } }, STANCE[s].name))));
    const L = look.map((id) => g.find(id)).filter((b): b is Placed => !!b); if (L.length) el.append(h('h3.sec', null, icon('eye'), 'Worth a look today'), ...L.map((b) => pickRow(b, true))); if (rest.length) { const n = rest.length; if (L.length && n > 1 && !all) el.append(h('button.btn.plain.wide.tap', { onclick: () => { all = true; draw(); } }, `Show the other ${n}`)); else el.append(...rest.map((b) => pickRow(b, false))); }
    return el;
  };
  const first = g.worthALook().map((b) => b.id); void by; void isRide;

  // ---- The bill ----
  const bill = (): HTMLElement => h('div.page', null, h('div.small.soft', null, 'One poster a day. People tire of a poster they have just seen.'), POSTERS.filter((q) => q.id === 'plain' || g.knows(`poster:${q.id}`)).map((q) => { const x = g.posterFit(q.id, f), c = g.posterCost(q.id), on = p().poster === q.id, fit = !x.ready ? ['bad', 'Not ready'] : x.fresh < 0.55 ? ['bad', 'Seen it'] : x.suit >= 1 ? ['gold', 'Just the day'] : x.suit >= 0.7 ? ['', 'Suits today'] : x.suit >= 0.4 ? ['bad', 'Poor day for it'] : ['bad', 'Wrong day']; return h(`button.bill.tap${on ? '.on' : ''}`, { disabled: !x.ready || c > p().cash, onclick: () => { p().poster = q.id; app.sound.play('paste'); app.changed(); draw(); } }, h('b', null, q.name), h('span', null, q.id === 'plain' ? '' : c ? cash(c) : 'Free'), h('span.small', null, q.line, ' ', q.id === 'plain' ? null : h(`span.tag${fit[0] ? `.${fit[0]}` : ''}`, null, fit[1]), h('br'), !x.ready ? `Needs: ${q.needs.toLowerCase()}` : q.id === 'plain' ? '' : `Best for: ${q.when.toLowerCase()}`)); }));

  const NAMES: Record<Tab, string> = { mix: 'Lemonade', stock: 'Stock', stalls: 'Stalls', bill: 'Poster' }, main = h('button.btn.coral.main.big.tap'), build = h('button.btn.navy.big.tap', { onclick: open.build, 'aria-label': 'Build' }, icon('hammer'), 'Build');
  let sure = false; main.addEventListener('click', () => { const n = g.canPour().cups; if (n < 6 && !sure) { if (tab !== 'stock' && !(p().cash < 40 && !g.broke)) { go('stock'); return; } sure = true; footer(); return; } app.open(); });
  function footer(): void { const n = g.canPour().cups, dry = n < 6; if (dry && tab !== 'stock' && !sure) fill(main, app.snap.pic('lemons'), 'Buy stock'); else if (dry && !sure) fill(main, 'Open with nothing?'); else if (sure && dry) fill(main, 'Yes, open anyway'); else fill(main, 'Open the gate'); main.classList.toggle('plain', dry && tab === 'stock' && !sure); main.classList.toggle('coral', !(dry && tab === 'stock' && !sure)); build.classList.toggle('dot', W.fresh.some((x) => DEF[x] || x === 'planks' || !x.includes(':'))); (build as HTMLElement).hidden = !g.knows('bench') && !g.knows('planks'); }
  function go(t: Tab): void { tab = app.tab = t; sure = false; app.sound.play('tick'); body.scrollTop = 0; draw(); }
  function draw(): void {
    keepPlace(body, () => { const T = tabs(), tip = coach(app, tab); const bar = h('div.tabs', { role: 'tablist' }, T.map((t) => h(`button.tap${t === tab ? '.on' : ''}${(t === 'stalls' && first.length) || (t === 'stock' && g.canPour().cups < 6) || (t === 'bill' && !W.told.includes('bill')) ? '.dot' : ''}`, { role: 'tab', 'aria-selected': t === tab, onclick: () => { if (t === 'bill' && !W.told.includes('bill')) W.told.push('bill'); go(t); } }, NAMES[t]))); fill(body, tip ? h('div.note.coach', null, tip) : null, calendar(), board(), bar, tab === 'mix' ? mix() : tab === 'stock' ? stock() : tab === 'stalls' ? stalls() : bill()); }); foot.replaceChildren(build, main); footer(); app.fit();
  }
  draw(); void twice; void skyWords; const post = g.find(p().post) ?? p().buildings[0]; if (post) app.look2(g.mid(post) + (app.view.tall ? 0.6 : 0.2), app.view.tall ? 1.02 : 1.1, post.side * 0.9);
  return { id: 'morning', el: sheet, dock: true, refresh: draw, tap: (x, y) => { const b = app.hit(x, y); if (b) open.stall(b.p.id); }, key: (k) => { if (k === 'Enter' || k === ' ') { main.click(); return true; } if (k === 'b' && !build.hidden) { open.build(); return true; } const T = tabs(), i = +k - 1; if (T[i]) { go(T[i]); return true; } return false; } };
}
