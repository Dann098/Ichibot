// Handler notifikasi update dinonaktifkan
// Bot berjalan mandiri tanpa terhubung ke server autoresbot

async function process(sock, messageInfo) {
  // Fitur notifikasi update dinonaktifkan
  // Bot tidak lagi terhubung ke server autoresbot untuk cek update
  return true;
}

export default {
  name: "Notifikasi Update (Disabled)",
  priority: 7,
  process,
};
