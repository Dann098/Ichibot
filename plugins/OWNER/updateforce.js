import config from "../../config.js";

async function handle(sock, messageInfo) {
  const { remoteJid, message } = messageInfo;

  // Fitur updateforce dinonaktifkan karena bot berjalan mandiri
  // Tidak lagi terhubung ke server autoresbot

  await sock.sendMessage(
    remoteJid,
    {
      text: `⚠️ *Fitur Update Force Dinonaktifkan*

Bot Ichibot sekarang berjalan secara mandiri dan tidak terhubung ke server autoresbot.

Untuk mendapatkan update terbaru, silakan:
1. Download manual dari repository/source code
2. Backup database Anda terlebih dahulu
3. Replace file-file yang perlu diupdate

_Version saat ini: ${global.version}_`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ["updateforce"],
  OnlyPremium: false,
  OnlyOwner: true,
};
