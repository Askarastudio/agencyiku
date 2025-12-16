# Requirements Document

## Introduction

Sistem Manajemen Agency TikTok adalah aplikasi web full-stack untuk mengelola operasional PT yang bergerak di bidang live TikTok media agency. Sistem ini mencakup manajemen HRM, keuangan, operasional talent, dan pelaporan untuk mendukung bisnis agency yang mengelola talent individual dan grup dalam platform TikTok live streaming.

## Glossary

- **System**: Sistem Manajemen Agency TikTok
- **Talent**: Individu yang melakukan live streaming di TikTok dan tergabung dalam agency
- **Group_Talent**: Kumpulan talent yang bekerja sebagai tim dalam satu grup
- **Diamond_Gift**: Hadiah virtual dari penonton TikTok yang dapat dikonversi menjadi pendapatan
- **Affiliate_Product**: Produk yang dipromosikan talent dengan sistem komisi
- **SHU**: Sisa Hasil Usaha yang dibagikan kepada talent secara bulanan/tahunan
- **Admin**: Pengguna sistem yang memiliki akses untuk mengelola data agency

## Requirements

### Requirement 1

**User Story:** Sebagai admin agency, saya ingin mengelola data talent individual dan grup, sehingga saya dapat mengorganisir dan memantau performa semua talent yang tergabung dalam agency.

#### Acceptance Criteria

1. WHEN admin menambahkan talent baru, THE System SHALL menyimpan data talent dengan informasi lengkap termasuk nama, kontak, tipe (individual/grup), dan status aktif
2. WHEN admin membuat grup talent, THE System SHALL memungkinkan pengelompokan beberapa talent individual ke dalam satu grup
3. WHEN admin mengubah data talent, THE System SHALL memperbarui informasi dan mencatat waktu perubahan
4. WHEN admin menghapus talent, THE System SHALL mengarsipkan data talent tanpa menghilangkan riwayat transaksi terkait
5. THE System SHALL menampilkan daftar semua talent dengan filter berdasarkan tipe dan status

### Requirement 2

**User Story:** Sebagai admin agency, saya ingin mencatat dan mengelola absensi talent, sehingga saya dapat memantau kehadiran dan kedisiplinan talent dalam menjalankan jadwal live streaming.

#### Acceptance Criteria

1. WHEN talent melakukan check-in, THE System SHALL mencatat waktu masuk dengan timestamp yang akurat
2. WHEN talent melakukan check-out, THE System SHALL mencatat waktu keluar dan menghitung total jam kerja
3. WHEN admin melihat laporan absensi, THE System SHALL menampilkan data kehadiran talent dalam periode tertentu
4. THE System SHALL menghitung total jam kerja bulanan untuk setiap talent
5. WHEN talent tidak hadir, THE System SHALL memungkinkan admin mencatat alasan ketidakhadiran

### Requirement 3

**User Story:** Sebagai admin agency, saya ingin mengelola kontrak elektronik dengan talent, sehingga saya dapat memiliki dokumentasi legal yang jelas mengenai kesepakatan kerja sama.

#### Acceptance Criteria

1. WHEN admin membuat kontrak baru, THE System SHALL menyimpan detail kontrak termasuk durasi, komisi, dan ketentuan khusus
2. WHEN kontrak dibuat, THE System SHALL menghasilkan nomor kontrak unik secara otomatis
3. WHEN kontrak akan berakhir, THE System SHALL memberikan notifikasi 30 hari sebelum tanggal berakhir
4. THE System SHALL menyimpan status kontrak (aktif, berakhir, diperpanjang, dibatalkan)
5. WHEN admin mencari kontrak, THE System SHALL menyediakan pencarian berdasarkan nama talent atau nomor kontrak

### Requirement 4

**User Story:** Sebagai admin keuangan, saya ingin mengelola kas besar dan kas kecil agency, sehingga saya dapat memantau arus kas dan melakukan pengendalian keuangan yang baik.

#### Acceptance Criteria

1. WHEN transaksi kas dilakukan, THE System SHALL mencatat jenis kas (besar/kecil), jumlah, dan keterangan transaksi
2. WHEN pengeluaran kas kecil melebihi batas yang ditentukan, THE System SHALL memerlukan persetujuan khusus
3. THE System SHALL menghitung saldo real-time untuk kas besar dan kas kecil secara terpisah
4. WHEN admin melihat laporan kas, THE System SHALL menampilkan mutasi kas dalam periode tertentu
5. THE System SHALL mencatat setiap transaksi dengan timestamp dan user yang melakukan transaksi

### Requirement 5

**User Story:** Sebagai admin keuangan, saya ingin mengelola saldo bank PT, sehingga saya dapat memantau posisi keuangan perusahaan dan melakukan rekonsiliasi bank.

#### Acceptance Criteria

1. WHEN transaksi bank dilakukan, THE System SHALL mencatat detail transaksi termasuk nomor referensi dan bank tujuan
2. THE System SHALL menghitung saldo bank real-time berdasarkan transaksi masuk dan keluar
3. WHEN admin melakukan rekonsiliasi, THE System SHALL menyediakan laporan transaksi yang belum direkonsiliasi
4. THE System SHALL mendukung multiple akun bank dengan pengelolaan saldo terpisah
5. WHEN transfer antar bank dilakukan, THE System SHALL mencatat sebagai transaksi keluar di bank asal dan masuk di bank tujuan

### Requirement 6

**User Story:** Sebagai admin operasional, saya ingin mengelola jadwal dan event talent, sehingga saya dapat mengoptimalkan waktu live streaming dan koordinasi kegiatan agency.

#### Acceptance Criteria

1. WHEN admin membuat jadwal live, THE System SHALL menyimpan informasi waktu, durasi, dan talent yang bertugas
2. WHEN jadwal bentrok dengan jadwal lain, THE System SHALL memberikan peringatan konflik jadwal
3. WHEN event khusus dibuat, THE System SHALL memungkinkan assignment multiple talent dan pencatatan target khusus
4. THE System SHALL menampilkan kalender jadwal dengan view harian, mingguan, dan bulanan
5. WHEN jadwal diubah, THE System SHALL mencatat riwayat perubahan dan memberikan notifikasi kepada talent terkait

### Requirement 7

**User Story:** Sebagai admin payroll, saya ingin menghitung dan mengelola gaji talent, sehingga saya dapat memastikan pembayaran yang akurat berdasarkan performa dan kesepakatan kontrak.

#### Acceptance Criteria

1. WHEN periode payroll berakhir, THE System SHALL menghitung gaji berdasarkan jam kerja, komisi, dan bonus performa
2. THE System SHALL menerapkan potongan pajak dan BPJS sesuai dengan ketentuan yang berlaku
3. WHEN gaji diproses, THE System SHALL menghasilkan slip gaji digital untuk setiap talent
4. THE System SHALL mencatat riwayat pembayaran gaji dengan status (pending, dibayar, gagal)
5. WHEN ada adjustment gaji, THE System SHALL memungkinkan admin menambahkan atau mengurangi komponen gaji dengan keterangan

### Requirement 8

**User Story:** Sebagai admin keuangan, saya ingin mengelola SHU (Sisa Hasil Usaha) bulanan dan tahunan, sehingga saya dapat mendistribusikan keuntungan agency kepada talent sesuai dengan kontribusi mereka.

#### Acceptance Criteria

1. WHEN periode SHU berakhir, THE System SHALL menghitung total keuntungan agency yang dapat dibagikan
2. THE System SHALL menghitung porsi SHU setiap talent berdasarkan performa dan kontribusi
3. WHEN SHU didistribusikan, THE System SHALL mencatat pembagian dengan detail perhitungan untuk setiap talent
4. THE System SHALL menyediakan laporan SHU dengan breakdown perhitungan yang transparan
5. WHEN admin melihat proyeksi SHU, THE System SHALL menampilkan estimasi berdasarkan performa periode berjalan

### Requirement 9

**User Story:** Sebagai admin keuangan, saya ingin mencatat pemasukan dari diamond gift penonton per talent, sehingga saya dapat melacak pendapatan dari setiap talent dan menghitung komisi yang tepat.

#### Acceptance Criteria

1. WHEN diamond gift diterima, THE System SHALL mencatat jumlah diamond, nilai rupiah, dan talent penerima
2. THE System SHALL menghitung komisi talent berdasarkan persentase yang ditetapkan dalam kontrak
3. WHEN data diamond diinput, THE System SHALL memvalidasi format dan kelengkapan data transaksi
4. THE System SHALL mengkonversi nilai diamond ke rupiah berdasarkan rate yang berlaku
5. WHEN admin melihat laporan diamond, THE System SHALL menampilkan total diamond dan pendapatan per talent dalam periode tertentu

### Requirement 10

**User Story:** Sebagai admin marketing, saya ingin mencatat pemasukan dari affiliate produk, sehingga saya dapat melacak pendapatan dari penjualan produk yang dipromosikan talent.

#### Acceptance Criteria

1. WHEN penjualan affiliate terjadi, THE System SHALL mencatat produk, jumlah penjualan, komisi, dan talent promotor
2. THE System SHALL menghitung total komisi affiliate untuk setiap talent berdasarkan penjualan yang berhasil
3. WHEN produk affiliate baru ditambahkan, THE System SHALL menyimpan informasi produk dan rate komisi
4. THE System SHALL melacak conversion rate dari setiap talent untuk produk affiliate tertentu
5. WHEN laporan affiliate digenerate, THE System SHALL menampilkan performa penjualan per produk dan per talent

### Requirement 11

**User Story:** Sebagai manager agency, saya ingin melihat grafik talent terbaik bulanan, sehingga saya dapat mengidentifikasi talent dengan performa tertinggi dan memberikan reward yang sesuai.

#### Acceptance Criteria

1. WHEN admin mengakses dashboard, THE System SHALL menampilkan grafik ranking talent berdasarkan total pendapatan bulanan
2. THE System SHALL menghitung skor performa berdasarkan kombinasi diamond gift, affiliate sales, dan jam live streaming
3. WHEN periode evaluasi berakhir, THE System SHALL menghasilkan laporan talent terbaik dengan detail pencapaian
4. THE System SHALL menyediakan filter grafik berdasarkan periode waktu dan kategori performa
5. WHEN data performa diupdate, THE System SHALL memperbarui ranking secara real-time

### Requirement 12

**User Story:** Sebagai manager agency, saya ingin melihat grafik grup talent terbaik bulanan, sehingga saya dapat mengevaluasi performa tim dan mengoptimalkan strategi grup.

#### Acceptance Criteria

1. WHEN admin mengakses dashboard grup, THE System SHALL menampilkan grafik ranking grup berdasarkan total pendapatan gabungan
2. THE System SHALL menghitung performa grup berdasarkan kontribusi semua anggota dalam grup tersebut
3. WHEN evaluasi grup dilakukan, THE System SHALL menampilkan breakdown kontribusi setiap anggota dalam grup
4. THE System SHALL menyediakan perbandingan performa antar grup dalam periode yang sama
5. WHEN grup direstrukturisasi, THE System SHALL memperbarui perhitungan performa berdasarkan komposisi anggota terbaru

### Requirement 13

**User Story:** Sebagai admin sistem, saya ingin mengelola otentikasi dan otorisasi pengguna, sehingga saya dapat memastikan keamanan data dan akses yang tepat untuk setiap role pengguna.

#### Acceptance Criteria

1. WHEN pengguna login, THE System SHALL memvalidasi kredensial dan menghasilkan JWT token untuk sesi
2. THE System SHALL menerapkan role-based access control untuk membatasi akses fitur berdasarkan role pengguna
3. WHEN token expired, THE System SHALL meminta pengguna untuk login ulang
4. THE System SHALL mencatat semua aktivitas login dan logout dengan timestamp dan IP address
5. WHEN password diubah, THE System SHALL mengenkripsi password baru dan menginvalidasi semua sesi aktif