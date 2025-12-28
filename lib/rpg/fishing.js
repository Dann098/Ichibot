/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎣 RPG FISHING SYSTEM              ║
 * ╠══════════════════════════════════════════════╣
 * ║ - Fish rarity tiers                          ║
 * ║ - Luck-based drop rates                      ║
 * ║ - Fishing rod tier bonus                     ║
 * ╚══════════════════════════════════════════════╝
 */

// ═══════════════════════════════════════════════════
// FISH DEFINITIONS
// ═══════════════════════════════════════════════════

const FISH = {
    // COMMON (45%)
    sardine: { id: "sardine", name: "Sardine", emoji: "🐟", rarity: "common", baseChance: 20, sellPrice: 5, amount: [1, 3] },
    anchovy: { id: "anchovy", name: "Anchovy", emoji: "🐟", rarity: "common", baseChance: 15, sellPrice: 8, amount: [1, 3] },
    carp: { id: "carp", name: "Carp", emoji: "🐠", rarity: "common", baseChance: 10, sellPrice: 12, amount: [1, 2] },

    // UNCOMMON (30%)
    salmon: { id: "salmon", name: "Salmon", emoji: "🐡", rarity: "uncommon", baseChance: 12, sellPrice: 35, amount: [1, 2] },
    trout: { id: "trout", name: "Trout", emoji: "🐠", rarity: "uncommon", baseChance: 10, sellPrice: 40, amount: [1, 2] },
    bass: { id: "bass", name: "Bass", emoji: "🐟", rarity: "uncommon", baseChance: 8, sellPrice: 45, amount: [1, 2] },

    // RARE (15%)
    tuna: { id: "tuna", name: "Tuna", emoji: "🐟", rarity: "rare", baseChance: 6, sellPrice: 120, amount: [1, 1] },
    swordfish: { id: "swordfish", name: "Swordfish", emoji: "🗡️", rarity: "rare", baseChance: 5, sellPrice: 150, amount: [1, 1] },
    lobster: { id: "lobster", name: "Lobster", emoji: "🦞", rarity: "rare", baseChance: 4, sellPrice: 180, amount: [1, 1] },

    // EPIC (7%)
    shark: { id: "shark", name: "Shark", emoji: "🦈", rarity: "epic", baseChance: 3, sellPrice: 450, amount: [1, 1] },
    giant_squid: { id: "giant_squid", name: "Giant Squid", emoji: "🦑", rarity: "epic", baseChance: 2.5, sellPrice: 500, amount: [1, 1] },
    manta_ray: { id: "manta_ray", name: "Manta Ray", emoji: "🐙", rarity: "epic", baseChance: 1.5, sellPrice: 550, amount: [1, 1] },

    // LEGENDARY (2.5%)
    golden_koi: { id: "golden_koi", name: "Golden Koi", emoji: "🐠", rarity: "legendary", baseChance: 1.2, sellPrice: 1800, amount: [1, 1] },
    leviathan: { id: "leviathan", name: "Leviathan", emoji: "🐋", rarity: "legendary", baseChance: 0.8, sellPrice: 2500, amount: [1, 1] },
    sea_dragon: { id: "sea_dragon", name: "Sea Dragon", emoji: "🐉", rarity: "legendary", baseChance: 0.5, sellPrice: 3000, amount: [1, 1] },

    // MYTHIC (0.5%)
    poseidons_catch: { id: "poseidons_catch", name: "Poseidon's Catch", emoji: "🔱", rarity: "mythic", baseChance: 0.3, sellPrice: 8000, amount: [1, 1] },
    abyss_fish: { id: "abyss_fish", name: "Abyss Fish", emoji: "👁️", rarity: "mythic", baseChance: 0.2, sellPrice: 10000, amount: [1, 1] },
};

// ═══════════════════════════════════════════════════
// FISHING ROD TIERS
// ═══════════════════════════════════════════════════

const FISHING_ROD_TIERS = {
    1: { name: "Wood", bonus: 0, rareMultiplier: 1.0, durability: 40 },
    2: { name: "Bamboo", bonus: 0.15, rareMultiplier: 1.2, durability: 80 },
    3: { name: "Iron", bonus: 0.30, rareMultiplier: 1.5, durability: 150 },
    4: { name: "Golden", bonus: 0.50, rareMultiplier: 2.0, durability: 120 },
    5: { name: "Magic", bonus: 0.80, rareMultiplier: 2.5, durability: 300 },
    6: { name: "Legendary", bonus: 1.20, rareMultiplier: 4.0, durability: 500 },
};

// ═══════════════════════════════════════════════════
// RARITY CONFIG  
// ═══════════════════════════════════════════════════

const RARITY_ORDER = ["common", "uncommon", "rare", "epic", "legendary", "mythic"];
const RARITY_EMOJI = {
    common: "⚪",
    uncommon: "🟢",
    rare: "🔵",
    epic: "🟣",
    legendary: "🟡",
    mythic: "🔴",
};

// ═══════════════════════════════════════════════════
// FISHING FUNCTIONS
// ═══════════════════════════════════════════════════

/**
 * Calculate drop chance with luck and fishing rod tier
 */
function calculateDropChance(baseChance, luck, rodTier, fishRarity) {
    const tierData = FISHING_ROD_TIERS[rodTier] || FISHING_ROD_TIERS[1];

    // Base formula
    let finalChance = baseChance * (1 + luck / 100);

    // Rod bonus for all drops
    finalChance *= (1 + tierData.bonus);

    // Extra multiplier for rare+ drops
    if (RARITY_ORDER.indexOf(fishRarity) >= 2) {
        finalChance *= tierData.rareMultiplier;
    }

    return finalChance;
}

/**
 * Roll fishing drops
 */
function rollFishingDrops(luck = 0, rodTier = 1, fishingBonus = 0) {
    const drops = [];
    const adjustedLuck = luck + (fishingBonus * 100);

    for (const fish of Object.values(FISH)) {
        const chance = calculateDropChance(fish.baseChance, adjustedLuck, rodTier, fish.rarity);

        if (Math.random() * 100 < chance) {
            const amount = fish.amount[0] + Math.floor(Math.random() * (fish.amount[1] - fish.amount[0] + 1));
            drops.push({
                id: fish.id,
                name: fish.name,
                emoji: fish.emoji,
                rarity: fish.rarity,
                amount,
                sellPrice: fish.sellPrice * amount,
            });
        }
    }

    // Guarantee at least 1 drop (sardine)
    if (drops.length === 0) {
        const sardine = FISH.sardine;
        drops.push({
            id: sardine.id,
            name: sardine.name,
            emoji: sardine.emoji,
            rarity: sardine.rarity,
            amount: 1,
            sellPrice: sardine.sellPrice,
        });
    }

    // Sort by rarity (rarest first)
    drops.sort((a, b) => {
        return RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
    });

    return drops;
}

/**
 * Format fishing drops for display
 */
function formatFishingDrops(drops) {
    if (!drops || drops.length === 0) return "Tidak mendapat apapun...";

    let text = "🎣 *HASIL MEMANCING:*\n";

    for (const drop of drops) {
        const rarityEmoji = RARITY_EMOJI[drop.rarity] || "⚪";
        text += `${drop.emoji} ${drop.name} x${drop.amount} ${rarityEmoji}\n`;
    }

    const totalValue = drops.reduce((sum, d) => sum + d.sellPrice, 0);
    text += `\n💰 Total nilai: ${totalValue}`;

    return text.trim();
}

/**
 * Get fish by ID
 */
function getFish(id) {
    return FISH[id] || null;
}

/**
 * Calculate total exp from fishing
 */
function calculateFishingExp(drops) {
    let exp = 5; // Base exp

    for (const drop of drops) {
        const rarityIndex = RARITY_ORDER.indexOf(drop.rarity);
        exp += (rarityIndex + 1) * drop.amount * 3;
    }

    return exp;
}

export {
    FISH,
    FISHING_ROD_TIERS,
    RARITY_ORDER,
    RARITY_EMOJI,
    calculateDropChance,
    rollFishingDrops,
    formatFishingDrops,
    getFish,
    calculateFishingExp,
};

export default {
    FISH,
    FISHING_ROD_TIERS,
    rollFishingDrops,
    formatFishingDrops,
    calculateFishingExp,
};
