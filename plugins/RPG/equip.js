/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎒 EQUIP COMMAND                   ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command: .equip, .unequip, .gear             ║
 * ║ Manage equipped items                        ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, checkRPGEnabled } from "../../lib/rpg/index.js";
import { getEquipment, formatEquipmentInfo, calculateEquipmentStats, RARITY } from "../../lib/rpg/equipment.js";

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content, command } = messageInfo;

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

    // Handle different commands
    if (command === "unequip") {
        await handleUnequip(sock, remoteJid, message, sender, user, args);
        return;
    }

    if (command === "gear") {
        await showGear(sock, remoteJid, message, user);
        return;
    }

    // Handle equip
    const itemId = args[0]?.toLowerCase();

    if (!itemId) {
        await showGear(sock, remoteJid, message, user);
        return;
    }

    // Check if player owns the item
    const equipment = getEquipment(itemId);
    if (!equipment) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Equipment \`${itemId}\` tidak ditemukan!` },
            { quoted: message }
        );
        return;
    }

    // Determine inventory type
    let invType = "weapons";
    let slotType = "weapon";
    if (equipment.type === "armor") { invType = "armor"; slotType = "armor"; }
    else if (equipment.type === "boots") { invType = "boots"; slotType = "boots"; }
    else if (equipment.type === "helmet") { invType = "helmets"; slotType = "helmet"; }

    const inventory = user.inventory?.[invType] || [];
    if (!inventory.includes(itemId)) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Kamu tidak memiliki *${equipment.name}*!\n\nBeli di *.store*` },
            { quoted: message }
        );
        return;
    }

    // Check if already equipped
    if (user.equipped?.[slotType] === itemId) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ *${equipment.name}* sudah terpasang!` },
            { quoted: message }
        );
        return;
    }

    // Equip item
    rpgDB.setField(sender, `equipped.${slotType}`, itemId);
    await rpgDB.save();

    const rarity = RARITY[equipment.rarity];
    let response = `✅ Berhasil memasang *${equipment.name}*!\n\n`;
    response += formatEquipmentInfo(equipment);

    await sock.sendMessage(remoteJid, { text: response }, { quoted: message });
}

async function handleUnequip(sock, remoteJid, message, sender, user, args) {
    const slotType = args[0]?.toLowerCase();

    if (!slotType) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Format: *.unequip <slot>*\n\nSlot: weapon, armor, helmet, boots` },
            { quoted: message }
        );
        return;
    }

    const validSlots = ["weapon", "armor", "helmet", "boots"];
    if (!validSlots.includes(slotType)) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Slot tidak valid!\n\nSlot: weapon, armor, helmet, boots` },
            { quoted: message }
        );
        return;
    }

    const currentItem = user.equipped?.[slotType];
    if (!currentItem) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Tidak ada item di slot ${slotType}!` },
            { quoted: message }
        );
        return;
    }

    const equipment = getEquipment(currentItem);
    rpgDB.setField(sender, `equipped.${slotType}`, null);
    await rpgDB.save();

    await sock.sendMessage(
        remoteJid,
        { text: `✅ Berhasil melepas *${equipment?.name || currentItem}*!` },
        { quoted: message }
    );
}

async function showGear(sock, remoteJid, message, user) {
    let text = `🎒 *EQUIPMENT KAMU*\n\n`;

    const slots = ["weapon", "armor", "helmet", "boots"];
    const slotEmoji = { weapon: "⚔️", armor: "🛡️", helmet: "🪖", boots: "👢" };

    for (const slot of slots) {
        const itemId = user.equipped?.[slot];
        text += `${slotEmoji[slot]} *${slot.charAt(0).toUpperCase() + slot.slice(1)}:* `;

        if (itemId) {
            const equipment = getEquipment(itemId);
            if (equipment) {
                const rarity = RARITY[equipment.rarity];
                text += `${rarity.emoji} ${equipment.name}\n`;
            } else {
                text += `${itemId}\n`;
            }
        } else {
            text += `_Kosong_\n`;
        }
    }

    // Calculate total stats
    const stats = calculateEquipmentStats(user.equipped || {});
    text += `\n📊 *TOTAL STATS:*\n`;
    if (stats.damage > 0) text += `⚔️ Damage: +${stats.damage}\n`;
    if (stats.defense > 0) text += `🛡️ Defense: +${stats.defense}\n`;
    if (stats.speed > 0) text += `💨 Speed: +${stats.speed}\n`;
    if (stats.maxHpBonus > 0) text += `❤️ Max HP: +${stats.maxHpBonus}\n`;
    if (stats.critChance > 0) text += `💥 Crit: +${Math.round(stats.critChance * 100)}%\n`;

    text += `\n📝 Equip: *.equip <item_id>*`;
    text += `\n📝 Unequip: *.unequip <slot>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

export default {
    handle,
    Commands: ["equip", "unequip", "gear", "equipment"],
    OnlyPremium: false,
    OnlyOwner: false,
};
