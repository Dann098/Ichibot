/**
 * ╔══════════════════════════════════════════════╗
 * ║           🏪 STORE COMMAND                   ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command: .store, .shop, .buy, .sell          ║
 * ║ Buy/Sell equipment, tools, items, skills     ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, checkRPGEnabled } from "../../lib/rpg/index.js";
import { WEAPONS, ARMOR, BOOTS, HELMETS, MATERIALS, getEquipment, RARITY } from "../../lib/rpg/equipment.js";
import { SHOP_ACTIVE_SKILLS, SHOP_PASSIVE_SKILLS } from "../../lib/rpg/skills.js";
import { PET_EGGS, PET_FOODS, rollRandomPet, calculatePetStats, DEFAULT_PET_SCHEMA } from "../../lib/rpg/pets.js";
import { PICKAXE_TIERS } from "../../lib/rpg/mining.js";
import { FISHING_ROD_TIERS } from "../../lib/rpg/fishing.js";

// Tool shop items
const SHOP_TOOLS = {
    pickaxe_wood: { id: "pickaxe_wood", name: "Wood Pickaxe", tier: 1, toolType: "pickaxe", price: 100 },
    pickaxe_stone: { id: "pickaxe_stone", name: "Stone Pickaxe", tier: 2, toolType: "pickaxe", price: 300 },
    pickaxe_iron: { id: "pickaxe_iron", name: "Iron Pickaxe", tier: 3, toolType: "pickaxe", price: 800 },
    pickaxe_gold: { id: "pickaxe_gold", name: "Gold Pickaxe", tier: 4, toolType: "pickaxe", price: 2000 },
    pickaxe_diamond: { id: "pickaxe_diamond", name: "Diamond Pickaxe", tier: 5, toolType: "pickaxe", price: 5000 },
    pickaxe_netherite: { id: "pickaxe_netherite", name: "Netherite Pickaxe", tier: 6, toolType: "pickaxe", price: 15000 },

    rod_wood: { id: "rod_wood", name: "Wood Fishing Rod", tier: 1, toolType: "fishingrod", price: 80 },
    rod_bamboo: { id: "rod_bamboo", name: "Bamboo Fishing Rod", tier: 2, toolType: "fishingrod", price: 250 },
    rod_iron: { id: "rod_iron", name: "Iron Fishing Rod", tier: 3, toolType: "fishingrod", price: 700 },
    rod_golden: { id: "rod_golden", name: "Golden Fishing Rod", tier: 4, toolType: "fishingrod", price: 1800 },
    rod_magic: { id: "rod_magic", name: "Magic Fishing Rod", tier: 5, toolType: "fishingrod", price: 4500 },
    rod_legendary: { id: "rod_legendary", name: "Legendary Fishing Rod", tier: 6, toolType: "fishingrod", price: 12000 },

    axe_wood: { id: "axe_wood", name: "Wood Axe", tier: 1, toolType: "axe", price: 80 },
    axe_stone: { id: "axe_stone", name: "Stone Axe", tier: 2, toolType: "axe", price: 250 },
    axe_iron: { id: "axe_iron", name: "Iron Axe", tier: 3, toolType: "axe", price: 600 },
};

// Food shop
const SHOP_FOOD = {
    bread: { id: "bread", name: "Bread", price: 20, heal: 15 },
    apple: { id: "apple", name: "Apple", price: 30, heal: 20 },
    cooked_meat: { id: "cooked_meat", name: "Cooked Meat", price: 50, heal: 35 },
    golden_apple: { id: "golden_apple", name: "Golden Apple", price: 500, heal: 100 },
    potion_health: { id: "potion_health", name: "Health Potion", price: 150, heal: 50 },
    potion_energy: { id: "potion_energy", name: "Energy Potion", price: 100, energy: 50 },
};

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content, command } = messageInfo;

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

    // Handle different commands
    if (command === "buy") {
        await handleBuy(sock, remoteJid, message, sender, user, args);
        return;
    }

    if (command === "sell") {
        await handleSell(sock, remoteJid, message, sender, user, args);
        return;
    }

    // Show store categories
    if (!subCommand || subCommand === "menu") {
        const storeMenu = `
🏪 *STORE MENU*

Kategori:
• *.store tools* - Pickaxe, Fishing Rod, Axe
• *.store weapons* - Senjata
• *.store armor* - Armor
• *.store boots* - Sepatu
• *.store helmets* - Helm
• *.store food* - Makanan & Potion
• *.store skills* - Skill Books
• *.store pet* - Pet Eggs & Food

Untuk membeli: *.buy <item_id>*
Untuk menjual: *.sell <item_id> <jumlah>*

💰 Money: ${formatNumber(user.money)}
        `.trim();

        await sock.sendMessage(remoteJid, { text: storeMenu }, { quoted: message });
        return;
    }

    // Show specific category
    switch (subCommand) {
        case "tools":
            await showToolsShop(sock, remoteJid, message, user);
            break;
        case "weapons":
        case "weapon":
            await showWeaponsShop(sock, remoteJid, message, user);
            break;
        case "armor":
            await showArmorShop(sock, remoteJid, message, user);
            break;
        case "boots":
            await showBootsShop(sock, remoteJid, message, user);
            break;
        case "helmets":
        case "helmet":
            await showHelmetsShop(sock, remoteJid, message, user);
            break;
        case "food":
            await showFoodShop(sock, remoteJid, message, user);
            break;
        case "skills":
        case "skill":
            await showSkillsShop(sock, remoteJid, message, user);
            break;
        case "pet":
        case "pets":
            await showPetShop(sock, remoteJid, message, user);
            break;
        default:
            await sock.sendMessage(
                remoteJid,
                { text: "❌ Kategori tidak ditemukan!\n\nKetik *.store* untuk melihat menu." },
                { quoted: message }
            );
    }
}

async function showToolsShop(sock, remoteJid, message, user) {
    let text = `🔧 *TOOLS SHOP*\n\n💰 Money: ${formatNumber(user.money)}\n\n`;

    text += `*⛏️ PICKAXE:*\n`;
    for (const [id, tool] of Object.entries(SHOP_TOOLS)) {
        if (tool.toolType === "pickaxe") {
            const tierData = PICKAXE_TIERS[tool.tier];
            text += `• \`${id}\` - ${tool.name}\n`;
            text += `  💰 ${formatNumber(tool.price)} | +${Math.round(tierData.bonus * 100)}% bonus\n`;
        }
    }

    text += `\n*🎣 FISHING ROD:*\n`;
    for (const [id, tool] of Object.entries(SHOP_TOOLS)) {
        if (tool.toolType === "fishingrod") {
            const tierData = FISHING_ROD_TIERS[tool.tier];
            text += `• \`${id}\` - ${tool.name}\n`;
            text += `  💰 ${formatNumber(tool.price)} | +${Math.round(tierData.bonus * 100)}% bonus\n`;
        }
    }

    text += `\n*🪓 AXE:*\n`;
    for (const [id, tool] of Object.entries(SHOP_TOOLS)) {
        if (tool.toolType === "axe") {
            text += `• \`${id}\` - ${tool.name} - 💰 ${formatNumber(tool.price)}\n`;
        }
    }

    text += `\n📝 Beli: *.buy <item_id>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showWeaponsShop(sock, remoteJid, message, user) {
    let text = `⚔️ *WEAPONS SHOP*\n\n💰 Money: ${formatNumber(user.money)}\n\n`;

    for (const [id, weapon] of Object.entries(WEAPONS)) {
        const rarity = RARITY[weapon.rarity];
        text += `${rarity.emoji} \`${id}\`\n`;
        text += `  ${weapon.name} | ⚔️ +${weapon.damage} | 💰 ${formatNumber(weapon.buyPrice)}\n`;
    }

    text += `\n📝 Beli: *.buy <weapon_id>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showArmorShop(sock, remoteJid, message, user) {
    let text = `🛡️ *ARMOR SHOP*\n\n💰 Money: ${formatNumber(user.money)}\n\n`;

    for (const [id, armor] of Object.entries(ARMOR)) {
        const rarity = RARITY[armor.rarity];
        text += `${rarity.emoji} \`${id}\`\n`;
        text += `  ${armor.name} | 🛡️ +${armor.defense} | ❤️ +${armor.maxHpBonus} | 💰 ${formatNumber(armor.buyPrice)}\n`;
    }

    text += `\n📝 Beli: *.buy <armor_id>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showBootsShop(sock, remoteJid, message, user) {
    let text = `👢 *BOOTS SHOP*\n\n💰 Money: ${formatNumber(user.money)}\n\n`;

    for (const [id, boots] of Object.entries(BOOTS)) {
        const rarity = RARITY[boots.rarity];
        text += `${rarity.emoji} \`${id}\`\n`;
        text += `  ${boots.name} | 💨 +${boots.speed} | 💰 ${formatNumber(boots.buyPrice)}\n`;
    }

    text += `\n📝 Beli: *.buy <boots_id>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showHelmetsShop(sock, remoteJid, message, user) {
    let text = `🪖 *HELMETS SHOP*\n\n💰 Money: ${formatNumber(user.money)}\n\n`;

    for (const [id, helmet] of Object.entries(HELMETS)) {
        const rarity = RARITY[helmet.rarity];
        text += `${rarity.emoji} \`${id}\`\n`;
        text += `  ${helmet.name} | 🛡️ +${helmet.defense} | 💰 ${formatNumber(helmet.buyPrice)}\n`;
    }

    text += `\n📝 Beli: *.buy <helmet_id>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showFoodShop(sock, remoteJid, message, user) {
    let text = `🍞 *FOOD SHOP*\n\n💰 Money: ${formatNumber(user.money)}\n\n`;

    for (const [id, food] of Object.entries(SHOP_FOOD)) {
        text += `• \`${id}\` - ${food.name}\n`;
        if (food.heal) text += `  ❤️ +${food.heal} HP | 💰 ${formatNumber(food.price)}\n`;
        if (food.energy) text += `  ⚡ +${food.energy} Energy | 💰 ${formatNumber(food.price)}\n`;
    }

    text += `\n📝 Beli: *.buy <food_id> <jumlah>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showSkillsShop(sock, remoteJid, message, user) {
    let text = `📚 *SKILL BOOKS SHOP*\n\n💰 Money: ${formatNumber(user.money)}\n\n`;

    text += `*⚡ ACTIVE SKILLS:*\n`;
    for (const [id, skill] of Object.entries(SHOP_ACTIVE_SKILLS)) {
        text += `• \`${id}\` - ${skill.name}\n`;
        text += `  ${skill.description} | 💰 ${formatNumber(skill.price)}\n`;
    }

    text += `\n*🔮 PASSIVE SKILLS:*\n`;
    for (const [id, skill] of Object.entries(SHOP_PASSIVE_SKILLS)) {
        text += `• \`${id}\` - ${skill.name}\n`;
        text += `  ${skill.description} | 💰 ${formatNumber(skill.price)}\n`;
    }

    text += `\n📝 Beli: *.buy <skill_id>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function showPetShop(sock, remoteJid, message, user) {
    let text = `🐾 *PET SHOP*\n\n💰 Money: ${formatNumber(user.money)}\n\n`;

    text += `*🥚 PET EGGS (Gacha):*\n`;
    for (const [id, egg] of Object.entries(PET_EGGS)) {
        text += `• \`${id}\` - ${egg.name}\n`;
        text += `  💰 ${formatNumber(egg.price)} | ⏰ ${egg.hatchTime / 3600000}h\n`;
    }

    text += `\n*🍖 PET FOOD:*\n`;
    for (const [id, food] of Object.entries(PET_FOODS)) {
        text += `• \`${id}\` - ${food.emoji} ${food.name}\n`;
        text += `  🍖+${food.hunger}% | 💕+${food.loyalty}% | 💰 ${formatNumber(food.price)}\n`;
    }

    text += `\n*📦 SPECIAL:*\n`;
    text += `• \`incubator\` - Instant Hatch Incubator\n`;
    text += `  ⏰ Tetaskan telur langsung | 💰 ${formatNumber(1000000)}\n`;

    text += `\n📝 Beli: *.buy <item_id>*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function handleBuy(sock, remoteJid, message, sender, user, args) {
    const itemId = args[0]?.toLowerCase();
    const amount = parseInt(args[1]) || 1;

    if (!itemId) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Format: *.buy <item_id> [jumlah]*\n\nLihat item di *.store*" },
            { quoted: message }
        );
        return;
    }

    // Check tools
    if (SHOP_TOOLS[itemId]) {
        const tool = SHOP_TOOLS[itemId];
        if (user.money < tool.price) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Money tidak cukup!\n\n💰 Kamu: ${formatNumber(user.money)}\n💸 Harga: ${formatNumber(tool.price)}` },
                { quoted: message }
            );
            return;
        }

        // Buy tool
        const tierData = tool.toolType === "pickaxe" ? PICKAXE_TIERS[tool.tier] : FISHING_ROD_TIERS[tool.tier];
        rpgDB.decrementField(sender, "money", tool.price);
        rpgDB.setField(sender, `tools.${tool.toolType}.owned`, true);
        rpgDB.setField(sender, `tools.${tool.toolType}.tier`, tool.tier);
        rpgDB.setField(sender, `tools.${tool.toolType}.durability`, tierData?.durability || 50);
        rpgDB.setField(sender, `tools.${tool.toolType}.maxDurability`, tierData?.durability || 50);
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Berhasil membeli *${tool.name}*!\n\n💰 -${formatNumber(tool.price)}` },
            { quoted: message }
        );
        return;
    }

    // Check equipment
    const equipment = getEquipment(itemId);
    if (equipment) {
        const totalPrice = equipment.buyPrice * amount;
        if (user.money < totalPrice) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Money tidak cukup!\n\n💰 Kamu: ${formatNumber(user.money)}\n💸 Harga: ${formatNumber(totalPrice)}` },
                { quoted: message }
            );
            return;
        }

        // Determine inventory type
        let invType = "weapons";
        if (equipment.type === "armor") invType = "armor";
        else if (equipment.type === "boots") invType = "boots";
        else if (equipment.type === "helmet") invType = "helmets";

        // Add to inventory
        rpgDB.decrementField(sender, "money", totalPrice);
        const currentInv = user.inventory?.[invType] || [];
        for (let i = 0; i < amount; i++) {
            currentInv.push(itemId);
        }
        rpgDB.setField(sender, `inventory.${invType}`, currentInv);
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Berhasil membeli *${equipment.name}* x${amount}!\n\n💰 -${formatNumber(totalPrice)}\n\nEquip dengan *.equip ${itemId}*` },
            { quoted: message }
        );
        return;
    }

    // Check food
    if (SHOP_FOOD[itemId]) {
        const food = SHOP_FOOD[itemId];
        const totalPrice = food.price * amount;
        if (user.money < totalPrice) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Money tidak cukup!\n\n💰 Kamu: ${formatNumber(user.money)}\n💸 Harga: ${formatNumber(totalPrice)}` },
                { quoted: message }
            );
            return;
        }

        rpgDB.decrementField(sender, "money", totalPrice);
        rpgDB.incrementField(sender, `food.${itemId}`, amount);
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Berhasil membeli *${food.name}* x${amount}!\n\n💰 -${formatNumber(totalPrice)}` },
            { quoted: message }
        );
        return;
    }

    // Check skills
    const activeSkill = SHOP_ACTIVE_SKILLS[itemId];
    const passiveSkill = SHOP_PASSIVE_SKILLS[itemId];
    const skill = activeSkill || passiveSkill;

    if (skill) {
        if (user.money < skill.price) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Money tidak cukup!\n\n💰 Kamu: ${formatNumber(user.money)}\n💸 Harga: ${formatNumber(skill.price)}` },
                { quoted: message }
            );
            return;
        }

        // Check if already learned
        const learned = user.skills?.learned || [];
        if (learned.includes(itemId)) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Kamu sudah mempelajari *${skill.name}*!` },
                { quoted: message }
            );
            return;
        }

        rpgDB.decrementField(sender, "money", skill.price);
        learned.push(itemId);
        rpgDB.setField(sender, "skills.learned", learned);

        if (passiveSkill) {
            const passives = user.skills?.passives || [];
            passives.push(itemId);
            rpgDB.setField(sender, "skills.passives", passives);
        }

        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Berhasil mempelajari *${skill.name}*!\n\n💰 -${formatNumber(skill.price)}\n📝 ${skill.description}` },
            { quoted: message }
        );
        return;
    }

    // Check pet eggs
    if (PET_EGGS[itemId]) {
        const egg = PET_EGGS[itemId];
        if (user.money < egg.price) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Money tidak cukup!\n\n💰 Kamu: ${formatNumber(user.money)}\n💸 Harga: ${formatNumber(egg.price)}` },
                { quoted: message }
            );
            return;
        }

        rpgDB.decrementField(sender, "money", egg.price);

        // Add egg to user's eggs
        const eggs = user.eggs || [];
        eggs.push({
            type: itemId,
            hatchTime: Date.now() + egg.hatchTime,
            purchasedAt: new Date().toISOString(),
        });
        rpgDB.updateUser(sender, { eggs });
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Berhasil membeli *${egg.name}*!\n\n💰 -${formatNumber(egg.price)}\n⏰ Akan menetas dalam ${egg.hatchTime / 3600000} jam\n\n_Ketik .hatch untuk menetaskan saat siap!_` },
            { quoted: message }
        );
        return;
    }

    // Check pet food
    if (PET_FOODS[itemId]) {
        const food = PET_FOODS[itemId];
        const totalPrice = food.price * amount;
        if (user.money < totalPrice) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Money tidak cukup!\n\n💰 Kamu: ${formatNumber(user.money)}\n💸 Harga: ${formatNumber(totalPrice)}` },
                { quoted: message }
            );
            return;
        }

        rpgDB.decrementField(sender, "money", totalPrice);
        rpgDB.incrementField(sender, `food.${itemId}`, amount);
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Berhasil membeli *${food.name}* x${amount}!\n\n💰 -${formatNumber(totalPrice)}` },
            { quoted: message }
        );
        return;
    }

    // Check incubator
    if (itemId === "incubator") {
        const price = 1000000;
        if (user.money < price) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Money tidak cukup!\n\n💰 Kamu: ${formatNumber(user.money)}\n💸 Harga: ${formatNumber(price)}` },
                { quoted: message }
            );
            return;
        }

        // Instantly hatch first egg
        const eggs = user.eggs || [];
        if (eggs.length === 0) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Kamu tidak punya telur untuk ditetaskan!` },
                { quoted: message }
            );
            return;
        }

        // Set first egg to ready
        eggs[0].hatchTime = 0;
        rpgDB.decrementField(sender, "money", price);
        rpgDB.updateUser(sender, { eggs });
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Incubator digunakan!\n\n💰 -${formatNumber(price)}\n🥚 Telur pertama siap ditetaskan!\n\n_Ketik .hatch untuk menetaskan_` },
            { quoted: message }
        );
        return;
    }

    await sock.sendMessage(
        remoteJid,
        { text: `❌ Item \`${itemId}\` tidak ditemukan!\n\nLihat daftar item di *.store*` },
        { quoted: message }
    );
}

async function handleSell(sock, remoteJid, message, sender, user, args) {
    const itemId = args[0]?.toLowerCase();
    const amount = parseInt(args[1]) || 1;

    if (!itemId) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Format: *.sell <item_id> <jumlah>*\n\nContoh: *.sell iron 10*" },
            { quoted: message }
        );
        return;
    }

    // Check materials
    const material = MATERIALS[itemId];
    if (material) {
        const owned = user.materials?.[itemId] || 0;
        if (owned < amount) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Kamu tidak punya cukup ${material.name}!\n\nDimiliki: ${owned}` },
                { quoted: message }
            );
            return;
        }

        const sellPrice = material.sellPrice * amount;
        rpgDB.decrementField(sender, `materials.${itemId}`, amount);
        rpgDB.incrementField(sender, "money", sellPrice);
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Berhasil menjual *${material.name}* x${amount}!\n\n💰 +${formatNumber(sellPrice)}` },
            { quoted: message }
        );
        return;
    }

    // Check fish
    const { FISH } = await import("../../lib/rpg/fishing.js");
    const fish = FISH[itemId];
    if (fish) {
        const owned = user.fish?.[itemId] || 0;
        if (owned < amount) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Kamu tidak punya cukup ${fish.name}!\n\nDimiliki: ${owned}` },
                { quoted: message }
            );
            return;
        }

        const sellPrice = fish.sellPrice * amount;
        rpgDB.decrementField(sender, `fish.${itemId}`, amount);
        rpgDB.incrementField(sender, "money", sellPrice);
        await rpgDB.save();

        await sock.sendMessage(
            remoteJid,
            { text: `✅ Berhasil menjual *${fish.name}* x${amount}!\n\n💰 +${formatNumber(sellPrice)}` },
            { quoted: message }
        );
        return;
    }

    await sock.sendMessage(
        remoteJid,
        { text: `❌ Item \`${itemId}\` tidak bisa dijual atau tidak ditemukan!` },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["store", "shop", "toko", "buy", "beli", "sell", "jual"],
    OnlyPremium: false,
    OnlyOwner: false,
};
