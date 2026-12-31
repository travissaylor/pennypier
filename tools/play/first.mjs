// node tools/play/first.mjs <size...>: plays the first day in each size at once, and keeps a picture of every screen.
import { launch } from './lib.mjs';
await Promise.all((process.argv.length > 2 ? process.argv.slice(2) : ['tall']).map(async (size) => {
  const P = await launch('chromium', size), n = (s) => `d1-${size}-${s}`; await P.open(); await P.shot(n('0title'), 500); await P.say('Play'); await P.shot(n('1mix'), 900); await P.say('Buy stock'); await P.shot(n('2stock'), 300); await P.say('Buy the lot'); await P.shot(n('3bought'), 300); await P.say('Open the gate'); await P.tap(P.page.locator('.speeds button').nth(3)); await P.wait(4000); await P.shot(n('4day'), 100); await P.wait(4500); await P.shot(n('5day'), 100);
  await P.ev(() => { const a = window.pennypier; a.act({ k: 'bell' }); while (a.day && a.day.t < a.day.len) a.day.step(); }); await P.wait(300); await P.say('Count the till').catch(() => 0); await P.shot(n('7eve'), 1500); await P.say(/news/).catch(() => 0); await P.shot(n('8news'), 400); await P.done();
}));
