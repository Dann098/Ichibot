/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎣 FISH COMMAND                    ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command: .fish                               ║
 * ║ Rarity-based drops + luck system             ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, formatDuration, FISHING_ROD_TIERS, checkRPGEnabled } from "../../lib/rpg/index.js";
import { rollFishingDrops, formatFishingDrops, calculateFishingExp } from "../../lib/rpg/fishing.js";
import { calculatePassiveEffects } from "../../lib/rpg/skills.js";
import { getPet, getGathererBonus } from "../../lib/rpg/pets.js";

const COOLDOWN = 45 * 1000; // 45 detik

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
    if (rpgDB.isOnCooldown(sender, "fish")) {
        const remaining = rpgDB.getCooldownRemaining(sender, "fish");
        await sock.sendMessage(
            remoteJid,
            { text: `⏰ Kamu masih kelelahan!\n\nTunggu *${formatDuration(remaining)}* lagi.` },
            { quoted: message }
        );
        return;
    }

    // Cek fishing rod
    const rod = user.tools?.fishingrod;
    if (!rod?.owned) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum punya fishing rod!\n\nBeli di *.store tools*" },
            { quoted: message }
        );
        return;
    }

    // Cek durability
    if (rod.durability <= 0) {
        await sock.sendMessage(
            remoteJid,
            { text: "🔧 Fishing rod-mu sudah rusak!\n\nPerbaiki dengan *.repair fishingrod*" },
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
    let fishBonus = passiveEffects.fishDrop || 0;
    const luckBonus = (user.luck || 0) + (passiveEffects.luck || 0) * 100 + (passiveEffects.allDrop || 0) * 100;

    // Add Merfolk race bonus
    if (user.race?.bonus?.fishDropMultiplier) {
        fishBonus += user.race.bonus.fishDropMultiplier - 1;
    }

    // Add pet gatherer bonus
    let petBonusText = "";
    const pets = user.pets || [];
    const activePetIdx = user.activePet;
    if (activePetIdx !== null && activePetIdx !== undefined && pets[activePetIdx]) {
        const petData = pets[activePetIdx];
        const petDef = getPet(petData.id);
        if (petDef) {
            const petBonus = getGathererBonus(petData, petDef, "fishing");
            if (petBonus > 0) {
                fishBonus += petBonus;
                petBonusText = `\n${petDef.emoji} Pet Bonus: +${Math.round(petBonus * 100)}%`;
            }
        }
    }

    // Roll drops
    const drops = rollFishingDrops(luckBonus, rod.tier || 1, fishBonus);

    // Calculate exp
    const expGained = calculateFishingExp(drops);

    // Update user data
    rpgDB.decrementField(sender, "energy", 5);
    rpgDB.decrementField(sender, "tools.fishingrod.durability", 1);
    rpgDB.setCooldown(sender, "fish", COOLDOWN);
    rpgDB.incrementField(sender, "stats.totalFished", 1);

    // Add fish to inventory
    for (const drop of drops) {
        rpgDB.incrementField(sender, `fish.${drop.id}`, drop.amount);
    }

    // Add exp
    const newLevel = rpgDB.addExp(sender, expGained);

    await rpgDB.save();

    // Build response
    const tierName = FISHING_ROD_TIERS[rod.tier]?.name || "Wood";
    let response = `🎣 *FISHING*\n\n`;
    response += `🎏 Rod: ${tierName} (${rod.durability - 1}/${rod.maxDurability})\n`;
    response += `🍀 Luck: ${Math.floor(luckBonus)}%\n\n`;
    response += formatFishingDrops(drops);
    response += `\n\n📈 +${expGained} EXP`;

    if (newLevel > user.level) {
        response += `\n\n🎉 *LEVEL UP!* Lv.${user.level} → Lv.${newLevel}`;
    }

    if (petBonusText) response += petBonusText;

    await sock.sendMessage(remoteJid, { text: response }, { quoted: message });
}

export default {
    handle,
    Commands: ["fish", "mancing", "fishing"],
    OnlyPremium: false,
    OnlyOwner: false,
};
