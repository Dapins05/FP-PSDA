# app.py
# Sistem Rekomendasi Penginapan Paris
# Jalankan dengan: streamlit run app.py
# Pastikan file Listings.csv berada di folder yang sama dengan app.py

import html
import json
import math
import time

import folium
import pandas as pd
import streamlit as st
from streamlit_folium import st_folium

CSV_FILE = "Listings.csv"
MAX_ROWS = 2000

# Peta: CARTO kini mewajibkan API key gratis untuk tile raster (tanpa key muncul watermark
# "API KEY REQUIRED"). Isi key di bawah jika punya (daftar di carto.com/basemaps/apikey).
# Jika dikosongkan, peta memakai tile Esri Light Gray yang gratis tanpa key.
CARTO_API_KEY = "cb1_5k93_1_6d6fda912e6c7cee8c9d0880"

# Warna utama tampilan
CORAL = "#E05A47"
NAVY = "#1E293B"

# Daftar fasilitas yang bisa dipilih di sidebar
FASILITAS_PILIHAN = ["Wifi", "Kitchen", "Washer", "TV", "Elevator", "Dedicated workspace", "Heating"]

# Urutan prioritas fasilitas yang ditampilkan sebagai pill di kartu (maks. 3)
FASILITAS_UNGGULAN = ["Wifi", "Kitchen", "Washer", "Elevator", "TV", "Dedicated workspace", "Heating"]


# ======================================================================
# BAGIAN 1: LOAD & CLEANING DATA
# ======================================================================

def perbaiki_teks(teks):
    """Memperbaiki teks yang rusak encoding-nya (contoh: 'mÂ²' -> 'm²')."""
    try:
        return teks.encode("cp1252").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        return teks


def parse_amenities(teks):
    """Mengubah string JSON '["Wifi", "Kitchen"]' menjadi list Python."""
    try:
        return json.loads(teks)
    except (TypeError, ValueError):
        return []


@st.cache_data
def load_data():
    # Baca CSV, ambil baris kota Paris, maksimal 2.000 baris (diacak agar semua tipe kamar terwakili)
    df = pd.read_csv(CSV_FILE, encoding="utf-8", encoding_errors="replace", low_memory=False)
    df = df[df["city"] == "Paris"]
    # Sampel acak (bukan head) karena 2.000 baris pertama semuanya "Entire place"
    df = df.sample(n=min(MAX_ROWS, len(df)), random_state=42)

    # Bersihkan NaN
    df = df.dropna(subset=["latitude", "longitude", "price", "accommodates", "neighbourhood", "room_type"])
    df = df[df["price"] > 0]
    df["name"] = df["name"].fillna("Tanpa nama")
    df["amenities"] = df["amenities"].fillna("[]")
    df["review_scores_rating"] = df["review_scores_rating"].fillna(0)  # 0 = belum ada rating

    # Ubah menjadi list of dictionaries
    data = []
    for baris in df.to_dict("records"):
        data.append({
            "id": int(baris["listing_id"]),
            "name": perbaiki_teks(str(baris["name"])),
            "neighbourhood": baris["neighbourhood"],
            "room_type": baris["room_type"],
            "price": float(baris["price"]),
            "accommodates": int(baris["accommodates"]),
            "amenities": parse_amenities(baris["amenities"]),
            "review_scores_rating": float(baris["review_scores_rating"]),
            "latitude": float(baris["latitude"]),
            "longitude": float(baris["longitude"]),
        })
    return data

# BAGIAN 2: LINEAR SEARCH MANUAL

def linear_search(data, area, tipe_kamar, max_budget, jumlah_tamu, fasilitas_wajib):
    """Memeriksa satu per satu setiap penginapan dengan perulangan for."""
    hasil = []
    for item in data:
        # Cek area
        if area != "Semua Area" and item["neighbourhood"] != area:
            continue
        # Cek tipe kamar
        if tipe_kamar != "Semua Tipe" and item["room_type"] != tipe_kamar:
            continue
        # Cek harga
        if item["price"] > max_budget:
            continue
        # Cek kapasitas tamu
        if item["accommodates"] < jumlah_tamu:
            continue
        # Cek fasilitas wajib 
        lengkap = True
        for f in fasilitas_wajib:
            ada = False
            for a in item["amenities"]:
                if a == f:
                    ada = True
                    break
            if not ada:
                lengkap = False
                break
        if not lengkap:
            continue

        hasil.append(item)
    return hasil


# BAGIAN 3: MERGE SORT MANUAL

def merge(left, right, key, descending):
    """Menggabungkan dua list yang sudah terurut."""
    hasil = []
    i = 0
    j = 0
    while i < len(left) and j < len(right):
        if descending:
            ambil_kiri = left[i][key] >= right[j][key]
        else:
            ambil_kiri = left[i][key] <= right[j][key]

        if ambil_kiri:
            hasil.append(left[i])
            i += 1
        else:
            hasil.append(right[j])
            j += 1

    # Sisa elemen
    while i < len(left):
        hasil.append(left[i])
        i += 1
    while j < len(right):
        hasil.append(right[j])
        j += 1
    return hasil


def merge_sort(data, key, descending):
    """Pengurutan rekursif: bagi dua, urutkan, lalu gabungkan."""
    if len(data) <= 1:
        return data
    tengah = len(data) // 2
    left = merge_sort(data[:tengah], key, descending)
    right = merge_sort(data[tengah:], key, descending)
    return merge(left, right, key, descending)


# BAGIAN TAMBAHAN: JARAK KE LANDMARK & HASH TABLE

LANDMARK = {
    "Menara Eiffel": (48.8584, 2.2945),
    "Museum Louvre": (48.8606, 2.3376),
    "Notre-Dame": (48.8530, 2.3499),
}


def hitung_jarak(lat1, lon1, lat2, lon2):
    """Jarak garis lurus (km) dengan Pythagoras. Di Paris: 1° lat ≈ 111 km, 1° lon ≈ 73 km."""
    dy = (lat1 - lat2) * 111
    dx = (lon1 - lon2) * 73
    return (dx ** 2 + dy ** 2) ** 0.5


def rata_harga_per_area(data):
    """Hash table (dictionary): key = nama area, value = [total harga, jumlah]."""
    tabel = {}
    for item in data:
        area = item["neighbourhood"]
        if area not in tabel:
            tabel[area] = [0, 0]
        tabel[area][0] += item["price"]
        tabel[area][1] += 1

    rata = {}
    for area in tabel:
        rata[area] = tabel[area][0] / tabel[area][1]
    return rata


def sebaran_harga(data):
    """Hash table: hitung jumlah penginapan tiap rentang harga €50."""
    tabel = {}
    for item in data:
        batas = min(int(item["price"] // 50) * 50, 500)  # 500 ke atas digabung
        tabel[batas] = tabel.get(batas, 0) + 1
    return tabel


def ukur_waktu(data):
    """Rata-rata waktu (ms) dari 5 kali percobaan untuk tiap ukuran data."""
    hasil = []
    for n in [500, 1000, 2000]:
        bagian = data[:n]
        total_search = 0
        total_sort = 0
        for _ in range(5):
            mulai = time.perf_counter()
            linear_search(bagian, "Semua Area", "Semua Tipe", float("inf"), 1, [])
            total_search += time.perf_counter() - mulai

            mulai = time.perf_counter()
            merge_sort(bagian, "price", False)
            total_sort += time.perf_counter() - mulai
        hasil.append({"Jumlah data": len(bagian),
                      "Linear Search": total_search / 5 * 1000,
                      "Merge Sort": total_sort / 5 * 1000})
    return hasil


# BAGIAN 4: TAMPILAN UI STREAMLIT & PETA FOLIUM

st.set_page_config(page_title="Temukan Tempat Menginap di Paris", layout="wide")

# ---------- CSS kustom (tema hangat ala travel editorial) ----------
CSS = f"""
<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,600;9..144,700&display=swap');

html, body, [class*="css"], .stApp {{ font-family: 'DM Sans', 'Segoe UI', sans-serif; }}
.stApp {{ background-color: #FAF9F6; }}
[data-testid="stHeader"] {{ background: transparent; }}
footer {{ visibility: hidden; }}

/* Sidebar */
[data-testid="stSidebar"] {{ background-color: #F3EFE8; border-right: 1px solid #EAE6DF; }}
[data-testid="stSidebar"] label, [data-testid="stSidebar"] p, [data-testid="stSidebar"] span {{ color: {NAVY}; }}
.sidebar-title {{
    font-size: 0.78rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
    color: {CORAL}; margin: 1.2rem 0 0.4rem 0;
}}

/* Judul */
.hero-title {{
    font-family: 'Fraunces', Georgia, serif; font-weight: 700; font-size: 2.5rem;
    line-height: 1.15; color: {NAVY}; margin: 0.5rem 0 0.4rem 0;
}}
.hero-sub {{ color: #64748B; font-size: 1.05rem; margin-bottom: 1.6rem; max-width: 640px; }}
.result-summary {{ color: {NAVY}; font-size: 1rem; font-weight: 500; margin-bottom: 1rem; }}
.result-summary b {{ color: {CORAL}; }}
.section-label {{
    font-size: 0.78rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
    color: #94A3B8; margin-bottom: 0.6rem;
}}

/* Kartu penginapan */
.card {{
    background: #FFFFFF; border: 1px solid #EAE6DF; border-radius: 14px;
    padding: 18px 20px; margin-bottom: 14px; transition: box-shadow 0.2s ease, transform 0.2s ease;
}}
.card:hover {{ box-shadow: 0 8px 24px rgba(30, 41, 59, 0.10); transform: translateY(-2px); }}
.card-best {{ border-color: {CORAL}; }}
.card-top {{ display: flex; justify-content: space-between; align-items: center; gap: 10px; }}
.card-left {{ display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }}
.badge {{
    background: #F1EEE8; color: {NAVY}; font-size: 0.75rem; font-weight: 700;
    padding: 4px 10px; border-radius: 999px;
}}
.badge-best {{ background: {CORAL}; color: #FFFFFF; }}
.meta {{ color: #64748B; font-size: 0.85rem; }}
.score {{ color: {NAVY}; font-size: 0.9rem; font-weight: 600; white-space: nowrap; }}
.score-star {{ color: {CORAL}; }}
.card-name {{ color: {NAVY}; font-size: 1.12rem; font-weight: 700; line-height: 1.35; margin: 12px 0 14px 0; }}
.card-bottom {{ display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; }}
.guests {{ color: #64748B; font-size: 0.85rem; margin-bottom: 8px; }}
.pill {{
    display: inline-block; background: #F1F5F9; color: #475569; font-size: 0.75rem;
    padding: 3px 10px; border-radius: 999px; margin: 0 6px 4px 0;
}}
.price {{ color: {CORAL}; font-size: 1.6rem; font-weight: 700; white-space: nowrap; }}
.price span {{ color: #64748B; font-size: 0.85rem; font-weight: 400; }}

.empty-box {{
    background: #FFFFFF; border: 1px dashed #D9D3C7; border-radius: 14px;
    padding: 28px; text-align: center; color: #64748B;
}}
.empty-box b {{ color: {NAVY}; }}
</style>
"""
st.markdown(CSS, unsafe_allow_html=True)


def buat_kartu_html(nomor, item):
    """Membuat HTML satu kartu rekomendasi."""
    # Badge peringkat
    if nomor == 1:
        badge = '<span class="badge badge-best">Pilihan Terbaik #1</span>'
        kelas_kartu = "card card-best"
    else:
        badge = f'<span class="badge">#{nomor}</span>'
        kelas_kartu = "card"

    # Skor ulasan
    if item["review_scores_rating"] > 0:
        skor = f'<span class="score-star">★</span> {item["review_scores_rating"]:.0f}/100'
    else:
        skor = "Belum ada ulasan"

    # Maksimal 3 fasilitas unggulan
    pills = ""
    jumlah_pill = 0
    for f in FASILITAS_UNGGULAN:
        if jumlah_pill == 3:
            break
        if f in item["amenities"]:
            pills += f'<span class="pill">{html.escape(f)}</span>'
            jumlah_pill += 1

    nama = html.escape(item["name"])
    area = html.escape(item["neighbourhood"])
    tipe = html.escape(item["room_type"])

    # HTML ditulis tanpa indentasi agar tidak dianggap code block oleh Markdown
    return (
        f'<div class="{kelas_kartu}">'
        f'<div class="card-top">'
        f'<div class="card-left">{badge}<span class="meta">{area} • {tipe}</span></div>'
        f'<div class="score">{skor}</div>'
        f'</div>'
        f'<div class="card-name">{nama}</div>'
        f'<div class="card-bottom">'
        f'<div><div class="guests">Untuk {item["accommodates"]} tamu • {item["jarak"]:.1f} km ke {landmark} (garis lurus)</div>{pills}</div>'
        f'<div class="price">€{item["price"]:.0f}<span> / malam</span></div>'
        f'</div>'
        f'</div>'
    )


def buat_marker_html(nomor):
    """Membuat pin bulat bernomor: coral untuk #1, navy untuk lainnya."""
    if nomor == 1:
        warna, ukuran = CORAL, 38
    else:
        warna, ukuran = NAVY, 30
    return (
        f'<div style="background:{warna};color:#fff;width:{ukuran}px;height:{ukuran}px;'
        f'border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);'
        f'display:flex;align-items:center;justify-content:center;'
        f'font:700 {12 if nomor > 1 else 14}px sans-serif;">{nomor}</div>'
    )


data_paris = load_data()

# ---------- Sidebar: filter ----------
st.sidebar.markdown('<div class="sidebar-title">Preferensi Menginap</div>', unsafe_allow_html=True)

daftar_area = []
for item in data_paris:
    if item["neighbourhood"] not in daftar_area:
        daftar_area.append(item["neighbourhood"])
daftar_area = merge_sort([{"n": a} for a in daftar_area], "n", False)
pilihan_area = ["Semua Area"] + [d["n"] for d in daftar_area]

area = st.sidebar.selectbox("Area (Arrondissement)", pilihan_area)
tipe_kamar = st.sidebar.selectbox("Tipe Kamar", ["Semua Tipe", "Entire place", "Private room", "Shared room"])

harga_tertinggi = int(max(item["price"] for item in data_paris))
max_budget = st.sidebar.slider("Anggaran maksimal per malam (EUR)", 10, min(harga_tertinggi, 1000), 150, step=5)
jumlah_tamu = st.sidebar.number_input("Jumlah tamu", min_value=1, max_value=16, value=2)

st.sidebar.markdown('<div class="sidebar-title">Fasilitas Wajib</div>', unsafe_allow_html=True)
fasilitas_wajib = []
for f in FASILITAS_PILIHAN:
    if st.sidebar.checkbox(f):
        fasilitas_wajib.append(f)

st.sidebar.markdown('<div class="sidebar-title">Urutan & Jumlah Tampilan</div>', unsafe_allow_html=True)
urutan = st.sidebar.radio("Urutkan berdasarkan",
                          ["Rating tertinggi", "Harga termurah", "Harga termahal", "Jarak terdekat"])
landmark = st.sidebar.selectbox("Landmark acuan jarak", list(LANDMARK))
top_n = st.sidebar.slider("Jumlah rekomendasi (Top-N)", 1, 20, 10)

# ---------- Proses: search lalu sort ----------
mulai = time.perf_counter()
hasil_cari = linear_search(data_paris, area, tipe_kamar, max_budget, jumlah_tamu, fasilitas_wajib)
waktu_search = (time.perf_counter() - mulai) * 1000

# Tambahkan jarak (garis lurus) ke landmark pada setiap hasil
lat_l, lon_l = LANDMARK[landmark]
for item in hasil_cari:
    item["jarak"] = hitung_jarak(item["latitude"], item["longitude"], lat_l, lon_l)

mulai = time.perf_counter()
if urutan == "Rating tertinggi":
    hasil_urut = merge_sort(hasil_cari, "review_scores_rating", True)
elif urutan == "Harga termurah":
    hasil_urut = merge_sort(hasil_cari, "price", False)
elif urutan == "Harga termahal":
    hasil_urut = merge_sort(hasil_cari, "price", True)
else:
    hasil_urut = merge_sort(hasil_cari, "jarak", False)
waktu_sort = (time.perf_counter() - mulai) * 1000

rekomendasi = hasil_urut[:top_n]

# ---------- Halaman utama ----------
st.markdown('<div class="hero-title">Temukan Tempat Menginap Terbaik di Paris</div>', unsafe_allow_html=True)
st.markdown(
    '<div class="hero-sub">Jelajahi pilihan penginapan pilihan di berbagai sudut kota Paris '
    'sesuai gaya perjalanan dan anggaranmu.</div>',
    unsafe_allow_html=True,
)

kolom_kiri, kolom_kanan = st.columns([1, 1.2], gap="large")

with kolom_kiri:
    if len(rekomendasi) > 0:
        st.markdown(
            f'<div class="result-summary">Menampilkan Top <b>{len(rekomendasi)}</b> dari '
            f'<b>{len(hasil_cari)}</b> penginapan yang cocok untukmu</div>',
            unsafe_allow_html=True,
        )
    else:
        st.markdown(
            '<div class="empty-box"><b>Belum ada penginapan yang cocok</b><br>'
            'Coba naikkan anggaran, kurangi jumlah fasilitas wajib, atau pilih area lain.</div>',
            unsafe_allow_html=True,
        )

    for nomor, item in enumerate(rekomendasi, start=1):
        st.markdown(buat_kartu_html(nomor, item), unsafe_allow_html=True)

    # Detail teknis disembunyikan di expander
    with st.expander("Lihat Performa Algoritma (Linear Search & Merge Sort)"):
        m1, m2 = st.columns(2)
        m1.metric("Linear Search", f"{waktu_search:.3f} ms")
        m2.metric("Merge Sort", f"{waktu_sort:.3f} ms")
        st.caption(f"Linear Search memeriksa {len(data_paris)} penginapan, "
                   f"Merge Sort mengurutkan {len(hasil_cari)} hasil.")

with kolom_kanan:
    st.markdown('<div class="section-label">Lokasi Rekomendasi</div>', unsafe_allow_html=True)

    # Hitung pusat dan zoom peta sendiri dari sebaran pin (lebih stabil daripada fit_bounds)
    pusat, zoom = [48.8566, 2.3522], 12  # pusat kota Paris
    if len(rekomendasi) > 0:
        lat_min = min(item["latitude"] for item in rekomendasi)
        lat_max = max(item["latitude"] for item in rekomendasi)
        lon_min = min(item["longitude"] for item in rekomendasi)
        lon_max = max(item["longitude"] for item in rekomendasi)
        pusat = [(lat_min + lat_max) / 2, (lon_min + lon_max) / 2]

        # Sebaran dalam derajat + margin, lalu cari zoom terbesar yang masih memuat semua pin
        sebar_lon = max((lon_max - lon_min) * 1.4, 0.004)
        sebar_lat = max((lat_max - lat_min) * 1.4, 0.004) / math.cos(math.radians(pusat[0]))
        zoom_lon = math.log2(360 * 650 / (256 * sebar_lon))
        zoom_lat = math.log2(360 * 560 / (256 * sebar_lat))
        zoom = int(max(10, min(15, zoom_lon, zoom_lat)))

    if CARTO_API_KEY:
        peta = folium.Map(location=pusat, zoom_start=zoom, tiles=None)
        folium.TileLayer(
            tiles="https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=" + CARTO_API_KEY,
            attr="© OpenStreetMap contributors © CARTO",
        ).add_to(peta)
    else:
        peta = folium.Map(location=pusat, zoom_start=zoom, tiles=None)
        folium.TileLayer(
            tiles="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
            attr="Tiles © Esri — Esri, DeLorme, NAVTEQ",
            max_zoom=16,
        ).add_to(peta)
        # Lapisan nama jalan & tempat di atas peta dasar
        folium.TileLayer(
            tiles="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
            attr="Tiles © Esri",
            max_zoom=16,
        ).add_to(peta)

    for nomor, item in enumerate(rekomendasi, start=1):
        popup_html = (
            f'<div style="font-family:sans-serif;min-width:170px;">'
            f'<div style="font-weight:700;color:{NAVY};margin-bottom:4px;">#{nomor} {html.escape(item["name"])}</div>'
            f'<div style="color:#64748B;font-size:12px;">{html.escape(item["neighbourhood"])}</div>'
            f'<div style="color:{CORAL};font-weight:700;margin-top:6px;">€{item["price"]:.0f} / malam</div>'
            f'</div>'
        )
        ukuran = 38 if nomor == 1 else 30
        folium.Marker(
            location=[item["latitude"], item["longitude"]],
            popup=folium.Popup(popup_html, max_width=260),
            tooltip=f"#{nomor} · €{item['price']:.0f}",
            icon=folium.DivIcon(
                html=buat_marker_html(nomor),
                icon_size=(ukuran, ukuran),
                icon_anchor=(ukuran // 2, ukuran // 2),
            ),
            z_index_offset=1000 if nomor == 1 else 0,
        ).add_to(peta)

    st_folium(peta, width=None, height=680, returned_objects=[])

# ---------- Visualisasi ----------
st.markdown('<div class="section-label">Analisis Data</div>', unsafe_allow_html=True)
tab1, tab2, tab3 = st.tabs(["Harga per Area", "Sebaran Harga", "Performa Algoritma"])

with tab1:
    rata = rata_harga_per_area(data_paris)
    df_area = pd.DataFrame({"Area": list(rata.keys()), "Rata-rata harga (EUR)": list(rata.values())})
    st.bar_chart(df_area, x="Area", y="Rata-rata harga (EUR)", color=CORAL, horizontal=True, height=550)

with tab2:
    tabel = sebaran_harga(data_paris)
    # Urutkan rentang harga dengan merge sort
    baris = merge_sort([{"batas": b, "jumlah": tabel[b]} for b in tabel], "batas", False)
    label = [f"{d['batas']:03d}+" if d["batas"] == 500 else f"{d['batas']:03d}-{d['batas'] + 49:03d}" for d in baris]
    df_harga = pd.DataFrame({"Rentang harga (EUR)": label, "Jumlah penginapan": [d["jumlah"] for d in baris]})
    st.bar_chart(df_harga, x="Rentang harga (EUR)", y="Jumlah penginapan", color=NAVY)

with tab3:
    df_waktu = pd.DataFrame(ukur_waktu(data_paris))
    st.line_chart(df_waktu, x="Jumlah data", y=["Linear Search", "Merge Sort"], y_label="Waktu (ms)")
    st.caption("Linear Search tumbuh O(n), Merge Sort O(n log n). Waktu dapat sedikit berbeda tiap dijalankan.")
