import config from "../../config.js";
import { sendImageAsSticker } from "../../lib/exif.js";
import { logCustom } from "../../lib/logger.js";
import axios from "axios";
import FormData from "form-data";

async function handle(sock, messageInfo) {
  const { remoteJid, message, content, isQuoted, prefix, command } =
    messageInfo;

  try {
    const text =
      content && content.trim() !== "" ? content : isQuoted?.text ?? null;

    if (!text) {
      await sock.sendMessage(
        remoteJid,
        {
          text: `_⚠️ Format Penggunaan:_ \n\n_💬 Contoh:_ _*${
            prefix + command
          } brat*_`,
        },
        { quoted: message }
      );
      return;
    }

    await sock.sendMessage(remoteJid, {
      react: { text: "⏰", key: message.key },
    });

    const sanitizedContent = encodeURIComponent(
      text.trim().replace(/\n+/g, " ")
    );

    // 🔥 Fetch dari API baru
    let buffer = false;
    try {
      const url = `https://api.siputzx.my.id/api/m/brat?text=${sanitizedContent}`;

      const response = await axios.get(url, {
        responseType: "arraybuffer",
      });

      buffer = response.data;
    } catch (err) {
      console.log("API ERROR:", err);
      buffer = false;
    }

    const options = {
      packname: config.sticker_packname,
      author: config.sticker_author,
    };

    if (buffer) {
      await sendImageAsSticker(sock, remoteJid, buffer, options, message);
    } else {
      await sock.sendMessage(
        remoteJid,
        {
          text: "❌ Terjadi kesalahan pada API. Coba lagi.",
        },
        { quoted: message }
      );
    }
  } catch (error) {
    logCustom("info", content, `ERROR-COMMAND-${command}.txt`);
    const errorMessage = `Maaf, terjadi kesalahan.\n\nError: ${error.message}`;
    await sock.sendMessage(
      remoteJid,
      {
        text: errorMessage,
      },
      { quoted: message }
    );
  }
}

export default {
  handle,
  Commands: ["brat"],
  OnlyPremium: false,
  OnlyOwner: false,
  limitDeduction: 1,
};
