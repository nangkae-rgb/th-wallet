// 태국 지갑 오프라인 지원
// 앱을 고칠 때마다 아래 버전 숫자를 올리면 폰이 새 파일을 받아옵니다.
var CACHE = "th-wallet-v25";
var FILES = ["./", "./index.html", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];

// GitHub Pages의 HTTP 캐시(max-age=600)를 건너뛰고 서버에서 새 파일을 받는다
function fresh(u) {
  if (typeof u === "string") return new Request(u, { cache: "reload" });
  return new Request(u.url, { cache: "reload", credentials: "same-origin" });
}

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(FILES.map(fresh));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // 폰트 등 외부는 브라우저에 맡김
  // 화면(index)은 인터넷이 되면 캐시를 건너뛰고 최신을 받고, 안 되면 저장된 것을 씀
  if (e.request.mode === "navigate" || url.pathname.endsWith("index.html") || url.pathname.endsWith("/")) {
    e.respondWith(
      fetch(url.href, { cache: "reload", credentials: "same-origin" }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
        }
        return res;
      }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }
  // 아이콘 등은 저장된 것 먼저, 없으면 받아서 저장
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      });
    })
  );
});
