# Fungsi 1: Data, Login/Register, dan Favorit
# Struktur data yang dipakai:
#   - Hash Table manual  -> menyimpan akun (username -> password)
#   - Stack (Linked List) -> menyimpan daftar favorit tiap user

from pathlib import Path
import pandas as pd

# BAGIAN 1: LOAD DATA (hasil dari cleaning.ipynb)

def _resolve_dataset_path(nama_file=None):
    target = Path(nama_file) if nama_file else Path("Listings_paris.csv")
    if target.exists():
        return target
    base_dir = Path(__file__).resolve().parent
    for candidate in (base_dir / "data" / target.name, base_dir / target.name):
        if candidate.exists():
            return candidate
    return target

def load_data(nama_file=None):
    # keep_default_na=False supaya amenities yang kosong tetap berupa "" bkn NaN
    dataset_path = _resolve_dataset_path(nama_file)
    df = pd.read_csv(dataset_path, keep_default_na=False)

    data = []
    for baris in df.to_dict("records"):
        # amenities di CSV berbentuk "Wifi|Kitchen|Washer" -> ubah jadi list of dictionaries
        if baris["amenities"] == "":
            fasilitas = []
        else:
            fasilitas = baris["amenities"].split("|")

        item = {
            "id": int(baris["listing_id"]),
            "name": baris["name"],
            "neighbourhood": baris["neighbourhood"],
            "room_type": baris["room_type"],
            "price": float(baris["price"]),
            "accommodates": int(baris["accommodates"]),
            "amenities": fasilitas,
            "review_scores_rating": float(baris["review_scores_rating"]),
            "latitude": float(baris["latitude"]),
            "longitude": float(baris["longitude"]),
        }
        data.append(item)
    return data

# BAGIAN 2: HASH TABLE MANUAL 
# Metode yang dipake:
# - Key string          -> Polynomial hash dengan Horner's Rule, basis b = 31
# - Ukuran tabel (m)    -> bilangan prima, mulai dari 11
# - Collision           -> Separate Chaining (tiap slot berisi list)
# - Load factor         -> jika n/m > 0.75, tabel di-resize (m dua kali lipat, dicari prima)

BASIS = 31
BATAS_LOAD_FACTOR = 0.75

def is_prima(n):
    if n < 2:
        return False
    i = 2
    while i * i <= n:
        if n % i == 0:
            return False
        i += 1
    return True
def cari_prima(n):
    #Mencari bilangan prima terkecil yang >= n
    while not is_prima(n):
        n += 1
    return n

class HashTable:
    def __init__(self, ukuran=11):
        self.ukuran = ukuran  # m = jumlah slot
        self.jumlah = 0       # n = jumlah key yang tersimpan
        self.tabel = []
        for i in range(ukuran):
            self.tabel.append([])  # setiap slot berisi list pasangan [key, value]

    def hash_function(self, key):
        """Horner's Rule: h = (h * b + ord(huruf)) mod m"""
        h = 0
        for huruf in key:
            h = (h * BASIS + ord(huruf)) % self.ukuran
        return h

    def faktor_beban(self):
        return self.jumlah / self.ukuran

    def put(self, key, value):
        index = self.hash_function(key)
        for pasangan in self.tabel[index]:
            if pasangan[0] == key:
                pasangan[1] = value  # key sudah ada -> ganti nilainya
                return

        self.tabel[index].append([key, value])  # jika slot sudah terisi = collision -> chaining
        self.jumlah += 1

        if self.faktor_beban() > BATAS_LOAD_FACTOR:
            self.resize()

    def get(self, key):
        index = self.hash_function(key)
        for pasangan in self.tabel[index]:
            if pasangan[0] == key:
                return pasangan[1]
        return None  # key tidak ditemukan

    def resize(self):
        """Membuat tabel baru yang lebih besar, lalu hitung ulang posisi semua key (karena m berubah)."""
        pasangan_lama = []
        for slot in self.tabel:
            for pasangan in slot:
                pasangan_lama.append(pasangan)

        self.ukuran = cari_prima(self.ukuran * 2)
        self.tabel = []
        for i in range(self.ukuran):
            self.tabel.append([])
        self.jumlah = 0

        for pasangan in pasangan_lama:
            self.put(pasangan[0], pasangan[1])

    def tampilkan(self):
        """Mencetak isi tabel (hanya key) untuk keperluan demo/laporan."""
        print("m =", self.ukuran, "| n =", self.jumlah, "| load factor =", round(self.faktor_beban(), 2))
        for i in range(self.ukuran):
            daftar_key = []
            for pasangan in self.tabel[i]:
                daftar_key.append(pasangan[0])
            print("  slot", i, ":", daftar_key)


# BAGIAN 3: LOGIN & REGISTER
def buat_users():
    users = HashTable()
    users.put("raynald", "nugas")  # username: Raynald, password: nugas
    return users

def register(users, username, password):
    username = username.strip().lower()
    if username == "" or password == "":
        return False, "Username dan password tidak boleh kosong."
    if users.get(username) is not None:
        return False, "Username sudah dipakai."
    users.put(username, password)
    return True, "Registrasi berhasil."

def login(users, username, password):
    username = username.strip().lower()
    password_asli = users.get(username)
    if password_asli is None or password_asli != password:
        return False, "Username atau password salah."
    return True, "Login berhasil."

# BAGIAN 4: STACK (LINKED LIST) & FITUR FAVORIT

class Node:
    def __init__(self, data):
        self.data = data
        self.next = None

class Stack:
    def __init__(self):
        self.top = None  # elemen paling atas (terbaru)

    def is_empty(self):
        return self.top is None

    def push(self, data):
        node_baru = Node(data)
        node_baru.next = self.top
        self.top = node_baru

    def pop(self):
        if self.top is None:
            return None
        data = self.top.data
        self.top = self.top.next
        return data

    def peek(self):
        if self.top is None:
            return None
        return self.top.data

    def sudah_ada(self, data):
        sekarang = self.top
        while sekarang is not None:
            if sekarang.data == data:
                return True
            sekarang = sekarang.next
        return False

    def ke_list(self):
        hasil = []
        sekarang = self.top
        while sekarang is not None:
            hasil.append(sekarang.data)
            sekarang = sekarang.next
        return hasil

# Favorit disimpan di HashTable: key = username, value = Stack berisi id penginapan.

def buat_favorites():
    return HashTable()

def tambah_favorit(favorites, username, listing_id):
    username = username.strip().lower()
    stack = favorites.get(username)
    if stack is None:
        stack = Stack()
        favorites.put(username, stack)

    if stack.sudah_ada(listing_id):
        return False, "Penginapan ini sudah ada di favorit."
    stack.push(listing_id)
    return True, "Ditambahkan ke favorit."

def undo_favorit(favorites, username):
    """Membatalkan favorit terakhir. Mengembalikan id yang dibatalkan, atau None jika kosong."""
    username = username.strip().lower()
    stack = favorites.get(username)
    if stack is None:
        return None
    return stack.pop()

def lihat_favorit(favorites, username, data):
    """Mengembalikan list penginapan favorit user (yang terbaru di urutan pertama)."""
    username = username.strip().lower()
    stack = favorites.get(username)
    if stack is None:
        return []

    hasil = []
    for listing_id in stack.ke_list():
        for item in data:
            if item["id"] == listing_id:
                hasil.append(item)
                break
    return hasil