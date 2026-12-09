"""Pencarian listing Paris untuk list of dict dari load_data().

Salin search.py ke direktori app.py, lalu impor linear_search.
Tambahkan host_name dan area_m2 pada data masukan jika kolomnya tersedia.
"""

from math import isfinite
from time import perf_counter_ns

__all__ = ["linear_search", "binary_search", "benchmark_search"]


def _teks(value):
    return value.casefold() if isinstance(value, str) else ""


def _angka(value):
    try:
        number = float(value)
    except (TypeError, ValueError, OverflowError):
        return None
    return number if isfinite(number) else None


def _dalam_rentang(value, minimum, maximum):
    if minimum is None and maximum is None:
        return True
    number = _angka(value)
    return (
        number is not None
        and (minimum is None or number >= minimum)
        and (maximum is None or number <= maximum)
    )


def linear_search(
    data,
    area="Semua Area",
    tipe_kamar="Semua Tipe",
    max_budget=None,
    jumlah_tamu=None,
    fasilitas_wajib=(),
    *,
    query="",
    min_budget=None,
    min_rating=None,
    max_rating=None,
    min_luas=None,
    max_luas=None,
    max_tamu=None,
    skala_rating=100,
):
    """Cari substring pada name, host_name, atau neighbourhood tanpa beda kapital.

    Semua filter aktif harus cocok, dengan batas min/max inklusif.
    jumlah_tamu adalah kapasitas minimum. Luas memakai area_m2 dalam m².
    min_rating dan max_rating memakai bintang 0–5. Skala data repo adalah
    100. Gunakan skala_rating=5 untuk data yang sudah memakai bintang.
    Rating 0 dari loader berarti belum ada rating dan dilewati saat filter aktif.
    Hasil berupa list berisi dict asli dengan urutan yang sama seperti masukan.
    """
    keyword = query.strip().casefold()
    fasilitas_wajib = tuple(fasilitas_wajib)
    if skala_rating not in (5, 100):
        raise ValueError("skala_rating harus 5 atau 100")

    for minimum, maximum in (
        (min_budget, max_budget),
        (jumlah_tamu, max_tamu),
        (min_rating, max_rating),
        (min_luas, max_luas),
    ):
        if minimum is not None and maximum is not None and minimum > maximum:
            raise ValueError("Batas minimum melebihi batas maksimum")

    for batas in (min_rating, max_rating):
        if batas is not None and not 0 <= batas <= 5:
            raise ValueError("Batas rating harus dalam rentang 0–5")

    hasil = []
    for item in data:
        if keyword and not (
            keyword in _teks(item.get("name"))
            or keyword in _teks(item.get("host_name"))
            or keyword in _teks(item.get("neighbourhood"))
        ):
            continue
        if area != "Semua Area" and item.get("neighbourhood") != area:
            continue
        if tipe_kamar != "Semua Tipe" and item.get("room_type") != tipe_kamar:
            continue
        if not _dalam_rentang(item.get("price"), min_budget, max_budget):
            continue
        if not _dalam_rentang(item.get("accommodates"), jumlah_tamu, max_tamu):
            continue
        if not _dalam_rentang(item.get("area_m2"), min_luas, max_luas):
            continue
        if min_rating is not None or max_rating is not None:
            rating = _angka(item.get("review_scores_rating"))
            if rating is None or not 0 < rating <= skala_rating:
                continue
            if not _dalam_rentang(rating * 5 / skala_rating, min_rating, max_rating):
                continue
        if fasilitas_wajib:
            fasilitas = item.get("amenities") or ()
            if not all(nama in fasilitas for nama in fasilitas_wajib):
                continue
        hasil.append(item)
    return hasil


def _linear_search_exact(data, target, key):
    langkah = 0
    for item in data:
        langkah += 1
        if item[key] == target:
            return item, langkah
    return None, langkah


def _binary_search_exact(data_terurut, target, key):
    kiri, kanan = 0, len(data_terurut) - 1
    hasil = None
    langkah = 0
    while kiri <= kanan:
        tengah = (kiri + kanan) // 2
        item = data_terurut[tengah]
        nilai = item[key]
        langkah += 1
        if nilai < target:
            kiri = tengah + 1
        else:
            if nilai == target:
                hasil = item
            kanan = tengah - 1
    return hasil, langkah


def binary_search(data_terurut, target, *, key="id"):
    """Cari kecocokan persis O(log n) pada list yang sudah diurutkan naik.

    Kembalikan dict pertama untuk nilai duplikat, atau None jika tidak ada.
    """
    hasil, _ = _binary_search_exact(data_terurut, target, key)
    return hasil


def benchmark_search(data_terurut, target, *, key="id"):
    """Bandingkan Linear Search dan Binary Search untuk target persis yang sama.

    Masukan harus berupa list terurut naik berdasarkan key (default id).
    Waktu dalam nanodetik hanya mencakup pencarian. Satu langkah berarti
    satu baris diperiksa. Kedua algoritma mencari kecocokan pertama.
    """
    statistik = {}
    for nama, cari in (
        ("linear_search", _linear_search_exact),
        ("binary_search", _binary_search_exact),
    ):
        mulai = perf_counter_ns()
        hasil, langkah = cari(data_terurut, target, key)
        waktu_ns = perf_counter_ns() - mulai
        statistik[nama] = {"hasil": hasil, "langkah": langkah, "waktu_ns": waktu_ns}
    return statistik
