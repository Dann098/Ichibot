/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎮 RPG CONSTANTS & CONFIG          ║
 * ╠══════════════════════════════════════════════╣
 * ║ Bot Name   : Ichibot                         ║
 * ║ Feature    : RPG Game System                 ║
 * ╚══════════════════════════════════════════════╝
 */

// ═══════════════════════════════════════════════════
// COOLDOWN DURATIONS (dalam milidetik)
// ═══════════════════════════════════════════════════

export const COOLDOWNS = {
    mine: 60 * 1000,           // 1 menit
    chop: 60 * 1000,           // 1 menit
    fish: 90 * 1000,           // 1.5 menit
    hunt: 120 * 1000,          // 2 menit
    adventure: 300 * 1000,     // 5 menit
    daily: 24 * 60 * 60 * 1000,   // 24 jam
    weekly: 7 * 24 * 60 * 60 * 1000, // 7 hari
    work: 180 * 1000,          // 3 menit
    crime: 300 * 1000,         // 5 menit
    rob: 600 * 1000,           // 10 menit
    duel: 120 * 1000,          // 2 menit
    heal: 60 * 1000,           // 1 menit
    cook: 30 * 1000,           // 30 detik
    craft: 60 * 1000,          // 1 menit
    trade: 30 * 1000,          // 30 detik
    pet_feed: 300 * 1000,      // 5 menit
    pet_train: 600 * 1000,     // 10 menit
    dungeon: 1800 * 1000,      // 30 menit
    boss: 3600 * 1000,         // 1 jam
};

// ═══════════════════════════════════════════════════
// RARITY DEFINITIONS
// ═══════════════════════════════════════════════════

export const RARITY = {
    COMMON: { name: "Common", emoji: "⚪", color: "#FFFFFF", chance: 50 },
    UNCOMMON: { name: "Uncommon", emoji: "🟢", color: "#00FF00", chance: 25 },
    RARE: { name: "Rare", emoji: "🔵", color: "#0000FF", chance: 15 },
    EPIC: { name: "Epic", emoji: "🟣", color: "#800080", chance: 7 },
    LEGENDARY: { name: "Legendary", emoji: "🟡", color: "#FFD700", chance: 2.5 },
    MYTHIC: { name: "Mythic", emoji: "🔴", color: "#FF0000", chance: 0.5 },
};

// ═══════════════════════════════════════════════════
// MINING DROPS
// ═══════════════════════════════════════════════════

export const MINING_DROPS = {
    stone: { name: "Stone", emoji: "🪨", chance: 40, value: 5 },
    coal: { name: "Coal", emoji: "⚫", chance: 25, value: 10 },
    iron: { name: "Iron", emoji: "🔩", chance: 15, value: 25 },
    copper: { name: "Copper", emoji: "🟠", chance: 10, value: 20 },
    gold: { name: "Gold", emoji: "🥇", chance: 6, value: 50 },
    diamond: { name: "Diamond", emoji: "💎", chance: 3, value: 200 },
    emerald: { name: "Emerald", emoji: "💚", chance: 1, value: 300 },
};

// ═══════════════════════════════════════════════════
// FISHING DROPS
// ═══════════════════════════════════════════════════

export const FISHING_DROPS = {
    common_fish: { name: "Common Fish", emoji: "🐟", chance: 30, value: 10 },
    salmon: { name: "Salmon", emoji: "🐟", chance: 20, value: 15 },
    tuna: { name: "Tuna", emoji: "🐟", chance: 15, value: 25 },
    cod: { name: "Cod", emoji: "🐟", chance: 12, value: 20 },
    shrimp: { name: "Shrimp", emoji: "🦐", chance: 8, value: 30 },
    crab: { name: "Crab", emoji: "🦀", chance: 5, value: 50 },
    lobster: { name: "Lobster", emoji: "🦞", chance: 4, value: 75 },
    octopus: { name: "Octopus", emoji: "🐙", chance: 3, value: 100 },
    shark: { name: "Shark", emoji: "🦈", chance: 2, value: 200 },
    whale: { name: "Whale", emoji: "🐋", chance: 0.8, value: 500 },
    golden_fish: { name: "Golden Fish", emoji: "✨🐟", chance: 0.2, value: 1000 },
};

// ═══════════════════════════════════════════════════
// HUNTING DROPS
// ═══════════════════════════════════════════════════

export const HUNTING_DROPS = {
    rabbit: { name: "Rabbit", emoji: "🐰", chance: 25, value: 15, meat: 1 },
    chicken: { name: "Chicken", emoji: "🐔", chance: 20, value: 20, meat: 2 },
    deer: { name: "Deer", emoji: "🦌", chance: 18, value: 40, meat: 4 },
    boar: { name: "Boar", emoji: "🐗", chance: 15, value: 50, meat: 5 },
    wolf: { name: "Wolf", emoji: "🐺", chance: 10, value: 75, meat: 3 },
    bear: { name: "Bear", emoji: "🐻", chance: 6, value: 150, meat: 8 },
    tiger: { name: "Tiger", emoji: "🐯", chance: 4, value: 250, meat: 6 },
    lion: { name: "Lion", emoji: "🦁", chance: 1.5, value: 400, meat: 7 },
    elephant: { name: "Elephant", emoji: "🐘", chance: 0.4, value: 700, meat: 15 },
    dragon: { name: "Dragon", emoji: "🐉", chance: 0.1, value: 2000, meat: 20 },
};

// ═══════════════════════════════════════════════════
// WOOD TYPES
// ═══════════════════════════════════════════════════

export const CHOPPING_DROPS = {
    wood: { name: "Wood", emoji: "🪵", chance: 60, value: 5 },
    oak: { name: "Oak Wood", emoji: "🪵", chance: 25, value: 10 },
    birch: { name: "Birch Wood", emoji: "🪵", chance: 10, value: 15 },
    dark_oak: { name: "Dark Oak", emoji: "🪵", chance: 4, value: 25 },
    magic_wood: { name: "Magic Wood", emoji: "✨🪵", chance: 1, value: 100 },
};

// ═══════════════════════════════════════════════════
// PET TYPES
// ═══════════════════════════════════════════════════

export const PET_TYPES = {
    dog: { name: "Dog", emoji: "🐕", rarity: "COMMON", baseStats: { damage: 5, defense: 3 } },
    cat: { name: "Cat", emoji: "🐈", rarity: "COMMON", baseStats: { damage: 3, defense: 2, luck: 5 } },
    bird: { name: "Bird", emoji: "🐦", rarity: "UNCOMMON", baseStats: { damage: 4, speed: 10 } },
    wolf: { name: "Wolf", emoji: "🐺", rarity: "RARE", baseStats: { damage: 10, defense: 5 } },
    tiger: { name: "Tiger", emoji: "🐯", rarity: "EPIC", baseStats: { damage: 15, defense: 8 } },
    dragon: { name: "Dragon", emoji: "🐉", rarity: "LEGENDARY", baseStats: { damage: 25, defense: 15, fire: 20 } },
    phoenix: { name: "Phoenix", emoji: "🔥🐦", rarity: "MYTHIC", baseStats: { damage: 30, defense: 20, revive: 1 } },
};

// ═══════════════════════════════════════════════════
// CRATE REWARDS
// ═══════════════════════════════════════════════════

export const CRATE_REWARDS = {
    common_crate: {
        money: { min: 50, max: 200 },
        exp: { min: 10, max: 50 },
        items: ["stone", "wood", "common_fish"],
    },
    rare_crate: {
        money: { min: 200, max: 500 },
        exp: { min: 50, max: 150 },
        items: ["iron", "gold", "salmon", "deer"],
    },
    epic_crate: {
        money: { min: 500, max: 1500 },
        exp: { min: 150, max: 400 },
        items: ["gold", "diamond", "lobster", "bear"],
    },
    legendary_crate: {
        money: { min: 1500, max: 5000 },
        exp: { min: 400, max: 1000 },
        items: ["diamond", "emerald", "shark", "lion"],
    },
    mythic_crate: {
        money: { min: 5000, max: 15000 },
        exp: { min: 1000, max: 3000 },
        items: ["emerald", "golden_fish", "dragon", "magic_wood"],
    },
};

// ═══════════════════════════════════════════════════
// SHOP ITEMS
// ═══════════════════════════════════════════════════

export const SHOP_TOOLS = {
    wood_pickaxe: { name: "Wood Pickaxe", emoji: "⛏️", tier: 1, price: 100, durability: 50 },
    stone_pickaxe: { name: "Stone Pickaxe", emoji: "⛏️", tier: 2, price: 300, durability: 100 },
    iron_pickaxe: { name: "Iron Pickaxe", emoji: "⛏️", tier: 3, price: 800, durability: 200 },
    gold_pickaxe: { name: "Gold Pickaxe", emoji: "⛏️", tier: 4, price: 1500, durability: 150 },
    diamond_pickaxe: { name: "Diamond Pickaxe", emoji: "💎⛏️", tier: 5, price: 5000, durability: 500 },

    wood_fishingrod: { name: "Wood Fishing Rod", emoji: "🎣", tier: 1, price: 150, durability: 40 },
    bamboo_fishingrod: { name: "Bamboo Fishing Rod", emoji: "🎣", tier: 2, price: 400, durability: 80 },
    iron_fishingrod: { name: "Iron Fishing Rod", emoji: "🎣", tier: 3, price: 1000, durability: 150 },
    golden_fishingrod: { name: "Golden Fishing Rod", emoji: "🎣", tier: 4, price: 2500, durability: 250 },

    wood_sword: { name: "Wood Sword", emoji: "🗡️", tier: 1, price: 100, durability: 40, damage: 5 },
    stone_sword: { name: "Stone Sword", emoji: "🗡️", tier: 2, price: 250, durability: 80, damage: 10 },
    iron_sword: { name: "Iron Sword", emoji: "🗡️", tier: 3, price: 600, durability: 150, damage: 20 },
    gold_sword: { name: "Gold Sword", emoji: "🗡️", tier: 4, price: 1200, durability: 100, damage: 25 },
    diamond_sword: { name: "Diamond Sword", emoji: "💎🗡️", tier: 5, price: 4000, durability: 400, damage: 40 },
};

export const SHOP_FOOD = {
    bread: { name: "Bread", emoji: "🍞", price: 20, heal: 10, energy: 5 },
    apple: { name: "Apple", emoji: "🍎", price: 15, heal: 8, energy: 8 },
    cooked_meat: { name: "Cooked Meat", emoji: "🍖", price: 50, heal: 30, energy: 15 },
    cooked_fish: { name: "Cooked Fish", emoji: "🍣", price: 40, heal: 25, energy: 10 },
    golden_apple: { name: "Golden Apple", emoji: "🌟🍎", price: 500, heal: 100, energy: 50 },
    potion_health: { name: "Health Potion", emoji: "❤️🧪", price: 200, heal: 50, energy: 0 },
    potion_energy: { name: "Energy Potion", emoji: "⚡🧪", price: 150, heal: 0, energy: 50 },
};

// ═══════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════

/**
 * Roll untuk mendapatkan item berdasarkan chance
 * @param {Object} dropTable - Tabel drop dengan chance
 * @param {number} luckMultiplier - Pengali luck (default 1)
 * @returns {string|null} - Key item yang didapat atau null
 */
export function rollDrop(dropTable, luckMultiplier = 1) {
    const totalChance = Object.values(dropTable).reduce((sum, item) => sum + item.chance, 0);
    let roll = Math.random() * totalChance;

    // Luck meningkatkan chance item rare
    if (luckMultiplier > 1) {
        roll = roll / luckMultiplier;
    }

    for (const [key, item] of Object.entries(dropTable)) {
        if (roll < item.chance) {
            return key;
        }
        roll -= item.chance;
    }

    // Fallback ke item pertama
    return Object.keys(dropTable)[0];
}

/**
 * Roll multiple items
 * @param {Object} dropTable - Tabel drop
 * @param {number} count - Jumlah roll
 * @param {number} luckMultiplier - Pengali luck
 * @returns {Object} - Object dengan count per item
 */
export function rollMultipleDrops(dropTable, count, luckMultiplier = 1) {
    const results = {};

    for (let i = 0; i < count; i++) {
        const item = rollDrop(dropTable, luckMultiplier);
        results[item] = (results[item] || 0) + 1;
    }

    return results;
}

/**
 * Generate random number dalam range
 */
export function randomRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Format angka dengan separator
 */
export function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Format durasi ke string readable
 */
export function formatDuration(ms) {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}h ${hours % 24}j ${minutes % 60}m`;
    if (hours > 0) return `${hours}j ${minutes % 60}m ${seconds % 60}d`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}d`;
    return `${seconds}d`;
}

/**
 * Pick random item dari array
 */
export function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Generate UUID sederhana
 */
export function generateId() {
    return 'xxxx-xxxx-xxxx'.replace(/[x]/g, () => {
        return (Math.random() * 16 | 0).toString(16);
    }) + '-' + Date.now().toString(16);
}
