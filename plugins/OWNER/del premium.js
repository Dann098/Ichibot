import { findUser, updateUser, addAlias, saveUsers } from "../../lib/users.js";
import { getGroupMetadata } from "../../lib/cache.js";

/**
 * Coba link alias dari participant list
 */
async function tryLinkFromParticipants(sock, remoteJid, targetJid) {
  if (!remoteJid.endsWith("@g.us")) return null;

  try {
    const metadata = await getGroupMetadata(sock, remoteJid);
    if (!metadata?.participants) return null;

    for (const participant of metadata.participants) {
      const lidFormat = participant.id;
      const phoneFormat = participant.phoneNumber;

      if (lidFormat === targetJid || phoneFormat === targetJid) {
        let existingUser = findUser(phoneFormat) || findUser(lidFormat);

        if (existingUser) {
          const [, userData] = existingUser;
          const primaryJid = userData.aliases?.[0];

          if (lidFormat && !userData.aliases.includes(lidFormat)) {
            addAlias(primaryJid, lidFormat);
          }
          if (phoneFormat && !userData.aliases.includes(phoneFormat)) {
            addAlias(primaryJid, phoneFormat);
          }

          await saveUsers();
          return findUser(targetJid);
        }
      }
    }
  } catch (error) {
    console.error("[DelPrem] Error:", error);
  }

  return null;
}

async function handle(sock, messageInfo) {
  const {
    remoteJid,
    message,
    sender,
    mentionedJid,
    isQuoted,
    quotedMessage,
    content,
    prefix,
    command,
    senderType,
    isGroup,
  } = messageInfo;

  try {
    // Validasi input
    if (!content?.trim() && !mentionedJid?.length && !isQuoted) {
      const tex = `_⚠️ Format Penggunaan:_\n\n_💬 Contoh:_\n• *${prefix + command} @user*\n• *${prefix + command} 6285246154386*`;
      return await sock.sendMessage(
        remoteJid,
        { text: tex },
        { quoted: message }
      );
    }

    let targetJid = null;
    let targetNumber = null;

    // Prioritas: mention > quoted > text input
    if (mentionedJid && mentionedJid.length > 0) {
      targetJid = mentionedJid[0];
      targetNumber = targetJid.split("@")[0];
    } else if (isQuoted && quotedMessage?.sender) {
      targetJid = quotedMessage.sender;
      targetNumber = targetJid.split("@")[0];
    } else {
      targetNumber = content.replace(/\D/g, "");
    }

    if (!targetNumber) {
      return await sock.sendMessage(
        remoteJid,
        { text: "⚠️ _Masukkan nomor yang valid_" },
        { quoted: message }
      );
    }

    // Coba cari user langsung
    let dataUsers = await findUser(targetJid || targetNumber);

    // Jika tidak ditemukan, coba link dari participant list
    if (!dataUsers && isGroup && targetJid) {
      dataUsers = await tryLinkFromParticipants(sock, remoteJid, targetJid);
    }

    if (!dataUsers) {
      return await sock.sendMessage(
        remoteJid,
        { text: `⚠️ _User tidak ditemukan._\n\n_Pastikan user sudah pernah chat di grup ini._` },
        { quoted: message }
      );
    }

    const [docId, userData] = dataUsers;

    // Hapus premium
    userData.premium = null;

    // Update data pengguna di database
    await updateUser(targetJid || targetNumber, userData);

    const responseText = `✅ *Premium Dihapus!*\n\n👤 User: @${targetNumber}\n📅 Status: Sudah bukan premium`;

    await sock.sendMessage(
      remoteJid,
      {
        text: responseText,
        mentions: targetJid ? [targetJid] : []
      },
      { quoted: message }
    );
  } catch (error) {
    console.error("Error processing premium deletion:", error);

    await sock.sendMessage(
      remoteJid,
      {
        text: "❌ Terjadi kesalahan saat memproses data. Silakan coba lagi nanti.",
      },
      { quoted: message }
    );
  }
}

export default {
  handle,
  Commands: ["delprem", "delpremium"],
  OnlyPremium: false,
  OnlyOwner: true,
};
