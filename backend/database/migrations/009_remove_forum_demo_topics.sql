-- Hapus topik contoh bawaan database; topik yang dibuat akun pengunjung tetap aman.
DELETE FROM forum_post
WHERE pengunjung_id IS NULL
  AND (
    (username = 'Rina Dewi' AND judul = 'Request: "Sejarah Malang Tempo Doeloe"')
    OR (username = 'Budi_Kolektor' AND judul = 'Jual komik Tintin edisi 1970')
    OR (username = 'Anonim88' AND judul = 'Promo judi online!!')
    OR (username = 'Sari Mahasiswi' AND judul = 'Cari Kitab Fiqih untuk skripsi')
    OR (username = 'Dewi_Lestari' AND judul = 'Cari buku Fisika kelas XI')
    OR (username = 'Agus_Pelajar' AND judul = 'Novel Ronggeng Dukuh Paruk')
    OR (username = 'Promo_Murah' AND judul = 'Diskon besar judi bola')
    OR (username = 'Hendra_K' AND judul = 'Komik Wiro Sableng lengkap')
    OR (username = 'Lia_Mahasiswi' AND judul = 'Buku Statistika Dasar')
    OR (username = 'Anon_Cuan' AND judul = 'Klik link ini')
    OR (username = 'Pak_Haryo' AND judul = 'Majalah Intisari 1990-an')
    OR (username = 'Rizky_Pustaka' AND judul = 'Kritik harga kios tertentu')
    OR (username = 'Nanda_S' AND judul = 'Cari kamus Arab-Indonesia')
    OR (username = 'Bot_Iklan' AND judul = 'Jual followers murah')
    OR (username = 'Maya_Reader' AND judul = 'Buku Tere Liye bekas')
    OR (username = 'Bima_Antik' AND judul = 'Peta Malang tahun 1930')
  );
