# MabarVerse Starter

Starter MVP untuk platform mini-games multiplayer dan remote-play.

## Fitur yang sudah ada
- Buat room / join dengan kode (maks. 8 pemain)
- Daftar pemain real-time
- Chat room real-time
- Quiz Battle sederhana dengan skor
- Screen capture lokal melalui izin browser
- Relay signaling Socket.IO sebagai fondasi integrasi WebRTC

## Menjalankan di komputer
1. Install Node.js 18 atau lebih baru.
2. Ekstrak folder project.
3. Jalankan:
   ```bash
   npm install
   npm start
   ```
4. Buka `http://localhost:3000`.

Untuk tes dari perangkat lain dalam jaringan yang sama, buka `http://IP-KOMPUTER:3000`. Untuk akses internet, deploy server ke layanan Node.js hosting dan gunakan HTTPS.

## Catatan penting remote play
Saat ini tombol screen sharing hanya menampilkan preview layar host di browser host. Server sudah menyediakan event relay `rtc:offer`, `rtc:answer`, dan `rtc:ice`, tetapi alur peer-to-peer, STUN/TURN, tampilan remote viewer, serta kontrol input belum diimplementasikan. Browser membatasi kontrol perangkat; remote input lintas perangkat perlu host agent/aplikasi pendamping dan persetujuan eksplisit host. Jangan mengekspos kontrol keyboard/mouse tanpa autentikasi, izin, dan pembatasan.

## Rencana pengembangan
1. Tambahkan autentikasi Supabase dan penyimpanan profil.
2. Implementasikan WebRTC peer connection + TURN (mis. coturn) untuk screen streaming.
3. Tambahkan voice chat.
4. Buat host companion agent untuk remote input yang aman dan disetujui host.
5. Tambahkan game lain: tebak gambar, tic-tac-toe, werewolf, racing.
6. Deploy frontend/server dengan HTTPS dan konfigurasi CORS/rate limiting.

## Struktur
- `server.js` — Express + Socket.IO room/game server
- `public/index.html` — UI responsif dan client game
