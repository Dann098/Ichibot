/**
 * ╔══════════════════════════════════════════════════╗
 * ║           📦 CRATE OPENING SYSTEM                ║
 * ╠══════════════════════════════════════════════════╣
 * ║ Command    : .crate, .open                       ║
 * ║ Open crates for random rewards!                  ║
 * ╚══════════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, checkRPGEnabled, pickRandom, randomRange } from "../../lib/rpg/index.js";

// Crate definitions with detailed rewards
const CRATES = {
    common_crate: {
        name: "Common Crate",
        emoji: "⚪📦",
        animation: ["📦", "📦✨", "📦💫", "🎁"],
        rewards: {
            money: { min: 100, max: 500, weight: 30 },
            exp: { min: 25, max: 100, weight: 25 },
            materials: {
                weight: 25,
                pool: [
                    { id: "stone", amount: [5, 15], chance: 35 },
                    { id: "wood", amount: [5, 15], chance: 30 },
                    { id: "coal", amount: [3, 10], chance: 20 },
                    { id: "iron", amount: [1, 5], chance: 10 },
                    { id: "gold", amount: [1, 2], chance: 5 },
                ]
            },
            food: {
                weight: 15,
                pool: [
                    { id: "bread", amount: [2, 5], chance: 40 },
                    { id: "apple", amount: [2, 5], chance: 35 },
                    { id: "cooked_meat", amount: [1, 3], chance: 20 },
                    { id: "potion_health", amount: [1, 1], chance: 5 },
                ]
            },
            special: {
                weight: 5,
                pool: [
                    { type: "pet_egg", id: "basic_egg", chance: 80, name: "🥚 Basic Pet Egg" },
                    { type: "crate", id: "rare_crate", chance: 20, name: "🟢📦 Rare Crate" },
                ]
            }
        }
    },

    rare_crate: {
        name: "Rare Crate",
        emoji: "🟢📦",
        animation: ["📦", "📦✨", "🟢✨", "🟢🎁"],
        rewards: {
            money: { min: 500, max: 2000, weight: 25 },
            exp: { min: 100, max: 300, weight: 20 },
            materials: {
                weight: 25,
                pool: [
                    { id: "iron", amount: [5, 15], chance: 30 },
                    { id: "gold", amount: [3, 8], chance: 25 },
                    { id: "coal", amount: [10, 25], chance: 20 },
                    { id: "diamond", amount: [1, 3], chance: 15 },
                    { id: "emerald", amount: [1, 2], chance: 10 },
                ]
            },
            food: {
                weight: 15,
                pool: [
                    { id: "cooked_meat", amount: [3, 8], chance: 35 },
                    { id: "potion_health", amount: [2, 4], chance: 30 },
                    { id: "potion_energy", amount: [2, 4], chance: 25 },
                    { id: "golden_apple", amount: [1, 1], chance: 10 },
                ]
            },
            equipment: {
                weight: 10,
                pool: [
                    { id: "iron_sword", slot: "weapon", chance: 30, name: "🗡️ Iron Sword" },
                    { id: "iron_armor", slot: "armor", chance: 30, name: "🛡️ Iron Armor" },
                    { id: "iron_boots", slot: "boots", chance: 20, name: "👢 Iron Boots" },
                    { id: "steel_sword", slot: "weapon", chance: 15, name: "🗡️ Steel Sword" },
                    { id: "steel_plate", slot: "armor", chance: 5, name: "🛡️ Steel Plate" },
                ]
            },
            special: {
                weight: 5,
                pool: [
                    { type: "pet_egg", id: "basic_egg", chance: 50, name: "🥚 Basic Pet Egg" },
                    { type: "pet_egg", id: "rare_egg", chance: 30, name: "🥚 Rare Pet Egg" },
                    { type: "crate", id: "epic_crate", chance: 20, name: "🟣📦 Epic Crate" },
                ]
            }
        }
    },

    epic_crate: {
        name: "Epic Crate",
        emoji: "🟣📦",
        animation: ["📦", "🟣✨", "🟣💫", "🟣🎁✨"],
        rewards: {
            money: { min: 2000, max: 8000, weight: 20 },
            exp: { min: 300, max: 800, weight: 15 },
            materials: {
                weight: 20,
                pool: [
                    { id: "gold", amount: [10, 25], chance: 25 },
                    { id: "diamond", amount: [3, 8], chance: 30 },
                    { id: "emerald", amount: [2, 5], chance: 25 },
                    { id: "magic_essence", amount: [2, 5], chance: 15 },
                    { id: "dragon_scale", amount: [1, 2], chance: 5 },
                ]
            },
            food: {
                weight: 10,
                pool: [
                    { id: "golden_apple", amount: [2, 4], chance: 40 },
                    { id: "potion_health", amount: [5, 10], chance: 35 },
                    { id: "potion_energy", amount: [5, 10], chance: 25 },
                ]
            },
            equipment: {
                weight: 20,
                pool: [
                    { id: "steel_sword", slot: "weapon", chance: 25, name: "🗡️ Steel Sword" },
                    { id: "steel_plate", slot: "armor", chance: 25, name: "🛡️ Steel Plate" },
                    { id: "magic_blade", slot: "weapon", chance: 20, name: "🗡️ Magic Blade" },
                    { id: "swift_boots", slot: "boots", chance: 15, name: "👢 Swift Boots" },
                    { id: "dragon_armor", slot: "armor", chance: 10, name: "🛡️ Dragon Armor" },
                    { id: "dragon_slayer", slot: "weapon", chance: 5, name: "🗡️ Dragon Slayer" },
                ]
            },
            special: {
                weight: 15,
                pool: [
                    { type: "pet_egg", id: "rare_egg", chance: 50, name: "🥚 Rare Pet Egg" },
                    { type: "pet_food", id: "magic_bean", amount: 3, chance: 25, name: "🫘 Magic Bean x3" },
                    { type: "crate", id: "legendary_crate", chance: 15, name: "🟡📦 Legendary Crate" },
                    { type: "skill_book", id: "power_slash", chance: 10, name: "📕 Skill: Power Slash" },
                ]
            }
        }
    },

    legendary_crate: {
        name: "Legendary Crate",
        emoji: "🟡📦",
        animation: ["📦", "🟡✨", "🟡💫🌟", "🟡🎁✨🌟"],
        rewards: {
            money: { min: 8000, max: 25000, weight: 15 },
            exp: { min: 800, max: 2000, weight: 10 },
            materials: {
                weight: 15,
                pool: [
                    { id: "diamond", amount: [10, 20], chance: 25 },
                    { id: "emerald", amount: [8, 15], chance: 25 },
                    { id: "dragon_scale", amount: [3, 8], chance: 25 },
                    { id: "legendary_core", amount: [1, 2], chance: 15 },
                    { id: "void_essence", amount: [2, 5], chance: 10 },
                ]
            },
            equipment: {
                weight: 25,
                pool: [
                    { id: "dragon_slayer", slot: "weapon", chance: 30, name: "🗡️ Dragon Slayer" },
                    { id: "dragon_armor", slot: "armor", chance: 25, name: "🛡️ Dragon Armor" },
                    { id: "dragon_boots", slot: "boots", chance: 20, name: "👢 Dragon Boots" },
                    { id: "excalibur", slot: "weapon", chance: 15, name: "⚔️ Excalibur" },
                    { id: "celestial_robe", slot: "armor", chance: 10, name: "✨ Celestial Robe" },
                ]
            },
            special: {
                weight: 35,
                pool: [
                    { type: "pet_egg", id: "legendary_egg", chance: 40, name: "🥚 Legendary Pet Egg" },
                    { type: "pet_food", id: "golden_apple_pet", amount: 2, chance: 20, name: "🍎 Golden Apple x2" },
                    { type: "crate", id: "mythic_crate", chance: 15, name: "🔴📦 Mythic Crate" },
                    { type: "incubator", amount: 1, chance: 15, name: "🔥 Incubator" },
                    { type: "race_change", chance: 10, name: "🎲 Race Change Ticket" },
                ]
            }
        }
    },

    mythic_crate: {
        name: "Mythic Crate",
        emoji: "🔴📦",
        animation: ["📦", "🔴✨", "🔴💫🌟✨", "🔴🎁💫🌟✨"],
        rewards: {
            money: { min: 25000, max: 100000, weight: 10 },
            exp: { min: 2000, max: 5000, weight: 10 },
            materials: {
                weight: 10,
                pool: [
                    { id: "legendary_core", amount: [3, 8], chance: 30 },
                    { id: "void_essence", amount: [5, 15], chance: 30 },
                    { id: "dragon_scale", amount: [10, 25], chance: 25 },
                    { id: "adamantine", amount: [3, 8], chance: 15 },
                ]
            },
            equipment: {
                weight: 25,
                pool: [
                    { id: "excalibur", slot: "weapon", chance: 35, name: "⚔️ Excalibur" },
                    { id: "celestial_robe", slot: "armor", chance: 25, name: "✨ Celestial Robe" },
                    { id: "void_blade", slot: "weapon", chance: 20, name: "🕳️ Void Blade" },
                    { id: "godly_armor", slot: "armor", chance: 15, name: "👼 Godly Armor" },
                    { id: "hermes_boots", slot: "boots", chance: 5, name: "⚡ Hermes Boots" },
                ]
            },
            special: {
                weight: 45,
                pool: [
                    { type: "pet_egg", id: "legendary_egg", chance: 35, name: "🥚 Legendary Pet Egg" },
                    { type: "guaranteed_mythical_pet", chance: 10, name: "🐲 Guaranteed Mythical Pet!" },
                    { type: "race_change", chance: 20, name: "🎲 Race Change Ticket" },
                    { type: "stat_boost", stat: "all", amount: 5, chance: 15, name: "⬆️ +5 All Stats (Permanent)" },
                    { type: "jackpot", chance: 20, name: "💰 JACKPOT! 100,000+ Gold" },
                ]
            }
        }
    }
};

// Roll reward category based on weights
function rollCategory(crate) {
    const rewards = crate.rewards;
    const totalWeight = Object.values(rewards).reduce((sum, r) => sum + (r.weight || 0), 0);

    let roll = Math.random() * totalWeight;

    for (const [category, data] of Object.entries(rewards)) {
        if (data.weight) {
            if (roll < data.weight) {
                return category;
            }
            roll -= data.weight;
        }
    }

    return "money"; // fallback
}

// Roll item from pool
function rollFromPool(pool) {
    const totalChance = pool.reduce((sum, item) => sum + item.chance, 0);
    let roll = Math.random() * totalChance;

    for (const item of pool) {
        if (roll < item.chance) {
            return item;
        }
        roll -= item.chance;
    }

    return pool[0]; // fallback
}

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content } = messageInfo;

    // Check RPG enabled
    if (!await checkRPGEnabled(sock, messageInfo)) return;

    // Check registration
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
    const crateId = args[0]?.toLowerCase();
    const quantity = Math.min(parseInt(args[1]) || 1, 10); // Max 10 at once

    // Show crate inventory if no args
    if (!crateId || crateId === "list") {
        const crates = user.crates || {};
        let hasCrates = false;
        let crateList = "📦 *CRATE INVENTORY*\n\n";

        for (const [id, crate] of Object.entries(CRATES)) {
            const owned = crates[id] || 0;
            crateList += `${crate.emoji} *${crate.name}*: ${owned}\n`;
            if (owned > 0) hasCrates = true;
        }

        if (!hasCrates) {
            crateList += "\n❌ Kamu tidak punya crate!\n";
            crateList += "_Dapatkan dari Daily, Weekly, Monthly, atau Adventure._";
        } else {
            crateList += "\n_Ketik .crate <crate_id> untuk membuka_\n";
            crateList += "_Contoh: .crate common_crate_\n";
            crateList += "_Atau: .crate rare_crate 5 (buka 5x)_";
        }

        await sock.sendMessage(remoteJid, { text: crateList }, { quoted: message });
        return;
    }

    // Check if crate exists
    const crate = CRATES[crateId];
    if (!crate) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Crate tidak ditemukan!\n\nKetik *.crate list* untuk melihat daftar.` },
            { quoted: message }
        );
        return;
    }

    // Check if user has the crate
    const owned = user.crates?.[crateId] || 0;
    if (owned < quantity) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Kamu tidak punya cukup ${crate.name}!\n\nDimiliki: ${owned}` },
            { quoted: message }
        );
        return;
    }

    // Open crates!
    let totalMoney = 0;
    let totalExp = 0;
    const allRewards = [];

    for (let i = 0; i < quantity; i++) {
        const category = rollCategory(crate);
        const rewardData = crate.rewards[category];

        switch (category) {
            case "money": {
                const amount = randomRange(rewardData.min, rewardData.max);
                totalMoney += amount;
                break;
            }

            case "exp": {
                const amount = randomRange(rewardData.min, rewardData.max);
                totalExp += amount;
                break;
            }

            case "materials": {
                const item = rollFromPool(rewardData.pool);
                const amount = randomRange(item.amount[0], item.amount[1]);
                rpgDB.incrementField(sender, `materials.${item.id}`, amount);
                allRewards.push(`🪨 ${item.id} x${amount}`);
                break;
            }

            case "food": {
                const item = rollFromPool(rewardData.pool);
                const amount = randomRange(item.amount[0], item.amount[1]);
                rpgDB.incrementField(sender, `food.${item.id}`, amount);
                allRewards.push(`🍖 ${item.id} x${amount}`);
                break;
            }

            case "equipment": {
                const item = rollFromPool(rewardData.pool);
                const invType = item.slot === "weapon" ? "weapons" :
                    item.slot === "armor" ? "armor" :
                        item.slot === "boots" ? "boots" : "helmets";
                const currentInv = user.inventory?.[invType] || [];
                currentInv.push(item.id);
                rpgDB.setField(sender, `inventory.${invType}`, currentInv);
                allRewards.push(`⚔️ ${item.name}`);
                break;
            }

            case "special": {
                const item = rollFromPool(rewardData.pool);

                switch (item.type) {
                    case "pet_egg":
                        const eggs = user.eggs || [];
                        eggs.push({
                            type: item.id,
                            hatchTime: Date.now() + (item.id === "legendary_egg" ? 14400000 :
                                item.id === "rare_egg" ? 7200000 : 3600000),
                            purchasedAt: new Date().toISOString(),
                        });
                        rpgDB.updateUser(sender, { eggs });
                        allRewards.push(`🥚 ${item.name}`);
                        break;

                    case "pet_food":
                        rpgDB.incrementField(sender, `food.${item.id}`, item.amount);
                        allRewards.push(item.name);
                        break;

                    case "crate":
                        rpgDB.incrementField(sender, `crates.${item.id}`, 1);
                        allRewards.push(item.name);
                        break;

                    case "incubator":
                        // Instantly hatch first egg if available
                        const userEggs = user.eggs || [];
                        if (userEggs.length > 0) {
                            userEggs[0].hatchTime = 0;
                            rpgDB.updateUser(sender, { eggs: userEggs });
                        }
                        allRewards.push(`🔥 ${item.name}`);
                        break;

                    case "race_change":
                        rpgDB.incrementField(sender, "items.race_change_ticket", 1);
                        allRewards.push(`🎲 ${item.name}`);
                        break;

                    case "stat_boost":
                        rpgDB.incrementField(sender, "strength", item.amount);
                        rpgDB.incrementField(sender, "defense", item.amount);
                        rpgDB.incrementField(sender, "speed", item.amount);
                        rpgDB.incrementField(sender, "luck", item.amount);
                        allRewards.push(`⬆️ ${item.name}`);
                        break;

                    case "jackpot":
                        totalMoney += randomRange(100000, 250000);
                        allRewards.push(`💰 JACKPOT!!!`);
                        break;

                    case "guaranteed_mythical_pet":
                        // Add Fenrir or Bahamut directly
                        const mythicalPets = ["fenrir", "bahamut"];
                        const pets = user.pets || [];
                        pets.push({
                            id: mythicalPets[Math.floor(Math.random() * mythicalPets.length)],
                            nickname: null,
                            level: 1,
                            exp: 0,
                            loyalty: 100,
                            hunger: 100,
                            hp: 300,
                            isActive: false,
                            obtainedAt: new Date().toISOString(),
                        });
                        rpgDB.updateUser(sender, { pets });
                        allRewards.push(`🐲 MYTHICAL PET!!!`);
                        break;

                    default:
                        allRewards.push(item.name || "Mystery Item");
                }
                break;
            }
        }
    }

    // Apply money and exp
    if (totalMoney > 0) {
        rpgDB.incrementField(sender, "money", totalMoney);
    }
    if (totalExp > 0) {
        rpgDB.addExp(sender, totalExp);
    }

    // Deduct crate
    rpgDB.decrementField(sender, `crates.${crateId}`, quantity);

    await rpgDB.save();

    // Build response
    const animation = crate.animation[crate.animation.length - 1];
    let response = `${animation} *${crate.name.toUpperCase()} OPENED!* ${quantity > 1 ? `x${quantity}` : ""}\n\n`;

    response += `🎁 *REWARDS:*\n`;

    if (totalMoney > 0) {
        response += `💰 Money: +${formatNumber(totalMoney)}\n`;
    }
    if (totalExp > 0) {
        response += `📈 EXP: +${formatNumber(totalExp)}\n`;
    }

    if (allRewards.length > 0) {
        // Group similar rewards
        const grouped = {};
        for (const r of allRewards) {
            grouped[r] = (grouped[r] || 0) + 1;
        }

        for (const [item, count] of Object.entries(grouped)) {
            response += `${item}${count > 1 ? ` x${count}` : ""}\n`;
        }
    }

    response += `\n📦 Sisa ${crate.name}: ${owned - quantity}`;

    await sock.sendMessage(remoteJid, { text: response }, { quoted: message });
}

export default {
    handle,
    Commands: ["crate", "open", "unbox", "opencrate"],
    OnlyPremium: false,
    OnlyOwner: false,
};
