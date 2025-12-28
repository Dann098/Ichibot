/**
 * ╔══════════════════════════════════════════════╗
 * ║           💸 RPG TRANSFER PLUGIN             ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .transfer, .tf                  ║
 * ║ Support    : Mention, Reply, Username RPG    ║
 * ║ Auto-link  : @lid dari participant list      ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber } from "../../lib/rpg/index.js";
import { findUser, findUserByRpgName, addAlias, saveUsers } from "../../lib/users.js";
import { getGroupMetadata } from "../../lib/cache.js";

// Tax rate untuk transfer besar (>10000)
const TAX_THRESHOLD = 10000;
const TAX_RATE = 0.02; // 2%
const MIN_TRANSFER = 100;

/**
 * Coba link alias dari participant list
 */
async function tryLinkFromParticipants(sock, remoteJid, targetJid) {
    if (!remoteJid.endsWith("@g.us")) return null;

    try {
        const metadata = await getGroupMetadata(sock, remoteJid);
        if (!metadata?.participants) return null;

        console.log("[Transfer] Looking for:", targetJid);

        for (const participant of metadata.participants) {
            // participant.id = @lid format
            // participant.phoneNumber = @s.whatsapp.net format
            const lidFormat = participant.id;
            const phoneFormat = participant.phoneNumber;

            // Cek apakah targetJid cocok dengan salah satu format
            if (lidFormat === targetJid || phoneFormat === targetJid) {
                console.log("[Transfer] MATCH! lid:", lidFormat, "phone:", phoneFormat);

                // Cari user di DB dengan salah satu format
                let existingUser = findUser(phoneFormat) || findUser(lidFormat);

                if (existingUser) {
                    const [, userData] = existingUser;
                    const primaryJid = userData.aliases?.[0];

                    // Link KEDUA format ke user
                    if (lidFormat && !userData.aliases.includes(lidFormat)) {
                        addAlias(primaryJid, lidFormat);
                        console.log("[Transfer] Linked @lid:", lidFormat);
                    }
                    if (phoneFormat && !userData.aliases.includes(phoneFormat)) {
                        addAlias(primaryJid, phoneFormat);
                        console.log("[Transfer] Linked phone:", phoneFormat);
                    }

                    await saveUsers();

                    // Re-fetch user - sekarang pasti ketemu
                    return findUser(targetJid);
                } else {
                    console.log("[Transfer] User not in DB. Phone:", phoneFormat);
                }
            }
        }

        console.log("[Transfer] No participant match found");
    } catch (error) {
        console.error("[Transfer] Error:", error);
    }

    return null;
}

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content, mentionedJid, isQuoted, quotedMessage, isGroup } = messageInfo;

    // Cek registrasi sender
    if (!rpgDB.hasUser(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg <nama>* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    const senderRpg = rpgDB.getUser(sender);
    const senderResult = findUser(sender);
    if (!senderResult) return;
    const [senderId] = senderResult;

    // Parse arguments
    const args = content.trim().split(/\s+/);

    // Tentukan target dan amount
    let targetJid = null;
    let targetResult = null;
    let amount = null;

    // Prioritas: mention > reply > nama RPG
    if (mentionedJid && mentionedJid.length > 0) {
        targetJid = mentionedJid[0];

        // Coba cari user langsung
        targetResult = findUser(targetJid);

        // Jika tidak ditemukan, coba link dari participant list
        if (!targetResult && isGroup) {
            console.log("[Transfer] User not found, trying to link from participants...");
            targetResult = await tryLinkFromParticipants(sock, remoteJid, targetJid);
        }

        // Jika masih tidak ditemukan, coba cari via nama RPG
        if (!targetResult && args.length >= 1) {
            const rpgName = args[0].replace("@", "");
            targetResult = findUserByRpgName(rpgName);
        }

        amount = parseInt(args.find(a => !a.includes("@") && !isNaN(parseInt(a))));

    } else if (isQuoted && quotedMessage?.sender) {
        targetJid = quotedMessage.sender;
        targetResult = findUser(targetJid);

        if (!targetResult && isGroup) {
            targetResult = await tryLinkFromParticipants(sock, remoteJid, targetJid);
        }

        amount = parseInt(args[0]);

    } else if (args.length >= 2) {
        // Via nama RPG: .tf namaRpg 1000
        const rpgName = args[0];
        amount = parseInt(args[1]);

        targetResult = findUserByRpgName(rpgName);
        if (targetResult) {
            targetJid = targetResult[1]?.aliases?.[0];
        }
    }

    // Tampilkan help jika tidak ada target
    if (!targetJid && !targetResult) {
        await sock.sendMessage(
            remoteJid,
            {
                text: `💡 *Cara Penggunaan:*\n\n*Via Mention:*\n.tf @user 1000\n\n*Via Reply:*\n(reply pesan user) .tf 1000\n\n*Via Nama RPG:*\n.tf namaRpg 1000\n\n💵 Cash kamu: ${formatNumber(senderRpg.money)}\n\n📌 *Info:*\n- Minimum transfer: ${formatNumber(MIN_TRANSFER)}\n- Tax 2% untuk transfer > ${formatNumber(TAX_THRESHOLD)}`
            },
            { quoted: message }
        );
        return;
    }

    // Cek apakah target ditemukan
    if (!targetResult) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ User tidak ditemukan!\n\n💡 *Solusi:*\nGunakan nama RPG: *.tf namaRpg 1000*\n\n_User yang terdaftar bisa dicek dengan .lb_` },
            { quoted: message }
        );
        return;
    }

    const [targetId, targetUserData] = targetResult;
    const targetNumber = targetJid?.split("@")[0] || targetUserData.aliases?.[0]?.split("@")[0];

    // Cek apakah target punya RPG data
    if (!targetUserData.rpg?.registered) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ User *${targetUserData.rpg?.name || targetUserData.username || 'tersebut'}* belum terdaftar di RPG!\n\n_Minta user tersebut untuk register dengan .rpg <nama> terlebih dahulu._` },
            { quoted: message }
        );
        return;
    }

    const targetRpg = targetUserData.rpg;

    // Validasi tidak transfer ke diri sendiri
    if (targetId === senderId) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Tidak bisa transfer ke diri sendiri!" },
            { quoted: message }
        );
        return;
    }

    // Validasi amount
    if (!amount || isNaN(amount) || amount <= 0) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Masukkan jumlah yang valid!\n\nContoh:\n.tf @user 1000\n.tf namaRpg 1000" },
            { quoted: message }
        );
        return;
    }

    if (amount < MIN_TRANSFER) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Minimum transfer: ${formatNumber(MIN_TRANSFER)}` },
            { quoted: message }
        );
        return;
    }

    // Calculate tax
    let tax = 0;
    if (amount > TAX_THRESHOLD) {
        tax = Math.floor(amount * TAX_RATE);
    }
    const totalDeduction = amount + tax;

    if (totalDeduction > senderRpg.money) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Uang tidak cukup!\n\n💵 Cash: ${formatNumber(senderRpg.money)}\n💸 Dibutuhkan: ${formatNumber(totalDeduction)} (termasuk tax ${formatNumber(tax)})` },
            { quoted: message }
        );
        return;
    }

    // Process transfer
    const senderActualJid = senderResult[1]?.aliases?.[0] || sender;
    const targetActualJid = targetUserData.aliases?.[0] || targetJid;

    rpgDB.decrementField(senderActualJid, "money", totalDeduction);
    rpgDB.incrementField(targetActualJid, "money", amount);
    rpgDB.incrementField(senderActualJid, "stats.totalSpent", totalDeduction);
    rpgDB.incrementField(targetActualJid, "stats.totalEarned", amount);

    await rpgDB.save();

    const newSenderMoney = senderRpg.money - totalDeduction;

    let response = `
╭───「 💸 *TRANSFER* 」───
│
│ ✅ Transfer Berhasil!
│
│ 👤 Penerima: *${targetRpg.name}*
│ 💵 Jumlah: ${formatNumber(amount)}`;

    if (tax > 0) {
        response += `\n│ 📊 Tax (2%): ${formatNumber(tax)}`;
    }

    response += `
│
│ ━━━ *Saldo Kamu* ━━━
│ 💵 Cash: ${formatNumber(newSenderMoney)}
│
╰───────────────────`.trim();

    await sock.sendMessage(
        remoteJid,
        { text: response },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["transfer", "tf"],
    OnlyPremium: false,
    OnlyOwner: false,
};
