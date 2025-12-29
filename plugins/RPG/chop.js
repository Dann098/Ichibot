/**
 * ╔══════════════════════════════════════════════╗
 * ║           🪓 CHOP COMMAND                    ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .chop                           ║
 * ║ Feature    : Wood gathering                  ║
 * ║ Cooldown   : 3 menit                         ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, formatDuration, checkRPGEnabled } from "../../lib/rpg/index.js";
import { calculatePassiveEffects } from "../../lib/rpg/skills.js";
import { getPet } from "../../lib/rpg/pets.js";

const COOLDOWN = 3 * 60 * 1000; // 3 menit

// Axe tiers
const AXE_TIERS = {
    0: { name: "Tangan Kosong", bonus: 0.5, durability: 0 },
    1: { name: "Wood Axe", bonus: 1.0, durability: 50 },
    2: { name: "Stone Axe", bonus: 1.3, durability: 100 },
    3: { name: "Iron Axe", bonus: 1.6, durability: 200 },
    4: { name: "Gold Axe", bonus: 2.0, durability: 150 },
    5: { name: "Diamond Axe", bonus: 2.5, durability: 500 },
};

// Wood types
const WOODS = {
    oak_log: { name: "Oak Log", emoji: "🪵", chance: 40, amount: [2, 5], exp: 5 },
    birch_log: { name: "Birch Log", emoji: "🪵", chance: 25, amount: [2, 4], exp: 8 },
    spruce_log: { name: "Spruce Log", emoji: "🌲", chance: 20, amount: [1, 3], exp: 10 },
    dark_oak: { name: "Dark Oak", emoji: "🌳", chance: 10, amount: [1, 2], exp: 15 },
    magic_wood: { name: "Magic Wood", emoji: "✨", chance: 4, amount: [1, 1], exp: 30 },
    ancient_wood: { name: "Ancient Wood", emoji: "🌟", chance: 1, amount: [1, 1], exp: 50 },
};

// Bonus drops
const BONUS_DROPS = [
    { id: "apple", name: "Apple", emoji: "🍎", chance: 15, amount: [1, 3] },
    { id: "stick", name: "Stick", emoji: "🥢", chance: 30, amount: [2, 5] },
    { id: "resin", name: "Resin", emoji: "🍯", chance: 10, amount: [1, 2] },
    { id: "nature_essence", name: "Nature Essence", emoji: "🌿", chance: 3, amount: [1, 1] },
    { id: "beehive", name: "Beehive", emoji: "🐝", chance: 5, amount: [1, 1] },
];

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender } = messageInfo;

    // Check RPG enabled
    if (!await checkRPGEnabled(sock, messageInfo)) return;

    // Check registration
    if (!rpgDB.hasUser(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg <nama>* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    const user = rpgDB.getUser(sender);

    // Check cooldown
    const lastChop = user.cooldowns?.chop || 0;
    const now = Date.now();
    if (now < lastChop) {
        const remaining = lastChop - now;
        await sock.sendMessage(
            remoteJid,
            { text: `⏳ Kamu masih istirahat!\n\nCooldown: ${formatDuration(remaining)}` },
            { quoted: message }
        );
        return;
    }

    // Check energy
    const energyCost = 10;
    if ((user.energy || 0) < energyCost) {
        await sock.sendMessage(
            remoteJid,
            { text: `⚡ Energy tidak cukup!\n\nDibutuhkan: ${energyCost}\nKamu: ${user.energy || 0}` },
            { quoted: message }
        );
        return;
    }

    // Get axe tier
    const axeTier = user.tools?.axe?.tier || 0;
    const axeData = AXE_TIERS[axeTier] || AXE_TIERS[0];

    // Calculate bonus from passives and race
    const passives = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);
    let chopBonus = 1 + (passives.woodDrop || 0) + (passives.allDrop || 0);

    // Apply gatherer pet bonus
    const pets = user.pets || [];
    const activePetIdx = user.activePet;
    if (activePetIdx !== null && activePetIdx !== undefined && pets[activePetIdx]) {
        const petData = pets[activePetIdx];
        const petDef = getPet(petData.id);
        if (petDef && petDef.role === "gatherer" && petDef.skill?.effect === "drop_bonus") {
            chopBonus += petDef.skill.value || 0;
        }
    }

    // Total bonus including axe
    const totalBonus = chopBonus * axeData.bonus;

    // Roll for woods
    const drops = {};
    let totalExp = 0;

    for (const [id, wood] of Object.entries(WOODS)) {
        if (Math.random() * 100 < wood.chance * totalBonus) {
            const amount = Math.floor(
                (Math.floor(Math.random() * (wood.amount[1] - wood.amount[0] + 1)) + wood.amount[0]) * totalBonus
            );
            drops[id] = (drops[id] || 0) + amount;
            totalExp += wood.exp;
        }
    }

    // Ensure at least oak_log
    if (Object.keys(drops).length === 0) {
        drops["oak_log"] = Math.floor(2 * totalBonus);
        totalExp = WOODS.oak_log.exp;
    }

    // Roll for bonus drops
    for (const bonus of BONUS_DROPS) {
        if (Math.random() * 100 < bonus.chance * chopBonus) {
            const amount = Math.floor(Math.random() * (bonus.amount[1] - bonus.amount[0] + 1)) + bonus.amount[0];
            drops[bonus.id] = (drops[bonus.id] || 0) + amount;
        }
    }

    // Apply rewards
    rpgDB.decrementField(sender, "energy", energyCost);
    rpgDB.setCooldown(sender, "chop", COOLDOWN);
    rpgDB.addExp(sender, totalExp);
    rpgDB.incrementField(sender, "stats.totalChopped", 1);

    // Handle axe durability
    if (axeTier > 0 && user.tools?.axe?.durability > 0) {
        const newDurability = (user.tools.axe.durability || 0) - 1;
        if (newDurability <= 0) {
            rpgDB.setField(sender, "tools.axe.tier", 0);
            rpgDB.setField(sender, "tools.axe.durability", 0);
        } else {
            rpgDB.setField(sender, "tools.axe.durability", newDurability);
        }
    }

    // Add drops to inventory
    for (const [itemId, amount] of Object.entries(drops)) {
        // Wood goes to materials.wood or materials.specific_wood
        if (itemId.includes("log") || itemId.includes("wood")) {
            rpgDB.incrementField(sender, `materials.${itemId}`, amount);
        } else if (itemId === "apple") {
            rpgDB.incrementField(sender, `food.${itemId}`, amount);
        } else {
            rpgDB.incrementField(sender, `materials.${itemId}`, amount);
        }
    }

    await rpgDB.save();

    // Format response
    let dropText = "";
    for (const [itemId, amount] of Object.entries(drops)) {
        const woodData = WOODS[itemId];
        const bonusData = BONUS_DROPS.find(b => b.id === itemId);
        const emoji = woodData?.emoji || bonusData?.emoji || "📦";
        const name = woodData?.name || bonusData?.name || itemId;
        dropText += `${emoji} ${name}: +${amount}\n`;
    }

    const bonusText = totalBonus > 1 ? `\n🪓 Chop Bonus: +${Math.round((totalBonus - 1) * 100)}%` : "";

    const resultText = `
🪓 *CHOP RESULT*

🌳 Kamu menebang pohon!

📦 *Drops:*
${dropText}
📈 EXP: +${totalExp}
⚡ Energy: -${energyCost}
🪓 Tool: ${axeData.name}${bonusText}
    `.trim();

    await sock.sendMessage(remoteJid, { text: resultText }, { quoted: message });
}

export default {
    handle,
    Commands: ["chop", "tebang", "potong"],
    OnlyPremium: false,
    OnlyOwner: false,
};
