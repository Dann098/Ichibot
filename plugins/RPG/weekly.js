/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎁 RPG WEEKLY REWARD PLUGIN        ║
 * ╠══════════════════════════════════════════════╣
 * ║ Bot Name   : Ichibot                         ║
 * ║ Command    : .weekly                         ║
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

// Random items untuk weekly (lebih bagus dari daily)
const WEEKLY_ITEMS = [
    { type: "crate", item: "rare_crate", amount: 1, name: "🔵📦 Rare Crate x1" },
    { type: "crate", item: "common_crate", amount: 3, name: "⚪📦 Common Crate x3" },
    { type: "food", item: "golden_apple", amount: 1, name: "🌟🍎 Golden Apple x1" },
    { type: "food", item: "potion_health", amount: 3, name: "❤️🧪 Health Potion x3" },
    { type: "food", item: "potion_energy", amount: 3, name: "⚡🧪 Energy Potion x3" },
    { type: "resource", item: "iron", amount: 20, name: "🔩 Iron x20" },
    { type: "resource", item: "gold", amount: 10, name: "🥇 Gold x10" },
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
    const cdCheck = checkCooldown(sender, "weekly");
    if (cdCheck.onCooldown) {
        await sock.sendMessage(
            remoteJid,
            { text: `⏰ *Weekly Reward*\n\nKamu sudah mengklaim weekly minggu ini!\nKembali lagi dalam *${cdCheck.message.split("*")[1]}*` },
            { quoted: message }
        );
        return;
    }

    const user = rpgDB.getUser(sender);

    // Calculate rewards (lebih besar dari daily)
    const moneyReward = randomRange(5000, 15000);
    const expReward = randomRange(300, 500);

    // Random items (2 items)
    const randomItem1 = pickRandom(WEEKLY_ITEMS);
    const randomItem2 = pickRandom(WEEKLY_ITEMS.filter(i => i.item !== randomItem1.item));

    // Apply rewards
    addMoney(sender, moneyReward);
    rpgDB.addExp(sender, expReward);

    // Add random items
    const addItem = (item) => {
        if (item.type === "food") {
            rpgDB.incrementField(sender, `food.${item.item}`, item.amount);
        } else if (item.type === "crate") {
            rpgDB.incrementField(sender, `crates.${item.item}`, item.amount);
        } else if (item.type === "resource") {
            rpgDB.incrementField(sender, `materials.${item.item}`, item.amount);
        }
    };

    addItem(randomItem1);
    addItem(randomItem2);

    // Set cooldown 7 hari
    setCooldown(sender, "weekly", COOLDOWNS.weekly);

    // Save database
    await rpgDB.save();

    const response = `
╭───「 📅 *WEEKLY REWARD* 」───
│
│ 🎉 *Selamat!*
│ Kamu berhasil mengklaim weekly reward!
│
│ ━━━ *Rewards* ━━━
│ 💰 Money: +${formatNumber(moneyReward)}
│ 📈 EXP: +${expReward}
│ 🎁 Bonus 1: ${randomItem1.name}
│ 🎁 Bonus 2: ${randomItem2.name}
│
╰───────────────────

_Kembali lagi minggu depan!_`.trim();

    await sock.sendMessage(
        remoteJid,
        { text: response },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["weekly"],
    OnlyPremium: false,
    OnlyOwner: false,
};
