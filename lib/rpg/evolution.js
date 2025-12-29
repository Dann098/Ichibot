/**
 * ╔══════════════════════════════════════════════╗
 * ║           🔄 PET EVOLUTION SYSTEM            ║
 * ╠══════════════════════════════════════════════╣
 * ║ Logic for evolving pets                      ║
 * ╚══════════════════════════════════════════════╝
 */

import { PETS, getPet, calculatePetStats, PET_RARITY } from "./pets.js";

/**
 * Check if a pet can evolve
 * @param {Object} petData - User's pet data
 * @returns {Object} { canEvolve: boolean, reason: string, evolution: object }
 */
function canEvolve(petData) {
    const pet = getPet(petData.id);
    if (!pet) {
        return { canEvolve: false, reason: "Pet tidak ditemukan" };
    }

    if (!pet.evolution) {
        return { canEvolve: false, reason: "Pet ini tidak bisa evolusi" };
    }

    if (petData.level < pet.evolution.level) {
        return {
            canEvolve: false,
            reason: `Level belum cukup (${petData.level}/${pet.evolution.level})`
        };
    }

    return {
        canEvolve: true,
        reason: "Dapat evolusi!",
        evolution: pet.evolution,
    };
}

/**
 * Check if user has required materials for evolution
 * @param {Object} userMaterials - User's materials object
 * @param {Object} evolution - Evolution requirements
 * @returns {boolean}
 */
function hasMaterials(userMaterials, evolution) {
    const required = evolution.material;
    const qty = evolution.materialQty || 1;

    return (userMaterials[required] || 0) >= qty;
}

/**
 * Evolve a pet
 * @param {Object} petData - User's pet data
 * @returns {Object} { success: boolean, newPetId: string, message: string }
 */
function evolvePet(petData) {
    const pet = getPet(petData.id);
    if (!pet || !pet.evolution) {
        return { success: false, newPetId: null, message: "Tidak dapat evolusi" };
    }

    const targetPet = getPet(pet.evolution.targetId);
    if (!targetPet) {
        return { success: false, newPetId: null, message: "Target evolusi tidak ditemukan" };
    }

    // Reset some stats, keep level
    const evolvedData = {
        ...petData,
        id: targetPet.id,
        // Keep nickname if set, otherwise use new name
        nickname: petData.nickname || targetPet.name,
        // Keep level and exp
        level: petData.level,
        exp: petData.exp,
        // Restore loyalty and hunger
        loyalty: Math.min(100, petData.loyalty + 20),
        hunger: 100,
        // Recalculate HP
        hp: calculatePetStats(targetPet, petData.level).hp,
    };

    return {
        success: true,
        newPetId: targetPet.id,
        newPetData: evolvedData,
        message: `${pet.name} berevolusi menjadi ${targetPet.name}!`
    };
}

/**
 * Get evolution chain for a pet
 * @param {string} petId - Starting pet ID
 * @returns {Array} Array of pet IDs in evolution chain
 */
function getEvolutionChain(petId) {
    const chain = [petId];
    let currentPet = getPet(petId);

    while (currentPet && currentPet.evolution) {
        const nextId = currentPet.evolution.targetId;
        if (chain.includes(nextId)) break; // Prevent infinite loop
        chain.push(nextId);
        currentPet = getPet(nextId);
    }

    return chain;
}

/**
 * Format evolution info for display
 * @param {Object} pet - Pet definition
 * @returns {string}
 */
function formatEvolutionInfo(pet) {
    if (!pet.evolution) {
        return "❌ Tidak dapat evolusi (Final Form)";
    }

    const targetPet = getPet(pet.evolution.targetId);
    if (!targetPet) {
        return "❌ Data evolusi tidak valid";
    }

    const rarity = PET_RARITY[targetPet.rarity];

    return `
🔄 *EVOLUTION*
➡️ ${targetPet.emoji} *${targetPet.name}* ${rarity.emoji}

📋 *Syarat:*
📊 Level: ${pet.evolution.level}
🧪 Material: ${pet.evolution.material} x${pet.evolution.materialQty}
`.trim();
}

export {
    canEvolve,
    hasMaterials,
    evolvePet,
    getEvolutionChain,
    formatEvolutionInfo,
};

export default {
    canEvolve,
    hasMaterials,
    evolvePet,
    getEvolutionChain,
    formatEvolutionInfo,
};
