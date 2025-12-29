/**
 * ╔══════════════════════════════════════════════╗
 * ║           🏦 RPG DEPOSIT PLUGIN              ║
 * ╠══════════════════════════════════════════════╣
 * ║ Bot Name   : Ichibot                         ║
 * ║ Command    : .deposit, .dep                  ║
 * ╚══════════════════════════════════════════════╝
 */

import { isRegistered, rpgDB, formatNumber } from "../../lib/rpg/index.js";

// Bank limit berdasarkan level
function getBankLimit(level) {
    return 10000 + (level * 5000); // Base 10k + 5k per level
}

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

    const bankLimit = getBankLimit(user.level);
    const availableSpace = bankLimit - user.bank;

    // Parse amount
    let amount;
    const arg = content.trim().toLowerCase();

    if (!arg) {
        await sock.sendMessage(
            remoteJid,
            {
                text: `💡 *Cara Penggunaan:*\n\n.deposit <jumlah>\n.deposit all\n\n💵 Cash: ${formatNumber(user.money)}\n🏦 Bank: ${formatNumber(user.bank)}/${formatNumber(bankLimit)}\n📦 Space tersedia: ${formatNumber(availableSpace)}`
            },
            { quoted: message }
        );
        return;
    }

    if (arg === "all" || arg === "semua") {
        amount = Math.min(user.money, availableSpace);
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

    if (amount > user.money) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Uang tidak cukup!\n\n💵 Cash kamu: ${formatNumber(user.money)}` },
            { quoted: message }
        );
        return;
    }

    if (amount > availableSpace) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Bank penuh!\n\n📦 Space tersedia: ${formatNumber(availableSpace)}\n💡 Naikkan level untuk menambah limit bank!` },
            { quoted: message }
        );
        return;
    }

    // Process deposit
    rpgDB.decrementField(sender, "money", amount);
    rpgDB.incrementField(sender, "bank", amount);
    await rpgDB.save();

    const newMoney = user.money - amount;
    const newBank = user.bank + amount;

    const response = `
╭───「 🏦 *DEPOSIT* 」───
│
│ ✅ Berhasil deposit!
│
│ 💵 *Jumlah:* ${formatNumber(amount)}
│
│ ━━━ *Saldo Terbaru* ━━━
│ 💵 Cash: ${formatNumber(newMoney)}
│ 🏦 Bank: ${formatNumber(newBank)}/${formatNumber(bankLimit)}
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
    Commands: ["deposit", "dep"],
    OnlyPremium: false,
    OnlyOwner: false,
};
