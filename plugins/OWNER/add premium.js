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
    console.error("[AddPrem] Error:", error);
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
      const tex =
        `_⚠️ Format: *${prefix + command} @user 30*_\n\n` +
        `_💬 Contoh: *${prefix + command} @tag 30*_`;

      return sock.sendMessage(remoteJid, { text: tex }, { quoted: message });
    }

    const args = content.trim().split(/\s+/);
    let targetJid = null;
    let jumlahHariPremium = null;

    // Prioritas: mention > quoted > text input
    if (mentionedJid && mentionedJid.length > 0) {
      targetJid = mentionedJid[0];
      jumlahHariPremium = args.find(a => !a.includes("@") && !isNaN(parseInt(a)));
    } else if (isQuoted && quotedMessage?.sender) {
      targetJid = quotedMessage.sender;
      jumlahHariPremium = args[0];
    } else {
      const nomorHp = args[0];
      jumlahHariPremium = args[1];

      const dataUsers = await findUser(nomorHp);
      if (dataUsers) {
        targetJid = dataUsers[1]?.aliases?.[0] || nomorHp;
      }
    }

    // Validasi input
    if (!targetJid || !jumlahHariPremium || isNaN(jumlahHariPremium)) {
      const tex = `⚠️ _Pastikan format yang benar:_\n\n.addprem @user 30\n.addprem 628xxx 30`;
      return await sock.sendMessage(
        remoteJid,
        { text: tex },
        { quoted: message }
      );
    }

    // Coba cari user langsung
    let dataUsers = await findUser(targetJid);

    // Jika tidak ditemukan, coba link dari participant list
    if (!dataUsers && isGroup) {
      console.log("[AddPrem] User not found, trying to link from participants...");
      dataUsers = await tryLinkFromParticipants(sock, remoteJid, targetJid);
    }

    // Jika masih tidak ditemukan
    if (!dataUsers) {
      return await sock.sendMessage(
        remoteJid,
        {
          text: `⚠️ _Pengguna tidak ditemukan._\n\n💡 *Kemungkinan penyebab:*\nUser belum pernah chat di grup ini.\n\n*Solusi:*\nMinta user chat dulu, lalu coba lagi.`,
        },
        { quoted: message }
      );
    }

    const [docId, userData] = dataUsers;
    const targetNumber = targetJid.split("@")[0];

    // Hitung waktu premium baru dari hari ini
    const currentDate = new Date();
    const addedPremiumTime = currentDate.setDate(
      currentDate.getDate() + parseInt(jumlahHariPremium)
    );

    // Update data premium pengguna
    userData.premium = new Date(addedPremiumTime).toISOString();

    // Update data pengguna di database
    await updateUser(targetJid, userData);

    // Tampilkan pesan bahwa premium sudah ditambahkan
    const premiumEndDate = new Date(addedPremiumTime);
    const responseText = `✅ *Premium Ditambahkan!*\n\n👤 User: @${targetNumber}\n📅 Durasi: ${jumlahHariPremium} hari\n⏰ Berakhir: ${premiumEndDate.toLocaleString("id-ID")}`;

    await sock.sendMessage(
      remoteJid,
      {
        text: responseText,
        mentions: [targetJid]
      },
      { quoted: message }
    );
  } catch (error) {
    console.error("Error processing premium addition:", error);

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
  Commands: ["addprem", "addpremium"],
  OnlyPremium: false,
  OnlyOwner: true,
};
