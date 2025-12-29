/**
 * ╔══════════════════════════════════════════════╗
 * ║           ⛏️ MINE COMMAND                    ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command: .mine                               ║
 * ║ Rarity-based drops + luck system             ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, formatDuration, PICKAXE_TIERS, checkRPGEnabled } from "../../lib/rpg/index.js";
import { rollMiningDrops, formatMiningDrops, calculateMiningExp } from "../../lib/rpg/mining.js";
import { calculatePassiveEffects } from "../../lib/rpg/skills.js";
import { getPet, getGathererBonus } from "../../lib/rpg/pets.js";

const COOLDOWN = 30 * 1000; // 30 detik

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender } = messageInfo;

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

    // Cek cooldown
    if (rpgDB.isOnCooldown(sender, "mine")) {
        const remaining = rpgDB.getCooldownRemaining(sender, "mine");
        await sock.sendMessage(
            remoteJid,
            { text: `⏰ Kamu masih kelelahan!\n\nTunggu *${formatDuration(remaining)}* lagi.` },
            { quoted: message }
        );
        return;
    }

    // Cek pickaxe
    const pickaxe = user.tools?.pickaxe;
    if (!pickaxe?.owned) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum punya pickaxe!\n\nBeli di *.store tools*" },
            { quoted: message }
        );
        return;
    }

    // Cek durability
    if (pickaxe.durability <= 0) {
        await sock.sendMessage(
            remoteJid,
            { text: "🔧 Pickaxe-mu sudah rusak!\n\nPerbaiki dengan *.repair pickaxe*" },
            { quoted: message }
        );
        return;
    }

    // Cek energy
    if ((user.energy || 0) < 5) {
        await sock.sendMessage(
            remoteJid,
            { text: `⚡ Energi tidak cukup!\n\nEnergi: ${user.energy || 0}/${user.maxEnergy || 100}\nButuh: 5` },
            { quoted: message }
        );
        return;
    }

    // Get bonuses from race/skills
    const passiveEffects = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);
    let oreBonus = passiveEffects.oreDrop || 0;
    const luckBonus = (user.luck || 0) + (passiveEffects.luck || 0) * 100 + (passiveEffects.allDrop || 0) * 100;

    // Add pet gatherer bonus
    let petBonusText = "";
    const pets = user.pets || [];
    const activePetIdx = user.activePet;
    if (activePetIdx !== null && activePetIdx !== undefined && pets[activePetIdx]) {
        const petData = pets[activePetIdx];
        const petDef = getPet(petData.id);
        if (petDef) {
            const petBonus = getGathererBonus(petData, petDef, "mining");
            if (petBonus > 0) {
                oreBonus += petBonus;
                petBonusText = `\n${petDef.emoji} Pet Bonus: +${Math.round(petBonus * 100)}%`;
            }
        }
    }

    // Roll drops
    const drops = rollMiningDrops(luckBonus, pickaxe.tier || 1, oreBonus);

    // Calculate exp
    const expGained = calculateMiningExp(drops);

    // Update user data
    rpgDB.decrementField(sender, "energy", 5);
    rpgDB.decrementField(sender, "tools.pickaxe.durability", 1);
    rpgDB.setCooldown(sender, "mine", COOLDOWN);
    rpgDB.incrementField(sender, "stats.totalMined", 1);

    // Add materials to inventory
    for (const drop of drops) {
        rpgDB.incrementField(sender, `materials.${drop.id}`, drop.amount);
    }

    // Add exp
    const newLevel = rpgDB.addExp(sender, expGained);

    await rpgDB.save();

    // Build response
    const tierName = PICKAXE_TIERS[pickaxe.tier]?.name || "Wood";
    let response = `⛏️ *MINING*\n\n`;
    response += `🔨 Pickaxe: ${tierName} (${pickaxe.durability - 1}/${pickaxe.maxDurability})\n`;
    response += `🍀 Luck: ${Math.floor(luckBonus)}%\n\n`;
    response += formatMiningDrops(drops);
    response += `\n\n📈 +${expGained} EXP`;

    if (newLevel > user.level) {
        response += `\n\n🎉 *LEVEL UP!* Lv.${user.level} → Lv.${newLevel}`;
    }

    if (petBonusText) response += petBonusText;

    await sock.sendMessage(remoteJid, { text: response }, { quoted: message });
}

export default {
    handle,
    Commands: ["mine", "tambang"],
    OnlyPremium: false,
    OnlyOwner: false,
};
