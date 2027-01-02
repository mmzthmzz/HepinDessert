// ================= DATA DEFAULT & LOCAL STORAGE =================
const DEFAULT_HERO_SLIDES = [
    {
        badge: "Pre-Order Maksimal H-1",
        title: "Banoffee Creamy & Karamel Lumer",
        desc: "Perpaduan biskuit renyah, pisang segar, dan krim lembut yang bikin nagih di setiap suapan.",
        image: "Banoffee.jpeg"
    },
    {
        badge: "Crunchy Outside, Creamy Inside",
        title: "Cream Puff & Sus Buah Segar",
        desc: "Tersedia varian Vanilla, Choco, dan Sus Buah Creamy dalam pilihan satuan maupun Box isi 9.",
        image: "Creampuff.jpeg"
    },
    {
        badge: "100% Natural Yeast & Real Butter",
        title: "Soft Sourdough Artisan",
        desc: "Roti lembut sehat dengan isian Choco dan Cranberry Cream Cheese pilihan terbaik.",
        image: "Sourdough.jpeg"
    }
];

let heroSlides = JSON.parse(localStorage.getItem("hepin_hero_slides")) || DEFAULT_HERO_SLIDES;
let onlineVisitors = JSON.parse(localStorage.getItem("hepin_visitors")) || {};
let tempAdminOrderCart = {}; // { menuId: qty } untuk picker di modal edit pesanan

// ================= SINKRONISASI ONLINE GOOGLE SHEETS =================
async function syncFromCloud() {
    if (!GOOGLE_SHEET_URL || GOOGLE_SHEET_URL.includes("KODE_DEPLOY_ANDA")) return;
    try {
        const res = await fetch(`${GOOGLE_SHEET_URL}?action=all`);
        const data = await res.json();

        if (Array.isArray(data.orders)) {
            orders = data.orders.map(o => ({
                ...o,
                orderTimestamp: normalizeDateKey(o.orderTimestamp),
                targetDate: normalizeDateKey(o.targetDate)
            }));
            localStorage.setItem("hepin_orders", JSON.stringify(orders));
        }
        if (data.visitors && typeof data.visitors === "object") {
            onlineVisitors = data.visitors;
            localStorage.setItem("hepin_visitors", JSON.stringify(onlineVisitors));
        }
        if (data.settings && Object.keys(data.settings).length > 0) {
            if (data.settings.profile) {
                profile = { ...profile, ...data.settings.profile };
                localStorage.setItem("hepin_profile", JSON.stringify(profile));
                applyProfileToUI();
            }
            if (Array.isArray(data.settings.heroSlides)) {
                heroSlides = data.settings.heroSlides;
                localStorage.setItem("hepin_hero_slides", JSON.stringify(heroSlides));
                renderHeroSlides();
            }
        }

        if (isAdminLoggedIn) {
            renderStats();
            renderOrdersTable();
            loadProfileForm();
        }
    } catch (err) {
        console.warn("Gagal sinkronisasi dari Google Sheets:", err);
    }
}

function postToCloud(payload) {
    if (!GOOGLE_SHEET_URL || GOOGLE_SHEET_URL.includes("KODE_DEPLOY_ANDA")) return;
    fetch(GOOGLE_SHEET_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
    }).catch(err => console.error("Cloud POST error:", err));
}

const DEFAULT_MENUS = [
    // Sourdough
    { id: 1, name: "Sourdough Choco", category: "Sourdough", price: 13000, image: "Sourdough.jpeg", desc: "100% Natural Yeast & Real Butter" },
    { id: 2, name: "Sourdough Cranberry Cheese", category: "Sourdough", price: 15000, image: "Sourdough.jpeg", desc: "Isian Cranberry & Real Cream Cheese" },
    // Cream Puff Satuan
    { id: 3, name: "Cream Puff Vanilla", category: "Cream Puff", price: 7000, image: "Creampuff.jpeg", desc: "Harga Satuan" },
    { id: 4, name: "Cream Puff Choco", category: "Cream Puff", price: 8000, image: "Creampuff.jpeg", desc: "Harga Satuan" },
    { id: 5, name: "Sus Buah Creamy", category: "Cream Puff", price: 7000, image: "Creampuff.jpeg", desc: "Harga Satuan" },
    // Cream Puff Box 9
    { id: 6, name: "Cream Puff Vanilla (Box Isi 9)", category: "Cream Puff", price: 61000, image: "Creampuff.jpeg", desc: "Box Isi 9" },
    { id: 7, name: "Cream Puff Choco (Box Isi 9)", category: "Cream Puff", price: 70000, image: "Creampuff.jpeg", desc: "Box Isi 9" },
    { id: 8, name: "Sus Buah Creamy (Box Isi 9)", category: "Cream Puff", price: 61000, image: "Creampuff.jpeg", desc: "Box Isi 9" },
    { id: 9, name: "Cream Puff Mix (Box Isi 9)", category: "Cream Puff", price: 65000, image: "Creampuff.jpeg", desc: "Box Isi 9 Mix Varian" },
    // Bolu Kukus
    { id: 10, name: "Bolu Kukus Pisang (Box Isi 3)", category: "Bolu Kukus", price: 18000, image: "Bolu Ketan Hitam.jpeg", desc: "Tidak bisa mix" },
    { id: 11, name: "Bolu Kukus Pisang Cokelat (Box Isi 3)", category: "Bolu Kukus", price: 18000, image: "Bolu Ketan Hitam.jpeg", desc: "Tidak bisa mix" },
    { id: 12, name: "Bolu Kukus Ketan Hitam (Box Isi 3)", category: "Bolu Kukus", price: 18000, image: "Bolu Ketan Hitam.jpeg", desc: "Tidak bisa mix" },
    { id: 13, name: "Bolu Kukus Mix/Varian (Box Isi 9)", category: "Bolu Kukus", price: 52000, image: "Bolu Ketan Hitam.jpeg", desc: "Bisa mix: Pisang, Pisang Cokelat, Ketan Hitam" },
    // Banoffee
    { id: 14, name: "Mini Banoffee", category: "Banoffee", price: 9000, image: "Banoffee.jpeg", desc: "Harga Satuan (± 100 ml)" },
    { id: 15, name: "Banoffee Large", category: "Banoffee", price: 22000, image: "Banoffee.jpeg", desc: "Harga Satuan (± 300 ml)" },
    { id: 16, name: "Mini Banoffee (Box Isi 9)", category: "Banoffee", price: 78000, image: "Banoffee.jpeg", desc: "Box Isi 9 (± 100 ml/cup)" }
];

const DEFAULT_PROFILE = {
    name: "Admin Hepin Dessert",
    username: "admin",
    password: "password123",
    waNumber: "62895364027994",
    instagram: "https://www.instagram.com/hepin.dessert/"
};

const DEFAULT_ORDERS = [
    {
        id: 1,
        orderTimestamp: "2026-09-02",
        targetDate: "2026-09-04",
        customerName: "Lilis",
        items: [{ name: "Cream Puff Choco", qty: 2, category: "Cream Puff", note: "" }],
        deliveryNote: ""
    },
    {
        id: 2,
        orderTimestamp: "2026-09-05",
        targetDate: "2026-09-07",
        customerName: "Annisa",
        items: [
            { name: "Sourdough Choco", qty: 2, category: "Sourdough", note: "" },
            { name: "Sourdough Cranberry Cheese", qty: 1, category: "Sourdough", note: "Kejunya yang banyak" }
        ],
        deliveryNote: ""
    }
];
const GOOGLE_SHEET_URL = "https://script.google.com/macros/s/AKfycbz1hSycLwwNxkwPNWq-DFxqWz1yCEvZB2INX30As9ASN4kCGoOgkMtVEe9I_SVw8yE1JA/exec";

let menus = JSON.parse(localStorage.getItem("hepin_menus")) || DEFAULT_MENUS;
let profile = JSON.parse(localStorage.getItem("hepin_profile")) || DEFAULT_PROFILE;
let orders = JSON.parse(localStorage.getItem("hepin_orders")) || DEFAULT_ORDERS;
let cart = JSON.parse(localStorage.getItem("hepin_cart")) || {}; // { menuId: { qty, note } }
let activeCategory = "Semua";
let isAdminLoggedIn = localStorage.getItem("hepin_admin_logged_in") === "true";
let currentSlide = 0;
let visitorChartInstance = null;

// ================= INISIALISASI =================
document.addEventListener("DOMContentLoaded", () => {
    renderHeroSlides();
    trackVisitor();
    applyProfileToUI();
    syncCategoryDropdowns();
    renderMenu();
    updateCartBadge();
    initDefaultDateFilters();
    setMinOrderDate(); // <-- untuk perbaikan poin 3 (H-1)
    syncFromCloud(); // Tarik data terbaru dari Google Sheets saat web dibuka!
    // Pertahankan halaman admin jika sebelumnya sudah login
    // if (isAdminLoggedIn) {
    //     showAdminView();
    // } else {
        checkAdminUrl(); // Cek apakah URL berakhiran #admin
    // }
});

// ================= HELPER FORMAT =================
function formatRupiah(num) {
    return "Rp " + Number(num).toLocaleString("id-ID");
}

function formatIndoDate(dateStr, includeDay = true) {
    if (!dateStr) return "-";
    const d = new Date(dateStr + "T00:00:00");
    const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jum'at", "Sabtu"];
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    const dayName = days[d.getDay()];
    const formatted = `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    return includeDay ? `${dayName}, ${formatted}` : formatted;
}

function formatIndoDateParens(dateStr) {
    if (!dateStr) return "-";
    const d = new Date(dateStr + "T00:00:00");
    const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jum'at", "Sabtu"];
    const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    return `${days[d.getDay()]} (${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()})`;
}

let toastTimer;
function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        t.classList.remove("show");
    }, 2600);
}


// ================= SLIDER =================
function renderHeroSlides() {
    const slider = document.querySelector(".hero-slider");
    if (!slider) return;
    slider.innerHTML = heroSlides.map((s, idx) => `
        <div class="slide ${idx === 0 ? "active" : ""}" style="background-image: linear-gradient(rgba(51, 24, 6, 0.55), rgba(51, 24, 6, 0.55)), url('${s.image}');">
            <div class="container slide-content">
                <span class="badge-po">${s.badge || "Pre-Order Maksimal H-1"}</span>
                <h1>${s.title}</h1>
                <p>${s.desc || ""}</p>
                <a href="#menu" class="btn-primary">Pesan Sekarang</a>
            </div>
        </div>
    `).join("");
    currentSlide = 0;
    initSlider();
}

function renderHeroSlidesEditor() {
    const box = document.getElementById("heroSlidesEditor");
    if (!box) return;
    box.innerHTML = heroSlides.map((s, idx) => {
        const isBase64 = s.image && s.image.startsWith("data:image");
        return `
        <div style="border:1px solid #f0d7c1; border-radius:10px; padding:0.75rem; margin-bottom:0.75rem;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
                <strong>Slide ${idx + 1}</strong>
                <button type="button" class="btn-danger" style="padding:0.2rem 0.5rem; font-size:0.75rem;" onclick="removeHeroSlideEditor(${idx})">Hapus</button>
            </div>
            <input type="text" placeholder="Judul Slide" value="${s.title || ""}" oninput="heroSlides[${idx}].title=this.value" style="margin-bottom:6px; width:100%; padding:0.4rem;">
            <input type="text" placeholder="Deskripsi Singkat" value="${s.desc || ""}" oninput="heroSlides[${idx}].desc=this.value" style="margin-bottom:6px; width:100%; padding:0.4rem;">
            
            <label style="font-size:0.8rem; font-weight:600; display:block; margin:6px 0 4px;">Gambar Latar (URL Gambar atau Upload):</label>
            <input type="url" placeholder="https://contoh.com/gambar.jpg" value="${isBase64 ? "" : (s.image || "")}" oninput="heroSlides[${idx}].image=this.value; updateHeroPreview(${idx}, this.value)" style="margin-bottom:6px; width:100%; padding:0.4rem;">
            
            <input type="file" accept="image/*" onchange="handleHeroImageUpload(event, ${idx})" style="font-size:0.8rem; width:100%;">
            <img id="heroPreview_${idx}" src="${s.image || ""}" alt="Preview Slide ${idx + 1}" style="display:${s.image ? "block" : "none"}; width:100%; max-height:110px; object-fit:cover; border-radius:8px; margin-top:8px; border:1px solid #f0d7c1;">
        </div>
        `;
    }).join("");
}

function updateHeroPreview(idx, url) {
    const img = document.getElementById(`heroPreview_${idx}`);
    if (!img) return;
    if (url.trim()) {
        img.src = url.trim();
        img.style.display = "block";
    } else {
        img.style.display = "none";
    }
}

function handleHeroImageUpload(event, idx) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        heroSlides[idx].image = e.target.result;
        const img = document.getElementById(`heroPreview_${idx}`);
        if (img) {
            img.src = e.target.result;
            img.style.display = "block";
        }
    };
    reader.readAsDataURL(file);
}


function addHeroSlideEditor() {
    heroSlides.push({ badge: "Pre-Order H-1", title: "Menu Spesial Baru", desc: "Deskripsi singkat dessert", image: "Creampuff.jpeg" });
    renderHeroSlidesEditor();
}

function removeHeroSlideEditor(idx) {
    if (heroSlides.length <= 1) return showToast("Minimal harus ada 1 slide hero!");
    heroSlides.splice(idx, 1);
    renderHeroSlidesEditor();
}

function saveHeroSlides() {
    localStorage.setItem("hepin_hero_slides", JSON.stringify(heroSlides));
    postToCloud({ action: "saveSettings", settings: { profile, heroSlides } });
    renderHeroSlides();
    showToast("Gambar slide Hero berhasil disimpan & disinkronkan!");
}

function initSlider() {
    const slides = document.querySelectorAll(".slide");
    const dotsContainer = document.getElementById("sliderDots");
    dotsContainer.innerHTML = "";
    slides.forEach((_, idx) => {
        const dot = document.createElement("span");
        dot.className = "dot" + (idx === 0 ? " active" : "");
        dot.onclick = () => goToSlide(idx);
        dotsContainer.appendChild(dot);
    });
    setInterval(() => changeSlide(1), 5000);
}

function goToSlide(index) {
    const slides = document.querySelectorAll(".slide");
    const dots = document.querySelectorAll(".dot");
    slides[currentSlide].classList.remove("active");
    dots[currentSlide].classList.remove("active");
    currentSlide = (index + slides.length) % slides.length;
    slides[currentSlide].classList.add("active");
    dots[currentSlide].classList.add("active");
}

function changeSlide(step) {
    goToSlide(currentSlide + step);
}

// ================= MENU & FILTER =================
function filterMenu(category) {
    activeCategory = category;
    document.querySelectorAll(".filter-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.category === category);
    });
    renderMenu();
}

function renderMenu() {
    const grid = document.getElementById("menuGrid");
    const sortType = document.getElementById("sortPrice").value;
// code lama untuk sebelum ada fitur show/hide
    // let filtered = activeCategory === "Semua"
    //     ? [...menus]
    //     : menus.filter(m => m.category === activeCategory);
// code baru setelah ada fitur show/hide
    let filtered = menus.filter(m => !m.hidden);
    if (activeCategory !== "Semua") {
        filtered = filtered.filter(m => m.category === activeCategory);
    }
    if (sortType === "asc") filtered.sort((a, b) => a.price - b.price);
    if (sortType === "desc") filtered.sort((a, b) => b.price - a.price);

    grid.innerHTML = filtered.map(item => {
        const cartItem = cart[item.id] || { qty: 0, note: "" };
        const hasNote = cartItem.note && cartItem.note.trim() !== "";
        return `
            <div class="menu-card">
                <div class="menu-img-wrap">
                    <img src="${item.image}" alt="${item.name}" onerror="this.src='logo real pic bulet.png'">
                    <span class="menu-cat-badge">${item.category}</span>
                </div>
                <div class="menu-body">
                    <h3>${item.name}</h3>
                    <p class="menu-desc">${item.desc || ""}</p>
                    <div class="menu-price">${formatRupiah(item.price)}</div>
                    <div class="menu-actions">
                        <div class="qty-control">
                            <button onclick="updateQty(${item.id}, -1)">-</button>
                            <span>${cartItem.qty}</span>
                            <button onclick="updateQty(${item.id}, 1)">+</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join("");
}

function updateQty(menuId, delta) {
    if (!cart[menuId]) cart[menuId] = { qty: 0, note: "" };
    cart[menuId].qty = Math.max(0, cart[menuId].qty + delta);
    if (cart[menuId].qty === 0 && !cart[menuId].note) {
        delete cart[menuId];
    }
    localStorage.setItem("hepin_cart", JSON.stringify(cart));
    updateCartBadge();
    renderMenu();
    if (document.getElementById("cartModal").classList.contains("open")) {
        renderCartModal();
    }
}

// === fungsi chart badge lama
// function updateCartBadge() {
//     const total = Object.values(cart).reduce((sum, item) => sum + (item.qty || 0), 0);
//     document.getElementById("cartBadge").textContent = total;
// }
    function updateCartBadge() {
        let totalQty = 0;
        let totalPrice = 0;

        Object.entries(cart).forEach(([id, data]) => {
            if (data.qty > 0) {
                const menu = menus.find(m => m.id === Number(id));
                totalQty += data.qty;
                if (menu) totalPrice += menu.price * data.qty;
            }
        });

        document.getElementById("cartBadge").textContent = totalQty;

        // Kontrol Floating Cart Bar (Ala GoFood)
        const bar = document.getElementById("floatingCartBar");
        if (bar) {
            document.getElementById("floatingCartQty").textContent = `${totalQty} item dipilih`;
            document.getElementById("floatingCartTotal").textContent = formatRupiah(totalPrice);
            if (totalQty > 0) {
                bar.classList.add("show");
            } else {
                bar.classList.remove("show");
            }
        }
    }

// // ================= MODAL CATATAN =================
// function openNoteModal(menuId) {
//     const menu = menus.find(m => m.id === menuId);
//     if (!menu) return;
//     document.getElementById("noteMenuId").value = menuId;
//     document.getElementById("noteModalTitle").textContent = `Catatan: ${menu.name}`;
//     document.getElementById("menuNoteInput").value = (cart[menuId] && cart[menuId].note) || "";
//     document.getElementById("noteModal").classList.add("open");
// }

// function closeNoteModal() {
//     document.getElementById("noteModal").classList.remove("open");
// }

// function saveMenuNote() {
//     const menuId = Number(document.getElementById("noteMenuId").value);
//     const note = document.getElementById("menuNoteInput").value.trim();
//     if (!cart[menuId]) cart[menuId] = { qty: 1, note: "" };
//     cart[menuId].note = note;
//     localStorage.setItem("hepin_cart", JSON.stringify(cart));
//     updateCartBadge();
//     renderMenu();
//     closeNoteModal();
//     showToast("Catatan berhasil disimpan");
// }

// ================= KERANJANG & WHATSAPP =================
function openCartModal() {
    renderCartModal();
    document.getElementById("cartModal").classList.add("open");
}

function closeCartModal() {
    document.getElementById("cartModal").classList.remove("open");
}

function renderCartModal() {
    const list = document.getElementById("cartItemsList");
    const entries = Object.entries(cart).filter(([_, val]) => val.qty > 0);
    let total = 0;

    if (entries.length === 0) {
        list.innerHTML = `<p style="text-align:center; color:#777; padding: 1.5rem 0;">Keranjang masih kosong. Yuk pilih menu favoritmu!</p>`;
        document.getElementById("cartTotalPrice").textContent = "Rp 0";
        return;
    }

    list.innerHTML = entries.map(([id, data]) => {
        const menu = menus.find(m => m.id === Number(id));
        if (!menu) return "";
        const subtotal = menu.price * data.qty;
        total += subtotal;
        return `
            <div class="cart-item">
                <div class="cart-item-info">
                    <strong>${menu.name}</strong>
                    <span>${formatRupiah(menu.price)} × ${data.qty} = <b>${formatRupiah(subtotal)}</b></span>
                    ${data.note ? `<div class="cart-item-note">Catatan: ${data.note}</div>` : ""}
                </div>
                <div class="qty-control">
                    <button onclick="updateQty(${menu.id}, -1)">-</button>
                    <span>${data.qty}</span>
                    <button onclick="updateQty(${menu.id}, 1)">+</button>
                </div>
            </div>
        `;
    }).join("");

    document.getElementById("cartTotalPrice").textContent = formatRupiah(total);
}
function getTomorrowDateStr() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const y = tomorrow.getFullYear();
    const m = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const d = String(tomorrow.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function setMinOrderDate() {
    const dateInput = document.getElementById("orderDate");
    if (dateInput) {
        dateInput.min = getTomorrowDateStr();
    }
}

function validateOrderDate() {
    const dateInput = document.getElementById("orderDate");
    const dateVal = dateInput.value;
    const warning = document.getElementById("dateWarning");
    const minDate = getTomorrowDateStr();

    if (!dateVal) {
        warning.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Harap isi tanggal pengiriman/pengambilan terlebih dahulu!`;
        warning.style.display = "block";
        return false;
    }

    if (dateVal < minDate) {
        warning.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> Pemesanan maksimal H-1. Minimal pilih tanggal ${formatIndoDate(minDate, false)}.`;
        warning.style.display = "block";
        return false;
    }

    warning.style.display = "none";
    return true;
}


function sendOrderToWA() {
    const entries = Object.entries(cart).filter(([_, val]) => val.qty > 0);
    if (entries.length === 0) {
        showToast("Keranjang masih kosong!");
        return;
    }

    if (!validateOrderDate()) {
        return;
    }

    const customerName = document.getElementById("customerName").value.trim() || "Pelanggan";
    const targetDate = document.getElementById("orderDate").value;
    const deliveryNote = document.getElementById("deliveryNotes").value.trim();

    let itemLines = [];
    let notesLines = [];
    let savedItems = [];

    entries.forEach(([id, data]) => {
        const menu = menus.find(m => m.id === Number(id));
        if (!menu) return;
        itemLines.push(`- ${menu.name} (${data.qty})`);
        if (data.note) notesLines.push(`${menu.name}: ${data.note}`);
        savedItems.push({ name: menu.name, qty: data.qty, category: menu.category, note: data.note || "" });
    });

    if (deliveryNote) notesLines.push(`Pengiriman: ${deliveryNote}`);

    const sep = "=========================================";
    let message = `${sep}\nHI, @hepin.dessert, aku mau pesan buat hari ${formatIndoDate(targetDate)}.\nDaftarnya:\n${itemLines.join("\n")}\n`;
    if (notesLines.length > 0) {
        message += `\n#Notes: ${notesLines.join("; ")}\n`;
    }
    message += `\nPelanggan,\n${customerName}\n${sep}`;

    // // Simpan ke riwayat pesanan admin
    // const todayStr = new Date().toISOString().split("T")[0];
    // orders.push({
    //     id: Date.now(),
    //     orderTimestamp: todayStr,
    //     targetDate,
    //     customerName,
    //     items: savedItems,
    //     deliveryNote
    // });
    // localStorage.setItem("hepin_orders", JSON.stringify(orders));
    // Simpan ke riwayat pesanan admin (localStorage)
    const todayStr = new Date().toISOString().split("T")[0];
    const newOrder = {
        id: Date.now(),
        orderTimestamp: todayStr,
        targetDate,
        customerName,
        items: savedItems,
        deliveryNote
    };
    orders.push(newOrder);
    localStorage.setItem("hepin_orders", JSON.stringify(orders));

    // Kirim juga ke Google Sheets (Google Drive)
    // if (GOOGLE_SHEET_URL && !GOOGLE_SHEET_URL.includes("KODE_DEPLOY_ANDA")) {
    //     const itemsText = savedItems.map(i => `${i.name} (${i.qty})`).join(", ");
    //     const totalQty = savedItems.reduce((sum, i) => sum + i.qty, 0);

    //     fetch(GOOGLE_SHEET_URL, {
    //         method: "POST",
    //         mode: "no-cors",
    //         headers: { "Content-Type": "application/json" },
    //         body: JSON.stringify({
    //             id: newOrder.id,
    //             orderTimestamp: newOrder.orderTimestamp,
    //             targetDate: newOrder.targetDate,
    //             customerName: newOrder.customerName,
    //             itemsText: itemsText,
    //             totalQty: totalQty,
    //             notes: notesLines.join("; ")
    //         })
    //     }).catch(err => console.error("Gagal kirim ke Google Sheets:", err));
    // }
    // Kirim ke Google Sheets dengan format yang sama seperti Admin
    postToCloud({ action: "addOrder", order: newOrder });

    // Refresh tabel pesanan & statistik admin secara langsung
    if (typeof renderOrdersTable === "function") renderOrdersTable();
    if (typeof renderTopMenus === "function") renderTopMenus();

    const waUrl = `https://wa.me/${profile.waNumber}?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank");



    // Reset keranjang
    cart = {};
    localStorage.setItem("hepin_cart", JSON.stringify(cart));
    updateCartBadge();
    renderMenu();
    closeCartModal();
    showToast("Pesanan dicatat & diarahkan ke WhatsApp!");
}

// ================= STATISTIK PENGUNJUNG =================
function trackVisitor() {
    const today = new Date().toISOString().split("T")[0];
    onlineVisitors[today] = (onlineVisitors[today] || 0) + 1;
    localStorage.setItem("hepin_visitors", JSON.stringify(onlineVisitors));
    postToCloud({ action: "trackVisitor", date: today });
}


function initDefaultDateFilters() {
    const today = new Date();
    const past14 = new Date();
    past14.setDate(today.getDate() - 14);
    const fmt = d => d.toISOString().split("T")[0];

    document.getElementById("chartStartDate").value = fmt(past14);
    document.getElementById("chartEndDate").value = fmt(today);
    document.getElementById("topMenuStartDate").value = "2026-01-01";
    document.getElementById("topMenuEndDate").value = fmt(today);
}

function renderStats() {
    // const logs = JSON.parse(localStorage.getItem("hepin_visitors")) || {};
    const logs = onlineVisitors;
    const todayStr = new Date().toISOString().split("T")[0];
    const monthPrefix = todayStr.slice(0, 7);

    let daily = logs[todayStr] || 0;
    let monthly = 0;
    let total = 0;

    Object.entries(logs).forEach(([date, count]) => {
        total += count;
        if (date.startsWith(monthPrefix)) monthly += count;
    });

    document.getElementById("statDaily").textContent = daily;
    document.getElementById("statMonthly").textContent = monthly;
    document.getElementById("statTotal").textContent = total;

    updateVisitorChart();
    renderTopMenus();
}

function updateVisitorChart() {
    const startStr = document.getElementById("chartStartDate").value;
    const endStr = document.getElementById("chartEndDate").value;
    // const logs = JSON.parse(localStorage.getItem("hepin_visitors")) || {};
    const logs = onlineVisitors;
    let labels = [];
    let values = [];
    let curr = new Date(startStr + "T00:00:00");
    const end = new Date(endStr + "T00:00:00");

    while (curr <= end) {
        const key = curr.toISOString().split("T")[0];
        labels.push(key.slice(5));
        values.push(logs[key] || 0);
        curr.setDate(curr.getDate() + 1);
    }

    const ctx = document.getElementById("visitorChart").getContext("2d");
    if (visitorChartInstance) visitorChartInstance.destroy();

    visitorChartInstance = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: "Kunjungan",
                data: values,
                borderColor: "#331806",
                backgroundColor: "rgba(240, 215, 193, 0.5)",
                fill: true,
                tension: 0.35
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

function renderTopMenus() {
    const start = document.getElementById("topMenuStartDate").value;
    const end = document.getElementById("topMenuEndDate").value;
    const counts = {};

    orders.forEach(ord => {
        if ((!start || ord.targetDate >= start) && (!end || ord.targetDate <= end)) {
            ord.items.forEach(it => {
                counts[it.name] = (counts[it.name] || 0) + it.qty;
            });
        }
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const container = document.getElementById("topMenusList");
    if (sorted.length === 0) {
        container.innerHTML = "<p>Belum ada pesanan pada rentang tanggal ini.</p>";
        return;
    }
    container.innerHTML = sorted.map(([name, qty], i) => `
        <div style="display:flex; justify-content:space-between; padding:0.5rem 0; border-bottom:1px solid #f0d7c1;">
            <span><strong>#${i + 1}</strong> ${name}</span>
            <strong>${qty} pcs</strong>
        </div>
    `).join("");
}

// ================= ADMIN AUTH & NAVIGATION =================
function checkAdminUrl() {
    if (window.location.hash === "#dapur_hepin") {
        openAdminPortal();
    } else {
        showCustomerView();
    }
}

// Jalankan juga saat hash URL berubah secara manual tanpa reload
window.addEventListener("hashchange", checkAdminUrl);

function toggleMobileMenu() {
    document.getElementById("navLinks").classList.toggle("open");
}

function openAdminPortal() {
    if (isAdminLoggedIn) {
        showAdminView();
    } else {
        document.getElementById("loginModal").classList.add("open");
    }
}

function closeLoginModal() {
    document.getElementById("loginModal").classList.remove("open");
}

function handleAdminLogin(e) {
    e.preventDefault();
    const u = document.getElementById("loginUsername").value.trim();
    const p = document.getElementById("loginPassword").value;

    if (u === profile.username && p === profile.password) {
        isAdminLoggedIn = true;
        localStorage.setItem("hepin_admin_logged_in", "true"); // <-- tambahkan ini
        document.getElementById("loginError").style.display = "none";
        closeLoginModal();
        showAdminView();
    } else {
        document.getElementById("loginError").style.display = "block";
    }

}

function showAdminView() {
    document.getElementById("customerView").style.display = "none";
    document.getElementById("adminView").style.display = "block";
    document.getElementById("adminDisplayName").textContent = profile.name;
    renderStats();
    renderOrdersTable();
    renderAdminMenuTable();
    loadProfileForm();
}

function showCustomerView() {
    document.getElementById("adminView").style.display = "none";
    document.getElementById("customerView").style.display = "block";
}

function logoutAdmin() {
    isAdminLoggedIn = false;
    localStorage.removeItem("hepin_admin_logged_in"); // <-- tambahkan ini
    showCustomerView();
    showToast("Berhasil keluar dari akun Admin");
}


function switchAdminTab(tabId, btn) {
    document.querySelectorAll(".admin-tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".admin-tab-content").forEach(c => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + tabId).classList.add("active");
}

// ================= DAFTAR PESANAN (KALENDER & SORT) =================
function renderOrdersTable() {
    const tbody = document.getElementById("ordersTableBody");
    const sortVal = document.getElementById("ordersSort")?.value || "newest";

    // Simpan index asli dari array orders agar tombol Copy tetap akurat
    let indexedOrders = orders.map((ord, originalIdx) => ({ ord, originalIdx }));

    const getTotalQty = o => o.items.reduce((s, i) => s + i.qty, 0);

    switch (sortVal) {
        case "orderDate-asc":
            indexedOrders.sort((a, b) => a.ord.orderTimestamp.localeCompare(b.ord.orderTimestamp));
            break;
        case "orderDate-desc":
            indexedOrders.sort((a, b) => b.ord.orderTimestamp.localeCompare(a.ord.orderTimestamp));
            break;
        case "targetDate-asc":
            indexedOrders.sort((a, b) => a.ord.targetDate.localeCompare(b.ord.targetDate));
            break;
        case "targetDate-desc":
            indexedOrders.sort((a, b) => b.ord.targetDate.localeCompare(a.ord.targetDate));
            break;
        case "name-asc":
            indexedOrders.sort((a, b) => a.ord.customerName.localeCompare(b.ord.customerName));
            break;
        case "name-desc":
            indexedOrders.sort((a, b) => b.ord.customerName.localeCompare(a.ord.customerName));
            break;
        case "qty-asc":
            indexedOrders.sort((a, b) => getTotalQty(a.ord) - getTotalQty(b.ord));
            break;
        case "qty-desc":
            indexedOrders.sort((a, b) => getTotalQty(b.ord) - getTotalQty(a.ord));
            break;
        default: // newest
            indexedOrders.reverse();
            break;
    }

    tbody.innerHTML = indexedOrders.map(({ ord, originalIdx }, idx) => {
        const listStr = ord.items.map(i => `${i.name} (${i.qty})`).join("<br>");
        const totalQty = getTotalQty(ord);
        const notes = ord.items.filter(i => i.note).map(i => `${i.name}: ${i.note}`);
        if (ord.deliveryNote) notes.push(ord.deliveryNote);
        const cleanOrderDate = normalizeDateKey(ord.orderTimestamp);
        const cleanTargetDate = normalizeDateKey(ord.targetDate);


        return `
            <tr data-order-index="${originalIdx}" data-order-date="${cleanOrderDate}" data-target-date="${cleanTargetDate}">
                <td>${idx + 1}</td>
                <td>${formatShortDate(ord.orderTimestamp)}</td>
                <td>${formatShortDate(ord.targetDate)}</td>
                <td>${ord.customerName}</td>
                <td>${listStr}</td>
                <td>${totalQty}</td>
                <td>${notes.join("; ") || "-"}</td>
                <td style="white-space: nowrap;">
                    <button class="btn-secondary" style="padding:0.3rem 0.6rem;" onclick="openOrderFormModal(${ord.id})" title="Edit">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn-danger" style="padding:0.3rem 0.6rem;" onclick="deleteOrderItem(${ord.id})" title="Hapus">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;

    }).join("");

    filterOrdersTable();
}

function filterOrdersTable() {
    const fNo = document.getElementById("filterNo")?.value.toLowerCase() || "";
    const fOrderDate = document.getElementById("filterOrderDate")?.value || "";
    const fTargetDate = document.getElementById("filterTargetDate")?.value || "";
    const fName = document.getElementById("filterName")?.value.toLowerCase() || "";
    const fMenu = document.getElementById("filterMenu")?.value.toLowerCase() || "";
    const fQty = document.getElementById("filterQty")?.value.trim() || "";
    const fNote = document.getElementById("filterNote")?.value.toLowerCase() || "";

    const rows = document.querySelectorAll("#ordersTableBody tr");

    rows.forEach(row => {
        const c = row.cells;
        const rowOrderDate = row.dataset.orderDate || "";
        const rowTargetDate = row.dataset.targetDate || "";

        const matchNo = !fNo || c[0].textContent.toLowerCase().includes(fNo);
        const matchOrderDate = !fOrderDate || rowOrderDate === fOrderDate;
        const matchTargetDate = !fTargetDate || rowTargetDate === fTargetDate;
        const matchName = !fName || c[3].textContent.toLowerCase().includes(fName);
        const matchMenu = !fMenu || c[4].textContent.toLowerCase().includes(fMenu);
        const matchQty = !fQty || c[5].textContent.trim() === fQty;
        const matchNote = !fNote || c[6].textContent.toLowerCase().includes(fNote);

        row.style.display = (matchNo && matchOrderDate && matchTargetDate && matchName && matchMenu && matchQty && matchNote) ? "" : "none";
    });
}

function resetOrdersFilter() {
    document.getElementById("filterNo").value = "";
    document.getElementById("filterOrderDate").value = "";
    document.getElementById("filterTargetDate").value = "";
    document.getElementById("filterName").value = "";
    document.getElementById("filterMenu").value = "";
    document.getElementById("filterQty").value = "";
    document.getElementById("filterNote").value = "";
    document.getElementById("ordersSort").value = "newest";
    renderOrdersTable();
}
function copyOrdersToClipboard() {
    const visibleRows = Array.from(document.querySelectorAll("#ordersTableBody tr")).filter(r => r.style.display !== "none");
    const filteredOrders = visibleRows.map(r => orders[Number(r.dataset.orderIndex)]);

    if (filteredOrders.length === 0) {
        showToast("Tidak ada data pesanan untuk disalin");
        return;
    }

    const grouped = {};
    filteredOrders.forEach(ord => {
        if (!grouped[ord.targetDate]) grouped[ord.targetDate] = [];
        grouped[ord.targetDate].push(ord);
    });

    const sep = "=========================================";
    let textPerCustomer = `${sep}\nDAFTAR PESANAN PER PEMESAN\n`;
    let textRecap = `${sep}\nREKAPITULASI TOTAL PESANAN\n`;

    Object.keys(grouped).sort().forEach(dateKey => {
        const dateHeader = formatIndoDateParens(dateKey);
        textPerCustomer += `\n${dateHeader}\n`;
        textRecap += `\n${dateHeader}\n`;

        const recapItems = {};
        const recapNotes = [];

        grouped[dateKey].forEach(ord => {
            textPerCustomer += `${ord.customerName}\n`;
            ord.items.forEach(it => {
                textPerCustomer += `- ${it.name} (${it.qty})\n`;
                if (!recapItems[it.name]) recapItems[it.name] = { total: 0, buyers: [] };
                recapItems[it.name].total += it.qty;
                recapItems[it.name].buyers.push(`${ord.customerName}: ${it.qty}`);
                if (it.note) {
                    textPerCustomer += `#Notes: ${it.note}\n`;
                    recapNotes.push(`- ${ord.customerName}: ${it.note}`);
                }
            });
            if (ord.deliveryNote) {
                textPerCustomer += `#Notes: ${ord.deliveryNote}\n`;
                recapNotes.push(`- ${ord.customerName}: ${ord.deliveryNote}`);
            }
        });

        Object.entries(recapItems).forEach(([name, data]) => {
            textRecap += `- ${name} : ${data.total} pcs (${data.buyers.join(", ")})\n`;
        });
        if (recapNotes.length > 0) {
            textRecap += `#Notes:\n${recapNotes.join("\n")}\n`;
        }
    });

    const finalText = `${textPerCustomer}${textRecap}${sep}`;
    navigator.clipboard.writeText(finalText).then(() => {
        showToast("Rekap pesanan berhasil disalin ke Clipboard!");
    });
}

// ================= KELOLA MENU ADMIN (DENGAN FILTER & SORT) =================
function renderAdminMenuTable() {
    const tbody = document.getElementById("adminMenuTableBody");
    const catFilter = document.getElementById("adminMenuCategoryFilter")?.value || "Semua";
    const sortVal = document.getElementById("adminMenuSort")?.value || "default";

    let list = catFilter === "Semua"
        ? [...menus]
        : menus.filter(m => m.category === catFilter);

    if (sortVal === "name-asc") list.sort((a, b) => a.name.localeCompare(b.name));
    if (sortVal === "name-desc") list.sort((a, b) => b.name.localeCompare(a.name));
    if (sortVal === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sortVal === "price-desc") list.sort((a, b) => b.price - a.price);

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">Tidak ada menu pada kategori ini.</td></tr>`;
        return;
    }

     tbody.innerHTML = list.map(m => `
        <tr style="${m.hidden ? 'opacity: 0.55;' : ''}">
            <td><img src="${m.image}" class="thumb-img" onerror="this.src='logo real pic bulet.png'"></td>
            <td><strong>${m.name}</strong><br><small>${m.desc || ""}</small></td>
            <td>${m.category}</td>
            <td>${formatRupiah(m.price)}</td>
            <td>
                <button class="${m.hidden ? 'btn-secondary' : 'btn-primary'}" style="padding:0.3rem 0.6rem; font-size:0.78rem;" onclick="toggleMenuVisibility(${m.id})">
                    <i class="fa-solid ${m.hidden ? 'fa-eye-slash' : 'fa-eye'}"></i> ${m.hidden ? 'Disembunyikan' : 'Tampil'}
                </button>
            </td>
            <td style="white-space: nowrap;">
                <button class="btn-secondary" style="padding:0.35rem 0.7rem;" onclick="openMenuFormModal(${m.id})"><i class="fa-solid fa-pen"></i></button>
                <button class="btn-danger" style="padding:0.35rem 0.7rem;" onclick="deleteMenuItem(${m.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `).join("");

}

// Variabel sementara untuk menampung gambar upload (Base64)
let uploadedImageData = "";

function getAllCategories() {
    const defaultCats = ["Sourdough", "Cream Puff", "Bolu Kukus", "Banoffee"];
    const menuCats = menus.map(m => m.category).filter(Boolean);
    return [...new Set([...defaultCats, ...menuCats])];
}

function syncCategoryDropdowns() {
    const cats = getAllCategories();

    // 1. Update tombol filter di halaman pelanggan
    const custFilter = document.getElementById("categoryFilters");
    if (custFilter) {
        custFilter.innerHTML = `<button class="filter-btn ${activeCategory === 'Semua' ? 'active' : ''}" data-category="Semua" onclick="filterMenu('Semua')">Semua</button>` +
            cats.map(c => `<button class="filter-btn ${activeCategory === c ? 'active' : ''}" data-category="${c}" onclick="filterMenu('${c}')">${c}</button>`).join("");
    }

    // 2. Update dropdown filter di halaman Kelola Menu Admin
    const adminFilter = document.getElementById("adminMenuCategoryFilter");
    if (adminFilter) {
        const currentVal = adminFilter.value || "Semua";
        adminFilter.innerHTML = `<option value="Semua">Semua Kategori</option>` +
            cats.map(c => `<option value="${c}">${c}</option>`).join("");
        adminFilter.value = cats.includes(currentVal) ? currentVal : "Semua";
    }

    // 3. Update dropdown kategori di form Tambah/Edit Menu
    const formCat = document.getElementById("editMenuCategory");
    if (formCat) {
        formCat.innerHTML = cats.map(c => `<option value="${c}">${c}</option>`).join("") +
            `<option value="__new__">+ Tambah Kategori Baru...</option>`;
    }
}

function toggleNewCategoryInput() {
    const sel = document.getElementById("editMenuCategory").value;
    const input = document.getElementById("newCategoryInput");
    if (sel === "__new__") {
        input.style.display = "block";
        input.required = true;
        input.focus();
    } else {
        input.style.display = "none";
        input.required = false;
        input.value = "";
    }
}

function handleImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        uploadedImageData = e.target.result;
        const preview = document.getElementById("imagePreview");
        preview.src = uploadedImageData;
        preview.style.display = "block";
    };
    reader.readAsDataURL(file);
}

function openMenuFormModal(menuId = null) {
    syncCategoryDropdowns();
    uploadedImageData = "";
    document.getElementById("editMenuImageFile").value = "";
    document.getElementById("newCategoryInput").style.display = "none";
    document.getElementById("newCategoryInput").required = false;
    document.getElementById("newCategoryInput").value = "";

    const preview = document.getElementById("imagePreview");
    document.getElementById("editMenuId").value = menuId || "";

    if (menuId) {
        const m = menus.find(x => x.id === menuId);
        document.getElementById("menuFormTitle").textContent = "Edit Menu";
        document.getElementById("editMenuName").value = m.name;
        document.getElementById("editMenuCategory").value = m.category;
        document.getElementById("editMenuPrice").value = m.price;
        document.getElementById("editMenuImage").value = m.image.startsWith("data:image") ? "" : m.image;
        document.getElementById("editMenuDesc").value = m.desc || "";

        if (m.image.startsWith("data:image")) {
            uploadedImageData = m.image;
            preview.src = m.image;
            preview.style.display = "block";
        } else {
            preview.style.display = "none";
        }
    } else {
        document.getElementById("menuFormTitle").textContent = "Tambah Menu Baru";
        document.getElementById("editMenuName").value = "";
        document.getElementById("editMenuCategory").value = "Sourdough";
        document.getElementById("editMenuPrice").value = "";
        document.getElementById("editMenuImage").value = "";
        document.getElementById("editMenuDesc").value = "";
        preview.style.display = "none";
    }
    document.getElementById("menuFormModal").classList.add("open");
}

function closeMenuFormModal() {
    document.getElementById("menuFormModal").classList.remove("open");
}

function saveMenuItem(e) {
    e.preventDefault();
    const id = document.getElementById("editMenuId").value;

    let category = document.getElementById("editMenuCategory").value;
    if (category === "__new__") {
        category = document.getElementById("newCategoryInput").value.trim();
        if (!category) {
            showToast("Harap ketik nama kategori baru!");
            return;
        }
    }

    const imageInputText = document.getElementById("editMenuImage").value.trim();
    const finalImage = uploadedImageData || imageInputText || "logo real pic bulet.png";

    const item = {
        id: id ? Number(id) : Date.now(),
        name: document.getElementById("editMenuName").value.trim(),
        category,
        price: Number(document.getElementById("editMenuPrice").value),
        image: finalImage,
        desc: document.getElementById("editMenuDesc").value.trim()
    };

    if (id) {
        menus = menus.map(m => m.id === Number(id) ? item : m);
        showToast("Menu berhasil diperbarui");
    } else {
        menus.push(item);
        showToast("Menu baru berhasil ditambahkan");
    }
    localStorage.setItem("hepin_menus", JSON.stringify(menus));
    syncCategoryDropdowns();
    renderAdminMenuTable();
    renderMenu();
    closeMenuFormModal();
}


// function saveMenuItem(e) {
//     e.preventDefault();
//     const id = document.getElementById("editMenuId").value;
//     const item = {
//         id: id ? Number(id) : Date.now(),
//         name: document.getElementById("editMenuName").value.trim(),
//         category: document.getElementById("editMenuCategory").value,
//         price: Number(document.getElementById("editMenuPrice").value),
//         image: document.getElementById("editMenuImage").value.trim(),
//         desc: document.getElementById("editMenuDesc").value.trim()
//     };

//     if (id) {
//         menus = menus.map(m => m.id === Number(id) ? item : m);
//         showToast("Menu berhasil diperbarui");
//     } else {
//         menus.push(item);
//         showToast("Menu baru berhasil ditambahkan");
//     }
//     localStorage.setItem("hepin_menus", JSON.stringify(menus));
//     renderAdminMenuTable();
//     renderMenu();
//     closeMenuFormModal();
// }

function deleteMenuItem(id) {
    if (!confirm("Hapus menu ini dari daftar?")) return;
    menus = menus.filter(m => m.id !== id);
    localStorage.setItem("hepin_menus", JSON.stringify(menus));
    renderAdminMenuTable();
    renderMenu();
    showToast("Menu berhasil dihapus");
}
function toggleMenuVisibility(id) {
    menus = menus.map(m => m.id === id ? { ...m, hidden: !m.hidden } : m);
    localStorage.setItem("hepin_menus", JSON.stringify(menus));
    renderAdminMenuTable();
    renderMenu();
    const target = menus.find(m => m.id === id);
    showToast(target.hidden ? `"${target.name}" disembunyikan dari toko` : `"${target.name}" ditampilkan kembali`);
}
// ================= PROFIL ADMIN =================
// function loadProfileForm() {
//     document.getElementById("profName").value = profile.name;
//     document.getElementById("profUsername").value = profile.username;
//     document.getElementById("profWa").value = profile.waNumber;
//     document.getElementById("profIg").value = profile.instagram;
//     document.getElementById("profPassword").value = "";
// }

// function saveAdminProfile(e) {
//     e.preventDefault();
//     profile.name = document.getElementById("profName").value.trim();
//     profile.username = document.getElementById("profUsername").value.trim();
//     profile.waNumber = document.getElementById("profWa").value.trim().replace(/\D/g, "");
//     profile.instagram = document.getElementById("profIg").value.trim();
//     const newPass = document.getElementById("profPassword").value;
//     if (newPass) profile.password = newPass;

//     localStorage.setItem("hepin_profile", JSON.stringify(profile));
//     document.getElementById("adminDisplayName").textContent = profile.name;
//     applyProfileToUI();
//     showToast("Profil & pengaturan toko berhasil disimpan");
// }

// function applyProfileToUI() {
//     const igLink = document.getElementById("footerIgLink");
//     if (igLink) igLink.href = profile.instagram;
// }
function applyProfileToUI() {
    const igLink = document.getElementById("footerIgLink");
    if (igLink) igLink.href = profile.instagram;

    const mapIframe = document.getElementById("footerMapIframe");
    if (mapIframe && profile.coords) {
        const cleanCoords = profile.coords.replace(/\s+/g, "");
        mapIframe.src = `https://maps.google.com/maps?q=${encodeURIComponent(cleanCoords)}&hl=id&z=15&output=embed`;
    }
}

function loadProfileForm() {
    document.getElementById("profName").value = profile.name || "";
    document.getElementById("profUsername").value = profile.username || "";
    document.getElementById("profWa").value = profile.waNumber || "";
    document.getElementById("profIg").value = profile.instagram || "";
    document.getElementById("profAddress").value = profile.address || "";
    document.getElementById("profCoords").value = profile.coords || "-7.56578455465723, 110.74251548856353";
    document.getElementById("profPassword").value = "";
    renderHeroSlidesEditor();
}

function saveAdminProfile(e) {
    e.preventDefault();
    profile.name = document.getElementById("profName").value.trim();
    profile.username = document.getElementById("profUsername").value.trim();
    profile.waNumber = document.getElementById("profWa").value.trim().replace(/\D/g, "");
    profile.instagram = document.getElementById("profIg").value.trim();
    profile.address = document.getElementById("profAddress").value.trim();
    profile.coords = document.getElementById("profCoords").value.trim();
    const newPass = document.getElementById("profPassword").value;
    if (newPass) profile.password = newPass;

    localStorage.setItem("hepin_profile", JSON.stringify(profile));
    postToCloud({ action: "saveSettings", settings: { profile, heroSlides } });
    document.getElementById("adminDisplayName").textContent = profile.name;
    applyProfileToUI();
    showToast("Profil, lokasi Maps & pengaturan berhasil disimpan online!");
}

// ================= TAMBAH, EDIT & HAPUS PESANAN ADMIN =================
function renderAdminOrderMenuPicker() {
    const box = document.getElementById("adminOrderMenuPicker");
    if (!box) return;
    box.innerHTML = menus.map(m => {
        const qty = tempAdminOrderCart[m.id] || 0;
        return `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:0.45rem 0.25rem; border-bottom:1px solid #f0d7c1;">
                <div style="font-size:0.88rem;">
                    <strong>${m.name}</strong><br>
                    <small style="color:#5c3317;">${formatRupiah(m.price)}</small>
                </div>
                <div class="qty-control">
                    <button type="button" onclick="updateAdminOrderQty(${m.id}, -1)">-</button>
                    <span>${qty}</span>
                    <button type="button" onclick="updateAdminOrderQty(${m.id}, 1)">+</button>
                </div>
            </div>
        `;
    }).join("");
}

function updateAdminOrderQty(menuId, delta) {
    tempAdminOrderCart[menuId] = Math.max(0, (tempAdminOrderCart[menuId] || 0) + delta);
    if (tempAdminOrderCart[menuId] === 0) delete tempAdminOrderCart[menuId];
    renderAdminOrderMenuPicker();
}

function openOrderFormModal(orderId = null) {
    document.getElementById("editOrderId").value = orderId || "";
    const todayStr = new Date().toISOString().split("T")[0];
    tempAdminOrderCart = {};

    if (orderId) {
        const ord = orders.find(o => o.id === orderId);
        if (!ord) return;
        document.getElementById("orderFormTitle").textContent = "Edit Pesanan";
        document.getElementById("editOrderTimestamp").value = ord.orderTimestamp;
        document.getElementById("editOrderTargetDate").value = ord.targetDate;
        document.getElementById("editOrderCustomer").value = ord.customerName;

        ord.items.forEach(it => {
            const matchedMenu = menus.find(m => m.name.toLowerCase() === it.name.toLowerCase());
            if (matchedMenu) tempAdminOrderCart[matchedMenu.id] = (tempAdminOrderCart[matchedMenu.id] || 0) + it.qty;
        });

        const allNotes = ord.items.filter(i => i.note).map(i => i.note);
        if (ord.deliveryNote) allNotes.push(ord.deliveryNote);
        document.getElementById("editOrderNote").value = allNotes.join("; ");
    } else {
        document.getElementById("orderFormTitle").textContent = "Tambah Pesanan Manual";
        document.getElementById("editOrderTimestamp").value = todayStr;
        document.getElementById("editOrderTargetDate").value = getTomorrowDateStr();
        document.getElementById("editOrderCustomer").value = "";
        document.getElementById("editOrderNote").value = "";
    }

    renderAdminOrderMenuPicker();
    document.getElementById("orderFormModal").classList.add("open");
}
function closeOrderFormModal() {
    const modal = document.getElementById("orderFormModal");
    if (modal) modal.classList.remove("open");
}
function saveOrderItem(e) {
    e.preventDefault();
    const id = document.getElementById("editOrderId").value;

    const parsedItems = Object.entries(tempAdminOrderCart).map(([mId, qty]) => {
        const m = menus.find(x => x.id === Number(mId));
        return m ? { name: m.name, qty, category: m.category, note: "" } : null;
    }).filter(Boolean);

    if (parsedItems.length === 0) {
        showToast("Pilih minimal 1 menu menggunakan tombol +");
        return;
    }

    const orderObj = {
        id: id ? Number(id) : Date.now(),
        orderTimestamp: document.getElementById("editOrderTimestamp").value,
        targetDate: document.getElementById("editOrderTargetDate").value,
        customerName: document.getElementById("editOrderCustomer").value.trim(),
        items: parsedItems,
        deliveryNote: document.getElementById("editOrderNote").value.trim()
    };

    if (id) {
        orders = orders.map(o => o.id === Number(id) ? orderObj : o);
        postToCloud({ action: "updateOrder", order: orderObj });
        showToast("Pesanan diperbarui & disinkronkan!");
    } else {
        orders.push(orderObj);
        postToCloud({ action: "addOrder", order: orderObj });
        showToast("Pesanan manual ditambahkan & disinkronkan!");
    }

    localStorage.setItem("hepin_orders", JSON.stringify(orders));
    renderOrdersTable();
    renderTopMenus();
    closeOrderFormModal();
}

function deleteOrderItem(orderId) {
    if (!confirm("Yakin ingin menghapus pesanan ini?")) return;
    orders = orders.filter(o => o.id !== orderId);
    localStorage.setItem("hepin_orders", JSON.stringify(orders));
    postToCloud({ action: "deleteOrder", id: orderId });
    renderOrdersTable();
    renderTopMenus();
    showToast("Pesanan dihapus dari web & Google Sheets!");
}
function normalizeDateKey(dateStr) {
    if (!dateStr) return "";
    const str = String(dateStr).trim();
    // Jika sudah berformat yyyy-MM-dd (atau diawali yyyy-MM-ddT...)
    const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

    // Jika berformat teks dari Google Sheets (misal: "Fri Jan 30 2027 00:00:00 GMT+0700...")
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
    }
    return str;
}

function formatShortDate(dateStr) {
    const key = normalizeDateKey(dateStr);
    if (!key) return "-";
    const d = new Date(key + "T00:00:00");
    if (isNaN(d.getTime())) return String(dateStr).slice(0, 15);
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const dd = String(d.getDate()).padStart(2, "0");
    const mmm = months[d.getMonth()];
    const yyyy = d.getFullYear();
    return `${dd} ${mmm} ${yyyy}`;
}


