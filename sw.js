/* 漢字スイーツ 서비스 워커 — 한 번 열면 오프라인에서도 플레이 (tools/release.py가 VERSION을 자동으로 올림) */
const VERSION = 'v25-20261214-4f670d6c';
const CACHE = 'kanjisweets-' + VERSION, FONT_CACHE = 'kanjisweets-fonts';
const FILES = ["./", "index.html", "manifest.webmanifest", "logo.png", "audio/words.mp3", "audio/ex.mp3", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/px-tools.png", "icons/px-chair.png", "icons/px-clock.png", "icons/px-money.png", "icons/px-crown.png", "icons/px-book.png", "icons/px-speaker.png", "icons/px-people.png", "icons/px-trophy.png", "icons/px-cake.png", "icons/px-roll.png"];
self.addEventListener('install', e => {
  // 파일 하나가 없어도 나머지는 저장되게 하나씩 저장
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => c.add(f)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 예전 버전 캐시(예전 이름 kanji-sweets-… 포함) 모두 지우기
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FONT_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* 오프라인인데 아직 받지 않은 글꼴 조각: 글자 없는 작은 글꼴로 대신 → 오류 없이 다음 글꼴로 표시 */
const EMPTY_FONT = 'd09GMgABAAAAAAEEAAoAAAAAAlQAAAC9AAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAABmAALAoYNAE2AiQDBAsEAAQgBVoHJBu7AQCeBU7ZPKLzCi0KoRM/yHrwch3G8+C977lJ/h74gUdLC9hquviV87ahoLiPW3AccYinIKJG51U8y9mCQ+gB1z5sujITzpS4BR6y7Ukm6qalmiEfaYRPQvoNFFQcVcFRc0VRoHd6F0BAQdAwAjSQtsjCfT6fA0H4msXGv0D9gW/l/sEdb+aoCgj11iMD+TMXAEAyIIgmoAAAoHkVECMEFBMjVdpMzC2zi7XztkwnUQupaTkeV9o1pA2hFgA=';
function offlineFont(url) {
  if (url.hostname === 'fonts.googleapis.com') return new Response('', { headers: { 'Content-Type': 'text/css' } });
  const bin = atob(EMPTY_FONT), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Response(u8, { headers: { 'Content-Type': 'font/woff2', 'Access-Control-Allow-Origin': '*' } });
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate') {   // 게임 화면: 새 버전 우선, 오프라인이면 저장본
      e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put('index.html', c)); } return r; })
        .catch(() => caches.match('index.html')));
      return;
    }
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; })));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {   // 글꼴: 저장본 먼저, 뒤에서 갱신
    e.respondWith(caches.open(FONT_CACHE).then(c => c.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit || offlineFont(url));
      return hit || net; })));
  }
});
