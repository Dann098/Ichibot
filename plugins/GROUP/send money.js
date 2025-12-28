import { findUser, updateUser, addAlias, saveUsers } from "../../lib/users.js";
import { convertToJid } from "../../lib/utils.js";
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
    console.error("[SendMoney] Error:", error);
  }

  return null;
}

async function handle(sock, messageInfo) {
  const { remoteJid, message, content, sender, command, prefix, mentionedJid, isGroup } = messageInfo;

  // Validasi input kosong
  if (!content || content.trim() === "") {
    return await sock.sendMessage(
      remoteJid,
      {
        text: `⚠️ _Masukkan format yang valid_\n\n_Contoh: *${prefix + command} @tag 50*_`,
      },
      { quoted: message }
    );
  }

  try {
    const args = content.trim().split(/\s+/);

    let targetJid = null;
    let moneyToSend = null;

    // Prioritas: mention > text input
    if (mentionedJid && mentionedJid.length > 0) {
      targetJid = mentionedJid[0];
      moneyToSend = parseInt(args.find(a => !a.includes("@") && !isNaN(parseInt(a))), 10);
    } else if (args.length >= 2) {
      const target = args[0];
      targetJid = await convertToJid(sock, target);
      moneyToSend = parseInt(args[1], 10);
    }

    if (!targetJid) {
      return await sock.sendMessage(
        remoteJid,
        {
          text: `⚠️ _Format tidak valid. Contoh:_ *${prefix + command} @tag 50*`,
        },
        { quoted: message }
      );
    }

    // Validasi jumlah money
    if (isNaN(moneyToSend) || moneyToSend <= 0) {
      return await sock.sendMessage(
        remoteJid,
        {
          text: `⚠️ _Jumlah money harus berupa angka positif_\n\n_Contoh: *${prefix + command} @tag 50*_`,
        },
        { quoted: message }
      );
    }

    // Ambil nomor untuk perbandingan
    const targetNumber = targetJid.split("@")[0];
    const senderNumber = sender.split("@")[0];

    // Validasi: Tidak bisa mengirim ke diri sendiri
    if (targetNumber === senderNumber) {
      return await sock.sendMessage(
        remoteJid,
        { text: `⚠️ _Anda tidak bisa mengirim money ke nomor Anda sendiri._` },
        { quoted: message }
      );
    }

    // Ambil data pengguna pengirim
    const senderData = await findUser(sender);
    if (!senderData) {
      return await sock.sendMessage(
        remoteJid,
        { text: `⚠️ _Anda belum terdaftar._` },
        { quoted: message }
      );
    }

    const [docId1, userData1] = senderData;

    // Validasi apakah pengirim memiliki cukup money
    if ((userData1.money || 0) < moneyToSend) {
      return await sock.sendMessage(
        remoteJid,
        {
          text: `⚠️ _Money Anda tidak cukup untuk mengirim ${moneyToSend} money._`,
        },
        { quoted: message }
      );
    }

    // Ambil data penerima
    let receiverData = await findUser(targetJid);

    // Jika tidak ditemukan, coba link dari participant list
    if (!receiverData && isGroup) {
      receiverData = await tryLinkFromParticipants(sock, remoteJid, targetJid);
    }

    if (!receiverData) {
      return await sock.sendMessage(
        remoteJid,
        { text: `⚠️ _Pengguna tersebut tidak ditemukan._\n\n_Pastikan user sudah pernah chat di grup ini._` },
        { quoted: message }
      );
    }

    const [docId2, userData2] = receiverData;

    // Update money pengguna pengirim dan penerima
    await updateUser(sender, { money: (userData1.money || 0) - moneyToSend });
    await updateUser(targetJid, { money: (userData2.money || 0) + moneyToSend });

    // Kirim pesan berhasil
    return await sock.sendMessage(
      remoteJid,
      {
        text: `✅ _Berhasil mengirim ${moneyToSend} money ke @${targetNumber}._\n\nKetik *.me* untuk melihat detail akun Anda.`,
        mentions: [targetJid]
      },
      { quoted: message }
    );
  } catch (error) {
    console.error("Terjadi kesalahan:", error);

    return await sock.sendMessage(
      remoteJid,
      {
        text: `⚠️ Terjadi kesalahan saat memproses permintaan Anda. Silakan coba lagi nanti.`,
      },
      { quoted: message }
    );
  }
}

export default {
  handle,
  Commands: ["sendmoney"],
  OnlyPremium: false,
  OnlyOwner: false,
};
