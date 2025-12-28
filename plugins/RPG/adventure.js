/**
 * ╔══════════════════════════════════════════════╗
 * ║           🗺️ RPG ADVENTURE PLUGIN            ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .adventure, .adv                ║
 * ║ Cooldown   : 5 menit                         ║
 * ║ Encounters : Monster (fight/flee), Treasure  ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, formatDuration, checkRPGEnabled } from "../../lib/rpg/index.js";
import {
    getMonsterForLevel,
    simulateBattle,
    ELEMENTS
} from "../../lib/rpg/combat.js";
import { calculatePassiveEffects } from "../../lib/rpg/skills.js";
import { calculateEquipmentStats, getEquipment } from "../../lib/rpg/equipment.js";

const COOLDOWN = 5 * 60 * 1000; // 5 menit
const ENCOUNTER_TIMEOUT = 60 * 1000; // 60 detik untuk pilih fight/flee

// Store pending encounters
const pendingEncounters = new Map();

// Encounter chances
const ENCOUNTER = {
    MONSTER: 0.50,    // 50%
    TREASURE: 0.30,   // 30%
    NOTHING: 0.20,    // 20%
};

// Monster drops (materials, no money)
const MONSTER_DROPS = {
    goblin: [
        { id: "cloth", chance: 40, amount: [1, 2] },
        { id: "gold", chance: 5, amount: [1, 1] },
    ],
    wolf: [
        { id: "leather", chance: 50, amount: [1, 2] },
        { id: "raw_meat", chance: 30, amount: [1, 2] },
    ],
    spider: [
        { id: "string", chance: 60, amount: [1, 3] },
        { id: "poison_gland", chance: 10, amount: [1, 1] },
    ],
    orc: [
        { id: "leather", chance: 40, amount: [1, 2] },
        { id: "iron", chance: 20, amount: [1, 2] },
    ],
    skeleton: [
        { id: "bone", chance: 60, amount: [1, 3] },
        { id: "iron", chance: 15, amount: [1, 1] },
    ],
    elemental: [
        { id: "magic_essence", chance: 30, amount: [1, 1] },
        { id: "emerald", chance: 5, amount: [1, 1] },
    ],
    dragon: [
        { id: "dragon_scale", chance: 40, amount: [1, 2] },
        { id: "diamond", chance: 15, amount: [1, 1] },
        { id: "legendary_core", chance: 2, amount: [1, 1] },
    ],
    demon: [
        { id: "void_essence", chance: 20, amount: [1, 1] },
        { id: "magic_essence", chance: 40, amount: [1, 2] },
    ],
    harpy: [
        { id: "harpy_feather", chance: 50, amount: [1, 3] },
        { id: "string", chance: 30, amount: [1, 2] },
    ],
    nature_spirit: [
        { id: "nature_essence", chance: 40, amount: [1, 2] },
        { id: "wood", chance: 60, amount: [2, 5] },
    ],
    default: [
        { id: "cloth", chance: 30, amount: [1, 2] },
        { id: "leather", chance: 20, amount: [1, 1] },
    ],
};

// Treasure rewards
const TREASURES = [
    { name: "Peti Kayu", emoji: "📦", items: [{ id: "wood", amount: [5, 15] }, { id: "stone", amount: [3, 10] }] },
    { name: "Peti Perak", emoji: "🥈", items: [{ id: "iron", amount: [2, 5] }, { id: "coal", amount: [3, 8] }] },
    { name: "Peti Emas", emoji: "🥇", items: [{ id: "gold", amount: [1, 3] }, { id: "silver", amount: [1, 2] }] },
    { name: "Peti Misterius", emoji: "🎁", items: [{ id: "rare_crate", amount: [1, 1] }, { id: "magic_essence", amount: [1, 2] }] },
];

// Nothing events
const NOTHING_EVENTS = [
    "Kamu berjalan-jalan tapi tidak menemukan apapun... 🚶",
    "Cuaca hari ini sangat cerah, tapi tidak ada monster terlihat. ☀️",
    "Kamu menemukan jejak monster, tapi mereka sudah pergi. 👣",
    "Seekor burung lewat... hanya itu. 🐦",
    "Kamu duduk beristirahat sebentar dan melanjutkan perjalanan. 🌳",
];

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
    const args = content.trim().toLowerCase();

    // Handle fight/flee commands
    if (args === "fight" || args === "lawan") {
        await handleFight(sock, remoteJid, message, sender, user);
        return;
    }

    if (args === "flee" || args === "kabur" || args === "lari") {
        await handleFlee(sock, remoteJid, message, sender, user);
        return;
    }

    // Cek cooldown
    const now = Date.now();
    const lastAdventure = user.cooldowns?.adventure || 0;
    if (now < lastAdventure) {
        const remaining = lastAdventure - now;
        await sock.sendMessage(
            remoteJid,
            { text: `⏰ Kamu masih kelelahan!\n\nTunggu *${formatDuration(remaining)}* lagi untuk berpetualang.` },
            { quoted: message }
        );
        return;
    }

    // Cek HP cukup
    if (user.health < 20) {
        await sock.sendMessage(
            remoteJid,
            { text: `❤️ HP kamu terlalu rendah (${user.health}/${user.maxHealth})!\n\nGunakan *.heal* untuk memulihkan HP terlebih dahulu.` },
            { quoted: message }
        );
        return;
    }

    // Set cooldown
    rpgDB.setCooldown(sender, "adventure", COOLDOWN);

    // Roll encounter
    const roll = Math.random();
    let encounterType;

    if (roll < ENCOUNTER.MONSTER) {
        encounterType = "monster";
    } else if (roll < ENCOUNTER.MONSTER + ENCOUNTER.TREASURE) {
        encounterType = "treasure";
    } else {
        encounterType = "nothing";
    }

    // ═══════════════════════════════════════════════════
    // MONSTER ENCOUNTER - Show options to fight or flee
    // ═══════════════════════════════════════════════════
    if (encounterType === "monster") {
        const monster = getMonsterForLevel(user.level);
        const monsterEmoji = monster.emoji;
        const elementEmoji = ELEMENTS[monster.element]?.emoji || "⚪";

        // Store encounter for later
        pendingEncounters.set(sender, {
            monster,
            startTime: Date.now(),
            expiry: Date.now() + ENCOUNTER_TIMEOUT,
        });

        // Set timeout to clear
        setTimeout(() => {
            if (pendingEncounters.has(sender)) {
                pendingEncounters.delete(sender);
            }
        }, ENCOUNTER_TIMEOUT);

        let encounterMsg = `
╭───「 🗺️ *ADVENTURE* 」───
│
│ 🚶 Kamu menjelajahi hutan gelap...
│
│ ⚠️ *MONSTER MUNCUL!*
│ 
│ ${monsterEmoji} *${monster.name}*
│ ${elementEmoji} Element: ${monster.element}
│ ❤️ HP: ${monster.hp}
│ ⚔️ Damage: ${monster.damage}
│ 📊 Tier: ${monster.tier}
│
│ _${monster.description}_
│
│ ⏰ Pilih dalam 60 detik:
│
│ ⚔️ *.adv fight* - Lawan monster
│ 🏃 *.adv flee* - Kabur
│
╰───────────────────`.trim();

        await rpgDB.save();
        await sock.sendMessage(remoteJid, { text: encounterMsg }, { quoted: message });
        return;
    }

    // ═══════════════════════════════════════════════════
    // TREASURE ENCOUNTER - Direct reward (items, no money)
    // ═══════════════════════════════════════════════════
    if (encounterType === "treasure") {
        const treasure = TREASURES[Math.floor(Math.random() * TREASURES.length)];

        let treasureMsg = `
╭───「 🗺️ *ADVENTURE* 」───
│
│ 🚶 Kamu menjelajahi gua tersembunyi...
│
│ ✨ *TREASURE FOUND!*
│
│ ${treasure.emoji} *${treasure.name}*
│`;

        for (const item of treasure.items) {
            const amount = item.amount[0] + Math.floor(Math.random() * (item.amount[1] - item.amount[0] + 1));
            rpgDB.incrementField(sender, `materials.${item.id}`, amount);
            treasureMsg += `\n│ 📦 ${item.id} x${amount}`;
        }

        // +EXP for treasure
        const expGain = Math.floor(Math.random() * 30) + 20;
        rpgDB.addExp(sender, expGain);
        treasureMsg += `\n│\n│ 📈 +${expGain} EXP`;
        treasureMsg += `\n│\n╰───────────────────`;

        await rpgDB.save();
        await sock.sendMessage(remoteJid, { text: treasureMsg }, { quoted: message });
        return;
    }

    // ═══════════════════════════════════════════════════
    // NOTHING ENCOUNTER
    // ═══════════════════════════════════════════════════
    const nothingEvent = NOTHING_EVENTS[Math.floor(Math.random() * NOTHING_EVENTS.length)];
    const consolationExp = Math.floor(Math.random() * 10) + 5;
    rpgDB.addExp(sender, consolationExp);

    const nothingMsg = `
╭───「 🗺️ *ADVENTURE* 」───
│
│ ${nothingEvent}
│
│ 📈 EXP: +${consolationExp} _(pity bonus)_
│
╰───────────────────`.trim();

    await rpgDB.save();
    await sock.sendMessage(remoteJid, { text: nothingMsg }, { quoted: message });
}

/**
 * Handle fight command
 */
async function handleFight(sock, remoteJid, message, sender, user) {
    const encounter = pendingEncounters.get(sender);

    if (!encounter) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Tidak ada monster yang sedang kamu hadapi!\n\nGunakan *.adventure* untuk memulai." },
            { quoted: message }
        );
        return;
    }

    if (Date.now() > encounter.expiry) {
        pendingEncounters.delete(sender);
        await sock.sendMessage(
            remoteJid,
            { text: "⏰ Waktu habis! Monster sudah pergi." },
            { quoted: message }
        );
        return;
    }

    pendingEncounters.delete(sender);
    const monster = encounter.monster;

    await sock.sendMessage(remoteJid, { text: `⚔️ *Pertarungan dimulai!*\n\nKamu melawan ${monster.emoji} ${monster.name}...` });

    // Get equipment stats
    const equipStats = calculateEquipmentStats(user.equipped || {});

    // Get passive effects
    const passiveEffects = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);

    // Enhanced user with equipment and passives
    const enhancedUser = {
        ...user,
        strength: (user.strength || 10) + equipStats.damage + Math.floor((passiveEffects.damageBonus || 0) * 10),
        defense: (user.defense || 5) + equipStats.defense + Math.floor((passiveEffects.defenseBonus || 0) * 10),
        critChance: (equipStats.critChance || 0) + (passiveEffects.critChance || 0),
    };

    // Simulate battle
    const battleResult = simulateBattle(enhancedUser, monster);

    // Update user HP
    rpgDB.setField(sender, "health", battleResult.playerHP);

    // Build result message
    let resultMsg = "\n" + battleResult.battleLog.join("\n");

    if (battleResult.won) {
        // Roll item drops based on monster type and luck
        const drops = rollMonsterDrops(monster, user.luck || 0, passiveEffects);

        // Calculate EXP with bonuses
        let expMultiplier = 1.0 + (passiveEffects.expMultiplier || 0);
        const baseExp = monster.exp || (monster.tier === "boss" ? 200 : monster.tier === "hard" ? 80 : monster.tier === "medium" ? 40 : 20);
        const expGain = Math.floor(baseExp * expMultiplier);

        rpgDB.addExp(sender, expGain);
        rpgDB.incrementField(sender, "stats.totalKills", 1);
        rpgDB.incrementField(sender, "stats.monstersKilled", 1);

        resultMsg += `\n\n🎁 *REWARDS:*`;
        resultMsg += `\n📈 EXP: +${formatNumber(expGain)}`;

        // Add drops to inventory
        if (drops.length > 0) {
            resultMsg += `\n\n📦 *DROPS:*`;
            for (const drop of drops) {
                rpgDB.incrementField(sender, `materials.${drop.id}`, drop.amount);
                resultMsg += `\n• ${drop.name} x${drop.amount}`;
            }
        } else {
            resultMsg += `\n\n_Monster tidak menjatuhkan item..._`;
        }

        resultMsg += `\n\n❤️ HP tersisa: ${battleResult.playerHP}/${user.maxHealth}`;

    } else {
        // Defeat penalty (no money loss, just HP and stats)
        rpgDB.incrementField(sender, "stats.totalDeaths", 1);

        resultMsg += `\n\n💀 *KALAH!*`;
        resultMsg += `\n❤️ HP: ${battleResult.playerHP}/${user.maxHealth}`;
        resultMsg += `\n\n_Gunakan .heal untuk memulihkan HP!_`;
    }

    await rpgDB.save();
    await sock.sendMessage(remoteJid, { text: resultMsg });
}

/**
 * Handle flee command
 */
async function handleFlee(sock, remoteJid, message, sender, user) {
    const encounter = pendingEncounters.get(sender);

    if (!encounter) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Tidak ada monster yang sedang kamu hadapi!" },
            { quoted: message }
        );
        return;
    }

    pendingEncounters.delete(sender);

    // Get flee bonus from passives and equipment
    const passiveEffects = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);
    const equipStats = calculateEquipmentStats(user.equipped || {});

    // Base 70% flee success
    let fleeChance = 0.70 + (passiveEffects.fleeBonus || 0) + (equipStats.fleeChance || 0);
    fleeChance = Math.min(fleeChance, 0.95); // Max 95%

    const fleeSuccess = Math.random() < fleeChance;

    if (fleeSuccess) {
        // Small EXP penalty for fleeing
        const expLoss = 5;

        await sock.sendMessage(
            remoteJid,
            { text: `🏃 *BERHASIL KABUR!*\n\nKamu berhasil melarikan diri dari ${encounter.monster.emoji} ${encounter.monster.name}!\n\n📉 -${expLoss} EXP (penalty)` },
            { quoted: message }
        );
    } else {
        // Failed to flee - take damage
        const monster = encounter.monster;
        const damage = Math.floor(monster.damage * 0.5);
        const newHP = Math.max(1, user.health - damage);

        rpgDB.setField(sender, "health", newHP);
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `🏃 *GAGAL KABUR!*\n\n${monster.emoji} ${monster.name} menyerangmu saat kabur!\n\n💔 -${damage} HP\n❤️ HP: ${newHP}/${user.maxHealth}` },
            { quoted: message }
        );
    }
}

/**
 * Roll monster drops
 */
function rollMonsterDrops(monster, playerLuck, passiveEffects) {
    const drops = [];

    // Determine drop table
    const monsterType = monster.id?.toLowerCase() || "default";
    const dropTable = MONSTER_DROPS[monsterType] || MONSTER_DROPS.default;

    // Luck bonus
    const luckMultiplier = 1 + (playerLuck / 100) + (passiveEffects.allDrop || 0) + (passiveEffects.rareDrop || 0);

    for (const drop of dropTable) {
        const finalChance = drop.chance * luckMultiplier;

        if (Math.random() * 100 < finalChance) {
            const amount = drop.amount[0] + Math.floor(Math.random() * (drop.amount[1] - drop.amount[0] + 1));
            drops.push({
                id: drop.id,
                name: drop.id.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
                amount,
            });
        }
    }

    return drops;
}

export default {
    handle,
    Commands: ["adventure", "adv"],
    OnlyPremium: false,
    OnlyOwner: false,
};
