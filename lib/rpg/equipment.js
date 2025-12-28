/**
 * ╔══════════════════════════════════════════════╗
 * ║           🛡️ RPG EQUIPMENT SYSTEM            ║
 * ╠══════════════════════════════════════════════╣
 * ║ - Weapons, Armor, Boots, Helmet              ║
 * ║ - Crafting recipes                           ║
 * ║ - Equipment stats                            ║
 * ╚══════════════════════════════════════════════╝
 */

// ═══════════════════════════════════════════════════
// RARITY DEFINITIONS
// ═══════════════════════════════════════════════════

const RARITY = {
    basic: { name: "Basic", emoji: "⚪", color: "#808080", sellMultiplier: 0.3 },
    common: { name: "Common", emoji: "🟢", color: "#00ff00", sellMultiplier: 0.4 },
    epic: { name: "Epic", emoji: "🟣", color: "#9900ff", sellMultiplier: 0.5 },
    rare: { name: "Rare", emoji: "🔵", color: "#0066ff", sellMultiplier: 0.6 },
    ultra_rare: { name: "Ultra Rare", emoji: "🟡", color: "#ffcc00", sellMultiplier: 0.7 },
    legendary: { name: "Legendary", emoji: "🟠", color: "#ff6600", sellMultiplier: 0.8 },
    mythic: { name: "Mythic", emoji: "🔴", color: "#ff0000", sellMultiplier: 0.9 },
};

// ═══════════════════════════════════════════════════
// WEAPONS
// ═══════════════════════════════════════════════════

const WEAPONS = {
    // SWORDS
    wooden_sword: {
        id: "wooden_sword",
        name: "Wooden Sword",
        type: "sword",
        rarity: "basic",
        damage: 5,
        effects: {},
        craft: { wood: 10 },
        buyPrice: 50,
        description: "Pedang kayu sederhana",
    },
    stone_sword: {
        id: "stone_sword",
        name: "Stone Sword",
        type: "sword",
        rarity: "basic",
        damage: 8,
        effects: {},
        craft: { stone: 15, wood: 5 },
        buyPrice: 100,
        description: "Pedang batu yang lebih kuat",
    },
    iron_sword: {
        id: "iron_sword",
        name: "Iron Sword",
        type: "sword",
        rarity: "common",
        damage: 15,
        effects: {},
        craft: { iron: 20, coal: 10 },
        buyPrice: 300,
        description: "Pedang besi yang tajam",
    },
    steel_sword: {
        id: "steel_sword",
        name: "Steel Sword",
        type: "sword",
        rarity: "epic",
        damage: 30,
        effects: { critChance: 0.05 },
        craft: { iron: 30, coal: 10, gold: 5 },
        buyPrice: 1000,
        description: "Pedang baja dengan ketajaman luar biasa",
    },
    dragon_blade: {
        id: "dragon_blade",
        name: "Dragon Blade",
        type: "sword",
        rarity: "rare",
        damage: 50,
        effects: { fireDamage: 0.2 },
        craft: { dragon_scale: 5, diamond: 20, mythril: 15 },
        buyPrice: 5000,
        description: "Pedang yang ditempa dari sisik naga",
    },
    legendary_blade: {
        id: "legendary_blade",
        name: "Legendary Blade",
        type: "sword",
        rarity: "ultra_rare",
        damage: 80,
        effects: { allDamage: 0.2 },
        craft: { legendary_core: 1, adamantine: 30, dragon_scale: 10 },
        buyPrice: 20000,
        description: "Pedang legendaris yang melampaui batas",
    },

    // BOWS
    wooden_bow: {
        id: "wooden_bow",
        name: "Wooden Bow",
        type: "bow",
        rarity: "basic",
        damage: 8,
        effects: { range: true },
        craft: { wood: 15, string: 5 },
        buyPrice: 80,
        description: "Busur kayu sederhana",
    },
    hunting_bow: {
        id: "hunting_bow",
        name: "Hunting Bow",
        type: "bow",
        rarity: "common",
        damage: 18,
        effects: { critChance: 0.10 },
        craft: { wood: 20, iron: 10, string: 10 },
        buyPrice: 400,
        description: "Busur berburu dengan akurasi tinggi",
    },
    elven_bow: {
        id: "elven_bow",
        name: "Elven Bow",
        type: "bow",
        rarity: "epic",
        damage: 35,
        effects: { critChance: 0.15 },
        craft: { mythril: 20, nature_essence: 15, string: 20 },
        buyPrice: 3000,
        description: "Busur elf dengan presisi sempurna",
    },

    // SPEARS
    wooden_spear: {
        id: "wooden_spear",
        name: "Wooden Spear",
        type: "spear",
        rarity: "basic",
        damage: 7,
        effects: { defenseBonus: 0.05 },
        craft: { wood: 20 },
        buyPrice: 60,
        description: "Tombak kayu untuk berburu",
    },
    iron_spear: {
        id: "iron_spear",
        name: "Iron Spear",
        type: "spear",
        rarity: "common",
        damage: 20,
        effects: { defenseBonus: 0.10 },
        craft: { iron: 25, wood: 15 },
        buyPrice: 350,
        description: "Tombak besi yang kuat",
    },
    dragon_spear: {
        id: "dragon_spear",
        name: "Dragon Spear",
        type: "spear",
        rarity: "rare",
        damage: 45,
        effects: { defenseBonus: 0.15, fireDamage: 0.1 },
        craft: { dragon_scale: 10, mythril: 15, diamond: 20 },
        buyPrice: 4500,
        description: "Tombak naga yang mematikan",
    },

    // STAFFS
    wooden_staff: {
        id: "wooden_staff",
        name: "Wooden Staff",
        type: "staff",
        rarity: "basic",
        damage: 3,
        effects: { magicPower: 10 },
        craft: { wood: 15, magic_essence: 5 },
        buyPrice: 100,
        description: "Tongkat sihir pemula",
    },
    magic_staff: {
        id: "magic_staff",
        name: "Magic Staff",
        type: "staff",
        rarity: "epic",
        damage: 10,
        effects: { magicPower: 30 },
        craft: { iron: 20, magic_essence: 15, emerald: 10 },
        buyPrice: 1500,
        description: "Tongkat sihir yang kuat",
    },
    arcane_staff: {
        id: "arcane_staff",
        name: "Arcane Staff",
        type: "staff",
        rarity: "rare",
        damage: 20,
        effects: { magicPower: 50, skillDamage: 0.2 },
        craft: { mythril: 20, magic_essence: 30, void_essence: 5 },
        buyPrice: 6000,
        description: "Tongkat arkana dengan kekuatan misterius",
    },
};

// ═══════════════════════════════════════════════════
// ARMOR
// ═══════════════════════════════════════════════════

const ARMOR = {
    cloth_robe: {
        id: "cloth_robe",
        name: "Cloth Robe",
        type: "armor",
        rarity: "basic",
        defense: 3,
        maxHpBonus: 10,
        effects: {},
        craft: { cloth: 10 },
        buyPrice: 40,
        description: "Jubah kain sederhana",
    },
    leather_armor: {
        id: "leather_armor",
        name: "Leather Armor",
        type: "armor",
        rarity: "common",
        defense: 10,
        maxHpBonus: 20,
        effects: {},
        craft: { leather: 15, iron: 10 },
        buyPrice: 250,
        description: "Baju kulit yang ringan",
    },
    iron_armor: {
        id: "iron_armor",
        name: "Iron Armor",
        type: "armor",
        rarity: "epic",
        defense: 25,
        maxHpBonus: 50,
        effects: {},
        craft: { iron: 40, coal: 20, leather: 10 },
        buyPrice: 1200,
        description: "Baju besi yang kokoh",
    },
    steel_armor: {
        id: "steel_armor",
        name: "Steel Armor",
        type: "armor",
        rarity: "rare",
        defense: 40,
        maxHpBonus: 80,
        effects: {},
        craft: { iron: 50, gold: 30, diamond: 20 },
        buyPrice: 4000,
        description: "Baju baja yang tangguh",
    },
    dragon_armor: {
        id: "dragon_armor",
        name: "Dragon Armor",
        type: "armor",
        rarity: "ultra_rare",
        defense: 60,
        maxHpBonus: 150,
        effects: { fireResist: 0.3 },
        craft: { dragon_scale: 15, mythril: 40, adamantine: 20 },
        buyPrice: 15000,
        description: "Baju zirah dari sisik naga",
    },
};

// ═══════════════════════════════════════════════════
// BOOTS
// ═══════════════════════════════════════════════════

const BOOTS = {
    cloth_boots: {
        id: "cloth_boots",
        name: "Cloth Boots",
        type: "boots",
        rarity: "basic",
        speed: 5,
        effects: {},
        craft: { cloth: 5 },
        buyPrice: 30,
        description: "Sepatu kain sederhana",
    },
    leather_boots: {
        id: "leather_boots",
        name: "Leather Boots",
        type: "boots",
        rarity: "common",
        speed: 10,
        effects: { fleeChance: 0.05 },
        craft: { leather: 10, iron: 5 },
        buyPrice: 180,
        description: "Sepatu kulit yang nyaman",
    },
    iron_boots: {
        id: "iron_boots",
        name: "Iron Boots",
        type: "boots",
        rarity: "epic",
        speed: 15,
        effects: { defenseBonus: 0.10 },
        craft: { iron: 25, leather: 10 },
        buyPrice: 800,
        description: "Sepatu besi yang kuat",
    },
    winged_boots: {
        id: "winged_boots",
        name: "Winged Boots",
        type: "boots",
        rarity: "rare",
        speed: 30,
        effects: { fleeChance: 0.25 },
        craft: { gold: 20, harpy_feather: 10, magic_essence: 5 },
        buyPrice: 3500,
        description: "Sepatu bersayap yang cepat",
    },
    dragon_boots: {
        id: "dragon_boots",
        name: "Dragon Boots",
        type: "boots",
        rarity: "ultra_rare",
        speed: 40,
        effects: { speedBonus: 0.20, defenseBonus: 0.15 },
        craft: { dragon_scale: 10, mythril: 30, adamantine: 15 },
        buyPrice: 12000,
        description: "Sepatu naga yang legendaris",
    },
};

// ═══════════════════════════════════════════════════
// HELMET
// ═══════════════════════════════════════════════════

const HELMETS = {
    cloth_hood: {
        id: "cloth_hood",
        name: "Cloth Hood",
        type: "helmet",
        rarity: "basic",
        defense: 2,
        effects: {},
        craft: { cloth: 5 },
        buyPrice: 25,
        description: "Tudung kain sederhana",
    },
    leather_helm: {
        id: "leather_helm",
        name: "Leather Helm",
        type: "helmet",
        rarity: "common",
        defense: 5,
        effects: { critChance: 0.05 },
        craft: { leather: 10 },
        buyPrice: 150,
        description: "Helm kulit ringan",
    },
    iron_helm: {
        id: "iron_helm",
        name: "Iron Helm",
        type: "helmet",
        rarity: "epic",
        defense: 12,
        effects: { maxHpBonus: 10 },
        craft: { iron: 20, leather: 5 },
        buyPrice: 600,
        description: "Helm besi yang kokoh",
    },
    steel_helm: {
        id: "steel_helm",
        name: "Steel Helm",
        type: "helmet",
        rarity: "rare",
        defense: 20,
        effects: { maxHpBonus: 20 },
        craft: { iron: 30, gold: 15 },
        buyPrice: 2500,
        description: "Helm baja yang tangguh",
    },
    dragon_helm: {
        id: "dragon_helm",
        name: "Dragon Helm",
        type: "helmet",
        rarity: "ultra_rare",
        defense: 30,
        effects: { maxHpBonus: 30, fireResist: 0.2 },
        craft: { dragon_scale: 8, mythril: 20 },
        buyPrice: 10000,
        description: "Helm naga yang legendaris",
    },
};

// ═══════════════════════════════════════════════════
// MATERIALS
// ═══════════════════════════════════════════════════

const MATERIALS = {
    // MINING
    stone: { id: "stone", name: "Stone", rarity: "common", sellPrice: 5 },
    coal: { id: "coal", name: "Coal", rarity: "common", sellPrice: 8 },
    iron: { id: "iron", name: "Iron", rarity: "uncommon", sellPrice: 25 },
    copper: { id: "copper", name: "Copper", rarity: "uncommon", sellPrice: 20 },
    gold: { id: "gold", name: "Gold", rarity: "rare", sellPrice: 100 },
    silver: { id: "silver", name: "Silver", rarity: "rare", sellPrice: 80 },
    diamond: { id: "diamond", name: "Diamond", rarity: "epic", sellPrice: 400 },
    emerald: { id: "emerald", name: "Emerald", rarity: "epic", sellPrice: 350 },
    mythril: { id: "mythril", name: "Mythril", rarity: "legendary", sellPrice: 1500 },
    adamantine: { id: "adamantine", name: "Adamantine", rarity: "legendary", sellPrice: 2000 },

    // CHOPPING
    wood: { id: "wood", name: "Wood", rarity: "common", sellPrice: 3 },

    // MONSTER DROPS
    cloth: { id: "cloth", name: "Cloth", rarity: "common", sellPrice: 10 },
    leather: { id: "leather", name: "Leather", rarity: "common", sellPrice: 15 },
    string: { id: "string", name: "String", rarity: "common", sellPrice: 8 },
    magic_essence: { id: "magic_essence", name: "Magic Essence", rarity: "rare", sellPrice: 150 },
    void_essence: { id: "void_essence", name: "Void Essence", rarity: "legendary", sellPrice: 1000 },
    nature_essence: { id: "nature_essence", name: "Nature Essence", rarity: "rare", sellPrice: 120 },
    dragon_scale: { id: "dragon_scale", name: "Dragon Scale", rarity: "legendary", sellPrice: 800 },
    harpy_feather: { id: "harpy_feather", name: "Harpy Feather", rarity: "rare", sellPrice: 100 },
    legendary_core: { id: "legendary_core", name: "Legendary Core", rarity: "mythic", sellPrice: 5000 },
};

// ═══════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════

/**
 * Get all equipment by type
 */
function getEquipmentByType(type) {
    switch (type) {
        case "weapon": return WEAPONS;
        case "armor": return ARMOR;
        case "boots": return BOOTS;
        case "helmet": return HELMETS;
        default: return {};
    }
}

/**
 * Get equipment by ID
 */
function getEquipment(id) {
    return WEAPONS[id] || ARMOR[id] || BOOTS[id] || HELMETS[id] || null;
}

/**
 * Get material by ID
 */
function getMaterial(id) {
    return MATERIALS[id] || null;
}

/**
 * Check if player can craft equipment
 */
function canCraft(playerMaterials, equipmentId) {
    const equipment = getEquipment(equipmentId);
    if (!equipment || !equipment.craft) return false;

    for (const [material, amount] of Object.entries(equipment.craft)) {
        if ((playerMaterials[material] || 0) < amount) {
            return false;
        }
    }
    return true;
}

/**
 * Get missing materials for crafting
 */
function getMissingMaterials(playerMaterials, equipmentId) {
    const equipment = getEquipment(equipmentId);
    if (!equipment || !equipment.craft) return {};

    const missing = {};
    for (const [material, amount] of Object.entries(equipment.craft)) {
        const has = playerMaterials[material] || 0;
        if (has < amount) {
            missing[material] = amount - has;
        }
    }
    return missing;
}

/**
 * Calculate total stats from equipped items
 */
function calculateEquipmentStats(equipped) {
    const stats = {
        damage: 0,
        defense: 0,
        speed: 0,
        maxHpBonus: 0,
        magicPower: 0,
        critChance: 0,
        fleeChance: 0,
        defenseBonus: 0,
        fireResist: 0,
        allDamage: 0,
    };

    for (const [slot, itemId] of Object.entries(equipped)) {
        if (!itemId) continue;

        const item = getEquipment(itemId);
        if (!item) continue;

        // Add base stats
        if (item.damage) stats.damage += item.damage;
        if (item.defense) stats.defense += item.defense;
        if (item.speed) stats.speed += item.speed;
        if (item.maxHpBonus) stats.maxHpBonus += item.maxHpBonus;

        // Add effects
        if (item.effects) {
            for (const [effect, value] of Object.entries(item.effects)) {
                if (stats[effect] !== undefined) {
                    stats[effect] += value;
                }
            }
        }
    }

    return stats;
}

/**
 * Format equipment info
 */
function formatEquipmentInfo(equipment) {
    if (!equipment) return "Unknown";

    const rarity = RARITY[equipment.rarity] || RARITY.basic;
    let info = `${rarity.emoji} *${equipment.name}*\n`;
    info += `┃ Rarity: ${rarity.name}\n`;

    if (equipment.damage) info += `┃ ⚔️ Damage: +${equipment.damage}\n`;
    if (equipment.defense) info += `┃ 🛡️ Defense: +${equipment.defense}\n`;
    if (equipment.speed) info += `┃ 💨 Speed: +${equipment.speed}\n`;
    if (equipment.maxHpBonus) info += `┃ ❤️ Max HP: +${equipment.maxHpBonus}\n`;

    if (equipment.effects && Object.keys(equipment.effects).length > 0) {
        info += `┃ ✨ Effects: `;
        const effectTexts = [];
        for (const [effect, value] of Object.entries(equipment.effects)) {
            if (typeof value === "number") {
                effectTexts.push(`${effect} +${Math.round(value * 100)}%`);
            } else {
                effectTexts.push(effect);
            }
        }
        info += effectTexts.join(", ") + "\n";
    }

    info += `┃ 💰 Sell: ${Math.floor(equipment.buyPrice * (rarity.sellMultiplier || 0.5))}`;

    return info.trim();
}

export {
    RARITY,
    WEAPONS,
    ARMOR,
    BOOTS,
    HELMETS,
    MATERIALS,
    getEquipmentByType,
    getEquipment,
    getMaterial,
    canCraft,
    getMissingMaterials,
    calculateEquipmentStats,
    formatEquipmentInfo,
};

export default {
    WEAPONS,
    ARMOR,
    BOOTS,
    HELMETS,
    MATERIALS,
    getEquipment,
    getMaterial,
    canCraft,
    calculateEquipmentStats,
};
