import {
  downloadQuotedMedia,
  downloadMedia,
  reply,
  uploadTmpFile,
  isURL,
} from "../../lib/utils.js";

import fs from "fs";
import path from "path";
import axios from "axios";
import mess from "../../strings.js";

function extractUploadedUrl(uploadRes) {
  if (!uploadRes) return null;

  // Jika response langsung string (URL)
  if (typeof uploadRes === "string") {
    return isURL(uploadRes) ? uploadRes : null;
  }

  // Coba ambil dari berbagai kemungkinan struktur
  const candidates = [
    uploadRes?.data?.url,
    uploadRes?.data?.link,
    uploadRes?.data?.download,
    uploadRes?.url,
    uploadRes?.link,
    uploadRes?.result?.url,
    uploadRes?.result?.link,
    uploadRes?.result,
    uploadRes?.data, // kadang data = url string
  ];

  for (const c of candidates) {
    if (typeof c === "string" && isURL(c)) return c;
  }

  return null;
}

async function fetchUpscaledBuffer(imageUrl, scale = 2) {
  const apiUrl =
    `https://api.siputzx.my.id/api/iloveimg/upscale` +
    `?image=${encodeURIComponent(imageUrl)}&scale=${encodeURIComponent(scale)}`;

  const res = await axios.get(apiUrl, {
    responseType: "arraybuffer",
    timeout: 45000,
    validateStatus: () => true, // biar kita bisa baca body error
  });

  // Kalau error HTTP, coba tampilkan body pendek (kalau ada)
  if (res.status >= 400) {
    let body = "";
    try {
      body = Buffer.from(res.data || "").toString("utf8").trim();
    } catch {
      body = "";
    }
    throw new Error(
      `API error (${res.status})${body ? `: ${body.slice(0, 200)}` : ""}`
    );
  }

  const contentType = String(res.headers?.["content-type"] || "").toLowerCase();

  // Banyak API mengembalikan JSON yang berisi URL hasil.
  if (contentType.includes("application/json") || contentType.includes("text/json")) {
    const text = Buffer.from(res.data).toString("utf8");
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error("Respon API JSON tidak valid.");
    }

    const resultUrl =
      json?.data?.url ||
      json?.data?.result ||
      json?.data?.download ||
      json?.data?.link ||
      json?.url ||
      json?.result ||
      json?.link;

    if (typeof resultUrl === "string" && isURL(resultUrl)) {
      const imgRes = await axios.get(resultUrl, {
        responseType: "arraybuffer",
        timeout: 45000,
      });
      return Buffer.from(imgRes.data);
    }

    // Fallback jika API mengembalikan base64
    const b64 = json?.data?.base64 || json?.base64 || json?.data?.image;
    if (typeof b64 === "string" && b64.length > 100) {
      const cleaned = b64.replace(/^data:.*;base64,/, "");
      return Buffer.from(cleaned, "base64");
    }

    throw new Error(`Format respon API tidak dikenali: ${text.slice(0, 200)}`);
  }

  // Kalau bukan JSON, anggap langsung file image/binary.
  return Buffer.from(res.data);
}

async function handle(sock, messageInfo) {
  const { m, remoteJid, message, content, prefix, command, type, isQuoted } =
    messageInfo;

  // Supaya bisa dibersihkan di blok finally tanpa re-download
  let tmpPath = null;

  try {
    // Boleh juga pakai URL langsung:
    // .hd2 https://example.com/image.jpg
    const arg = (content || "").trim();
    let imageUrl = isURL(arg) ? arg : null;

    // default sesuai request: scale=2
    const scale = 2;

    const mediaType = isQuoted ? isQuoted.type : type;
    if (!imageUrl && mediaType !== "image") {
      return await reply(
        m,
        `⚠️ _Kirim/Balas gambar dengan caption *${prefix + command}*_`
      );
    }

    // Reaksi loading
    await sock.sendMessage(remoteJid, {
      react: { text: "⏰", key: message.key },
    });

    // Jika user tidak mengirim URL, upload dulu gambar agar dapat URL publik
    if (!imageUrl) {
      const fileName = isQuoted
        ? await downloadQuotedMedia(message)
        : await downloadMedia(message);

      if (!fileName) throw new Error("Gagal mengunduh media.");

      tmpPath = path.join(process.cwd(), "tmp", fileName);
      if (!fs.existsSync(tmpPath)) {
        throw new Error("File media tidak ditemukan setelah diunduh.");
      }

      const uploadRes = await uploadTmpFile(tmpPath, "1hour");
      imageUrl = extractUploadedUrl(uploadRes);

      if (!imageUrl) {
        throw new Error(
          "Upload gagal atau URL tidak ditemukan. Pastikan ukuran file tidak terlalu besar."
        );
      }
    }

    const outBuffer = await fetchUpscaledBuffer(imageUrl, scale);

    if (!Buffer.isBuffer(outBuffer) || outBuffer.length < 50) {
      throw new Error("Output gambar kosong / tidak valid.");
    }

    await sock.sendMessage(
      remoteJid,
      {
        image: outBuffer,
        caption: mess?.general?.success || "✅ Sukses.",
      },
      { quoted: message }
    );
  } catch (error) {
    const msg =
      typeof error?.message === "string" ? error.message : String(error);
    await reply(m, `_Terjadi kesalahan saat memproses gambar._\n\nERROR: ${msg}`);
  } finally {
    // Bersihkan file tmp kalau ada
    try {
      if (tmpPath && fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // ignore
    }
  }
}

export default {
  handle,
  Commands: ["hd2"],
  OnlyPremium: false,
  OnlyOwner: false,
  limitDeduction: 1,
};
