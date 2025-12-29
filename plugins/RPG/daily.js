/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎁 RPG DAILY REWARD PLUGIN         ║
 * ╠══════════════════════════════════════════════╣
 * ║ Bot Name   : Ichibot                         ║
 * ║ Command    : .daily                          ║
 * ╚══════════════════════════════════════════════╝
 */

import {
    isRegistered,
    rpgDB,
    formatNumber,
    randomRange,
    checkCooldown,
    setCooldown,
    addMoney,
    COOLDOWNS,
    pickRandom,
} from "../../lib/rpg/index.js";

// Random items yang bisa didapat dari daily
const DAILY_ITEMS = [
    { type: "food", item: "bread", amount: 3, name: "🍞 Bread x3" },
    { type: "food", item: "apple", amount: 5, name: "🍎 Apple x5" },
    { type: "crate", item: "common_crate", amount: 1, name: "⚪📦 Common Crate x1" },
    { type: "resource", item: "wood", amount: 10, name: "🪵 Wood x10" },
    { type: "resource", item: "stone", amount: 10, name: "🪨 Stone x10" },
    { type: "food", item: "potion_health", amount: 1, name: "❤️🧪 Health Potion x1" },
];

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender } = messageInfo;

    // Cek registrasi
    if (!isRegistered(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    // Cek cooldown
    const cdCheck = checkCooldown(sender, "daily");
    if (cdCheck.onCooldown) {
        await sock.sendMessage(
            remoteJid,
            { text: `⏰ *Daily Reward*\n\nKamu sudah mengklaim daily hari ini!\nKembali lagi dalam *${cdCheck.message.split("*")[1]}*` },
            { quoted: message }
        );
        return;
    }

    const user = rpgDB.getUser(sender);

    // Streak system
    let streak = rpgDB.getField(sender, "dailyStreak") || 0;
    const lastDaily = rpgDB.getField(sender, "lastDaily") || 0;
    const now = Date.now();
    const twoDays = 48 * 60 * 60 * 1000; // 48 jam untuk reset streak

    // Cek apakah streak berlanjut atau reset
    if (now - lastDaily > twoDays) {
        streak = 1; // Reset streak
    } else {
        streak += 1;
    }

    // Max streak bonus = 7 hari
    const streakBonus = Math.min(streak, 7);

    // Calculate rewards
    const baseReward = randomRange(500, 1500);
    const streakMultiplier = 1 + (streakBonus * 0.1); // +10% per streak day
    const moneyReward = Math.floor(baseReward * streakMultiplier);
    const expReward = 50 + (streakBonus * 10);

    // Random item
    const randomItem = pickRandom(DAILY_ITEMS);

    // Apply rewards
    addMoney(sender, moneyReward);
    rpgDB.addExp(sender, expReward);
    rpgDB.setField(sender, "dailyStreak", streak);
    rpgDB.setField(sender, "lastDaily", now);

    // Add random item
    if (randomItem.type === "food") {
        rpgDB.incrementField(sender, `food.${randomItem.item}`, randomItem.amount);
    } else if (randomItem.type === "crate") {
        rpgDB.incrementField(sender, `crates.${randomItem.item}`, randomItem.amount);
    } else if (randomItem.type === "resource") {
        rpgDB.incrementField(sender, `materials.${randomItem.item}`, randomItem.amount);
    }

    // Set cooldown 24 jam
    setCooldown(sender, "daily", COOLDOWNS.daily);

    // Save database
    await rpgDB.save();

    // Streak emoji
    const streakEmoji = streak >= 7 ? "🔥" : "📆";
    const streakBar = "🟢".repeat(Math.min(streak, 7)) + "⚫".repeat(7 - Math.min(streak, 7));

    const response = `
╭───「 🎁 *DAILY REWARD* 」───
│
│ ${streakEmoji} *Streak:* ${streak} hari
│ [${streakBar}]
│ ${streak >= 7 ? "🔥 MAX STREAK BONUS!" : `(${7 - streak} hari lagi untuk max bonus)`}
│
│ ━━━ *Rewards* ━━━
│ 💰 Money: +${formatNumber(moneyReward)}
│ 📈 EXP: +${expReward}
│ 🎁 Bonus: ${randomItem.name}
│
╰───────────────────

_Kembali lagi besok untuk menjaga streak!_
_Streak reset jika tidak claim 2 hari berturut-turut._`.trim();

    await sock.sendMessage(
        remoteJid,
        { text: response },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["daily"],
    OnlyPremium: false,
    OnlyOwner: false,
};
