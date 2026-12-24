# Kuis matematika anak SD untuk Muse

- Baca video_production dan adapter Remotion lewat muse.skill_search. Gunakan setup persisten di ~/workspace/production-video, bukan instalasi baru. Untuk naskah saja, berhenti setelah menulis naskah.
- Satu soal, dua pilihan A/B, tujuh adegan, 1080×1920 pada 30 fps, target 27–32 detik. Jangan ungkap jawaban di layar, suara atau deskripsi. Tanpa watermark. Narasi wajib. Jangan memakai layanan berbayar, mengunggah data atau memublikasikan hasil tanpa izin.

## Alur adegan (kenapa urutannya begini)
Musik dan efek pada tabel hanya berlaku jika diaktifkan. Jangan mengejar tempo cepat. Bacakan dengan jelas dan beri ruang setelah pertanyaan. Saat narator menyebut pilihan, kartu yang sesuai muncul.

| # | Adegan | Latar | Isi (muncul saat kata diucapkan) | Fungsi |
|---|---|---|---|---|
| 1 | hook | kuning garis | ubin kalkulator jatuh, "JAGO" lalu "BERHITUNG?" | mengajak anak berhitung |
| 2 | soal | ungu malam | "HASIL DARI", angka pertama menghitung naik, "x 8 ?" + ledakan cincin saat angka kedua disebut | soal dibangun bertahap |
| 3 | pilihan | pink polkadot | kartu dikocok, kartu A mendarat saat "56", kartu B saat "54" | momen "dibagikan kartu" |
| 4 | pikir | ungu malam | "JANGAN BURU-BURU!", soal dan dua kartu tetap terlihat, jeda berpikir minimal 2 detik setelah “buru-buru”, stopwatch 3–2–1 masing-masing satu detik; musik turun, pad + detak jam | ketegangan, anak sempat berpikir |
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
cp -R "$K/template/"{src,scripts,package.json,tsconfig.json,ASET.md} "$Q/"
mkdir -p "$Q/public"
cp -R "$K/template/public/guru" "$Q/public/"
cd "$Q"
mkdir -p assets public/fonts work/tmp previews exports config
ln -s "$P/templates/remotion/node_modules" node_modules
```

- Setiap shell baru: jalankan `source "$HOME/workspace/production-video/config/production.env"` lalu `cd` ke root project yang sama sebelum menjalankan perintah. Gunakan bin/run dari setup untuk helper bila perlu. Catat brief, path, versi dan revisi di project.json. Simpan naskah di assets/narasi.txt. Dependency bersama hanya untuk dibaca. Jangan jalankan npm install melalui symlink. Sesuaikan versi package.json salinan dengan versi aktif. Simpan manifest dan lockfile setup di config/ untuk reproduksi.
- Isi QUIZ di src/soal.ts: hook dua baris maksimal 11 karakter per baris, a, op (+, -, x, :), b dan options [A,B]. Pastikan tepat satu pilihan benar dan hasil bilangan cacah.

3. Siapkan aset dalam project:
   - Gunakan karakter pilihan pengguna untuk project ini. Jika belum ditentukan, tanyakan karakter yang diinginkan sebelum menyiapkan gambar. Jangan otomatis memakai karakter dari project lain. Salin tujuh PNG pilihan pengguna ke public/guru/ dalam project, bukan ke template. Jika belum ada gambar, tawarkan pembuatan tujuh ekspresi dan tunggu izin.
   - Jalankan `"$P/python-venv/bin/python" scripts/fonts.py` dari project untuk menyalin TTF yang cocok dari CORE. Jika ada yang belum tersedia, salin TTF lokal dari $P/fonts/ ke public/fonts/. Nama tujuan QuizDisplay.ttf untuk Lilita One atau Bangers, QuizSubtitle.ttf untuk Fredoka 700 atau variabel, QuizButton.ttf untuk Roboto Medium atau Poppins Semibold. Catat font dan bobot yang dipakai di project.json. Jangan mengunduh font saat render.
   - Biarkan `src/audio.json` berisi `{"mode":"voice-only"}` kecuali pengguna meminta musik atau efek dan hak pakai tiap aset sudah jelas. Tidak perlu menyunting TSX atau menghapus aset. Lihat bagian Suara.
   - Simpan rekaman asli di assets/ tanpa mengubah isinya. Contoh berikut memakai assets/narasi.mp3. Ganti nama input sesuai lampiran, jangan ubah ekstensi saja.

4. Transkripsikan melalui Faster Whisper Tiny CPU. Ganti slug di setiap blok sesuai project. Bila narasi berubah, arsipkan assets/voice.wav, assets/words.json, public/voice.wav dan src/words.json ke folder revisi baru di work/.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/kuis-7-kali-8"
export TMPDIR="$PWD/work/tmp" TMP="$PWD/work/tmp" TEMP="$PWD/work/tmp"
test ! -e assets/words.json
ffmpeg -nostdin -n -v error -i assets/narasi.mp3 -vn -ac 1 -ar 48000 -c:a pcm_s16le assets/voice.wav
run=$(mktemp -d work/transcript.XXXXXXXX)
ffmpeg -nostdin -n -v error -i assets/voice.wav -vn -ac 1 -ar 16000 -c:a pcm_s16le "$run/voice.wav"
"$P/python-venv/bin/python" scripts/words.py --raw "$run/voice.wav" "$P/models/faster-whisper-tiny" "$run/tiny.json"
"$P/python-venv/bin/python" scripts/words.py --align "$run/tiny.json" assets/narasi.txt assets/words.json
```

- Simpan tiny.json asli. Pencocokan mengikuti urutan naskah, menggabungkan “dua puluh dua” menjadi 22 dan “di tambah” menjadi “ditambah”. Tinjau koreksi “Berapa kehasil” dan “buruk buruk” dengan rekaman. Waktu dua kata yang digabung memakai awal kata pertama dan akhir kata kedua. Jika angka, operasi atau urutan berbeda, proses berhenti. Untuk “pilihanmuA” atau “321”, tentukan batas dari rekaman, jangan bagi durasi rata. Perbaiki salinan tiny.json, lalu ulangi hanya langkah --align dengan path salinan. Jangan menimpa hasil lama.
- Cocokkan timestamp per kata dengan audio, terutama angka, operasi, A/B, buru-buru, Like dan Subscribe. Setiap entri memiliki t (awal dalam detik), e (akhir), x (kata). Perbaiki salah eja berdasarkan rekaman. Jangan mengarang waktu. Perbaiki assets/words.json sebelum menambahkan jeda. Pastikan pemisah kalimat dan angka tidak memotong suku kata. Jika Tiny menggabungkan 3, 2, 1 menjadi 321, pisahkan berdasarkan rekaman.

- Jalankan penataan jeda pada audio dan transkrip bersama. Jangan mengubah kecepatan bicara. Script membuat public/voice.wav dan src/words.json. Waktu dihitung dari rekaman, dengan jeda tambahan supaya hook minimal 2,5 detik, soal 4 detik, pilihan 5 detik dan masing-masing ajakan 3,5 detik. Anak mendapat waktu berpikir 2 detik setelah “buru-buru”, dilanjutkan 3–2–1 pada interval satu detik. Penutup bertahan 2 detik setelah kata terakhir.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/kuis-7-kali-8"
"$P/python-venv/bin/python" scripts/pace.py
```

- Periksa audio hasilnya, terutama batas jeda dan hitungan. Jika terdengar kata terbelah, perbaiki waktu di assets/words.json, arsipkan kedua hasil pace, lalu ulangi. Jika hitungan asli lebih renggang dari satu detik, rekam ulang bagian itu. Jika rekaman panjang menyebabkan durasi di atas 32 detik, jangan memotong suara. Laporkan atau minta versi lebih ringkas.

5. Periksa RAM dan hash browser sesuai state/browser-paths.json. Jangan menjalankan Whisper bersamaan dengan render. Jalankan dari project:

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/kuis-7-kali-8"
bash scripts/render.sh preview
```

- Preview membuat 10 PNG dalam satu sesi browser: hook, soal, pilihan, berpikir, 3, 2, 1, dua ketukan tombol dan penutup. Untuk revisi gunakan misalnya `bash scripts/render.sh preview 24 60 75` atau `bash scripts/render.sh still 24`. Periksa juga menjelang akhir adegan yang direvisi. Cek teks tidak terpotong, ekspresi karakter sesuai, posisi angka dan subtitle terbaca. Hentikan jika RAM tidak aman. Jangan menurunkan resolusi tanpa persetujuan.
- Bundling memerlukan RAM tersedia minimal 1.024 MiB, termasuk untuk still. Guard memeriksa ulang tiga kali, tiap 30 detik. Jangan lewati pemeriksaan saat VM sibuk. Cache ada di work/bundle-<hash> per project. Jangan mengedit cache. Jika rusak atau dependency CORE berubah, arsipkan cache lalu ulangi preview. Jangan salin work/ atau tautan bundle ke folder publik.
- Jalankan **bash scripts/render.sh** untuk ekspor. Script memakai browser Remotion dari config/remotion.path, swangle, satu worker dan FFmpeg dengan target −14 LUFS. Jangan gunakan browser internal Muse atau mengunduh ulang browser. Bila browser gagal, laporkan kendala dan tawarkan versi native terpisah. Jangan menyebut fallback sebagai render Remotion.
- Folder hasil berisi timing.json (batas frame akhir eksklusif, indeks mulai 0), benchmark.json (waktu dan nilai minimum RAM/swap per proses, RSS sesi tersampel tiap 0,5 detik di Linux, null bila tak terukur). RSS dapat menghitung memori bersama lebih dari sekali. Periksa cpu.max dan memory.max bila tersedia. Catat versi Remotion, SHA skill dari manifest installer bila ada, hash bundle dan perubahan project. Untuk ekspor, tinjau contact-sheet.jpg dari MP4 final dan qa.json. Pastikan awal Like tepat 90 frame setelah angka 3. Periksa juga frame sebelum dan saat setiap pergantian angka. Validasi timeline bukan pemeriksaan visual MP4.
- Periksa hasil decode, metadata, sinkronisasi countdown dan volume. Tinjau work/render.*/qa.json. Script memeriksa hasil AAC sesudah normalisasi dua tahap, target −14 ±1 LUFS, puncak ≤−1,5 dBTP dan selisih maksimal satu frame. Tinjau freeze atau black frame di review sebelum mengirim. Guard memantau RAM, cgroup, swap dan disk untuk tiap proses, bukan pengganti pemeriksaan awal VM. Simpan judul, deskripsi dan 5–8 hashtag di exports/ tanpa jawaban. Salin hanya MP4 final dan berkas yang diminta ke ~/workspace/your_files/<slug>/. Untuk ZIP sumber sertakan aset, konfigurasi dan source, bukan node_modules, cache, work/ atau credential. Kerjakan batch berurutan.

## Mengubah tampilan
- Warna hanya lewat token `C` di `src/data.ts` (TSX tanpa hex). Font: font lokal QuizDisplay untuk judul dan angka, Fredoka 700 untuk subtitle.
- `CUE.<adegan>.<kata>` = detik kata jangkar di dalam adegan. Pakai ini untuk waktu animasi, jangan angka tetap, supaya tetap sinkron dengan suara lain.
- `Word` = judul tebal yang muncul per huruf. `Sub` = subtitle dari kata yang diucapkan di adegan itu; angka dan CTA otomatis jadi pil kuning (`HL` di soal.ts), tanpa koma/titik di ujungnya.
- Komponen siap pakai: `Tile`, `Card`, `Burst`, `Twinkle`, `Ring`, `Pow`, `Tap`, `Confetti`, ikon SVG `Calculator`, `OpGlyph`, `Stopwatch`; tombol YouTube `YtLike` / `YtSub` (font QuizButton, warna token `yt*`, ukuran `K`). Simbol operasi digambar sebagai SVG, bukan karakter font. Teks TSX tanpa emoji.
- Pertahankan tujuh adegan. Pemeriksaan timing dan sampel preview mengikuti urutan ini.

## Karakter pemandu
Karakter bebas, misalnya guru, robot, atau maskot hewan. Nama folder `public/guru/` hanya untuk kompatibilitas template. Simpan pilihan di `project.json` agar revisi tetap konsisten.
Siapkan PNG transparan 800×800 dengan karakter konsisten, badan menempel ke tepi bawah. Pemetaan ekspresi ada di `public/guru/README.md`. Pertahankan palet, skala tubuh, garis dasar, serta ruang aman untuk telinga dan tangan. Jangan arahkan tatapan atau jari ke jawaban benar. Untuk lembar putih berbentuk persegi, jalankan dari project: `"$P/python-venv/bin/python" scripts/cut_guru.py assets/guru.png public/guru 3 1:menunjuk,2:berpikir,3:ke-atas,4:tegang,5:jempol,6:hati,7:kedip`. Sesuaikan nomor panel dengan susunan gambar.

## Suara
- **Narasi** selalu aktif. Mode di src/audio.json: voice-only (default), voice-music (beat dan pad), voice-sfx (efek saja), full (keduanya). Mode tidak dikenal atau aset aktif hilang menghentikan render. Gunakan hanya aset pengguna yang diizinkan. Jangan sertakan aset tanpa hak distribusi di ZIP.
- **Musik:** `beat.mp3` diturunkan ke separuh di bawah suara dan turun lagi saat hitung mundur, disertai `pad.mp3`. `tick.wav` dan `suspense.wav` hanya aktif dalam mode efek. Volume penuh lagi setelah kata terakhir.
- **SFX** pelan dan jatuh di kata jangkar: pop di judul, whoosh di pergantian adegan, `digits` di angka, `coin` di Like, `notif` di Subscribe. `riser` mulai dua detik sebelum narasi berakhir, `horn` dan `yeyy` setelah kata terakhir.
- Periksa ASET.md. Untuk mode opsional, siapkan hanya file yang diizinkan di public/sfx/ dengan nama yang sesuai. Musik: beat.mp3 dan pad.mp3. Efek: pop.mp3, riser.mp3, whoosh.mp3, coin.wav, digits.wav, horn.wav, notif.wav, point.wav, suspense.wav, tick.wav, whoosh2.wav dan yeyy.wav. ding.wav tidak digunakan.

## Available connectors

- Tidak ada connector wajib. Gunakan rekaman lokal atau spoken_audio dengan persetujuan. Jangan simpan token atau kunci API di project.

## Alternatives for better results

- Bila Tiny salah mengenali jangkar, perbaiki transkrip berdasarkan rekaman atau gunakan model lokal lain yang sudah teruji jika RAM cukup. Untuk suara baru, buat ulang timestamp dan periksa ketujuh adegan.
- Laporkan path video, metadata publik, hasil pemeriksaan, bagian yang belum ditonton atau didengar, dan kunci jawaban hanya kepada pengguna. Untuk YouTube, ingatkan pengguna menandai konten yang ditujukan kepada anak sebagai “Dibuat untuk anak-anak”. Jangan unggah otomatis.
