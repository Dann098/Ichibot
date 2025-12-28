const axios = require("axios");
const { isURL } = require("@lib/utils");
const mess = require("@mess");
const { logCustom } = require("@lib/logger");
const { downloadToBuffer } = require("@lib/utils");

async function sendMessageWithQuote(sock, remoteJid, message, text, options = {}) {
  await sock.sendMessage(remoteJid, { text }, { quoted: message, ...options });
}

function isFacebookUrl(u = "") {
  return /(?:^|\s)(https?:\/\/)?(www\.)?(m\.)?(facebook|fb)\.com\/[^\s]+/i.test(u);
}

function pickBestMedia(items = []) {
  // items: [{url, resolution, format}]
  const byRes = (res) => items.find((x) => (x.resolution || "").toUpperCase() === res);
  const videos = items.filter((x) => (x.format || "").toLowerCase() === "mp4");
  const photos = items.filter((x) => /(jpe?g|png|webp)/i.test(x.format || ""));
  const audios = items.filter((x) => (x.format || "").toLowerCase() === "mp3");

  // Prefer HD then SD for video
  let bestVideo = byRes("HD") || byRes("SD") || videos[0] || null;
  // If no video, use photo
  let bestPhoto = photos[0] || null;
  // Audio (optional extra)
  let bestAudio = audios[0] || null;

  return { bestVideo, bestPhoto, bestAudio };
}

function extFromFormat(fmt = "") {
  const f = (fmt || "").toLowerCase();
  if (["mp4", "mp3", "jpg", "jpeg", "png", "webp"].includes(f)) return f;
  // fallback sederhana
  if (/mp4/i.test(f)) return "mp4";
  if (/mp3/i.test(f)) return "mp3";
  if (/png/i.test(f)) return "png";
  if (/webp/i.test(f)) return "webp";
  return "jpg";
}

async function fetchFacebook(url) {
  const { data } = await axios.get("https://api.siputzx.my.id/api/d/facebook", {
    params: { url },
    timeout: 25_000,
  });
  return data;
}

async function handle(sock, messageInfo) {
  const { remoteJid, message, content, prefix, command } = messageInfo;

  try {
    // Validasi input
    if (!content?.trim()) {
      return sendMessageWithQuote(
        sock,
        remoteJid,
        message,
        `_⚠️ Format Penggunaan:_ \n\n_💬 Contoh:_ _*${prefix + command} https://www.facebook.com/share/r/12BFZAtjpS8/*_`
      );
    }
    if (!isURL(content) || !isFacebookUrl(content)) {
      return sendMessageWithQuote(sock, remoteJid, message, `_⚠️ Link Facebook tidak valid_`);
    }

    // Reaksi loading
    await sock.sendMessage(remoteJid, { react: { text: "⏳", key: message.key } });

    // Panggil API baru
    const api = await fetchFacebook(content);
    if (!api?.status || !api?.data || !Array.isArray(api.data.data)) {
      throw new Error("Respons server tidak sesuai atau kosong.");
    }

    const items = api.data.data;
    if (items.length === 0) {
      throw new Error("Tidak ada media yang ditemukan untuk tautan tersebut.");
    }

    const { bestVideo, bestPhoto, bestAudio } = pickBestMedia(items);
    const caption = mess?.general?.success || "Berhasil ✔️";

    // Kirim prioritas: Video > Photo
    if (bestVideo?.url) {
      const vExt = extFromFormat(bestVideo.format);
      const vBuf = await downloadToBuffer(bestVideo.url, vExt);
      await sock.sendMessage(
        remoteJid,
        { video: vBuf, mimetype: "video/mp4", caption },
        { quoted: message }
      );
    } else if (bestPhoto?.url) {
      const pExt = extFromFormat(bestPhoto.format);
      const pBuf = await downloadToBuffer(bestPhoto.url, pExt);
      await sock.sendMessage(
        remoteJid,
        { image: pBuf, caption },
        { quoted: message }
      );
    } else {
      // Jika tidak ada video/foto, coba audio saja
      if (bestAudio?.url) {
        const aBuf = await downloadToBuffer(bestAudio.url, "mp3");
        await sock.sendMessage(
          remoteJid,
          { audio: aBuf, mimetype: "audio/mpeg", ptt: false },
          { quoted: message }
        );
      } else {
        throw new Error("Tidak ada media yang dapat dikirim (video/foto/audio).");
      }
    }

    // Jika ada audio tambahan & video/foto sudah terkirim, kirim juga audio sebagai bonus
    if (bestAudio?.url && (bestVideo?.url || bestPhoto?.url)) {
      try {
        const aBuf = await downloadToBuffer(bestAudio.url, "mp3");
        await sock.sendMessage(
          remoteJid,
          { audio: aBuf, mimetype: "audio/mpeg", ptt: false },
          { quoted: message }
        );
      } catch (e) {
        // tidak fatal
        console.error("Gagal mengirim audio tambahan:", e?.message || e);
      }
    }

    // Reaksi selesai
    await sock.sendMessage(remoteJid, { react: { text: "✅", key: message.key } });
  } catch (error) {
    logCustom("info", content, `ERROR-COMMAND-${command}.txt`);

    const errorMessage = `Maaf, terjadi kesalahan saat memproses permintaan Anda. Mohon coba lagi nanti.\n\nDetail Error: ${
      error?.message || error
    }`;
    await sendMessageWithQuote(sock, remoteJid, message, errorMessage);

    try {
      await sock.sendMessage(remoteJid, { react: { text: "❌", key: message.key } });
    } catch {}
  }
}

module.exports = {
  handle,
  Commands: ["fb", "facebook"],
  OnlyPremium: false,
  OnlyOwner: false,
  limitDeduction: 1,
};
