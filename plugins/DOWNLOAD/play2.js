import ytDownloader from "../../lib/ytdlp.js";

/**
 * Play2 Plugin for Ichibot
 * Menggunakan youtubei.js (GRATIS, pure JavaScript!)
 * 
 * Tidak perlu Python atau external tools!
 * Cukup: npm install
 */

// Command yang di-handle oleh plugin ini
export const Commands = ["play2"];

// Fungsi kirim pesan dengan quote
async function sendMessageWithQuote(sock, remoteJid, message, text) {
    return sock.sendMessage(remoteJid, { text }, { quoted: message });
}

// Fungsi kirim reaksi
async function sendReaction(sock, message, reaction) {
    return sock.sendMessage(message.key.remoteJid, {
        react: { text: reaction, key: message.key },
    });
}

/**
 * Handler utama plugin
 */
export async function handle(sock, messageInfo) {
    const { remoteJid, message, content, prefix, command } = messageInfo;

    // Validasi input
    const query = content?.trim();
    if (!query) {
        return sendMessageWithQuote(
            sock,
            remoteJid,
            message,
            `_⚠️ Format Penggunaan:_ \n\n_💬 Contoh:_ _*${prefix + command} matahariku*_`
        );
    }

    try {
        await sendReaction(sock, message, "⏰");

        let videoUrl = query;
        let videoInfo = null;

        // Cek apakah input adalah URL
        const isUrl = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/i.test(query);

        if (!isUrl) {
            // Search dulu kalau bukan URL
            console.log("[Play2] Searching for:", query);
            videoInfo = await ytDownloader.searchVideo(query);
            videoUrl = videoInfo.url;
            console.log("[Play2] Found:", videoInfo.title);
        }

        // Format info video
        const caption = `*━━━━『 P L A Y 2 』━━━━*

🎧 *Title:* ${videoInfo?.title || 'Loading...'}
👤 *Author:* ${videoInfo?.author || 'Unknown'}
⏰ *Duration:* ${videoInfo?.duration || 'N/A'}
👁️ *Views:* ${videoInfo?.views?.toLocaleString?.() || videoInfo?.views || 'N/A'}

⏳ *Downloading audio...*`;

        // Kirim info dengan thumbnail
        if (videoInfo?.thumbnail) {
            await sock.sendMessage(
                remoteJid,
                { image: { url: videoInfo.thumbnail }, caption },
                { quoted: message }
            );
        } else {
            await sendMessageWithQuote(sock, remoteJid, message, caption);
        }

        // Download audio via youtubei.js
        console.log("[Play2] Downloading audio via youtubei.js...");
        const audioBuffer = await ytDownloader.downloadAudioStream(videoUrl);
        console.log("[Play2] Buffer size:", audioBuffer?.length || 0, "bytes");

        // Kirim audio
        await sock.sendMessage(
            remoteJid,
            {
                audio: audioBuffer,
                fileName: `yt.mp3`,
                mimetype: "audio/mp4",
                ptt: false
            },
            { quoted: message }
        );

        await sendReaction(sock, message, "✅");

    } catch (error) {
        console.error("[Play2 Error]:", error);
        await sendReaction(sock, message, "❌");

        return sendMessageWithQuote(
            sock,
            remoteJid,
            message,
            `⚠️ _Terjadi kesalahan:_ ${error.message || "Silakan coba lagi nanti."}`
        );
    }
}

export default {
    handle,
    Commands: ["play2"],
    OnlyPremium: false,
    OnlyOwner: false,
    limitDeduction: 1,
};
