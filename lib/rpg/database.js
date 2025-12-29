/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎮 RPG DATABASE HANDLER            ║
 * ╠══════════════════════════════════════════════╣
 * ║ Terintegrasi dengan users.js                 ║
 * ║ Money & Level menggunakan user utama         ║
 * ╚══════════════════════════════════════════════╝
 */

import { db, findUser, saveUsers } from "../users.js";

// ═══════════════════════════════════════════════════
// DEFAULT RPG SCHEMA (nested dalam user)
// Money & Level TIDAK di sini - pakai user.money & user.level utama
// ═══════════════════════════════════════════════════

const DEFAULT_RPG_SCHEMA = {
    registered: false,
    name: "Adventurer",
    registeredAt: null,

    // Stats (level & money di user utama)
    exp: 0,
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    mana: 50,
    maxMana: 50,
    strength: 10,
    defense: 5,
    speed: 10,
    luck: 0,

    // Bank (terpisah dari cash)
    bank: 0,

    // Equipment slots
    equipped: {
        weapon: null,    // ID dari equipment
        armor: null,
        helmet: null,
        boots: null,
    },

    // Inventory (owned equipment IDs)
    inventory: {
        weapons: [],
        armor: [],
        helmets: [],
        boots: [],
    },

    // Skills
    skills: {
        active: [],      // Max 3 equipped active skills
        learned: [],     // All learned skill IDs
        passives: [],    // Purchased passive skills
    },

    // Materials (for crafting)
    materials: {
        // Mining
        stone: 0, coal: 0, iron: 0, copper: 0, gold: 0, silver: 0,
        diamond: 0, emerald: 0, mythril: 0, adamantine: 0,
        // Chopping
        wood: 0,
        // Monster drops
        cloth: 0, leather: 0, string: 0,
        magic_essence: 0, void_essence: 0, nature_essence: 0,
        dragon_scale: 0, harpy_feather: 0, legendary_core: 0,
    },

    // Fish
    fish: {
        sardine: 0, anchovy: 0, carp: 0,
        salmon: 0, trout: 0, bass: 0,
        tuna: 0, swordfish: 0, lobster: 0,
        shark: 0, giant_squid: 0, manta_ray: 0,
        golden_koi: 0, leviathan: 0, sea_dragon: 0,
        poseidons_catch: 0, abyss_fish: 0,
    },

    // Animals
    animals: {
        rabbit: 0, chicken: 0, deer: 0, boar: 0, wolf: 0, bear: 0, tiger: 0, lion: 0, elephant: 0, dragon: 0,
    },

    // Food
    food: {
        raw_meat: 0, raw_fish: 0, raw_chicken: 0, cooked_meat: 0, cooked_fish: 0, cooked_chicken: 0,
        bread: 0, apple: 0, golden_apple: 0, potion_health: 0, potion_energy: 0, potion_strength: 0,
    },

    // Tools (untuk mining/fishing)
    tools: {
        pickaxe: { owned: false, tier: 1, durability: 50, maxDurability: 50 },
        fishingrod: { owned: false, tier: 1, durability: 40, maxDurability: 40 },
        axe: { owned: false, tier: 1, durability: 50, maxDurability: 50 },
    },

    // Pets & Crates
    pets: [],           // Array of pet data objects
    activePet: null,    // Index of active pet in pets array
    eggs: [],           // Array of egg data { type, hatchTime }
    crates: { common_crate: 0, rare_crate: 0, epic_crate: 0, legendary_crate: 0, mythic_crate: 0 },

    // Cooldowns
    cooldowns: {
        mine: 0, chop: 0, fish: 0, hunt: 0, adventure: 0,
        daily: 0, weekly: 0, monthly: 0, work: 0, crime: 0, rob: 0, duel: 0,
        heal: 0, cook: 0, craft: 0, trade: 0, pet_feed: 0, pet_train: 0, dungeon: 0, boss: 0,
    },

    // Statistics
    stats: {
        totalMined: 0, totalChopped: 0, totalFished: 0, totalHunted: 0,
        totalKills: 0, totalDeaths: 0, totalEarned: 0, totalSpent: 0,
        totalDuels: 0, duelsWon: 0, duelsLost: 0, bossKills: 0, dungeonClears: 0,
        monstersKilled: 0, bossesKilled: 0,
    },

    achievements: [],
    quests: { active: [], completed: [] },
    guild: { id: null, role: null, joinedAt: null },

    // Daily skill use tracker
    dailySkillUse: {},
};

// ═══════════════════════════════════════════════════
// RPG DATABASE CLASS (menggunakan users.js)
// ═══════════════════════════════════════════════════

class RPGDatabase {
    constructor() {
        console.log("[✔] RPG Database integrated with users.js (money unified)");
    }

    findUserByJid(jid) {
        return findUser(jid);
    }

    /**
     * Get RPG data dari user
     * CATATAN: money diambil dari user.money, bukan user.rpg.money
     */
    getUser(jid) {
        const result = findUser(jid);
        if (!result) return null;

        const [, userData] = result;
        if (!userData.rpg) return null;

        // Gabungkan money & level utama ke dalam RPG data untuk kemudahan akses
        // Also dynamically calculate max stats based on level
        const level = userData.level || 1;
        const calculatedMaxHealth = 100 + (level - 1) * 10; // +10 HP per level
        const calculatedMaxEnergy = 100 + (level - 1) * 5;  // +5 Energy per level
        const calculatedMaxMana = 50 + (level - 1) * 3;     // +3 Mana per level

        return {
            ...userData.rpg,
            money: userData.money || 0, // Ambil dari user.money utama
            level: level, // Ambil dari user.level utama
            // Use the higher of stored or calculated max stats (in case of equipment bonuses)
            maxHealth: Math.max(userData.rpg.maxHealth || 100, calculatedMaxHealth),
            maxMana: Math.max(userData.rpg.maxMana || 50, calculatedMaxMana),
            maxEnergy: Math.max(userData.rpg.maxEnergy || 100, calculatedMaxEnergy),
            mana: userData.rpg.mana ?? calculatedMaxMana, // Default mana for older users
        };
    }

    hasUser(jid) {
        const result = findUser(jid);
        if (!result) return false;
        return result[1]?.rpg?.registered === true;
    }

    initUser(jid, name = "Adventurer") {
        const result = findUser(jid);
        if (!result) return null;

        const [userId, userData] = result;

        if (userData.rpg?.registered) {
            return {
                ...userData.rpg,
                money: userData.money || 0,
                level: userData.level || 1,
            };
        }

        const newRpg = JSON.parse(JSON.stringify(DEFAULT_RPG_SCHEMA));
        newRpg.name = name;
        newRpg.registered = true;
        newRpg.registeredAt = new Date().toISOString();

        db[userId].rpg = newRpg;
        db[userId].updatedAt = new Date().toISOString();

        return {
            ...db[userId].rpg,
            money: db[userId].money || 0,
            level: db[userId].level || 1,
        };
    }

    updateUser(jid, updateData) {
        const result = findUser(jid);
        if (!result) return false;

        const [userId] = result;
        if (!db[userId].rpg) return false;

        // Jika update money, update user.money utama
        if (updateData.money !== undefined) {
            db[userId].money = updateData.money;
            delete updateData.money;
        }

        // Jika update level, update user.level utama
        if (updateData.level !== undefined) {
            db[userId].level = updateData.level;
            delete updateData.level;
        }

        db[userId].rpg = this.deepMerge(db[userId].rpg, updateData);
        db[userId].updatedAt = new Date().toISOString();

        return true;
    }

    /**
     * Set field - KHUSUS untuk "money" akan di-redirect ke user.money
     */
    setField(jid, path, value) {
        const result = findUser(jid);
        if (!result) return false;

        const [userId] = result;

        // Jika path adalah "money", set ke user.money utama
        if (path === "money") {
            db[userId].money = value;
            db[userId].updatedAt = new Date().toISOString();
            return true;
        }

        // Jika path adalah "level", set ke user.level utama
        if (path === "level") {
            db[userId].level = value;
            db[userId].updatedAt = new Date().toISOString();
            return true;
        }

        if (!db[userId].rpg) return false;

        const keys = path.split(".");
        let obj = db[userId].rpg;

        for (let i = 0; i < keys.length - 1; i++) {
            if (!obj[keys[i]]) obj[keys[i]] = {};
            obj = obj[keys[i]];
        }

        obj[keys[keys.length - 1]] = value;
        db[userId].updatedAt = new Date().toISOString();

        return true;
    }

    /**
     * Get field - KHUSUS untuk "money" akan ambil dari user.money
     */
    getField(jid, path) {
        const result = findUser(jid);
        if (!result) return null;

        const [, userData] = result;

        // Jika path adalah "money", ambil dari user.money utama
        if (path === "money") {
            return userData.money || 0;
        }

        // Jika path adalah "level", ambil dari user.level utama
        if (path === "level") {
            return userData.level || 1;
        }

        if (!userData.rpg) return null;

        const keys = path.split(".");
        let obj = userData.rpg;

        for (const key of keys) {
            if (obj[key] === undefined) return null;
            obj = obj[key];
        }

        return obj;
    }

    incrementField(jid, path, amount = 1) {
        const currentValue = this.getField(jid, path) || 0;
        return this.setField(jid, path, currentValue + amount);
    }

    decrementField(jid, path, amount = 1) {
        const currentValue = this.getField(jid, path) || 0;
        return this.setField(jid, path, Math.max(0, currentValue - amount));
    }

    getAllUsers() {
        return Object.values(db)
            .filter(user => user.rpg?.registered)
            .map(user => ({
                ...user.rpg,
                money: user.money || 0, // Ambil dari user.money
                level: user.level || 1, // Ambil dari user.level
                username: user.username,
                aliases: user.aliases,
            }));
    }

    getUserCount() {
        return this.getAllUsers().length;
    }

    getLeaderboard(field, limit = 10) {
        const users = this.getAllUsers();
        return users
            .sort((a, b) => {
                const aVal = this.getFieldFromObject(a, field) || 0;
                const bVal = this.getFieldFromObject(b, field) || 0;
                return bVal - aVal;
            })
            .slice(0, limit);
    }

    getFieldFromObject(obj, path) {
        const keys = path.split(".");
        let result = obj;
        for (const key of keys) {
            if (result[key] === undefined) return null;
            result = result[key];
        }
        return result;
    }

    deepMerge(target, source) {
        const result = { ...target };
        for (const key in source) {
            if (source[key] instanceof Object && !Array.isArray(source[key])) {
                result[key] = this.deepMerge(result[key] || {}, source[key]);
            } else {
                result[key] = source[key];
            }
        }
        return result;
    }

    // === COOLDOWN HELPERS ===
    isOnCooldown(jid, action) {
        const cooldownEnd = this.getField(jid, `cooldowns.${action}`) || 0;
        return Date.now() < cooldownEnd;
    }

    getCooldownRemaining(jid, action) {
        const cooldownEnd = this.getField(jid, `cooldowns.${action}`) || 0;
        const remaining = cooldownEnd - Date.now();
        return remaining > 0 ? remaining : 0;
    }

    setCooldown(jid, action, durationMs) {
        return this.setField(jid, `cooldowns.${action}`, Date.now() + durationMs);
    }

    // === EXP & LEVEL ===
    addExp(jid, amount) {
        const rpg = this.getUser(jid);
        if (!rpg) return false;

        let exp = rpg.exp + amount;
        let level = rpg.level;
        let expNeeded = this.getExpNeeded(level);

        while (exp >= expNeeded) {
            exp -= expNeeded;
            level++;
            expNeeded = this.getExpNeeded(level);
        }

        this.setField(jid, "exp", exp);
        this.setField(jid, "level", level);
        this.setField(jid, "maxHealth", 100 + (level - 1) * 10);  // +10 HP per level
        this.setField(jid, "maxEnergy", 100 + (level - 1) * 5);   // +5 Energy per level
        this.setField(jid, "maxMana", 50 + (level - 1) * 3);      // +3 Mana per level

        return level;
    }

    getExpNeeded(level) {
        return Math.floor(100 * Math.pow(level, 1.5));
    }

    async save() {
        await saveUsers();
    }
}

// ═══════════════════════════════════════════════════
// SINGLETON INSTANCE
// ═══════════════════════════════════════════════════

const rpgDB = new RPGDatabase();

export { rpgDB, RPGDatabase, DEFAULT_RPG_SCHEMA };
export default rpgDB;
