import { registerUser, findUser, updateUser, isOwner, addAlias, saveUsers } from "../lib/users.js";
import { SLRcheckMessage } from "../lib/slr.js";
import {
  findGroup,
  addGroup,
  isUserBlocked,
  isFiturBlocked,
} from "../lib/group.js";
import { logWithTime, warning, logTracking } from "../lib/utils.js";
import mess from "../strings.js";
import { getGroupMetadata } from "../lib/cache.js";

const notifiedUsers = new Set();

/**
 * Mencoba link @lid dan @s.whatsapp.net dari participant list
 * Ini penting karena WhatsApp menggunakan 2 format berbeda
 */
async function tryLinkAliasFromParticipants(sock, remoteJid, targetJid) {
  if (!remoteJid.endsWith("@g.us")) return null;

  try {
    const metadata = await getGroupMetadata(sock, remoteJid);
    if (!metadata?.participants) return null;

    for (const participant of metadata.participants) {
      // participant.id = @lid format
      // participant.phoneNumber = @s.whatsapp.net format
      const lidFormat = participant.id;
      const phoneFormat = participant.phoneNumber;

      if (lidFormat === targetJid || phoneFormat === targetJid) {
        // Cari user dengan phoneNumber (format yang biasanya tersimpan di DB)
        const existingUser = findUser(phoneFormat) || findUser(lidFormat);

        if (existingUser) {
          const [, userData] = existingUser;
          const primaryJid = userData.aliases?.[0];

          // Link kedua format
          if (lidFormat && !userData.aliases.includes(lidFormat)) {
            addAlias(primaryJid, lidFormat);
            console.log(`[UsersHandle] Linked @lid: ${lidFormat}`);
          }
          if (phoneFormat && !userData.aliases.includes(phoneFormat)) {
            addAlias(primaryJid, phoneFormat);
          }

          await saveUsers();
          return existingUser;
        }
      }
    }
  } catch (error) {
    console.error("[UsersHandle] Error:", error);
  }

  return null;
}

async function process(sock, messageInfo) {
  const {
    remoteJid,
    sender,
    isGroup,
    pushName,
    command,
    message,
    mentionedJid,
  } = messageInfo;

  if (!sender) return true; // Sender tidak valid

  try {
    const selfChecker = await findGroup("owner");
    if (selfChecker && command != "public") {
      console.log("BOT SEDANG SELF");
      logWithTime("System", `BOT SEDANG DI SELF`);
      if (isOwner(sender)) {
        return true;
      }
      return false;
    }

    // Mencari pengguna
    const user = await findUser(sender);

    // === AUTO LINK ALIAS DARI PARTICIPANT LIST ===
    // Jika di grup, coba link JID lain dari participant list
    if (isGroup && user) {
      try {
        await tryLinkAliasFromParticipants(sock, remoteJid, sender);
      } catch (e) {
        // Ignore error, ini hanya optimisasi
      }
    }

    if (isGroup) {
      // cek jika di grup
      const dataGrub = await findGroup(remoteJid);
      if (!dataGrub) {
        // Menambahkan grup jika belum ada
        await addGroup(remoteJid, {
          fitur: {
            antilink: false,
            antilinkv2: false,
            antilinkwa: false,
            antilinkwav2: false,
            badword: false,
            antidelete: false,
            antiedit: false,
            antigame: false,
            antifoto: false,
            antivideo: false,
            antiaudio: false,
            antidocument: false,
            antikontak: false,
            antisticker: false,
            antipolling: false,
            antispamchat: false,
            antivirtex: false,
            antiviewonce: false,
            autoai: false,
            autosimi: false,
            autorusuh: false,
            welcome: false,
            left: false,
            promote: false,
            demote: false,
            onlyadmin: false,
            mute: false,
            detectblacklist: false,
            waktusholat: false,
            antibot: false,
            antitagsw: false,
            antitagsw2: false,
            antitagmeta: false,
            antitagmeta2: false,
          },
          userBlock: [],
        });
      }

      // cek user ban di grub ini
      const isBaned = await isUserBlocked(remoteJid, sender);

      if (isBaned) {
        const notifKey = `ban-${remoteJid}-${sender}`;
        if (!notifiedUsers.has(notifKey)) {
          notifiedUsers.add(notifKey);
          logTracking(`User Handler - ban-${remoteJid}-${sender}`);
          await sock.sendMessage(
            remoteJid,
            { text: mess.general.isBaned },
            { quoted: message }
          );
        }

        warning(pushName, `User sedang di ban di grub ini`);
        return false;
      }

      // cek fitur ban di grub ini
      const isBlockFitur = await isFiturBlocked(remoteJid, command);
      if (isBlockFitur) {
        const notifKey = `fiturblocked-${remoteJid}-${command}`;
        if (!notifiedUsers.has(notifKey)) {
          notifiedUsers.add(notifKey);
          logTracking(`User Handler - fiturblocked-${remoteJid}-${command}`);
          await sock.sendMessage(
            remoteJid,
            { text: mess.general.fiturBlocked },
            { quoted: message }
          );
        }

        warning(pushName, `Fitur sedang di ban di grub ini`);
        return false;
      }

      if (mentionedJid?.length > 0) {
        const isSlr = await SLRcheckMessage(remoteJid);
        if (isSlr) {
          const groupMetadata = await getGroupMetadata(sock, remoteJid);
          const participants = groupMetadata.participants;
          const isAdmin = participants.some(
            (participant) =>
              participant.id === mentionedJid[0] && participant.admin
          );
          if (isAdmin) {
            logTracking(`User Handler - SLR Fitur on`);
            await sock.sendMessage(
              remoteJid,
              { text: isSlr },
              { quoted: message }
            );
            return;
          }
        }

        // === AUTO LINK MENTIONED USER ===
        // Coba link alias untuk user yang di-mention
        for (const mentioned of mentionedJid) {
          await tryLinkAliasFromParticipants(sock, remoteJid, mentioned);
        }
      }
    }
    if (user) {
      const [docId, userData] = user;

      const status = userData.status;
      if (status === "block") {
        // user di block
        const notifKey = `block-${sender}`;
        if (!notifiedUsers.has(notifKey)) {
          notifiedUsers.add(notifKey); // Tandai sudah diberi notifikasi
          logTracking(`User Handler - block-${sender}`);
          await sock.sendMessage(
            remoteJid,
            { text: mess.general.isBlocked },
            { quoted: message }
          );
        }

        warning(pushName, `User sedang di block`);
        return false;
      }
      // Tambah level_cache, dan jika mencapai batas, naikkan level
      let { level, level_cache } = userData; // Destrukturisasi objek user

      level_cache += 1;

      // Naikkan level jika level_cache melebihi 100
      if (level_cache > 100) {
        level += 1; // Tambah level
        level_cache = 0; // Reset level_cache
      }

      await updateUser(sender, { level, level_cache });
    } else {
      try {
        // register otomatis
        const username = `user_${sender.toLowerCase()}`;
        const res = registerUser(sender, username);

        // Setelah register, coba link alias dari participant list
        if (isGroup) {
          await tryLinkAliasFromParticipants(sock, remoteJid, sender);
        }
      } catch (error) {
        console.log("GAGAL REGISTER OTOMATIS :", error);
      }
    }

    return true; // Lanjutkan ke plugin berikutnya
  } catch (error) {
    logWithTime("System", `Error dalam proses register`);
    return false; // Jika ada error, hentikan proses
  }
}

export { tryLinkAliasFromParticipants };

export default {
  name: "Users & Grub Handle",
  priority: 3,
  process,
};
