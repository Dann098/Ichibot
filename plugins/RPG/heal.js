/**
 * ╔══════════════════════════════════════════════╗
 * ║           💚 RPG HEAL PLUGIN                 ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .heal                           ║
 * ║ Function   : Consume potion to restore HP    ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, checkRPGEnabled } from "../../lib/rpg/index.js";

const HEAL_ITEMS = {
    potion_health: { name: "Health Potion", heal: 30, emoji: "🧪" },
    bread: { name: "Bread", heal: 10, emoji: "🍞" },
    apple: { name: "Apple", heal: 5, emoji: "🍎" },
    cooked_meat: { name: "Cooked Meat", heal: 20, emoji: "🍖" },
    cooked_fish: { name: "Cooked Fish", heal: 15, emoji: "🐟" },
    golden_apple: { name: "Golden Apple", heal: 50, emoji: "🌟🍎" },
};

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content } = messageInfo;

    // Cek apakah RPG aktif
    if (!await checkRPGEnabled(sock, messageInfo)) return;

    // Cek registrasi
    if (!rpgDB.hasUser(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg <nama>* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    const user = rpgDB.getUser(sender);

    // Cek apakah HP sudah full
    if (user.health >= user.maxHealth) {
        await sock.sendMessage(
            remoteJid,
            { text: `❤️ HP kamu sudah penuh! (${user.health}/${user.maxHealth})` },
            { quoted: message }
        );
        return;
    }

    const args = content.trim().toLowerCase();

    // Jika tidak ada argument, tampilkan inventory heal items
    if (!args) {
        let healItems = [];

        // Cek food items
        for (const [itemId, itemData] of Object.entries(HEAL_ITEMS)) {
            let amount = 0;
            if (itemId === "potion_health") {
                amount = user.food?.potion_health || 0;
            } else if (user.food?.[itemId]) {
                amount = user.food[itemId];
            }

            if (amount > 0) {
                healItems.push({
                    id: itemId,
                    ...itemData,
                    amount,
                });
            }
        }

        if (healItems.length === 0) {
            await sock.sendMessage(
                remoteJid,
                {
                    text: `❤️ HP: ${user.health}/${user.maxHealth}\n\n⚠️ Kamu tidak memiliki item untuk heal!\n\nDapatkan makanan dari:\n• .adventure - temukan treasure\n• .mine - dapatkan coal untuk memasak\n• .fish - tangkap ikan`
                },
                { quoted: message }
            );
            return;
        }

        let itemList = `╭───「 💚 *HEAL* 」───
│
│ ❤️ HP: ${user.health}/${user.maxHealth}
│
│ 📦 *Item yang tersedia:*
│`;

        for (const item of healItems) {
            itemList += `\n│ ${item.emoji} ${item.name} x${item.amount} (+${item.heal} HP)`;
        }

        itemList += `\n│
│ _Ketik .heal <nama_item>_
│ _Contoh: .heal bread_
╰───────────────────`;

        await sock.sendMessage(remoteJid, { text: itemList }, { quoted: message });
        return;
    }

    // Find the item
    let itemId = null;
    let itemData = null;

    for (const [id, data] of Object.entries(HEAL_ITEMS)) {
        if (id === args || data.name.toLowerCase().includes(args)) {
            itemId = id;
            itemData = data;
            break;
        }
    }

    if (!itemId || !itemData) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Item tidak ditemukan!\n\nKetik *.heal* untuk melihat item yang tersedia.` },
            { quoted: message }
        );
        return;
    }

    // Cek apakah punya item
    const itemAmount = user.food?.[itemId] || 0;
    if (itemAmount <= 0) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Kamu tidak memiliki ${itemData.name}!` },
            { quoted: message }
        );
        return;
    }

    // Use the item
    const healAmount = Math.min(itemData.heal, user.maxHealth - user.health);
    const newHealth = user.health + healAmount;

    rpgDB.setField(sender, "health", newHealth);
    rpgDB.updateUser(sender, {
        food: {
            ...user.food,
            [itemId]: itemAmount - 1,
        }
    });

    await rpgDB.save();

    const healMsg = `
╭───「 💚 *HEAL* 」───
│
│ ${itemData.emoji} Menggunakan *${itemData.name}*
│
│ ❤️ +${healAmount} HP
│ 
│ HP: ${user.health} → ${newHealth}/${user.maxHealth}
│
╰───────────────────`.trim();

    await sock.sendMessage(remoteJid, { text: healMsg }, { quoted: message });
}

export default {
    handle,
    Commands: ["heal"],
    OnlyPremium: false,
    OnlyOwner: false,
};
