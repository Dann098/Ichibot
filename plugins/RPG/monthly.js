/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎁 RPG MONTHLY REWARD PLUGIN       ║
 * ╠══════════════════════════════════════════════╣
 * ║ Bot Name   : Ichibot                         ║
 * ║ Command    : .monthly                        ║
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
    pickRandom,
} from "../../lib/rpg/index.js";

// Cooldown 30 hari dalam ms
const MONTHLY_COOLDOWN = 30 * 24 * 60 * 60 * 1000;

// Random items untuk monthly (terbaik)
const MONTHLY_ITEMS = [
    { type: "crate", item: "epic_crate", amount: 1, name: "🟣📦 Epic Crate x1" },
    { type: "crate", item: "legendary_crate", amount: 1, name: "🟡📦 Legendary Crate x1" },
    { type: "crate", item: "rare_crate", amount: 3, name: "🔵📦 Rare Crate x3" },
    { type: "food", item: "golden_apple", amount: 3, name: "🌟🍎 Golden Apple x3" },
    { type: "resource", item: "diamond", amount: 10, name: "💎 Diamond x10" },
    { type: "resource", item: "emerald", amount: 5, name: "💚 Emerald x5" },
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
    const cdCheck = checkCooldown(sender, "monthly");
    if (cdCheck.onCooldown) {
        await sock.sendMessage(
            remoteJid,
            { text: `⏰ *Monthly Reward*\n\nKamu sudah mengklaim monthly bulan ini!\nKembali lagi dalam *${cdCheck.message.split("*")[1]}*` },
            { quoted: message }
        );
        return;
    }

    const user = rpgDB.getUser(sender);

    // Calculate rewards (terbesar)
    const moneyReward = randomRange(25000, 50000);
    const expReward = randomRange(1000, 2000);

    // Random items (3 items)
    const usedItems = [];
    const getUniqueItem = () => {
        const available = MONTHLY_ITEMS.filter(i => !usedItems.includes(i.item));
        const item = pickRandom(available);
        usedItems.push(item.item);
        return item;
    };

    const randomItem1 = getUniqueItem();
    const randomItem2 = getUniqueItem();
    const randomItem3 = getUniqueItem();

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
    addItem(randomItem3);

    // Set cooldown 30 hari
    setCooldown(sender, "monthly", MONTHLY_COOLDOWN);

    // Save database
    await rpgDB.save();

    const response = `
╭───「 🌟 *MONTHLY REWARD* 」───
│
│ 🎊 *JACKPOT!*
│ Kamu berhasil mengklaim monthly reward!
│
│ ━━━ *MEGA Rewards* ━━━
│ 💰 Money: +${formatNumber(moneyReward)}
│ 📈 EXP: +${formatNumber(expReward)}
│
│ 🎁 *Bonus Items:*
│ ├ ${randomItem1.name}
│ ├ ${randomItem2.name}
│ └ ${randomItem3.name}
│
╰───────────────────

_Kembali lagi bulan depan untuk reward besar!_`.trim();

    await sock.sendMessage(
        remoteJid,
        { text: response },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["monthly"],
    OnlyPremium: false,
    OnlyOwner: false,
};
