/**
 * ╔══════════════════════════════════════════════╗
 * ║           ⚔️ RPG COMBAT SYSTEM               ║
 * ╠══════════════════════════════════════════════╣
 * ║ - 30 Monsters dengan 5 tier                  ║
 * ║ - Element advantage system                   ║
 * ║ - Damage calculation                         ║
 * ║ - Battle simulation                          ║
 * ║ - Equipment & Skill integration              ║
 * ╚══════════════════════════════════════════════╝
 */

import { calculateEquipmentStats, getEquipment } from "./equipment.js";
import { calculatePassiveEffects, getSkill } from "./skills.js";

// ═══════════════════════════════════════════════════
// ELEMENT SYSTEM
// ═══════════════════════════════════════════════════

const ELEMENTS = {
    neutral: { emoji: "⚪", name: "Neutral", strongAgainst: [], weakAgainst: [] },
    fire: { emoji: "🔥", name: "Fire", strongAgainst: ["nature", "wind"], weakAgainst: ["water", "stone"] },
    water: { emoji: "💧", name: "Water", strongAgainst: ["fire", "stone"], weakAgainst: ["nature", "wind"] },
    nature: { emoji: "🌿", name: "Nature", strongAgainst: ["water", "earth"], weakAgainst: ["fire", "shadow"] },
    wind: { emoji: "💨", name: "Wind", strongAgainst: ["earth", "nature"], weakAgainst: ["fire", "stone"] },
    earth: { emoji: "🟤", name: "Earth", strongAgainst: ["fire", "wind"], weakAgainst: ["water", "nature"] },
    shadow: { emoji: "🌑", name: "Shadow", strongAgainst: ["light", "holy"], weakAgainst: ["fire", "holy"] },
    light: { emoji: "✨", name: "Light", strongAgainst: ["shadow", "dark"], weakAgainst: ["void", "moon"] },
    dark: { emoji: "😈", name: "Dark", strongAgainst: ["light", "holy"], weakAgainst: ["fire", "shadow"] },
    holy: { emoji: "👼", name: "Holy", strongAgainst: ["dark", "shadow"], weakAgainst: ["void", "blood"] },
    blood: { emoji: "🩸", name: "Blood", strongAgainst: ["holy", "light"], weakAgainst: ["fire", "water"] },
    moon: { emoji: "🌙", name: "Moon", strongAgainst: ["shadow", "dark"], weakAgainst: ["light", "fire"] },
    stone: { emoji: "🪨", name: "Stone", strongAgainst: ["fire", "wind"], weakAgainst: ["water", "earth"] },
    cosmic: { emoji: "🌌", name: "Cosmic", strongAgainst: ["all"], weakAgainst: [] },
    void: { emoji: "🕳️", name: "Void", strongAgainst: ["all"], weakAgainst: [] },
};

/**
 * Hitung element advantage multiplier
 * @param {string} attackerElement 
 * @param {string} defenderElement 
 * @returns {number} multiplier (0.75, 1.0, or 1.25)
 */
function getElementMultiplier(attackerElement, defenderElement) {
    const attacker = ELEMENTS[attackerElement];
    const defender = ELEMENTS[defenderElement];

    if (!attacker || !defender) return 1.0;

    // Cosmic dan Void selalu bonus
    if (attackerElement === "cosmic") return 1.10;
    if (attackerElement === "void") return 1.20;

    // Strong against = +25% damage
    if (attacker.strongAgainst.includes(defenderElement) || attacker.strongAgainst.includes("all")) {
        return 1.25;
    }

    // Weak against = -25% damage
    if (attacker.weakAgainst.includes(defenderElement)) {
        return 0.75;
    }

    return 1.0;
}

/**
 * Get element matchup text
 */
function getElementMatchupText(attackerElement, defenderElement) {
    const multiplier = getElementMultiplier(attackerElement, defenderElement);
    const attackerEmoji = ELEMENTS[attackerElement]?.emoji || "⚪";
    const defenderEmoji = ELEMENTS[defenderElement]?.emoji || "⚪";

    if (multiplier > 1.0) {
        return `${attackerEmoji} *SUPER EFFECTIVE!* vs ${defenderEmoji} (+${Math.round((multiplier - 1) * 100)}% DMG)`;
    } else if (multiplier < 1.0) {
        return `${attackerEmoji} _Not very effective_ vs ${defenderEmoji} (${Math.round((multiplier - 1) * 100)}% DMG)`;
    }
    return null;
}

// ═══════════════════════════════════════════════════
// 30 MONSTERS DATA
// ═══════════════════════════════════════════════════

const MONSTERS = {
    // ─────────────────────────────────────────────────
    // TIER 1 - WEAK (Level 1-10)
    // ─────────────────────────────────────────────────
    slime: {
        id: "slime",
        name: "Slime",
        emoji: "🟢",
        tier: 1,
        hp: 30,
        damage: 5,
        element: "water",
        rewards: { money: [50, 100], exp: [10, 20] },
        drops: [
            { item: "slime_gel", chance: 0.3, amount: [1, 2] },
        ],
        description: "Makhluk berlendir yang lembek",
    },
    goblin: {
        id: "goblin",
        name: "Goblin",
        emoji: "👺",
        tier: 1,
        hp: 50,
        damage: 10,
        element: "earth",
        rewards: { money: [80, 150], exp: [15, 30] },
        drops: [
            { item: "goblin_ear", chance: 0.25, amount: [1, 2] },
            { item: "gold_coin", chance: 0.1, amount: [1, 3] },
        ],
        description: "Makhluk hijau kecil yang licik",
    },
    rat_king: {
        id: "rat_king",
        name: "Rat King",
        emoji: "🐀",
        tier: 1,
        hp: 40,
        damage: 8,
        element: "shadow",
        rewards: { money: [60, 120], exp: [12, 25] },
        drops: [
            { item: "rat_tail", chance: 0.35, amount: [1, 3] },
        ],
        description: "Raja para tikus yang menyeramkan",
    },
    wild_boar: {
        id: "wild_boar",
        name: "Wild Boar",
        emoji: "🐗",
        tier: 1,
        hp: 60,
        damage: 12,
        element: "nature",
        rewards: { money: [100, 180], exp: [20, 35] },
        drops: [
            { item: "raw_meat", chance: 0.5, amount: [1, 2] },
            { item: "boar_tusk", chance: 0.2, amount: [1, 1] },
        ],
        description: "Babi hutan yang agresif",
    },
    skeleton: {
        id: "skeleton",
        name: "Skeleton",
        emoji: "💀",
        tier: 1,
        hp: 45,
        damage: 15,
        element: "dark",
        rewards: { money: [90, 160], exp: [18, 32] },
        drops: [
            { item: "bone", chance: 0.4, amount: [1, 3] },
        ],
        description: "Tulang berjalan dari kuburan",
    },
    wolf: {
        id: "wolf",
        name: "Wolf",
        emoji: "🐺",
        tier: 1,
        hp: 55,
        damage: 14,
        element: "nature",
        rewards: { money: [110, 190], exp: [22, 38] },
        drops: [
            { item: "wolf_pelt", chance: 0.3, amount: [1, 1] },
            { item: "raw_meat", chance: 0.4, amount: [1, 2] },
        ],
        description: "Predator hutan yang berbahaya",
    },

    // ─────────────────────────────────────────────────
    // TIER 2 - EASY (Level 10-25)
    // ─────────────────────────────────────────────────
    orc: {
        id: "orc",
        name: "Orc",
        emoji: "👹",
        tier: 2,
        hp: 100,
        damage: 20,
        element: "fire",
        rewards: { money: [200, 400], exp: [40, 70] },
        drops: [
            { item: "orc_tooth", chance: 0.25, amount: [1, 2] },
            { item: "iron", chance: 0.15, amount: [1, 2] },
        ],
        description: "Petarung brutal dari padang gurun",
    },
    troll: {
        id: "troll",
        name: "Troll",
        emoji: "🧟",
        tier: 2,
        hp: 150,
        damage: 18,
        element: "earth",
        rewards: { money: [250, 450], exp: [50, 85] },
        drops: [
            { item: "troll_hide", chance: 0.2, amount: [1, 1] },
            { item: "stone", chance: 0.3, amount: [2, 4] },
        ],
        description: "Raksasa bodoh tapi tangguh",
    },
    dark_mage: {
        id: "dark_mage",
        name: "Dark Mage",
        emoji: "🧙‍♂️",
        tier: 2,
        hp: 80,
        damage: 30,
        element: "shadow",
        rewards: { money: [300, 500], exp: [55, 90] },
        drops: [
            { item: "magic_essence", chance: 0.3, amount: [1, 2] },
            { item: "dark_crystal", chance: 0.1, amount: [1, 1] },
        ],
        description: "Penyihir kegelapan yang jahat",
    },
    harpy: {
        id: "harpy",
        name: "Harpy",
        emoji: "🦅",
        tier: 2,
        hp: 90,
        damage: 25,
        element: "wind",
        rewards: { money: [220, 420], exp: [45, 75] },
        drops: [
            { item: "harpy_feather", chance: 0.35, amount: [1, 3] },
        ],
        description: "Wanita bersayap yang ganas",
    },
    golem_minor: {
        id: "golem_minor",
        name: "Golem Minor",
        emoji: "🗿",
        tier: 2,
        hp: 180,
        damage: 15,
        element: "stone",
        rewards: { money: [280, 480], exp: [52, 88] },
        drops: [
            { item: "stone", chance: 0.5, amount: [3, 6] },
            { item: "iron", chance: 0.2, amount: [1, 2] },
        ],
        description: "Konstruk batu kecil",
    },
    werewolf: {
        id: "werewolf",
        name: "Werewolf",
        emoji: "🐺",
        tier: 2,
        hp: 120,
        damage: 28,
        element: "moon",
        rewards: { money: [320, 520], exp: [58, 95] },
        drops: [
            { item: "werewolf_claw", chance: 0.25, amount: [1, 2] },
            { item: "moon_fragment", chance: 0.1, amount: [1, 1] },
        ],
        description: "Manusia serigala yang ditakuti",
    },

    // ─────────────────────────────────────────────────
    // TIER 3 - MEDIUM (Level 25-50)
    // ─────────────────────────────────────────────────
    vampire_lord: {
        id: "vampire_lord",
        name: "Vampire Lord",
        emoji: "🧛",
        tier: 3,
        hp: 200,
        damage: 35,
        element: "blood",
        rewards: { money: [500, 800], exp: [100, 150] },
        drops: [
            { item: "blood_essence", chance: 0.3, amount: [1, 2] },
            { item: "vampire_fang", chance: 0.15, amount: [1, 1] },
        ],
        description: "Penguasa vampir yang abadi",
    },
    fire_elemental: {
        id: "fire_elemental",
        name: "Fire Elemental",
        emoji: "🔥",
        tier: 3,
        hp: 180,
        damage: 40,
        element: "fire",
        rewards: { money: [550, 850], exp: [110, 160] },
        drops: [
            { item: "fire_crystal", chance: 0.25, amount: [1, 2] },
            { item: "coal", chance: 0.4, amount: [2, 4] },
        ],
        description: "Roh api yang membara",
    },
    ice_golem: {
        id: "ice_golem",
        name: "Ice Golem",
        emoji: "🧊",
        tier: 3,
        hp: 250,
        damage: 30,
        element: "water",
        rewards: { money: [600, 900], exp: [120, 170] },
        drops: [
            { item: "ice_crystal", chance: 0.3, amount: [1, 2] },
            { item: "diamond", chance: 0.05, amount: [1, 1] },
        ],
        description: "Golem es raksasa",
    },
    shadow_assassin: {
        id: "shadow_assassin",
        name: "Shadow Assassin",
        emoji: "🥷",
        tier: 3,
        hp: 150,
        damage: 50,
        element: "shadow",
        rewards: { money: [650, 950], exp: [130, 180] },
        drops: [
            { item: "shadow_dagger", chance: 0.1, amount: [1, 1] },
            { item: "poison_vial", chance: 0.25, amount: [1, 2] },
        ],
        description: "Pembunuh bayangan yang mematikan",
    },
    thunder_eagle: {
        id: "thunder_eagle",
        name: "Thunder Eagle",
        emoji: "🦅",
        tier: 3,
        hp: 170,
        damage: 45,
        element: "wind",
        rewards: { money: [580, 880], exp: [115, 165] },
        drops: [
            { item: "thunder_feather", chance: 0.2, amount: [1, 2] },
            { item: "gold", chance: 0.1, amount: [1, 1] },
        ],
        description: "Elang petir dari langit",
    },
    nature_spirit: {
        id: "nature_spirit",
        name: "Nature Spirit",
        emoji: "🧚",
        tier: 3,
        hp: 220,
        damage: 38,
        element: "nature",
        rewards: { money: [620, 920], exp: [125, 175] },
        drops: [
            { item: "nature_essence", chance: 0.3, amount: [1, 2] },
            { item: "golden_apple", chance: 0.05, amount: [1, 1] },
        ],
        description: "Roh alam yang suci",
    },

    // ─────────────────────────────────────────────────
    // TIER 4 - HARD (Level 50-75)
    // ─────────────────────────────────────────────────
    dragon_whelp: {
        id: "dragon_whelp",
        name: "Dragon Whelp",
        emoji: "🐉",
        tier: 4,
        hp: 350,
        damage: 55,
        element: "fire",
        rewards: { money: [1000, 1500], exp: [200, 300] },
        drops: [
            { item: "dragon_scale", chance: 0.2, amount: [1, 2] },
            { item: "fire_crystal", chance: 0.3, amount: [1, 3] },
        ],
        description: "Anak naga yang berbahaya",
    },
    demon_knight: {
        id: "demon_knight",
        name: "Demon Knight",
        emoji: "👿",
        tier: 4,
        hp: 400,
        damage: 50,
        element: "dark",
        rewards: { money: [1100, 1600], exp: [220, 320] },
        drops: [
            { item: "demon_horn", chance: 0.15, amount: [1, 1] },
            { item: "dark_crystal", chance: 0.25, amount: [1, 2] },
        ],
        description: "Ksatria iblis dari neraka",
    },
    fallen_angel: {
        id: "fallen_angel",
        name: "Fallen Angel",
        emoji: "😇",
        tier: 4,
        hp: 380,
        damage: 60,
        element: "holy",
        rewards: { money: [1200, 1700], exp: [240, 340] },
        drops: [
            { item: "angel_feather", chance: 0.15, amount: [1, 1] },
            { item: "light_crystal", chance: 0.2, amount: [1, 2] },
        ],
        description: "Malaikat yang jatuh dari surga",
    },
    kraken: {
        id: "kraken",
        name: "Kraken",
        emoji: "🦑",
        tier: 4,
        hp: 450,
        damage: 48,
        element: "water",
        rewards: { money: [1300, 1800], exp: [260, 360] },
        drops: [
            { item: "kraken_tentacle", chance: 0.2, amount: [1, 2] },
            { item: "pearl", chance: 0.15, amount: [1, 3] },
        ],
        description: "Monster laut legenda",
    },
    void_beast: {
        id: "void_beast",
        name: "Void Beast",
        emoji: "👾",
        tier: 4,
        hp: 320,
        damage: 70,
        element: "void",
        rewards: { money: [1400, 1900], exp: [280, 380] },
        drops: [
            { item: "void_essence", chance: 0.1, amount: [1, 1] },
            { item: "dark_crystal", chance: 0.3, amount: [2, 3] },
        ],
        description: "Makhluk dari kekosongan",
    },
    stone_giant: {
        id: "stone_giant",
        name: "Stone Giant",
        emoji: "🗿",
        tier: 4,
        hp: 500,
        damage: 45,
        element: "stone",
        rewards: { money: [1150, 1650], exp: [230, 330] },
        drops: [
            { item: "giant_core", chance: 0.1, amount: [1, 1] },
            { item: "stone", chance: 0.5, amount: [5, 10] },
        ],
        description: "Raksasa batu yang dahsyat",
    },

    // ─────────────────────────────────────────────────
    // TIER 5 - BOSS (Level 75+)
    // ─────────────────────────────────────────────────
    ancient_dragon: {
        id: "ancient_dragon",
        name: "Ancient Dragon",
        emoji: "🐲",
        tier: 5,
        hp: 800,
        damage: 80,
        element: "fire",
        rewards: { money: [3000, 5000], exp: [500, 800] },
        drops: [
            { item: "dragon_heart", chance: 0.05, amount: [1, 1] },
            { item: "dragon_scale", chance: 0.3, amount: [2, 5] },
            { item: "legendary_crate", chance: 0.1, amount: [1, 1] },
        ],
        description: "Naga purba yang legendaris",
        isBoss: true,
    },
    demon_lord: {
        id: "demon_lord",
        name: "Demon Lord",
        emoji: "👹",
        tier: 5,
        hp: 750,
        damage: 90,
        element: "dark",
        rewards: { money: [3500, 5500], exp: [550, 850] },
        drops: [
            { item: "demon_soul", chance: 0.05, amount: [1, 1] },
            { item: "demon_horn", chance: 0.25, amount: [1, 3] },
            { item: "legendary_crate", chance: 0.1, amount: [1, 1] },
        ],
        description: "Penguasa iblis dari neraka",
        isBoss: true,
    },
    celestial_beast: {
        id: "celestial_beast",
        name: "Celestial Beast",
        emoji: "🦄",
        tier: 5,
        hp: 700,
        damage: 100,
        element: "cosmic",
        rewards: { money: [4000, 6000], exp: [600, 900] },
        drops: [
            { item: "celestial_essence", chance: 0.05, amount: [1, 1] },
            { item: "star_fragment", chance: 0.2, amount: [1, 3] },
            { item: "legendary_crate", chance: 0.15, amount: [1, 1] },
        ],
        description: "Makhluk surgawi dari bintang",
        isBoss: true,
    },
    void_titan: {
        id: "void_titan",
        name: "Void Titan",
        emoji: "🌑",
        tier: 5,
        hp: 900,
        damage: 85,
        element: "void",
        rewards: { money: [5000, 7000], exp: [700, 1000] },
        drops: [
            { item: "void_core", chance: 0.03, amount: [1, 1] },
            { item: "void_essence", chance: 0.2, amount: [1, 2] },
            { item: "mythic_crate", chance: 0.05, amount: [1, 1] },
        ],
        description: "Titan dari dimensi kekosongan",
        isBoss: true,
    },
    death_knight: {
        id: "death_knight",
        name: "Death Knight",
        emoji: "⚔️",
        tier: 5,
        hp: 850,
        damage: 95,
        element: "shadow",
        rewards: { money: [4500, 6500], exp: [650, 950] },
        drops: [
            { item: "death_blade", chance: 0.02, amount: [1, 1] },
            { item: "soul_fragment", chance: 0.15, amount: [1, 2] },
            { item: "legendary_crate", chance: 0.1, amount: [1, 1] },
        ],
        description: "Ksatria kematian yang abadi",
        isBoss: true,
    },
    world_serpent: {
        id: "world_serpent",
        name: "World Serpent",
        emoji: "🐍",
        tier: 5,
        hp: 1000,
        damage: 75,
        element: "nature",
        rewards: { money: [5500, 7500], exp: [750, 1050] },
        drops: [
            { item: "world_scale", chance: 0.02, amount: [1, 1] },
            { item: "nature_essence", chance: 0.25, amount: [2, 4] },
            { item: "mythic_crate", chance: 0.05, amount: [1, 1] },
        ],
        description: "Ular raksasa yang melingkari dunia",
        isBoss: true,
    },
};

// Monster list by tier
const MONSTERS_BY_TIER = {
    1: ["slime", "goblin", "rat_king", "wild_boar", "skeleton", "wolf"],
    2: ["orc", "troll", "dark_mage", "harpy", "golem_minor", "werewolf"],
    3: ["vampire_lord", "fire_elemental", "ice_golem", "shadow_assassin", "thunder_eagle", "nature_spirit"],
    4: ["dragon_whelp", "demon_knight", "fallen_angel", "kraken", "void_beast", "stone_giant"],
    5: ["ancient_dragon", "demon_lord", "celestial_beast", "void_titan", "death_knight", "world_serpent"],
};

// ═══════════════════════════════════════════════════
// COMBAT FUNCTIONS
// ═══════════════════════════════════════════════════

/**
 * Get monster based on user level
 */
function getMonsterForLevel(level) {
    let tier = 1;
    if (level >= 75) tier = 5;
    else if (level >= 50) tier = 4;
    else if (level >= 25) tier = 3;
    else if (level >= 10) tier = 2;
    else tier = 1;

    // 70% chance tier sesuai level, 30% tier di bawahnya
    if (tier > 1 && Math.random() < 0.3) {
        tier--;
    }

    const monstersInTier = MONSTERS_BY_TIER[tier];
    const randomMonster = monstersInTier[Math.floor(Math.random() * monstersInTier.length)];

    return { ...MONSTERS[randomMonster] };
}

/**
 * Get random monster from specific tier
 */
function getMonsterByTier(tier) {
    const monstersInTier = MONSTERS_BY_TIER[tier] || MONSTERS_BY_TIER[1];
    const randomMonster = monstersInTier[Math.floor(Math.random() * monstersInTier.length)];
    return { ...MONSTERS[randomMonster] };
}

/**
 * Calculate player damage
 * @param {Object} user - User RPG data
 * @param {Object} monster - Monster data
 * @returns {Object} { damage, isCrit, elementBonus }
 */
function calculatePlayerDamage(user, monster, skillEffect = {}) {
    // Get equipment stats
    const equipStats = calculateEquipmentStats(user.equipped || {});

    // Get passive effects
    const passiveEffects = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);

    // Base damage from strength + equipment
    let baseDamage = (user.strength || 10) + equipStats.damage;

    // Element advantage
    const playerElement = user.race?.element || "neutral";
    const elementMultiplier = getElementMultiplier(playerElement, monster.element);

    // Critical hit (10% base + equipment + race + passive bonus)
    // Skill guaranteedCrit
    let critChance = 0.10 + (equipStats.critChance || 0) + (user.race?.bonus?.critChance || 0) + (passiveEffects.critChance || 0);
    if (skillEffect.guaranteedCrit) critChance = 1.0;

    // Skill critBonus
    if (skillEffect.critBonus) critChance += skillEffect.critBonus;

    const isCrit = Math.random() < critChance;
    const critMultiplier = isCrit ? (1.5 + (user.race?.bonus?.critDamageMultiplier || 0) + (passiveEffects.critDamage || 0)) : 1;

    // Race bonuses
    let raceMultiplier = 1.0;
    if (user.race?.bonus?.allStatsBonus) {
        raceMultiplier += user.race.bonus.allStatsBonus;
    }
    if (monster.isBoss && user.race?.bonus?.bossDamageMultiplier) {
        raceMultiplier *= user.race.bonus.bossDamageMultiplier;
    }

    // Passive damage bonus
    if (passiveEffects.damageBonus) {
        raceMultiplier *= (1 + passiveEffects.damageBonus);
    }

    // SKILL EFFECTS
    // damageBonus: percentage increase
    if (skillEffect.damageBonus) {
        raceMultiplier *= (1 + skillEffect.damageBonus);
    }
    // damageMultiplier: absolute multiplier (e.g. 2x Damage)
    if (skillEffect.damageMultiplier) {
        raceMultiplier *= skillEffect.damageMultiplier;
    }
    // Specific element damage
    if (skillEffect.fireDamage && playerElement === "fire") raceMultiplier *= (1 + skillEffect.fireDamage);
    if (skillEffect.waterDamage && playerElement === "water") raceMultiplier *= (1 + skillEffect.waterDamage);
    // ... add others if needed, generic approach:
    if (skillEffect[`${playerElement}Damage`]) {
        raceMultiplier *= (1 + skillEffect[`${playerElement}Damage`]);
    }

    // Random variance (±15%)
    const variance = 0.85 + Math.random() * 0.3;

    let finalDamage = Math.floor(baseDamage * elementMultiplier * critMultiplier * raceMultiplier * variance);

    // SKILL EFFECT: Multi-hit
    if (skillEffect.multiHit) {
        finalDamage = Math.floor(finalDamage * skillEffect.multiHit * 0.8); // 80% damage per hit to balance? 
        // User wants "hit 2x", usually implies full damage x2 or similar. 
        // Let's assume full damage for now based on descriptions "Hit 2x" -> damage x 2 essentially in simple calc
        finalDamage = Math.floor(baseDamage * elementMultiplier * critMultiplier * raceMultiplier * variance) * skillEffect.multiHit;
    }

    // Life steal from equipment/passives + Skill
    let lifeStealPercent = passiveEffects.lifeSteal || 0;
    if (skillEffect.lifeStealAttack) lifeStealPercent += skillEffect.lifeStealAttack;

    let lifeSteal = 0;
    if (lifeStealPercent > 0) {
        lifeSteal = Math.floor(finalDamage * lifeStealPercent);
    }

    return {
        damage: finalDamage,
        isCrit,
        elementMultiplier,
        elementBonus: elementMultiplier !== 1.0,
        lifeSteal,
    };
}

/**
 * Calculate monster damage to player
 * @param {Object} monster - Monster data
 * @param {Object} user - User RPG data
 * @returns {Object} { damage, blocked }
 */
function calculateMonsterDamage(monster, user) {
    let baseDamage = monster.damage;

    // Element advantage (monster attacking player)
    const playerElement = user.race?.element || "neutral";
    const elementMultiplier = getElementMultiplier(monster.element, playerElement);

    // Get equipment stats
    const equipStats = calculateEquipmentStats(user.equipped || {});

    // Get passive effects
    const passiveEffects = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);

    // Defense from base + equipment
    let defense = (user.defense || 5) + equipStats.defense;

    // Race defense bonus
    if (user.race?.bonus?.defenseBonus) {
        defense *= (1 + user.race.bonus.defenseBonus);
    }

    // Passive defense bonus
    if (passiveEffects.defenseBonus) {
        defense *= (1 + passiveEffects.defenseBonus);
    }

    // Random variance (±10%)
    const variance = 0.9 + Math.random() * 0.2;

    // Calculate final damage (minimum 1)
    const rawDamage = baseDamage * elementMultiplier * variance;
    const blocked = Math.floor(defense * 0.5);
    const finalDamage = Math.max(1, Math.floor(rawDamage - blocked));

    return {
        damage: finalDamage,
        blocked,
        elementMultiplier,
    };
}

/**
 * Roll drops from monster
 */
function rollDrops(monster) {
    const drops = [];

    if (!monster.drops) return drops;

    for (const drop of monster.drops) {
        if (Math.random() < drop.chance) {
            const amount = drop.amount[0] + Math.floor(Math.random() * (drop.amount[1] - drop.amount[0] + 1));
            drops.push({
                item: drop.item,
                amount,
            });
        }
    }

    return drops;
}

/**
 * Roll rewards from monster
 */
function rollRewards(monster, dropMultiplier = 1.0) {
    const money = Math.floor(
        (monster.rewards.money[0] + Math.random() * (monster.rewards.money[1] - monster.rewards.money[0])) * dropMultiplier
    );
    const exp = Math.floor(
        (monster.rewards.exp[0] + Math.random() * (monster.rewards.exp[1] - monster.rewards.exp[0])) * dropMultiplier
    );

    return { money, exp };
}

/**
 * Simulate full battle
 * @returns {Object} Battle result with log
 */
function simulateBattle(user, monster) {
    const battleLog = [];
    let playerHP = user.health;
    let monsterHP = monster.hp;
    let turn = 0;
    const maxTurns = 20;

    const playerElement = user.race?.element || "neutral";
    const playerEmoji = ELEMENTS[playerElement]?.emoji || "⚪";
    const monsterEmoji = monster.emoji;

    // Element matchup intro
    const matchupText = getElementMatchupText(playerElement, monster.element);
    if (matchupText) {
        battleLog.push(matchupText);
    }

    // Active Skills setup
    const equippedSkills = (user.skills?.active || []).map(id => getSkill(id)).filter(s => s);
    const skillCooldowns = {}; // Map<skillId, turnsRemaining>
    let currentMana = user.mana ?? user.maxMana ?? 50;

    battleLog.push(`\n⚔️ *BATTLE START!*`);
    battleLog.push(`${playerEmoji} ${user.name} (HP: ${playerHP}) vs ${monsterEmoji} ${monster.name} (HP: ${monsterHP})\n`);

    while (playerHP > 0 && monsterHP > 0 && turn < maxTurns) {
        turn++;

        // Decrement cooldowns
        for (const id in skillCooldowns) {
            if (skillCooldowns[id] > 0) skillCooldowns[id]--;
        }

        // Try to use skill
        let activeSkill = null;
        let skillEffect = {};

        // Find available skill
        for (const skill of equippedSkills) {
            if (!skillCooldowns[skill.id] && currentMana >= (skill.mana || 0)) {
                activeSkill = skill;
                break; // Use first available skill
            }
        }

        let playerAttack;

        if (activeSkill) {
            // Apply skill cost
            currentMana -= (activeSkill.mana || 0);
            skillCooldowns[activeSkill.id] = (activeSkill.cooldown || 3);
            skillEffect = activeSkill.effect || {};

            // Calculate damage with skill modifiers
            playerAttack = calculatePlayerDamage(user, monster, skillEffect);

            battleLog.push(`⚡ Menggunakan *${activeSkill.name}*!`);
        } else {
            // Basic attack
            playerAttack = calculatePlayerDamage(user, monster);
        }

        // Apply skill specific logic (Heal, Multi-hit handled in calculate or here?)
        // Simple implementation: Damage + Effects

        let damageDealt = playerAttack.damage;

        // Handle Heal Skill
        if (skillEffect.heal) {
            const healAmount = skillEffect.heal;
            playerHP = Math.min(user.maxHealth || 100, playerHP + healAmount);
            battleLog.push(`✨ Memulihkan +${healAmount} HP`);
            damageDealt = 0; // Heal skills usually don't deal damage unless specified
        }

        // Handle Damage Skill
        if (damageDealt > 0 || !skillEffect.heal) {
            monsterHP -= damageDealt;

            let attackLog = `⚔️ Kamu menyerang! `;
            if (playerAttack.isCrit) attackLog += `💥 *CRITICAL!* `;
            if (playerAttack.elementBonus && playerAttack.elementMultiplier > 1) attackLog += `✨ *SUPER EFFECTIVE!* `;

            attackLog += `-${damageDealt} HP`;

            // Life steal
            if (playerAttack.lifeSteal > 0) {
                playerHP = Math.min(user.maxHealth || 100, playerHP + playerAttack.lifeSteal);
                attackLog += ` ♻️ +${playerAttack.lifeSteal}`;
            }

            battleLog.push(attackLog);
        }

        if (monsterHP <= 0) break;

        // Monster attacks
        // Handle Stun/Block logic if skill used
        if (skillEffect.stun) {
            battleLog.push(`😵 ${monster.name} terkena STUN! Turn dilewati.`);
            // Monster doesn't attack
        } else if (skillEffect.blockHit) {
            battleLog.push(`🛡️ Serangan ${monster.name} DIBLOKIR sepenuhnya!`);
            // Monster attacks but deals 0
        } else {
            const monsterAttack = calculateMonsterDamage(monster, user);
            playerHP -= monsterAttack.damage;

            let monsterLog = `${monsterEmoji} ${monster.name} menyerang! `;
            if (monsterAttack.blocked > 0) monsterLog += `🛡️ Blocked ${monsterAttack.blocked} `;
            monsterLog += `-${monsterAttack.damage} HP`;
            battleLog.push(monsterLog);
        }

        // HP status setiap 3 turn
        if (turn % 3 === 0 && playerHP > 0 && monsterHP > 0) {
            battleLog.push(`\n📊 HP: Kamu ${playerHP} | ${monster.name} ${monsterHP}\n`);
        }
    }

    const won = monsterHP <= 0;

    // Battle result
    battleLog.push(`\n${"─".repeat(20)}`);
    if (won) {
        battleLog.push(`\n🎉 *VICTORY!*`);
        battleLog.push(`${monsterEmoji} ${monster.name} telah dikalahkan!`);
    } else if (playerHP <= 0) {
        battleLog.push(`\n💀 *DEFEATED!*`);
        battleLog.push(`Kamu kalah melawan ${monster.name}...`);
    } else {
        battleLog.push(`\n⏰ *DRAW!*`);
        battleLog.push(`Pertarungan terlalu lama...`);
    }

    return {
        won,
        playerHP: Math.max(0, playerHP),
        monsterHP: Math.max(0, monsterHP),
        turns: turn,
        battleLog,
    };
}

export {
    ELEMENTS,
    MONSTERS,
    MONSTERS_BY_TIER,
    getElementMultiplier,
    getElementMatchupText,
    getMonsterForLevel,
    getMonsterByTier,
    calculatePlayerDamage,
    calculateMonsterDamage,
    rollDrops,
    rollRewards,
    simulateBattle,
};

/**
 * Calculate pet's combat action
 * @param {Object} petData - User's pet data
 * @param {Object} petDef - Pet definition from PETS
 * @param {number} targetHP - Target's current HP
 * @returns {Object} { action, damage, heal, log }
 */
export function calculatePetAction(petData, petDef, targetHP, playerHP, playerMaxHP) {
    // Import pet functions dynamically to avoid circular deps
    const role = petDef.role;
    const stats = petDef.baseStats;
    const skill = petDef.skill;
    const level = petData.level || 1;

    // Base pet damage scales with level
    const levelMultiplier = 1 + (level - 1) * 0.03;

    const result = {
        action: role,
        damage: 0,
        heal: 0,
        effect: null,
        log: "",
    };

    // Check loyalty - low loyalty means pet won't help
    if (petData.loyalty < 20) {
        result.log = `${petDef.emoji} ${petData.nickname || petDef.name} menolak menyerang (Loyalty rendah)`;
        return result;
    }

    // Check hunger - 0 hunger reduces effectiveness
    const hungerMultiplier = petData.hunger > 0 ? 1 : 0.5;

    switch (role) {
        case "attacker":
            result.damage = Math.floor((stats.atk + (skill.power || 0)) * levelMultiplier * hungerMultiplier);
            result.log = `${petDef.emoji} ${petData.nickname || petDef.name} menggunakan *${skill.name}*! → -${result.damage}`;

            if (skill.effect && Math.random() * 100 < (skill.chance || 20)) {
                result.effect = skill.effect;
                result.log += ` [${skill.effect.toUpperCase()}]`;
            }
            break;

        case "defender":
            // Absorb percentage of damage (returns as negative damage to reduce incoming)
            const absorbRate = skill.value || 0.15;
            result.damage = -Math.floor(absorbRate * 100); // Store as percentage
            result.log = `${petDef.emoji} ${petData.nickname || petDef.name} siap melindungi! (${Math.floor(absorbRate * 100)}% absorb)`;
            break;

        case "support":
            const healAmount = Math.floor((skill.power || 10) * levelMultiplier * hungerMultiplier);
            result.heal = Math.min(healAmount, playerMaxHP - playerHP); // Don't overheal
            result.log = `${petDef.emoji} ${petData.nickname || petDef.name} menggunakan *${skill.name}*! → +${result.heal} HP`;
            break;

        case "gatherer":
            // Gatherers don't participate in combat
            result.log = `${petDef.emoji} ${petData.nickname || petDef.name} menonton pertarungan...`;
            break;
    }

    return result;
}

/**
 * Get gatherer pet bonus for mining/fishing
 * @param {Object} petData - User's pet data
 * @param {Object} petDef - Pet definition
 * @param {string} type - "mining" or "fishing"
 * @returns {number} Bonus multiplier (e.g., 0.15 for 15% bonus)
 */
export function getGathererBonus(petData, petDef, type) {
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

export default {
    ELEMENTS,
    MONSTERS,
    getMonsterForLevel,
    getMonsterByTier,
    simulateBattle,
    rollDrops,
    rollRewards,
    calculatePetAction,
    getGathererBonus,
};
