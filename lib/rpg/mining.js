/**
 * ╔══════════════════════════════════════════════╗
 * ║           ⛏️ RPG MINING SYSTEM               ║
 * ╠══════════════════════════════════════════════╣
 * ║ - Ore rarity tiers                           ║
 * ║ - Luck-based drop rates                      ║
 * ║ - Pickaxe tier bonus                         ║
 * ╚══════════════════════════════════════════════╝
 */

// ═══════════════════════════════════════════════════
// ORE DEFINITIONS
// ═══════════════════════════════════════════════════

const ORES = {
    // COMMON (50%)
    stone: { id: "stone", name: "Stone", emoji: "🪨", rarity: "common", baseChance: 35, sellPrice: 5, amount: [2, 5] },
    coal: { id: "coal", name: "Coal", emoji: "⬛", rarity: "common", baseChance: 15, sellPrice: 8, amount: [1, 3] },

    // UNCOMMON (30%)
    iron: { id: "iron", name: "Iron", emoji: "🔩", rarity: "uncommon", baseChance: 18, sellPrice: 25, amount: [1, 3] },
    copper: { id: "copper", name: "Copper", emoji: "🟤", rarity: "uncommon", baseChance: 12, sellPrice: 20, amount: [1, 2] },

    // RARE (15%)
    gold: { id: "gold", name: "Gold", emoji: "🥇", rarity: "rare", baseChance: 10, sellPrice: 100, amount: [1, 2] },
    silver: { id: "silver", name: "Silver", emoji: "🥈", rarity: "rare", baseChance: 5, sellPrice: 80, amount: [1, 2] },

    // EPIC (4%)
    diamond: { id: "diamond", name: "Diamond", emoji: "💎", rarity: "epic", baseChance: 2.5, sellPrice: 400, amount: [1, 1] },
    emerald: { id: "emerald", name: "Emerald", emoji: "💚", rarity: "epic", baseChance: 1.5, sellPrice: 350, amount: [1, 1] },

    // LEGENDARY (1%)
    mythril: { id: "mythril", name: "Mythril", emoji: "🔮", rarity: "legendary", baseChance: 0.6, sellPrice: 1500, amount: [1, 1] },
    adamantine: { id: "adamantine", name: "Adamantine", emoji: "⚫", rarity: "legendary", baseChance: 0.4, sellPrice: 2000, amount: [1, 1] },
};

// ═══════════════════════════════════════════════════
// PICKAXE TIERS
// ═══════════════════════════════════════════════════

const PICKAXE_TIERS = {
    1: { name: "Wood", bonus: 0, rareMultiplier: 1.0, durability: 50 },
    2: { name: "Stone", bonus: 0.10, rareMultiplier: 1.1, durability: 100 },
    3: { name: "Iron", bonus: 0.20, rareMultiplier: 1.3, durability: 200 },
    4: { name: "Gold", bonus: 0.30, rareMultiplier: 1.5, durability: 150 },
    5: { name: "Diamond", bonus: 0.50, rareMultiplier: 2.0, durability: 500 },
    6: { name: "Netherite", bonus: 0.80, rareMultiplier: 3.0, durability: 1000 },
};

// ═══════════════════════════════════════════════════
// RARITY CONFIG
// ═══════════════════════════════════════════════════

const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary"];
const RARITY_EMOJI = {
    common: "⚪",
    uncommon: "🟢",
    rare: "🔵",
    epic: "🟣",
    legendary: "🟡",
};

// ═══════════════════════════════════════════════════
// MINING FUNCTIONS
// ═══════════════════════════════════════════════════

/**
 * Calculate drop chance with luck and pickaxe tier
 * @param {number} baseChance - Base chance percentage
 * @param {number} luck - Player luck (0-100+)
 * @param {number} pickaxeTier - Pickaxe tier (1-6)
 * @param {string} oreRarity - Ore rarity
 * @returns {number} Final chance
 */
function calculateDropChance(baseChance, luck, pickaxeTier, oreRarity) {
    const tierData = PICKAXE_TIERS[pickaxeTier] || PICKAXE_TIERS[1];

    // Base formula
    let finalChance = baseChance * (1 + luck / 100);

    // Pickaxe bonus for all drops
    finalChance *= (1 + tierData.bonus);

    // Extra multiplier for rare+ drops
    if (RARITY_ORDER.indexOf(oreRarity) >= 2) {
        finalChance *= tierData.rareMultiplier;
    }

    return finalChance;
}

/**
 * Roll mining drops
 * @param {number} luck - Player luck
 * @param {number} pickaxeTier - Pickaxe tier
 * @param {number} miningBonus - Additional mining bonus (from race/skills)
 * @returns {Array} Array of drops
 */
function rollMiningDrops(luck = 0, pickaxeTier = 1, miningBonus = 0) {
    const drops = [];
    const adjustedLuck = luck + (miningBonus * 100);

    for (const ore of Object.values(ORES)) {
        const chance = calculateDropChance(ore.baseChance, adjustedLuck, pickaxeTier, ore.rarity);

        if (Math.random() * 100 < chance) {
            const amount = ore.amount[0] + Math.floor(Math.random() * (ore.amount[1] - ore.amount[0] + 1));
            drops.push({
                id: ore.id,
                name: ore.name,
                emoji: ore.emoji,
                rarity: ore.rarity,
                amount,
                sellPrice: ore.sellPrice * amount,
            });
        }
    }

    // Guarantee at least 1 drop (stone)
    if (drops.length === 0) {
        const stone = ORES.stone;
        drops.push({
            id: stone.id,
            name: stone.name,
            emoji: stone.emoji,
            rarity: stone.rarity,
            amount: 1,
            sellPrice: stone.sellPrice,
        });
    }

    // Sort by rarity (rarest first)
    drops.sort((a, b) => {
        return RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
    });

    return drops;
}

/**
 * Format mining drops for display
 */
function formatMiningDrops(drops) {
    if (!drops || drops.length === 0) return "Tidak mendapat apapun...";

    let text = "📦 *HASIL MINING:*\n";

    for (const drop of drops) {
        const rarityEmoji = RARITY_EMOJI[drop.rarity] || "⚪";
        text += `${drop.emoji} ${drop.name} x${drop.amount} ${rarityEmoji}\n`;
    }

    const totalValue = drops.reduce((sum, d) => sum + d.sellPrice, 0);
    text += `\n💰 Total nilai: ${totalValue}`;

    return text.trim();
}

/**
 * Get ore by ID
 */
function getOre(id) {
    return ORES[id] || null;
}

/**
 * Calculate total exp from mining
 */
function calculateMiningExp(drops) {
    let exp = 5; // Base exp

    for (const drop of drops) {
        const rarityIndex = RARITY_ORDER.indexOf(drop.rarity);
        exp += (rarityIndex + 1) * drop.amount * 2;
    }

    return exp;
}

export {
    ORES,
    PICKAXE_TIERS,
    RARITY_ORDER,
    RARITY_EMOJI,
    calculateDropChance,
    rollMiningDrops,
    formatMiningDrops,
    getOre,
    calculateMiningExp,
};

export default {
    ORES,
    PICKAXE_TIERS,
    rollMiningDrops,
    formatMiningDrops,
    calculateMiningExp,
};
