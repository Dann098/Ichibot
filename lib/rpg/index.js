/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎮 RPG MODULE INDEX                ║
 * ╠══════════════════════════════════════════════╣
 * ║ Bot Name   : Ichibot                         ║
 * ║ Feature    : RPG Game System                 ║
 * ║ Terintegrasi dengan users.js                 ║
 * ╚══════════════════════════════════════════════╝
 */

// Database (terintegrasi dengan users.js)
export { default as rpgDB, RPGDatabase, DEFAULT_RPG_SCHEMA } from "./database.js";

// Settings (enable/disable RPG)
export {
    checkRPGEnabled,
    isRPGEnabled,
    isRPGEnabledForGroup,
    toggleRPG,
    setRPGEnabled,
    toggleMaintenance,
    getMaintenanceMessage,
    getSettings as getRPGSettings,
} from "./settings.js";
export { default as rpgSettings } from "./settings.js";

// Alias untuk kompatibilitas
export { DEFAULT_RPG_SCHEMA as DEFAULT_USER_SCHEMA } from "./database.js";

// Race system
export {
    RACES,
    rollRace,
    getRace,
    formatRaceInfo,
    formatRaceShort,
    RARITY_EMOJI,
    ELEMENT_EMOJI,
} from "./races.js";

// Combat system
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
    calculatePetAction,
    getGathererBonus,
} from "./combat.js";

// Equipment system
export {
    RARITY as EQUIPMENT_RARITY,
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
} from "./equipment.js";

// Skills system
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
} from "./skills.js";

// Mining system
export {
    ORES,
    PICKAXE_TIERS,
    rollMiningDrops,
    formatMiningDrops,
    calculateMiningExp,
} from "./mining.js";

// Fishing system
export {
    FISH,
    FISHING_ROD_TIERS,
    rollFishingDrops,
    formatFishingDrops,
    calculateFishingExp,
} from "./fishing.js";

// Pet system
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
    formatPetInfo,
} from "./pets.js";

// Evolution system
export {
    canEvolve,
    hasMaterials,
    evolvePet,
    getEvolutionChain,
    formatEvolutionInfo,
} from "./evolution.js";

// Tool tiers definition (untuk kompatibilitas)
export const TOOL_TIERS = {
    0: { name: "None", durability: 0, multiplier: 0 },
    1: { name: "Wood", durability: 50, multiplier: 1 },
    2: { name: "Stone", durability: 100, multiplier: 1.5 },
    3: { name: "Iron", durability: 200, multiplier: 2 },
    4: { name: "Gold", durability: 150, multiplier: 2.5 },
    5: { name: "Diamond", durability: 500, multiplier: 3 },
    6: { name: "Netherite", durability: 1000, multiplier: 4 },
};

// Constants
export {
    COOLDOWNS,
    RARITY,
    MINING_DROPS,
    FISHING_DROPS,
    HUNTING_DROPS,
    CHOPPING_DROPS,
    PET_TYPES,
    CRATE_REWARDS,
    SHOP_TOOLS,
    SHOP_FOOD,
    rollDrop,
    rollMultipleDrops,
    randomRange,
    formatNumber,
    formatDuration,
    pickRandom,
    generateId,
} from "./constants.js";

// User helpers
export {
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
} from "./user.js";
