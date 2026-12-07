/* =====================================================================
	 Lechon De Jay | script.js
	 Shared: size data · saved orders storage · Manila date/time helpers
	 Sections: 1 Form validation · 2 Menu category filter · 3 Order forms · 4 Size calculators · 5 Saved order tracker · 6 Admin dashboard · 7 Store status · 8 Shared scroll and header effects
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
		if (increaseButton) increaseButton.disabled = safeQuantity === 99;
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

	const sizeSelects = Array.from(document.querySelectorAll('.order-form select[name="size"]'));
	sizeSelects.forEach((select) => {
		const placeholder = select.querySelector('option[value=""]');
		if (!placeholder) return;
		select.replaceChildren(placeholder);
		LECHON_SIZE_DATA.forEach((size) => {
			const option = document.createElement("option");
			option.value = size.name;
			option.dataset.price = String(size.price);
			option.textContent = `${size.name} — ${money(size.price)} (serves ${size.serves})`;
			select.append(option);
		});
	});

	const requestedSize = new URLSearchParams(window.location.search).get("size");
	const reservationSizeSelect = document.querySelector('[data-order-type="reservation"] select[name="size"]');
	if (requestedSize && reservationSizeSelect && LECHON_SIZE_DATA.some((size) => size.name === requestedSize)) {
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

	if (orderForm && totalOutput) {
		const itemError = document.getElementById("item-error");
		function updateTotal() {
			const total = Array.from(orderForm.querySelectorAll("[data-order-item]")).reduce((sum, card) => {
				const quantity = getOrderCardQuantity(card);
				const price = Math.max(0, Math.trunc(Number(card.dataset.price) || 0));
				return sum + price * quantity;
			}, 0);
			totalOutput.textContent = money(total);
		}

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
			if (matchingCard) setOrderCardQuantity(matchingCard, 1);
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
	if (reservationForm && reservationTotalOutput) {
		function updateReservationTotal() {
			// Uses the same items that get saved, so the shown total matches the saved total.
			const total = getFormItems(reservationForm, "reservation")
				.reduce((sum, item) => sum + item.price * item.quantity, 0);
			reservationTotalOutput.textContent = money(total);
		}
		reservationForm.addEventListener("change", (event) => {
			const control = event.target;
			if (control.name === "size" || control.name === "addon") updateReservationTotal();
		});
		reservationForm.addEventListener("reset", () => window.setTimeout(updateReservationTotal, 0));
		updateReservationTotal();
	}

	document.querySelectorAll(".order-form").forEach((form) => {
		form.addEventListener("submit", (event) => {
			event.preventDefault();
			const confirmation = form.querySelector("[data-order-confirmation]");
			const type = form.dataset.orderType;
			if (!confirmation || !type) return;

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
		});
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

			recommendedSize = LECHON_SIZE_DATA.find((size) => guestCount <= size.maxGuests)
				|| LECHON_SIZE_DATA[LECHON_SIZE_DATA.length - 1];
			const extraLechonNote = guestCount > recommendedSize.maxGuests
				? " For more than 130 guests, contact us about additional lechon."
				: "";
			result.textContent = `Recommended: ${recommendedSize.name}. Serves ${recommendedSize.serves} guests. Estimated price: ${money(recommendedSize.price)} per lechon.${extraLechonNote}`;
			useSizeButton.disabled = false;
		}

		guestsInput.addEventListener("input", updateRecommendation);
		guestsInput.addEventListener("change", updateRecommendation);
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
	}

	renderSavedOrders();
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
		today: document.getElementById("metric-orders-today"),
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

	function renderSalesChart(orders) {
		if (!chart) return;
		chart.replaceChildren();
		const dates = Array.from({ length: 7 }, (_, index) => dateDaysAgo(6 - index));
		const dailySales = new Map(dates.map((date) => [date, 0]));
		orders.forEach((order) => {
			if (!order || order.status === "Cancelled" || !dailySales.has(orderActivityDate(order))) return;
			const total = Number(order.total);
			const activityDate = orderActivityDate(order);
			if (Number.isFinite(total)) dailySales.set(activityDate, dailySales.get(activityDate) + total);
		});
		const values = dates.map((date) => dailySales.get(date));
		const maxSales = Math.max(...values, 1);
		const chartTop = 34;
		const baseline = 218;
		const chartHeight = baseline - chartTop;
		const chartWidth = 720;
		const startX = 64;
		const slotWidth = 88;
		const barWidth = 44;
		const title = createSvgElement("title", { id: "sales-chart-title" });
		title.textContent = "Sales for the last seven days";
		const description = createSvgElement("desc", { id: "sales-chart-description" });
		description.textContent = `Sales from ${dates[0]} through ${dates[6]}, excluding cancelled orders.`;
		chart.append(title, description);
		chart.append(createSvgElement("line", {
			x1: startX - 10, y1: baseline, x2: chartWidth - 16, y2: baseline,
			stroke: "#3B1F14", "stroke-width": 2
		}));

		dates.forEach((date, index) => {
			const value = dailySales.get(date);
			const barHeight = value === 0 ? 0 : Math.max(2, (value / maxSales) * chartHeight);
			const x = startX + index * slotWidth;
			const y = baseline - barHeight;
			const rect = createSvgElement("rect", {
				x: x + (slotWidth - barWidth) / 2,
				y,
				width: barWidth,
				height: barHeight,
				rx: 4,
				fill: "#B5361B"
			});
			const tooltip = createSvgElement("title");
			tooltip.textContent = `${date}: ${money(value)}`;
			rect.append(tooltip);
			chart.append(rect);

			const valueLabel = createSvgElement("text", {
				x: x + slotWidth / 2,
				y: Math.max(22, y - 6),
				"text-anchor": "middle",
				"font-size": 10,
				fill: "#3B1F14"
			});
			valueLabel.textContent = money(value);
			chart.append(valueLabel);

			const dateLabel = createSvgElement("text", {
				x: x + slotWidth / 2,
				y: baseline + 22,
				"text-anchor": "middle",
				"font-size": 11,
				fill: "#3B1F14"
			});
			dateLabel.textContent = new Intl.DateTimeFormat("en-PH", {
				timeZone: "Asia/Manila",
				month: "short",
				day: "numeric"
			}).format(new Date(`${date}T12:00:00+08:00`));
			chart.append(dateLabel);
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

		const today = manilaDateString();
		const salesOrders = orders.filter((order) => order && order.status !== "Cancelled");
		const totalSales = salesOrders.reduce((sum, order) => {
			const total = Number(order.total);
			return sum + (Number.isFinite(total) ? total : 0);
		}, 0);
		setMetric(metricElements.today, String(orders.filter((order) => order && orderActivityDate(order) === today).length));
		setMetric(metricElements.sales, money(totalSales));
		// Average order is rounded to whole pesos.
		setMetric(metricElements.average, money(salesOrders.length ? Math.round(totalSales / salesOrders.length) : 0));
		setMetric(metricElements.pending, String(orders.filter((order) => order && order.status === "Pending").length));

		if (demoNotice) demoNotice.hidden = !orders.some((order) => order && order.demo === true);
		if (loadDemoButton) loadDemoButton.hidden = orders.length !== 0;
		renderSalesChart(orders);
		renderTopItems(orders);
		renderOrderTypes(orders);
		renderRecentOrders(orders);
	}

	function createDemoOrders() {
		const menuItems = [
			{ name: "₱99 Budget Meal", price: 99 },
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
			const orderDate = dateDaysAgo(index % 7);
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
				createdAt: `${orderDate}T12:00:00+08:00`,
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
