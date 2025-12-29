/**
 * ╔══════════════════════════════════════════════╗
 * ║   🛡️ ADDEQUIPMENT - OWNER ONLY COMMAND       ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .addequipment @user <equip_id>  ║
 * ║ Only Owner : YES                             ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, checkRPGEnabled } from "../../lib/rpg/index.js";
import { WEAPONS, ARMOR, BOOTS, HELMETS, getEquipment, RARITY } from "../../lib/rpg/equipment.js";
import { findUser } from "../../lib/users.js";

const ALL_EQUIPMENT = { ...WEAPONS, ...ARMOR, ...BOOTS, ...HELMETS };

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content, mentionedJid, isQuoted, quotedMessage } = messageInfo;

    // Cek apakah RPG aktif
    if (!await checkRPGEnabled(sock, messageInfo)) return;

    const args = content.trim().split(/\s+/);

    // Show help if no args
    if (!args[0]) {
        await sock.sendMessage(
            remoteJid,
            { text: `🛡️ *ADDEQUIPMENT - Owner Command*\n\n*Format:*\n.addequipment @user <equip_id>\n.addequipment list\n.addequipment list weapons\n.addequipment list armor\n.addequipment list boots\n.addequipment list helmets` },
            { quoted: message }
        );
        return;
    }

    // Show equipment list
    if (args[0]?.toLowerCase() === "list") {
        const category = args[1]?.toLowerCase();
        let equipList = "";

        if (!category || category === "weapons") {
            equipList += "\n⚔️ *WEAPONS:*\n";
            for (const [id, eq] of Object.entries(WEAPONS)) {
                const emoji = RARITY[eq.rarity]?.emoji || "⚪";
                equipList += `${emoji} \`${id}\` - ${eq.name} (DMG: ${eq.damage})\n`;
            }
        }

        if (!category || category === "armor") {
            equipList += "\n🛡️ *ARMOR:*\n";
            for (const [id, eq] of Object.entries(ARMOR)) {
                const emoji = RARITY[eq.rarity]?.emoji || "⚪";
                equipList += `${emoji} \`${id}\` - ${eq.name} (DEF: ${eq.defense})\n`;
            }
        }

        if (!category || category === "boots") {
            equipList += "\n👢 *BOOTS:*\n";
            for (const [id, eq] of Object.entries(BOOTS)) {
                const emoji = RARITY[eq.rarity]?.emoji || "⚪";
                equipList += `${emoji} \`${id}\` - ${eq.name} (SPD: ${eq.speed})\n`;
            }
        }

        if (!category || category === "helmets") {
            equipList += "\n🪖 *HELMETS:*\n";
            for (const [id, eq] of Object.entries(HELMETS)) {
                const emoji = RARITY[eq.rarity]?.emoji || "⚪";
                equipList += `${emoji} \`${id}\` - ${eq.name} (DEF: ${eq.defense})\n`;
            }
        }

        if (!equipList) {
            equipList = "❌ Kategori tidak ditemukan!";
        }

        await sock.sendMessage(remoteJid, { text: equipList.trim() }, { quoted: message });
        return;
    }

    // Get target user
    let targetJid = null;

    if (mentionedJid && mentionedJid.length > 0) {
        targetJid = mentionedJid[0];
    } else if (isQuoted && quotedMessage?.sender) {
        targetJid = quotedMessage.sender;
    }

    if (!targetJid) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Mention atau reply pesan user yang ingin diberi equipment!" },
            { quoted: message }
        );
        return;
    }

    // Check if target has RPG account
    if (!rpgDB.hasUser(targetJid)) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Target belum terdaftar di RPG!" },
            { quoted: message }
        );
        return;
    }

    // Find equip_id argument
    const equipArg = args.find(a => !a.includes("@"))?.toLowerCase();

    if (!equipArg) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Masukkan ID equipment!\n\nKetik *.addequipment list* untuk melihat daftar." },
            { quoted: message }
        );
        return;
    }

    // Get the equipment
    const equipment = getEquipment(equipArg);
    if (!equipment) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Equipment \`${equipArg}\` tidak ditemukan!\n\nKetik *.addequipment list* untuk melihat daftar.` },
            { quoted: message }
        );
        return;
    }

    // Add equipment to user's inventory
    const user = rpgDB.getUser(targetJid);
    const inventory = user.inventory || { weapons: [], armor: [], helmets: [], boots: [] };

    // Determine inventory category
    let invCategory;
    if (WEAPONS[equipArg]) invCategory = "weapons";
    else if (ARMOR[equipArg]) invCategory = "armor";
    else if (BOOTS[equipArg]) invCategory = "boots";
    else if (HELMETS[equipArg]) invCategory = "helmets";
    else invCategory = "weapons"; // fallback

    // Add to inventory
    if (!inventory[invCategory]) inventory[invCategory] = [];
    inventory[invCategory].push(equipArg);

    rpgDB.updateUser(targetJid, { inventory });
    await rpgDB.save();

    const rarityEmoji = RARITY[equipment.rarity]?.emoji || "⚪";

    const successMsg = `
✅ *EQUIPMENT DIBERIKAN!*

👤 Player: *${user.name}*
${rarityEmoji} Equipment: *${equipment.name}*
📦 Kategori: ${invCategory}

_Equipment sudah masuk ke inventory player._
_Ketik .equip ${equipArg} untuk memakainya._`.trim();

    await sock.sendMessage(remoteJid, { text: successMsg }, { quoted: message });
}

export default {
    handle,
    Commands: ["addequipment", "addequip", "giveequip"],
    OnlyPremium: false,
    OnlyOwner: true,
};
