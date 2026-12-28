"""CBT-AI: Aplikasi Computer Based Test (Proyek Akhir Dasar Pemrograman).

Mendukung mode konsol (sesuai Bab 1-6) dan mode server web lokal (--web)
untuk antarmuka web bergaya iOS yang terhubung langsung ke berkas CSV.
Hanya menggunakan pustaka bawaan Python (csv, os, datetime, dll.).
"""

import csv
import datetime
import json
import os
import re
import sys
import threading
import urllib.error
import urllib.request
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)

BERKAS_AKUN_DOSEN = os.path.join(DATA_DIR, "akun_dosen.csv")
BERKAS_AKUN_ADMIN = os.path.join(DATA_DIR, "akun_admin.csv")
BERKAS_AKUN_PENGAWAS = os.path.join(DATA_DIR, "akun_pengawas.csv")
BERKAS_BANK_SOAL = os.path.join(DATA_DIR, "bank_soal.csv")
BERKAS_UJIAN = os.path.join(DATA_DIR, "ujian.csv")
BERKAS_PEMBAYARAN = os.path.join(DATA_DIR, "pembayaran.csv")
BERKAS_JAWABAN_ESAI = os.path.join(DATA_DIR, "jawaban_esai.csv")
BERKAS_REKAP_NILAI = os.path.join(DATA_DIR, "rekap_nilai.csv")
BERKAS_SESI_UJIAN = os.path.join(DATA_DIR, "sesi_ujian.csv")
BERKAS_LOG_PELANGGARAN = os.path.join(DATA_DIR, "log_pelanggaran.csv")
BERKAS_DETAIL_PG = os.path.join(DATA_DIR, "detail_jawaban_pg.csv")

_DATA_LOCK = threading.Lock()


def _muat_env_lokal():
    """Memuat berkas .env opsional di folder proyek ke os.environ tanpa menimpa env sistem."""
    env_path = os.path.join(BASE_DIR, ".env")
    if not os.path.exists(env_path):
        return
    try:
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                s = line.strip()
                if not s or s.startswith("#") or "=" not in s:
                    continue
                key, val = s.split("=", 1)
                key = key.strip()
                val = val.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = val
    except OSError:
        pass


# ============================================================================
# MODUL AKUN DOSEN & ADMIN (F1 & BAB 6)
# ============================================================================

def muat_akun_dosen(nama_berkas=BERKAS_AKUN_DOSEN):
    """Memuat data akun dosen dari berkas CSV menjadi dictionary ber-kunci id_dosen.

    Parameter:
        nama_berkas (str): Lokasi berkas CSV akun dosen.
    Mengembalikan:
        dict: Dictionary {id_dosen: {"id_dosen": str, "nama": str, "pin": str}}.
    """
    daftar_dosen = {}
    try:
        with open(nama_berkas, "r", newline="", encoding="utf-8") as berkas:
            for baris in csv.DictReader(berkas):
                id_dosen = baris["id_dosen"].strip().upper()
                daftar_dosen[id_dosen] = {
                    "id_dosen": id_dosen,
                    "nama": baris["nama"].strip(),
                    "pin": baris["pin"].strip(),
                }
    except FileNotFoundError:
        print("Berkas akun_dosen.csv belum ada.")
    except (KeyError, OSError) as err:
        print(f"Gagal membaca akun dosen: {err}")
    return daftar_dosen


def login_dosen(daftar_dosen, maksimal_percobaan=3):
    """Memproses login dosen dengan batas maksimal percobaan.

    Parameter:
        daftar_dosen (dict): Dictionary akun dosen hasil muat_akun_dosen().
        maksimal_percobaan (int): Batas percobaan login (default 3).
    Mengembalikan:
        str | None: id_dosen bila berhasil login, None bila gagal 3 kali.
    """
    percobaan = 0
    while percobaan < maksimal_percobaan:
        id_dosen = input("ID dosen: ").strip().upper()
        pin = input("PIN: ").strip()
        if id_dosen in daftar_dosen and daftar_dosen[id_dosen]["pin"] == pin:
            print(f"Selamat datang, {daftar_dosen[id_dosen]['nama']}.")
            return id_dosen
        percobaan += 1
        print(f"ID atau PIN salah. Sisa percobaan: {maksimal_percobaan - percobaan}")
    print("Akses ditolak. Kembali ke menu utama.")
    return None


def muat_akun_admin(nama_berkas=BERKAS_AKUN_ADMIN):
    """Memuat data akun admin keuangan dari berkas CSV.

    Parameter:
        nama_berkas (str): Lokasi berkas CSV akun admin.
    Mengembalikan:
        dict: Dictionary {id_admin: {"id_admin": str, "nama": str, "pin": str}}.
    """
    daftar_admin = {}
    try:
        with open(nama_berkas, "r", newline="", encoding="utf-8") as berkas:
            for baris in csv.DictReader(berkas):
                id_admin = baris["id_admin"].strip().upper()
                daftar_admin[id_admin] = {
                    "id_admin": id_admin,
                    "nama": baris["nama"].strip(),
                    "pin": baris["pin"].strip(),
                }
    except FileNotFoundError:
        print("Berkas akun_admin.csv belum ada.")
    except (KeyError, OSError) as err:
        print(f"Gagal membaca akun admin: {err}")
    return daftar_admin


def login_admin(daftar_admin, maksimal_percobaan=3):
    """Memproses login admin keuangan dengan batas maksimal percobaan.

    Parameter:
        daftar_admin (dict): Dictionary akun admin hasil muat_akun_admin().
        maksimal_percobaan (int): Batas percobaan login (default 3).
    Mengembalikan:
        str | None: id_admin bila berhasil, None bila gagal.
    """
    percobaan = 0
    while percobaan < maksimal_percobaan:
        id_admin = input("ID admin: ").strip().upper()
        pin = input("PIN admin: ").strip()
        if id_admin in daftar_admin and daftar_admin[id_admin]["pin"] == pin:
            print(f"Selamat datang, {daftar_admin[id_admin]['nama']}.")
            return id_admin
        percobaan += 1
        print(f"ID atau PIN admin salah. Sisa percobaan: {maksimal_percobaan - percobaan}")
    print("Akses admin ditolak.")
    return None


# ============================================================================
# MODUL BANK SOAL (F1)
# ============================================================================

def muat_bank_soal(nama_berkas=BERKAS_BANK_SOAL):
    """Memuat seluruh soal dari bank_soal.csv menjadi list of dictionary.

    Parameter:
        nama_berkas (str): Lokasi berkas CSV bank soal.
    Mengembalikan:
        list[dict]: Daftar soal terstruktur (PG dan ESAI).
    """
    bank_soal = []
    try:
        with open(nama_berkas, "r", newline="", encoding="utf-8") as berkas:
            for baris in csv.DictReader(berkas):
                jenis = baris["jenis"].strip().upper()
                opsi = {}
                if jenis == "PG":
                    opsi = {
                        "A": baris["opsi_a"],
                        "B": baris["opsi_b"],
                        "C": baris["opsi_c"],
                        "D": baris["opsi_d"],
                    }
                bank_soal.append({
                    "id_soal": int(baris["id_soal"]),
                    "id_dosen": baris["id_dosen"].strip().upper(),
                    "jenis": jenis,
                    "pertanyaan": baris["pertanyaan"],
                    "opsi": opsi,
                    "kunci": baris["kunci"].strip().upper() if jenis == "PG" else "",
                    "bobot": int(baris["bobot"]),
                    "kunci_esai": baris.get("kunci_esai", "").strip() if jenis == "ESAI" else "",
                })
    except FileNotFoundError:
        print("Berkas bank_soal.csv belum ada. Daftar soal dimulai kosong.")
    except (KeyError, ValueError, OSError) as err:
        print(f"Peringatan saat memuat bank soal: {err}")
    return bank_soal


def simpan_bank_soal(bank_soal, nama_berkas=BERKAS_BANK_SOAL):
    """Menyimpan seluruh bank soal ke berkas CSV menggunakan modul csv.

    Parameter:
        bank_soal (list[dict]): Daftar soal yang akan disimpan.
        nama_berkas (str): Lokasi berkas tujuan.
    Mengembalikan:
        bool: True bila berhasil disimpan, False bila terjadi galat.
    """
    kolom = [
        "id_soal", "id_dosen", "jenis", "pertanyaan",
        "opsi_a", "opsi_b", "opsi_c", "opsi_d", "kunci", "bobot", "kunci_esai",
    ]
    try:
        with open(nama_berkas, "w", newline="", encoding="utf-8") as berkas:
            penulis = csv.DictWriter(berkas, fieldnames=kolom)
            penulis.writeheader()
            for soal in bank_soal:
                opsi = soal.get("opsi", {})
                is_pg = soal["jenis"] == "PG"
                penulis.writerow({
                    "id_soal": soal["id_soal"],
                    "id_dosen": soal["id_dosen"],
                    "jenis": soal["jenis"],
                    "pertanyaan": soal["pertanyaan"],
                    "opsi_a": opsi.get("A", "") if is_pg else "",
                    "opsi_b": opsi.get("B", "") if is_pg else "",
                    "opsi_c": opsi.get("C", "") if is_pg else "",
                    "opsi_d": opsi.get("D", "") if is_pg else "",
                    "kunci": soal.get("kunci", "") if is_pg else "",
                    "bobot": soal["bobot"],
                    "kunci_esai": soal.get("kunci_esai", "") if not is_pg else "",
                })
        return True
    except OSError as err:
        print(f"Gagal menyimpan bank soal: {err}")
        return False


def buat_id_soal_baru(bank_soal):
    """Membuat id_soal baru yang unik berdasarkan ID terbesar + 1.

    Parameter:
        bank_soal (list[dict]): Daftar seluruh soal.
    Mengembalikan:
        int: ID soal baru yang tidak pernah bentrok meski ada soal dihapus.
    """
    if len(bank_soal) == 0:
        return 1
    return max(soal["id_soal"] for soal in bank_soal) + 1


def soal_milik_dosen(bank_soal, id_dosen):
    """Menyaring dan mengembalikan hanya soal milik dosen tertentu.

    Parameter:
        bank_soal (list[dict]): Seluruh bank soal.
        id_dosen (str): ID dosen yang sedang login.
    Mengembalikan:
        list[dict]: Daftar soal milik dosen tersebut.
    """
    target = id_dosen.strip().upper()
    return [soal for soal in bank_soal if soal["id_dosen"] == target]


def _baca_bobot_valid():
    """Meminta input bobot soal berupa bilangan bulat 1-100."""
    while True:
        teks = input("Bobot soal (1-100): ").strip()
        if teks.isdigit() and 1 <= int(teks) <= 100:
            return int(teks)
        print("Bobot harus bilangan bulat antara 1 sampai 100.")


def tambah_soal(bank_soal, id_dosen):
    """Menambahkan soal PG atau ESAI baru milik dosen ke bank_soal.

    Parameter:
        bank_soal (list[dict]): Daftar seluruh soal.
        id_dosen (str): ID dosen pembuat soal.
    Mengembalikan:
        dict: Soal baru yang berhasil ditambahkan.
    """
    while True:
        jenis = input("Jenis soal (PG/ESAI): ").strip().upper()
        if jenis in ("PG", "ESAI"):
            break
        print("Jenis soal harus PG atau ESAI.")

    while True:
        pertanyaan = input("Pertanyaan: ").strip()
        if pertanyaan:
            break
        print("Pertanyaan tidak boleh kosong.")

    opsi = {}
    kunci = ""
    if jenis == "PG":
        for huruf in ("A", "B", "C", "D"):
            while True:
                isi = input(f"Opsi {huruf}: ").strip()
                if isi:
                    opsi[huruf] = isi
                    break
                print(f"Opsi {huruf} tidak boleh kosong.")
        while True:
            kunci = input("Kunci jawaban (A/B/C/D): ").strip().upper()
            if kunci in ("A", "B", "C", "D"):
                break
            print("Kunci harus A, B, C, atau D.")

    bobot = _baca_bobot_valid()
    soal_baru = {
        "id_soal": buat_id_soal_baru(bank_soal),
        "id_dosen": id_dosen.strip().upper(),
        "jenis": jenis,
        "pertanyaan": pertanyaan,
        "opsi": opsi,
        "kunci": kunci,
        "bobot": bobot,
    }
    bank_soal.append(soal_baru)
    simpan_bank_soal(bank_soal)
    print(f"Soal ID {soal_baru['id_soal']} berhasil ditambahkan.")
    return soal_baru


def tampilkan_semua_soal(bank_soal, id_dosen):
    """Menampilkan semua soal milik dosen tertentu di konsol.

    Parameter:
        bank_soal (list[dict]): Daftar seluruh soal.
        id_dosen (str): ID dosen pemilik soal.
    Mengembalikan:
        list[dict]: Daftar soal milik dosen tersebut.
    """
    daftar = soal_milik_dosen(bank_soal, id_dosen)
    if not daftar:
        print("Belum ada soal milik Anda.")
        return daftar
    for s in daftar:
        print(f"\n[ID {s['id_soal']}] ({s['jenis']} · Bobot {s['bobot']}) {s['pertanyaan']}")
        if s["jenis"] == "PG":
            for huruf in ("A", "B", "C", "D"):
                print(f"   {huruf}. {s['opsi'].get(huruf, '')}")
            print(f"   Kunci: {s['kunci']}")
    return daftar


def ubah_soal(bank_soal, id_dosen):
    """Mengubah soal milik dosen berdasarkan id_soal; menolak soal dosen lain.

    Parameter:
        bank_soal (list[dict]): Daftar seluruh soal.
        id_dosen (str): ID dosen yang sedang login.
    Mengembalikan:
        bool: True bila soal ditemukan dan diubah, False bila tidak ditemukan.
    """
    tampilkan_semua_soal(bank_soal, id_dosen)
    teks_id = input("\nMasukkan ID soal yang akan diubah: ").strip()
    if not teks_id.isdigit():
        print("ID soal harus berupa angka.")
        return False
    target_id = int(teks_id)
    for soal in bank_soal:
        if soal["id_soal"] == target_id and soal["id_dosen"] == id_dosen:
            pertanyaan_baru = input(f"Pertanyaan baru (kosongkan untuk tetap): ").strip()
            if pertanyaan_baru:
                soal["pertanyaan"] = pertanyaan_baru
            if soal["jenis"] == "PG":
                for huruf in ("A", "B", "C", "D"):
                    opsi_baru = input(f"Opsi {huruf} baru (kosongkan untuk tetap): ").strip()
                    if opsi_baru:
                        soal["opsi"][huruf] = opsi_baru
                kunci_baru = input("Kunci baru A/B/C/D (kosongkan untuk tetap): ").strip().upper()
                if kunci_baru in ("A", "B", "C", "D"):
                    soal["kunci"] = kunci_baru
            ubah_bobot = input("Ubah bobot? (y/n): ").strip().lower()
            if ubah_bobot == "y":
                soal["bobot"] = _baca_bobot_valid()
            simpan_bank_soal(bank_soal)
            print("Soal berhasil diperbarui.")
            return True
    print("Soal tidak ditemukan.")
    return False


def hapus_soal(bank_soal, id_dosen):
    """Menghapus soal milik dosen berdasarkan id_soal; menolak soal dosen lain.

    Parameter:
        bank_soal (list[dict]): Daftar seluruh soal.
        id_dosen (str): ID dosen yang sedang login.
    Mengembalikan:
        bool: True bila terhapus, False bila tidak ditemukan.
    """
    tampilkan_semua_soal(bank_soal, id_dosen)
    teks_id = input("\nMasukkan ID soal yang akan dihapus: ").strip()
    if not teks_id.isdigit():
        print("ID soal harus berupa angka.")
        return False
    target_id = int(teks_id)
    for indeks, soal in enumerate(bank_soal):
        if soal["id_soal"] == target_id and soal["id_dosen"] == id_dosen:
            bank_soal.pop(indeks)
            simpan_bank_soal(bank_soal)
            print(f"Soal ID {target_id} berhasil dihapus.")
            return True
    print("Soal tidak ditemukan.")
    return False


# ============================================================================
# MODUL UJIAN DAN TOKEN (F1)
# ============================================================================

def muat_ujian(nama_berkas=BERKAS_UJIAN):
    """Memuat daftar ujian dan token dari berkas ujian.csv.

    Parameter:
        nama_berkas (str): Lokasi berkas ujian.csv.
    Mengembalikan:
        dict: Dictionary {token: {"token": str, "id_dosen": str, "nama_ujian": str, "status": str}}.
    """
    daftar_ujian = {}
    try:
        with open(nama_berkas, "r", newline="", encoding="utf-8") as berkas:
            for baris in csv.DictReader(berkas):
                token = baris["token"].strip().upper()
                jadwal_sesi = json.loads(baris.get("jadwal_sesi") or "[]")
                if not isinstance(jadwal_sesi, list) or len(jadwal_sesi) > 3:
                    raise ValueError(f"Jadwal sesi untuk token {token} harus berupa array maksimal 3 sesi.")
                daftar_ujian[token] = {
                    "token": token,
                    "id_dosen": baris["id_dosen"].strip().upper(),
                    "nama_ujian": baris["nama_ujian"].strip(),
                    "status": baris["status"].strip().upper(),
                    "durasi_menit": int(baris.get("durasi_menit") or 20),
                    "max_pelanggaran": int(baris.get("max_pelanggaran") or 3),
                    "acak_soal": str(baris.get("acak_soal") if baris.get("acak_soal") not in (None, "") else "1").strip(),
                    "acak_opsi": str(baris.get("acak_opsi") if baris.get("acak_opsi") not in (None, "") else "1").strip(),
                    "jadwal_sesi": jadwal_sesi,
                }
    except FileNotFoundError:
        print("Berkas ujian.csv belum ada.")
    except (KeyError, ValueError, OSError) as err:
        print(f"Gagal memuat ujian: {err}")
    return daftar_ujian


def simpan_ujian(daftar_ujian, nama_berkas=BERKAS_UJIAN):
    """Menyimpan daftar ujian ke berkas ujian.csv.

    Parameter:
        daftar_ujian (dict): Dictionary ujian.
        nama_berkas (str): Lokasi berkas tujuan.
    Mengembalikan:
        bool: True bila berhasil, False bila gagal.
    """
    kolom = [
        "token", "id_dosen", "nama_ujian", "status",
        "durasi_menit", "max_pelanggaran", "acak_soal", "acak_opsi", "jadwal_sesi",
    ]
    try:
        with open(nama_berkas, "w", newline="", encoding="utf-8") as berkas:
            penulis = csv.DictWriter(berkas, fieldnames=kolom)
            penulis.writeheader()
            for ujian in daftar_ujian.values():
                penulis.writerow({
                    "token": ujian["token"],
                    "id_dosen": ujian["id_dosen"],
                    "nama_ujian": ujian["nama_ujian"],
                    "status": ujian["status"],
                    "durasi_menit": ujian.get("durasi_menit", 20),
                    "max_pelanggaran": ujian.get("max_pelanggaran", 3),
                    "acak_soal": ujian.get("acak_soal", "1"),
                    "acak_opsi": ujian.get("acak_opsi", "1"),
                    "jadwal_sesi": json.dumps(ujian.get("jadwal_sesi", []), ensure_ascii=False),
                })
        return True
    except OSError as err:
        print(f"Gagal menyimpan ujian: {err}")
        return False


def buat_token_ujian(daftar_ujian, id_dosen):
    """Membuat token ujian baru milik dosen dengan validasi 6-10 alfanumerik unik.

    Parameter:
        daftar_ujian (dict): Dictionary seluruh ujian.
        id_dosen (str): ID dosen pembuat ujian.
    Mengembalikan:
        dict | None: Data ujian baru bila berhasil.
    """
    while True:
        nama_ujian = input("Nama ujian: ").strip()
        if nama_ujian:
            break
        print("Nama ujian tidak boleh kosong.")

    while True:
        token = input("Token ujian (6-10 huruf/angka): ").strip().upper()
        if not token.isalnum() or not (6 <= len(token) <= 10):
            print("Token harus 6-10 karakter huruf dan angka tanpa spasi/simbol.")
            continue
        if token in daftar_ujian:
            print("Token sudah dipakai. Gunakan token lain.")
            continue
        break

    daftar_ujian[token] = {
        "token": token,
        "id_dosen": id_dosen.strip().upper(),
        "nama_ujian": nama_ujian,
        "status": "AKTIF",
    }
    simpan_ujian(daftar_ujian)
    print(f"Token {token} berhasil dibuat dengan status AKTIF.")
    return daftar_ujian[token]


def ubah_status_ujian(daftar_ujian, id_dosen):
    """Mengaktifkan atau menonaktifkan ujian milik dosen tertentu.

    Parameter:
        daftar_ujian (dict): Dictionary seluruh ujian.
        id_dosen (str): ID dosen pemilik ujian.
    Mengembalikan:
        bool: True bila status berubah, False bila gagal.
    """
    milik = [u for u in daftar_ujian.values() if u["id_dosen"] == id_dosen]
    if not milik:
        print("Anda belum memiliki token ujian.")
        return False
    for u in milik:
        print(f"- {u['token']} | {u['nama_ujian']} | Status: {u['status']}")
    token = input("Masukkan token yang ingin diubah statusnya: ").strip().upper()
    if token not in daftar_ujian or daftar_ujian[token]["id_dosen"] != id_dosen:
        print("Token tidak ditemukan pada akun Anda.")
        return False
    status_baru = "NONAKTIF" if daftar_ujian[token]["status"] == "AKTIF" else "AKTIF"
    daftar_ujian[token]["status"] = status_baru
    simpan_ujian(daftar_ujian)
    print(f"Status ujian {token} kini {status_baru}.")
    return True


def validasi_token(daftar_ujian, nim=None, rekap_nilai=None, maksimal_percobaan=3):
    """Memvalidasi token ujian mahasiswa (maksimal 3 percobaan).

    Parameter:
        daftar_ujian (dict): Dictionary ujian.
        nim (str | None): NIM mahasiswa untuk cek duplikasi pengerjaan.
        rekap_nilai (list[dict] | None): Data rekap nilai untuk cek ujian ulang.
        maksimal_percobaan (int): Batas percobaan input token.
    Mengembalikan:
        dict | None: Data ujian yang valid dan AKTIF, atau None bila ditolak.
    """
    percobaan = 0
    while percobaan < maksimal_percobaan:
        token = input("Masukkan token ujian: ").strip().upper()
        if token in daftar_ujian:
            ujian = daftar_ujian[token]
            if ujian["status"] != "AKTIF":
                print("Token ditolak: ujian berstatus NONAKTIF.")
            elif nim and rekap_nilai and any(
                r["token"] == token and r["nim"] == nim for r in rekap_nilai
            ):
                print("Anda sudah pernah mengerjakan ujian dengan token ini.")
                return None
            else:
                return ujian
        else:
            print("Token tidak ditemukan.")
        percobaan += 1
        print(f"Sisa percobaan token: {maksimal_percobaan - percobaan}")
    print("Akses ditolak. Percobaan token habis.")
    return None


# ============================================================================
# MODUL PEMBAYARAN (F3)
# ============================================================================

def muat_pembayaran(nama_berkas=BERKAS_PEMBAYARAN):
    """Memuat data pembayaran mahasiswa menjadi dictionary dengan kunci NIM.

    Parameter:
        nama_berkas (str): Lokasi berkas pembayaran.csv.
    Mengembalikan:
        dict: Dictionary {nim: baris_pembayaran}.
    """
    data_bayar = {}
    try:
        with open(nama_berkas, "r", newline="", encoding="utf-8") as berkas:
            for baris in csv.DictReader(berkas):
                nim = baris["nim"].strip()
                data_bayar[nim] = {
                    "nim": nim,
                    "nama": baris["nama"].strip(),
                    "nominal": baris["nominal"].strip(),
                    "kode_bukti": baris["kode_bukti"].strip(),
                    "status": baris["status"].strip().upper(),
                    "waktu_konfirmasi": baris["waktu_konfirmasi"].strip(),
                }
    except FileNotFoundError:
        print("Berkas pembayaran belum ada. Hubungi admin keuangan.")
    except (KeyError, OSError) as err:
        print(f"Gagal membaca pembayaran: {err}")
    return data_bayar


def simpan_pembayaran(data_bayar, nama_berkas=BERKAS_PEMBAYARAN):
    """Menyimpan dictionary data pembayaran ke berkas CSV.

    Parameter:
        data_bayar (dict): Dictionary pembayaran.
        nama_berkas (str): Lokasi berkas tujuan.
    Mengembalikan:
        bool: True bila berhasil, False bila gagal.
    """
    kolom = ["nim", "nama", "nominal", "kode_bukti", "status", "waktu_konfirmasi"]
    try:
        with open(nama_berkas, "w", newline="", encoding="utf-8") as berkas:
            penulis = csv.DictWriter(berkas, fieldnames=kolom)
            penulis.writeheader()
            for baris in data_bayar.values():
                penulis.writerow(baris)
        return True
    except OSError as err:
        print(f"Gagal menyimpan pembayaran: {err}")
        return False


def cek_izin_ujian(nim, data_bayar):
    """Memeriksa izin ujian berdasarkan status pembayaran mahasiswa.

    Parameter:
        nim (str): NIM mahasiswa.
        data_bayar (dict): Dictionary pembayaran dari muat_pembayaran().
    Mengembalikan:
        tuple[bool, str]: (boleh_ujian, pesan_status).
    """
    if nim not in data_bayar:
        return False, "NIM belum terdaftar. Hubungi admin keuangan."
    status = data_bayar[nim]["status"].strip().upper()
    if status == "LUNAS":
        return True, "Pembayaran terverifikasi. Silakan lanjut ke token ujian."
    elif status == "MENUNGGU":
        return False, "Konfirmasi pembayaran Anda sedang diverifikasi admin."
    elif status == "DITOLAK":
        return False, "Bukti pembayaran ditolak. Silakan konfirmasi ulang."
    else:
        return False, "Anda belum membayar biaya ujian."


def daftarkan_peserta(data_bayar):
    """Mendaftarkan mahasiswa baru sebagai peserta ujian dengan status awal BELUM.

    Parameter:
        data_bayar (dict): Dictionary pembayaran.
    Mengembalikan:
        dict | None: Data peserta baru atau None jika dibatalkan/gagal.
    """
    while True:
        nim = input("NIM mahasiswa (10 digit angka): ").strip()
        if nim.isdigit() and len(nim) == 10:
            break
        print("NIM harus tepat 10 digit angka.")

    if nim in data_bayar:
        print("NIM sudah terdaftar dalam data pembayaran.")
        return None

    while True:
        nama = input("Nama lengkap mahasiswa: ").strip()
        if nama:
            break
        print("Nama tidak boleh kosong.")

    while True:
        nominal = input("Nominal biaya ujian (angka, misal 50000): ").strip()
        if nominal.isdigit() and int(nominal) > 0:
            break
        print("Nominal harus berupa bilangan bulat positif.")

    data_bayar[nim] = {
        "nim": nim,
        "nama": nama,
        "nominal": nominal,
        "kode_bukti": "",
        "status": "BELUM",
        "waktu_konfirmasi": "",
    }
    simpan_pembayaran(data_bayar)
    print(f"Peserta {nama} ({nim}) terdaftar dengan status BELUM.")
    return data_bayar[nim]


def konfirmasi_pembayaran(data_bayar):
    """Memproses input kode bukti pembayaran simulasi oleh mahasiswa.

    Parameter:
        data_bayar (dict): Dictionary pembayaran.
    Mengembalikan:
        bool: True bila konfirmasi tersimpan, False bila gagal.
    """
    nim = input("Masukkan NIM (10 digit): ").strip()
    if not (nim.isdigit() and len(nim) == 10):
        print("NIM harus tepat 10 digit angka.")
        return False
    if nim not in data_bayar:
        print("NIM belum terdaftar. Hubungi admin keuangan.")
        return False
    status_kini = data_bayar[nim]["status"].strip().upper()
    if status_kini == "LUNAS":
        print("Pembayaran Anda sudah LUNAS. Tidak perlu konfirmasi ulang.")
        return False

    print("Catatan: Pembayaran hanya simulasi. Masukkan kode bukti fiktif (misal TRX-0002).")
    while True:
        kode_bukti = input("Kode bukti bayar: ").strip()
        if kode_bukti:
            break
        print("Kode bukti tidak boleh kosong.")

    waktu = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    data_bayar[nim]["kode_bukti"] = kode_bukti
    data_bayar[nim]["status"] = "MENUNGGU"
    data_bayar[nim]["waktu_konfirmasi"] = waktu
    simpan_pembayaran(data_bayar)
    print(f"Konfirmasi berhasil dikirim pada {waktu}. Status kini MENUNGGU.")
    return True


def tampilkan_data_pembayaran(data_bayar):
    """Menampilkan seluruh daftar status pembayaran mahasiswa di konsol.

    Parameter:
        data_bayar (dict): Dictionary pembayaran.
    """
    if not data_bayar:
        print("Belum ada data pembayaran.")
        return
    print("\n--- Data Pembayaran ---")
    for b in data_bayar.values():
        print(
            f"{b['nim']} | {b['nama']} | Rp{b['nominal']} | "
            f"Bukti: {b['kode_bukti'] or '-'} | Status: {b['status']}"
        )


def verifikasi_pembayaran(data_bayar):
    """Menampilkan pembayaran berstatus MENUNGGU dan memverifikasi menjadi LUNAS/DITOLAK.

    Parameter:
        data_bayar (dict): Dictionary pembayaran.
    Mengembalikan:
        bool: True bila ada verifikasi dilakukan, False bila tidak.
    """
    antrean = [b for b in data_bayar.values() if b["status"] == "MENUNGGU"]
    if not antrean:
        print("Tidak ada pembayaran yang menunggu verifikasi.")
        return False
    for b in antrean:
        print(f"- {b['nim']} | {b['nama']} | Bukti: {b['kode_bukti']} | Waktu: {b['waktu_konfirmasi']}")
    nim = input("Masukkan NIM yang akan diverifikasi: ").strip()
    if nim not in data_bayar or data_bayar[nim]["status"] != "MENUNGGU":
        print("NIM tidak ditemukan dalam antrean MENUNGGU.")
        return False
    while True:
        keputusan = input("Set status (LUNAS / DITOLAK): ").strip().upper()
        if keputusan in ("LUNAS", "DITOLAK"):
            break
        print("Pilih LUNAS atau DITOLAK.")
    data_bayar[nim]["status"] = keputusan
    simpan_pembayaran(data_bayar)
    print(f"Pembayaran {nim} diperbarui menjadi {keputusan}.")
    return True


# ============================================================================
# MODUL PENGERJAAN & PENILAIAN (F2)
# ============================================================================

def hitung_poin_pg(daftar_soal_pg, jawaban_pg):
    """Menghitung total poin pilihan ganda berdasarkan bobot soal yang dijawab benar.

    Parameter:
        daftar_soal_pg (list[dict]): Daftar soal PG.
        jawaban_pg (dict): Pemetaan {id_soal: huruf_jawaban}.
    Mengembalikan:
        int: Total poin PG yang diperoleh.
    """
    poin = 0
    for soal in daftar_soal_pg:
        id_soal = soal["id_soal"]
        if jawaban_pg.get(id_soal, "").strip().upper() == soal["kunci"].strip().upper():
            poin += int(soal["bobot"])
    return poin


def hitung_nilai_akhir(poin_pg, poin_esai, total_bobot):
    """Menggabungkan poin pilihan ganda dan poin esai menjadi nilai skala 0-100.

    Parameter:
        poin_pg (int | float): Poin dari soal PG.
        poin_esai (int | float): Poin dari koreksi soal esai.
        total_bobot (int | float): Total bobot seluruh soal ujian.
    Mengembalikan:
        float: Nilai akhir 0-100.
    """
    return (poin_pg + poin_esai) / total_bobot * 100 if total_bobot > 0 else 0.0


def tentukan_predikat(nilai_akhir):
    """Menentukan predikat kelulusan dari nilai akhir.

    Parameter:
        nilai_akhir (float): Nilai skala 0-100.
    Mengembalikan:
        str: Predikat ('Sangat Baik', 'Baik', 'Cukup', atau 'Perlu Perbaikan').
    """
    if nilai_akhir >= 85:
        return "Sangat Baik"
    elif nilai_akhir >= 70:
        return "Baik"
    elif nilai_akhir >= 60:
        return "Cukup"
    else:
        return "Perlu Perbaikan"


def muat_jawaban_esai(nama_berkas=BERKAS_JAWABAN_ESAI):
    """Memuat seluruh jawaban esai dari jawaban_esai.csv.

    Parameter:
        nama_berkas (str): Lokasi berkas jawaban_esai.csv.
    Mengembalikan:
        list[dict]: Daftar baris jawaban esai.
    """
    daftar = []
    try:
        with open(nama_berkas, "r", newline="", encoding="utf-8") as berkas:
            for baris in csv.DictReader(berkas):
                daftar.append({
                    "token": baris["token"].strip().upper(),
                    "nim": baris["nim"].strip(),
                    "id_soal": int(baris["id_soal"]),
                    "jawaban": baris["jawaban"],
                    "skor": baris["skor"].strip(),
                    "catatan": baris["catatan"],
                })
    except FileNotFoundError:
        pass
    except (KeyError, ValueError, OSError) as err:
        print(f"Gagal memuat jawaban esai: {err}")
    return daftar


def simpan_semua_jawaban_esai(daftar_esai, nama_berkas=BERKAS_JAWABAN_ESAI):
    """Menulis ulang seluruh berkas jawaban_esai.csv menggunakan modul csv.

    Parameter:
        daftar_esai (list[dict]): Daftar jawaban esai.
        nama_berkas (str): Lokasi berkas tujuan.
    Mengembalikan:
        bool: True bila berhasil.
    """
    kolom = ["token", "nim", "id_soal", "jawaban", "skor", "catatan"]
    try:
        with open(nama_berkas, "w", newline="", encoding="utf-8") as berkas:
            penulis = csv.DictWriter(berkas, fieldnames=kolom)
            penulis.writeheader()
            for item in daftar_esai:
                penulis.writerow(item)
        return True
    except OSError as err:
        print(f"Gagal menyimpan jawaban esai: {err}")
        return False


def simpan_jawaban_esai(token, nim, daftar_jawaban_baru, nama_berkas=BERKAS_JAWABAN_ESAI):
    """Menambahkan jawaban esai baru mahasiswa dengan skor masih kosong.

    Parameter:
        token (str): Token ujian.
        nim (str): NIM mahasiswa.
        daftar_jawaban_baru (list[dict]): Item {id_soal, jawaban}.
        nama_berkas (str): Lokasi berkas CSV.
    """
    semua = muat_jawaban_esai(nama_berkas)
    for item in daftar_jawaban_baru:
        semua.append({
            "token": token.strip().upper(),
            "nim": nim.strip(),
            "id_soal": int(item["id_soal"]),
            "jawaban": item["jawaban"],
            "skor": "",
            "catatan": "",
        })
    simpan_semua_jawaban_esai(semua, nama_berkas)


def muat_rekap_nilai(nama_berkas=BERKAS_REKAP_NILAI):
    """Memuat seluruh baris rekap nilai dari rekap_nilai.csv.

    Parameter:
        nama_berkas (str): Lokasi berkas rekap_nilai.csv.
    Mengembalikan:
        list[dict]: Daftar rekap nilai mahasiswa.
    """
    daftar = []
    try:
        with open(nama_berkas, "r", newline="", encoding="utf-8") as berkas:
            for baris in csv.DictReader(berkas):
                daftar.append({
                    "token": baris["token"].strip().upper(),
                    "nim": baris["nim"].strip(),
                    "nama": baris["nama"].strip(),
                    "poin_pg": baris["poin_pg"].strip(),
                    "poin_esai": baris["poin_esai"].strip(),
                    "total_bobot": baris["total_bobot"].strip(),
                    "nilai_akhir": baris["nilai_akhir"].strip(),
                    "predikat": baris["predikat"].strip(),
                    "status_nilai": baris["status_nilai"].strip().upper(),
                    "waktu_selesai": baris["waktu_selesai"].strip(),
                })
    except FileNotFoundError:
        pass
    except (KeyError, OSError) as err:
        print(f"Gagal memuat rekap nilai: {err}")
    return daftar


def simpan_rekap_nilai(daftar_rekap, nama_berkas=BERKAS_REKAP_NILAI):
    """Menyimpan seluruh daftar rekap nilai ke rekap_nilai.csv (mode 'w').

    Parameter:
        daftar_rekap (list[dict]): Daftar rekap nilai.
        nama_berkas (str): Lokasi berkas tujuan.
    Mengembalikan:
        bool: True bila berhasil.
    """
    kolom = [
        "token", "nim", "nama", "poin_pg", "poin_esai",
        "total_bobot", "nilai_akhir", "predikat", "status_nilai", "waktu_selesai",
    ]
    try:
        with open(nama_berkas, "w", newline="", encoding="utf-8") as berkas:
            penulis = csv.DictWriter(berkas, fieldnames=kolom)
            penulis.writeheader()
            for r in daftar_rekap:
                penulis.writerow(r)
        return True
    except OSError as err:
        print(f"Gagal menyimpan rekap nilai: {err}")
        return False


def perbarui_rekap(token, nim, poin_esai, nilai_akhir, predikat, nama_berkas=BERKAS_REKAP_NILAI):
    """Memperbarui baris rekap nilai untuk (token, nim) menjadi FINAL tanpa menduplikasi baris.

    Parameter:
        token (str): Token ujian.
        nim (str): NIM mahasiswa.
        poin_esai (int | float): Total skor esai.
        nilai_akhir (float): Nilai akhir 0-100.
        predikat (str): Predikat hasil.
        nama_berkas (str): Lokasi berkas rekap_nilai.csv.
    Mengembalikan:
        bool: True bila baris ditemukan dan diperbarui.
    """
    daftar_rekap = muat_rekap_nilai(nama_berkas)
    diubah = False
    for baris in daftar_rekap:
        if baris["token"] == token.strip().upper() and baris["nim"] == nim.strip():
            baris["poin_esai"] = str(poin_esai)
            baris["nilai_akhir"] = f"{nilai_akhir:.2f}"
            baris["predikat"] = predikat
            baris["status_nilai"] = "FINAL"
            diubah = True
            break
    if diubah:
        simpan_rekap_nilai(daftar_rekap, nama_berkas)
    return diubah


def kerjakan_soal(soal, nomor, total):
    """Menampilkan satu soal pilihan ganda dan meminta jawaban A/B/C/D.

    Parameter:
        soal (dict): Data soal PG.
        nomor (int): Nomor urut soal.
        total (int): Total soal dalam sesi.
    Mengembalikan:
        str: Jawaban pilihan ganda ('A', 'B', 'C', atau 'D').
    """
    print(f"\nSoal {nomor}/{total} [PG · Bobot {soal['bobot']}]: {soal['pertanyaan']}")
    for huruf in ("A", "B", "C", "D"):
        print(f"  {huruf}. {soal['opsi'].get(huruf, '')}")
    while True:
        jawab = input("Jawaban (A/B/C/D): ").strip().upper()
        if jawab in ("A", "B", "C", "D"):
            return jawab
        print("Masukkan pilihan A, B, C, atau D.")


def kerjakan_soal_esai(soal, nomor, total):
    """Menampilkan satu soal esai dan meminta jawaban teks yang tidak kosong.

    Parameter:
        soal (dict): Data soal ESAI.
        nomor (int): Nomor urut soal.
        total (int): Total soal dalam sesi.
    Mengembalikan:
        str: Teks jawaban mahasiswa.
    """
    print(f"\nSoal {nomor}/{total} [ESAI · Bobot {soal['bobot']}]: {soal['pertanyaan']}")
    while True:
        jawab = input("Jawaban esai: ").strip()
        if jawab:
            return jawab
        print("Jawaban esai tidak boleh kosong.")


def jalankan_sesi_ujian(nim, nama, ujian, bank_soal):
    """Menjalankan sesi pengerjaan soal PG dan esai untuk mahasiswa yang sudah LUNAS.

    Parameter:
        nim (str): NIM mahasiswa.
        nama (str): Nama mahasiswa.
        ujian (dict): Data ujian aktif dari validasi_token().
        bank_soal (list[dict]): Seluruh bank soal.
    """
    soal_ujian = soal_milik_dosen(bank_soal, ujian["id_dosen"])
    if not soal_ujian:
        print("Dosen belum memiliki soal untuk ujian ini.")
        return

    print(f"\n=== Memulai Ujian: {ujian['nama_ujian']} ({ujian['token']}) ===")
    soal_pg = []
    jawaban_pg = {}
    jawaban_esai_baru = []
    total_bobot = 0

    for indeks, soal in enumerate(soal_ujian, start=1):
        total_bobot += int(soal["bobot"])
        if soal["jenis"] == "PG":
            soal_pg.append(soal)
            jawaban_pg[soal["id_soal"]] = kerjakan_soal(soal, indeks, len(soal_ujian))
        else:
            teks = kerjakan_soal_esai(soal, indeks, len(soal_ujian))
            jawaban_esai_baru.append({"id_soal": soal["id_soal"], "jawaban": teks})

    poin_pg = hitung_poin_pg(soal_pg, jawaban_pg)
    waktu_selesai = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    rekap = muat_rekap_nilai()

    if jawaban_esai_baru:
        simpan_jawaban_esai(ujian["token"], nim, jawaban_esai_baru)
        rekap.append({
            "token": ujian["token"],
            "nim": nim,
            "nama": nama,
            "poin_pg": str(poin_pg),
            "poin_esai": "",
            "total_bobot": str(total_bobot),
            "nilai_akhir": "",
            "predikat": "",
            "status_nilai": "MENUNGGU KOREKSI",
            "waktu_selesai": waktu_selesai,
        })
        simpan_rekap_nilai(rekap)
        print(f"\nUjian selesai! Skor PG sementara: {poin_pg}/{total_bobot}.")
        print("Status: MENUNGGU KOREKSI — Nilai esai sedang dikoreksi dosen.")
    else:
        nilai_akhir = hitung_nilai_akhir(poin_pg, 0, total_bobot)
        predikat = tentukan_predikat(nilai_akhir)
        rekap.append({
            "token": ujian["token"],
            "nim": nim,
            "nama": nama,
            "poin_pg": str(poin_pg),
            "poin_esai": "0",
            "total_bobot": str(total_bobot),
            "nilai_akhir": f"{nilai_akhir:.2f}",
            "predikat": predikat,
            "status_nilai": "FINAL",
            "waktu_selesai": waktu_selesai,
        })
        simpan_rekap_nilai(rekap)
        print(f"\nUjian selesai! Nilai akhir: {nilai_akhir:.2f} ({predikat}) [FINAL].")


def baca_skor_esai(bobot):
    """Meminta dosen memasukkan skor esai bilangan bulat 0 sampai bobot soal.

    Parameter:
        bobot (int): Bobot maksimal soal esai.
    Mengembalikan:
        int: Skor esai yang valid (0 <= skor <= bobot).
    """
    while True:
        teks = input(f"Skor (0-{bobot}): ").strip()
        if teks.isdigit() and 0 <= int(teks) <= bobot:
            return int(teks)
        print(f"Skor harus bilangan bulat dari 0 sampai {bobot}.")


def daftar_esai_belum_dinilai(id_dosen, daftar_ujian, daftar_esai):
    """Mengembalikan jawaban esai yang belum dinilai khusus dari token milik dosen.

    Parameter:
        id_dosen (str): ID dosen yang sedang login.
        daftar_ujian (dict): Dictionary seluruh ujian.
        daftar_esai (list[dict]): Seluruh jawaban esai.
    Mengembalikan:
        list[dict]: Jawaban esai dengan skor kosong milik ujian dosen tersebut.
    """
    token_dosen = {
        t for t, u in daftar_ujian.items() if u["id_dosen"] == id_dosen.strip().upper()
    }
    return [
        e for e in daftar_esai
        if e["token"] in token_dosen and e["skor"] == ""
    ]


def beri_nilai_esai(id_dosen, bank_soal, daftar_ujian):
    """Memandu dosen mengoreksi jawaban esai secara anonim dan memfinalkan rekap.

    Parameter:
        id_dosen (str): ID dosen yang login.
        bank_soal (list[dict]): Daftar seluruh soal.
        daftar_ujian (dict): Dictionary seluruh ujian.
    """
    semua_esai = muat_jawaban_esai()
    belum = daftar_esai_belum_dinilai(id_dosen, daftar_ujian, semua_esai)
    if not belum:
        print("Semua jawaban esai untuk ujian Anda sudah dinilai.")
        return

    peta_soal = {s["id_soal"]: s for s in bank_soal}
    print(f"\nTerdapat {len(belum)} jawaban esai menunggu koreksi (Mode Anonim: identitas disembunyikan).")

    for indeks, item in enumerate(belum, start=1):
        soal = peta_soal.get(item["id_soal"], {"pertanyaan": "-", "bobot": 100})
        bobot = int(soal["bobot"])
        print(f"\n--- Koreksi #{indeks} | Token: {item['token']} | Peserta: Anonim ---")
        print(f"Pertanyaan (Bobot {bobot}): {soal['pertanyaan']}")
        print(f"Jawaban: {item['jawaban']}")
        skor = baca_skor_esai(bobot)
        catatan = input("Catatan dosen (opsional): ").strip()

        item["skor"] = str(skor)
        item["catatan"] = catatan
        simpan_semua_jawaban_esai(semua_esai)

        esai_mahasiswa = [
            e for e in semua_esai
            if e["token"] == item["token"] and e["nim"] == item["nim"]
        ]
        if all(e["skor"] != "" for e in esai_mahasiswa):
            poin_esai = sum(int(e["skor"]) for e in esai_mahasiswa)
            rekap = muat_rekap_nilai()
            for r in rekap:
                if r["token"] == item["token"] and r["nim"] == item["nim"]:
                    poin_pg = int(r["poin_pg"] or 0)
                    total_bobot = int(r["total_bobot"] or 0)
                    nilai_akhir = hitung_nilai_akhir(poin_pg, poin_esai, total_bobot)
                    predikat = tentukan_predikat(nilai_akhir)
                    perbarui_rekap(item["token"], item["nim"], poin_esai, nilai_akhir, predikat)
                    print(f"Semua esai peserta ini selesai dinilai -> Status FINAL ({nilai_akhir:.2f} / {predikat}).")
                    break


def lihat_nilai_mahasiswa(nim):
    """Menampilkan hasil ujian mahasiswa (FINAL atau pesan MENUNGGU KOREKSI).

    Parameter:
        nim (str): NIM mahasiswa.
    """
    rekap = [r for r in muat_rekap_nilai() if r["nim"] == nim]
    if not rekap:
        print("Belum ada riwayat ujian untuk NIM ini.")
        return
    daftar_esai = muat_jawaban_esai()
    for r in rekap:
        print(f"\nToken: {r['token']} | Status: {r['status_nilai']}")
        if r["status_nilai"] != "FINAL":
            print(f"Skor PG sementara: {r['poin_pg']} | Nilai esai sedang dikoreksi dosen.")
        else:
            print(
                f"Poin PG: {r['poin_pg']} | Poin Esai: {r['poin_esai']} | "
                f"Total Bobot: {r['total_bobot']}"
            )
            print(f"Nilai Akhir: {r['nilai_akhir']} | Predikat: {r['predikat']}")
            catatan_list = [
                e for e in daftar_esai
                if e["token"] == r["token"] and e["nim"] == nim and e["catatan"]
            ]
            for c in catatan_list:
                print(f"  Catatan soal #{c['id_soal']}: {c['catatan']}")


def tampilkan_statistik_kelas(id_dosen, daftar_ujian):
    """Menghitung dan menampilkan statistik nilai FINAL dari ujian milik dosen.

    Parameter:
        id_dosen (str): ID dosen yang sedang login.
        daftar_ujian (dict): Dictionary seluruh ujian.
    """
    token_dosen = {t for t, u in daftar_ujian.items() if u["id_dosen"] == id_dosen}
    final_list = [
        r for r in muat_rekap_nilai()
        if r["token"] in token_dosen and r["status_nilai"] == "FINAL"
    ]
    if not final_list:
        print("Belum ada nilai berstatus FINAL untuk ujian Anda.")
        return
    nilai_angka = [float(r["nilai_akhir"]) for r in final_list]
    rata = sum(nilai_angka) / len(nilai_angka)
    print(f"\n=== Statistik Kelas ({len(final_list)} Peserta FINAL) ===")
    print(f"Rata-rata : {rata:.2f}")
    print(f"Tertinggi : {max(nilai_angka):.2f}")
    print(f"Terendah  : {min(nilai_angka):.2f}")
    for r in final_list:
        print(f"- {r['nim']} ({r['nama']}) [{r['token']}]: {r['nilai_akhir']} ({r['predikat']})")


# ============================================================================
# MENU UTAMA & MENU PER PERAN (BAB 6)
# ============================================================================

def menu_mahasiswa():
    """Menjalankan menu layanan mahasiswa: konfirmasi bayar, mulai ujian, lihat nilai."""
    pilihan = ""
    while pilihan != "4":
        print("\n=== Menu Mahasiswa ===")
        print("1. Konfirmasi pembayaran")
        print("2. Mulai ujian")
        print("3. Lihat nilai")
        print("4. Kembali")
        pilihan = input("Pilih menu: ").strip()
        if pilihan == "1":
            data_bayar = muat_pembayaran()
            konfirmasi_pembayaran(data_bayar)
        elif pilihan == "2":
            nim = input("Masukkan NIM (10 digit): ").strip()
            if not (nim.isdigit() and len(nim) == 10):
                print("NIM harus tepat 10 digit angka.")
                continue
            data_bayar = muat_pembayaran()
            boleh, pesan = cek_izin_ujian(nim, data_bayar)
            print(pesan)
            if not boleh:
                continue
            daftar_ujian = muat_ujian()
            rekap = muat_rekap_nilai()
            ujian = validasi_token(daftar_ujian, nim=nim, rekap_nilai=rekap)
            if ujian:
                bank_soal = muat_bank_soal()
                jalankan_sesi_ujian(nim, data_bayar[nim]["nama"], ujian, bank_soal)
        elif pilihan == "3":
            nim = input("Masukkan NIM (10 digit): ").strip()
            lihat_nilai_mahasiswa(nim)
        elif pilihan != "4":
            print("Pilihan tidak valid.")


def menu_dosen():
    """Menjalankan menu dosen setelah login: kelola soal, token, koreksi esai, statistik."""
    daftar_dosen = muat_akun_dosen()
    id_dosen = login_dosen(daftar_dosen)
    if not id_dosen:
        return
    nama_dosen = daftar_dosen[id_dosen]["nama"]
    bank_soal = muat_bank_soal()
    daftar_ujian = muat_ujian()

    pilihan = ""
    while pilihan != "9":
        print(f"\n=== Menu Dosen ({nama_dosen}) ===")
        print("1. Tambah soal")
        print("2. Lihat soal saya")
        print("3. Ubah soal")
        print("4. Hapus soal")
        print("5. Buat token ujian")
        print("6. Aktifkan/nonaktifkan ujian")
        print("7. Koreksi jawaban esai")
        print("8. Statistik kelas")
        print("9. Simpan dan keluar")
        pilihan = input("Pilih menu: ").strip()
        if pilihan == "1":
            tambah_soal(bank_soal, id_dosen)
        elif pilihan == "2":
            tampilkan_semua_soal(bank_soal, id_dosen)
        elif pilihan == "3":
            ubah_soal(bank_soal, id_dosen)
        elif pilihan == "4":
            hapus_soal(bank_soal, id_dosen)
        elif pilihan == "5":
            buat_token_ujian(daftar_ujian, id_dosen)
        elif pilihan == "6":
            ubah_status_ujian(daftar_ujian, id_dosen)
        elif pilihan == "7":
            beri_nilai_esai(id_dosen, bank_soal, daftar_ujian)
        elif pilihan == "8":
            tampilkan_statistik_kelas(id_dosen, daftar_ujian)
        elif pilihan == "9":
            simpan_bank_soal(bank_soal)
            simpan_ujian(daftar_ujian)
            print("Semua perubahan disimpan.")
        else:
            print("Pilihan tidak valid.")


def menu_admin():
    """Menjalankan menu admin keuangan setelah login: daftar peserta & verifikasi bayar."""
    daftar_admin = muat_akun_admin()
    if daftar_admin:
        if not login_admin(daftar_admin):
            return
    pilihan = ""
    while pilihan != "4":
        print("\n=== Menu Admin Keuangan ===")
        print("1. Daftarkan peserta")
        print("2. Lihat data pembayaran")
        print("3. Verifikasi pembayaran")
        print("4. Kembali")
        pilihan = input("Pilih menu: ").strip()
        data_bayar = muat_pembayaran()
        if pilihan == "1":
            daftarkan_peserta(data_bayar)
        elif pilihan == "2":
            tampilkan_data_pembayaran(data_bayar)
        elif pilihan == "3":
            verifikasi_pembayaran(data_bayar)
        elif pilihan != "4":
            print("Pilihan tidak valid.")


def menu_utama():
    """Menu utama CBT-AI di konsol untuk memilih peran pengguna."""
    pilihan = ""
    while pilihan != "4":
        print("\n=== CBT-AI ===")
        print("1. Mahasiswa")
        print("2. Dosen")
        print("3. Admin Keuangan")
        print("4. Keluar")
        pilihan = input("Pilih peran: ").strip()
        if pilihan == "1":
            menu_mahasiswa()
        elif pilihan == "2":
            menu_dosen()
        elif pilihan == "3":
            menu_admin()
        elif pilihan != "4":
            print("Pilihan tidak valid.")


# ============================================================================
# SERVER WEB LOKAL UNTUK ANTARMUKA iOS WEB (OPSIONAL: python cbt_ai.py --web)
# ============================================================================

def _muat_tabel_generik(nama_berkas, kolom):
    hasil = []
    try:
        with open(nama_berkas, "r", newline="", encoding="utf-8") as berkas:
            for baris in csv.DictReader(berkas):
                hasil.append({k: str(baris.get(k, "") or "").strip() for k in kolom})
    except FileNotFoundError:
        pass
    except OSError as err:
        print(f"Gagal membaca {nama_berkas}: {err}")
    return hasil


def _simpan_tabel_generik(nama_berkas, kolom, daftar):
    try:
        with open(nama_berkas, "w", newline="", encoding="utf-8") as berkas:
            penulis = csv.DictWriter(berkas, fieldnames=kolom)
            penulis.writeheader()
            for baris in daftar:
                penulis.writerow({k: baris.get(k, "") for k in kolom})
        return True
    except OSError as err:
        print(f"Gagal menyimpan {nama_berkas}: {err}")
        return False


KOLOM_PENGAWAS = ["id_pengawas", "nama", "pin"]
KOLOM_SESI = [
    "token", "nim", "nama", "status", "terjawab", "total_soal",
    "sisa_detik", "pelanggaran", "max_pelanggaran", "waktu_mulai", "waktu_update",
]
KOLOM_PELANGGARAN = [
    "id_log", "waktu", "token", "nim", "nama", "jenis",
    "pelanggaran_ke", "batas", "tindakan",
]
KOLOM_DETAIL_PG = ["token", "nim", "id_soal", "jawaban", "kunci", "benar"]


def _muat_semua_state():
    """Menggabungkan seluruh data CSV menjadi satu objek JSON untuk frontend."""
    pengawas = _muat_tabel_generik(BERKAS_AKUN_PENGAWAS, KOLOM_PENGAWAS)
    if not pengawas:
        pengawas = [{"id_pengawas": "P01", "nama": "Pengawas Ruang", "pin": "1357"}]
    return {
        "akun_dosen": list(muat_akun_dosen().values()),
        "akun_admin": list(muat_akun_admin().values()),
        "akun_pengawas": pengawas,
        "bank_soal": muat_bank_soal(),
        "ujian": list(muat_ujian().values()),
        "pembayaran": list(muat_pembayaran().values()),
        "jawaban_esai": muat_jawaban_esai(),
        "rekap_nilai": muat_rekap_nilai(),
        "sesi_ujian": _muat_tabel_generik(BERKAS_SESI_UJIAN, KOLOM_SESI),
        "log_pelanggaran": _muat_tabel_generik(BERKAS_LOG_PELANGGARAN, KOLOM_PELANGGARAN),
        "detail_jawaban_pg": _muat_tabel_generik(BERKAS_DETAIL_PG, KOLOM_DETAIL_PG),
    }


def _simpan_semua_state(payload):
    """Menyimpan state JSON dari frontend kembali ke seluruh berkas CSV."""
    with _DATA_LOCK:
        if "akun_pengawas" in payload:
            _simpan_tabel_generik(BERKAS_AKUN_PENGAWAS, KOLOM_PENGAWAS, payload["akun_pengawas"])
        if "bank_soal" in payload:
            simpan_bank_soal(payload["bank_soal"])
        if "ujian" in payload:
            peta_ujian = {u["token"].strip().upper(): u for u in payload["ujian"]}
            simpan_ujian(peta_ujian)
        if "pembayaran" in payload:
            bayar_src = payload["pembayaran"]
            if isinstance(bayar_src, dict):
                simpan_pembayaran(bayar_src)
            else:
                peta_bayar = {b["nim"].strip(): b for b in bayar_src}
                simpan_pembayaran(peta_bayar)
        if "jawaban_esai" in payload:
            simpan_semua_jawaban_esai(payload["jawaban_esai"])
        if "rekap_nilai" in payload:
            simpan_rekap_nilai(payload["rekap_nilai"])
        if "sesi_ujian" in payload:
            _simpan_tabel_generik(BERKAS_SESI_UJIAN, KOLOM_SESI, payload["sesi_ujian"])
        if "log_pelanggaran" in payload:
            _simpan_tabel_generik(BERKAS_LOG_PELANGGARAN, KOLOM_PELANGGARAN, payload["log_pelanggaran"])
        if "detail_jawaban_pg" in payload:
            _simpan_tabel_generik(BERKAS_DETAIL_PG, KOLOM_DETAIL_PG, payload["detail_jawaban_pg"])


def _get_ai_provider():
    """Mengecek apakah API key AI tersedia di environment server (tanpa pernah membocorkan key)."""
    if os.environ.get("GEMINI_API_KEY", "").strip():
        return "gemini"
    if os.environ.get("OPENAI_API_KEY", "").strip():
        return "openai"
    return None


def _ekstrak_json_dari_teks(teks):
    """Mengekstrak objek JSON pertama dari keluaran model AI."""
    try:
        return json.loads(teks)
    except Exception:
        pass
    match = re.search(r"\{[\s\S]*\}", teks or "")
    if match:
        try:
            return json.loads(match.group(0))
        except Exception:
            pass
    return None


def _minta_saran_nilai_ai(pertanyaan, kunci_jawaban, jawaban_mahasiswa, bobot_maks):
    """Meminta saran skor esai secara anonim menggunakan API key yang disimpan di server."""
    provider = _get_ai_provider()
    if not provider:
        return (
            503,
            {
                "ok": False,
                "error": (
                    "API key AI belum diset di server. Set environment variable "
                    "GEMINI_API_KEY atau OPENAI_API_KEY (atau tulis di file .env) "
                    "lalu jalankan ulang: python cbt_ai.py --web"
                ),
            },
        )

    bobot_maks = max(1, min(100, int(bobot_maks or 10)))
    # Prompt HANYA berisi data anonim — tidak pernah menyertakan nama/NIM peserta
    prompt = (
        "Anda adalah asisten penilai esai objektif untuk dosen.\n"
        f"Pertanyaan: {pertanyaan}\n"
        f"Kunci jawaban / rubrik dosen: {kunci_jawaban or '(Tidak disediakan, nilai berdasarkan ketepatan konsep)'}\n"
        f"Jawaban mahasiswa (anonim): {jawaban_mahasiswa}\n"
        f"Rentang skor: bilangan bulat 0 sampai {bobot_maks}.\n"
        "Berikan HANYA JSON valid tanpa markdown dengan format:\n"
        f'{{"suggested_score": <integer 0-{bobot_maks}>, "reasoning": "<alasan singkat 1-2 kalimat dalam Bahasa Indonesia>"}}'
    )

    try:
        if provider == "gemini":
            api_key = os.environ["GEMINI_API_KEY"].strip()
            url = (
                "https://generativelanguage.googleapis.com/v1beta/models/"
                f"gemini-2.0-flash:generateContent?key={api_key}"
            )
            body = json.dumps({
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
            }).encode("utf-8")
            req = urllib.request.Request(
                url,
                data=body,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=25) as resp:
                raw = json.loads(resp.read().decode("utf-8"))
            teks = (
                raw.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
        else:
            api_key = os.environ["OPENAI_API_KEY"].strip()
            url = "https://api.openai.com/v1/chat/completions"
            body = json.dumps({
                "model": "gpt-4o-mini",
                "temperature": 0.2,
                "response_format": {"type": "json_object"},
                "messages": [{"role": "user", "content": prompt}],
            }).encode("utf-8")
            req = urllib.request.Request(
                url,
                data=body,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=25) as resp:
                raw = json.loads(resp.read().decode("utf-8"))
            teks = raw.get("choices", [{}])[0].get("message", {}).get("content", "")

        hasil = _ekstrak_json_dari_teks(teks)
        if not hasil or "suggested_score" not in hasil:
            return 502, {"ok": False, "error": "Respons AI tidak berformat JSON yang valid."}

        skor_val = int(round(float(hasil["suggested_score"])))
        skor_val = max(0, min(bobot_maks, skor_val))
        alasan = str(hasil.get("reasoning", "")).strip() or "Berdasarkan kecocokan dengan kunci jawaban."
        return 200, {
            "ok": True,
            "suggested_score": skor_val,
            "reasoning": alasan,
            "provider": provider,
            "anonymous": True,
        }
    except urllib.error.HTTPError as err:
        return 502, {"ok": False, "error": f"Layanan AI mengembalikan status HTTP {err.code}."}
    except Exception as err:
        return 502, {"ok": False, "error": f"Gagal menghubungi layanan AI: {err}"}


class CBTWebHandler(SimpleHTTPRequestHandler):
    """Handler HTTP untuk menyajikan UI Web iOS, sinkronisasi CSV, Pengawas real-time & AI server."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def _kirim_json(self, status_code, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _baca_json(self):
        panjang = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(panjang).decode("utf-8") if panjang > 0 else "{}"
        return json.loads(raw)

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            provider = _get_ai_provider()
            self._kirim_json(200, {
                "ok": True,
                "server": "cbt_ai.py",
                "ai_configured": bool(provider),
                "ai_provider": provider,
            })
            return
        if parsed.path == "/api/state":
            with _DATA_LOCK:
                self._kirim_json(200, {"ok": True, "data": _muat_semua_state()})
            return
        if parsed.path == "/api/proctor":
            with _DATA_LOCK:
                self._kirim_json(200, {
                    "ok": True,
                    "sesi_ujian": _muat_tabel_generik(BERKAS_SESI_UJIAN, KOLOM_SESI),
                    "log_pelanggaran": _muat_tabel_generik(BERKAS_LOG_PELANGGARAN, KOLOM_PELANGGARAN),
                })
            return
        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/state":
            try:
                payload = self._baca_json()
                _simpan_semua_state(payload)
                self._kirim_json(200, {"ok": True})
            except Exception as err:
                self._kirim_json(400, {"ok": False, "error": str(err)})
            return
        if parsed.path == "/api/proctor":
            try:
                payload = self._baca_json()
                with _DATA_LOCK:
                    sesi = _muat_tabel_generik(BERKAS_SESI_UJIAN, KOLOM_SESI)
                    logs = _muat_tabel_generik(BERKAS_LOG_PELANGGARAN, KOLOM_PELANGGARAN)
                    if isinstance(payload.get("session"), dict):
                        s = payload["session"]
                        tok = str(s.get("token", "")).strip().upper()
                        nim = str(s.get("nim", "")).strip()
                        sesi = [x for x in sesi if not (x.get("token") == tok and x.get("nim") == nim)]
                        sesi.insert(0, {k: str(s.get(k, "")) for k in KOLOM_SESI})
                        _simpan_tabel_generik(BERKAS_SESI_UJIAN, KOLOM_SESI, sesi[:200])
                    if isinstance(payload.get("violation"), dict):
                        v = payload["violation"]
                        logs.insert(0, {k: str(v.get(k, "")) for k in KOLOM_PELANGGARAN})
                        _simpan_tabel_generik(BERKAS_LOG_PELANGGARAN, KOLOM_PELANGGARAN, logs[:500])
                self._kirim_json(200, {"ok": True})
            except Exception as err:
                self._kirim_json(400, {"ok": False, "error": str(err)})
            return
        if parsed.path == "/api/ai/suggest-essay":
            try:
                payload = self._baca_json()
                # Privasi ketat: hanya ambil pertanyaan, kunci/rubrik, jawaban teks, dan bobot.
                # Nama/NIM/identitas peserta sengaja diabaikan.
                pertanyaan = str(payload.get("pertanyaan", "")).strip()
                kunci = str(payload.get("kunci_jawaban", "")).strip()
                jawaban = str(payload.get("jawaban_mahasiswa", "")).strip()
                bobot = payload.get("bobot_maks", 10)
                if not pertanyaan or not jawaban:
                    self._kirim_json(400, {"ok": False, "error": "Pertanyaan dan jawaban esai wajib diisi."})
                    return
                code, resp = _minta_saran_nilai_ai(pertanyaan, kunci, jawaban, bobot)
                self._kirim_json(code, resp)
            except Exception as err:
                self._kirim_json(400, {"ok": False, "error": str(err)})
            return
        self._kirim_json(404, {"ok": False, "error": "Endpoint tidak ditemukan"})


def jalankan_server_web(port=8000):
    """Menjalankan server web lokal dan membuka antarmuka CBT-AI iOS di browser."""
    _muat_env_lokal()
    server = ThreadingHTTPServer(("127.0.0.1", port), CBTWebHandler)
    url = f"http://127.0.0.1:{port}"
    provider = _get_ai_provider()
    print(f"Server CBT-AI Web (iOS UI) berjalan di {url}")
    print(f"Status Saran AI Server: {'AKTIF (' + provider + ')' if provider else 'BELUM DISET (GEMINI_API_KEY / OPENAI_API_KEY)'}")
    print("Semua perubahan otomatis tersimpan ke berkas CSV. Tekan Ctrl+C untuk berhenti.")
    try:
        webbrowser.open(url)
    except Exception:
        pass
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer dihentikan.")
        server.server_close()


if __name__ == "__main__":
    if "--web" in sys.argv:
        jalankan_server_web()
    else:
        menu_utama()
