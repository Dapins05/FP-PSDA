"""Pencarian listing Paris untuk list of dict dari load_data().

Salin search.py ke direktori app.py, lalu impor linear_search.
Tambahkan host_name dan area_m2 pada data masukan jika kolomnya tersedia.
"""

from math import isfinite
import re
from time import perf_counter_ns
import unicodedata

__all__ = ["linear_search", "binary_search", "benchmark_search"]

_NON_ALNUM_RE = re.compile(r"[^a-z0-9]+")
_CACHE_TEKS = {}


def _normalisasi_teks(value):
    if not isinstance(value, str) or not value:
        return ""
    dekomposisi = unicodedata.normalize("NFD", value)
    tanpa_aksen = "".join(
        ch for ch in dekomposisi if unicodedata.category(ch) != "Mn"
    )
    bersih = _NON_ALNUM_RE.sub(" ", tanpa_aksen.casefold())
    return " ".join(bersih.split())


def _jarak_edit(a: str, b: str, max_dist: int = 2) -> int:
    if a == b:
        return 0
    la, lb = len(a), len(b)
    if abs(la - lb) > max_dist:
        return max_dist + 1
    if la == 0:
        return lb
    if lb == 0:
        return la
    if la > lb:
        a, b = b, a
        la, lb = lb, la

    baris_prev = list(range(la + 1))
    for i, ch_b in enumerate(b, start=1):
        baris_curr = [i] + [0] * la
        min_baris = i
        for j, ch_a in enumerate(a, start=1):
            biaya = 0 if ch_a == ch_b else 1
            nilai = min(
                baris_prev[j] + 1,
                baris_curr[j - 1] + 1,
                baris_prev[j - 1] + biaya,
            )
            baris_curr[j] = nilai
            if nilai < min_baris:
                min_baris = nilai
        if min_baris > max_dist:
            return max_dist + 1
        baris_prev = baris_curr
    return baris_prev[la]


def _entri_teks(item) -> tuple[str, list[str]]:
    raw = " ".join(
        bagian
        for bagian in (
            item.get("name", ""),
            item.get("host_name", ""),
            item.get("neighbourhood", ""),
            item.get("property_type", ""),
        )
        if isinstance(bagian, str) and bagian
    )
    item_id = item.get("id")
    if item_id is not None:
        cached = _CACHE_TEKS.get(item_id)
        if cached is not None and cached[0] == raw:
            return cached[1], cached[2]

    norm = _normalisasi_teks(raw)
    kata = list(dict.fromkeys(norm.split()))
    if item_id is not None:
        _CACHE_TEKS[item_id] = (raw, norm, kata)
    return norm, kata


def _token_cocok(qt: str, norm_teks: str, kata_list: list[str]) -> bool:
    if qt in norm_teks:
        return True
    panjang = len(qt)
    if panjang < 4:
        return False
    batas = 1 if panjang <= 6 else 2
    for kata in kata_list:
        if abs(len(kata) - panjang) > batas:
            continue
        if _jarak_edit(qt, kata, max_dist=batas) <= batas:
            return True
    return False


def _cocok_query(token_query: list[str], item) -> bool:
    norm_teks, kata_list = _entri_teks(item)
    return all(_token_cocok(qt, norm_teks, kata_list) for qt in token_query)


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
    keyword_norm = _normalisasi_teks(query)
    token_query = keyword_norm.split() if keyword_norm else []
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
        if token_query and not _cocok_query(token_query, item):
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
