const API_BASE = "/api";
let accessToken = localStorage.getItem("fp_access") || "";
let refreshToken = localStorage.getItem("fp_refresh") || "";
let currentUser = JSON.parse(localStorage.getItem("fp_user") || "null");
let cachedMovies = [];
let cachedCategories = [];

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 3500);
}

async function apiFetch(path, options = {}, retry = true) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 401 && retry && refreshToken) {
    const refRes = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (refRes.ok) {
      const refData = await refRes.json();
      accessToken = refData.accessToken;
      refreshToken = refData.refreshToken;
      localStorage.setItem("fp_access", accessToken);
      localStorage.setItem("fp_refresh", refreshToken);
      return apiFetch(path, options, false);
    } else {
      logoutLocal();
    }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Terjadi kesalahan");
  return data;
}

function logoutLocal() {
  accessToken = "";
  refreshToken = "";
  currentUser = null;
  localStorage.removeItem("fp_access");
  localStorage.removeItem("fp_refresh");
  localStorage.removeItem("fp_user");
  updateAuthUI();
}

function updateAuthUI() {
  const authArea = document.getElementById("authArea");
  document.querySelectorAll(".auth-only").forEach((el) => el.classList.toggle("hidden", !currentUser));
  document.querySelectorAll(".admin-only").forEach((el) => el.classList.toggle("hidden", currentUser?.role !== "ADMIN"));

  if (currentUser) {
    authArea.innerHTML = `
      <span class="badge">${currentUser.nama} (${currentUser.role})</span>
      <button class="btn btn-secondary btn-sm" id="btnLogout">Logout</button>
    `;
    document.getElementById("btnLogout").onclick = async () => {
      try { await apiFetch("/auth/logout", { method: "POST" }); } catch {}
      logoutLocal();
      showToast("Berhasil logout");
    };
  } else {
    authArea.innerHTML = `<button class="btn btn-primary" id="btnOpenAuth">Login / Register</button>`;
    document.getElementById("btnOpenAuth").onclick = () => document.getElementById("authModal").classList.remove("hidden");
  }
}

// Navigation
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    if (btn.dataset.tab === "bookings") loadBookings();
    if (btn.dataset.tab === "admin") loadAdminData();
  };
});

document.querySelectorAll(".admin-sub-btn").forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll(".admin-sub-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".admin-sub-panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`admin-${btn.dataset.sub}`).classList.add("active");
  };
});

// Auth Modal
document.getElementById("closeAuthModal").onclick = () => document.getElementById("authModal").classList.add("hidden");
document.querySelectorAll(".tab-inline").forEach((t) => {
  t.onclick = () => {
    document.querySelectorAll(".tab-inline").forEach((x) => x.classList.remove("active"));
    t.classList.add("active");
    document.getElementById("formLogin").classList.toggle("hidden", t.dataset.auth !== "login");
    document.getElementById("formRegister").classList.toggle("hidden", t.dataset.auth !== "register");
  };
});

document.getElementById("formLogin").onsubmit = async (e) => {
  e.preventDefault();
  try {
    const data = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: document.getElementById("loginEmail").value,
        password: document.getElementById("loginPassword").value,
      }),
    });
    accessToken = data.accessToken;
    refreshToken = data.refreshToken;
    currentUser = data.user;
    localStorage.setItem("fp_access", accessToken);
    localStorage.setItem("fp_refresh", refreshToken);
    localStorage.setItem("fp_user", JSON.stringify(currentUser));
    document.getElementById("authModal").classList.add("hidden");
    updateAuthUI();
    showToast("Login berhasil");
  } catch (err) { showToast(err.message); }
};

document.getElementById("formRegister").onsubmit = async (e) => {
  e.preventDefault();
  const nama = document.getElementById("regNama").value.trim();
  const no_telepon = document.getElementById("regTelepon").value.trim();
  if (!/^[A-Za-z\s'.-]+$/.test(nama)) {
    showToast("Nama hanya boleh berisi huruf, tidak boleh angka!");
    return;
  }
  if (no_telepon && !/^[0-9+\s-]+$/.test(no_telepon)) {
    showToast("Nomor telepon hanya boleh berisi angka!");
    return;
  }
  try {
    const data = await apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        nama,
        email: document.getElementById("regEmail").value,
        no_telepon,
        password: document.getElementById("regPassword").value,
      }),
    });
    accessToken = data.accessToken;
    refreshToken = data.refreshToken;
    currentUser = data.user;
    localStorage.setItem("fp_access", accessToken);
    localStorage.setItem("fp_refresh", refreshToken);
    localStorage.setItem("fp_user", JSON.stringify(currentUser));
    document.getElementById("authModal").classList.add("hidden");
    updateAuthUI();
    showToast("Registrasi berhasil");
  } catch (err) { showToast(err.message); }
};

// Schedule Board (tanggal tidak boleh mundur)
const todayISO = new Date().toISOString().slice(0, 10);
const scheduleDateEl = document.getElementById("scheduleDate");
const bookDateEl = document.getElementById("bookDate");
scheduleDateEl.min = todayISO;
scheduleDateEl.value = todayISO;
if (bookDateEl) bookDateEl.min = todayISO;
scheduleDateEl.onchange = () => {
  if (scheduleDateEl.value < todayISO) {
    scheduleDateEl.value = todayISO;
    showToast("Tidak bisa memilih tanggal sebelumnya");
  }
  loadSchedule();
};
document.getElementById("btnRefreshSchedule").onclick = loadSchedule;

async function loadSchedule() {
  try {
    const tanggal = scheduleDateEl.value;
    const data = await apiFetch(`/schedule?tanggal=${tanggal}`);
    const thead = document.querySelector("#scheduleTable thead");
    const tbody = document.querySelector("#scheduleTable tbody");

    thead.innerHTML = `<tr><th class="room-col">Ruangan / Fasilitas</th>${data.slots.map((s) => `<th>${s}</th>`).join("")}</tr>`;
    if (data.rooms.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${data.slots.length + 1}">Belum ada kategori ruangan. Admin dapat menambahkannya di menu Admin CRUDS.</td></tr>`;
      return;
    }

    tbody.innerHTML = data.rooms.map((room) => `
      <tr>
        <td class="room-col">
          <strong>${room.nama_ruang}</strong><br/>
          <small class="muted">${room.fasilitas} • ${room.aturan_rokok} • Rp${Number(room.harga_per_kursi).toLocaleString("id-ID")}/kursi</small>
        </td>
        ${room.slots.map((sl) =>
          sl.tersedia
            ? `<td class="slot-free" onclick="openBookingModal('${room.id_category}','${room.nama_ruang}','${tanggal}','${sl.jam}')">✓</td>`
            : `<td class="slot-booked" title="${sl.kode_booking || "Terpesan"}">✕</td>`
        ).join("")}
      </tr>
    `).join("");
  } catch (err) { showToast(err.message); }
}

// Movies
async function loadCategories() {
  try {
    const res = await apiFetch("/categories");
    cachedCategories = res.data || [];
    const filter = document.getElementById("movieCategoryFilter");
    const movCat = document.getElementById("movCategory");
    const opts = cachedCategories.map((c) => `<option value="${c.id_category}">${c.nama}</option>`).join("");
    filter.innerHTML = `<option value="">Semua Kategori</option>${opts}`;
    if (movCat) movCat.innerHTML = opts;
  } catch {}
}

async function loadMovies() {
  try {
    const q = document.getElementById("movieSearch").value;
    const cat = document.getElementById("movieCategoryFilter").value;
    const res = await apiFetch(`/movies?q=${encodeURIComponent(q)}&id_category=${encodeURIComponent(cat)}`);
    cachedMovies = res.data || [];
    const grid = document.getElementById("moviesGrid");
    if (cachedMovies.length === 0) {
      grid.innerHTML = `<p class="muted">Tidak ada film ditemukan.</p>`;
      return;
    }
    grid.innerHTML = cachedMovies.map((m) => `
      <div class="card movie-card">
        <img src="${m.poster_url || "https://via.placeholder.com/300x160?text=FirstPlay"}" alt="${m.judul}" />
        <h4>${m.judul}</h4>
        <div style="margin:6px 0;"><span class="badge">${m.rating_usia}</span> <span class="badge">${m.durasi_menit} mnt</span> <span class="badge">${m.category?.nama || "-"}</span></div>
        <p class="muted" style="font-size:0.82rem;">${(m.sinopsis || "").slice(0, 90)}</p>
      </div>
    `).join("");
  } catch (err) { showToast(err.message); }
}

document.getElementById("movieSearch").oninput = loadMovies;
document.getElementById("movieCategoryFilter").onchange = loadMovies;

// Booking Modal
let selectedSeats = [];

let cachedBookings = [];

function renderSeatGrid(kapasitas = 8, preselected = []) {
  selectedSeats = [...preselected];
  document.getElementById("bookSeats").value = selectedSeats.join(",");
  document.getElementById("bookSeatCount").value = selectedSeats.length;

  const grid = document.getElementById("seatGrid");
  const rows = ["A", "B", "C", "D"];
  const seats = [];
  for (let i = 0; i < kapasitas; i++) {
    const row = rows[Math.floor(i / 4)] || "E";
    const num = (i % 4) + 1;
    seats.push(`${row}${num}`);
  }

  grid.innerHTML = seats
    .map((s) => `<button type="button" class="seat-btn ${selectedSeats.includes(s) ? "selected" : ""}" data-seat="${s}">${s}</button>`)
    .join("");

  grid.querySelectorAll(".seat-btn").forEach((btn) => {
    btn.onclick = () => {
      const seat = btn.dataset.seat;
      if (selectedSeats.includes(seat)) {
        selectedSeats = selectedSeats.filter((x) => x !== seat);
        btn.classList.remove("selected");
      } else {
        selectedSeats.push(seat);
        btn.classList.add("selected");
      }
      document.getElementById("bookSeats").value = selectedSeats.join(",");
      document.getElementById("bookSeatCount").value = selectedSeats.length;
    };
  });
}

window.openBookingModal = (idCat, room, date, time) => {
  if (!currentUser) {
    showToast("Silakan login terlebih dahulu untuk memesan ruangan");
    document.getElementById("authModal").classList.remove("hidden");
    return;
  }
  if (currentUser.role === "ADMIN") {
    showToast("Admin hanya mengelola & mengonfirmasi pesanan. Gunakan akun Customer untuk memesan.");
    return;
  }
  const cat = cachedCategories.find((c) => c.id_category === idCat);
  renderSeatGrid(cat ? cat.kapasitas : 8);

  document.getElementById("editBookingId").value = "";
  document.getElementById("bookingModalTitle").textContent = "Buat Pemesanan Ruangan";
  document.getElementById("btnSubmitBooking").textContent = "Konfirmasi Booking";
  document.getElementById("bookCategoryId").value = idCat;
  document.getElementById("bookRoom").value = room;
  document.getElementById("bookDate").value = date < todayISO ? todayISO : date;
  document.getElementById("bookDate").min = todayISO;
  document.getElementById("bookTime").value = time;
  document.getElementById("bookDuration").value = "120";
  document.getElementById("bookMovie").innerHTML = cachedMovies.map((m) => `<option value="${m.id_movie}">${m.judul}</option>`).join("");
  document.getElementById("bookMovie").disabled = false;
  document.getElementById("bookingModal").classList.remove("hidden");
};

window.openEditBookingModal = (id) => {
  const b = cachedBookings.find((x) => x.id_booking === id);
  if (!b) return;
  const cat = cachedCategories.find((c) => c.id_category === b.id_category);
  const preSeats = String(b.nomor_kursi || "").split(",").map((s) => s.trim()).filter(Boolean);
  renderSeatGrid(cat ? cat.kapasitas : 8, preSeats);

  document.getElementById("editBookingId").value = b.id_booking;
  document.getElementById("bookingModalTitle").textContent = `Edit Booking (${b.kode_booking})`;
  document.getElementById("btnSubmitBooking").textContent = "Simpan Perubahan";
  document.getElementById("bookCategoryId").value = b.id_category;
  document.getElementById("bookRoom").value = b.nama_ruang;
  document.getElementById("bookDate").value = b.tanggal_tayang;
  document.getElementById("bookDate").min = todayISO;
  document.getElementById("bookTime").value = String(b.jam_tayang).slice(0, 5);
  document.getElementById("bookDuration").value = String(b.metadata?.durasi_menit || 120);
  document.getElementById("bookMovie").innerHTML = cachedMovies.map((m) => `<option value="${m.id_movie}" ${m.id_movie === b.id_movie ? "selected" : ""}>${m.judul}</option>`).join("");
  document.getElementById("bookMovie").disabled = true;
  document.getElementById("bookingModal").classList.remove("hidden");
};

document.getElementById("closeBookingModal").onclick = () => document.getElementById("bookingModal").classList.add("hidden");

document.getElementById("formBooking").onsubmit = async (e) => {
  e.preventDefault();
  const editId = document.getElementById("editBookingId").value;
  const tanggal = document.getElementById("bookDate").value;
  if (tanggal < todayISO) {
    showToast("Tidak dapat memesan untuk tanggal yang sudah lewat");
    return;
  }
  const seatCount = Number(document.getElementById("bookSeatCount").value);
  if (seatCount < 1) {
    showToast("Pilih minimal 1 kursi terlebih dahulu");
    return;
  }
  const durasi_menit = Number(document.getElementById("bookDuration").value);

  try {
    if (editId) {
      await apiFetch(`/bookings/${editId}`, {
        method: "PUT",
        body: JSON.stringify({
          nama_ruang: document.getElementById("bookRoom").value,
          tanggal_tayang: tanggal,
          jam_tayang: document.getElementById("bookTime").value,
          nomor_kursi: document.getElementById("bookSeats").value,
          jumlah_kursi: seatCount,
          metadata: { durasi_menit },
        }),
      });
      showToast("Booking berhasil diperbarui!");
    } else {
      await apiFetch("/bookings", {
        method: "POST",
        body: JSON.stringify({
          id_category: document.getElementById("bookCategoryId").value,
          nama_ruang: document.getElementById("bookRoom").value,
          tanggal_tayang: tanggal,
          jam_tayang: document.getElementById("bookTime").value,
          durasi_menit,
          id_movie: document.getElementById("bookMovie").value,
          nomor_kursi: document.getElementById("bookSeats").value,
          jumlah_kursi: seatCount,
        }),
      });
      showToast("Booking berhasil dibuat!");
    }
    document.getElementById("bookingModal").classList.add("hidden");
    loadSchedule();
    if (!document.getElementById("tab-bookings").classList.contains("hidden")) loadBookings();
  } catch (err) { showToast(err.message); }
};

// Bookings List
async function loadBookings() {
  try {
    const q = document.getElementById("bookingSearch").value;
    const res = await apiFetch(`/bookings?q=${encodeURIComponent(q)}`);
    cachedBookings = res.data || [];
    const tbody = document.querySelector("#bookingsTable tbody");
    tbody.innerHTML = cachedBookings.map((b) => `
      <tr>
        <td><strong>${b.kode_booking}</strong></td>
        <td>${b.user?.nama || "-"}</td>
        <td>${b.movie?.judul || "-"}</td>
        <td>${b.nama_ruang}</td>
        <td>${b.tanggal_tayang} • ${String(b.jam_tayang).slice(0, 5)} (${Math.round((b.metadata?.durasi_menit || 120) / 60 * 10) / 10} jam)</td>
        <td>${b.nomor_kursi} (${b.jumlah_kursi})</td>
        <td>Rp${Number(b.total_harga).toLocaleString("id-ID")}</td>
        <td><span class="badge">${b.status_booking}</span> <span class="badge">${b.status_pembayaran}</span></td>
        <td style="white-space:nowrap;">
          ${currentUser?.role === "ADMIN" ? `<button class="btn btn-primary btn-sm" onclick="confirmBooking('${b.id_booking}')">Konfirmasi</button>` : `<button class="btn btn-secondary btn-sm" onclick="openEditBookingModal('${b.id_booking}')">Edit</button>`}
          <button class="btn btn-danger btn-sm" onclick="cancelBooking('${b.id_booking}')">Hapus</button>
        </td>
      </tr>
    `).join("");
  } catch (err) { showToast(err.message); }
}
document.getElementById("bookingSearch").oninput = loadBookings;

window.confirmBooking = async (id) => {
  try {
    await apiFetch(`/bookings/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status_booking: "DIKONFIRMASI", status_pembayaran: "LUNAS" }),
    });
    showToast("Booking dikonfirmasi & lunas");
    loadBookings();
  } catch (err) { showToast(err.message); }
};

window.cancelBooking = async (id) => {
  if (!confirm("Yakin ingin membatalkan/menghapus booking ini?")) return;
  try {
    await apiFetch(`/bookings/${id}`, { method: "DELETE" });
    showToast("Booking diperbarui");
    loadBookings();
    loadSchedule();
  } catch (err) { showToast(err.message); }
};

// Admin CRUDS
async function loadAdminData() {
  await loadCategories();
  document.getElementById("adminCategoriesList").innerHTML = cachedCategories.map((c) => `
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;">
      <div><strong>${c.nama}</strong> • Kapasitas ${c.kapasitas} • Rp${Number(c.harga_per_kursi).toLocaleString("id-ID")}<br/><small class="muted">${c.metadata?.fasilitas || "-"} | ${c.metadata?.aturan_rokok || "-"}</small></div>
      <button class="btn btn-danger btn-sm" onclick="deleteCategory('${c.id_category}')">Hapus</button>
    </div>
  `).join("");

  await loadMovies();
  document.getElementById("adminMoviesList").innerHTML = cachedMovies.map((m) => `
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;">
      <div><strong>${m.judul}</strong> (${m.durasi_menit} mnt) • <span class="badge">${m.status_tayang}</span></div>
      <button class="btn btn-danger btn-sm" onclick="deleteMovie('${m.id_movie}')">Hapus</button>
    </div>
  `).join("");

  loadAdminUsers();
}

async function loadAdminUsers() {
  try {
    const q = document.getElementById("adminUserSearch").value;
    const res = await apiFetch(`/users?q=${encodeURIComponent(q)}`);
    document.getElementById("adminUsersList").innerHTML = (res.data || []).map((u) => `
      <div class="card" style="display:flex;justify-content:space-between;align-items:center;">
        <div><strong>${u.nama}</strong> (${u.email}) • <span class="badge">${u.role}</span> <span class="badge">${u.status_akun}</span></div>
      </div>
    `).join("");
  } catch {}
}
document.getElementById("adminUserSearch").oninput = loadAdminUsers;

document.getElementById("formCategory").onsubmit = async (e) => {
  e.preventDefault();
  try {
    const rooms = document.getElementById("catRooms").value.split(",").map((s) => s.trim()).filter(Boolean);
    await apiFetch("/categories", {
      method: "POST",
      body: JSON.stringify({
        nama: document.getElementById("catNama").value,
        kapasitas: Number(document.getElementById("catKapasitas").value),
        harga_per_kursi: Number(document.getElementById("catHarga").value),
        deskripsi: document.getElementById("catDeskripsi").value,
        metadata: {
          fasilitas: document.getElementById("catFasilitas").value,
          aturan_rokok: document.getElementById("catRokok").value,
          daftar_ruangan: rooms,
        },
      }),
    });
    e.target.reset();
    showToast("Kategori ditambahkan");
    loadAdminData();
    loadSchedule();
  } catch (err) { showToast(err.message); }
};

document.getElementById("formMovie").onsubmit = async (e) => {
  e.preventDefault();
  try {
    const fd = new FormData();
    fd.append("judul", document.getElementById("movJudul").value);
    fd.append("durasi_menit", document.getElementById("movDurasi").value);
    fd.append("id_category", document.getElementById("movCategory").value);
    fd.append("rating_usia", document.getElementById("movRating").value);
    fd.append("sinopsis", document.getElementById("movSinopsis").value);
    const posterUrl = document.getElementById("movPosterUrl").value;
    if (posterUrl) fd.append("poster_url", posterUrl);
    const file = document.getElementById("movPosterFile").files[0];
    if (file) fd.append("poster", file);

    await apiFetch("/movies", { method: "POST", body: fd });
    e.target.reset();
    showToast("Film ditambahkan");
    loadAdminData();
  } catch (err) { showToast(err.message); }
};

window.deleteCategory = async (id) => {
  if (!confirm("Hapus kategori?")) return;
  try { await apiFetch(`/categories/${id}`, { method: "DELETE" }); loadAdminData(); } catch (err) { showToast(err.message); }
};
window.deleteMovie = async (id) => {
  if (!confirm("Hapus film?")) return;
  try { await apiFetch(`/movies/${id}`, { method: "DELETE" }); loadAdminData(); } catch (err) { showToast(err.message); }
};

// Chatbot Assistant
const chatToggle = document.getElementById("chatToggle");
const chatBox = document.getElementById("chatBox");
const chatClose = document.getElementById("chatClose");
const chatMessages = document.getElementById("chatMessages");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");

chatToggle.onclick = () => chatBox.classList.toggle("hidden");
chatClose.onclick = () => chatBox.classList.add("hidden");

function getBotReply(text) {
  const q = text.toLowerCase();
  if (q.includes("jam") || q.includes("buka") || q.includes("tutup") || q.includes("operasional")) {
    return "FirstPlay buka setiap hari pukul 10:00 – 03:00 WIB dengan interval slot 30 menit (mendukung pemesanan lintas tengah malam).";
  }
  if (q.includes("harga") || q.includes("tarif") || q.includes("biaya") || q.includes("bayar")) {
    return "Tarif per kursi mulai Rp30.000 (ROOF AC), Rp35.000 (VIP Vape/Smoking), hingga Rp45.000 (CHAPTER 1 SOFA). Total harga otomatis dihitung berdasarkan jumlah kursi.";
  }
  if (q.includes("booking") || q.includes("pesan") || q.includes("cara")) {
    return "Cara booking: 1) Login/Register sebagai Customer, 2) Pilih slot hijau (✓) di Papan Jadwal, 3) Pilih film & kursi ala bioskop, lalu klik Konfirmasi Booking!";
  }
  if (q.includes("ruang") || q.includes("vip") || q.includes("fasilitas") || q.includes("rokok") || q.includes("vape")) {
    return "Kami punya VIP 1–8 (PS5/PS4, Netflix, YouTube — tersedia area VAPE ONLY & SMOKING), CHAPTER 1 SOFA (Private Room AC, NON-SMOKING), dan ROOF AC (ruang terbuka ber-AC).";
  }
  if (q.includes("batal") || q.includes("cancel") || q.includes("reschedule")) {
    return "Anda bisa membatalkan pesanan melalui menu Bookings → klik tombol Batalkan pada pesanan Anda.";
  }
  if (q.includes("halo") || q.includes("hai") || q.includes("hi") || q.includes("pagi") || q.includes("siang") || q.includes("malam")) {
    return "Halo! Senang bisa membantu. Silakan tanya soal jam buka, harga, fasilitas ruangan, atau cara booking di FirstPlay.";
  }
  return `Terima kasih atas pertanyaannya ("${text}"). Untuk informasi lebih lanjut, Anda bisa cek Papan Jadwal, Katalog Movies, atau hubungi Admin FirstPlay.`;
}

function appendChat(text, sender) {
  const div = document.createElement("div");
  div.className = `chat-msg ${sender}`;
  div.textContent = text;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatForm.onsubmit = (e) => {
  e.preventDefault();
  const msg = chatInput.value.trim();
  if (!msg) return;
  appendChat(msg, "user");
  chatInput.value = "";
  setTimeout(() => appendChat(getBotReply(msg), "bot"), 250);
};

document.querySelectorAll(".chip").forEach((c) => {
  c.onclick = () => {
    const q = c.dataset.q;
    appendChat(q, "user");
    setTimeout(() => appendChat(getBotReply(q), "bot"), 250);
  };
});

// Init
updateAuthUI();
loadCategories().then(() => {
  loadMovies();
  loadSchedule();
});
