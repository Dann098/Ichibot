/**
 * ╔══════════════════════════════════════════════╗
 * ║           🐾 RPG PET SYSTEM                  ║
 * ╠══════════════════════════════════════════════╣
 * ║ 30 Pets across 5 Rarity Tiers               ║
 * ║ Evolution, Loyalty, Hunger mechanics         ║
 * ╚══════════════════════════════════════════════╝
 */

// ═══════════════════════════════════════════════════
// PET RARITY DEFINITIONS
// ═══════════════════════════════════════════════════

const PET_RARITY = {
    common: {
        name: "Common",
        emoji: "⚪",
        maxLevel: 30,
        statMultiplier: 1.0,
        evolutionLevels: [15, 30],
        dropRate: 0.50  // 50% dari gacha
    },
    rare: {
        name: "Rare",
        emoji: "🟢",
        maxLevel: 50,
        statMultiplier: 1.3,
        evolutionLevels: [20, 40],
        dropRate: 0.30  // 30%
    },
    epic: {
        name: "Epic",
        emoji: "🟣",
        maxLevel: 70,
        statMultiplier: 1.6,
        evolutionLevels: [25, 50],
        dropRate: 0.15  // 15%
    },
    legendary: {
        name: "Legendary",
        emoji: "🟡",
        maxLevel: 90,
        statMultiplier: 2.0,
        evolutionLevels: [30, 60],
        dropRate: 0.04  // 4%
    },
    mythical: {
        name: "Mythical",
        emoji: "🔴",
        maxLevel: 100,
        statMultiplier: 2.5,
        evolutionLevels: [35, 70],
        dropRate: 0.01  // 1%
    },
};

// ═══════════════════════════════════════════════════
// PET ROLES
// ═══════════════════════════════════════════════════

const PET_ROLES = {
    attacker: {
        name: "Attacker",
        emoji: "⚔️",
        description: "Menyerang musuh setiap turn",
        combatAction: "attack",
    },
    defender: {
        name: "Defender",
        emoji: "🛡️",
        description: "Menyerap sebagian damage player",
        combatAction: "protect",
    },
    support: {
        name: "Support",
        emoji: "💚",
        description: "Heal player setiap beberapa turn",
        combatAction: "heal",
    },
    gatherer: {
        name: "Gatherer",
        emoji: "📦",
        description: "Meningkatkan hasil gathering",
        combatAction: "none",
    },
};

// ═══════════════════════════════════════════════════
// 30 PET DEFINITIONS
// ═══════════════════════════════════════════════════

const PETS = {
    // ═══════════════════════════════════════════════════
    // COMMON PETS (10 pets)
    // ═══════════════════════════════════════════════════

    // Attacker
    wolf_pup: {
        id: "wolf_pup",
        name: "Wolf Pup",
        emoji: "🐺",
        role: "attacker",
        element: "neutral",
        rarity: "common",
        baseStats: { hp: 50, atk: 12, def: 5 },
        skill: { name: "Bite", type: "physical", power: 15, effect: null },
        evolution: { targetId: "dire_wolf", level: 15, material: "wild_essence", materialQty: 5 },
        description: "Seekor anak serigala yang setia",
    },

    fire_wisp: {
        id: "fire_wisp",
        name: "Fire Wisp",
        emoji: "🔥",
        role: "attacker",
        element: "fire",
        rarity: "common",
        baseStats: { hp: 40, atk: 15, def: 3 },
        skill: { name: "Ember", type: "fire", power: 18, effect: "burn", chance: 15 },
        evolution: { targetId: "flame_spirit", level: 15, material: "fire_stone", materialQty: 3 },
        description: "Bola api kecil yang melayang",
    },

    // Defender
    baby_turtle: {
        id: "baby_turtle",
        name: "Baby Turtle",
        emoji: "🐢",
        role: "defender",
        element: "water",
        rarity: "common",
        baseStats: { hp: 70, atk: 5, def: 15 },
        skill: { name: "Shell Guard", type: "buff", power: 0, effect: "defense_up", value: 0.20 },
        evolution: { targetId: "iron_tortoise", level: 15, material: "iron", materialQty: 10 },
        description: "Kura-kura kecil dengan cangkang keras",
    },

    stone_golem_jr: {
        id: "stone_golem_jr",
        name: "Stone Golem Jr",
        emoji: "🪨",
        role: "defender",
        element: "earth",
        rarity: "common",
        baseStats: { hp: 80, atk: 8, def: 12 },
        skill: { name: "Harden", type: "buff", power: 0, effect: "absorb", value: 0.15 },
        evolution: { targetId: "rock_guardian", level: 15, material: "stone", materialQty: 20 },
        description: "Golem batu mini yang tangguh",
    },

    // Support
    healing_slime: {
        id: "healing_slime",
        name: "Healing Slime",
        emoji: "💧",
        role: "support",
        element: "water",
        rarity: "common",
        baseStats: { hp: 60, atk: 3, def: 8 },
        skill: { name: "Soothing Touch", type: "heal", power: 15, effect: "heal_player" },
        evolution: { targetId: "holy_slime", level: 15, material: "magic_essence", materialQty: 5 },
        description: "Slime yang bisa menyembuhkan luka",
    },

    forest_sprite: {
        id: "forest_sprite",
        name: "Forest Sprite",
        emoji: "🌿",
        role: "support",
        element: "nature",
        rarity: "common",
        baseStats: { hp: 45, atk: 5, def: 6 },
        skill: { name: "Nature's Gift", type: "heal", power: 12, effect: "regen", duration: 3 },
        evolution: { targetId: "dryad", level: 15, material: "nature_essence", materialQty: 5 },
        description: "Peri hutan yang lembut",
    },

    // Gatherer
    digger_mole: {
        id: "digger_mole",
        name: "Digger Mole",
        emoji: "🦔",
        role: "gatherer",
        element: "earth",
        rarity: "common",
        baseStats: { hp: 55, atk: 6, def: 10 },
        skill: { name: "Dig", type: "passive", power: 0, effect: "mining_bonus", value: 0.15 },
        evolution: { targetId: "cave_badger", level: 15, material: "coal", materialQty: 15 },
        description: "Tikus tanah yang ahli menggali",
    },

    fishing_pelican: {
        id: "fishing_pelican",
        name: "Fishing Pelican",
        emoji: "🦆",
        role: "gatherer",
        element: "water",
        rarity: "common",
        baseStats: { hp: 50, atk: 7, def: 5 },
        skill: { name: "Dive", type: "passive", power: 0, effect: "fishing_bonus", value: 0.15 },
        evolution: { targetId: "sea_albatross", level: 15, material: "string", materialQty: 10 },
        description: "Burung pemancing yang terampil",
    },

    lucky_rabbit: {
        id: "lucky_rabbit",
        name: "Lucky Rabbit",
        emoji: "🐰",
        role: "gatherer",
        element: "neutral",
        rarity: "common",
        baseStats: { hp: 45, atk: 5, def: 5 },
        skill: { name: "Lucky Find", type: "passive", power: 0, effect: "drop_bonus", value: 0.10 },
        evolution: { targetId: "fortune_hare", level: 15, material: "gold", materialQty: 5 },
        description: "Kelinci pembawa keberuntungan",
    },

    shadow_cat: {
        id: "shadow_cat",
        name: "Shadow Cat",
        emoji: "🐱",
        role: "attacker",
        element: "shadow",
        rarity: "common",
        baseStats: { hp: 45, atk: 14, def: 4 },
        skill: { name: "Shadow Scratch", type: "shadow", power: 16, effect: null },
        evolution: { targetId: "phantom_panther", level: 15, material: "void_essence", materialQty: 3 },
        description: "Kucing misterius dari bayangan",
    },

    // ═══════════════════════════════════════════════════
    // RARE PETS (8 pets)
    // ═══════════════════════════════════════════════════

    // Attacker
    dire_wolf: {
        id: "dire_wolf",
        name: "Dire Wolf",
        emoji: "🐺",
        role: "attacker",
        element: "neutral",
        rarity: "rare",
        baseStats: { hp: 90, atk: 25, def: 12 },
        skill: { name: "Savage Bite", type: "physical", power: 30, effect: "bleed", chance: 20 },
        evolution: { targetId: "alpha_wolf", level: 40, material: "legendary_core", materialQty: 1 },
        description: "Serigala besar yang ganas",
    },

    flame_spirit: {
        id: "flame_spirit",
        name: "Flame Spirit",
        emoji: "🔥",
        role: "attacker",
        element: "fire",
        rarity: "rare",
        baseStats: { hp: 75, atk: 30, def: 8 },
        skill: { name: "Fire Blast", type: "fire", power: 35, effect: "burn", chance: 25 },
        evolution: { targetId: "inferno_elemental", level: 40, material: "fire_stone", materialQty: 10 },
        description: "Roh api yang berkobar",
    },

    frost_fox: {
        id: "frost_fox",
        name: "Frost Fox",
        emoji: "🦊",
        role: "attacker",
        element: "water",
        rarity: "rare",
        baseStats: { hp: 80, atk: 28, def: 10 },
        skill: { name: "Ice Fang", type: "water", power: 32, effect: "freeze", chance: 15 },
        evolution: { targetId: "arctic_kitsune", level: 40, material: "diamond", materialQty: 5 },
        description: "Rubah es yang lincah",
    },

    // Defender
    iron_tortoise: {
        id: "iron_tortoise",
        name: "Iron Tortoise",
        emoji: "🐢",
        role: "defender",
        element: "earth",
        rarity: "rare",
        baseStats: { hp: 130, atk: 12, def: 35 },
        skill: { name: "Iron Shell", type: "buff", power: 0, effect: "absorb", value: 0.25 },
        evolution: { targetId: "adamantine_turtle", level: 40, material: "adamantine", materialQty: 5 },
        description: "Kura-kura dengan cangkang besi",
    },

    // Support
    holy_slime: {
        id: "holy_slime",
        name: "Holy Slime",
        emoji: "✨",
        role: "support",
        element: "light",
        rarity: "rare",
        baseStats: { hp: 100, atk: 8, def: 18 },
        skill: { name: "Holy Cure", type: "heal", power: 35, effect: "cleanse" },
        evolution: { targetId: "divine_jelly", level: 40, material: "magic_essence", materialQty: 15 },
        description: "Slime suci dengan kekuatan penyembuhan",
    },

    moon_owl: {
        id: "moon_owl",
        name: "Moon Owl",
        emoji: "🦉",
        role: "support",
        element: "moon",
        rarity: "rare",
        baseStats: { hp: 85, atk: 15, def: 15 },
        skill: { name: "Moonlight", type: "buff", power: 0, effect: "all_stats_up", value: 0.10 },
        evolution: { targetId: "celestial_owl", level: 40, material: "silver", materialQty: 15 },
        description: "Burung hantu yang bijaksana",
    },

    // Gatherer
    cave_badger: {
        id: "cave_badger",
        name: "Cave Badger",
        emoji: "🦡",
        role: "gatherer",
        element: "earth",
        rarity: "rare",
        baseStats: { hp: 95, atk: 18, def: 22 },
        skill: { name: "Deep Dig", type: "passive", power: 0, effect: "mining_bonus", value: 0.25 },
        evolution: { targetId: "crystal_badger", level: 40, material: "emerald", materialQty: 5 },
        description: "Musang gua yang kuat",
    },

    treasure_ferret: {
        id: "treasure_ferret",
        name: "Treasure Ferret",
        emoji: "🦦",
        role: "gatherer",
        element: "neutral",
        rarity: "rare",
        baseStats: { hp: 75, atk: 12, def: 12 },
        skill: { name: "Treasure Hunt", type: "passive", power: 0, effect: "rare_drop_bonus", value: 0.20 },
        evolution: { targetId: "golden_ferret", level: 40, material: "gold", materialQty: 20 },
        description: "Musang yang suka mencari harta",
    },

    // ═══════════════════════════════════════════════════
    // EPIC PETS (6 pets)
    // ═══════════════════════════════════════════════════

    // Attacker
    thunder_hawk: {
        id: "thunder_hawk",
        name: "Thunder Hawk",
        emoji: "🦅",
        role: "attacker",
        element: "wind",
        rarity: "epic",
        baseStats: { hp: 110, atk: 45, def: 18 },
        skill: { name: "Lightning Dive", type: "wind", power: 55, effect: "stun", chance: 20 },
        evolution: { targetId: "storm_phoenix", level: 50, material: "legendary_core", materialQty: 3 },
        description: "Elang petir yang menakutkan",
    },

    inferno_elemental: {
        id: "inferno_elemental",
        name: "Inferno Elemental",
        emoji: "🔥",
        role: "attacker",
        element: "fire",
        rarity: "epic",
        baseStats: { hp: 100, atk: 50, def: 15 },
        skill: { name: "Hellfire", type: "fire", power: 60, effect: "burn", chance: 35 },
        evolution: { targetId: "volcanic_titan", level: 50, material: "dragon_scale", materialQty: 10 },
        description: "Elemental api yang dahsyat",
    },

    phantom_panther: {
        id: "phantom_panther",
        name: "Phantom Panther",
        emoji: "🐆",
        role: "attacker",
        element: "shadow",
        rarity: "epic",
        baseStats: { hp: 95, atk: 55, def: 12 },
        skill: { name: "Shadow Strike", type: "shadow", power: 65, effect: "crit_bonus", value: 0.30 },
        evolution: { targetId: "void_jaguar", level: 50, material: "void_essence", materialQty: 10 },
        description: "Macan tutul hantu yang mematikan",
    },

    // Defender
    rock_guardian: {
        id: "rock_guardian",
        name: "Rock Guardian",
        emoji: "🗿",
        role: "defender",
        element: "earth",
        rarity: "epic",
        baseStats: { hp: 180, atk: 20, def: 55 },
        skill: { name: "Earthen Shield", type: "buff", power: 0, effect: "absorb", value: 0.35 },
        evolution: { targetId: "mountain_colossus", level: 50, material: "adamantine", materialQty: 15 },
        description: "Penjaga batu yang kokoh",
    },

    // Support
    dryad: {
        id: "dryad",
        name: "Dryad",
        emoji: "🧚",
        role: "support",
        element: "nature",
        rarity: "epic",
        baseStats: { hp: 130, atk: 18, def: 28 },
        skill: { name: "Nature's Blessing", type: "heal", power: 50, effect: "regen", duration: 5 },
        evolution: { targetId: "elder_dryad", level: 50, material: "nature_essence", materialQty: 20 },
        description: "Peri pohon yang anggun",
    },

    // Gatherer
    crystal_badger: {
        id: "crystal_badger",
        name: "Crystal Badger",
        emoji: "💎",
        role: "gatherer",
        element: "earth",
        rarity: "epic",
        baseStats: { hp: 140, atk: 30, def: 35 },
        skill: { name: "Crystal Dig", type: "passive", power: 0, effect: "mining_bonus", value: 0.40 },
        evolution: null,
        description: "Musang kristal yang berharga",
    },

    // ═══════════════════════════════════════════════════
    // LEGENDARY PETS (4 pets)
    // ═══════════════════════════════════════════════════

    // Attacker
    alpha_wolf: {
        id: "alpha_wolf",
        name: "Alpha Wolf",
        emoji: "🐺",
        role: "attacker",
        element: "neutral",
        rarity: "legendary",
        baseStats: { hp: 180, atk: 70, def: 35 },
        skill: { name: "Pack Leader", type: "physical", power: 80, effect: "multi_hit", hits: 2 },
        evolution: { targetId: "fenrir", level: 60, material: "legendary_core", materialQty: 10 },
        description: "Pemimpin kawanan serigala",
    },

    storm_phoenix: {
        id: "storm_phoenix",
        name: "Storm Phoenix",
        emoji: "🌩️",
        role: "attacker",
        element: "wind",
        rarity: "legendary",
        baseStats: { hp: 160, atk: 80, def: 30 },
        skill: { name: "Thunder Storm", type: "wind", power: 90, effect: "stun", chance: 30 },
        evolution: { targetId: "divine_thunderbird", level: 60, material: "legendary_core", materialQty: 10 },
        description: "Phoenix badai yang megah",
    },

    // Defender
    adamantine_turtle: {
        id: "adamantine_turtle",
        name: "Adamantine Turtle",
        emoji: "🐢",
        role: "defender",
        element: "earth",
        rarity: "legendary",
        baseStats: { hp: 280, atk: 30, def: 85 },
        skill: { name: "Unbreakable Shell", type: "buff", power: 0, effect: "absorb", value: 0.50 },
        evolution: null,
        description: "Kura-kura dengan cangkang adamantine",
    },

    // Support
    divine_jelly: {
        id: "divine_jelly",
        name: "Divine Jelly",
        emoji: "👼",
        role: "support",
        element: "holy",
        rarity: "legendary",
        baseStats: { hp: 200, atk: 25, def: 50 },
        skill: { name: "Divine Restoration", type: "heal", power: 80, effect: "full_cleanse" },
        evolution: null,
        description: "Jelly suci dengan kekuatan ilahi",
    },

    // ═══════════════════════════════════════════════════
    // MYTHICAL PETS (2 pets)
    // ═══════════════════════════════════════════════════

    fenrir: {
        id: "fenrir",
        name: "Fenrir",
        emoji: "🐺",
        role: "attacker",
        element: "shadow",
        rarity: "mythical",
        baseStats: { hp: 300, atk: 120, def: 60 },
        skill: { name: "Ragnarok Howl", type: "shadow", power: 150, effect: "aoe", chance: 100 },
        evolution: null,
        description: "Serigala legendaris pembawa kehancuran",
    },

    bahamut: {
        id: "bahamut",
        name: "Bahamut",
        emoji: "🐲",
        role: "attacker",
        element: "cosmic",
        rarity: "mythical",
        baseStats: { hp: 350, atk: 130, def: 70 },
        skill: { name: "Megaflare", type: "cosmic", power: 200, effect: "ignore_defense" },
        evolution: null,
        description: "Raja naga dari dimensi lain",
    },
};

// ═══════════════════════════════════════════════════
// PET FOODS
// ═══════════════════════════════════════════════════

const PET_FOODS = {
    pet_food_basic: { name: "Basic Pet Food", emoji: "🥣", hunger: 20, loyalty: 5, price: 100 },
    pet_food_meat: { name: "Raw Meat", emoji: "🥩", hunger: 35, loyalty: 10, price: 200 },
    pet_food_fish: { name: "Fresh Fish", emoji: "🐟", hunger: 30, loyalty: 8, price: 180 },
    pet_food_premium: { name: "Premium Pet Food", emoji: "🍖", hunger: 50, loyalty: 15, price: 500 },
    magic_bean: { name: "Magic Bean", emoji: "🫘", hunger: 40, loyalty: 25, price: 1000 },
    golden_apple_pet: { name: "Golden Apple", emoji: "🍎", hunger: 80, loyalty: 40, price: 3000 },
};

// ═══════════════════════════════════════════════════
// PET EGGS
// ═══════════════════════════════════════════════════

const PET_EGGS = {
    basic_egg: {
        id: "basic_egg",
        name: "Basic Egg",
        emoji: "🥚",
        price: 50000,
        hatchTime: 3600000, // 1 jam
        rarityPool: { common: 70, rare: 25, epic: 5 }
    },
    rare_egg: {
        id: "rare_egg",
        name: "Rare Egg",
        emoji: "🥚",
        price: 150000,
        hatchTime: 7200000, // 2 jam
        rarityPool: { common: 30, rare: 50, epic: 18, legendary: 2 }
    },
    legendary_egg: {
        id: "legendary_egg",
        name: "Legendary Egg",
        emoji: "🥚",
        price: 500000,
        hatchTime: 14400000, // 4 jam
        rarityPool: { rare: 30, epic: 45, legendary: 20, mythical: 5 }
    },
};

// ═══════════════════════════════════════════════════
// EXPEDITION LOCATIONS
// ═══════════════════════════════════════════════════

const EXPEDITION_LOCATIONS = {
    forest: {
        id: "forest",
        name: "Forest",
        emoji: "🌲",
        duration: { min: 1, max: 8 }, // jam
        rewards: {
            items: ["wood", "cloth", "nature_essence", "string"],
            expPerHour: 50,
        },
    },
    cave: {
        id: "cave",
        name: "Cave",
        emoji: "🕳️",
        duration: { min: 2, max: 12 },
        rewards: {
            items: ["stone", "coal", "iron", "copper", "gold"],
            expPerHour: 60,
        },
    },
    lake: {
        id: "lake",
        name: "Lake",
        emoji: "🏞️",
        duration: { min: 1, max: 6 },
        rewards: {
            items: ["sardine", "salmon", "trout", "magic_essence"],
            expPerHour: 45,
        },
    },
    volcano: {
        id: "volcano",
        name: "Volcano",
        emoji: "🌋",
        duration: { min: 4, max: 12 },
        rewards: {
            items: ["fire_stone", "dragon_scale", "diamond", "mythril"],
            expPerHour: 100,
        },
        minPetLevel: 30,
    },
    abyss: {
        id: "abyss",
        name: "Abyss",
        emoji: "🕳️",
        duration: { min: 6, max: 24 },
        rewards: {
            items: ["void_essence", "legendary_core", "adamantine"],
            expPerHour: 150,
        },
        minPetLevel: 50,
    },
};

// ═══════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════

function getPet(petId) {
    return PETS[petId] || null;
}

function getPetsByRarity(rarity) {
    return Object.values(PETS).filter(pet => pet.rarity === rarity);
}

function getPetsByRole(role) {
    return Object.values(PETS).filter(pet => pet.role === role);
}

function rollRandomPet(rarityPool) {
    // rarityPool = { common: 70, rare: 25, epic: 5 }
    const roll = Math.random() * 100;
    let cumulative = 0;

    for (const [rarity, chance] of Object.entries(rarityPool)) {
        cumulative += chance;
        if (roll < cumulative) {
            const petsOfRarity = getPetsByRarity(rarity);
            if (petsOfRarity.length > 0) {
                return petsOfRarity[Math.floor(Math.random() * petsOfRarity.length)];
            }
        }
    }

    // Fallback to common
    const commonPets = getPetsByRarity("common");
    return commonPets[Math.floor(Math.random() * commonPets.length)];
}

function calculatePetStats(pet, level) {
    const rarity = PET_RARITY[pet.rarity];
    const multiplier = rarity.statMultiplier;
    const levelBonus = 1 + (level - 1) * 0.05; // +5% per level

    return {
        hp: Math.floor(pet.baseStats.hp * multiplier * levelBonus),
        atk: Math.floor(pet.baseStats.atk * multiplier * levelBonus),
        def: Math.floor(pet.baseStats.def * multiplier * levelBonus),
    };
}

function getExpNeeded(level) {
    return Math.floor(50 * Math.pow(level, 1.3));
}

function formatPetInfo(pet, level = 1, loyalty = 100, hunger = 100) {
    const rarity = PET_RARITY[pet.rarity];
    const stats = calculatePetStats(pet, level);
    const role = PET_ROLES[pet.role];

    return `
${pet.emoji} *${pet.name}*
${rarity.emoji} Rarity: ${rarity.name}
${role.emoji} Role: ${role.name}

📊 *Stats (Lv.${level})*
❤️ HP: ${stats.hp}
⚔️ ATK: ${stats.atk}
🛡️ DEF: ${stats.def}

💕 Loyalty: ${loyalty}%
🍖 Hunger: ${hunger}%

⚡ Skill: ${pet.skill.name}
📝 ${pet.description}
`.trim();
}

/**
 * Get gatherer pet bonus for mining/fishing/hunting
 * @param {Object} petData - User's pet data
 * @param {Object} petDef - Pet definition from PETS
 * @param {string} type - "mining" or "fishing" or "hunting"
 * @returns {number} Bonus multiplier (e.g., 0.15 for 15% bonus)
 */
function getGathererBonus(petData, petDef, type) {
    if (!petDef || petDef.role !== "gatherer") return 0;
    if (petData.loyalty < 20 || petData.hunger <= 0) return 0;

    const skill = petDef.skill;
    if (!skill || skill.type !== "passive") return 0;

    if (type === "mining" && skill.effect === "mining_bonus") {
        return skill.value || 0;
    }
    if (type === "fishing" && skill.effect === "fishing_bonus") {
        return skill.value || 0;
    }
    if (skill.effect === "drop_bonus" || skill.effect === "rare_drop_bonus") {
        return skill.value || 0;
    }

    return 0;
}

// ═══════════════════════════════════════════════════
// DEFAULT PET SCHEMA (for user data)
// ═══════════════════════════════════════════════════

const DEFAULT_PET_SCHEMA = {
    id: null,           // pet definition id
    nickname: null,     // custom name
    level: 1,
    exp: 0,
    loyalty: 100,       // 0-100
    hunger: 100,        // 0-100
    hp: 0,              // current HP
    isActive: false,    // is equipped
    obtainedAt: null,
};

export {
    PETS,
    PET_RARITY,
    PET_ROLES,
    PET_FOODS,
    PET_EGGS,
    EXPEDITION_LOCATIONS,
    DEFAULT_PET_SCHEMA,
    getPet,
    getPetsByRarity,
    getPetsByRole,
    rollRandomPet,
    calculatePetStats,
    getExpNeeded,
    formatPetInfo,
    getGathererBonus,
};

export default {
    PETS,
    PET_RARITY,
    PET_ROLES,
    getPet,
    rollRandomPet,
    calculatePetStats,
    formatPetInfo,
};
