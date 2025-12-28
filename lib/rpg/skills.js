/**
 * ╔══════════════════════════════════════════════╗
 * ║           ⚡ RPG SKILL SYSTEM                ║
 * ╠══════════════════════════════════════════════╣
 * ║ - Race Passive Skills (auto-unlock)          ║
 * ║ - Race Active Skills (must equip, max 3)     ║
 * ║ - Shop Skills (purchasable)                  ║
 * ╚══════════════════════════════════════════════╝
 */

// ═══════════════════════════════════════════════════
// SKILL TYPES
// ═══════════════════════════════════════════════════

const SKILL_TYPE = {
    PASSIVE: "passive",
    ACTIVE: "active",
};

// ═══════════════════════════════════════════════════
// RACE PASSIVE SKILLS (Auto-unlock at level)
// ═══════════════════════════════════════════════════

const RACE_PASSIVES = {
    // BASIC RACES
    human: [
        { id: "adaptasi", name: "Adaptasi", level: 1, effect: { expMultiplier: 0.05 }, description: "+5% EXP" },
        { id: "quick_learner", name: "Quick Learner", level: 10, effect: { expMultiplier: 0.10 }, description: "+10% EXP" },
        { id: "versatile", name: "Versatile", level: 25, effect: { allStats: 0.15 }, description: "+15% All Stats" },
    ],
    villager: [
        { id: "harvest", name: "Harvest", level: 1, effect: { foodDrop: 0.05 }, description: "+5% Food Drop" },
        { id: "farmer", name: "Farmer", level: 10, effect: { foodDrop: 0.10 }, description: "+10% Food Drop" },
        { id: "abundant", name: "Abundant", level: 25, effect: { foodDrop: 0.20 }, description: "+20% Food Drop" },
    ],
    nomad: [
        { id: "wanderer", name: "Wanderer", level: 1, effect: { cooldownReduction: 0.05 }, description: "-5% Cooldown" },
        { id: "traveler", name: "Traveler", level: 10, effect: { cooldownReduction: 0.10 }, description: "-10% Cooldown" },
        { id: "explorer", name: "Explorer", level: 25, effect: { cooldownReduction: 0.15 }, description: "-15% Cooldown" },
    ],
    peasant: [
        { id: "hard_work", name: "Hard Work", level: 1, effect: { workMoney: 0.05 }, description: "+5% Work Money" },
        { id: "diligent", name: "Diligent", level: 10, effect: { workMoney: 0.10 }, description: "+10% Work Money" },
        { id: "tireless", name: "Tireless", level: 25, effect: { workMoney: 0.15 }, description: "+15% Work Money" },
    ],

    // COMMON RACES
    elf: [
        { id: "eagle_eye", name: "Eagle Eye", level: 1, effect: { critChance: 0.05 }, description: "+5% Crit" },
        { id: "precision", name: "Precision", level: 10, effect: { critChance: 0.10 }, description: "+10% Crit" },
        { id: "deadly_aim", name: "Deadly Aim", level: 25, effect: { critChance: 0.15 }, description: "+15% Crit" },
    ],
    dwarf: [
        { id: "miner", name: "Miner", level: 1, effect: { oreDrop: 0.05 }, description: "+5% Ore Drop" },
        { id: "excavator", name: "Excavator", level: 10, effect: { oreDrop: 0.15 }, description: "+15% Ore Drop" },
        { id: "master_miner", name: "Master Miner", level: 25, effect: { oreDrop: 0.25 }, description: "+25% Ore Drop" },
    ],
    orc: [
        { id: "brutal", name: "Brutal", level: 1, effect: { damageBonus: 0.05 }, description: "+5% Damage" },
        { id: "savage", name: "Savage", level: 10, effect: { strengthBonus: 0.10 }, description: "+10% Strength" },
        { id: "warmonger", name: "Warmonger", level: 25, effect: { damageBonus: 0.20 }, description: "+20% Damage" },
    ],
    beastkin: [
        { id: "instinct", name: "Instinct", level: 1, effect: { huntDrop: 0.05 }, description: "+5% Hunt Drop" },
        { id: "predator", name: "Predator", level: 10, effect: { huntDrop: 0.10 }, description: "+10% Hunt Drop" },
        { id: "alpha", name: "Alpha", level: 25, effect: { huntDrop: 0.20 }, description: "+20% Hunt Drop" },
    ],
    merfolk: [
        { id: "swimmer", name: "Swimmer", level: 1, effect: { fishDrop: 0.05 }, description: "+5% Fish Drop" },
        { id: "aquatic", name: "Aquatic", level: 10, effect: { fishDrop: 0.15 }, description: "+15% Fish Drop" },
        { id: "ocean_lord", name: "Ocean Lord", level: 25, effect: { fishDrop: 0.25 }, description: "+25% Fish Drop" },
    ],

    // EPIC RACES
    dark_elf: [
        { id: "stealth", name: "Stealth", level: 1, effect: { robSuccess: 0.05 }, description: "+5% Rob Success" },
        { id: "shadow", name: "Shadow", level: 10, effect: { robSuccess: 0.15 }, description: "+15% Rob Success" },
        { id: "assassin", name: "Assassin", level: 25, effect: { robSuccess: 0.25 }, description: "+25% Rob Success" },
    ],
    vampire: [
        { id: "life_leech", name: "Life Leech", level: 1, effect: { lifeSteal: 0.05 }, description: "5% Life Steal" },
        { id: "blood_bond", name: "Blood Bond", level: 10, effect: { lifeSteal: 0.10 }, description: "10% Life Steal" },
        { id: "immortal_p", name: "Immortal", level: 25, effect: { lifeSteal: 0.15 }, description: "15% Life Steal" },
    ],
    werewolf: [
        { id: "moon_sense", name: "Moon Sense", level: 1, effect: { nightBonus: 0.05 }, description: "+5% Night Bonus" },
        { id: "lycanthropy", name: "Lycanthropy", level: 10, effect: { nightBonus: 0.15 }, description: "+15% Night Bonus" },
        { id: "full_moon", name: "Full Moon", level: 25, effect: { nightBonus: 0.30 }, description: "+30% Night Bonus" },
    ],
    fairy: [
        { id: "blessing", name: "Blessing", level: 1, effect: { allDrop: 0.05 }, description: "+5% All Drops" },
        { id: "lucky", name: "Lucky", level: 10, effect: { allDrop: 0.10 }, description: "+10% All Drops" },
        { id: "fortune", name: "Fortune", level: 25, effect: { allDrop: 0.20 }, description: "+20% All Drops" },
    ],
    golem: [
        { id: "stone_skin", name: "Stone Skin", level: 1, effect: { defenseBonus: 0.10 }, description: "+10% Defense" },
        { id: "iron_body", name: "Iron Body", level: 10, effect: { defenseBonus: 0.20 }, description: "+20% Defense" },
        { id: "fortress", name: "Fortress", level: 25, effect: { defenseBonus: 0.35 }, description: "+35% Defense" },
    ],

    // RARE RACES
    dragon_kin: [
        { id: "dragon_blood", name: "Dragon Blood", level: 1, effect: { fireDamage: 0.10 }, description: "+10% Fire Damage" },
        { id: "scales", name: "Scales", level: 10, effect: { defenseBonus: 0.15 }, description: "+15% Defense" },
        { id: "ancient_power", name: "Ancient Power", level: 25, effect: { bossDamage: 0.25 }, description: "+25% Boss Damage" },
    ],
    angel: [
        { id: "grace", name: "Grace", level: 1, effect: { deathPenalty: -0.10 }, description: "-10% Death Penalty" },
        { id: "divine", name: "Divine", level: 10, effect: { deathPenalty: -0.20 }, description: "-20% Death Penalty" },
        { id: "salvation", name: "Salvation", level: 25, effect: { deathPenalty: -0.40 }, description: "-40% Death Penalty" },
    ],
    demon: [
        { id: "dark_pact", name: "Dark Pact", level: 1, effect: { critDamage: 0.10 }, description: "+10% Crit Damage" },
        { id: "hellfire_p", name: "Hellfire", level: 10, effect: { critDamage: 0.20 }, description: "+20% Crit Damage" },
        { id: "infernal", name: "Infernal", level: 25, effect: { critDamage: 0.35 }, description: "+35% Crit Damage" },
    ],
    phoenix: [
        { id: "ember", name: "Ember", level: 1, effect: { reviveChance: 0.05 }, description: "5% Revive Chance" },
        { id: "rebirth_p", name: "Rebirth", level: 10, effect: { reviveChance: 0.10 }, description: "10% Revive Chance" },
        { id: "eternal_flame", name: "Eternal Flame", level: 25, effect: { autoRevive: true }, description: "Auto Revive (1x/day)" },
    ],

    // ULTRA RARE RACES
    celestial: [
        { id: "starlight", name: "Starlight", level: 1, effect: { allStats: 0.15 }, description: "+15% All Stats" },
        { id: "cosmic", name: "Cosmic", level: 10, effect: { allStats: 0.25 }, description: "+25% All Stats" },
        { id: "astral", name: "Astral", level: 25, effect: { allStats: 0.40 }, description: "+40% All Stats" },
    ],
    void_walker: [
        { id: "warp", name: "Warp", level: 1, effect: { rareDrop: 0.20 }, description: "+20% Rare Drop" },
        { id: "phase", name: "Phase", level: 10, effect: { rareDrop: 0.35 }, description: "+35% Rare Drop" },
        { id: "void_p", name: "Void", level: 25, effect: { rareDrop: 0.60 }, description: "+60% Rare Drop" },
    ],
};

// ═══════════════════════════════════════════════════
// RACE ACTIVE SKILLS (Must equip, unlock at level)
// ═══════════════════════════════════════════════════

const RACE_ACTIVES = {
    // BASIC RACES
    human: [
        { id: "focus", name: "Focus", level: 5, cooldown: 3, mana: 10, effect: { nextHitBonus: 0.40 }, description: "+40% Next Hit" },
        { id: "rally", name: "Rally", level: 15, cooldown: 5, mana: 20, effect: { teamBonus: 0.15 }, description: "Team +15%" },
        { id: "limit_break", name: "Limit Break", level: 30, cooldown: 8, mana: 40, effect: { damageMultiplier: 2.0 }, description: "2x Damage" },
    ],
    villager: [
        { id: "double_harvest", name: "Double Harvest", level: 5, cooldown: 3, mana: 10, effect: { doubleDrop: true }, description: "Double Food Drop" },
        { id: "feast", name: "Feast", level: 15, cooldown: 5, mana: 25, effect: { teamHeal: 0.20 }, description: "Team Heal 20%" },
        { id: "abundance", name: "Abundance", level: 30, cooldown: 10, mana: 50, effect: { tripleDrop: true }, description: "3x Drops" },
    ],
    nomad: [
        { id: "quick_escape", name: "Quick Escape", level: 5, cooldown: 2, mana: 10, effect: { fleeBonus: 0.50 }, description: "+50% Flee" },
        { id: "swift_strike", name: "Swift Strike", level: 15, cooldown: 4, mana: 20, effect: { multiHit: 2 }, description: "Hit 2x" },
        { id: "blitz", name: "Blitz", level: 30, cooldown: 6, mana: 40, effect: { multiHit: 3 }, description: "Hit 3x" },
    ],
    peasant: [
        { id: "work_hard", name: "Work Hard", level: 5, cooldown: 3, mana: 10, effect: { workBonus: 0.50 }, description: "+50% Work" },
        { id: "overtime", name: "Overtime", level: 15, cooldown: 5, mana: 30, effect: { noCooldown: "work" }, description: "No Work CD" },
        { id: "fortune_skill", name: "Fortune", level: 30, cooldown: 10, mana: 50, effect: { moneyMultiplier: 2.0 }, description: "2x Money" },
    ],

    // COMMON RACES
    elf: [
        { id: "snipe", name: "Snipe", level: 5, cooldown: 3, mana: 15, effect: { critBonus: 0.60 }, description: "+60% Crit" },
        { id: "arrow_rain", name: "Arrow Rain", level: 15, cooldown: 4, mana: 25, effect: { multiHit: 2 }, description: "Hit 2x" },
        { id: "perfect_shot", name: "Perfect Shot", level: 30, cooldown: 6, mana: 40, effect: { guaranteedCrit: true, multiHit: 3 }, description: "Crit 3x" },
    ],
    dwarf: [
        { id: "mine_blast", name: "Mine Blast", level: 5, cooldown: 3, mana: 15, effect: { oreBonus: 0.50 }, description: "+50% Ore" },
        { id: "forge", name: "Forge", level: 15, cooldown: 5, mana: 30, effect: { craftBonus: 0.50 }, description: "+50% Craft" },
        { id: "masterwork", name: "Masterwork", level: 30, cooldown: 10, mana: 60, effect: { legendaryCraft: true }, description: "Legendary Craft" },
    ],
    orc: [
        { id: "rage", name: "Rage", level: 5, cooldown: 3, mana: 15, effect: { damageBonus: 0.50, defensePenalty: -0.20 }, description: "+50% DMG, -20% Def" },
        { id: "berserk", name: "Berserk", level: 15, cooldown: 5, mana: 30, effect: { lowHpMultiplier: 3.0 }, description: "3x DMG when <30% HP" },
        { id: "war_cry", name: "War Cry", level: 30, cooldown: 6, mana: 40, effect: { stun: 2 }, description: "Stun 2 Turns" },
    ],
    beastkin: [
        { id: "pounce", name: "Pounce", level: 5, cooldown: 3, mana: 15, effect: { damageBonus: 0.40 }, description: "+40% DMG" },
        { id: "feral", name: "Feral", level: 15, cooldown: 4, mana: 25, effect: { damageBonus: 0.80 }, description: "+80% DMG" },
        { id: "pack_hunt", name: "Pack Hunt", level: 30, cooldown: 6, mana: 45, effect: { teamDamage: 0.40 }, description: "Team +40% DMG" },
    ],
    merfolk: [
        { id: "tidal_wave", name: "Tidal Wave", level: 5, cooldown: 3, mana: 20, effect: { waterDamage: 0.50, aoe: true }, description: "AoE Water" },
        { id: "whirlpool", name: "Whirlpool", level: 15, cooldown: 5, mana: 30, effect: { stun: 1 }, description: "Stun 1 Turn" },
        { id: "tsunami", name: "Tsunami", level: 30, cooldown: 8, mana: 50, effect: { waterDamage: 1.5, aoe: true }, description: "Massive Water AoE" },
    ],

    // EPIC RACES
    dark_elf: [
        { id: "backstab", name: "Backstab", level: 5, cooldown: 3, mana: 15, effect: { stealthDamage: 0.80 }, description: "+80% if Stealth" },
        { id: "shadow_step", name: "Shadow Step", level: 15, cooldown: 4, mana: 25, effect: { dodge: true }, description: "Dodge Next" },
        { id: "assassinate", name: "Assassinate", level: 30, cooldown: 8, mana: 50, effect: { executeThreshold: 0.20 }, description: "Instant Kill <20% HP" },
    ],
    vampire: [
        { id: "blood_drain", name: "Blood Drain", level: 5, cooldown: 3, mana: 15, effect: { lifeStealAttack: 0.30 }, description: "Steal 30% as HP" },
        { id: "crimson_frenzy", name: "Crimson Frenzy", level: 15, cooldown: 5, mana: 35, effect: { damageBonus: 1.0, hpCost: 0.10 }, description: "+100% DMG, -10% HP" },
        { id: "embrace", name: "Embrace", level: 30, cooldown: 10, mana: 60, effect: { fullHealOnKill: true }, description: "Full Heal on Kill" },
    ],
    werewolf: [
        { id: "howl", name: "Howl", level: 5, cooldown: 3, mana: 20, effect: { teamBonus: 0.30 }, description: "Team +30%" },
        { id: "transform", name: "Transform", level: 15, cooldown: 6, mana: 40, effect: { allStatsBonus: 0.50 }, description: "+50% All Stats" },
        { id: "alpha_roar", name: "Alpha Roar", level: 30, cooldown: 8, mana: 60, effect: { allStatsBonus: 1.0, duration: 3 }, description: "+100% All, 3 Turns" },
    ],
    fairy: [
        { id: "heal_light", name: "Heal Light", level: 5, cooldown: 3, mana: 20, effect: { heal: 30 }, description: "Heal 30 HP" },
        { id: "barrier", name: "Barrier", level: 15, cooldown: 5, mana: 35, effect: { blockHit: 1 }, description: "Block 1 Hit" },
        { id: "miracle", name: "Miracle", level: 30, cooldown: 10, mana: 80, effect: { reviveAlly: true }, description: "Revive Ally" },
    ],
    golem: [
        { id: "stone_wall", name: "Stone Wall", level: 5, cooldown: 3, mana: 15, effect: { defenseBonus: 1.0 }, description: "+100% Defense" },
        { id: "earthquake", name: "Earthquake", level: 15, cooldown: 5, mana: 35, effect: { aoeStun: 1 }, description: "AoE Stun" },
        { id: "mountain", name: "Mountain", level: 30, cooldown: 8, mana: 60, effect: { immune: 2 }, description: "Immune 2 Turns" },
    ],

    // RARE RACES
    dragon_kin: [
        { id: "fire_breath", name: "Fire Breath", level: 5, cooldown: 3, mana: 20, effect: { fireDamage: 0.60 }, description: "+60% Fire DMG" },
        { id: "dragon_roar", name: "Dragon Roar", level: 15, cooldown: 5, mana: 35, effect: { fear: 0.30 }, description: "Fear -30% Enemy" },
        { id: "inferno", name: "Inferno", level: 30, cooldown: 8, mana: 60, effect: { fireDamage: 3.0, aoe: true }, description: "3x Fire AoE" },
    ],
    angel: [
        { id: "holy_light", name: "Holy Light", level: 5, cooldown: 3, mana: 25, effect: { healPercent: 0.50 }, description: "Heal 50%" },
        { id: "divine_shield", name: "Divine Shield", level: 15, cooldown: 6, mana: 45, effect: { teamImmune: 1 }, description: "Team Immune 1 Turn" },
        { id: "judgment", name: "Judgment", level: 30, cooldown: 8, mana: 70, effect: { holyDamage: 2.0 }, description: "Smite 2x DMG" },
    ],
    demon: [
        { id: "hellfire", name: "Hellfire", level: 5, cooldown: 3, mana: 20, effect: { darkDamage: 0.80 }, description: "+80% Dark DMG" },
        { id: "soul_rend", name: "Soul Rend", level: 15, cooldown: 4, mana: 35, effect: { ignoreDefense: 0.50 }, description: "Ignore 50% Def" },
        { id: "apocalypse", name: "Apocalypse", level: 30, cooldown: 10, mana: 80, effect: { darkDamage: 4.0, aoe: true }, description: "Massive AoE" },
    ],
    phoenix: [
        { id: "flame_wing", name: "Flame Wing", level: 5, cooldown: 3, mana: 20, effect: { fireDamage: 0.50 }, description: "+50% Fire" },
        { id: "ash_rebirth", name: "Ash Rebirth", level: 15, cooldown: 8, mana: 50, effect: { selfRevive: 0.50 }, description: "Revive 50% HP" },
        { id: "supernova", name: "Supernova", level: 30, cooldown: 15, mana: 100, effect: { selfKill: true, aoe: true, damageMultiplier: 5.0 }, description: "Kill Self, 5x AoE" },
    ],

    // ULTRA RARE RACES
    celestial: [
        { id: "star_strike", name: "Star Strike", level: 5, cooldown: 3, mana: 25, effect: { cosmicDamage: 1.0 }, description: "+100% Cosmic" },
        { id: "meteor", name: "Meteor", level: 15, cooldown: 6, mana: 50, effect: { cosmicDamage: 2.0, aoe: true }, description: "Massive AoE" },
        { id: "big_bang", name: "Big Bang", level: 30, cooldown: 20, mana: 150, effect: { cosmicDamage: 10.0, dailyLimit: 1 }, description: "10x DMG (1x/day)" },
    ],
    void_walker: [
        { id: "warp_strike", name: "Warp Strike", level: 5, cooldown: 3, mana: 25, effect: { ignoreDefense: 1.0 }, description: "Ignore All Def" },
        { id: "reality_tear", name: "Reality Tear", level: 15, cooldown: 5, mana: 45, effect: { voidDamage: 2.0 }, description: "2x Void DMG" },
        { id: "oblivion", name: "Oblivion", level: 30, cooldown: 25, mana: 200, effect: { instantKill: true, dailyLimit: 1 }, description: "Erase (1x/day)" },
    ],
};

// ═══════════════════════════════════════════════════
// SHOP SKILLS
// ═══════════════════════════════════════════════════

const SHOP_ACTIVE_SKILLS = {
    power_strike: {
        id: "power_strike", name: "Power Strike", type: "active",
        price: 500, cooldown: 2, mana: 10,
        effect: { damageBonus: 0.30 },
        description: "+30% DMG",
    },
    defend_stance: {
        id: "defend_stance", name: "Defend Stance", type: "active",
        price: 500, cooldown: 3, mana: 15,
        effect: { defenseBonus: 0.80 },
        description: "+80% Defense 1 Turn",
    },
    first_aid: {
        id: "first_aid", name: "First Aid", type: "active",
        price: 1000, cooldown: 4, mana: 20,
        effect: { heal: 25 },
        description: "Heal 25 HP",
    },
    power_slash: {
        id: "power_slash", name: "Power Slash", type: "active",
        price: 2500, cooldown: 3, mana: 25,
        effect: { damageBonus: 0.60, ignoreDefense: 0.30 },
        description: "+60% DMG, Pierce 30% Def",
    },
    magic_shield: {
        id: "magic_shield", name: "Magic Shield", type: "active",
        price: 3500, cooldown: 5, mana: 35,
        effect: { blockHit: 1 },
        description: "Block Next Attack",
    },
    critical_strike: {
        id: "critical_strike", name: "Critical Strike", type: "active",
        price: 5000, cooldown: 4, mana: 30,
        effect: { guaranteedCrit: true, damageBonus: 0.50 },
        description: "Guaranteed Crit +50% DMG",
    },
};

const SHOP_PASSIVE_SKILLS = {
    lucky_charm: {
        id: "lucky_charm", name: "Lucky Charm", type: "passive",
        price: 2000,
        effect: { luck: 0.10 },
        description: "+10% Luck (Drop Rate)",
    },
    iron_body_skill: {
        id: "iron_body_skill", name: "Iron Body", type: "passive",
        price: 3000,
        effect: { defenseBonus: 0.15 },
        description: "+15% Defense",
    },
    swift_feet: {
        id: "swift_feet", name: "Swift Feet", type: "passive",
        price: 2500,
        effect: { fleeBonus: 0.20 },
        description: "+20% Flee Success",
    },
    treasure_hunter: {
        id: "treasure_hunter", name: "Treasure Hunter", type: "passive",
        price: 4000,
        effect: { rareDrop: 0.25 },
        description: "+25% Rare Drop",
    },
    merchant_skill: {
        id: "merchant_skill", name: "Merchant", type: "passive",
        price: 5000,
        effect: { sellPrice: 0.20 },
        description: "+20% Sell Price",
    },
};

// ═══════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════

/**
 * Get passive skills for a race at given level
 */
function getUnlockedPassives(raceId, level) {
    const passives = RACE_PASSIVES[raceId] || [];
    return passives.filter(skill => level >= skill.level);
}

/**
 * Get active skills available for a race at given level
 */
function getUnlockedActives(raceId, level) {
    const actives = RACE_ACTIVES[raceId] || [];
    return actives.filter(skill => level >= skill.level);
}

/**
 * Get skill by ID (from any source)
 */
function getSkill(skillId) {
    // Check shop skills
    if (SHOP_ACTIVE_SKILLS[skillId]) return SHOP_ACTIVE_SKILLS[skillId];
    if (SHOP_PASSIVE_SKILLS[skillId]) return SHOP_PASSIVE_SKILLS[skillId];

    // Check race skills
    for (const raceId of Object.keys(RACE_ACTIVES)) {
        const skill = RACE_ACTIVES[raceId].find(s => s.id === skillId);
        if (skill) return { ...skill, type: "active", raceId };
    }
    for (const raceId of Object.keys(RACE_PASSIVES)) {
        const skill = RACE_PASSIVES[raceId].find(s => s.id === skillId);
        if (skill) return { ...skill, type: "passive", raceId };
    }

    return null;
}

/**
 * Calculate total passive effects
 */
function calculatePassiveEffects(raceId, level, equippedPassives = []) {
    const effects = {};

    // Race passives
    const racePassives = getUnlockedPassives(raceId, level);
    for (const passive of racePassives) {
        for (const [key, value] of Object.entries(passive.effect)) {
            effects[key] = (effects[key] || 0) + value;
        }
    }

    // Shop passives
    for (const passiveId of equippedPassives) {
        const passive = SHOP_PASSIVE_SKILLS[passiveId];
        if (passive) {
            for (const [key, value] of Object.entries(passive.effect)) {
                effects[key] = (effects[key] || 0) + value;
            }
        }
    }

    return effects;
}

/**
 * Format skill info
 */
function formatSkillInfo(skill) {
    if (!skill) return "Unknown Skill";

    let info = `⚡ *${skill.name}*\n`;
    info += `┃ Type: ${skill.type === "passive" ? "Passive (Auto)" : "Active"}\n`;

    if (skill.level) info += `┃ Unlock: Level ${skill.level}\n`;
    if (skill.cooldown) info += `┃ Cooldown: ${skill.cooldown} turns\n`;
    if (skill.mana) info += `┃ Mana: ${skill.mana}\n`;
    if (skill.price) info += `┃ Price: ${skill.price}\n`;

    info += `┃ 📝 ${skill.description}`;

    return info.trim();
}

export {
    SKILL_TYPE,
    RACE_PASSIVES,
    RACE_ACTIVES,
    SHOP_ACTIVE_SKILLS,
    SHOP_PASSIVE_SKILLS,
    getUnlockedPassives,
    getUnlockedActives,
    getSkill,
    calculatePassiveEffects,
    formatSkillInfo,
};

export default {
    RACE_PASSIVES,
    RACE_ACTIVES,
    SHOP_ACTIVE_SKILLS,
    SHOP_PASSIVE_SKILLS,
    getUnlockedPassives,
    getUnlockedActives,
    getSkill,
    calculatePassiveEffects,
};
