/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎮 RPG USER HELPER                 ║
 * ╠══════════════════════════════════════════════╣
 * ║ Terintegrasi dengan users.js                 ║
 * ╚══════════════════════════════════════════════╝
 */

import rpgDB from "./database.js";
import { formatNumber, formatDuration } from "./constants.js";

// ═══════════════════════════════════════════════════
// USER INITIALIZATION & VALIDATION
// ═══════════════════════════════════════════════════

export function getOrCreateUser(jid, name = "Adventurer") {
    return rpgDB.initUser(jid, name);
}

export function isRegistered(jid) {
    return rpgDB.hasUser(jid);
}

export function registerUser(jid, name) {
    if (isRegistered(jid)) {
        return { success: false, message: "Kamu sudah terdaftar!" };
    }

    const rpg = rpgDB.initUser(jid, name);
    if (!rpg) {
        return { success: false, message: "Gagal mendaftarkan." };
    }

    // Berikan starter kit
    rpgDB.updateUser(jid, {
        money: 100,
        tools: {
            pickaxe: { owned: true, tier: 1, durability: 50, maxDurability: 50 },
            fishingrod: { owned: true, tier: 1, durability: 40, maxDurability: 40 },
        },
        food: {
            bread: 5,
            apple: 3,
        },
    });

    return {
        success: true,
        message: `Selamat datang, *${name}*! Kamu mendapat starter kit: 💰 100 Money, ⛏️ Wood Pickaxe, 🎣 Wood Fishing Rod, 🍞 5 Bread, 🍎 3 Apple`,
        user: rpg
    };
}

// ═══════════════════════════════════════════════════
// USER STATS HELPERS
// ═══════════════════════════════════════════════════

export function getProfile(jid) {
    const user = rpgDB.getUser(jid);
    if (!user) return null;

    const expNeeded = rpgDB.getExpNeeded(user.level);
    const expProgress = Math.floor((user.exp / expNeeded) * 100);

    return `
╭───「 📊 *PROFILE* 」───
│ 👤 *${user.name}*
│ 
│ ⭐ Level: ${user.level}
│ 📈 EXP: ${formatNumber(user.exp)}/${formatNumber(expNeeded)} (${expProgress}%)
│ 
│ ❤️ Health: ${user.health}/${user.maxHealth}
│ ⚡ Energy: ${user.energy}/${user.maxEnergy}
│ 
│ 💪 Strength: ${user.strength}
│ 🛡️ Defense: ${user.defense}
│ 
│ 💰 Money: ${formatNumber(user.money)}
│ 🏦 Bank: ${formatNumber(user.bank)}
╰───────────────────`.trim();
}

export function getInventory(jid) {
    const user = rpgDB.getUser(jid);
    if (!user) return null;

    const resources = Object.entries(user.resources || {})
        .filter(([_, v]) => v > 0)
        .map(([k, v]) => `${k}: ${formatNumber(v)}`)
        .join("\n│ ") || "Kosong";

    const fish = Object.entries(user.fish || {})
        .filter(([_, v]) => v > 0)
        .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
        .join("\n│ ") || "Kosong";

    const food = Object.entries(user.food || {})
        .filter(([_, v]) => v > 0)
        .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
        .join("\n│ ") || "Kosong";

    return `
╭───「 🎒 *INVENTORY* 」───
│ 
│ 📦 *Resources:*
│ ${resources}
│ 
│ 🐟 *Fish:*
│ ${fish}
│ 
│ 🍖 *Food:*
│ ${food}
╰───────────────────`.trim();
}

export function getTools(jid) {
    const user = rpgDB.getUser(jid);
    if (!user) return null;

    const tierNames = ["None", "Wood", "Stone", "Iron", "Gold", "Diamond", "Netherite"];
    const tools = user.tools || {};

    const formatTool = (tool, name, emoji) => {
        if (!tool?.owned) return `${emoji} ${name}: ❌ Tidak punya`;
        const durPercent = Math.floor((tool.durability / tool.maxDurability) * 100);
        return `${emoji} ${name}: ${tierNames[tool.tier]} (${tool.durability}/${tool.maxDurability} - ${durPercent}%)`;
    };

    return `
╭───「 🛠️ *TOOLS* 」───
│ 
│ ${formatTool(tools.pickaxe, "Pickaxe", "⛏️")}
│ ${formatTool(tools.axe, "Axe", "🪓")}
│ ${formatTool(tools.fishingrod, "Fishing Rod", "🎣")}
│ ${formatTool(tools.sword, "Sword", "🗡️")}
│ ${formatTool(tools.bow, "Bow", "🏹")}
╰───────────────────`.trim();
}

// ═══════════════════════════════════════════════════
// ECONOMY HELPERS
// ═══════════════════════════════════════════════════

export function addMoney(jid, amount) {
    const current = rpgDB.getField(jid, "money") || 0;
    rpgDB.setField(jid, "money", current + amount);
    rpgDB.incrementField(jid, "stats.totalEarned", amount);
    return current + amount;
}

export function removeMoney(jid, amount) {
    const current = rpgDB.getField(jid, "money") || 0;
    if (current < amount) return false;
    rpgDB.setField(jid, "money", current - amount);
    rpgDB.incrementField(jid, "stats.totalSpent", amount);
    return current - amount;
}

export function transferMoney(fromJid, toJid, amount) {
    const fromMoney = rpgDB.getField(fromJid, "money") || 0;
    if (fromMoney < amount) return { success: false, message: "Uang tidak cukup" };

    removeMoney(fromJid, amount);
    addMoney(toJid, amount);

    return { success: true, message: `Berhasil transfer ${formatNumber(amount)} money` };
}

export function deposit(jid, amount) {
    const money = rpgDB.getField(jid, "money") || 0;
    if (money < amount) return { success: false, message: "Uang tidak cukup" };

    rpgDB.decrementField(jid, "money", amount);
    rpgDB.incrementField(jid, "bank", amount);

    return { success: true, message: `Berhasil deposit ${formatNumber(amount)} ke bank` };
}

export function withdraw(jid, amount) {
    const bank = rpgDB.getField(jid, "bank") || 0;
    if (bank < amount) return { success: false, message: "Saldo bank tidak cukup" };

    rpgDB.decrementField(jid, "bank", amount);
    rpgDB.incrementField(jid, "money", amount);

    return { success: true, message: `Berhasil withdraw ${formatNumber(amount)} dari bank` };
}

// ═══════════════════════════════════════════════════
// HEALTH & ENERGY
// ═══════════════════════════════════════════════════

export function heal(jid, amount) {
    const user = rpgDB.getUser(jid);
    if (!user) return false;

    const newHealth = Math.min(user.health + amount, user.maxHealth);
    rpgDB.setField(jid, "health", newHealth);
    return newHealth;
}

export function restoreEnergy(jid, amount) {
    const user = rpgDB.getUser(jid);
    if (!user) return false;

    const newEnergy = Math.min(user.energy + amount, user.maxEnergy);
    rpgDB.setField(jid, "energy", newEnergy);
    return newEnergy;
}

export function useEnergy(jid, amount) {
    const energy = rpgDB.getField(jid, "energy") || 0;
    if (energy < amount) return false;

    rpgDB.setField(jid, "energy", energy - amount);
    return true;
}

export function takeDamage(jid, amount) {
    const user = rpgDB.getUser(jid);
    if (!user) return false;

    const actualDamage = Math.max(1, amount - user.defense);
    const newHealth = Math.max(0, user.health - actualDamage);

    rpgDB.setField(jid, "health", newHealth);

    if (newHealth <= 0) {
        rpgDB.incrementField(jid, "stats.totalDeaths");
        rpgDB.setField(jid, "health", Math.floor(user.maxHealth / 2));
        return { died: true, damage: actualDamage };
    }

    return { died: false, damage: actualDamage, health: newHealth };
}

// ═══════════════════════════════════════════════════
// TOOL DURABILITY
// ═══════════════════════════════════════════════════

export function useTool(jid, toolType) {
    const tool = rpgDB.getField(jid, `tools.${toolType}`);
    if (!tool || !tool.owned || tool.durability <= 0) {
        return { success: false, broken: true };
    }

    const newDurability = tool.durability - 1;
    rpgDB.setField(jid, `tools.${toolType}.durability`, newDurability);

    if (newDurability <= 0) {
        return { success: true, broken: true, message: `${toolType} kamu rusak!` };
    }

    return { success: true, broken: false, durability: newDurability };
}

export function repairTool(jid, toolType, repairAmount) {
    const tool = rpgDB.getField(jid, `tools.${toolType}`);
    if (!tool || !tool.owned) return false;

    const newDurability = Math.min(tool.durability + repairAmount, tool.maxDurability);
    rpgDB.setField(jid, `tools.${toolType}.durability`, newDurability);

    return newDurability;
}

// ═══════════════════════════════════════════════════
// COOLDOWN HELPERS
// ═══════════════════════════════════════════════════

export function checkCooldown(jid, action) {
    if (rpgDB.isOnCooldown(jid, action)) {
        const remaining = rpgDB.getCooldownRemaining(jid, action);
        return {
            onCooldown: true,
            remaining,
            message: `⏰ Kamu masih cooldown! Tunggu *${formatDuration(remaining)}* lagi.`
        };
    }
    return { onCooldown: false };
}

export function setCooldown(jid, action, duration) {
    return rpgDB.setCooldown(jid, action, duration);
}

// ═══════════════════════════════════════════════════
// RESOURCE MANAGEMENT
// ═══════════════════════════════════════════════════

export function addResource(jid, resourceType, amount) {
    return rpgDB.incrementField(jid, `resources.${resourceType}`, amount);
}

export function removeResource(jid, resourceType, amount) {
    const current = rpgDB.getField(jid, `resources.${resourceType}`) || 0;
    if (current < amount) return false;
    rpgDB.setField(jid, `resources.${resourceType}`, current - amount);
    return true;
}

export function addFish(jid, fishType, amount = 1) {
    return rpgDB.incrementField(jid, `fish.${fishType}`, amount);
}

export function addAnimal(jid, animalType, amount = 1) {
    return rpgDB.incrementField(jid, `animals.${animalType}`, amount);
}

export function addFood(jid, foodType, amount = 1) {
    return rpgDB.incrementField(jid, `food.${foodType}`, amount);
}

export function useFood(jid, foodType, healAmount, energyAmount) {
    const current = rpgDB.getField(jid, `food.${foodType}`) || 0;
    if (current < 1) return false;

    rpgDB.decrementField(jid, `food.${foodType}`);
    heal(jid, healAmount);
    restoreEnergy(jid, energyAmount);

    return true;
}

// ═══════════════════════════════════════════════════
// LEADERBOARD
// ═══════════════════════════════════════════════════

export function getLeaderboard(type = "level", limit = 10) {
    const fieldMap = {
        level: "level",
        money: "money",
        bank: "bank",
        exp: "exp",
        kills: "stats.totalKills",
    };

    const field = fieldMap[type] || "level";
    return rpgDB.getLeaderboard(field, limit);
}

// ═══════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════

export default {
    getOrCreateUser,
    isRegistered,
    registerUser,
    getProfile,
    getInventory,
    getTools,
    addMoney,
    removeMoney,
    transferMoney,
    deposit,
    withdraw,
    heal,
    restoreEnergy,
    useEnergy,
    takeDamage,
    useTool,
    repairTool,
    checkCooldown,
    setCooldown,
    addResource,
    removeResource,
    addFish,
    addAnimal,
    addFood,
    useFood,
    getLeaderboard,
};
