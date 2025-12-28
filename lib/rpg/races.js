/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎭 RPG RACE SYSTEM                 ║
 * ╠══════════════════════════════════════════════╣
 * ║ 20 Ras dengan 5 tingkat kelangkaan           ║
 * ║ Setiap ras punya elemen dan kemampuan unik   ║
 * ╚══════════════════════════════════════════════╝
 */

// Emoji untuk setiap elemen
const ELEMENT_EMOJI = {
    neutral: "⚪",
    earth: "🟤",
    wind: "💨",
    nature: "🌿",
    fire: "🔥",
    water: "💧",
    shadow: "🌑",
    blood: "🩸",
    moon: "🌙",
    light: "✨",
    stone: "🪨",
    holy: "👼",
    dark: "😈",
    cosmic: "🌌",
    void: "🕳️",
};

// Emoji untuk setiap rarity
const RARITY_EMOJI = {
    basic: "⚪",
    common: "🟢",
    epic: "🟣",
    rare: "🔵",
    ultra_rare: "🟡",
};

const RARITY_COLORS = {
    basic: "Basic",
    common: "Common",
    epic: "Epic",
    rare: "Rare",
    ultra_rare: "✦ Ultra Rare ✦",
};

/**
 * Definisi 20 Ras
 */
const RACES = {
    // ═══════════════════════════════════════════════════
    // BASIC (40% chance) - 4 ras
    // ═══════════════════════════════════════════════════
    human: {
        id: "human",
        name: "Human",
        rarity: "basic",
        element: "neutral",
        ability: "Adaptasi",
        description: "Ras yang fleksibel dan cepat belajar",
        bonus: { expMultiplier: 1.05 },
        bonusText: "+5% EXP",
    },
    villager: {
        id: "villager",
        name: "Villager",
        rarity: "basic",
        element: "earth",
        ability: "Bertani",
        description: "Ahli dalam mengolah tanah dan panen",
        bonus: { foodDropMultiplier: 1.10 },
        bonusText: "+10% Food drop",
    },
    nomad: {
        id: "nomad",
        name: "Nomad",
        rarity: "basic",
        element: "wind",
        ability: "Berkelana",
        description: "Pengembara yang tidak mengenal lelah",
        bonus: { cooldownReduction: 0.05 },
        bonusText: "-5% Cooldown",
    },
    peasant: {
        id: "peasant",
        name: "Peasant",
        rarity: "basic",
        element: "earth",
        ability: "Pekerja Keras",
        description: "Pekerja yang tekun dan rajin",
        bonus: { workMoneyMultiplier: 1.10 },
        bonusText: "+10% Work money",
    },

    // ═══════════════════════════════════════════════════
    // COMMON (30% chance) - 5 ras
    // ═══════════════════════════════════════════════════
    elf: {
        id: "elf",
        name: "Elf",
        rarity: "common",
        element: "nature",
        ability: "Mata Tajam",
        description: "Makhluk hutan dengan penglihatan sempurna",
        bonus: { critChance: 0.10 },
        bonusText: "+10% Crit chance",
    },
    dwarf: {
        id: "dwarf",
        name: "Dwarf",
        rarity: "common",
        element: "earth",
        ability: "Penambang",
        description: "Master pertambangan dan kerajinan",
        bonus: { miningDropMultiplier: 1.15 },
        bonusText: "+15% Mining drop",
    },
    orc: {
        id: "orc",
        name: "Orc",
        rarity: "common",
        element: "fire",
        ability: "Kekuatan Brutal",
        description: "Petarung tangguh dengan kekuatan mentah",
        bonus: { strengthBonus: 0.10 },
        bonusText: "+10% Strength",
    },
    beastkin: {
        id: "beastkin",
        name: "Beastkin",
        rarity: "common",
        element: "nature",
        ability: "Insting Liar",
        description: "Setengah manusia setengah binatang",
        bonus: { huntingDropMultiplier: 1.10 },
        bonusText: "+10% Hunting drop",
    },
    merfolk: {
        id: "merfolk",
        name: "Merfolk",
        rarity: "common",
        element: "water",
        ability: "Perenang",
        description: "Penghuni lautan dengan sisik berkilau",
        bonus: { fishingDropMultiplier: 1.15 },
        bonusText: "+15% Fishing drop",
    },

    // ═══════════════════════════════════════════════════
    // EPIC (18% chance) - 5 ras
    // ═══════════════════════════════════════════════════
    dark_elf: {
        id: "dark_elf",
        name: "Dark Elf",
        rarity: "epic",
        element: "shadow",
        ability: "Stealth",
        description: "Elf kegelapan yang ahli dalam sembunyi",
        bonus: { robSuccessMultiplier: 1.15 },
        bonusText: "+15% Rob success",
    },
    vampire: {
        id: "vampire",
        name: "Vampire",
        rarity: "epic",
        element: "blood",
        ability: "Life Steal",
        description: "Penghisap darah immortal",
        bonus: { lifeSteal: 0.10 },
        bonusText: "Heal 10% dari damage",
    },
    werewolf: {
        id: "werewolf",
        name: "Werewolf",
        rarity: "epic",
        element: "moon",
        ability: "Transformasi",
        description: "Manusia serigala yang kuat saat bulan purnama",
        bonus: { nightStrengthBonus: 0.20 },
        bonusText: "+20% Str saat malam",
    },
    fairy: {
        id: "fairy",
        name: "Fairy",
        rarity: "epic",
        element: "light",
        ability: "Blessing",
        description: "Peri kecil pembawa keberuntungan",
        bonus: { allDropMultiplier: 1.10 },
        bonusText: "+10% All drops",
    },
    golem: {
        id: "golem",
        name: "Golem",
        rarity: "epic",
        element: "stone",
        ability: "Ketahanan",
        description: "Konstruk batu yang hampir tak terkalahkan",
        bonus: { defenseBonus: 0.20 },
        bonusText: "+20% Defense",
    },

    // ═══════════════════════════════════════════════════
    // RARE (10% chance) - 4 ras
    // ═══════════════════════════════════════════════════
    dragon_kin: {
        id: "dragon_kin",
        name: "Dragon Kin",
        rarity: "rare",
        element: "fire",
        ability: "Nafas Api",
        description: "Keturunan naga dengan kekuatan api",
        bonus: { bossDamageMultiplier: 1.25 },
        bonusText: "+25% Boss damage",
    },
    angel: {
        id: "angel",
        name: "Angel",
        rarity: "rare",
        element: "holy",
        ability: "Divine Protection",
        description: "Makhluk surgawi yang melindungi",
        bonus: { deathPenaltyReduction: 0.25 },
        bonusText: "-25% Death penalty",
    },
    demon: {
        id: "demon",
        name: "Demon",
        rarity: "rare",
        element: "dark",
        ability: "Pact",
        description: "Iblis dengan kekuatan gelap",
        bonus: { critDamageMultiplier: 1.20 },
        bonusText: "+20% Crit damage",
    },
    phoenix: {
        id: "phoenix",
        name: "Phoenix",
        rarity: "rare",
        element: "fire",
        ability: "Rebirth",
        description: "Burung api yang bangkit dari abu",
        bonus: { autoRevive: true },
        bonusText: "Auto-revive 1x/day",
    },

    // ═══════════════════════════════════════════════════
    // ULTRA RARE (2% chance) - 2 ras
    // ═══════════════════════════════════════════════════
    celestial: {
        id: "celestial",
        name: "Celestial",
        rarity: "ultra_rare",
        element: "cosmic",
        ability: "Blessing of Stars",
        description: "Makhluk dari bintang dengan kekuatan kosmik",
        bonus: { allStatsBonus: 0.30 },
        bonusText: "+30% All stats",
    },
    void_walker: {
        id: "void_walker",
        name: "Void Walker",
        rarity: "ultra_rare",
        element: "void",
        ability: "Reality Warp",
        description: "Pengembara kekosongan yang melampaui realitas",
        bonus: { rareDropMultiplier: 1.50 },
        bonusText: "+50% Rare drop",
    },
};

// Grouped by rarity untuk weighted random
const RACES_BY_RARITY = {
    basic: ["human", "villager", "nomad", "peasant"],
    common: ["elf", "dwarf", "orc", "beastkin", "merfolk"],
    epic: ["dark_elf", "vampire", "werewolf", "fairy", "golem"],
    rare: ["dragon_kin", "angel", "demon", "phoenix"],
    ultra_rare: ["celestial", "void_walker"],
};

// Rarity weights (must sum to 100)
const RARITY_WEIGHTS = {
    basic: 40,      // 40%
    common: 30,     // 30%
    epic: 18,       // 18%
    rare: 10,       // 10%
    ultra_rare: 2,  // 2%
};

/**
 * Roll ras acak berdasarkan weighted probability
 * @returns {Object} Race object
 */
function rollRace() {
    // Roll rarity dulu
    const roll = Math.random() * 100;
    let cumulative = 0;
    let selectedRarity = "basic";

    for (const [rarity, weight] of Object.entries(RARITY_WEIGHTS)) {
        cumulative += weight;
        if (roll < cumulative) {
            selectedRarity = rarity;
            break;
        }
    }

    // Pilih ras acak dari rarity tersebut
    const racesInRarity = RACES_BY_RARITY[selectedRarity];
    const randomRace = racesInRarity[Math.floor(Math.random() * racesInRarity.length)];

    return RACES[randomRace];
}

/**
 * Get race by ID
 */
function getRace(raceId) {
    return RACES[raceId] || null;
}

/**
 * Format race info untuk display
 */
function formatRaceInfo(race) {
    if (!race) return "Unknown Race";

    const rarityEmoji = RARITY_EMOJI[race.rarity] || "⚪";
    const elementEmoji = ELEMENT_EMOJI[race.element] || "⚪";
    const rarityName = RARITY_COLORS[race.rarity] || race.rarity;

    return `
${rarityEmoji} *${race.name}* ${rarityEmoji}
┃ 📊 Rarity: ${rarityName}
┃ ${elementEmoji} Element: ${race.element.charAt(0).toUpperCase() + race.element.slice(1)}
┃ ⚔️ Ability: ${race.ability}
┃ 📝 ${race.description}
┃ 🎁 Bonus: ${race.bonusText}`.trim();
}

/**
 * Format race singkat untuk profile
 */
function formatRaceShort(race) {
    if (!race) return "❓ Unknown";

    const rarityEmoji = RARITY_EMOJI[race.rarity] || "⚪";
    const elementEmoji = ELEMENT_EMOJI[race.element] || "⚪";

    return `${rarityEmoji} ${race.name} ${elementEmoji}`;
}

export {
    RACES,
    RACES_BY_RARITY,
    RARITY_WEIGHTS,
    RARITY_EMOJI,
    ELEMENT_EMOJI,
    rollRace,
    getRace,
    formatRaceInfo,
    formatRaceShort,
};

export default {
    RACES,
    rollRace,
    getRace,
    formatRaceInfo,
    formatRaceShort,
};
