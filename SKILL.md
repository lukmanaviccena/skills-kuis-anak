# Kuis matematika anak SD untuk Muse

- Baca video_production dan adapter Remotion lewat muse.skill_search. Gunakan setup persisten di ~/workspace/production-video, bukan instalasi baru. Untuk naskah saja, berhenti setelah menulis naskah.
- Satu soal, dua pilihan A/B, tujuh adegan, 1080×1920 pada 30 fps, sekitar 20–25 detik. Jangan ungkap jawaban di layar, suara atau deskripsi. Tanpa watermark. Narasi wajib. Jangan memakai layanan berbayar, mengunggah data atau memublikasikan hasil tanpa izin.

## Alur adegan (kenapa urutannya begini)
Setiap adegan berlangsung sekitar 2–4 detik. Saat narator menyebut pilihan, kartu yang sesuai muncul.

| # | Adegan | Latar | Isi (muncul saat kata diucapkan) | Fungsi |
|---|---|---|---|---|
| 1 | hook | kuning garis | ubin kalkulator jatuh, "JAGO" lalu "BERHITUNG?" | tantangan ke harga diri anak |
| 2 | soal | ungu malam | "HASIL DARI", angka pertama menghitung naik, "x 8 ?" + ledakan cincin saat angka kedua disebut | soal dibangun bertahap |
| 3 | pilihan | pink polkadot | kartu dikocok, kartu A mendarat saat "56", kartu B saat "54" | momen "dibagikan kartu" |
| 4 | pikir | ungu malam | "JANGAN BURU-BURU!", stopwatch 3-2-1 ikut suara; musik turun, pad + detak jam | ketegangan, anak sempat berpikir |
| 5 | likeA | kuning | tombol Like YouTube asli (mode gelap), kartu mini A; kursor mengetuk saat "tekan", jempol terisi saat "Like" diucapkan | pemungutan suara A |
| 6 | subB | ungu | tombol Subscribe putih YouTube asli, diketuk saat "tekan" lalu berubah jadi "Subscribed" abu-abu dengan lonceng berdering | pemungutan suara B |
| 7 | akhir | pink | "MANA PILIHANMU?", kartu A/B melompat saat disebut; setelah kata terakhir: konfeti, terompet, "yey" | puncak (peak-end), lalu video berulang |

## Pilihan suara

- Ikuti pilihan pengguna. Jika sudah ada audio untuk soal ini, langsung gunakan. Jika belum ada pilihan atau audio, tanya sekali: “Pakai suara lokal atau mau naskah untuk ElevenLabs?”
- **Lokal:** gunakan rekaman di workspace atau TTS Indonesia offline yang sudah tersedia dan teruji. Jika tidak tersedia, tawarkan suara bawaan Muse (spoken_audio) dengan izin pengguna. Jangan anggap layanan itu offline atau gratis. Jika audio sudah siap, lanjutkan sinkronisasi dan render tanpa menunggu unggahan lagi.
- **ElevenLabs manual:** ikuti langkah 1 lalu kirim hanya tujuh baris narasi siap salin dalam satu blok teks. Tanpa judul, nomor baris, label adegan, petunjuk, tag, atau kunci jawaban. Jangan mengakses ElevenLabs, meminta API key, membuat suara lain, atau merender sebelum menerima rekaman. Untuk beberapa kuis, pisahkan satu blok per soal.
- Setelah pengguna mengirim audio ElevenLabs, lanjutkan soal dan pilihan A/B yang sama dari langkah 2. Gunakan kembali project jika sudah ada. Periksa bahwa angka dan urutan narasi cocok sebelum membuat timestamp. Jangan minta pilihan suara lagi.

## Produksi

1. Pilih operasi sesuai kelas: penjumlahan/pengurangan kecil untuk pemula, perkalian atau pembagian habis untuk kelas lanjut. Pilihan salah harus masuk akal dan berbeda dari jawaban. Tulis tujuh baris dengan pola ini; angka dieja dalam rekaman:

   1. Seberapa jago kamu berhitung?
   2. Berapakah hasil dari tujuh dikali delapan?
   3. Apakah lima puluh enam? Atau lima puluh empat?
   4. Jangan buru-buru! Tiga, dua, satu!
   5. Kalau pilihanmu A, tekan Like!
   6. Kalau pilihanmu B, tekan Subscribe!
   7. Jadi, mana pilihanmu? A? Atau B?

   Ganti angka dan kata operasi mengikuti soal. Gunakan tepat satu dari `ditambah`, `dikurang`, `dikali`, `dibagi` sesuai jangkar template. Pertahankan urutan jangkar. Variasikan posisi jawaban antarvideo. Ikuti mode suara di atas. Untuk permintaan naskah, berhenti di sini tanpa meminta gambar atau menyiapkan render.
2. Pastikan setup Remotion, browser dan model lokal lulus. Buat satu folder untuk setiap kuis dengan slug unik sesuai brief. Blok berikut hanya untuk project baru. Revisi memakai folder yang sama, tanpa menimpa hasil lama. Jangan mengedit template asli.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
K="$HOME/workspace/custom-skills/kuis_anak"
slug=kuis-7-kali-8  # Ganti sesuai brief sebelum menjalankan blok ini.
[[ "$slug" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]]
Q="$P/projects/$slug"
test -x "$P/templates/remotion/node_modules/.bin/remotion"
mkdir "$Q"
cp -R "$K/template/." "$Q/"
cd "$Q"
mkdir -p assets public/fonts work/tmp previews exports config
ln -s "$P/templates/remotion/node_modules" node_modules
```

- Setiap shell baru: jalankan `source "$HOME/workspace/production-video/config/production.env"` lalu `cd` ke root project yang sama sebelum menjalankan perintah. Gunakan bin/run dari setup untuk helper bila perlu. Catat brief, path, versi dan revisi di project.json. Simpan naskah di assets/narasi.txt. Dependency bersama hanya untuk dibaca. Jangan jalankan npm install melalui symlink. Sesuaikan versi package.json salinan dengan versi aktif. Simpan manifest dan lockfile setup di config/ untuk reproduksi.
- Isi QUIZ di src/soal.ts: hook dua baris maksimal 11 karakter per baris, a, op (+, -, x, :), b dan options [A,B]. Pastikan tepat satu pilihan benar dan hasil bilangan cacah.

3. Siapkan aset dalam project:
   - Gunakan karakter pilihan pengguna untuk project ini. Jika belum ditentukan, tanyakan karakter yang diinginkan sebelum menyiapkan gambar. Jangan otomatis memakai karakter dari project lain. Salin tujuh PNG pilihan pengguna ke public/guru/ dalam project, bukan ke template. Jika belum ada gambar, tawarkan pembuatan tujuh ekspresi dan tunggu izin.
   - Salin TTF lokal dari $P/fonts/ ke public/fonts/. Nama tujuan QuizDisplay.ttf untuk Lilita One atau Bangers, QuizSubtitle.ttf untuk Fredoka 700 atau variabel, QuizButton.ttf untuk Roboto Medium atau Poppins Semibold. Catat font dan bobot yang dipakai di project.json. Jangan mengunduh font saat render.
   - Gunakan musik dan SFX bawaan. Untuk penggantian, pilih audio yang disetujui dari katalog lokal dan pertahankan nama serta format file.
   - Simpan suara sebagai public/voice.mp3. Konversi input non-MP3 dengan FFmpeg. Jangan mengubah rekaman asli.

4. Transkripsikan melalui Faster Whisper Tiny CPU. Jalankan dari root project. Bila narasi berubah, arsipkan src/words.json lama ke work/ sebelum menjalankan ulang.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
export TMPDIR="$PWD/work/tmp" TMP="$PWD/work/tmp" TEMP="$PWD/work/tmp"
test ! -e src/words.json
run=$(mktemp -d work/transcript.XXXXXXXX)
ffmpeg -nostdin -n -v error -i public/voice.mp3 -vn -ac 1 -ar 16000 -c:a pcm_s16le "$run/voice.wav"
"$P/python-venv/bin/python" scripts/words.py "$run/voice.wav" "$P/models/faster-whisper-tiny" src/words.json
```

- Cocokkan timestamp per kata dengan audio, terutama angka, operasi, A/B, buru-buru, Like dan Subscribe. Setiap entri memiliki t (awal dalam detik), e (akhir), x (kata). Perbaiki salah eja berdasarkan rekaman. Jangan mengarang waktu. Durasi video mengikuti kata terakhir ditambah 1,6 detik.

5. Periksa RAM dan hash browser sesuai state/browser-paths.json. Jangan menjalankan Whisper bersamaan dengan render. Jalankan dari project:

```bash
bash scripts/render.sh still 24
```

- Periksa juga satu still menjelang akhir setiap adegan dengan mengganti 24 sesuai timestamp dan FPS. Cek teks tidak terpotong, ekspresi karakter sesuai, posisi angka dan subtitle terbaca. Hentikan jika RAM tidak aman. Jangan menurunkan resolusi tanpa persetujuan.
- Jalankan **bash scripts/render.sh** untuk ekspor. Script memakai browser Remotion dari config/remotion.path, swangle, satu worker dan FFmpeg dengan target −14 LUFS. Jangan gunakan browser internal Muse atau mengunduh ulang browser. Bila browser gagal, laporkan kendala dan tawarkan versi native terpisah. Jangan menyebut fallback sebagai render Remotion.
- Periksa hasil decode, metadata, sinkronisasi countdown dan volume. Ukur LUFS aktual menggunakan FFmpeg ebur128. Simpan judul, deskripsi dan 5–8 hashtag di exports/ tanpa jawaban. Salin hanya MP4 final dan berkas yang diminta ke ~/workspace/your_files/<slug>/. Untuk ZIP sumber sertakan aset, konfigurasi dan source, bukan node_modules, cache, work/ atau credential. Kerjakan batch berurutan.

## Mengubah tampilan
- Warna hanya lewat token `C` di `src/data.ts` (TSX tanpa hex). Font: font lokal QuizDisplay untuk judul dan angka, Fredoka 700 untuk subtitle.
- `CUE.<adegan>.<kata>` = detik kata jangkar di dalam adegan. Pakai ini untuk waktu animasi, jangan angka tetap, supaya tetap sinkron dengan suara lain.
- `Word` = judul tebal yang muncul per huruf. `Sub` = subtitle dari kata yang diucapkan di adegan itu; angka dan CTA otomatis jadi pil kuning (`HL` di soal.ts), tanpa koma/titik di ujungnya.
- Komponen siap pakai: `Tile`, `Card`, `Burst`, `Twinkle`, `Ring`, `Pow`, `Tap`, `Confetti`, ikon SVG `Calculator`, `OpGlyph`, `Stopwatch`; tombol YouTube `YtLike` / `YtSub` (font QuizButton, warna token `yt*`, ukuran `K`). Simbol operasi digambar sebagai SVG, bukan karakter font. Teks TSX tanpa emoji.
- Menambah adegan: tambahkan ke `SCENES` dan jangkarnya (soal.ts), komponennya ke `VIEW`, dan SFX-nya ke `SFX`. Momen baru harus berbeda dari adegan tetangga.

## Karakter pemandu
Karakter bebas, misalnya guru, robot, atau maskot hewan. Nama folder `public/guru/` hanya untuk kompatibilitas template. Simpan pilihan di `project.json` agar revisi tetap konsisten.
Siapkan PNG transparan 800×800 dengan karakter konsisten, badan menempel ke tepi bawah. Urutan file dari hook sampai akhir: menunjuk.png, berpikir.png, ke-atas.png, tegang.png, jempol.png, hati.png, kedip.png. Untuk lembar putih berbentuk persegi, jalankan dari project: `"$P/python-venv/bin/python" scripts/cut_guru.py assets/guru.png public/guru 3 1:menunjuk,2:berpikir,3:ke-atas,4:tegang,5:jempol,6:hati,7:kedip`. Sesuaikan nomor panel dengan susunan gambar.

## Suara
- **Narasi** volume penuh.
- **Musik:** `beat.mp3` diturunkan ke separuh di bawah suara dan turun lagi saat hitung mundur, digantikan `pad.mp3` + `tick.wav` + `suspense.wav`. Volume penuh lagi setelah kata terakhir.
- **SFX** pelan dan jatuh di kata jangkar: pop di judul, whoosh di pergantian adegan, `digits` di angka, `coin` di Like, `notif` di Subscribe. Yang keras (`riser` → `horn` → `yeyy`) baru berbunyi setelah narasi selesai, supaya tidak menutupi suara.
- SFX dan musik sudah ada di `template/public/sfx/`. Kalau ada yang diganti, nama filenya harus tetap sama.

## Available connectors

- Tidak ada connector wajib. Gunakan rekaman lokal atau spoken_audio dengan persetujuan. Jangan simpan token atau kunci API di project.

## Alternatives for better results

- Bila Tiny salah mengenali jangkar, perbaiki transkrip berdasarkan rekaman atau gunakan model lokal lain yang sudah teruji jika RAM cukup. Untuk suara baru, buat ulang timestamp dan periksa ketujuh adegan.
- Laporkan path video, metadata publik, hasil pemeriksaan, bagian yang belum ditonton atau didengar, dan kunci jawaban hanya kepada pengguna. Untuk YouTube, ingatkan pengguna menandai konten yang ditujukan kepada anak sebagai “Dibuat untuk anak-anak”. Jangan unggah otomatis.
