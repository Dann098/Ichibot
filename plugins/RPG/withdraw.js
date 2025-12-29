/**
 * ╔══════════════════════════════════════════════╗
 * ║           🏦 RPG WITHDRAW PLUGIN             ║
 * ╠══════════════════════════════════════════════╣
 * ║ Bot Name   : Ichibot                         ║
 * ║ Command    : .withdraw, .wd                  ║
 * ╚══════════════════════════════════════════════╝
 */

import { isRegistered, rpgDB, formatNumber } from "../../lib/rpg/index.js";

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content } = messageInfo;

    // Cek registrasi
    if (!isRegistered(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    const user = rpgDB.getUser(sender);
    if (!user) return;

    // Parse amount
    let amount;
    const arg = content.trim().toLowerCase();

    if (!arg) {
        await sock.sendMessage(
            remoteJid,
            {
                text: `💡 *Cara Penggunaan:*\n\n.withdraw <jumlah>\n.withdraw all\n\n🏦 Bank: ${formatNumber(user.bank)}\n💵 Cash: ${formatNumber(user.money)}`
            },
            { quoted: message }
        );
        return;
    }

    if (arg === "all" || arg === "semua") {
        amount = user.bank;
    } else {
        amount = parseInt(arg);
    }

    // Validasi
    if (isNaN(amount) || amount <= 0) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Masukkan jumlah yang valid!" },
            { quoted: message }
        );
        return;
    }

    if (amount > user.bank) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Saldo bank tidak cukup!\n\n🏦 Bank kamu: ${formatNumber(user.bank)}` },
            { quoted: message }
        );
        return;
    }

    // Process withdraw
    rpgDB.decrementField(sender, "bank", amount);
    rpgDB.incrementField(sender, "money", amount);
    await rpgDB.save();

    const newMoney = user.money + amount;
    const newBank = user.bank - amount;

    const response = `
╭───「 🏦 *WITHDRAW* 」───
│
│ ✅ Berhasil withdraw!
│
│ 💵 *Jumlah:* ${formatNumber(amount)}
│
│ ━━━ *Saldo Terbaru* ━━━
│ 💵 Cash: ${formatNumber(newMoney)}
│ 🏦 Bank: ${formatNumber(newBank)}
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
    Commands: ["withdraw", "wd"],
    OnlyPremium: false,
    OnlyOwner: false,
};
