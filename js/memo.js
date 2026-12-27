// The little ringed planet in the corner. By itself, it keeps saying things about remembering and forgetting.
export const LINK = 'https://link.thine.com/?c=neverforgetagain';
export const QUOTES = [ // add or change lines here: [quote, who said it]
  ['Nothing is ever really lost to us as long as we remember it.', 'L. M. Montgomery'],
  ['God gave us memory so that we might have roses in December.', 'J. M. Barrie'],
  ['The true art of memory is the art of attention.', 'Samuel Johnson'],
  ['Memory… is the diary that we all carry about with us.', 'Oscar Wilde'],
  ['We have all forgot more than we remember.', 'Thomas Fuller'],
  ['Lord, keep my memory green.', 'Charles Dickens'],
  ['A liar should have a good memory.', 'Quintilian'],
  ['The life of the dead is placed in the memory of the living.', 'Cicero'],
  ['You didn’t forget. You just had too much to carry.'],
  ['The best ideas always arrive when you have no pen.'],
  ['Someone told you something important today. What was it?'],
  ['Half of love is remembering the small things.'],
  ['Starlight is old light. So is every memory.'],
  ['The universe is huge. So is your to-do list.'],
  ['You remembered the song. You forgot why you walked in.'],
  ['Forgetting is human. Losing it is optional.']
];
// timing, in seconds: the first quote, how long each stays, and the shortest and longest wait before the next
export const TIMES = { first: 4, stay: 15, min: 300, max: 480 };
const $ = id => document.getElementById(id);
export const state = { due: 0, left: 0, at: 0, over: false, last: -1 };
const gap = () => (TIMES.min + Math.random() * (TIMES.max - TIMES.min)) * 1000;
// a shuffled deck, kept between visits, so nothing repeats until every quote has been shown
let deck = []; try { deck = (JSON.parse(localStorage.getItem('spaceit-memo') || '[]')).filter(i => QUOTES[i]); } catch { }
function next() {
  if (!deck.length) { deck = QUOTES.map((_, i) => i); for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; } if (deck[0] === state.last) deck.push(deck.shift()); }
  const i = state.last = deck.shift(); try { localStorage.setItem('spaceit-memo', JSON.stringify(deck)); } catch { } return QUOTES[i];
}
export function show() {
  const [q, who] = next(), a = $('memo-a'), box = $('memo-q'); a.href = LINK; a.querySelector('q').textContent = q; a.querySelector('cite').textContent = who || ''; a.querySelector('cite').hidden = !who;
  box.hidden = false; box.style.animation = 'none'; box.offsetWidth; box.style.animation = ''; $('memo').classList.add('on'); state.left = TIMES.stay * 1000; state.at = performance.now();
}
export function hide() { $('memo-q').hidden = true; $('memo').classList.remove('on'); state.left = 0; state.over = false; state.due = Date.now() + gap(); }
export function start(free) {
  if (!$('memo-b')) return; // an older cached page
  const box = $('memo-q'); $('memo-b').href = LINK; $('memo-x').onclick = hide; $('memo-a').addEventListener('click', () => setTimeout(hide, 300));
  // pointing at the planet brings up a quote, and it stays while the mouse is on the planet or the quote
  const b = $('memo-b'); let touch = false; b.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; });
  for (const x of [b, box]) { x.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; if (box.hidden && free()) show(); state.over = true; }); x.addEventListener('pointerleave', () => { if (state.over) state.left = Math.min(state.left, 5000); state.over = false; }); }
  b.addEventListener('click', e => { if (touch && box.hidden) { e.preventDefault(); show(); } }); // phones have no hover: first tap shows the quote, the next one opens the link
  setInterval(() => {
    const now = performance.now(), dt = Math.min(now - state.at, 3000); state.at = now; if (document.hidden) return; const ok = free(); if (!state.due) { if (ok) state.due = Date.now() + TIMES.first * 1000; return; }
    if (!box.hidden) { if (!ok) return hide(); if (!state.over && !box.contains(document.activeElement)) { state.left -= dt; if (state.left <= 0) hide(); } } else if (ok && Date.now() >= state.due) show();
  }, 500);
}
