# DOKUMENTASI TEKNIS & ALUR LOGIKA (LOGIC FLOW)
## MODUL 5 — NATIVE DEVICE ACCESS PADA APLIKASI PARKIN (SMART CAMPUS PARKING UMM)

**Aplikasi:** PARKIN — Smart Campus Parking Universitas Muhammadiyah Malang (UMM)  
**Framework:** React Native + Expo SDK 58 + Expo Router (TypeScript)  
**Topik:** Integrasi Native Device Access (`expo-location`, `expo-camera`, `expo-document-picker`, `expo-local-authentication`)  

---

## BAB 1 — PENDAHULUAN & ARSITEKTUR SISTEM

### 1.1 Latar Belakang Integrasi
PARKIN adalah aplikasi manajemen parkir kampus untuk civitas akademika Universitas Muhammadiyah Malang (UMM). Pada pengembangan Modul 5 (*Native Device Access*), aplikasi diperluas agar tidak hanya mengandalkan input teks manual dan database cloud (Supabase), tetapi juga berinteraksi langsung dengan sensor dan sistem operasi perangkat mobile melalui API native Expo.

### 1.2 Daftar Library Native Device Access
| No | Library Expo | Kategori Modul | Fungsi di Aplikasi PARKIN | Custom Hook | Komponen / Layar Terkait |
|---|---|---|---|---|---|
| 1 | `expo-location` | Wajib Modul 5 | Validasi koordinat GPS radius 1,5 km dari Kampus III UMM sebelum Check-In aktif | `hooks/useCampusLocation.ts` | `components/CampusLocationCard.tsx`, `app/(tabs)/checkin.tsx` |
| 2 | `expo-camera` | Wajib Modul 5 | Memotret pilar/area parkir kendaraan sebagai pengingat visual | `hooks/useParkingCamera.ts` | `components/ParkingCameraCard.tsx`, `app/(tabs)/checkin.tsx` |
| 3 | `expo-document-picker` | Wajib Modul 5 | Memilih berkas STNK (PDF/gambar) untuk pendaftaran langganan parkir bulanan | `hooks/useMemberDocumentPicker.ts` | `app/(tabs)/member.tsx`, `app/(tabs)/_layout.tsx` |
| 4 | `expo-local-authentication` | Library Tambahan | Verifikasi sidik jari (dengan fallback PIN perangkat) sebelum membuka barcode tiket keluar | `hooks/useBiometricTicketAuth.ts` | `components/BiometricTicketModal.tsx`, `app/modal/ticket.tsx` |

### 1.3 Prinsip Pemisahan Logika & Antarmuka (*Separation of Concerns*)
Seluruh akses perangkat keras diisolasi ke dalam folder `hooks/` sebagai *Custom React Hooks*, terpisah dari lapisan tampilan di `components/` dan `app/`:
1. **Lapisan Hook (`hooks/*.ts`):** Menangani permintaan izin (*permissions*), pemanggilan API native asinkron, kalkulasi bisnis (misal rumus Haversine dan validasi ukuran berkas), blok `try/catch/finally`, serta manajemen state React (`useState`, `useRef`, `useEffect`).
2. **Lapisan UI (`components/*.tsx`, `app/**/*.tsx`):** Hanya membaca state dan memanggil callback dari hook, menggunakan gaya desain **Claymorphism** ringan dengan palet kampus (`#F3F1EC` kanvas, `#1B4D3E` hijau pinus, `#C98A1C` aksen marka parkir, tanpa efek glow berlebihan).

### 1.4 Konfigurasi Native Permission (`app.json`)
Setiap library yang membutuhkan izin sistem operasi didaftarkan pada array `expo.plugins` di `app.json`:
- `expo-location`: deklarasi `locationWhenInUsePermission` untuk izin GPS saat aplikasi aktif.
- `expo-camera`: deklarasi `cameraPermission` untuk izin kamera belakang/depan.
- `expo-local-authentication`: deklarasi `faceIDPermission` untuk sensor biometrik iOS/Android.

---

## BAB 2 — ALUR LOGIKA FITUR 1: VALIDASI LOKASI PARKIR (`expo-location`)

### 2.1 Tujuan Fitur
Mencegah mahasiswa melakukan Check-In fiktif dari luar kampus dengan memvalidasi koordinat GPS perangkat terhadap titik pusat **Kampus III UMM** (`latitude: -7.9211`, `longitude: 112.5992`) dalam radius maksimal **1.500 meter (1,5 km)**.

### 2.2 Struktur File & State
- **Hook:** `hooks/useCampusLocation.ts`
- **UI Card:** `components/CampusLocationCard.tsx`
- **Integrasi Gate Check-In:** `app/(tabs)/checkin.tsx`

| Nama State | Tipe Data | Nilai Awal | Peran dalam Alur Logika |
|---|---|---|---|
| `location` | `Location.LocationObject \| null` | `null` | Menyimpan objek koordinat GPS (`coords.latitude`, `coords.longitude`, `coords.accuracy`) |
| `distanceMeters` | `number \| null` | `null` | Menyimpan jarak hasil perhitungan Haversine dari posisi pengguna ke Kampus III UMM |
| `isWithinCampus` | `boolean` | `false` | Penentu utama apakah tombol **Terbitkan Tiket Masuk** dibuka atau dikunci |
| `isSimulated` | `boolean` | `false` | Penanda apakah koordinat berasal dari mode simulasi demo |
| `permissionStatus` | `Location.PermissionStatus \| 'undetermined'` | `'undetermined'` | Status izin GPS terakhir dari sistem operasi |
| `isLoading` | `boolean` | `false` | Indikator proses asinkron GPS sedang berlangsung (`ActivityIndicator`) |
| `error` | `string \| null` | `null` | Menyimpan pesan kegagalan izin, GPS mati, atau posisi di luar radius kampus |

### 2.3 Diagram Alur Logika (Flowchart)
```mermaid
flowchart TD
    A["Mulai: User tekan Cek Lokasi GPS Kampus"] --> B["Set isLoading = true, error = null"]
    B --> C["Panggil Location.requestForegroundPermissionsAsync()"]
    C --> D{"status === 'granted'?"}
    D -- "Tidak (Denied)" --> E["Set permissionStatus = status, isWithinCampus = false"]
    E --> F["Set error & tampilkan Alert Izin Lokasi Ditolak"]
    F --> Z["Finally: set isLoading = false"]
    D -- "Ya (Granted)" --> G["Panggil Location.getCurrentPositionAsync(Balanced)"]
    G --> H{"Berhasil baca GPS?"}
    H -- "Gagal / Exception" --> I["Tangkap di catch: set error, reset isWithinCampus = false, Alert"]
    I --> Z
    H -- "Berhasil" --> J["Hitung jarak Haversine ke (-7.9211, 112.5992)"]
    J --> K["Simpan location & distanceMeters"]
    K --> L{"distanceMeters <= 1500 m?"}
    L -- "Ya" --> M["Set isWithinCampus = true -> Tombol Check-In Terbuka"]
    L -- "Tidak" --> N["Set isWithinCampus = false & error jarak di luar radius"]
    M --> Z
    N --> Z
```

### 2.4 Langkah-Langkah Eksekusi Detail
1. **Kondisi Awal (Initial State):** Saat layar Check-In dibuka, `isWithinCampus` bernilai `false`, sehingga tombol *Terbitkan Tiket Masuk* berada dalam status terkunci (`disabled={!canSubmitCheckIn}`).
2. **Permintaan Izin (*Permission Check*):** Ketika pengguna menekan tombol **Cek Lokasi GPS Kampus**, fungsi `verifyLocation()` memanggil `Location.requestForegroundPermissionsAsync()`.
3. **Penanganan Penolakan Izin:** Jika sistem mengembalikan `status !== 'granted'`, fungsi tidak melanjutkan ke pembacaan GPS, langsung mengisi `error`, membiarkan `isWithinCampus = false`, menampilkan alert lintas platform (`Alert.alert` di mobile / `window.alert` di web), dan keluar secara aman.
4. **Pembacaan GPS & Kalkulasi Jarak:** Jika izin diberikan, aplikasi menunggu `Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })`. Koordinat `latitude` dan `longitude` perangkat kemudian dibandingkan dengan titik pusat UMM menggunakan fungsi `calculateDistanceMeters()` berbasis rumus **Haversine**:
   $$d = 2R \cdot \text{atan2}\left(\sqrt{a}, \sqrt{1-a}\right)$$
5. **Evaluasi Radius (*Geofencing*):** Jika `dist <= 1500` meter, `isWithinCampus` berubah menjadi `true` dan gate tombol Check-In terbuka. Jika lebih jauh dari 1,5 km, `isWithinCampus` tetap `false` dan pesan jarak aktual ditampilkan.
6. **Penanganan Kegagalan Sensor & Fallback Demo:** Seluruh proses dibungkus `try/catch/finally` agar sensor GPS yang mati atau timeout tidak menyebabkan *crash*. Tersedia pula `simulateCampusLocation()` untuk keperluan pengujian demo ketika berada di luar radius kampus atau pada browser desktop.

---

## BAB 3 — ALUR LOGIKA FITUR 2: PENGINGAT POSISI PARKIR (`expo-camera`)

### 3.1 Tujuan Fitur
Membantu mahasiswa mengingat lokasi parkir kendaraan (nomor pilar, blok gedung, atau patokan sekitar) dengan memfoto langsung area parkir menggunakan kamera perangkat dan menampilkannya bersama catatan lokasi.

### 3.2 Struktur File & State
- **Hook:** `hooks/useParkingCamera.ts`
- **UI Card & Camera Modal:** `components/ParkingCameraCard.tsx`
- **Integrasi Layar:** `app/(tabs)/checkin.tsx`

| Nama State | Tipe Data | Nilai Awal | Peran dalam Alur Logika |
|---|---|---|---|
| `permission` | `PermissionResponse \| null` | dari `useCameraPermissions()` | Status izin kamera dari Expo Camera |
| `cameraRef` | `RefObject<CameraView \| null>` | `null` | Referensi komponen `<CameraView>` untuk memanggil `takePictureAsync()` |
| `facing` | `'back' \| 'front'` | `'back'` | Menentukan kamera belakang atau depan yang aktif |
| `isCameraOpen` | `boolean` | `false` | Mengontrol visibilitas modal layar penuh `<CameraView>` |
| `isCapturing` | `boolean` | `false` | Mencegah penekanan tombol shutter ganda saat pemrosesan gambar |
| `photoUri` | `string \| null` | `null` | Menyimpan URI lokal hasil jepretan kamera untuk pratinjau `<Image>` |
| `capturedAt` | `string \| null` | `null` | Timestamp waktu foto diambil |
| `pillarNote` | `string` | `''` | Catatan teks pilar/patokan parkir yang diinput pengguna |
| `error` | `string \| null` | `null` | Pesan kesalahan jika izin kamera ditolak atau gagal memotret |

### 3.3 Diagram Alur Logika (Flowchart)
```mermaid
flowchart TD
    A["User tekan Buka Kamera & Foto Pilar"] --> B{"permission?.granted == true?"}
    B -- "Sudah" --> E["Set isCameraOpen = true (Buka Modal CameraView)"]
    B -- "Belum" --> C["Panggil await requestPermission()"]
    C --> D{"response.granted == true?"}
    D -- "Tidak (Denied)" --> F["Set error, Alert Izin Kamera Ditolak, Modal tetap tertutup"]
    D -- "Ya" --> E
    E --> G["Render CameraView dengan style flex: 1 & facing"]
    G --> H{"Aksi User di Modal"}
    H -- "Tekan Ganti Kamera" --> I["Toggle facing: back <-> front"]
    I --> G
    H -- "Tekan Tutup" --> J["Set isCameraOpen = false"]
    H -- "Tekan Tombol Shutter" --> K["Guard !cameraRef.current || isCapturing"]
    K --> L["Set isCapturing = true"]
    L --> M["Panggil cameraRef.current.takePictureAsync({ quality: 0.75 })"]
    M --> N{"photo?.uri tersedia?"}
    N -- "Ya" --> O["Simpan photoUri & capturedAt, tutup modal (isCameraOpen = false)"]
    N -- "Tidak / Error" --> P["Tangkap di catch: set error & Alert Gagal Memotret"]
    O --> Q["Finally: set isCapturing = false -> Render Preview Image"]
    P --> Q
```

### 3.4 Langkah-Langkah Eksekusi Detail
1. **Pengecekan Izin Kamera:** Saat `openCamera()` dipanggil, hook memeriksa `permission?.granted` yang disediakan oleh `useCameraPermissions()`. Bila belum diizinkan, hook memanggil `requestPermission()`.
2. **Penanganan Izin Ditolak:** Jika pengguna menolak izin kamera (`!response.granted`), state `error` diisi dengan instruksi pengaktifan izin, `Alert.alert` ditampilkan, dan modal kamera tidak dibuka.
3. **Rendering `<CameraView>`:** Saat `isCameraOpen === true`, modal menampilkan `<CameraView ref={cameraRef} style={{ flex: 1 }} facing={facing} />`. Properti `flex: 1` diberikan secara eksplisit agar viewport kamera mendapat dimensi penuh dan tidak kosong (sesuai catatan debugging Modul 5). Kontrol overlay (Tutup, Flip Kamera, Shutter) diletakkan di lapisan `StyleSheet.absoluteFill` di atas preview kamera.
4. **Pengambilan Gambar (`takePictureAsync`):** Saat tombol shutter ditekan, `capturePhoto()` mengunci `isCapturing = true`, memanggil `cameraRef.current.takePictureAsync({ quality: 0.75 })`, menyimpan `photo.uri` ke state `photoUri`, mencatat `capturedAt`, dan menutup modal kamera.
5. **Tampilan Pengingat & Pengelolaan Ulang:** Setelah `photoUri` terisi, `ParkingCameraCard` merender pratinjau `<Image source={{ uri: photoUri }} />` beserta `pillarNote` dan waktu pengambilan, serta menyediakan aksi **Foto Ulang** dan **Hapus**.

---

## BAB 4 — ALUR LOGIKA FITUR 3: UNGGAH BERKAS MEMBER (`expo-document-picker`)

### 4.1 Tujuan Fitur
Memungkinkan mahasiswa memilih berkas STNK (PDF atau foto dokumen) dari penyimpanan perangkat untuk mendaftar langganan parkir bulanan (Member Motor/Mobil) tanpa perlu izin storage manual yang rumit karena sistem menggunakan *System Document Picker UI*.

### 4.2 Struktur File & State
- **Hook:** `hooks/useMemberDocumentPicker.ts`
- **UI Screen:** `app/(tabs)/member.tsx`
- **Tab Navigation:** `app/(tabs)/_layout.tsx`

| Nama State | Tipe Data | Nilai Awal | Peran dalam Alur Logika |
|---|---|---|---|
| `document` | `DocumentPicker.DocumentPickerAsset \| null` | `null` | Menyimpan metadata berkas terpilih (`name`, `size`, `mimeType`, `uri`) |
| `isPicking` | `boolean` | `false` | Mencegah pemanggilan picker ganda saat dialog sistem masih terbuka |
| `error` | `string \| null` | `null` | Menyimpan pesan error ukuran berlebih (> 5 MB) atau kegagalan I/O |

### 4.3 Diagram Alur Logika (Flowchart)
```mermaid
flowchart TD
    A["User tekan Pilih Berkas STNK"] --> B["Guard if (isPicking) return"]
    B --> C["Set isPicking = true, error = null"]
    C --> D["Panggil DocumentPicker.getDocumentAsync({ type: pdf/image, multiple: false })"]
    D --> E{"result.canceled === true?"}
    E -- "Ya (DocumentPickerCanceledResult)" --> F["Return null secara aman tanpa mengubah state document"]
    E -- "Tidak (DocumentPickerSuccessResult)" --> G["Ambil asset = result.assets[0]"]
    G --> H{"asset.size > 5 MB?"}
    H -- "Ya" --> I["Set error batas 5 MB & tampilkan Alert, abaikan asset"]
    H -- "Tidak" --> J["Set document = asset -> Tampilkan name, size, mimeType, uri"]
    F --> Z["Finally: set isPicking = false"]
    I --> Z
    J --> Z
```

### 4.4 Langkah-Langkah Eksekusi Detail
1. **Akses Tanpa Runtime Permission Eksplisit:** `DocumentPicker.getDocumentAsync()` memanggil antarmuka pemilih file bawaan sistem operasi (Android Storage Access Framework / iOS Files / Web Input File) sehingga tidak membutuhkan permintaan permission manual terlebih dahulu.
2. **Konfigurasi Filter & Salinan Cache:** Pemilih file dikonfigurasi dengan `type: ['application/pdf', 'image/*']`, `multiple: false`, dan `copyToCacheDirectory: true` agar URI lokal aman dibaca aplikasi.
3. **Pembedaan Hasil `Union Type` (`DocumentPickerResult`):**
   - **Kondisi Dibatalkan (`DocumentPickerCanceledResult`):** Jika `result.canceled === true`, fungsi langsung keluar tanpa melempar error dan tanpa menghapus berkas yang sebelumnya sudah dipilih.
   - **Kondisi Berhasil (`DocumentPickerSuccessResult`):** Mengambil elemen pertama `result.assets?.[0]` bertipe `DocumentPickerAsset`.
4. **Validasi Ukuran Berkas:** Sebelum disimpan ke state, hook memeriksa `asset.size <= 5 * 1024 * 1024` (5 MB). Bila melebihi batas, berkas ditolak disertai alert yang informatif.
5. **Penyimpanan State & Integrasi Pengajuan:** Aset yang valid disimpan di `document`, lalu UI di `app/(tabs)/member.tsx` menampilkan `document.name`, `formatFileSize(document.size)` + ukuran byte, `document.mimeType`, dan `document.uri`, serta memvalidasi keberadaan berkas sebelum pengajuan langganan dikirim.

---

## BAB 5 — ALUR LOGIKA FITUR 4: VERIFIKASI TIKET KELUAR (`expo-local-authentication`)

### 5.1 Tujuan Fitur
Melindungi barcode E-Tiket keluar parkir agar tidak disalahgunakan oleh orang lain apabila ponsel pengguna sedang tidak terkunci atau dipinjam, dengan mewajibkan verifikasi sidik jari (atau PIN fallback perangkat) sebelum barcode gerbang keluar ditampilkan.

### 5.2 Struktur File & State
- **Hook:** `hooks/useBiometricTicketAuth.ts`
- **Reusable Modal:** `components/BiometricTicketModal.tsx`
- **Integrasi:** `app/(tabs)/checkin.tsx` dan `app/modal/ticket.tsx`

| Nama State | Tipe Data | Nilai Awal | Peran dalam Alur Logika |
|---|---|---|---|
| `isHardwareAvailable` | `boolean` | `false` | Hasil pengecekan `hasHardwareAsync()` apakah perangkat punya sensor biometrik |
| `isEnrolled` | `boolean` | `false` | Hasil pengecekan `isEnrolledAsync()` apakah user sudah mendaftarkan sidik jari / kunci layar |
| `biometricLabel` | `string` | `'Sidik Jari'` | Label tombol verifikasi (`'Sidik Jari'`) yang ditampilkan kepada pengguna |
| `isAuthenticated` | `boolean` | `false` | Kunci pengaman utama: `false` = barcode disembunyikan, `true` = barcode ditampilkan |
| `isAuthenticating` | `boolean` | `false` | Mencegah pemanggilan dialog biometrik ganda |
| `verifiedAt` | `string \| null` | `null` | Waktu keberhasilan verifikasi biometrik |
| `error` | `string \| null` | `null` | Pesan kegagalan terstruktur hasil pemetaan kode error biometrik |

### 5.3 Diagram Alur Logika (Flowchart)
```mermaid
flowchart TD
    A["Modal Tiket Dibuka / Berganti Tiket"] --> B["useEffect memanggil lock(): isAuthenticated = false"]
    B --> C["Tampilkan Layar Terkunci (Kode Tiket Disamarkan PKN-••••••)"]
    C --> D["User tekan Verifikasi Biometrik"]
    D --> E{"Platform.OS === 'web'?"}
    E -- "Ya" --> F["Tampilkan info Web + opsi Simulasi Verifikasi (Mode Web)"]
    E -- "Tidak (Android / iOS)" --> G["Cek LocalAuthentication.hasHardwareAsync()"]
    G --> H{"Hardware tersedia?"}
    H -- "Tidak" --> I["Set error & Alert Hardware Tidak Didukung"]
    H -- "Ya" --> J["Cek LocalAuthentication.isEnrolledAsync()"]
    J --> K{"Biometrik terdaftar?"}
    K -- "Tidak" --> L["Set error & Alert Biometrik Belum Terdaftar"]
    K -- "Ya" --> M["Panggil LocalAuthentication.authenticateAsync()"]
    M --> N{"result.success === true?"}
    N -- "Ya" --> O["Set isAuthenticated = true, catat verifiedAt -> Render Barcode Keluar"]
    N -- "Tidak" --> P["Petakan result.error (user_cancel/lockout/dll) ke error state"]
```

### 5.4 Langkah-Langkah Eksekusi Detail
1. **Auto-Lock Saat Modal Dibuka (`lock()`):** Setiap kali `BiometricTicketModal` dibuka atau berganti tiket, efek `useEffect` selalu memanggil `lock()` agar `isAuthenticated` kembali ke `false`. Dengan demikian, barcode keluar selalu dalam keadaan terkunci secara default.
2. **Deteksi Kemampuan Hardware saat Mount:** Pada platform native, hook menjalankan `Promise.all([hasHardwareAsync(), isEnrolledAsync()])` untuk mengetahui ketersediaan sensor serta kesiapan sidik jari yang terdaftar pada perangkat, dengan label `'Sidik Jari'`.
3. **Eksekusi Verifikasi (`authenticate()`):**
   - Memverifikasi ulang `hasHardwareAsync()` dan `isEnrolledAsync()` sebelum memunculkan prompt OS. Jika gagal, aplikasi memberi alert tanpa *crash*.
   - Memanggil `LocalAuthentication.authenticateAsync(...)` dengan `disableDeviceFallback: false` agar perangkat tetap dapat memakai PIN/pola bawaan OS jika jari basah atau gagal terbaca.
4. **Kondisi Sukses vs Gagal:**
   - Jika `result.success === true`, state `isAuthenticated` menjadi `true`, timestamp `verifiedAt` dicatat, dan tampilan berubah menjadi kartu terverifikasi lengkap dengan pola barcode deterministik berdasarkan `ticketCode`.
   - Jika gagal (`user_cancel`, `lockout`, `not_enrolled`, `not_available`), fungsi `mapBiometricError()` menerjemahkan kode error ke pesan Bahasa Indonesia yang jelas di UI.
5. **Dukungan Pratinjau Web:** Karena browser web tidak memiliki API sensor biometrik native, hook mendeteksi `Platform.OS === 'web'` secara aman dan menyediakan tombol simulasi khusus mode Web tanpa merusak jalur native di Android/iOS.

---

## BAB 6 — RENCANA PENGUJIAN & VERIFIKASI DEMO

| Fitur | Skenario Uji Positif (Sukses) | Skenario Uji Negatif (Error / Penolakan) | Hasil yang Diharapkan |
|---|---|---|---|
| **1. `expo-location`** | Izin GPS diberikan & koordinat berada di dalam radius 1,5 km UMM | Izin lokasi ditolak (*Deny*) atau posisi berada > 1,5 km dari Kampus III UMM | Saat ditolak muncul Alert & error; tombol Check-In tetap terkunci hingga lokasi terverifikasi |
| **2. `expo-camera`** | Izin kamera diberikan, tekan Shutter, lalu uji Flip kamera depan/belakang | Izin kamera ditolak (*Deny*) atau modal ditutup tanpa memotret | Saat ditolak muncul Alert tanpa crash; saat sukses foto pilar tampil di kartu pengingat |
| **3. `expo-document-picker`** | Pilih file PDF/foto STNK berukuran < 5 MB | Tekan Cancel di file picker atau pilih file > 5 MB | Saat Cancel state tidak rusak/error; saat > 5 MB muncul Alert penolakan ukuran berkas |
| **4. `expo-local-authentication`** | Verifikasi sidik jari berhasil pada tiket aktif | Tekan Batal saat prompt sidik jari atau perangkat belum mengatur sidik jari | Saat gagal barcode tetap tersembunyi & muncul pesan error; saat sukses barcode tiket keluar tampil |
