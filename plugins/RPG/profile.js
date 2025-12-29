/**
 * ╔══════════════════════════════════════════════╗
 * ║           📊 RPG PROFILE PLUGIN              ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .profile                        ║
 * ║ Shows stats, equipment, and skills           ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, checkRPGEnabled } from "../../lib/rpg/index.js";
import { RARITY_EMOJI, ELEMENT_EMOJI } from "../../lib/rpg/races.js";
import { getEquipment, calculateEquipmentStats, RARITY } from "../../lib/rpg/equipment.js";
import { getUnlockedPassives, getSkill } from "../../lib/rpg/skills.js";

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
    const expNeeded = rpgDB.getExpNeeded(user.level);
    const expProgress = Math.floor((user.exp / expNeeded) * 100);

    // Format ras
    const race = user.race;
    const raceEmoji = race ? RARITY_EMOJI[race.rarity] || "⚪" : "❓";
    const elementEmoji = race ? ELEMENT_EMOJI[race.element] || "⚪" : "❓";
    const rarityText = race?.rarity === "ultra_rare" ? "✦Ultra Rare✦" :
        (race?.rarity?.charAt(0).toUpperCase() + race?.rarity?.slice(1)) || "Unknown";

    // Equipment stats
    const equipStats = calculateEquipmentStats(user.equipped || {});
    const totalStrength = (user.strength || 10) + equipStats.damage;
    const totalDefense = (user.defense || 5) + equipStats.defense;
    const totalSpeed = (user.speed || 10) + equipStats.speed;
    const totalMaxHp = (user.maxHealth || 100) + equipStats.maxHpBonus;

    // Format equipment
    const getEquipName = (slot) => {
        const itemId = user.equipped?.[slot];
        if (!itemId) return "_Kosong_";
        const item = getEquipment(itemId);
        if (!item) return itemId;
        const rarity = RARITY[item.rarity];
        return `${rarity?.emoji || "⚪"} ${item.name}`;
    };

    // Format active skills
    const equippedSkills = user.skills?.active || [];
    const skillNames = equippedSkills.map(id => {
        const skill = getSkill(id);
        return skill?.name || id;
    }).join(", ") || "_Belum ada_";

    // Count passives
    const passiveCount = getUnlockedPassives(race?.id || "human", user.level).length;
    const purchasedPassives = user.skills?.passives?.length || 0;

    const profile = `
╭───「 📊 *PROFILE* 」───
│ 👤 *${user.name}*
│ 
│ ${raceEmoji} Ras: *${race?.name || "Unknown"}*
│ ${elementEmoji} Element: ${race?.element?.charAt(0).toUpperCase() + race?.element?.slice(1) || "?"}
│ 📊 Rarity: ${rarityText}
│ ⚔️ Ability: ${race?.ability || "-"}
│ 🎁 ${race?.bonusText || "-"}
│ 
├────「 📈 *STATS* 」────
│ 
│ ⭐ Level: ${user.level}
│ 📈 EXP: ${formatNumber(user.exp)}/${formatNumber(expNeeded)} (${expProgress}%)
│ 
│ ❤️ HP: ${user.health}/${totalMaxHp}
│ ⚡ Energy: ${user.energy || 100}/${user.maxEnergy || 100}
│ 🔮 Mana: ${user.mana || 50}/${user.maxMana || 50}
│ 
│ 💪 Strength: ${totalStrength} (+${equipStats.damage})
│ 🛡️ Defense: ${totalDefense} (+${equipStats.defense})
│ 💨 Speed: ${totalSpeed} (+${equipStats.speed})
│ 🍀 Luck: ${user.luck || 0}
│ 
├────「 ⚔️ *EQUIPMENT* 」────
│ 
│ 🗡️ Weapon: ${getEquipName("weapon")}
│ 🛡️ Armor: ${getEquipName("armor")}
│ 🪖 Helmet: ${getEquipName("helmet")}
│ 👢 Boots: ${getEquipName("boots")}
│ 
├────「 ⚡ *SKILLS* 」────
│ 
│ 🔮 Passives: ${passiveCount + purchasedPassives} aktif
│ ⚡ Active: ${skillNames}
│ 
├────「 💰 *ECONOMY* 」────
│ 
│ 💰 Money: ${formatNumber(user.money)}
│ 🏦 Bank: ${formatNumber(user.bank || 0)}
│ 
├────「 🐾 *PET* 」────
│ 
│ ${(() => {
            const pets = user.pets || [];
            const activePetIdx = user.activePet;
            if (activePetIdx !== null && activePetIdx !== undefined && pets[activePetIdx]) {
                const petData = pets[activePetIdx];
                return `🐾 Active: ${petData.nickname || petData.id} Lv.${petData.level}
│ 💕 Loyalty: ${petData.loyalty}% | 🍖 Hunger: ${petData.hunger}%`;
            }
            return "❌ Tidak ada pet aktif";
        })()}
│ 📦 Total: ${(user.pets || []).length} pet | 🥚 ${(user.eggs || []).length} telur
│ 
╰───────────────────`.trim();

    await sock.sendMessage(
        remoteJid,
        { text: profile },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["profile", "profil", "p"],
    OnlyPremium: false,
    OnlyOwner: false,
};
