/**
 * ╔══════════════════════════════════════════════╗
 * ║           🏹 HUNT COMMAND                    ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .hunt                           ║
 * ║ Bonus      : Beastkin race +huntDrop         ║
 * ║ Cooldown   : 3 menit                         ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, formatDuration, checkRPGEnabled } from "../../lib/rpg/index.js";
import { calculatePassiveEffects } from "../../lib/rpg/skills.js";
import { getPet, calculatePetStats } from "../../lib/rpg/pets.js";

const COOLDOWN = 3 * 60 * 1000; // 3 menit

// Animals that can be hunted
const ANIMALS = {
    rabbit: {
        name: "Rabbit", emoji: "🐰", chance: 35, exp: 5, drops: [
            { id: "raw_meat", amount: [1, 2], chance: 80 },
            { id: "leather", amount: [1, 1], chance: 30 },
        ]
    },
    deer: {
        name: "Deer", emoji: "🦌", chance: 25, exp: 10, drops: [
            { id: "raw_meat", amount: [2, 4], chance: 90 },
            { id: "leather", amount: [1, 3], chance: 50 },
            { id: "antler", amount: [1, 1], chance: 10 },
        ]
    },
    boar: {
        name: "Boar", emoji: "🐗", chance: 20, exp: 15, drops: [
            { id: "raw_meat", amount: [3, 5], chance: 95 },
            { id: "leather", amount: [2, 3], chance: 60 },
            { id: "tusk", amount: [1, 2], chance: 15 },
        ]
    },
    wolf: {
        name: "Wolf", emoji: "🐺", chance: 12, exp: 25, drops: [
            { id: "raw_meat", amount: [2, 3], chance: 70 },
            { id: "leather", amount: [2, 4], chance: 80 },
            { id: "wolf_fang", amount: [1, 2], chance: 25 },
        ]
    },
    bear: {
        name: "Bear", emoji: "🐻", chance: 6, exp: 40, drops: [
            { id: "raw_meat", amount: [4, 8], chance: 100 },
            { id: "leather", amount: [3, 5], chance: 90 },
            { id: "bear_claw", amount: [1, 2], chance: 30 },
        ]
    },
    legendary_beast: {
        name: "Legendary Beast", emoji: "🦁", chance: 2, exp: 100, drops: [
            { id: "raw_meat", amount: [5, 10], chance: 100 },
            { id: "leather", amount: [5, 8], chance: 100 },
            { id: "legendary_pelt", amount: [1, 1], chance: 50 },
            { id: "beast_core", amount: [1, 1], chance: 20 },
        ]
    },
};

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
    const lastHunt = user.cooldowns?.hunt || 0;
    const now = Date.now();
    if (now < lastHunt) {
        const remaining = lastHunt - now;
        await sock.sendMessage(
            remoteJid,
            { text: `⏳ Kamu masih lelah berburu!\n\nCooldown: ${formatDuration(remaining)}` },
            { quoted: message }
        );
        return;
    }

    // Check energy
    const energyCost = 15;
    if ((user.energy || 0) < energyCost) {
        await sock.sendMessage(
            remoteJid,
            { text: `⚡ Energy tidak cukup!\n\nDibutuhkan: ${energyCost}\nKamu: ${user.energy || 0}` },
            { quoted: message }
        );
        return;
    }

    // Calculate hunt bonus from race/passives
    const passives = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);
    let huntBonus = 1 + (passives.huntDrop || 0);

    // Apply race bonus (Beastkin)
    if (user.race?.bonus?.huntDropMultiplier) {
        huntBonus += user.race.bonus.huntDropMultiplier - 1;
    }

    // Check for gatherer pet bonus
    const pets = user.pets || [];
    const activePetIdx = user.activePet;
    if (activePetIdx !== null && activePetIdx !== undefined && pets[activePetIdx]) {
        const petData = pets[activePetIdx];
        const petDef = getPet(petData.id);
        if (petDef && petDef.role === "gatherer" && petDef.skill?.effect === "drop_bonus") {
            huntBonus += petDef.skill.value || 0;
        }
    }

    // Roll for animal
    let roll = Math.random() * 100;
    let caughtAnimal = null;
    let cumulative = 0;

    for (const [id, animal] of Object.entries(ANIMALS)) {
        cumulative += animal.chance;
        if (roll < cumulative) {
            caughtAnimal = { id, ...animal };
            break;
        }
    }

    if (!caughtAnimal) {
        caughtAnimal = { id: "rabbit", ...ANIMALS.rabbit };
    }

    // Calculate drops with bonus
    const drops = {};
    for (const drop of caughtAnimal.drops) {
        if (Math.random() * 100 < drop.chance * huntBonus) {
            const amount = Math.floor(
                (Math.floor(Math.random() * (drop.amount[1] - drop.amount[0] + 1)) + drop.amount[0]) * huntBonus
            );
            drops[drop.id] = (drops[drop.id] || 0) + amount;
        }
    }

    // Apply rewards
    rpgDB.decrementField(sender, "energy", energyCost);
    rpgDB.setCooldown(sender, "hunt", COOLDOWN);
    rpgDB.addExp(sender, caughtAnimal.exp);
    rpgDB.incrementField(sender, "stats.totalHunted", 1);

    // Add drops to inventory
    for (const [itemId, amount] of Object.entries(drops)) {
        rpgDB.incrementField(sender, `materials.${itemId}`, amount);
    }

    await rpgDB.save();

    // Format response
    let dropText = "";
    for (const [itemId, amount] of Object.entries(drops)) {
        dropText += `• ${itemId}: +${amount}\n`;
    }

    if (!dropText) dropText = "Tidak ada drops...\n";

    const bonusText = huntBonus > 1 ? `\n🎯 Hunt Bonus: +${Math.round((huntBonus - 1) * 100)}%` : "";

    const resultText = `
🏹 *HUNT RESULT*

${caughtAnimal.emoji} Kamu menangkap *${caughtAnimal.name}*!

📦 *Drops:*
${dropText}
📈 EXP: +${caughtAnimal.exp}
⚡ Energy: -${energyCost}${bonusText}
    `.trim();

    await sock.sendMessage(remoteJid, { text: resultText }, { quoted: message });
}

export default {
    handle,
    Commands: ["hunt", "berburu"],
    OnlyPremium: false,
    OnlyOwner: false,
};
