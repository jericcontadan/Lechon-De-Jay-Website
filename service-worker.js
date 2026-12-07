/* =====================================================================
	 Lechon De Jay | service-worker.js
	 Caches the site so it works offline and can be installed as an app.
	 Sections: 1 Files to cache · 2 Install · 3 Activate · 4 Fetch
	 All paths are relative, so the site also works under /Lechon-De-Jay-Website/ on GitHub Pages.
	 ===================================================================== */

/* ===== 1. Files to cache =====
	 When you add, rename or change a file, update this list and raise CACHE_VERSION
	 so visitors get the new files. */
const CACHE_VERSION = "v1";
const CACHE_NAME = `lechon-de-jay-${CACHE_VERSION}`;
const PRECACHE_FILES = [
	"./",
	"./about.html",
	"./admin.html",
	"./cart.html",
	"./contact.html",
	"./event.html",
	"./gallery.html",
	"./index.html",
	"./login.html",
	"./menu.html",
	"./order.html",
	"./orders.html",
	"./profile.html",
	"./register.html",
	"./reserve.html",
	"./style.css",
	"./script.js",
	"./manifest.webmanifest",
	"./assets/budget-meal.jpg",
	"./assets/crew-meal-150.jpg",
	"./assets/crew-meal-180.jpg",
	"./assets/crew-meal-200.jpg",
	"./assets/curly-fries.jpg",
	"./assets/fruit-salad.jpg",
	"./assets/gallery-celebration.jpg",
	"./assets/gallery-curly-fries.jpg",
	"./assets/gallery-lechon-meal.jpg",
	"./assets/gallery-staff.jpg",
	"./assets/gallery-store.jpg",
	"./assets/gallery-whole-lechon.jpg",
	"./assets/home-meals.jpg",
	"./assets/home-snacks.jpg",
	"./assets/home-whole-lechon.jpg",
	"./assets/icon-192.png",
	"./assets/icon-512.png",
	"./assets/lechon-bites.jpg",
	"./assets/lechon-deleche.jpg",
	"./assets/lechon-gigantic.jpg",
	"./assets/lechon-jumbo.jpg",
	"./assets/lechon-large.jpg",
	"./assets/lechon-medium1.jpg",
	"./assets/lechon-medium2.jpg",
	"./assets/lechon-oversized.jpg",
	"./assets/lechon-paksiw.jpg",
	"./assets/lechon-regular.jpg",
	"./assets/lechon-superjumbo.jpg",
	"./assets/lechon-titan.jpg",
	"./assets/lechon-xl.jpg",
	"./assets/lechon-xxl.jpg",
	"./assets/loaded-nachos.jpg",
	"./assets/logo.jpg",
	"./assets/mascot.png",
	"./assets/refreshments.jpg",
	"./assets/unli-rice-meal.jpg"
];

/* ===== 2. Install: save every file in the list ===== */
self.addEventListener("install", (event) => {
	event.waitUntil(
		caches.open(CACHE_NAME)
			.then((cache) => cache.addAll(PRECACHE_FILES))
			.then(() => self.skipWaiting())
	);
});

/* ===== 3. Activate: remove caches from older versions ===== */
self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches.keys()
			.then((names) => Promise.all(
				names
					.filter((name) => name.startsWith("lechon-de-jay-") && name !== CACHE_NAME)
					.map((name) => caches.delete(name))
			))
			.then(() => self.clients.claim())
	);
});

/* ===== 4. Fetch =====
	 Pages, CSS and JS: network first so updates show right away, cached copy when offline.
	 Images: cache first because they rarely change.
	 Other websites (Google Fonts, Maps, Facebook) are left to the browser. */
function saveCopy(request, response) {
	if (response && response.ok && response.type === "basic") {
		const copy = response.clone();
		caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
	}
	return response;
}

function networkFirst(request) {
	return fetch(request)
		.then((response) => saveCopy(request, response))
		.catch(() => caches.match(request, { ignoreSearch: true }).then((cached) => {
			if (cached) return cached;
			// Offline and the page is not cached: show the home page instead.
			if (request.mode === "navigate") return caches.match("./index.html");
			return Response.error();
		}));
}

function cacheFirst(request) {
	return caches.match(request).then((cached) => cached
		|| fetch(request).then((response) => saveCopy(request, response)));
}

self.addEventListener("fetch", (event) => {
	const request = event.request;
	if (request.method !== "GET") return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	if (request.destination === "image") {
		event.respondWith(cacheFirst(request));
	} else {
		event.respondWith(networkFirst(request));
	}
});
