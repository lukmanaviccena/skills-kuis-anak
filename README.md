# Kuis Anak untuk Muse

Video kuis matematika SD dengan dua pilihan, narasi Indonesia dan subtitle per kata. Hasilnya MP4 vertikal 1080×1920 pada 30 fps.

1. Setelah setup produksi video Muse lulus, pasang isi repo di `~/workspace/custom-skills/kuis_anak/`. Letakkan `skill.yaml`, `SKILL.md` dan `template/` langsung di folder tersebut.
2. Pastikan `muse.skill_search` menemukan `kuis_anak`. Template tidak menyertakan gambar atau narasi. Pilih karakter sendiri untuk setiap project. Saat render, siapkan tujuh PNG ekspresi karakter tersebut.
3. Pilih cara membuat narasi:
   - **Lokal:** “Buat kuis 6 × 9 kelas 3 pakai suara lokal.” Muse memakai rekaman yang tersedia atau TTS offline yang sudah teruji.
   - **ElevenLabs:** “Buat kuis 6 × 9 kelas 3 pakai ElevenLabs. Kirim narasinya saja.” Salin tujuh baris ke ElevenLabs, lalu kirim audio hasilnya ke Muse untuk melanjutkan video yang sama.

Setiap kuis dan revisinya berada dalam `~/workspace/production-video/projects/<slug>/`. Hasil final ada di `exports/`. Jangan instal ulang dependency atau browser untuk setiap kuis.
