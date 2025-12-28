/**
 * ╔══════════════════════════════════════════════╗
 * ║           📦 INVENTORY COMMAND               ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command: .inventory, .inv, .bag              ║
 * ║ View all owned items                         ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, checkRPGEnabled } from "../../lib/rpg/index.js";
import { getEquipment, getMaterial, RARITY } from "../../lib/rpg/equipment.js";
import { getFish, RARITY_EMOJI as FISH_RARITY } from "../../lib/rpg/fishing.js";
import { getOre, RARITY_EMOJI as ORE_RARITY } from "../../lib/rpg/mining.js";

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
    const args = content.trim().split(/\s+/);
    const category = args[0]?.toLowerCase();

    if (!category || category === "menu") {
        await showInventoryMenu(sock, remoteJid, message, user);
        return;
    }

    switch (category) {
        case "materials":
        case "material":
        case "mat":
            await showMaterials(sock, remoteJid, message, user);
            break;
        case "fish":
        case "ikan":
            await showFish(sock, remoteJid, message, user);
            break;
        case "food":
        case "makanan":
            await showFood(sock, remoteJid, message, user);
            break;
        case "equipment":
        case "equip":
        case "gear":
            await showEquipment(sock, remoteJid, message, user);
            break;
        default:
            await showInventoryMenu(sock, remoteJid, message, user);
    }
}

async function showInventoryMenu(sock, remoteJid, message, user) {
    // Count items
    const materialCount = Object.values(user.materials || {}).reduce((a, b) => a + b, 0);
    const fishCount = Object.values(user.fish || {}).reduce((a, b) => a + b, 0);
    const foodCount = Object.values(user.food || {}).reduce((a, b) => a + b, 0);
    const equipCount =
        (user.inventory?.weapons?.length || 0) +
        (user.inventory?.armor?.length || 0) +
        (user.inventory?.helmets?.length || 0) +
        (user.inventory?.boots?.length || 0);

    const text = `
📦 *INVENTORY*

💰 Money: ${formatNumber(user.money)}
🏦 Bank: ${formatNumber(user.bank || 0)}

*Kategori:*
• *.inv materials* - Bahan crafting (${materialCount})
• *.inv fish* - Ikan (${fishCount})
• *.inv food* - Makanan (${foodCount})
• *.inv equipment* - Equipment (${equipCount})

📝 Jual item: *.sell <item_id> <jumlah>*
    `.trim();

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showMaterials(sock, remoteJid, message, user) {
    let text = `🪨 *MATERIALS*\n\n`;

    const materials = user.materials || {};
    let hasItems = false;
    let totalValue = 0;

    for (const [id, amount] of Object.entries(materials)) {
        if (amount > 0) {
            hasItems = true;
            const mat = getMaterial(id);
            const sellValue = mat ? mat.sellPrice * amount : 0;
            totalValue += sellValue;
            text += `• ${mat?.name || id}: ${amount} (💰 ${formatNumber(sellValue)})\n`;
        }
    }

    if (!hasItems) {
        text += `_Tidak ada materials_\n`;
    } else {
        text += `\n💰 Total nilai: ${formatNumber(totalValue)}`;
    }

    text += `\n\n📝 Jual: *.sell <material_id> <jumlah>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showFish(sock, remoteJid, message, user) {
    let text = `🐟 *FISH*\n\n`;

    const fish = user.fish || {};
    let hasItems = false;
    let totalValue = 0;

    for (const [id, amount] of Object.entries(fish)) {
        if (amount > 0) {
            hasItems = true;
            const f = getFish(id);
            const sellValue = f ? f.sellPrice * amount : 0;
            totalValue += sellValue;
            const emoji = f?.emoji || "🐟";
            const rarityEmoji = f ? (FISH_RARITY[f.rarity] || "⚪") : "⚪";
            text += `${emoji} ${f?.name || id}: ${amount} ${rarityEmoji} (💰 ${formatNumber(sellValue)})\n`;
        }
    }

    if (!hasItems) {
        text += `_Tidak ada ikan_\n`;
    } else {
        text += `\n💰 Total nilai: ${formatNumber(totalValue)}`;
    }

    text += `\n\n📝 Jual: *.sell <fish_id> <jumlah>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showFood(sock, remoteJid, message, user) {
    let text = `🍞 *FOOD*\n\n`;

    const food = user.food || {};
    let hasItems = false;

    const foodEmoji = {
        bread: "🍞", apple: "🍎", golden_apple: "🌟",
        raw_meat: "🥩", cooked_meat: "🍖",
        raw_fish: "🐟", cooked_fish: "🍣",
        raw_chicken: "🐔", cooked_chicken: "🍗",
        potion_health: "❤️", potion_energy: "⚡", potion_strength: "💪",
    };

    for (const [id, amount] of Object.entries(food)) {
        if (amount > 0) {
            hasItems = true;
            const emoji = foodEmoji[id] || "🍽️";
            const name = id.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
            text += `${emoji} ${name}: ${amount}\n`;
        }
    }

    if (!hasItems) {
        text += `_Tidak ada makanan_\n`;
    }

    text += `\n📝 Gunakan: *.heal <food_id>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showEquipment(sock, remoteJid, message, user) {
    let text = `⚔️ *EQUIPMENT*\n\n`;

    const categories = [
        { key: "weapons", name: "Weapons", emoji: "⚔️" },
        { key: "armor", name: "Armor", emoji: "🛡️" },
        { key: "helmets", name: "Helmets", emoji: "🪖" },
        { key: "boots", name: "Boots", emoji: "👢" },
    ];

    let hasItems = false;

    for (const cat of categories) {
        const items = user.inventory?.[cat.key] || [];
        if (items.length > 0) {
            hasItems = true;
            text += `${cat.emoji} *${cat.name}:*\n`;

            // Count duplicates
            const counted = {};
            for (const id of items) {
                counted[id] = (counted[id] || 0) + 1;
            }

            for (const [id, count] of Object.entries(counted)) {
                const equip = getEquipment(id);
                if (equip) {
                    const rarity = RARITY[equip.rarity];
                    const equipped = Object.values(user.equipped || {}).includes(id) ? " ✓" : "";
                    text += `  ${rarity.emoji} ${equip.name} x${count}${equipped}\n`;
                }
            }
            text += `\n`;
        }
    }

    if (!hasItems) {
        text += `_Tidak ada equipment_\n\nBeli di *.store weapons*`;
    }

    text += `\n📝 Equip: *.equip <item_id>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

export default {
    handle,
    Commands: ["inventory", "inv", "bag", "tas"],
    OnlyPremium: false,
    OnlyOwner: false,
};
