# Kuis Anak untuk Muse

Mode awal `voice-only` tidak membutuhkan musik atau efek. Ubah mode di src/audio.json hanya jika aset berizin tersedia. Jalankan `bash scripts/render.sh preview` untuk 10 frame dalam satu sesi browser, lalu `bash scripts/render.sh` untuk ekspor. Periksa timing.json, benchmark.json, qa.json dan contact-sheet.jpg di work/render.*/. Cache hanya untuk project lokal, jangan bagikan.

Lihat [daftar aset dan status izin](template/ASET.md). Jalankan `python scripts/fonts.py` dari project setelah memuat production.env. Render masih 1080×1920, satu worker. Cek laporan `work/render.*/qa.json` sebelum membagikan hasil.

Video kuis matematika SD dengan dua pilihan, narasi Indonesia dan subtitle per kata. Hasilnya MP4 vertikal 1080×1920 pada 30 fps. Target 27–32 detik. Soal dan kedua kartu tetap terlihat saat anak berpikir dan selama hitungan 3–2–1.

Setelah transkripsi, periksa `assets/words.json` lalu jalankan `python scripts/pace.py` dari root project. Script menyisipkan jeda pada WAV mono 48 kHz dan menggeser timestamp bersama, tanpa mempercepat narator. Gunakan hasil `public/voice.wav` dan `src/words.json` sebagai pasangan. Rekaman panjang tidak dipotong. Lihat [SKILL.md](SKILL.md) untuk urutan lengkap. Uji lokal dari root repo: `python check.py`.

1. Setelah setup produksi video Muse lulus, pasang isi repo di `~/workspace/custom-skills/kuis_anak/`. Letakkan `skill.yaml`, `SKILL.md` dan `template/` langsung di folder tersebut.
2. Pastikan `muse.skill_search` menemukan `kuis_anak`. Template tidak menyertakan gambar atau narasi. Pilih karakter sendiri untuk setiap project. Saat render, siapkan tujuh PNG ekspresi karakter tersebut.
3. Pilih cara membuat narasi:
   - **Lokal:** “Buat kuis 6 × 9 kelas 3 pakai suara lokal.” Muse memakai rekaman yang tersedia atau TTS offline yang sudah teruji.
   - **ElevenLabs:** “Buat kuis 6 × 9 kelas 3 pakai ElevenLabs. Kirim narasinya saja.” Salin tujuh baris ke ElevenLabs, lalu kirim audio hasilnya ke Muse untuk melanjutkan video yang sama.

Setiap kuis dan revisinya berada dalam `~/workspace/production-video/projects/<slug>/`. Hasil final ada di `exports/`. Jangan instal ulang dependency atau browser untuk setiap kuis.
