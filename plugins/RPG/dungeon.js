/**
 * ╔══════════════════════════════════════════════╗
 * ║           🏰 RPG DUNGEON PLUGIN              ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .dungeon                        ║
 * ║ Cooldown   : 30 menit                        ║
 * ║ Features   : Multi-room, Boss, Equipment     ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, formatDuration, checkRPGEnabled } from "../../lib/rpg/index.js";
import {
    getMonsterByTier,
    simulateBattle,
    rollDrops,
    rollRewards,
    ELEMENTS,
    MONSTERS
} from "../../lib/rpg/combat.js";
import { calculateEquipmentStats } from "../../lib/rpg/equipment.js";
import { calculatePassiveEffects } from "../../lib/rpg/skills.js";

const COOLDOWN = 30 * 60 * 1000; // 30 menit
const MIN_LEVEL = 5;

// Dungeon tiers based on player level
const DUNGEON_TIERS = {
    1: { name: "Goblin Cave", minLevel: 5, rooms: 3, monsterTier: 1, bossId: "wolf" },
    2: { name: "Dark Forest", minLevel: 15, rooms: 4, monsterTier: 2, bossId: "werewolf" },
    3: { name: "Shadow Crypt", minLevel: 30, rooms: 5, monsterTier: 3, bossId: "vampire_lord" },
    4: { name: "Dragon's Lair", minLevel: 55, rooms: 5, monsterTier: 4, bossId: "dragon_whelp" },
    5: { name: "Void Dimension", minLevel: 80, rooms: 6, monsterTier: 5, bossId: "void_titan" },
};

// Dungeon material drops
const DUNGEON_DROPS = {
    1: [
        { id: "cloth", chance: 40, amount: [2, 5] },
        { id: "leather", chance: 30, amount: [1, 3] },
        { id: "iron", chance: 10, amount: [1, 2] },
    ],
    2: [
        { id: "leather", chance: 40, amount: [2, 4] },
        { id: "iron", chance: 25, amount: [2, 4] },
        { id: "gold", chance: 10, amount: [1, 2] },
    ],
    3: [
        { id: "iron", chance: 35, amount: [3, 6] },
        { id: "gold", chance: 20, amount: [2, 4] },
        { id: "magic_essence", chance: 15, amount: [1, 2] },
    ],
    4: [
        { id: "gold", chance: 30, amount: [3, 5] },
        { id: "diamond", chance: 15, amount: [1, 2] },
        { id: "dragon_scale", chance: 10, amount: [1, 2] },
    ],
    5: [
        { id: "diamond", chance: 25, amount: [2, 4] },
        { id: "mythril", chance: 15, amount: [1, 2] },
        { id: "void_essence", chance: 10, amount: [1, 1] },
        { id: "legendary_core", chance: 3, amount: [1, 1] },
    ],
};

function getDungeonForLevel(level) {
    if (level >= 80) return { ...DUNGEON_TIERS[5], tier: 5 };
    if (level >= 55) return { ...DUNGEON_TIERS[4], tier: 4 };
    if (level >= 30) return { ...DUNGEON_TIERS[3], tier: 3 };
    if (level >= 15) return { ...DUNGEON_TIERS[2], tier: 2 };
    return { ...DUNGEON_TIERS[1], tier: 1 };
}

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

    // Cek level minimum
    if (user.level < MIN_LEVEL) {
        await sock.sendMessage(
            remoteJid,
            { text: `⚠️ Level minimum untuk dungeon: *Level ${MIN_LEVEL}*\n\nLevel kamu: ${user.level}\n\n_Naik level dulu dengan .adventure!_` },
            { quoted: message }
        );
        return;
    }

    // Cek cooldown
    const now = Date.now();
    const lastDungeon = user.cooldowns?.dungeon || 0;
    if (now < lastDungeon) {
        const remaining = lastDungeon - now;
        await sock.sendMessage(
            remoteJid,
            { text: `⏰ Dungeon sedang direset!\n\nTunggu *${formatDuration(remaining)}* lagi.` },
            { quoted: message }
        );
        return;
    }

    // Cek HP cukup
    if (user.health < 50) {
        await sock.sendMessage(
            remoteJid,
            { text: `❤️ HP kamu terlalu rendah (${user.health}/${user.maxHealth})!\n\nDungeon membutuhkan minimal 50 HP.\nGunakan *.heal* terlebih dahulu.` },
            { quoted: message }
        );
        return;
    }

    // Get dungeon
    const dungeon = getDungeonForLevel(user.level);

    // Get equipment stats
    const equipStats = calculateEquipmentStats(user.equipped || {});
    const passiveEffects = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);

    // Create enhanced user for battle
    const enhancedUser = {
        ...user,
        strength: (user.strength || 10) + equipStats.damage + Math.floor((passiveEffects.damageBonus || 0) * 10),
        defense: (user.defense || 5) + equipStats.defense + Math.floor((passiveEffects.defenseBonus || 0) * 10),
    };

    // Start dungeon
    let dungeonLog = `
╭───「 🏰 *DUNGEON* 」───
│
│ 🗺️ *${dungeon.name}*
│ 📊 Rooms: ${dungeon.rooms}
│ ⚔️ Monster Tier: ${dungeon.monsterTier}
│
│ ⚔️ Your DMG: ${enhancedUser.strength}
│ 🛡️ Your DEF: ${enhancedUser.defense}
│
│ _Memasuki dungeon..._
│
╰───────────────────`.trim();

    await sock.sendMessage(remoteJid, { text: dungeonLog }, { quoted: message });

    // Process each room
    let currentHP = user.health;
    let totalExp = 0;
    let allMaterialDrops = [];
    let currentRoom = 0;
    let victory = true;

    for (let room = 1; room <= dungeon.rooms; room++) {
        currentRoom = room;

        // Get monster (last room is boss)
        let monster;
        if (room === dungeon.rooms) {
            monster = { ...MONSTERS[dungeon.bossId] };
            monster.isBoss = true;
        } else {
            monster = getMonsterByTier(dungeon.monsterTier);
        }

        const isBoss = room === dungeon.rooms;
        const monsterEmoji = monster.emoji;
        const elementEmoji = ELEMENTS[monster.element]?.emoji || "⚪";

        // Room announcement
        let roomMsg = `\n${"═".repeat(25)}`;
        roomMsg += `\n🚪 *ROOM ${room}/${dungeon.rooms}*`;
        if (isBoss) roomMsg += ` 👑 *BOSS!*`;
        roomMsg += `\n\n${monsterEmoji} *${monster.name}* ${elementEmoji}`;
        roomMsg += `\n❤️ HP: ${monster.hp} | ⚔️ DMG: ${monster.damage}`;

        await sock.sendMessage(remoteJid, { text: roomMsg });

        // Create temporary user object with current HP and enhanced stats
        const tempUser = { ...enhancedUser, health: currentHP };

        // Battle!
        const battleResult = simulateBattle(tempUser, monster);

        // Update HP
        currentHP = battleResult.playerHP;

        // Send battle log (condensed)
        const condensedLog = battleResult.battleLog.slice(-8).join("\n");
        await sock.sendMessage(remoteJid, { text: condensedLog });

        if (battleResult.won) {
            // Victory - calculate exp with bonuses
            let expMultiplier = 1.5; // Base dungeon bonus
            expMultiplier += passiveEffects.expMultiplier || 0;

            const baseExp = monster.rewards?.exp?.[0] || 50;
            const expGain = Math.floor(baseExp * expMultiplier);
            totalExp += expGain;

            // Roll material drops
            const possibleDrops = DUNGEON_DROPS[dungeon.tier] || DUNGEON_DROPS[1];
            const dropMultiplier = 1 + (passiveEffects.allDrop || 0) + (passiveEffects.rareDrop || 0);

            for (const drop of possibleDrops) {
                const finalChance = drop.chance * dropMultiplier;
                if (Math.random() * 100 < finalChance) {
                    const amount = drop.amount[0] + Math.floor(Math.random() * (drop.amount[1] - drop.amount[0] + 1));
                    allMaterialDrops.push({ id: drop.id, amount });
                }
            }

            let victoryMsg = `\n✅ Room ${room} cleared!`;
            victoryMsg += `\n📈 +${expGain} EXP`;
            victoryMsg += `\n❤️ HP: ${currentHP}`;

            await sock.sendMessage(remoteJid, { text: victoryMsg });

        } else {
            // Defeat
            victory = false;
            break;
        }

        // Small delay between rooms
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Set cooldown
    rpgDB.setCooldown(sender, "dungeon", COOLDOWN);

    // Final result
    let finalMsg = `\n${"═".repeat(25)}\n`;

    if (victory) {
        // Dungeon cleared!
        finalMsg += `🎊 *DUNGEON CLEARED!*\n\n`;
        finalMsg += `🏰 ${dungeon.name}\n`;
        finalMsg += `📊 Rooms: ${dungeon.rooms}/${dungeon.rooms}\n\n`;
        finalMsg += `🎁 *TOTAL REWARDS:*\n`;
        finalMsg += `📈 EXP: +${formatNumber(totalExp)}\n`;

        if (allMaterialDrops.length > 0) {
            finalMsg += `\n📦 *MATERIALS:*\n`;
            const grouped = {};
            for (const drop of allMaterialDrops) {
                grouped[drop.id] = (grouped[drop.id] || 0) + drop.amount;
            }
            for (const [id, amount] of Object.entries(grouped)) {
                finalMsg += `• ${id} x${amount}\n`;
                rpgDB.incrementField(sender, `materials.${id}`, amount);
            }
        }

        finalMsg += `\n❤️ HP tersisa: ${currentHP}/${user.maxHealth}`;

        // Apply rewards
        rpgDB.addExp(sender, totalExp);
        rpgDB.setField(sender, "health", currentHP);
        rpgDB.incrementField(sender, "stats.dungeonClears", 1);

    } else {
        // Failed
        finalMsg += `💀 *DUNGEON FAILED!*\n\n`;
        finalMsg += `🏰 ${dungeon.name}\n`;
        finalMsg += `📊 Progress: ${currentRoom}/${dungeon.rooms} rooms\n\n`;
        finalMsg += `Kamu kalah di Room ${currentRoom}!\n\n`;

        // Partial rewards (50%)
        const partialExp = Math.floor(totalExp * 0.5);

        finalMsg += `🎁 *PARTIAL REWARDS:*\n`;
        finalMsg += `📈 EXP: +${formatNumber(partialExp)}\n`;
        finalMsg += `\n_Kamu terpaksa mundur..._`;

        rpgDB.addExp(sender, partialExp);
        rpgDB.setField(sender, "health", Math.max(1, currentHP));
        rpgDB.incrementField(sender, "stats.totalDeaths", 1);
    }

    await rpgDB.save();
    await sock.sendMessage(remoteJid, { text: finalMsg });
}

export default {
    handle,
    Commands: ["dungeon", "dg"],
    OnlyPremium: false,
    OnlyOwner: false,
};
