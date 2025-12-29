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
    potion_health: { name: "Health Potion", heal: 50, emoji: "🧪" },
    potion_energy: { name: "Energy Potion", heal: 0, energy: 50, emoji: "⚡" },
    bread: { name: "Bread", heal: 15, emoji: "🍞" },
    apple: { name: "Apple", heal: 20, emoji: "🍎" },
    cooked_meat: { name: "Cooked Meat", heal: 35, emoji: "🍖" },
    cooked_fish: { name: "Cooked Fish", heal: 25, emoji: "🐟" },
    golden_apple: { name: "Golden Apple", heal: 100, emoji: "🌟🍎" },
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
            if (item.energy) {
                itemList += `\n│ ${item.emoji} ${item.name} x${item.amount} (+${item.energy} ⚡)`;
            } else {
                itemList += `\n│ ${item.emoji} ${item.name} x${item.amount} (+${item.heal} HP)`;
            }
        }

        itemList += `\n│
│ _Ketik .heal <nama_item> [jumlah]_
│ _Contoh: .heal bread 5_
╰───────────────────`;

        await sock.sendMessage(remoteJid, { text: itemList }, { quoted: message });
        return;
    }

    // Parse args: <item_id> [quantity]
    const argParts = content.trim().toLowerCase().split(/\s+/);
    const itemArg = argParts[0];
    let quantity = parseInt(argParts[1]) || 1;

    // Find the item
    let itemId = null;
    let itemData = null;

    for (const [id, data] of Object.entries(HEAL_ITEMS)) {
        if (id === itemArg || data.name.toLowerCase().includes(itemArg)) {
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

    // Limit quantity to available items
    quantity = Math.min(quantity, itemAmount);

    // Check if this is an energy potion
    const isEnergyItem = itemData.energy && itemData.energy > 0;

    if (isEnergyItem) {
        // Energy potion logic
        const maxEnergyNeeded = (user.maxEnergy || 100) - (user.energy || 0);
        const energyPerItem = itemData.energy;

        // Calculate how many items needed to max energy
        const itemsNeededForMax = Math.ceil(maxEnergyNeeded / energyPerItem);
        quantity = Math.min(quantity, itemsNeededForMax);

        if (quantity <= 0 || user.energy >= (user.maxEnergy || 100)) {
            await sock.sendMessage(
                remoteJid,
                { text: `⚡ Energy kamu sudah penuh! (${user.energy}/${user.maxEnergy || 100})` },
                { quoted: message }
            );
            return;
        }

        const totalEnergy = energyPerItem * quantity;
        const actualEnergy = Math.min(totalEnergy, maxEnergyNeeded);
        const newEnergy = Math.min((user.energy || 0) + actualEnergy, user.maxEnergy || 100);

        rpgDB.setField(sender, "energy", newEnergy);
        rpgDB.updateUser(sender, {
            food: {
                ...user.food,
                [itemId]: itemAmount - quantity,
            }
        });

        await rpgDB.save();

        const healMsg = `
╭───「 ⚡ *RESTORE ENERGY* 」───
│
│ ${itemData.emoji} Menggunakan *${itemData.name}* x${quantity}
│
│ ⚡ +${actualEnergy} Energy
│ 
│ Energy: ${user.energy || 0} → ${newEnergy}/${user.maxEnergy || 100}
│
╰───────────────────`.trim();

        await sock.sendMessage(remoteJid, { text: healMsg }, { quoted: message });

    } else {
        // Health item logic
        const maxHpNeeded = user.maxHealth - user.health;
        const healPerItem = itemData.heal;

        // Calculate how many items needed to full HP
        const itemsNeededForMax = Math.ceil(maxHpNeeded / healPerItem);
        quantity = Math.min(quantity, itemsNeededForMax);

        if (quantity <= 0) {
            await sock.sendMessage(
                remoteJid,
                { text: `❤️ HP kamu sudah penuh! (${user.health}/${user.maxHealth})` },
                { quoted: message }
            );
            return;
        }

        const totalHeal = healPerItem * quantity;
        const actualHeal = Math.min(totalHeal, maxHpNeeded);
        const newHealth = Math.min(user.health + actualHeal, user.maxHealth);

        rpgDB.setField(sender, "health", newHealth);
        rpgDB.updateUser(sender, {
            food: {
                ...user.food,
                [itemId]: itemAmount - quantity,
            }
        });

        await rpgDB.save();

        const healMsg = `
╭───「 💚 *HEAL* 」───
│
│ ${itemData.emoji} Menggunakan *${itemData.name}* x${quantity}
│
│ ❤️ +${actualHeal} HP
│ 
│ HP: ${user.health} → ${newHealth}/${user.maxHealth}
│
╰───────────────────`.trim();

        await sock.sendMessage(remoteJid, { text: healMsg }, { quoted: message });
    }
}

export default {
    handle,
    Commands: ["heal"],
    OnlyPremium: false,
    OnlyOwner: false,
};
