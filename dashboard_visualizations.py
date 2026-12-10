"""Halaman Admin: Benchmark & Analytics (Streamlit + Plotly).

Jalankan sendiri : streamlit run admin_dashboard.py
Gabung ke web    : from admin_dashboard import render_admin_dashboard
"""
import math
import time

import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

from benchmark_engine import uc_hash, uc_search, uc_sort

# ======== SESUAIKAN dengan nama kolom di Listings.csv ========
CSV_FILE = "Listings.csv"
COL_DISTRICT = "neighbourhood"
COL_PRICE = "price"
COL_RATING = "review_scores_rating"
MAX_PRICE = 500          # buang harga ekstrem
CORAL, NAVY, GREY = "#E05A47", "#1F2A44", "#CBD5E1"


# ======== DATA ========
@st.cache_data
def load_data() -> pd.DataFrame:
    df = pd.read_csv(CSV_FILE, usecols=[COL_DISTRICT, COL_PRICE, COL_RATING])
    if not pd.api.types.is_numeric_dtype(df[COL_PRICE]):  # contoh "$120.00"
        df[COL_PRICE] = df[COL_PRICE].astype(str).str.replace(r"[$,]", "", regex=True)
    df[COL_PRICE] = pd.to_numeric(df[COL_PRICE], errors="coerce")
    df = df.dropna()
    return df[(df[COL_PRICE] > 0) & (df[COL_PRICE] <= MAX_PRICE)].reset_index(drop=True)


# ======== BENCHMARK ENGINE ========
USE_CASES = {
    "Pencarian harga (Linear Search)": (uc_search, "n"),
    "Pengurutan harga (Merge Sort)": (uc_sort, "n log n"),
    "Rata-rata per distrik (Hash Table)": (uc_hash, "n"),
}


def teori(n, kelas):
    return n * math.log2(max(n, 2)) if kelas == "n log n" else n


@st.cache_data(show_spinner="Menjalankan benchmark...")
def jalankan_benchmark(use_case: str, n_max: int, langkah: int = 6):
    fungsi, _ = USE_CASES[use_case]
    base = list(zip(load_data()[COL_PRICE], load_data()[COL_DISTRICT]))
    hasil = []
    for k in range(1, langkah + 1):
        n = n_max * k // langkah
        data = (base * (n // len(base) + 1))[:n]
        waktu = []
        for _ in range(3):  # ambil waktu terbaik dari 3x percobaan
            t0 = time.perf_counter()
            fungsi(data)
            waktu.append(time.perf_counter() - t0)
        hasil.append((n, min(waktu) * 1000))  # ms
    return pd.DataFrame(hasil, columns=["N", "Waktu (ms)"])


# ======== GRAFIK ========
def grafik_big_o(use_case: str, n_max: int):
    df = jalankan_benchmark(use_case, n_max)
    kelas = USE_CASES[use_case][1]
    skala = df["Waktu (ms)"].iloc[-1] / teori(df["N"].iloc[-1], kelas)
    fig = go.Figure()
    fig.add_scatter(x=df["N"], y=df["Waktu (ms)"], mode="lines+markers",
                    name="Waktu terukur", line=dict(color=CORAL, width=3),
                    hovertemplate="N = %{x:,}<br>%{y:.2f} ms<extra></extra>")
    fig.add_scatter(x=df["N"], y=[teori(n, kelas) * skala for n in df["N"]],
                    mode="lines", name=f"Teori O({kelas})",
                    line=dict(color=NAVY, dash="dash"))
    fig.update_layout(xaxis_title="Jumlah data (N)", yaxis_title="Waktu eksekusi (ms)",
                      margin=dict(t=30, b=10), legend=dict(orientation="h", y=1.1))
    return fig


def grafik_distrik(df, terpilih):
    rata = df.groupby(COL_DISTRICT)[COL_PRICE].mean().sort_values().reset_index()
    warna = [CORAL if (terpilih is None or d == terpilih) else GREY
             for d in rata[COL_DISTRICT]]
    fig = go.Figure(go.Bar(x=rata[COL_PRICE], y=rata[COL_DISTRICT], orientation="h",
                           marker_color=warna,
                           hovertemplate="%{y}<br>Rata-rata %{x:.1f} EUR<extra></extra>"))
    fig.update_layout(xaxis_title="Rata-rata harga (EUR)", yaxis_title=None,
                      height=max(400, 24 * len(rata)), margin=dict(t=10, b=10),
                      clickmode="event+select")
    return fig


def grafik_scatter(df, terpilih):
    if terpilih:
        df = df[df[COL_DISTRICT] == terpilih]
    df = df.sample(min(len(df), 3000), random_state=1)
    fig = px.scatter(df, x=COL_RATING, y=COL_PRICE, opacity=0.5,
                     color_discrete_sequence=[CORAL], hover_name=COL_DISTRICT,
                     labels={COL_RATING: "Rating", COL_PRICE: "Harga (EUR)"})
    fig.update_layout(margin=dict(t=10, b=10))
    return fig


# ======== HALAMAN ========
def render_admin_dashboard():
    st.title("Admin Dashboard")
    df = load_data()

    st.subheader("Benchmark algoritma")
    c1, c2 = st.columns([2, 1])
    use_case = c1.radio("Use case", list(USE_CASES), horizontal=True)
    n_max = c2.slider("Jumlah data (N)", 1_000, 200_000, 20_000, step=1_000)
    st.plotly_chart(grafik_big_o(use_case, n_max), use_container_width=True)

    st.subheader("Analitik Airbnb Paris")
    st.caption("Klik batang distrik untuk memfilter grafik di sebelahnya. "
               "Klik dua kali di area kosong untuk membatalkan.")
    kiri, kanan = st.columns(2)
    with kiri:
        event = st.plotly_chart(grafik_distrik(df, st.session_state.get("distrik")),
                                use_container_width=True, on_select="rerun",
                                selection_mode="points", key="bar_distrik")
    titik = event.selection["points"] if event else []
    terpilih = titik[0]["y"] if titik else None
    st.session_state["distrik"] = terpilih
    with kanan:
        st.markdown(f"**Harga vs Rating: {terpilih or 'semua distrik'}**")
        st.plotly_chart(grafik_scatter(df, terpilih), use_container_width=True)


if __name__ == "__main__":
    st.set_page_config(page_title="Admin Dashboard", layout="wide")
    render_admin_dashboard()