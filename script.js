/* =====================================================================
	 Lechon De Jay | script.js
	 Shared: size data · saved orders storage · menu settings (prices, sold out) · Manila date/time helpers
	 Sections: 1 Form validation · 2 Menu category filter · 3 Order forms · 4 Size calculators · 5 Saved order tracker · 6 Admin dashboard (+ menu availability) · 7 Store status · 8 Shared scroll and header effects · 9 Menu page availability · 10 Ask Jay chat · 11 Service worker (installable app)
	 ===================================================================== */

/* ===== Lechon size calculator data ===== */
const LECHON_SIZE_DATA = [
	{ name: "De Leche", serves: "15–20", maxGuests: 20, price: 11000 },
	{ name: "Regular", serves: "25–30", maxGuests: 30, price: 12000 },
	{ name: "Medium 1", serves: "30–35", maxGuests: 35, price: 12500 },
	{ name: "Medium 2", serves: "35–40", maxGuests: 40, price: 13000 },
	{ name: "Large", serves: "45–50", maxGuests: 50, price: 14000 },
	{ name: "X-Large", serves: "55–60", maxGuests: 60, price: 15000 },
	{ name: "XX-Large", serves: "60–65", maxGuests: 65, price: 16000 },
	{ name: "Jumbo", serves: "65–70", maxGuests: 70, price: 17000 },
	{ name: "Super Jumbo", serves: "75–80", maxGuests: 80, price: 18000 },
	{ name: "Oversized", serves: "85–90", maxGuests: 90, price: 19000 },
	{ name: "Gigantic", serves: "100–110", maxGuests: 110, price: 21000 },
	{ name: "Titan", serves: "110–130", maxGuests: 130, price: 23000 }
];

const ORDERS_STORAGE_KEY = "lechonDeJayOrders";
const ORDER_STATUSES = ["Pending", "Confirmed", "Ready", "Completed"];

function readSavedOrders() {
	const stored = localStorage.getItem(ORDERS_STORAGE_KEY);
	if (!stored) return [];
	const orders = JSON.parse(stored);
	if (!Array.isArray(orders)) throw new Error("Saved order data is not a list.");
	return orders;
}

function writeSavedOrders(orders) {
	localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
}

/* ===== Shared menu settings (admin prices and sold-out flags) ===== */
const MENU_STORAGE_KEY = "lechonDeJayMenu";
const MENU_PRICE_MAX = 100000;

// Regular menu items with their default prices. Whole lechon sizes come from LECHON_SIZE_DATA.
const MENU_ITEMS = [
	{ name: "Budget Meal", category: "Meals", price: 99 },
	{ name: "Lechon Paksiw", category: "Meals", price: 149 },
	{ name: "Lechon Meal with Unli Rice", category: "Meals", price: 129 },
	{ name: "Crew Meal: Rice + Lechon", category: "Meals", price: 150 },
	{ name: "Crew Meal: Rice + Lechon + Vegetable", category: "Meals", price: 180 },
	{ name: "Crew Meal: Rice + Lechon + Vegetable + Dessert", category: "Meals", price: 200 },
	{ name: "Curly Fries Platter", category: "Snacks & Sides", price: 249 },
	{ name: "Crazy Loaded Nachos", category: "Snacks & Sides", price: 179 },
	{ name: "Fruit Salad", category: "Desserts & Drinks", price: 79 },
	{ name: "Refreshments", category: "Desserts & Drinks", price: 79 },
	{ name: "Lechon Bites", category: "Add-ons", price: 30 },
	{ name: "Cheese Sauce", category: "Add-ons", price: 50 }
];

// Saved settings look like { "item:Fruit Salad": { price: 85, soldOut: true }, "lechon:Regular": { ... } }.
// Only items that differ from the defaults are stored.
function menuKey(kind, name) {
	return `${kind}:${name}`;
}

function readMenuSettings() {
	try {
		const stored = localStorage.getItem(MENU_STORAGE_KEY);
		if (!stored) return {};
		const settings = JSON.parse(stored);
		return settings && typeof settings === "object" && !Array.isArray(settings) ? settings : {};
	} catch (error) {
		// Broken or blocked storage falls back to the default menu.
		return {};
	}
}

function writeMenuSettings(settings) {
	localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(settings));
}

function isValidMenuPrice(price) {
	return Number.isInteger(price) && price >= 1 && price <= MENU_PRICE_MAX;
}

// Returns a copy of a default entry with the saved price and sold-out flag applied.
function applyMenuSetting(entry, kind, settings) {
	const key = menuKey(kind, entry.name);
	const saved = settings[key];
	const savedPrice = saved ? Number(saved.price) : NaN;
	return {
		...entry,
		kind,
		key,
		basePrice: entry.price,
		price: isValidMenuPrice(savedPrice) ? savedPrice : entry.price,
		soldOut: Boolean(saved && saved.soldOut === true)
	};
}

// Lechon sizes and menu items with current prices; use these instead of the raw lists.
function getLechonSizes(settings = readMenuSettings()) {
	return LECHON_SIZE_DATA.map((size) => applyMenuSetting(size, "lechon", settings));
}

function getMenuItems(settings = readMenuSettings()) {
	return MENU_ITEMS.map((item) => applyMenuSetting(item, "item", settings));
}

// Suggests the smallest available lechon for a guest count (used by the calculators and Ask Jay).
// Returns null when every size is sold out.
function recommendLechonSize(guestCount, sizes = getLechonSizes()) {
	const availableSizes = sizes.filter((size) => !size.soldOut);
	if (availableSizes.length === 0) return null;
	const idealSize = sizes.find((size) => guestCount <= size.maxGuests) || sizes[sizes.length - 1];
	const size = availableSizes.find((availableSize) => guestCount <= availableSize.maxGuests)
		|| availableSizes[availableSizes.length - 1];
	return { size, idealSize, tooManyGuests: guestCount > size.maxGuests };
}

function formatMoney(amount) {
	const numericAmount = Number(amount);
	return `₱${(Number.isFinite(numericAmount) ? numericAmount : 0).toLocaleString("en-PH")}`;
}

// Adds or removes the "Sold out" badge inside a card or photo container.
function setSoldOutBadge(container, soldOut) {
	if (!container) return;
	let badge = container.querySelector(".badge-sold-out");
	if (soldOut && !badge) {
		badge = document.createElement("span");
		badge.className = "badge badge-sold-out";
		badge.textContent = "Sold out";
		container.prepend(badge);
	} else if (!soldOut && badge) {
		badge.remove();
	}
}

/* ===== Shared Manila date and time helpers ===== */
const MANILA_TIME_ZONE = "Asia/Manila";
const RESERVATION_NOTICE_DAYS = 2;

// Today's date in Manila as "YYYY-MM-DD", whatever the visitor's own time zone is.
function manilaDateString(date = new Date()) {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: MANILA_TIME_ZONE,
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).formatToParts(date);
	const part = (type) => parts.find((value) => value.type === type)?.value || "";
	return `${part("year")}-${part("month")}-${part("day")}`;
}

// Minutes since midnight in Manila (e.g. 2:30 PM → 870).
function manilaMinutesNow(date = new Date()) {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: MANILA_TIME_ZONE,
		hour: "2-digit",
		minute: "2-digit",
		hourCycle: "h23"
	}).formatToParts(date);
	const hour = Number(parts.find((part) => part.type === "hour")?.value || 0) % 24;
	const minute = Number(parts.find((part) => part.type === "minute")?.value || 0);
	return hour * 60 + minute;
}

// Adds whole days to a "YYYY-MM-DD" string and returns a new "YYYY-MM-DD" string.
function addDaysToDateString(dateString, days) {
	const [year, month, day] = String(dateString).split("-").map(Number);
	return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

// Converts a time slot label such as "2:00 PM" to minutes since midnight, or null.
function timeSlotToMinutes(label) {
	const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(String(label).trim());
	if (!match) return null;
	const hour = (Number(match[1]) % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
	return hour * 60 + Number(match[2]);
}

// True when the slot is today (Manila time) and its start time has already passed.
function isPastTimeSlot(dateString, timeLabel, now = new Date()) {
	if (!dateString || dateString !== manilaDateString(now)) return false;
	const minutes = timeSlotToMinutes(timeLabel);
	return minutes !== null && minutes <= manilaMinutesNow(now);
}

// "2026-12-08" → "Tue, Dec 8, 2026" (Manila time).
function formatDisplayDate(dateString) {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateString))) return String(dateString || "");
	return new Intl.DateTimeFormat("en-PH", {
		timeZone: MANILA_TIME_ZONE,
		weekday: "short",
		month: "short",
		day: "numeric",
		year: "numeric"
	}).format(new Date(`${dateString}T12:00:00+08:00`));
}

// Minutes since midnight → "2:20 PM".
function minutesToTimeLabel(totalMinutes) {
	const hour24 = Math.floor(totalMinutes / 60) % 24;
	const minute = totalMinutes % 60;
	return `${hour24 % 12 || 12}:${String(minute).padStart(2, "0")} ${hour24 < 12 ? "AM" : "PM"}`;
}

/* ===== Estimated ready time (receipt and order tracker) ===== */
const MEAL_READY_MINUTES = 20;

// Meals: about 20 minutes after the chosen time slot opens. Lechon and events: on the chosen date.
function estimateReadyTime(order) {
	if (!order || !order.date) return "";
	const date = formatDisplayDate(order.date);
	if (order.type === "order") {
		const minutes = timeSlotToMinutes(order.time);
		return minutes === null ? `On ${date}` : `About ${minutesToTimeLabel(minutes + MEAL_READY_MINUTES)} on ${date}`;
	}
	const timeNote = order.time ? `, for your ${order.time} ${order.type === "event" ? "service time" : "pickup"}` : "";
	return `On ${date}${timeNote}`;
}

// Earliest date a form accepts: reservations need notice, other forms allow today.
function earliestDateForForm(form) {
	const today = manilaDateString();
	return form && form.dataset.orderType === "reservation"
		? addDaysToDateString(today, RESERVATION_NOTICE_DAYS)
		: today;
}

/* ===== 1. Form validation ===== */
document.addEventListener("DOMContentLoaded", () => {
	const validationPages = ["register", "login", "contact", "reserve", "event", "order", "profile"];
	const page = document.body ? document.body.dataset.page : "";

	if (!validationPages.includes(page)) return;

	const forms = document.querySelectorAll("form.form-box");
	if (forms.length === 0) return;

	let fieldId = 0;
	const errorElements = new WeakMap();

	function getErrorElement(control) {
		let error = errorElements.get(control);
		if (error) return error;

		if (!control.id) {
			fieldId += 1;
			control.id = `form-field-${fieldId}`;
		}

		error = document.createElement("span");
		error.id = `${control.id}-error`;
		error.className = "field-error";
		error.setAttribute("aria-live", "polite");
		error.setAttribute("aria-atomic", "true");

		const label = control.closest("label");
		const isChoice = control.type === "checkbox" || control.type === "radio";
		if (label && isChoice) {
			label.insertAdjacentElement("afterend", error);
		} else {
			control.insertAdjacentElement("afterend", error);
		}

		const describedBy = (control.getAttribute("aria-describedby") || "")
			.split(/\s+/)
			.filter(Boolean);
		if (!describedBy.includes(error.id)) describedBy.push(error.id);
		control.setAttribute("aria-describedby", describedBy.join(" "));
		errorElements.set(control, error);
		return error;
	}

	function clearError(control) {
		const error = errorElements.get(control);
		if (error) error.textContent = "";
		control.classList.remove("invalid");
		control.removeAttribute("aria-invalid");
	}

	function getErrorMessage(control, form) {
		const value = control.type === "checkbox" ? control.checked : control.value.trim();
		const name = control.name;

		if (control.required && (control.type === "checkbox" ? !value : value === "")) {
			return "This field is required.";
		}

		if (name === "email" && value && control.validity.typeMismatch) {
			return "Enter a valid email address.";
		}

		if (name === "mobile" && value && !/^(09\d{9}|\+639\d{9})$/.test(value)) {
			return "Enter a PH mobile number: 09XXXXXXXXX or +639XXXXXXXXX.";
		}

		if (name === "password" && value && value.length < 8) {
			return "Password must be at least 8 characters.";
		}

		if (name === "confirm") {
			const password = form.elements.namedItem("password");
			if (password && control.value !== password.value) return "Passwords do not match.";
		}

		// Dates are compared in Manila time so the rules match the store's clock.
		if (name === "date" && value) {
			const today = manilaDateString();
			if (form.dataset.orderType === "reservation" && value < earliestDateForForm(form)) {
				return "Reservations need at least 2 days' notice.";
			}
			if (value < today) return "Choose today or a future date.";

			const timeSelect = form.elements.namedItem("time");
			if (value === today && timeSelect instanceof HTMLSelectElement) {
				const hasOpenSlot = Array.from(timeSelect.options)
					.some((option) => option.value && !isPastTimeSlot(value, option.value));
				if (!hasOpenSlot) return "No pickup times are left today. Choose a later date.";
			}
		}

		if (name === "time" && value) {
			const dateControl = form.elements.namedItem("date");
			if (dateControl && isPastTimeSlot(dateControl.value, value)) {
				return "This pickup time has already passed. Choose a later time.";
			}
		}

		if (name === "guests" && value && (!Number.isFinite(Number(value)) || Number(value) <= 0)) {
			return "Enter a positive number of guests.";
		}

		if (control.validity.rangeUnderflow || control.validity.rangeOverflow) {
			return "Choose a value within the allowed range.";
		}

		if (control.validity.typeMismatch || control.validity.badInput) {
			return "Enter a valid value.";
		}

		return "";
	}

	function validateField(control, form) {
		const message = getErrorMessage(control, form);
		const error = errorElements.get(control);

		if (message) {
			const fieldError = getErrorElement(control);
			fieldError.textContent = message;
			control.classList.add("invalid");
			control.setAttribute("aria-invalid", "true");
			return false;
		}

		clearError(control);
		if (error) error.textContent = "";
		return true;
	}

	function showSuccessToast(message) {
		let host = document.getElementById("toastHost");
		if (!host) {
			host = document.createElement("div");
			host.id = "toastHost";
			host.setAttribute("role", "status");
			host.setAttribute("aria-live", "polite");
			host.setAttribute("aria-atomic", "false");
			document.body.append(host);
		}

		const toast = document.createElement("div");
		toast.className = "toast";
		toast.textContent = message;
		host.append(toast);
		window.setTimeout(() => toast.remove(), 4000);
	}

	forms.forEach((form) => {
		const controls = Array.from(form.querySelectorAll("input, select, textarea"))
			.filter((control) => !control.disabled && control.type !== "submit" && control.type !== "button");

		if (controls.length === 0) return;
		form.noValidate = true;

		form.addEventListener("focusout", (event) => {
			const control = event.target;
			if (!controls.includes(control)) return;

			validateField(control, form);
			if (control.name === "password") {
				const confirmation = form.elements.namedItem("confirm");
				if (confirmation && confirmation !== control) validateField(confirmation, form);
			}
			// A new date can make an already chosen time valid or past, so check it again.
			if (control.name === "date") {
				const timeControl = form.elements.namedItem("time");
				if (timeControl && timeControl.value && controls.includes(timeControl)) validateField(timeControl, form);
			}
		});

		form.addEventListener("submit", (event) => {
			event.preventDefault();
			let firstInvalid = null;

			controls.forEach((control) => {
				if (!validateField(control, form) && !firstInvalid) firstInvalid = control;
			});

			if (firstInvalid) {
				firstInvalid.focus();
				return;
			}

			if (page === "order") return;

			form.reset();
			controls.forEach(clearError);
			showSuccessToast("Your form was submitted successfully.");
		});
	});
});

/* ===== 2. Menu category filter ===== */
document.addEventListener("DOMContentLoaded", () => {
	const page = document.body ? document.body.dataset.page : "";
	if (page !== "menu") return;

	const filterButtons = Array.from(document.querySelectorAll(".menu-filter [data-category]"));
	const searchInput = document.getElementById("menu-search");
	const status = document.getElementById("menu-filter-status");
	const sections = Array.from(document.querySelectorAll("main section[aria-labelledby]"));

	if (filterButtons.length === 0 || sections.length === 0) return;

	let activeCategory = "All";

	function applyFilter() {
		const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
		let visibleCount = 0;

		sections.forEach((section) => {
			const heading = section.querySelector(".section-title");
			if (!heading) return;

			const categoryMatch = activeCategory === "All" || heading.textContent.trim() === activeCategory;
			const cards = Array.from(section.querySelectorAll(".menu-card"));
			let sectionVisibleCount = 0;

			cards.forEach((card) => {
				const name = card.querySelector(".name");
				const nameMatch = !query || (name && name.textContent.toLowerCase().includes(query));
				const visible = categoryMatch && nameMatch;
				card.hidden = !visible;
				if (visible) sectionVisibleCount += 1;
			});

			section.hidden = sectionVisibleCount === 0;
			visibleCount += sectionVisibleCount;
		});

		if (status) {
			if (visibleCount === 0) {
				status.textContent = "No menu items match this filter.";
			} else {
				status.textContent = `${visibleCount} menu item${visibleCount === 1 ? "" : "s"} shown.`;
			}
		}
	}

	function selectCategory(category) {
		activeCategory = category;
		filterButtons.forEach((button) => {
			const selected = button.dataset.category === category;
			button.setAttribute("aria-pressed", String(selected));
		});
		applyFilter();
	}

	filterButtons.forEach((button) => {
		button.addEventListener("click", () => selectCategory(button.dataset.category || "All"));
	});

	if (searchInput) {
		searchInput.addEventListener("input", applyFilter);
	}

	const urlCategory = new URLSearchParams(window.location.search).get("cat");
	const validCategory = filterButtons.some((button) => button.dataset.category === urlCategory)
		? urlCategory
		: "All";

	selectCategory(validCategory);
});

/* ===== 3. Order forms ===== */
document.addEventListener("DOMContentLoaded", () => {
	if (!document.body || document.body.dataset.page !== "order") return;

	const tabs = Array.from(document.querySelectorAll("[data-order-tab]"));
	const panels = Array.from(document.querySelectorAll(".order-panel"));
	if (tabs.length === 0 || panels.length === 0) return;

	const money = (amount) => {
		const numericAmount = Number(amount);
		return `₱${(Number.isFinite(numericAmount) ? numericAmount : 0).toLocaleString("en-PH")}`;
	};
	const orderForm = document.querySelector('[data-order-type="order"]');
	const totalOutput = document.getElementById("order-total");
	function getOrderCardQuantity(card) {
		const quantityOutput = card.querySelector(".order-qty");
		const quantity = Number(quantityOutput?.textContent);
		return Number.isInteger(quantity) ? Math.min(99, Math.max(0, quantity)) : 0;
	}

	function setOrderCardQuantity(card, quantity) {
		const quantityOutput = card.querySelector(".order-qty");
		if (!quantityOutput) return;
		const safeQuantity = Number.isFinite(Number(quantity))
			? Math.min(99, Math.max(0, Math.trunc(Number(quantity))))
			: 0;
		quantityOutput.textContent = String(safeQuantity);
		const decreaseButton = card.querySelector('[data-quantity-change="-1"]');
		const increaseButton = card.querySelector('[data-quantity-change="1"]');
		if (decreaseButton) decreaseButton.disabled = safeQuantity === 0;
		// Sold-out items cannot be added (card.dataset.soldOut is set from the admin menu settings).
		if (increaseButton) increaseButton.disabled = safeQuantity === 99 || card.dataset.soldOut === "true";
	}

	function showOrderConfirmation(element, message) {
		element.classList.remove("confirmation-pop");
		element.textContent = message;
		void element.offsetWidth;
		element.classList.add("confirmation-pop");
	}

	function switchTab(tabName, updateUrl = true) {
		const selectedTab = tabs.find((tab) => tab.dataset.orderTab === tabName) || tabs[0];
		tabs.forEach((tab) => {
			const selected = tab === selectedTab;
			tab.setAttribute("aria-selected", String(selected));
			tab.tabIndex = selected ? 0 : -1;
		});
		const selectedPanelId = selectedTab.getAttribute("aria-controls");
		let visiblePanel = null;
		panels.forEach((panel) => {
			panel.hidden = panel.id !== selectedPanelId;
			if (!panel.hidden) visiblePanel = panel;
		});
		if (visiblePanel) {
			visiblePanel.classList.remove("tab-fade-in");
			void visiblePanel.offsetWidth;
			visiblePanel.classList.add("tab-fade-in");
		}

		if (updateUrl) {
			const url = new URL(window.location.href);
			url.searchParams.set("tab", selectedTab.dataset.orderTab || "order");
			window.history.replaceState({}, "", url);
		}
	}

	tabs.forEach((tab, index) => {
		tab.addEventListener("click", () => switchTab(tab.dataset.orderTab || "order"));
		tab.addEventListener("keydown", (event) => {
			let nextIndex = index;
			if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
			else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
			else if (event.key === "Home") nextIndex = 0;
			else if (event.key === "End") nextIndex = tabs.length - 1;
			else return;
			event.preventDefault();
			tabs[nextIndex].focus();
			switchTab(tabs[nextIndex].dataset.orderTab || "order");
		});
	});

	const requestedTab = new URLSearchParams(window.location.search).get("tab");
	switchTab(["order", "reserve", "event"].includes(requestedTab) ? requestedTab : "order", false);

	/* Menu availability and admin prices (saved by admin.html under "lechonDeJayMenu") */
	const sizeSelects = Array.from(document.querySelectorAll('.order-form select[name="size"]'));
	const addonCheckboxes = Array.from(document.querySelectorAll('.order-form input[name="addon"]'));

	// Applies saved prices and sold-out flags to every order form.
	// Returns { form, name } for each chosen item that was removed because it is now sold out.
	function applyMenuToOrderPage() {
		const settings = readMenuSettings();
		const sizes = getLechonSizes(settings);
		const itemsByName = new Map(getMenuItems(settings).map((item) => [item.name, item]));
		const removed = [];

		// Lechon size dropdowns: current prices, sold-out sizes cannot be chosen.
		sizeSelects.forEach((select) => {
			const placeholder = select.querySelector('option[value=""]');
			if (!placeholder) return;
			const previousValue = select.value;
			select.replaceChildren(placeholder);
			sizes.forEach((size) => {
				const option = document.createElement("option");
				option.value = size.name;
				option.dataset.price = String(size.price);
				option.disabled = size.soldOut;
				option.textContent = `${size.name} — ${money(size.price)} (serves ${size.serves})${size.soldOut ? " — Sold out" : ""}`;
				select.append(option);
			});
			const stillAvailable = sizes.some((size) => size.name === previousValue && !size.soldOut);
			select.value = stillAvailable ? previousValue : "";
			if (previousValue && !stillAvailable) removed.push({ form: select.form, name: `${previousValue} lechon` });
		});

		// Reservation add-on checkboxes.
		addonCheckboxes.forEach((checkbox) => {
			const item = itemsByName.get(checkbox.value);
			if (!item) return;
			checkbox.dataset.price = String(item.price);
			if (item.soldOut && checkbox.checked) {
				checkbox.checked = false;
				removed.push({ form: checkbox.form, name: item.name });
			}
			checkbox.disabled = item.soldOut;
			const text = checkbox.closest("label")?.querySelector(".addon-text");
			if (text) text.textContent = `${item.name} — ${money(item.price)}${item.soldOut ? " (Sold out)" : ""}`;
		});

		// Order Now item cards.
		if (orderForm) {
			orderForm.querySelectorAll("[data-order-item]").forEach((card) => {
				const item = itemsByName.get(card.dataset.itemName);
				if (!item) return;
				card.dataset.price = String(item.price);
				card.dataset.soldOut = String(item.soldOut);
				const priceText = card.querySelector(".order-item-price");
				if (priceText) priceText.textContent = money(item.price);
				card.classList.toggle("is-sold-out", item.soldOut);
				setSoldOutBadge(card, item.soldOut);
				if (item.soldOut && getOrderCardQuantity(card) > 0) removed.push({ form: orderForm, name: item.name });
				setOrderCardQuantity(card, item.soldOut ? 0 : getOrderCardQuantity(card));
			});
		}
		return removed;
	}

	// Tells the customer which chosen items sold out, in the confirmation area of each affected form.
	function showRemovedItems(removed) {
		const namesByForm = new Map();
		removed.forEach(({ form, name }) => {
			if (!form) return;
			namesByForm.set(form, [...(namesByForm.get(form) || []), name]);
		});
		namesByForm.forEach((names, form) => {
			const confirmation = form.querySelector("[data-order-confirmation]");
			if (!confirmation) return;
			const plural = names.length > 1;
			showOrderConfirmation(confirmation, `Sorry, ${names.join(", ")} ${plural ? "are" : "is"} now sold out and ${plural ? "were" : "was"} removed. Please review your request.`);
		});
	}

	applyMenuToOrderPage();

	const requestedSize = new URLSearchParams(window.location.search).get("size");
	const reservationSizeSelect = document.querySelector('[data-order-type="reservation"] select[name="size"]');
	if (requestedSize && reservationSizeSelect && getLechonSizes().some((size) => size.name === requestedSize && !size.soldOut)) {
		reservationSizeSelect.value = requestedSize;
	}

	/* Pickup dates and time slots (Manila time) */
	const scheduleForms = Array.from(document.querySelectorAll(".order-form")).filter((form) => {
		return form.elements.namedItem("date") instanceof HTMLInputElement
			&& form.elements.namedItem("time") instanceof HTMLSelectElement;
	});

	// Sets the earliest allowed date and disables time slots that have passed today.
	// A past time that was already chosen stays selected so validation can explain why it is blocked.
	function updateSchedule(form) {
		const dateInput = form.elements.namedItem("date");
		const timeSelect = form.elements.namedItem("time");
		dateInput.min = earliestDateForForm(form);
		Array.from(timeSelect.options).forEach((option) => {
			if (!option.value) return;
			option.disabled = isPastTimeSlot(dateInput.value, option.value);
		});
	}

	scheduleForms.forEach((form) => {
		const dateInput = form.elements.namedItem("date");
		dateInput.addEventListener("input", () => updateSchedule(form));
		dateInput.addEventListener("change", () => updateSchedule(form));
		// The reset event fires before fields are cleared, so update on the next tick.
		form.addEventListener("reset", () => window.setTimeout(() => updateSchedule(form), 0));
		updateSchedule(form);
	});
	if (scheduleForms.length > 0) {
		// Keep slots current if the page stays open while time passes.
		window.setInterval(() => scheduleForms.forEach(updateSchedule), 60 * 1000);
	}

	/* Event type selection */
	const eventForm = document.querySelector('[data-order-type="event"]');
	const eventTypeSelect = eventForm?.querySelector('select[name="eventType"]');
	const eventCards = Array.from(document.querySelectorAll(".event-card[data-event-type]"));
	if (eventForm && eventTypeSelect && eventCards.length > 0) {
		function updateEventCardSelection() {
			eventCards.forEach((card) => {
				card.setAttribute("aria-pressed", String(card.dataset.eventType === eventTypeSelect.value));
			});
		}

		eventCards.forEach((card) => {
			card.addEventListener("click", () => {
				if (!card.dataset.eventType) return;
				eventTypeSelect.value = card.dataset.eventType;
				eventTypeSelect.dispatchEvent(new Event("change", { bubbles: true }));
			});
		});
		eventTypeSelect.addEventListener("change", updateEventCardSelection);
		updateEventCardSelection();
	}

	// Order Now live total (uses each card's current price).
	function updateOrderTotal() {
		if (!orderForm || !totalOutput) return;
		const total = Array.from(orderForm.querySelectorAll("[data-order-item]")).reduce((sum, card) => {
			const quantity = getOrderCardQuantity(card);
			const price = Math.max(0, Math.trunc(Number(card.dataset.price) || 0));
			return sum + price * quantity;
		}, 0);
		totalOutput.textContent = money(total);
	}

	if (orderForm && totalOutput) {
		const itemError = document.getElementById("item-error");
		const updateTotal = updateOrderTotal;

		orderForm.addEventListener("click", (event) => {
			const button = event.target.closest("[data-quantity-change]");
			if (!button || !orderForm.contains(button)) return;
			const card = button.closest("[data-order-item]");
			const change = Number(button.dataset.quantityChange);
			if (!card || !Number.isInteger(change)) return;

			const currentQuantity = getOrderCardQuantity(card);
			const nextQuantity = Math.min(99, Math.max(0, currentQuantity + change));
			setOrderCardQuantity(card, nextQuantity);
			if (itemError) itemError.textContent = nextQuantity === 99 ? "Maximum quantity is 99." : "";
			updateTotal();
		});

		const requestedItem = new URLSearchParams(window.location.search).get("item");
		if (requestedItem) {
			const matchingCard = Array.from(orderForm.querySelectorAll("[data-order-item]"))
				.find((card) => card.dataset.itemName?.toLowerCase() === requestedItem.toLowerCase());
			if (matchingCard && matchingCard.dataset.soldOut !== "true") setOrderCardQuantity(matchingCard, 1);
		}
		updateTotal();
	}

	function getFormItems(form, type) {
		if (type === "order") {
			return Array.from(form.querySelectorAll("[data-order-item]"))
				.map((card) => ({
					name: card.dataset.itemName || "",
					price: Math.max(0, Math.trunc(Number(card.dataset.price) || 0)),
					quantity: getOrderCardQuantity(card)
				}))
				.filter((item) => item.quantity > 0);
		}

		const sizeSelect = form.elements.namedItem("size");
		const sizeOption = sizeSelect && sizeSelect.selectedOptions[0];
		const items = [];
		if (sizeOption && sizeOption.value) {
			items.push({
				name: type === "reservation" ? `Whole Lechon: ${sizeOption.value}` : `Lechon: ${sizeOption.value}`,
				price: Number(sizeOption.dataset.price) || 0,
				quantity: 1
			});
		}
		if (type === "reservation") {
			form.querySelectorAll('input[name="addon"]:checked').forEach((checkbox) => {
				items.push({ name: checkbox.value, price: Number(checkbox.dataset.price) || 0, quantity: 1 });
			});
		}
		if (items.length === 0) {
			const description = type === "event"
				? `${form.elements.namedItem("eventType").value} event request`
				: "Whole Lechon reservation";
			items.push({ name: description, price: 0, quantity: 1 });
		}
		return items;
	}

	/* Reserve Lechon live total (size + add-ons) */
	const reservationForm = document.querySelector('[data-order-type="reservation"]');
	const reservationTotalOutput = document.getElementById("reservation-total");
	function updateReservationTotal() {
		if (!reservationForm || !reservationTotalOutput) return;
		// Uses the same items that get saved, so the shown total matches the saved total.
		const total = getFormItems(reservationForm, "reservation")
			.reduce((sum, item) => sum + item.price * item.quantity, 0);
		reservationTotalOutput.textContent = money(total);
	}
	if (reservationForm && reservationTotalOutput) {
		reservationForm.addEventListener("change", (event) => {
			const control = event.target;
			if (control.name === "size" || control.name === "addon") updateReservationTotal();
		});
		reservationForm.addEventListener("reset", () => window.setTimeout(updateReservationTotal, 0));
		updateReservationTotal();
	}

	/* Receipt after a successful submit ("Print / Save as PDF" prints only this card) */
	const receiptTitles = { order: "Order receipt", reservation: "Reservation receipt", event: "Event booking receipt" };
	let receiptReturnFocus = null;

	function createElement(tagName, className, text) {
		const element = document.createElement(tagName);
		if (className) element.className = className;
		if (text !== undefined) element.textContent = text;
		return element;
	}

	function closeReceipt() {
		const overlay = document.getElementById("receipt-overlay");
		if (!overlay) return;
		overlay.remove();
		document.body.classList.remove("receipt-open");
		if (receiptReturnFocus && document.contains(receiptReturnFocus)) receiptReturnFocus.focus();
		receiptReturnFocus = null;
	}

	function receiptOrderType(order) {
		if (order.type === "order") return order.orderType ? `Meal order · ${order.orderType}` : "Meal order";
		if (order.type === "reservation") return "Whole lechon reservation";
		const guests = Number(order.guests) > 0 ? `, ${order.guests} guests` : "";
		return `${order.eventType || "Event"} event${guests}`;
	}

	function showReceipt(order, returnFocusTo) {
		closeReceipt();
		receiptReturnFocus = returnFocusTo || null;
		const isEvent = order.type === "event";

		const overlay = createElement("div", "modal-overlay receipt-overlay");
		overlay.id = "receipt-overlay";
		const dialog = createElement("div", "modal receipt");
		dialog.setAttribute("role", "dialog");
		dialog.setAttribute("aria-modal", "true");
		dialog.setAttribute("aria-labelledby", "receipt-title");
		dialog.tabIndex = -1;

		// Store header
		const brand = createElement("div", "receipt-brand");
		const logo = createElement("img", "receipt-logo");
		logo.src = "assets/logo.jpg";
		logo.alt = "";
		const brandText = createElement("div");
		brandText.append(
			createElement("p", "receipt-store", "Lechon De Jay"),
			createElement("p", "receipt-address", "Casimiro Westville, Ligas 2, Bacoor City, Cavite · Open daily 10 AM–10 PM")
		);
		brand.append(logo, brandText);

		const title = createElement("h2", "receipt-title", receiptTitles[order.type] || "Receipt");
		title.id = "receipt-title";
		const reference = createElement("p", "receipt-ref", "Reference number ");
		reference.append(createElement("strong", "", order.id));

		// Order details
		const details = createElement("dl", "receipt-details");
		[
			["Name", order.name],
			["Type", receiptOrderType(order)],
			[isEvent ? "Event date and time" : "Pickup date and time", `${formatDisplayDate(order.date)} · ${order.time}`],
			["Estimated ready time", estimateReadyTime(order)],
			["Payment", order.payment],
			["Status", `${order.status} (the store will confirm your request)`]
		].forEach(([label, value]) => {
			if (!value) return;
			details.append(createElement("dt", "", label), createElement("dd", "", String(value)));
		});

		// Items and total
		const table = createElement("table", "receipt-items");
		const caption = createElement("caption", "sr-only", "Items in this request");
		const head = createElement("thead");
		const headRow = createElement("tr");
		["Item", "Qty", "Amount"].forEach((label) => {
			const cell = createElement("th", "", label);
			cell.scope = "col";
			headRow.append(cell);
		});
		head.append(headRow);
		const body = createElement("tbody");
		order.items.forEach((item) => {
			const row = createElement("tr");
			const lineTotal = item.price * item.quantity;
			row.append(
				createElement("td", "", item.name),
				createElement("td", "", String(item.quantity)),
				createElement("td", "", isEvent && lineTotal === 0 ? "To be confirmed" : money(lineTotal))
			);
			body.append(row);
		});
		const foot = createElement("tfoot");
		const totalRow = createElement("tr");
		const totalLabel = createElement("th", "", "Total");
		totalLabel.scope = "row";
		totalLabel.colSpan = 2;
		totalRow.append(totalLabel, createElement("td", "", isEvent && order.total === 0 ? "To be confirmed" : money(order.total)));
		foot.append(totalRow);
		table.append(caption, head, body, foot);

		const note = createElement("p", "receipt-note", "Show this reference number at the store. Demo only: this is not an official receipt and no payment was processed.");

		// Actions (hidden when printing)
		const actions = createElement("div", "modal-actions no-print");
		const printButton = createElement("button", "btn btn-primary", "Print / Save as PDF");
		printButton.type = "button";
		printButton.addEventListener("click", () => window.print());
		const trackLink = createElement("a", "btn btn-outline", "Track this order");
		trackLink.href = `orders.html?ref=${encodeURIComponent(order.id)}`;
		const closeButton = createElement("button", "btn btn-outline", "Close");
		closeButton.type = "button";
		closeButton.addEventListener("click", closeReceipt);
		actions.append(printButton, trackLink, closeButton);

		dialog.append(brand, title, reference, details, table, note, actions);
		overlay.append(dialog);

		// Esc closes; Tab stays inside the dialog; clicking the dark backdrop closes.
		overlay.addEventListener("keydown", (event) => {
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				closeReceipt();
				return;
			}
			if (event.key !== "Tab") return;
			const focusable = Array.from(dialog.querySelectorAll("a[href], button:not([disabled])"));
			if (focusable.length === 0) return;
			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		});
		overlay.addEventListener("click", (event) => {
			if (event.target === overlay) closeReceipt();
		});

		document.body.append(overlay);
		document.body.classList.add("receipt-open");
		dialog.focus();
	}

	document.querySelectorAll(".order-form").forEach((form) => {
		form.addEventListener("submit", (event) => {
			event.preventDefault();
			const confirmation = form.querySelector("[data-order-confirmation]");
			const type = form.dataset.orderType;
			if (!confirmation || !type) return;

			// Read the menu again in case the admin changed prices or sold-out items after this page loaded.
			const soldOutRemovals = applyMenuToOrderPage();
			updateOrderTotal();
			updateReservationTotal();
			if (soldOutRemovals.length > 0) {
				showRemovedItems(soldOutRemovals);
				return;
			}

			// Field errors were already shown by the validation section (it runs first).
			// The menu item check runs here too, so its error appears together with them.
			const items = getFormItems(form, type);
			const missingItems = type === "order" && items.length === 0;
			if (type === "order") {
				const itemError = document.getElementById("item-error");
				if (itemError) itemError.textContent = missingItems ? "Choose at least one menu item." : "";
			}

			if (missingItems) {
				// The item list is above every other field, so it gets focus first.
				const firstIncreaseButton = form.querySelector('[data-order-item] [data-quantity-change="1"]:not(:disabled)');
				if (firstIncreaseButton) firstIncreaseButton.focus();
				return;
			}

			if (form.querySelector(".invalid")) {
				form.querySelector(".invalid").focus();
				return;
			}

			let savedOrder = null;
			try {
				const orders = readSavedOrders();
				const lastNumber = orders.reduce((max, order) => {
					const match = typeof order.id === "string" && order.id.match(/^LDJ-(\d+)$/);
					return match ? Math.max(max, Number(match[1])) : max;
				}, 0);
				const id = `LDJ-${String(lastNumber + 1).padStart(4, "0")}`;
				const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
				const order = {
					id,
					type,
					items,
					total,
					createdAt: new Date().toISOString(),
					date: form.elements.namedItem("date").value,
					status: "Pending",
					name: form.elements.namedItem("name").value.trim(),
					mobile: form.elements.namedItem("mobile").value.trim(),
					time: form.elements.namedItem("time").value,
					payment: form.elements.namedItem("pay").value,
					notes: form.elements.namedItem("notes").value.trim()
				};
				const orderTypeControl = form.elements.namedItem("orderType");
				if (orderTypeControl) order.orderType = orderTypeControl.value;
				const eventTypeControl = form.elements.namedItem("eventType");
				if (eventTypeControl) {
					order.eventType = eventTypeControl.value;
					order.guests = Number(form.elements.namedItem("guests").value);
					order.extra = form.elements.namedItem("extra").value.trim();
				}

				orders.push(order);
				writeSavedOrders(orders);
				savedOrder = order;
				showOrderConfirmation(confirmation, `Request saved. Your reference number is ${id}. The store will confirm availability.`);
				form.reset();
				if (type === "order") {
					const itemError = form.querySelector("#item-error");
					if (itemError) itemError.textContent = "";
					form.querySelectorAll("[data-order-item]").forEach((card) => setOrderCardQuantity(card, 0));
					if (totalOutput) totalOutput.textContent = money(0);
				}
			} catch (error) {
				console.error("Could not save this order request.", error);
				showOrderConfirmation(confirmation, "This request could not be saved in this browser. Check that browser storage is enabled and try again.");
			}

			// The receipt is shown only after the order was saved; Close returns focus to the submit button.
			if (savedOrder) showReceipt(savedOrder, form.querySelector('button[type="submit"]'));
		});
	});

	// Update prices and sold-out items live when the admin changes the menu in another tab.
	window.addEventListener("storage", (event) => {
		if (event.key !== MENU_STORAGE_KEY && event.key !== null) return;
		const removed = applyMenuToOrderPage();
		updateOrderTotal();
		updateReservationTotal();
		showRemovedItems(removed);
	});
});

/* ===== 4. Lechon size calculators ===== */
document.addEventListener("DOMContentLoaded", () => {
	const calculators = Array.from(document.querySelectorAll("[data-size-calculator]"));
	if (calculators.length === 0) return;

	const money = (amount) => {
		const numericAmount = Number(amount);
		return `₱${(Number.isFinite(numericAmount) ? numericAmount : 0).toLocaleString("en-PH")}`;
	};
	calculators.forEach((calculator) => {
		const form = calculator.closest("form");
		const guestsInput = calculator.querySelector("[data-calculator-guests]")
			|| form?.querySelector("[data-calculator-guests]");
		const result = calculator.querySelector("[data-size-result]");
		const useSizeButton = calculator.querySelector("[data-use-size]");
		if (!guestsInput || !result || !useSizeButton) return;

		let recommendedSize = null;
		function updateRecommendation() {
			if (!guestsInput.value) {
				recommendedSize = null;
				result.textContent = "Enter guest count to see a size suggestion.";
				useSizeButton.disabled = true;
				return;
			}

			const guestCount = Number(guestsInput.value);
			const minGuests = Number(guestsInput.min) || 1;
			const maxGuests = Number(guestsInput.max) || 500;
			if (!Number.isInteger(guestCount) || guestCount < minGuests || guestCount > maxGuests) {
				recommendedSize = null;
				result.textContent = `Enter a whole number from ${minGuests} to ${maxGuests}.`;
				useSizeButton.disabled = true;
				return;
			}

			// Current admin prices; sold-out sizes are skipped.
			const recommendation = recommendLechonSize(guestCount);
			if (!recommendation) {
				recommendedSize = null;
				result.textContent = "All lechon sizes are sold out right now. Please contact the store.";
				useSizeButton.disabled = true;
				return;
			}

			const { idealSize, tooManyGuests } = recommendation;
			recommendedSize = recommendation.size;
			const soldOutNote = idealSize.soldOut
				? ` (${idealSize.name} is sold out, so this is the ${tooManyGuests ? "largest" : "next"} available size.)`
				: "";
			const extraLechonNote = tooManyGuests
				? ` For more than ${recommendedSize.maxGuests} guests, contact us about additional lechon.`
				: "";
			result.textContent = `Recommended: ${recommendedSize.name}. Serves ${recommendedSize.serves} guests. Estimated price: ${money(recommendedSize.price)} per lechon.${soldOutNote}${extraLechonNote}`;
			useSizeButton.disabled = false;
		}

		guestsInput.addEventListener("input", updateRecommendation);
		guestsInput.addEventListener("change", updateRecommendation);
		// Refresh the suggestion when the admin changes lechon prices or availability in another tab.
		window.addEventListener("storage", (event) => {
			if (event.key === MENU_STORAGE_KEY || event.key === null) updateRecommendation();
		});
		useSizeButton.addEventListener("click", () => {
			if (!recommendedSize) return;

			if (calculator.dataset.sizeTarget === "home") {
				const destination = new URL("order.html", window.location.href);
				destination.searchParams.set("tab", "reserve");
				destination.searchParams.set("size", recommendedSize.name);
				window.location.href = destination.toString();
				return;
			}

			const sizeSelect = form?.querySelector('select[name="size"]');
			if (!sizeSelect) return;
			sizeSelect.value = recommendedSize.name;
			sizeSelect.dispatchEvent(new Event("change", { bubbles: true }));
		});
		updateRecommendation();
	});
});

/* ===== 5. Saved order tracker ===== */
document.addEventListener("DOMContentLoaded", () => {
	const host = document.getElementById("saved-orders");
	if (!host) return;

	function formatPesos(amount) {
		const total = Number(amount);
		return `₱${(Number.isFinite(total) ? total : 0).toLocaleString("en-PH")}`;
	}

	function showError(message) {
		host.replaceChildren();
		const error = document.createElement("p");
		error.className = "field-error";
		error.textContent = message;
		host.append(error);
	}

	function cancelOrder(orderId) {
		if (!window.confirm("Cancel this pending order?")) return;
		try {
			const orders = readSavedOrders();
			const order = orders.find((savedOrder) => savedOrder && savedOrder.id === orderId);
			if (!order || order.status !== "Pending") return;
			order.status = "Cancelled";
			writeSavedOrders(orders);
			renderSavedOrders();
		} catch (error) {
			console.error("Could not cancel this order.", error);
			showError("This order could not be cancelled in this browser.");
		}
	}

	function renderSavedOrders() {
		host.replaceChildren();
		let orders;
		try {
			orders = readSavedOrders();
		} catch (error) {
			console.error("Could not read saved orders.", error);
			showError("Saved orders could not be read from this browser.");
			return;
		}

		if (orders.length === 0) {
			const empty = document.createElement("p");
			empty.className = "empty";
			empty.textContent = "No saved orders yet.";
			host.append(empty);
			return;
		}

		orders.slice().reverse().forEach((order) => {
			if (!order || typeof order !== "object") return;
			const card = document.createElement("article");
			card.className = "record-card";
			if (order.id) card.dataset.orderId = String(order.id);

			const header = document.createElement("div");
			header.className = "record-head";
			const title = document.createElement("h2");
			title.textContent = String(order.id || "Saved order");
			const status = typeof order.status === "string" && order.status ? order.status : "Pending";
			const badge = document.createElement("span");
			badge.className = `status status-${status.toLowerCase().replace(/\s+/g, "-")}`;
			badge.textContent = status;
			header.append(title, badge);
			card.append(header);

			const meta = document.createElement("p");
			meta.className = "record-meta";
			const details = [order.type, order.date, order.time].filter(Boolean).map(String);
			if (order.orderType) details.push(String(order.orderType));
			if (order.eventType) details.push(String(order.eventType));
			meta.textContent = details.join(" · ");
			card.append(meta);

			const items = document.createElement("ul");
			items.className = "record-items";
			if (Array.isArray(order.items)) {
				order.items.forEach((item) => {
					if (!item || typeof item !== "object" || !item.name) return;
					const quantity = Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0
						? Number(item.quantity)
						: 1;
					const price = Number(item.price);
					const lineTotal = Number.isFinite(price) ? price * quantity : 0;
					const listItem = document.createElement("li");
					listItem.textContent = `${String(item.name)} × ${quantity} — ${formatPesos(lineTotal)}`;
					items.append(listItem);
				});
			}
			if (items.childElementCount === 0) {
				const listItem = document.createElement("li");
				listItem.textContent = "No item details saved for this order.";
				items.append(listItem);
			}
			card.append(items);

			const total = document.createElement("p");
			total.className = "record-meta";
			total.textContent = `Total: ${formatPesos(order.total)}`;
			card.append(total);

			// Estimated ready time for requests that are still open.
			const readyTime = ["Pending", "Confirmed", "Ready"].includes(status) ? estimateReadyTime(order) : "";
			if (readyTime) {
				const ready = document.createElement("p");
				ready.className = "record-meta";
				ready.textContent = `Estimated ready: ${readyTime}`;
				card.append(ready);
			}

			if (status === "Cancelled") {
				const cancelled = document.createElement("p");
				cancelled.className = "record-meta";
				cancelled.textContent = "This order was cancelled.";
				card.append(cancelled);
			} else {
				const progress = document.createElement("ol");
				progress.className = "progress";
				progress.setAttribute("aria-label", "Order status progress");
				const currentStep = ORDER_STATUSES.indexOf(status);
				ORDER_STATUSES.forEach((step, index) => {
					const progressStep = document.createElement("li");
					progressStep.textContent = step;
					if (index < currentStep) progressStep.classList.add("done");
					if (index === currentStep) {
						progressStep.classList.add("current");
						progressStep.setAttribute("aria-current", "step");
					}
					progress.append(progressStep);
				});
				card.append(progress);
			}

			if (status === "Pending" && order.id) {
				const actions = document.createElement("div");
				actions.className = "record-actions";
				const cancel = document.createElement("button");
				cancel.type = "button";
				cancel.className = "btn btn-danger btn-sm";
				cancel.textContent = "Cancel order";
				cancel.setAttribute("aria-label", `Cancel order ${String(order.id)}`);
				cancel.addEventListener("click", () => cancelOrder(order.id));
				actions.append(cancel);
				card.append(actions);
			}
			host.append(card);
		});
		applyHighlight(false);
	}

	/* Track by reference number */
	const trackForm = document.getElementById("track-order-form");
	const trackInput = document.getElementById("track-ref");
	const trackStatus = document.getElementById("track-status");
	const reducedMotion = window.matchMedia
		? window.matchMedia("(prefers-reduced-motion: reduce)").matches
		: false;
	let highlightedId = null;

	// "ldj-1", "1" or "0001" all become "LDJ-0001"; other references (e.g. demo ones) are only uppercased.
	function normalizeReference(value) {
		const cleaned = String(value).trim().toUpperCase().replace(/\s+/g, "");
		const numberOnly = cleaned.match(/^(?:LDJ-?)?(\d{1,4})$/);
		return numberOnly ? `LDJ-${numberOnly[1].padStart(4, "0")}` : cleaned;
	}

	// Marks the tracked order's card; optionally scrolls to it and moves focus there.
	function applyHighlight(scrollToCard, focusCard = false) {
		let highlightedCard = null;
		host.querySelectorAll(".record-card").forEach((card) => {
			const match = highlightedId !== null && card.dataset.orderId === highlightedId;
			card.classList.toggle("is-highlighted", match);
			if (match) highlightedCard = card;
		});
		if (!highlightedCard || !scrollToCard) return;
		highlightedCard.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
		if (focusCard) {
			highlightedCard.tabIndex = -1;
			highlightedCard.focus({ preventScroll: true });
		}
	}

	function setTrackStatus(message, isError) {
		if (!trackStatus) return;
		trackStatus.textContent = message;
		trackStatus.classList.toggle("is-error", isError);
		if (trackInput) {
			if (isError) trackInput.setAttribute("aria-invalid", "true");
			else trackInput.removeAttribute("aria-invalid");
			trackInput.classList.toggle("invalid", isError);
		}
	}

	function trackOrder(rawValue, focusCard) {
		if (!String(rawValue).trim()) {
			highlightedId = null;
			applyHighlight(false);
			setTrackStatus("Enter a reference number, like LDJ-0001.", true);
			return;
		}
		const reference = normalizeReference(rawValue);
		let orders;
		try {
			orders = readSavedOrders();
		} catch (error) {
			console.error("Could not read saved orders.", error);
			setTrackStatus("Saved orders could not be read from this browser.", true);
			return;
		}
		const order = orders.find((savedOrder) => savedOrder && String(savedOrder.id || "").toUpperCase() === reference);
		if (!order) {
			highlightedId = null;
			applyHighlight(false);
			setTrackStatus(`No order found with reference ${reference}. Check the number and try again. Orders are only saved in the browser where they were placed.`, true);
			return;
		}
		highlightedId = String(order.id);
		const status = typeof order.status === "string" && order.status ? order.status : "Pending";
		const ready = ["Pending", "Confirmed", "Ready"].includes(status) ? ` Estimated ready: ${estimateReadyTime(order)}.` : "";
		setTrackStatus(`Found ${order.id}. Status: ${status}.${ready} It is highlighted below.`, false);
		applyHighlight(true, focusCard);
	}

	if (trackForm && trackInput) {
		trackForm.addEventListener("submit", (event) => {
			event.preventDefault();
			trackOrder(trackInput.value, true);
		});
	}

	renderSavedOrders();

	// orders.html?ref=LDJ-0001 (linked from the receipt) tracks that order straight away.
	const requestedReference = new URLSearchParams(window.location.search).get("ref");
	if (requestedReference && trackInput) {
		trackInput.value = requestedReference;
		trackOrder(requestedReference, false);
	}

	window.addEventListener("storage", (event) => {
		if (event.key === ORDERS_STORAGE_KEY) renderSavedOrders();
	});
});

/* ===== 6. Admin dashboard ===== */
document.addEventListener("DOMContentLoaded", () => {
	if (!document.body || document.body.dataset.page !== "admin") return;

	const pinForm = document.getElementById("admin-pin-form");
	const pinInput = document.getElementById("admin-pin");
	const pinError = document.getElementById("admin-pin-error");
	const dashboard = document.getElementById("admin-dashboard");
	const feedback = document.getElementById("admin-feedback");
	if (!pinForm || !pinInput || !pinError || !dashboard || !feedback) return;

	// This demo PIN is not real security; a real site needs a server-side login.
	const demoPin = "2026";
	const money = (amount) => {
		const numericAmount = Number(amount);
		return `₱${(Number.isFinite(numericAmount) ? numericAmount : 0).toLocaleString("en-PH")}`;
	};
	const svgNamespace = "http://www.w3.org/2000/svg";
	const metricElements = {
		orders: document.getElementById("metric-orders"),
		sales: document.getElementById("metric-total-sales"),
		average: document.getElementById("metric-average-order"),
		pending: document.getElementById("metric-pending-orders")
	};
	const chart = document.getElementById("sales-chart");
	const topItemsList = document.getElementById("top-items");
	const orderTypeList = document.getElementById("orders-by-type");
	const recentOrdersBody = document.getElementById("recent-orders");
	const loadDemoButton = document.getElementById("load-demo-data");
	const clearDataButton = document.getElementById("clear-admin-data");
	const demoNotice = document.getElementById("demo-data-notice");

	/* Report date range: filters the metrics, sales chart, top items, order types and CSV export */
	const rangeButtons = Array.from(document.querySelectorAll("[data-report-range]"));
	const reportSummary = document.getElementById("report-summary");
	const ordersMetricLabel = document.getElementById("metric-orders-label");
	const chartHeading = document.getElementById("sales-chart-heading");
	const exportButton = document.getElementById("export-csv");
	const reportRanges = {
		today: { days: 1, phrase: "today", metricLabel: "Orders today", fileLabel: "today" },
		7: { days: 7, phrase: "in the last 7 days", metricLabel: "Orders, last 7 days", fileLabel: "last-7-days" },
		30: { days: 30, phrase: "in the last 30 days", metricLabel: "Orders, last 30 days", fileLabel: "last-30-days" },
		all: { days: null, phrase: "on all dates", metricLabel: "All orders", fileLabel: "all" }
	};
	let currentRange = "7";

	// manilaDateString and addDaysToDateString are the shared helpers at the top of this file.
	function dateDaysAgo(daysAgo) {
		return addDaysToDateString(manilaDateString(), -daysAgo);
	}

	function orderActivityDate(order) {
		if (typeof order.createdAt === "string" && order.createdAt) {
			const createdAt = new Date(order.createdAt);
			if (Number.isFinite(createdAt.getTime())) return manilaDateString(createdAt);
		}
		return String(order.date || "");
	}

	function createSvgElement(tagName, attributes = {}) {
		const element = document.createElementNS(svgNamespace, tagName);
		Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, String(value)));
		return element;
	}

	function setMetric(element, value) {
		if (element) element.textContent = value;
	}

	// First date of the selected range ("YYYY-MM-DD"), or null for All.
	function rangeStartDate(range) {
		const days = reportRanges[range].days;
		return days ? dateDaysAgo(days - 1) : null;
	}

	// Orders placed in the selected range (by the date each request was placed).
	function filterOrdersByRange(orders, range) {
		const start = rangeStartDate(range);
		return orders.filter((order) => order && typeof order === "object"
			&& (!start || orderActivityDate(order) >= start));
	}

	function daysBetween(startDate, endDate) {
		const toTime = (dateString) => {
			const [year, month, day] = dateString.split("-").map(Number);
			return Date.UTC(year, month - 1, day);
		};
		return Math.round((toTime(endDate) - toTime(startDate)) / 86400000);
	}

	function shortDateLabel(dateString, options) {
		return new Intl.DateTimeFormat("en-PH", { timeZone: MANILA_TIME_ZONE, ...options })
			.format(new Date(`${dateString.length === 7 ? `${dateString}-15` : dateString}T12:00:00+08:00`));
	}

	// Chart bars for the range: hourly for Today, daily up to 31 days, monthly for longer spans.
	function buildSalesBuckets(rangeOrders, range) {
		const today = manilaDateString();
		const salesOrders = rangeOrders.filter((order) => order.status !== "Cancelled" && Number.isFinite(Number(order.total)));
		let buckets;
		let bucketKey;
		let unit;

		if (range === "today") {
			unit = "hour";
			buckets = Array.from({ length: 24 }, (_, hour) => ({
				key: String(hour),
				label: minutesToTimeLabel(hour * 60).replace(":00", ""),
				tooltip: `${minutesToTimeLabel(hour * 60)}–${minutesToTimeLabel(((hour + 1) % 24) * 60)}`,
				value: 0
			}));
			bucketKey = (order) => {
				const createdAt = new Date(order.createdAt);
				return Number.isFinite(createdAt.getTime()) ? String(Math.floor(manilaMinutesNow(createdAt) / 60)) : null;
			};
		} else {
			// All starts at the earliest order (never later than today).
			let start = rangeStartDate(range);
			if (!start) {
				const dates = salesOrders.map(orderActivityDate).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort();
				start = dates.length > 0 && dates[0] < today ? dates[0] : addDaysToDateString(today, -6);
			}
			const span = daysBetween(start, today);
			if (span <= 31) {
				unit = "day";
				buckets = Array.from({ length: span + 1 }, (_, index) => {
					const date = addDaysToDateString(start, index);
					return { key: date, label: shortDateLabel(date, { month: "short", day: "numeric" }), tooltip: formatDisplayDate(date), value: 0 };
				});
				bucketKey = (order) => orderActivityDate(order);
			} else {
				unit = "month";
				buckets = [];
				let month = start.slice(0, 7);
				while (month <= today.slice(0, 7)) {
					buckets.push({
						key: month,
						// "Sep '26" (a plain "Sep 26" would read like a date)
						label: `${shortDateLabel(month, { month: "short" })} '${month.slice(2, 4)}`,
						tooltip: shortDateLabel(month, { month: "long", year: "numeric" }),
						value: 0
					});
					const [year, monthNumber] = month.split("-").map(Number);
					month = monthNumber === 12 ? `${year + 1}-01` : `${year}-${String(monthNumber + 1).padStart(2, "0")}`;
				}
				bucketKey = (order) => orderActivityDate(order).slice(0, 7);
			}
		}

		const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
		salesOrders.forEach((order) => {
			const bucket = byKey.get(bucketKey(order));
			if (bucket) bucket.value += Number(order.total);
		});
		return { buckets, unit };
	}

	function renderSalesChart(rangeOrders, range) {
		if (!chart) return;
		chart.replaceChildren();
		const { buckets, unit } = buildSalesBuckets(rangeOrders, range);
		const headingText = {
			today: "Sales today by hour",
			7: "Sales for the last 7 days",
			30: "Sales for the last 30 days",
			all: `Sales for all dates by ${unit}`
		}[range];
		if (chartHeading) chartHeading.textContent = headingText;

		const values = buckets.map((bucket) => bucket.value);
		const maxSales = Math.max(...values, 1);
		const totalSales = values.reduce((sum, value) => sum + value, 0);
		const best = buckets.reduce((top, bucket) => (bucket.value > top.value ? bucket : top), buckets[0]);
		const chartTop = 34;
		const baseline = 218;
		const chartHeight = baseline - chartTop;
		const startX = 54;
		const endX = 704;
		const slotWidth = (endX - startX) / buckets.length;
		const barWidth = Math.min(44, slotWidth * 0.65);
		// With many bars, only some labels fit; exact values stay in each bar's tooltip and the description.
		const showValues = buckets.length <= 12;
		const labelEvery = Math.ceil(buckets.length / 12);

		const title = createSvgElement("title", { id: "sales-chart-title" });
		title.textContent = headingText;
		const description = createSvgElement("desc", { id: "sales-chart-description" });
		description.textContent = totalSales > 0
			? `Total ${money(totalSales)} from ${buckets[0].tooltip} to ${buckets[buckets.length - 1].tooltip}. Highest: ${best.tooltip} with ${money(best.value)}. Cancelled orders are excluded.`
			: `No sales from ${buckets[0].tooltip} to ${buckets[buckets.length - 1].tooltip}.`;
		chart.append(title, description);
		chart.append(createSvgElement("line", {
			x1: startX - 10, y1: baseline, x2: endX + 6, y2: baseline,
			stroke: "#3B1F14", "stroke-width": 2
		}));

		buckets.forEach((bucket, index) => {
			const barHeight = bucket.value === 0 ? 0 : Math.max(2, (bucket.value / maxSales) * chartHeight);
			const x = startX + index * slotWidth;
			const y = baseline - barHeight;
			const rect = createSvgElement("rect", {
				x: x + (slotWidth - barWidth) / 2,
				y,
				width: barWidth,
				height: barHeight,
				rx: Math.min(4, barWidth / 3),
				fill: "#B5361B"
			});
			const tooltip = createSvgElement("title");
			tooltip.textContent = `${bucket.tooltip}: ${money(bucket.value)}`;
			rect.append(tooltip);
			chart.append(rect);

			if (showValues) {
				const valueLabel = createSvgElement("text", {
					x: x + slotWidth / 2,
					y: Math.max(22, y - 6),
					"text-anchor": "middle",
					"font-size": 10,
					fill: "#3B1F14"
				});
				valueLabel.textContent = money(bucket.value);
				chart.append(valueLabel);
			}

			if (index % labelEvery === 0) {
				const dateLabel = createSvgElement("text", {
					x: x + slotWidth / 2,
					y: baseline + 22,
					"text-anchor": "middle",
					"font-size": 11,
					fill: "#3B1F14"
				});
				dateLabel.textContent = bucket.label;
				chart.append(dateLabel);
			}
		});
	}

	function renderTopItems(orders) {
		if (!topItemsList) return;
		topItemsList.replaceChildren();
		const counts = new Map();
		orders.filter((order) => order && order.status !== "Cancelled").forEach((order) => {
			if (!Array.isArray(order.items)) return;
			order.items.forEach((item) => {
				if (!item || typeof item.name !== "string") return;
				const quantity = Number(item.quantity);
				if (!Number.isFinite(quantity) || quantity <= 0) return;
				counts.set(item.name, (counts.get(item.name) || 0) + quantity);
			});
		});
		const topItems = Array.from(counts.entries()).sort((first, second) => second[1] - first[1]).slice(0, 5);
		if (topItems.length === 0) {
			const empty = document.createElement("li");
			empty.textContent = "No item details available.";
			topItemsList.append(empty);
			return;
		}
		topItems.forEach(([name, quantity]) => {
			const item = document.createElement("li");
			item.textContent = `${name} — ${quantity} ordered`;
			topItemsList.append(item);
		});
	}

	function renderOrderTypes(orders) {
		if (!orderTypeList) return;
		orderTypeList.replaceChildren();
		const counts = { order: 0, reservation: 0, event: 0 };
		orders.forEach((order) => {
			if (order && Object.prototype.hasOwnProperty.call(counts, order.type)) counts[order.type] += 1;
		});
		Object.entries(counts).forEach(([type, count]) => {
			const item = document.createElement("li");
			item.textContent = `${type.charAt(0).toUpperCase()}${type.slice(1)}: ${count}`;
			orderTypeList.append(item);
		});
	}

	function setOrderStatus(orderId, status) {
		if (!ORDER_STATUSES.includes(status)) return;
		try {
			const orders = readSavedOrders();
			const order = orders.find((savedOrder) => savedOrder && savedOrder.id === orderId);
			if (!order) throw new Error(`Saved order ${orderId} was not found.`);
			order.status = status;
			writeSavedOrders(orders);
			renderDashboard();
			feedback.textContent = `${orderId} status updated to ${status}.`;
		} catch (error) {
			console.error("Could not update order status.", error);
			feedback.textContent = "The order status could not be saved in this browser.";
		}
	}

	function renderRecentOrders(orders) {
		if (!recentOrdersBody) return;
		recentOrdersBody.replaceChildren();
		const recentOrders = orders.filter((order) => order && typeof order === "object").slice().sort((first, second) => {
			return String(second.createdAt || second.date || "").localeCompare(String(first.createdAt || first.date || ""))
				|| String(second.id || "").localeCompare(String(first.id || ""));
		}).slice(0, 10);
		if (recentOrders.length === 0) {
			const row = document.createElement("tr");
			const cell = document.createElement("td");
			cell.colSpan = 6;
			cell.textContent = "No orders saved in this browser.";
			row.append(cell);
			recentOrdersBody.append(row);
			return;
		}

		recentOrders.forEach((order) => {
			if (!order || typeof order !== "object") return;
			const row = document.createElement("tr");
			const type = `${String(order.type || "Order")}${order.demo ? " · Demo" : ""}`;
			[String(order.id || ""), type, String(order.date || ""), money(order.total)].forEach((value) => {
				const cell = document.createElement("td");
				cell.textContent = value;
				row.append(cell);
			});

			const statusCell = document.createElement("td");
			statusCell.textContent = String(order.status || "Pending");
			row.append(statusCell);
			const actionsCell = document.createElement("td");
			const actions = document.createElement("div");
			actions.className = "admin-actions";
			if (order.status === "Cancelled") {
				actions.textContent = "No actions";
			} else {
				ORDER_STATUSES.forEach((status) => {
					const button = document.createElement("button");
					button.type = "button";
					button.className = `btn btn-sm ${order.status === status ? "btn-primary" : "btn-outline"}`;
					button.textContent = status;
					button.setAttribute("aria-label", `Set ${String(order.id)} status to ${status}`);
					button.setAttribute("aria-pressed", String(order.status === status));
					button.addEventListener("click", () => setOrderStatus(order.id, status));
					actions.append(button);
				});
			}
			actionsCell.append(actions);
			row.append(actionsCell);
			recentOrdersBody.append(row);
		});
	}

	function renderDashboard() {
		let orders;
		try {
			orders = readSavedOrders();
		} catch (error) {
			console.error("Could not read orders for the admin dashboard.", error);
			feedback.textContent = "Orders could not be read from this browser.";
			return;
		}

		// Metrics, chart, top items and order types use only orders in the selected date range.
		const range = reportRanges[currentRange];
		const rangeOrders = filterOrdersByRange(orders, currentRange);
		const salesOrders = rangeOrders.filter((order) => order.status !== "Cancelled");
		const totalSales = salesOrders.reduce((sum, order) => {
			const total = Number(order.total);
			return sum + (Number.isFinite(total) ? total : 0);
		}, 0);
		setMetric(metricElements.orders, String(rangeOrders.length));
		if (ordersMetricLabel) ordersMetricLabel.textContent = range.metricLabel;
		setMetric(metricElements.sales, money(totalSales));
		// Average order is rounded to whole pesos.
		setMetric(metricElements.average, money(salesOrders.length ? Math.round(totalSales / salesOrders.length) : 0));
		setMetric(metricElements.pending, String(rangeOrders.filter((order) => order.status === "Pending").length));

		if (reportSummary) {
			const today = manilaDateString();
			const start = rangeStartDate(currentRange);
			let dates = "";
			if (currentRange === "today") dates = ` (${formatDisplayDate(today)})`;
			else if (start) dates = ` (${formatDisplayDate(start)} to ${formatDisplayDate(today)})`;
			reportSummary.textContent = `Showing ${rangeOrders.length} order${rangeOrders.length === 1 ? "" : "s"} placed ${range.phrase}${dates}. Dates are when each request was placed; cancelled orders are not counted in sales.`;
		}

		if (demoNotice) demoNotice.hidden = !orders.some((order) => order && order.demo === true);
		if (loadDemoButton) loadDemoButton.hidden = orders.length !== 0;
		renderSalesChart(rangeOrders, currentRange);
		renderTopItems(rangeOrders);
		renderOrderTypes(rangeOrders);
		// The recent orders table is a work list, so it always shows every date.
		renderRecentOrders(orders);
	}

	function createDemoOrders() {
		const menuItems = [
			{ name: "Budget Meal", price: 99 },
			{ name: "Lechon Paksiw", price: 149 },
			{ name: "Lechon Meal with Unli Rice", price: 129 },
			{ name: "Curly Fries Platter", price: 249 },
			{ name: "Fruit Salad", price: 79 }
		];
		const eventTypes = ["Birthday", "Wedding", "Christening", "Corporate", "Fiesta", "Other"];
		const statuses = ["Pending", "Confirmed", "Ready", "Completed"];
		const times = ["10:00 AM", "12:00 PM", "2:00 PM", "4:00 PM", "6:00 PM", "8:00 PM", "9:00 PM"];
		return Array.from({ length: 30 }, (_, index) => {
			const type = ["order", "reservation", "event"][index % 3];
			// 18 demo orders in the last 7 days (3 of them today), the rest spread over days 7 to 29.
			const orderDate = dateDaysAgo(index < 18 ? index % 7 : 7 + (index - 18) * 2);
			const placedHour = String(10 + (index % 12)).padStart(2, "0");
			let items;
			let eventType;
			if (type === "reservation" || type === "event") {
				const size = LECHON_SIZE_DATA[(index * 3) % LECHON_SIZE_DATA.length];
				items = [{ name: `${type === "reservation" ? "Whole Lechon" : "Lechon"}: ${size.name}`, price: size.price, quantity: 1 }];
				if (type === "event") eventType = eventTypes[index % eventTypes.length];
			} else {
				const item = menuItems[index % menuItems.length];
				items = [{ ...item, quantity: (index % 3) + 1 }];
			}
			const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
			return {
				id: `LDJ-DEMO-${String(index + 1).padStart(3, "0")}`,
				type,
				items,
				total,
				date: orderDate,
				createdAt: `${orderDate}T${placedHour}:00:00+08:00`,
				status: statuses[index % statuses.length],
				name: `Demo Customer ${String(index + 1).padStart(2, "0")}`,
				time: times[index % times.length],
				payment: index % 2 === 0 ? "Cash" : "GCash",
				eventType,
				guests: type === "event" ? 25 + ((index * 7) % 80) : undefined,
				demo: true
			};
		});
	}

	/* Menu availability editor (saved under "lechonDeJayMenu") */
	const menuTable = document.getElementById("menu-availability-table");
	const menuFeedback = document.getElementById("menu-feedback");
	const resetMenuButton = document.getElementById("reset-menu");
	const menuCategories = ["Whole Lechon", "Meals", "Snacks & Sides", "Desserts & Drinks", "Add-ons"];
	let menuFieldId = 0;

	function setMenuFeedback(message) {
		if (menuFeedback) menuFeedback.textContent = message;
	}

	// Every lechon size and menu item, with the current price and sold-out flag.
	function getAllMenuEntries(settings = readMenuSettings()) {
		return [
			...getLechonSizes(settings).map((size) => ({ ...size, category: "Whole Lechon", label: `Lechon: ${size.name}` })),
			...getMenuItems(settings).map((item) => ({ ...item, label: item.name }))
		];
	}

	// Saves one item. Entries that match the defaults are removed so storage stays small.
	function saveMenuEntry(key, changes) {
		const settings = readMenuSettings();
		const entry = getAllMenuEntries(settings).find((menuEntry) => menuEntry.key === key);
		if (!entry) throw new Error(`Menu item ${key} was not found.`);
		const next = { price: entry.price, soldOut: entry.soldOut, ...changes };
		if (next.price === entry.basePrice && !next.soldOut) delete settings[key];
		else settings[key] = next;
		writeMenuSettings(settings);
		return { ...entry, ...next };
	}

	// Updates one table row in place so keyboard focus is not lost.
	function updateMenuRow(row, entry) {
		const input = row.querySelector(".menu-price-input");
		const hint = row.querySelector(".menu-price-hint");
		const status = row.querySelector(".status");
		const toggle = row.querySelector(".menu-toggle");
		if (input) {
			input.value = String(entry.price);
			input.classList.remove("invalid");
			input.removeAttribute("aria-invalid");
		}
		if (hint) hint.textContent = entry.price !== entry.basePrice ? `Default ${money(entry.basePrice)}` : "";
		if (status) {
			status.className = `status ${entry.soldOut ? "status-sold-out" : "status-available"}`;
			status.textContent = entry.soldOut ? "Sold out" : "Available";
		}
		if (toggle) {
			toggle.dataset.soldOut = String(entry.soldOut);
			toggle.className = `btn btn-sm menu-toggle ${entry.soldOut ? "btn-primary" : "btn-outline"}`;
			const toggleText = toggle.querySelector(".menu-toggle-text");
			if (toggleText) toggleText.textContent = entry.soldOut ? "Mark available" : "Mark sold out";
		}
	}

	function createMenuRow(entry) {
		const row = document.createElement("tr");
		row.dataset.menuKey = entry.key;

		const nameCell = document.createElement("td");
		nameCell.textContent = entry.label;
		if (entry.serves) {
			const serves = document.createElement("span");
			serves.className = "small";
			serves.textContent = ` Serves ${entry.serves}`;
			nameCell.append(document.createElement("br"), serves);
		}

		menuFieldId += 1;
		const inputId = `menu-price-${menuFieldId}`;
		const priceCell = document.createElement("td");
		const label = document.createElement("label");
		label.className = "sr-only";
		label.htmlFor = inputId;
		label.textContent = `Price of ${entry.label} in pesos`;
		const input = document.createElement("input");
		input.id = inputId;
		input.className = "menu-price-input";
		input.type = "number";
		input.min = "1";
		input.max = String(MENU_PRICE_MAX);
		input.step = "1";
		input.inputMode = "numeric";
		input.dataset.label = entry.label;
		const hint = document.createElement("span");
		hint.id = `${inputId}-hint`;
		hint.className = "small menu-price-hint";
		input.setAttribute("aria-describedby", hint.id);
		priceCell.append(label, input, hint);

		// Status pill; text and color are set by updateMenuRow.
		const statusCell = document.createElement("td");
		const status = document.createElement("span");
		status.className = "status";
		statusCell.append(status);

		// Toggle button; the hidden item name makes it "Mark sold out: Fruit Salad" for screen readers.
		const toggleCell = document.createElement("td");
		const toggle = document.createElement("button");
		toggle.type = "button";
		toggle.className = "menu-toggle";
		const toggleText = document.createElement("span");
		toggleText.className = "menu-toggle-text";
		const toggleName = document.createElement("span");
		toggleName.className = "sr-only";
		toggleName.textContent = `: ${entry.label}`;
		toggle.append(toggleText, toggleName);
		toggleCell.append(toggle);

		row.append(nameCell, priceCell, statusCell, toggleCell);
		updateMenuRow(row, entry);
		return row;
	}

	function renderMenuEditor() {
		if (!menuTable) return;
		menuTable.querySelectorAll("tbody").forEach((body) => body.remove());
		const entries = getAllMenuEntries();
		menuCategories.forEach((category) => {
			const group = entries.filter((entry) => entry.category === category);
			if (group.length === 0) return;
			const body = document.createElement("tbody");
			const headingRow = document.createElement("tr");
			headingRow.className = "menu-editor-group";
			const heading = document.createElement("th");
			heading.scope = "rowgroup";
			heading.colSpan = 4;
			heading.textContent = category;
			headingRow.append(heading);
			body.append(headingRow);
			group.forEach((entry) => body.append(createMenuRow(entry)));
			menuTable.append(body);
		});
	}

	if (menuTable) {
		// Price edits are saved when the field changes (Enter or leaving the field).
		menuTable.addEventListener("change", (event) => {
			const input = event.target;
			if (!(input instanceof HTMLInputElement) || !input.classList.contains("menu-price-input")) return;
			const row = input.closest("tr[data-menu-key]");
			if (!row) return;
			const price = Number(input.value);
			if (input.value.trim() === "" || !isValidMenuPrice(price)) {
				input.classList.add("invalid");
				input.setAttribute("aria-invalid", "true");
				setMenuFeedback(`Enter a whole peso amount from 1 to ${MENU_PRICE_MAX.toLocaleString("en-PH")} for ${input.dataset.label}.`);
				return;
			}
			try {
				const entry = saveMenuEntry(row.dataset.menuKey, { price });
				updateMenuRow(row, entry);
				setMenuFeedback(`${entry.label} price set to ${money(entry.price)}.`);
			} catch (error) {
				console.error("Could not save the menu price.", error);
				setMenuFeedback("The price could not be saved in this browser.");
			}
		});

		// Sold out / Available toggle.
		menuTable.addEventListener("click", (event) => {
			const toggle = event.target.closest(".menu-toggle");
			if (!toggle || !menuTable.contains(toggle)) return;
			const row = toggle.closest("tr[data-menu-key]");
			if (!row) return;
			try {
				const entry = saveMenuEntry(row.dataset.menuKey, { soldOut: toggle.dataset.soldOut !== "true" });
				updateMenuRow(row, entry);
				setMenuFeedback(`${entry.label} is now ${entry.soldOut ? "sold out" : "available"}.`);
			} catch (error) {
				console.error("Could not save menu availability.", error);
				setMenuFeedback("Availability could not be saved in this browser.");
			}
		});
	}

	if (resetMenuButton) {
		resetMenuButton.addEventListener("click", () => {
			if (!window.confirm("Reset all menu prices and sold-out items to the defaults?")) return;
			try {
				localStorage.removeItem(MENU_STORAGE_KEY);
				renderMenuEditor();
				setMenuFeedback("Menu reset. All items are available at their default prices.");
			} catch (error) {
				console.error("Could not reset the menu.", error);
				setMenuFeedback("The menu could not be reset in this browser.");
			}
		});
	}

	/* Date range buttons */
	function selectRange(range) {
		if (!reportRanges[range]) return;
		currentRange = range;
		rangeButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.reportRange === range)));
		renderDashboard();
	}
	rangeButtons.forEach((button) => {
		button.addEventListener("click", () => selectRange(button.dataset.reportRange));
	});

	/* Export to CSV (orders in the selected date range) */
	// Quotes a value for CSV. Text starting with = + - or @ gets a leading ' so spreadsheet apps do not run it as a formula.
	function csvCell(value) {
		let text = value === undefined || value === null ? "" : String(value);
		if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
		return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
	}

	function buildOrdersCsv(orders) {
		const header = ["id", "type", "date", "time", "name", "items", "total", "payment", "status"];
		const rows = orders.map((order) => {
			const items = Array.isArray(order.items)
				? order.items
					.filter((item) => item && item.name)
					.map((item) => `${item.name} x${Number(item.quantity) > 0 ? Number(item.quantity) : 1}`)
					.join("; ")
				: "";
			const total = Number(order.total);
			return [
				order.id, order.type, order.date, order.time, order.name, items,
				Number.isFinite(total) ? total : 0, order.payment, order.status || "Pending"
			];
		});
		// The byte order mark helps Excel read letters such as ñ correctly.
		return `﻿${[header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n")}\r\n`;
	}

	function exportOrdersCsv() {
		let orders;
		try {
			orders = readSavedOrders();
		} catch (error) {
			console.error("Could not read orders for the CSV export.", error);
			feedback.textContent = "Orders could not be read from this browser.";
			return;
		}
		const range = reportRanges[currentRange];
		// Oldest first, compared as real times (saved orders use UTC, demo orders use +08:00).
		const placedTime = (order) => {
			const time = new Date(order.createdAt || `${order.date}T00:00:00+08:00`).getTime();
			return Number.isFinite(time) ? time : 0;
		};
		const rangeOrders = filterOrdersByRange(orders, currentRange).sort((first, second) => {
			return placedTime(first) - placedTime(second) || String(first.id || "").localeCompare(String(second.id || ""));
		});
		if (rangeOrders.length === 0) {
			feedback.textContent = `There are no orders placed ${range.phrase} to export.`;
			return;
		}
		const blob = new Blob([buildOrdersCsv(rangeOrders)], { type: "text/csv;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = `lechon-de-jay-orders-${range.fileLabel}-${manilaDateString()}.csv`;
		document.body.append(link);
		link.click();
		link.remove();
		window.setTimeout(() => URL.revokeObjectURL(url), 1000);
		feedback.textContent = `Exported ${rangeOrders.length} order${rangeOrders.length === 1 ? "" : "s"} placed ${range.phrase} to ${link.download}.`;
	}

	if (exportButton) exportButton.addEventListener("click", exportOrdersCsv);

	pinForm.addEventListener("submit", (event) => {
		event.preventDefault();
		if (pinInput.value !== demoPin) {
			pinError.textContent = "Incorrect demo PIN. Try again.";
			pinInput.value = "";
			pinInput.focus();
			return;
		}
		pinError.textContent = "";
		pinForm.hidden = true;
		dashboard.hidden = false;
		feedback.textContent = "";
		renderDashboard();
		renderMenuEditor();
	});

	if (loadDemoButton) {
		loadDemoButton.addEventListener("click", () => {
			try {
				if (readSavedOrders().length > 0) {
					feedback.textContent = "Demo data can only be loaded when there are no saved orders.";
					renderDashboard();
					return;
				}
				writeSavedOrders(createDemoOrders());
				renderDashboard();
				feedback.textContent = "30 demo orders have been added to this browser.";
			} catch (error) {
				console.error("Could not load demo orders.", error);
				feedback.textContent = "Demo orders could not be saved in this browser.";
			}
		});
	}

	if (clearDataButton) {
		clearDataButton.addEventListener("click", () => {
			if (!window.confirm("Clear all saved orders and demo data from this browser?")) return;
			try {
				writeSavedOrders([]);
				renderDashboard();
				feedback.textContent = "All local orders and demo data have been cleared.";
			} catch (error) {
				console.error("Could not clear saved orders.", error);
				feedback.textContent = "Orders could not be cleared from this browser.";
			}
		});
	}

	window.addEventListener("storage", (event) => {
		if (event.key === ORDERS_STORAGE_KEY && !dashboard.hidden) renderDashboard();
		if ((event.key === MENU_STORAGE_KEY || event.key === null) && !dashboard.hidden) renderMenuEditor();
	});
});

/* ===== 7. Store status ===== */
document.addEventListener("DOMContentLoaded", () => {
	const status = document.getElementById("store-status");
	if (!status) return;

	function updateStoreStatus() {
		const parts = new Intl.DateTimeFormat("en-PH", {
			timeZone: "Asia/Manila",
			hour: "2-digit",
			minute: "2-digit",
			hourCycle: "h23"
		}).formatToParts(new Date());

		const hour = Number(parts.find((part) => part.type === "hour")?.value || 0);
		const minute = Number(parts.find((part) => part.type === "minute")?.value || 0);
		const currentMinutes = hour * 60 + minute;
		const isOpen = currentMinutes >= 10 * 60 && currentMinutes < 22 * 60;

		status.textContent = isOpen ? "Open now" : "Closed – opens 10 AM";
		status.classList.toggle("is-open", isOpen);
		status.classList.toggle("is-closed", !isOpen);
	}

	updateStoreStatus();
	window.setInterval(updateStoreStatus, 60 * 1000);
});

/* ===== 8. Shared scroll and header effects ===== */
document.addEventListener("DOMContentLoaded", () => {
	const header = document.querySelector(".site-header");
	if (header) {
		const updateHeaderShadow = () => header.classList.toggle("is-scrolled", window.scrollY > 0);
		updateHeaderShadow();
		window.addEventListener("scroll", updateHeaderShadow, { passive: true });
	}

	const main = document.querySelector("main");
	const reducedMotion = window.matchMedia
		? window.matchMedia("(prefers-reduced-motion: reduce)").matches
		: false;
	if (!main || reducedMotion || !("IntersectionObserver" in window)) return;

	const revealTargets = main.querySelectorAll(
		"section, .menu-card, .serve-card-link, .review-card, .event-card, .order-item-card, .record-card, .stat, .size-calculator, .form-box, .chart-box, .info-box"
	);
	if (revealTargets.length === 0) return;

	const observer = new IntersectionObserver((entries, currentObserver) => {
		entries.forEach((entry) => {
			if (!entry.isIntersecting) return;
			entry.target.classList.add("is-visible");
			currentObserver.unobserve(entry.target);
		});
	}, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });

	revealTargets.forEach((target) => {
		target.classList.add("scroll-reveal");
		observer.observe(target);
	});
	document.body.classList.add("motion-reveal-enabled");
});

/* ===== 9. Menu page availability (prices and sold-out badges from the admin menu) ===== */
document.addEventListener("DOMContentLoaded", () => {
	if (!document.body || document.body.dataset.page !== "menu") return;

	// Cards are matched by data-menu-item (regular items) or data-lechon-size (whole lechon).
	const cards = Array.from(document.querySelectorAll(".menu-card[data-menu-item], .menu-card[data-lechon-size]"));
	if (cards.length === 0) return;

	// Links cannot use the disabled attribute, so the href is stored and removed instead.
	function setLinkDisabled(link, disabled) {
		if (disabled) {
			if (link.hasAttribute("href")) link.dataset.href = link.getAttribute("href");
			link.removeAttribute("href");
			link.setAttribute("role", "link");
			link.setAttribute("aria-disabled", "true");
			link.classList.add("is-disabled");
		} else if (link.dataset.href) {
			link.setAttribute("href", link.dataset.href);
			delete link.dataset.href;
			link.removeAttribute("role");
			link.removeAttribute("aria-disabled");
			link.classList.remove("is-disabled");
		}
	}

	function applyMenuToMenuPage() {
		const settings = readMenuSettings();
		const itemsByName = new Map(getMenuItems(settings).map((item) => [item.name, item]));
		const sizesByName = new Map(getLechonSizes(settings).map((size) => [size.name, size]));

		cards.forEach((card) => {
			const entry = card.dataset.lechonSize
				? sizesByName.get(card.dataset.lechonSize)
				: itemsByName.get(card.dataset.menuItem);
			if (!entry) return;
			const price = card.querySelector(".price");
			if (price) price.textContent = formatMoney(entry.price);
			card.classList.toggle("is-sold-out", entry.soldOut);
			setSoldOutBadge(card.querySelector(".menu-image"), entry.soldOut);
			const link = card.querySelector("a.btn");
			if (link) setLinkDisabled(link, entry.soldOut);
		});
	}

	applyMenuToMenuPage();
	window.addEventListener("storage", (event) => {
		if (event.key === MENU_STORAGE_KEY || event.key === null) applyMenuToMenuPage();
	});
});

/* ===== 10. "Ask Jay" chat assistant (rule-based keyword answers, every page) ===== */
document.addEventListener("DOMContentLoaded", () => {
	if (!document.body || document.getElementById("ask-jay")) return;

	// Button and avatar image: the Lechon De Jay mascot.
	const askJayIcon = "assets/mascot.png";
	const mapUrl = "https://www.google.com/maps?q=14.4427700,120.9677097";
	const facebookUrl = "https://www.facebook.com/share/1K9S4BzeRE/?mibextid=wwXIfr";
	const reducedMotion = window.matchMedia
		? window.matchMedia("(prefers-reduced-motion: reduce)").matches
		: false;
	const quickReplies = [
		"Are you open now?",
		"Where are you located?",
		"How can I pay?",
		"Do you deliver?",
		"Menu prices",
		"Lechon for 40 guests",
		"How do I order?",
		"Contact us"
	];

	/* Building the widget */
	function createElement(tagName, className, text) {
		const element = document.createElement(tagName);
		if (className) element.className = className;
		if (text) element.textContent = text;
		return element;
	}

	const widget = createElement("div", "chat-widget");
	widget.id = "ask-jay";

	const panel = createElement("section", "chat-panel");
	panel.id = "ask-jay-panel";
	panel.setAttribute("role", "dialog");
	panel.setAttribute("aria-labelledby", "ask-jay-title");
	panel.hidden = true;

	const header = createElement("div", "chat-header");
	const avatar = createElement("img", "chat-avatar");
	avatar.src = askJayIcon;
	avatar.alt = "";
	const headingGroup = createElement("div", "chat-heading");
	const title = createElement("h2", "chat-title", "Ask Jay");
	title.id = "ask-jay-title";
	headingGroup.append(title, createElement("p", "chat-subtitle", "Quick answers about Lechon De Jay"));
	const closeButton = createElement("button", "chat-close", "×");
	closeButton.type = "button";
	closeButton.setAttribute("aria-label", "Close chat");
	header.append(avatar, headingGroup, closeButton);

	// The log can be scrolled with the keyboard; new replies are announced by the live region below.
	const log = createElement("div", "chat-log");
	log.setAttribute("role", "region");
	log.setAttribute("aria-label", "Chat messages");
	log.tabIndex = 0;
	const announcer = createElement("p", "sr-only");
	announcer.setAttribute("aria-live", "polite");
	announcer.setAttribute("aria-atomic", "true");

	const chips = createElement("div", "chat-chips");
	chips.setAttribute("role", "group");
	chips.setAttribute("aria-label", "Suggested questions");
	quickReplies.forEach((question) => {
		const chip = createElement("button", "chat-chip", question);
		chip.type = "button";
		chips.append(chip);
	});

	const form = createElement("form", "chat-form");
	const inputLabel = createElement("label", "sr-only", "Type your question");
	inputLabel.htmlFor = "ask-jay-input";
	const input = createElement("input", "chat-input");
	input.id = "ask-jay-input";
	input.type = "text";
	input.autocomplete = "off";
	input.maxLength = 200;
	input.placeholder = "Ask about hours, prices, sizes…";
	const sendButton = createElement("button", "btn btn-primary btn-sm", "Send");
	sendButton.type = "submit";
	form.append(inputLabel, input, sendButton);

	panel.append(header, log, announcer, chips, form);

	const launcher = createElement("button", "chat-launcher");
	launcher.type = "button";
	launcher.setAttribute("aria-expanded", "false");
	launcher.setAttribute("aria-controls", panel.id);
	const launcherImage = createElement("img", "chat-launcher-img");
	launcherImage.src = askJayIcon;
	launcherImage.alt = "";
	launcher.append(launcherImage, createElement("span", "chat-launcher-text", "Ask Jay"));

	widget.append(panel, launcher);
	document.body.append(widget);
	document.body.classList.add("has-chat");

	/* Showing messages */
	// A reply is a list of paragraphs. Each paragraph is a list of parts (text or { text, href, external })
	// or { list: [...] } for a bulleted list.
	const link = (text, href, external = false) => ({ text, href, external });

	function renderParts(parent, parts) {
		parts.forEach((part) => {
			if (typeof part === "string") {
				parent.append(part);
				return;
			}
			const anchor = createElement("a", "", part.text);
			anchor.href = part.href;
			if (part.external) {
				anchor.target = "_blank";
				anchor.rel = "noopener";
			}
			parent.append(anchor);
		});
	}

	function partsToText(parts) {
		return parts.map((part) => (typeof part === "string" ? part : part.text)).join("");
	}

	function addMessage(sender, paragraphs) {
		const message = createElement("div", `chat-msg chat-msg-${sender}`);
		message.append(createElement("span", "sr-only", sender === "bot" ? "Jay: " : "You: "));
		paragraphs.forEach((paragraph) => {
			if (paragraph && Array.isArray(paragraph.list)) {
				const list = createElement("ul");
				paragraph.list.forEach((item) => list.append(createElement("li", "", item)));
				message.append(list);
				return;
			}
			const text = createElement("p");
			renderParts(text, paragraph);
			message.append(text);
		});
		log.append(message);
		log.scrollTop = log.scrollHeight;
	}

	function announce(paragraphs) {
		const text = paragraphs
			.map((paragraph) => (Array.isArray(paragraph.list) ? paragraph.list.join(". ") : partsToText(paragraph)))
			.join(" ");
		// Clearing first makes screen readers repeat an answer that is the same as the last one.
		announcer.textContent = "";
		window.setTimeout(() => { announcer.textContent = `Jay says: ${text}`; }, 50);
	}

	/* Answers */
	const greetingReply = [["Hi, I'm Jay! Ask me about our hours, location, payment, menu prices, lechon sizes or how to order. You can also tap a suggestion below."]];
	const fallbackReply = [["Sorry, I don't know that one yet. Try one of the suggestions below, or reach our team on the ", link("Contact page", "contact.html"), "."]];

	function hoursReply() {
		const minutes = manilaMinutesNow();
		let status = "Yes, we're open right now!";
		if (minutes < 10 * 60) status = "We're closed right now. We open today at 10 AM.";
		else if (minutes >= 22 * 60) status = "We're closed for today. We open again tomorrow at 10 AM.";
		return [[status], ["We're open daily from 10 AM to 10 PM (Philippine time). The last pickup time slot is 9:00 PM."]];
	}

	function locationReply() {
		return [
			["We're at Casimiro Westville, Ligas 2, Bacoor City, Cavite."],
			[link("Open in Google Maps", mapUrl, true), " · ", link("Contact page", "contact.html")]
		];
	}

	function paymentReply(mentionsCard) {
		return [[`${mentionsCard ? "Sorry, we don't accept credit or debit cards. " : ""}You can pay with cash, GCash or Maya.${mentionsCard ? "" : " We don't accept cards."}`]];
	}

	function deliveryReply() {
		return [
			["Sorry, we don't deliver. We're dine-in and takeout only."],
			["You can order ahead and pick up at the store: ", link("Order Now", "order.html?tab=order"), "."]
		];
	}

	function orderReply() {
		return [
			["To order meals, open Order Now, add items with the + buttons, choose dine-in or takeout, pick a date and time, then submit. You'll get a reference number like LDJ-0001."],
			[link("Order Now", "order.html?tab=order"), " · ", link("Reserve Lechon", "order.html?tab=reserve"), " · ", link("Book an Event", "order.html?tab=event")]
		];
	}

	function reserveReply() {
		return [
			[`To reserve a whole lechon, open Reserve Lechon, choose a size (the calculator can help), pick a pickup date at least ${RESERVATION_NOTICE_DAYS} days ahead and a time, then submit.`],
			[link("Reserve Lechon", "order.html?tab=reserve")]
		];
	}

	function eventReply() {
		return [
			["To book an event, open Book an Event, choose the event type, enter your guest count and date, then submit. Staff will confirm availability."],
			[link("Book an Event", "order.html?tab=event")]
		];
	}

	function trackReply() {
		return [["You can see your saved requests and their status on the ", link("Orders page", "orders.html"), ". Pending requests can be cancelled there."]];
	}

	function contactReply() {
		return [
			["The quickest way to reach us is our ", link("Facebook page", facebookUrl, true), "."],
			["You can also visit the store or use the form on the ", link("Contact page", "contact.html"), "."]
		];
	}

	// Price range per category, using the admin's current prices.
	function menuReply() {
		const entries = [
			...getMenuItems(),
			...getLechonSizes().map((size) => ({ ...size, category: "Whole Lechon" }))
		];
		const lines = ["Meals", "Snacks & Sides", "Desserts & Drinks", "Add-ons", "Whole Lechon"].map((category) => {
			const prices = entries.filter((entry) => entry.category === category).map((entry) => entry.price);
			if (prices.length === 0) return "";
			const low = Math.min(...prices);
			const high = Math.max(...prices);
			return `${category}: ${low === high ? formatMoney(low) : `${formatMoney(low)}–${formatMoney(high)}`}`;
		}).filter(Boolean);
		return [["Here are our prices:"], { list: lines }, ["See every item on the ", link("Menu page", "menu.html"), "."]];
	}

	function lechonPriceReply() {
		const lines = getLechonSizes().map((size) => `${size.name}: ${formatMoney(size.price)}, serves ${size.serves}${size.soldOut ? " (sold out)" : ""}`);
		return [["Whole lechon prices:"], { list: lines }, ["Not sure which size? Tell me your guest count, like \"lechon for 40 guests\"."]];
	}

	function sizeListReply() {
		const sizes = getLechonSizes();
		const first = sizes[0];
		const last = sizes[sizes.length - 1];
		return [
			[`We have ${sizes.length} lechon sizes, from ${first.name} (serves ${first.serves}) to ${last.name} (serves ${last.serves}).`],
			["Tell me your guest count, like \"lechon for 40 guests\", and I'll suggest one. You can also use the calculator on ", link("Reserve Lechon", "order.html?tab=reserve"), "."]
		];
	}

	function sizeRecommendationReply(guestCount) {
		if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 500) {
			return [["Please give a guest count from 1 to 500, like \"lechon for 40 guests\"."]];
		}
		const recommendation = recommendLechonSize(guestCount);
		if (!recommendation) {
			return [["Sorry, all lechon sizes are sold out right now. Please check back later or ", link("contact us", "contact.html"), "."]];
		}
		const { size, idealSize, tooManyGuests } = recommendation;
		const notes = [];
		if (idealSize.soldOut) notes.push(`${idealSize.name} is sold out, so this is the ${tooManyGuests ? "largest" : "next"} available size.`);
		if (tooManyGuests) notes.push(`For more than ${size.maxGuests} guests, contact us about additional lechon.`);
		const reply = [[`For ${guestCount} guest${guestCount === 1 ? "" : "s"}, I suggest the ${size.name} lechon. It serves ${size.serves} and costs ${formatMoney(size.price)}.`]];
		if (notes.length > 0) reply.push([notes.join(" ")]);
		reply.push([
			link(`Reserve the ${size.name}`, `order.html?tab=reserve&size=${encodeURIComponent(size.name)}`),
			` · Reservations need at least ${RESERVATION_NOTICE_DAYS} days' notice.`
		]);
		return reply;
	}

	/* Matching menu items and lechon sizes named in a question */
	const itemKeywords = [
		["budget", ["Budget Meal"]],
		["paksiw", ["Lechon Paksiw"]],
		["unli", ["Lechon Meal with Unli Rice"]],
		["crew", ["Crew Meal: Rice + Lechon", "Crew Meal: Rice + Lechon + Vegetable", "Crew Meal: Rice + Lechon + Vegetable + Dessert"]],
		["fries", ["Curly Fries Platter"]],
		["nachos", ["Crazy Loaded Nachos"]],
		["salad", ["Fruit Salad"]],
		["refreshment", ["Refreshments"]],
		["iced tea", ["Refreshments"]],
		["juice", ["Refreshments"]],
		["drink", ["Refreshments"]],
		["bites", ["Lechon Bites"]],
		["cheese", ["Cheese Sauce"]]
	];
	const sizeAliases = { "X-Large": ["xl"], "XX-Large": ["xxl"], "Super Jumbo": ["superjumbo"], "De Leche": ["deleche"] };

	function findItems(text) {
		const names = new Set();
		itemKeywords.forEach(([keyword, itemNames]) => {
			if (text.includes(keyword)) itemNames.forEach((name) => names.add(name));
		});
		return getMenuItems().filter((item) => names.has(item.name));
	}

	function findSizes(text) {
		// "-" counts as part of a word so "large" does not match inside "x-large".
		return getLechonSizes().filter((size) => {
			const aliases = [size.name.toLowerCase(), ...(sizeAliases[size.name] || [])];
			return aliases.some((alias) => {
				const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
				return new RegExp(`(^|[^a-z0-9-])${escaped}($|[^a-z0-9-])`).test(text);
			});
		});
	}

	function priceReply(items, sizes) {
		const lines = [
			...items.map((item) => `${item.name}: ${formatMoney(item.price)}${item.soldOut ? " (sold out right now)" : ""}`),
			...sizes.map((size) => `${size.name} lechon: ${formatMoney(size.price)}, serves ${size.serves}${size.soldOut ? " (sold out right now)" : ""}`)
		];
		const reply = [{ list: lines }];
		const availableSizes = sizes.filter((size) => !size.soldOut);
		if (availableSizes.length === 1 && items.length === 0) {
			reply.push([link(`Reserve the ${availableSizes[0].name}`, `order.html?tab=reserve&size=${encodeURIComponent(availableSizes[0].name)}`)]);
		} else {
			reply.push(["See everything on the ", link("Menu page", "menu.html"), "."]);
		}
		return reply;
	}

	// Picks an answer by keyword. Order matters: more specific topics are checked first.
	function getReply(question) {
		const text = ` ${question.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim()} `;
		const wordCount = text.trim().split(" ").filter(Boolean).length;
		const test = (pattern) => pattern.test(text);
		const asksPrice = test(/\b(price|prices|cost|costs|how much|magkano|presyo)\b/);
		const mentionsLechon = test(/\blechon\b/);

		// "lechon for 40 guests", "how big for 25 people", "enough to feed 60"
		const guestMatch = text.match(/(\d{1,4})\s*(?:guests?|people|persons?|pax|tao|bisita|heads?)\b/)
			|| text.match(/\b(?:for|feed|serve|serves)\s+(\d{1,4})\b/);
		if (guestMatch) return sizeRecommendationReply(Number(guestMatch[1]));

		if (test(/\b(deliver|delivers|delivery|delivered|grab|foodpanda|lalamove|padala)\b/)) return deliveryReply();
		if (test(/\b(pay|paying|payment|payments|gcash|maya|paymaya|cash|card|cards|credit|debit|bayad)\b/)) {
			return paymentReply(test(/\b(card|cards|credit|debit|visa|mastercard)\b/));
		}

		const items = findItems(text);
		const sizes = asksPrice || mentionsLechon || wordCount <= 3 ? findSizes(text) : [];
		if ((items.length > 0 || sizes.length > 0) && (asksPrice || wordCount <= 4)) return priceReply(items, sizes);
		if (asksPrice && mentionsLechon && items.length === 0) return lechonPriceReply();

		if (test(/\b(open|opening|close|closing|closed|hours?|schedule|bukas|sarado)\b/) || test(/\bwhat time\b/)) return hoursReply();
		if (test(/\b(where|location|located|address|map|maps|directions?|landmark|saan)\b/)) return locationReply();
		if (test(/\b(size|sizes|how big|serves?)\b/)) return sizeListReply();
		if (test(/\b(track|tracking|status|my orders?|cancel|reference)\b/)) return trackReply();
		if (test(/\b(events?|book|booking|party|catering|wedding|birthday|christening|fiesta|corporate)\b/)) return eventReply();
		if (test(/\b(reserve|reserving|reservations?|advance)\b/)) return reserveReply();
		if (test(/\b(order|ordering|buy|pickup|pick up|takeout|take out|dine in|dine-in)\b/)) return orderReply();
		if (items.length > 0 || sizes.length > 0) return priceReply(items, sizes);
		if (asksPrice || test(/\b(menu|food|foods|meals?|eat|snacks?|desserts?)\b/)) return menuReply();
		if (test(/\b(contact|phone|call|number|facebook|fb|message|email|reach)\b/)) return contactReply();
		if (test(/\b(thanks?|thank you|salamat|ty)\b/)) return [["You're welcome! Enjoy your lechon."]];
		if (test(/\b(hi|hello|hey|kumusta|kamusta|good (morning|afternoon|evening))\b/)) return greetingReply;
		return fallbackReply;
	}

	/* Conversation flow */
	let pendingReply = null;

	function ask(question) {
		const trimmed = question.trim();
		if (!trimmed) return;
		addMessage("user", [[trimmed]]);
		const reply = getReply(trimmed);
		window.clearTimeout(pendingReply);
		// A short pause feels more natural; skipped when the visitor prefers reduced motion.
		pendingReply = window.setTimeout(() => {
			addMessage("bot", reply);
			announce(reply);
		}, reducedMotion ? 0 : 350);
	}

	function openChat() {
		panel.hidden = false;
		launcher.setAttribute("aria-expanded", "true");
		if (log.childElementCount === 0) {
			addMessage("bot", greetingReply);
			announce(greetingReply);
		}
		input.focus();
	}

	function closeChat() {
		panel.hidden = true;
		launcher.setAttribute("aria-expanded", "false");
		launcher.focus();
	}

	launcher.addEventListener("click", () => (panel.hidden ? openChat() : closeChat()));
	closeButton.addEventListener("click", closeChat);
	widget.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || panel.hidden) return;
		event.stopPropagation();
		closeChat();
	});
	chips.addEventListener("click", (event) => {
		const chip = event.target.closest(".chat-chip");
		if (chip) ask(chip.textContent || "");
	});
	form.addEventListener("submit", (event) => {
		event.preventDefault();
		ask(input.value);
		input.value = "";
		input.focus();
	});
});

/* ===== 11. Installable app: service worker registration ===== */
// Service workers need https (GitHub Pages) or localhost, so other cases (like opening the file directly) are skipped.
// The relative path keeps the worker's scope at the site folder, e.g. /Lechon-De-Jay-Website/ on GitHub Pages.
if ("serviceWorker" in navigator
	&& (window.location.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname))) {
	window.addEventListener("load", () => {
		navigator.serviceWorker.register("service-worker.js").catch((error) => {
			console.warn("Offline support is not available in this browser.", error);
		});
	});
}
