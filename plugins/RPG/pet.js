/**
 * ╔══════════════════════════════════════════════╗
 * ║           🐾 PET COMMAND PLUGIN              ║
 * ╠══════════════════════════════════════════════╣
 * ║ Commands: .pet, .feed, .hatch, .evolution    ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, checkRPGEnabled, formatNumber } from "../../lib/rpg/index.js";
import {
    PETS, getPet, PET_RARITY, PET_ROLES, PET_FOODS, PET_EGGS,
    calculatePetStats, formatPetInfo, rollRandomPet, getExpNeeded, DEFAULT_PET_SCHEMA
} from "../../lib/rpg/pets.js";
import { canEvolve, hasMaterials, evolvePet, formatEvolutionInfo } from "../../lib/rpg/evolution.js";

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content } = messageInfo;

    // Cek apakah RPG aktif
    if (!await checkRPGEnabled(sock, messageInfo)) return;

    // Cek registrasi
    if (!rpgDB.hasUser(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg <nama>* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    const user = rpgDB.getUser(sender);
    const args = content.trim().split(/\s+/);
    const subCommand = args[0]?.toLowerCase();

    // Initialize pets array if not exists
    if (!user.pets) {
        rpgDB.updateUser(sender, { pets: [], activePet: null, eggs: [] });
    }

    const pets = user.pets || [];
    const activePetIndex = user.activePet;
    const eggs = user.eggs || [];

    // ═══════════════════════════════════════════════════
    // .pet - Show pet list
    // ═══════════════════════════════════════════════════
    if (!subCommand) {
        if (pets.length === 0) {
            await sock.sendMessage(
                remoteJid,
                {
                    text: `🐾 *PET COLLECTION*\n\n❌ Kamu belum punya pet!\n\n*Cara mendapatkan pet:*\n• Beli telur di *.store pet*\n• Jinakkan hewan liar saat *.adventure*\n\n_Ketik .pet help untuk bantuan_`
                },
                { quoted: message }
            );
            return;
        }

        let petList = `🐾 *PET COLLECTION* (${pets.length})\n\n`;

        pets.forEach((petData, index) => {
            const pet = getPet(petData.id);
            if (!pet) return;

            const rarity = PET_RARITY[pet.rarity];
            const isActive = activePetIndex === index;
            const status = isActive ? "✅ ACTIVE" : "";

            petList += `${index + 1}. ${pet.emoji} *${petData.nickname || pet.name}* ${rarity.emoji}\n`;
            petList += `   Lv.${petData.level} | 💕${petData.loyalty}% | 🍖${petData.hunger}% ${status}\n`;
        });

        if (eggs.length > 0) {
            petList += `\n🥚 *Telur:* ${eggs.length} telur\n`;
        }

        petList += `\n_Ketik .pet info <nomor> untuk detail_`;

        await sock.sendMessage(remoteJid, { text: petList }, { quoted: message });
        return;
    }

    // ═══════════════════════════════════════════════════
    // .pet help
    // ═══════════════════════════════════════════════════
    if (subCommand === "help") {
        const helpText = `
🐾 *PET COMMANDS*

📋 *List & Info:*
.pet - Lihat daftar pet
.pet info <no> - Detail status pet
.pet equip <no> - Bawa pet (active)
.pet unequip - Simpan pet

🍖 *Perawatan:*
.feed <item> - Beri makan pet aktif
.feed list - Lihat makanan tersedia

🥚 *Telur:*
.hatch - Tetaskan telur
.hatch <no> - Tetaskan telur tertentu

🔄 *Evolution:*
.evolution - Cek syarat evolusi
.evolution confirm - Evolusi pet aktif

📤 *Lainnya:*
.pet rename <nama> - Ganti nama pet
.pet release <no> - Lepas pet
`.trim();

        await sock.sendMessage(remoteJid, { text: helpText }, { quoted: message });
        return;
    }

    // ═══════════════════════════════════════════════════
    // .pet info <number>
    // ═══════════════════════════════════════════════════
    if (subCommand === "info") {
        const petNumber = parseInt(args[1]) - 1;

        if (isNaN(petNumber) || petNumber < 0 || petNumber >= pets.length) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Nomor pet tidak valid!\n\nKetik *.pet* untuk melihat daftar pet.` },
                { quoted: message }
            );
            return;
        }

        const petData = pets[petNumber];
        const pet = getPet(petData.id);
        if (!pet) {
            await sock.sendMessage(remoteJid, { text: "❌ Data pet rusak!" }, { quoted: message });
            return;
        }

        const stats = calculatePetStats(pet, petData.level);
        const rarity = PET_RARITY[pet.rarity];
        const role = PET_ROLES[pet.role];
        const expNeeded = getExpNeeded(petData.level);
        const isActive = activePetIndex === petNumber;

        let infoText = `
${pet.emoji} *${petData.nickname || pet.name}* ${isActive ? "✅" : ""}
${rarity.emoji} ${rarity.name} | ${role.emoji} ${role.name}

📊 *Stats (Lv.${petData.level})*
❤️ HP: ${petData.hp || stats.hp}/${stats.hp}
⚔️ ATK: ${stats.atk}
🛡️ DEF: ${stats.def}
📈 EXP: ${petData.exp}/${expNeeded}

💕 Loyalty: ${petData.loyalty}%
🍖 Hunger: ${petData.hunger}%

⚡ *Skill:* ${pet.skill.name}
🎯 Type: ${pet.skill.type}
💥 Power: ${pet.skill.power || "-"}

${formatEvolutionInfo(pet)}
`.trim();

        await sock.sendMessage(remoteJid, { text: infoText }, { quoted: message });
        return;
    }

    // ═══════════════════════════════════════════════════
    // .pet equip <number>
    // ═══════════════════════════════════════════════════
    if (subCommand === "equip") {
        const petNumber = parseInt(args[1]) - 1;

        if (isNaN(petNumber) || petNumber < 0 || petNumber >= pets.length) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Nomor pet tidak valid!` },
                { quoted: message }
            );
            return;
        }

        const petData = pets[petNumber];
        const pet = getPet(petData.id);

        // Update active pet
        rpgDB.updateUser(sender, { activePet: petNumber });
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ ${pet.emoji} *${petData.nickname || pet.name}* sekarang menemanimu!` },
            { quoted: message }
        );
        return;
    }

    // ═══════════════════════════════════════════════════
    // .pet unequip
    // ═══════════════════════════════════════════════════
    if (subCommand === "unequip") {
        if (activePetIndex === null || activePetIndex === undefined) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Tidak ada pet yang aktif!` },
                { quoted: message }
            );
            return;
        }

        const petData = pets[activePetIndex];
        const pet = getPet(petData.id);

        rpgDB.updateUser(sender, { activePet: null });
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ ${pet.emoji} *${petData.nickname || pet.name}* disimpan.` },
            { quoted: message }
        );
        return;
    }

    // ═══════════════════════════════════════════════════
    // .pet rename <name>
    // ═══════════════════════════════════════════════════
    if (subCommand === "rename") {
        if (activePetIndex === null || activePetIndex === undefined) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Equip pet terlebih dahulu!` },
                { quoted: message }
            );
            return;
        }

        const newName = args.slice(1).join(" ").trim();
        if (!newName || newName.length < 2 || newName.length > 20) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Nama harus 2-20 karakter!` },
                { quoted: message }
            );
            return;
        }

        pets[activePetIndex].nickname = newName;
        rpgDB.updateUser(sender, { pets });
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Nama pet diubah menjadi *${newName}*!` },
            { quoted: message }
        );
        return;
    }

    // ═══════════════════════════════════════════════════
    // .pet release <number>
    // ═══════════════════════════════════════════════════
    if (subCommand === "release") {
        const petNumber = parseInt(args[1]) - 1;

        if (isNaN(petNumber) || petNumber < 0 || petNumber >= pets.length) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Nomor pet tidak valid!` },
                { quoted: message }
            );
            return;
        }

        const petData = pets[petNumber];
        const pet = getPet(petData.id);

        // Remove pet
        pets.splice(petNumber, 1);

        // Reset active pet if needed
        let newActivePet = activePetIndex;
        if (activePetIndex === petNumber) {
            newActivePet = null;
        } else if (activePetIndex > petNumber) {
            newActivePet = activePetIndex - 1;
        }

        rpgDB.updateUser(sender, { pets, activePet: newActivePet });

        // Give some essence back
        const essenceReward = Math.floor(petData.level * 5);
        rpgDB.incrementField(sender, "materials.magic_essence", essenceReward);

        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `👋 ${pet.emoji} *${petData.nickname || pet.name}* dilepas ke alam liar.\n\n✨ Kamu mendapat *${essenceReward}* Magic Essence.` },
            { quoted: message }
        );
        return;
    }

    await sock.sendMessage(
        remoteJid,
        { text: `❌ Subcommand tidak dikenal!\n\nKetik *.pet help* untuk bantuan.` },
        { quoted: message }
    );
}

// ═══════════════════════════════════════════════════
// FEED COMMAND
// ═══════════════════════════════════════════════════

async function handleFeed(sock, messageInfo) {
    const { remoteJid, message, sender, content } = messageInfo;

    if (!await checkRPGEnabled(sock, messageInfo)) return;
    if (!rpgDB.hasUser(sender)) {
        await sock.sendMessage(remoteJid, { text: "⚠️ Belum terdaftar!" }, { quoted: message });
        return;
    }

    const user = rpgDB.getUser(sender);
    const args = content.trim().split(/\s+/);
    const foodId = args[0]?.toLowerCase();

    const pets = user.pets || [];
    const activePetIndex = user.activePet;

    // Show food list
    if (!foodId || foodId === "list") {
        let foodList = `🍖 *PET FOOD LIST*\n\n`;

        for (const [id, food] of Object.entries(PET_FOODS)) {
            const owned = user.food?.[id] || 0;
            foodList += `${food.emoji} *${food.name}*\n`;
            foodList += `   🍖+${food.hunger}% | 💕+${food.loyalty}%\n`;
            foodList += `   📦 Owned: ${owned}\n\n`;
        }

        foodList += `_Ketik .feed <food_id> untuk memberi makan_`;

        await sock.sendMessage(remoteJid, { text: foodList }, { quoted: message });
        return;
    }

    // Check active pet
    if (activePetIndex === null || activePetIndex === undefined) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Tidak ada pet aktif!\n\nKetik *.pet equip <nomor>* dulu.` },
            { quoted: message }
        );
        return;
    }

    // Check food exists
    const food = PET_FOODS[foodId];
    if (!food) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Makanan tidak ditemukan!\n\nKetik *.feed list* untuk melihat daftar.` },
            { quoted: message }
        );
        return;
    }

    // Check if user has the food
    const ownedFood = user.food?.[foodId] || 0;
    if (ownedFood <= 0) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Kamu tidak punya ${food.name}!` },
            { quoted: message }
        );
        return;
    }

    // Feed the pet
    const petData = pets[activePetIndex];
    const pet = getPet(petData.id);

    const oldHunger = petData.hunger;
    const oldLoyalty = petData.loyalty;

    petData.hunger = Math.min(100, petData.hunger + food.hunger);
    petData.loyalty = Math.min(100, petData.loyalty + food.loyalty);

    // Update user data
    rpgDB.updateUser(sender, {
        pets,
        food: { ...user.food, [foodId]: ownedFood - 1 }
    });
    await rpgDB.save();

    await sock.sendMessage(
        remoteJid,
        {
            text: `${food.emoji} Kamu memberi *${food.name}* kepada ${pet.emoji} *${petData.nickname || pet.name}*!\n\n🍖 Hunger: ${oldHunger}% → ${petData.hunger}%\n💕 Loyalty: ${oldLoyalty}% → ${petData.loyalty}%`
        },
        { quoted: message }
    );
}

// ═══════════════════════════════════════════════════
// HATCH COMMAND
// ═══════════════════════════════════════════════════

async function handleHatch(sock, messageInfo) {
    const { remoteJid, message, sender, content } = messageInfo;

    if (!await checkRPGEnabled(sock, messageInfo)) return;
    if (!rpgDB.hasUser(sender)) {
        await sock.sendMessage(remoteJid, { text: "⚠️ Belum terdaftar!" }, { quoted: message });
        return;
    }

    const user = rpgDB.getUser(sender);
    const eggs = user.eggs || [];
    const pets = user.pets || [];

    if (eggs.length === 0) {
        await sock.sendMessage(
            remoteJid,
            { text: `🥚 Kamu tidak punya telur!\n\nBeli di *.store pet*` },
            { quoted: message }
        );
        return;
    }

    const args = content.trim().split(/\s+/);
    const eggIndex = parseInt(args[0]) - 1 || 0;

    if (eggIndex < 0 || eggIndex >= eggs.length) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Nomor telur tidak valid!` },
            { quoted: message }
        );
        return;
    }

    const eggData = eggs[eggIndex];
    const eggDef = PET_EGGS[eggData.type];

    // Check if ready to hatch
    const now = Date.now();
    if (eggData.hatchTime > now) {
        const remaining = Math.ceil((eggData.hatchTime - now) / 60000);
        await sock.sendMessage(
            remoteJid,
            { text: `🥚 Telur belum siap!\n\n⏰ Sisa waktu: ${remaining} menit\n\n_Gunakan Incubator untuk menetaskan langsung._` },
            { quoted: message }
        );
        return;
    }

    // Hatch the egg!
    const newPet = rollRandomPet(eggDef.rarityPool);
    const stats = calculatePetStats(newPet, 1);

    const newPetData = {
        ...DEFAULT_PET_SCHEMA,
        id: newPet.id,
        nickname: null,
        level: 1,
        exp: 0,
        loyalty: 100,
        hunger: 100,
        hp: stats.hp,
        isActive: false,
        obtainedAt: new Date().toISOString(),
    };

    // Remove egg, add pet
    eggs.splice(eggIndex, 1);
    pets.push(newPetData);

    rpgDB.updateUser(sender, { eggs, pets });
    await rpgDB.save();

    const rarity = PET_RARITY[newPet.rarity];

    await sock.sendMessage(
        remoteJid,
        {
            text: `🥚 *TELUR MENETAS!*\n\n${newPet.emoji} Kamu mendapat *${newPet.name}*!\n${rarity.emoji} Rarity: ${rarity.name}\n\n_Ketik .pet untuk melihat pet baru kamu!_`
        },
        { quoted: message }
    );
}

// ═══════════════════════════════════════════════════
// EVOLUTION COMMAND
// ═══════════════════════════════════════════════════

async function handleEvolution(sock, messageInfo) {
    const { remoteJid, message, sender, content } = messageInfo;

    if (!await checkRPGEnabled(sock, messageInfo)) return;
    if (!rpgDB.hasUser(sender)) {
        await sock.sendMessage(remoteJid, { text: "⚠️ Belum terdaftar!" }, { quoted: message });
        return;
    }

    const user = rpgDB.getUser(sender);
    const pets = user.pets || [];
    const activePetIndex = user.activePet;
    const materials = user.materials || {};

    if (activePetIndex === null || activePetIndex === undefined) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Tidak ada pet aktif!\n\nKetik *.pet equip <nomor>* dulu.` },
            { quoted: message }
        );
        return;
    }

    const petData = pets[activePetIndex];
    const pet = getPet(petData.id);

    const args = content.trim().split(/\s+/);
    const subCmd = args[0]?.toLowerCase();

    // Check evolution requirements
    const evoCheck = canEvolve(petData);

    if (subCmd !== "confirm") {
        // Show evolution info
        let evoText = `🔄 *EVOLUTION CHECK*\n\n`;
        evoText += `${pet.emoji} *${petData.nickname || pet.name}* Lv.${petData.level}\n\n`;

        if (!evoCheck.canEvolve) {
            evoText += `❌ ${evoCheck.reason}\n`;
        } else {
            const targetPet = getPet(pet.evolution.targetId);
            const rarity = PET_RARITY[targetPet.rarity];
            const hasMats = hasMaterials(materials, pet.evolution);

            evoText += `✅ Dapat evolusi!\n\n`;
            evoText += `➡️ ${targetPet.emoji} *${targetPet.name}* ${rarity.emoji}\n\n`;
            evoText += `📋 *Syarat:*\n`;
            evoText += `📊 Level: ${petData.level}/${pet.evolution.level} ✅\n`;
            evoText += `🧪 ${pet.evolution.material}: ${materials[pet.evolution.material] || 0}/${pet.evolution.materialQty} ${hasMats ? "✅" : "❌"}\n\n`;

            if (hasMats) {
                evoText += `_Ketik .evolution confirm untuk evolusi!_`;
            } else {
                evoText += `_Kumpulkan material yang dibutuhkan!_`;
            }
        }

        await sock.sendMessage(remoteJid, { text: evoText }, { quoted: message });
        return;
    }

    // Confirm evolution
    if (!evoCheck.canEvolve) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ ${evoCheck.reason}` },
            { quoted: message }
        );
        return;
    }

    if (!hasMaterials(materials, pet.evolution)) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Material tidak cukup!` },
            { quoted: message }
        );
        return;
    }

    // Do evolution
    const result = evolvePet(petData);
    if (!result.success) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ ${result.message}` },
            { quoted: message }
        );
        return;
    }

    // Deduct materials
    materials[pet.evolution.material] -= pet.evolution.materialQty;
    pets[activePetIndex] = result.newPetData;

    rpgDB.updateUser(sender, { pets, materials });
    await rpgDB.save();

    const newPet = getPet(result.newPetId);
    const rarity = PET_RARITY[newPet.rarity];

    await sock.sendMessage(
        remoteJid,
        {
            text: `🔄 *EVOLUTION SUCCESS!*\n\n${pet.emoji} ${pet.name}\n⬇️\n${newPet.emoji} *${newPet.name}* ${rarity.emoji}\n\n_Selamat! Pet kamu telah berevolusi!_`
        },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["pet", "pets"],
    OnlyPremium: false,
    OnlyOwner: false,
};

export const feedHandler = {
    handle: handleFeed,
    Commands: ["feed"],
    OnlyPremium: false,
    OnlyOwner: false,
};

export const hatchHandler = {
    handle: handleHatch,
    Commands: ["hatch"],
    OnlyPremium: false,
    OnlyOwner: false,
};

export const evolutionHandler = {
    handle: handleEvolution,
    Commands: ["evolution", "evolve"],
    OnlyPremium: false,
    OnlyOwner: false,
};
