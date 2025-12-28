/**
 * ╔══════════════════════════════════════════════╗
 * ║           💰 RPG BALANCE PLUGIN              ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .balance, .bal                  ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber } from "../../lib/rpg/index.js";

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender } = messageInfo;

    // Cek registrasi
    if (!rpgDB.hasUser(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    const user = rpgDB.getUser(sender);
    const bankLimit = 10000 + (user.level * 5000);
    const bankPercentage = Math.min(100, Math.floor((user.bank / bankLimit) * 100));
    const totalWealth = user.money + user.bank;

    // Progress bar for bank capacity
    const barLength = 10;
    const filledBars = Math.floor(bankPercentage / 10);
    const emptyBars = barLength - filledBars;
    const progressBar = "█".repeat(filledBars) + "░".repeat(emptyBars);

    const balance = `
╭───「 💰 *BALANCE* 」───
│
│ 💵 Cash: ${formatNumber(user.money)}
│ 🏦 Bank: ${formatNumber(user.bank)}/${formatNumber(bankLimit)}
│ 
│ 📊 Kapasitas Bank:
│ [${progressBar}] ${bankPercentage}%
│
│ 💎 Total Kekayaan: ${formatNumber(totalWealth)}
│
╰───────────────────`.trim();

    await sock.sendMessage(
        remoteJid,
        { text: balance },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["balance", "bal", "saldo"],
    OnlyPremium: false,
    OnlyOwner: false,
};
