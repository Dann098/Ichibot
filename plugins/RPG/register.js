/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎮 RPG REGISTER PLUGIN             ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .rpg <username>                 ║
 * ║ Contoh     : .rpg warrior123                 ║
 * ║ Fitur      : Random race saat register       ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber } from "../../lib/rpg/index.js";
import { db, findUser, registerUser as registerMainUser, isUserRegistered, updateUser } from "../../lib/users.js";
import { rollRace, formatRaceInfo, RARITY_EMOJI, ELEMENT_EMOJI } from "../../lib/rpg/races.js";

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, pushName, content } = messageInfo;

    const args = content.trim();

    // Cek apakah user sudah terdaftar di sistem utama
    if (!isUserRegistered(sender)) {
        const number = sender.split("@")[0];
        const autoUsername = `user_${number}`;
        registerMainUser(sender, autoUsername);
    }

    // Cek apakah sudah punya RPG data
    const existingRpg = rpgDB.getUser(sender);
    if (existingRpg?.registered) {
        const raceEmoji = RARITY_EMOJI[existingRpg.race?.rarity] || "❓";
        const raceName = existingRpg.race?.name || "Unknown";

        await sock.sendMessage(
            remoteJid,
            {
                text: `⚠️ Kamu sudah terdaftar sebagai *${existingRpg.name}*!\n\n${raceEmoji} Ras: ${raceName}\n⭐ Level: ${existingRpg.level}\n💰 Money: ${formatNumber(existingRpg.money)}\n\n_Ketik .profile untuk melihat profil lengkap_`
            },
            { quoted: message }
        );
        return;
    }

    // Username WAJIB diinput manual
    if (!args) {
        await sock.sendMessage(
            remoteJid,
            {
                text: `🎮 *REGISTRASI RPG*\n\n⚠️ Kamu harus memasukkan nama karakter untuk mendaftar!\n\n*Contoh:*\n.rpg Warrior123\n.rpg ${pushName?.replace(/\s+/g, "") || "Player"}Gaming\n.rpg NamaKaraktermu\n\n📌 *Aturan Nama:*\n• Minimal 3 karakter\n• Maksimal 20 karakter\n• Boleh huruf, angka, dan underscore\n• Tidak boleh spasi\n\n🎲 *Bonus:* Kamu akan mendapatkan ras secara acak!`
            },
            { quoted: message }
        );
        return;
    }

    // Validasi format nama karakter
    const characterName = args.replace(/\s+/g, "");

    if (characterName.length < 3) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Nama karakter terlalu pendek! Minimal 3 karakter.\n\nContoh: .rpg ${pushName?.replace(/\s+/g, "") || "Player"}123` },
            { quoted: message }
        );
        return;
    }

    if (characterName.length > 20) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Nama karakter terlalu panjang! Maksimal 20 karakter.` },
            { quoted: message }
        );
        return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(characterName)) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Nama karakter hanya boleh huruf, angka, dan underscore!\n\nContoh: .rpg Warrior_123` },
            { quoted: message }
        );
        return;
    }

    // Cek apakah nama sudah dipakai
    const allUsers = rpgDB.getAllUsers();
    const nameTaken = allUsers.some(u => u.name?.toLowerCase() === characterName.toLowerCase());

    if (nameTaken) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Nama *${characterName}* sudah dipakai!\n\nCoba nama lain, contoh:\n.rpg ${characterName}123\n.rpg ${characterName}_Pro` },
            { quoted: message }
        );
        return;
    }

    // Roll ras secara acak!
    const race = rollRace();

    // Inisialisasi RPG data
    const rpg = rpgDB.initUser(sender, characterName);
    if (!rpg) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Gagal mendaftarkan RPG. Coba lagi nanti." },
            { quoted: message }
        );
        return;
    }

    // Simpan ras ke RPG data
    rpgDB.updateUser(sender, {
        race: {
            id: race.id,
            name: race.name,
            rarity: race.rarity,
            element: race.element,
            ability: race.ability,
            bonus: race.bonus,
            bonusText: race.bonusText,
        }
    });

    // Berikan starter kit
    rpgDB.setField(sender, "money", 100);

    rpgDB.updateUser(sender, {
        tools: {
            pickaxe: { owned: true, tier: 1, durability: 50, maxDurability: 50 },
            fishingrod: { owned: true, tier: 1, durability: 40, maxDurability: 40 },
            axe: { owned: true, tier: 1, durability: 50, maxDurability: 50 },
        },
        food: {
            bread: 5,
            apple: 3,
        },
    });

    await rpgDB.save();

    // Format pesan registrasi dengan ras
    const rarityEmoji = RARITY_EMOJI[race.rarity] || "⚪";
    const elementEmoji = ELEMENT_EMOJI[race.element] || "⚪";
    const rarityText = race.rarity === "ultra_rare" ? "✦ ULTRA RARE ✦" : race.rarity.toUpperCase();

    const successMsg = `
🎮 *RPG REGISTRATION SUCCESS!*

🧙 Nama: *${characterName}*

╭─────「 🎲 *RAS KAMU* 」─────
│
│ ${rarityEmoji} *${race.name}* ${rarityEmoji}
│ 📊 Rarity: ${rarityText}
│ ${elementEmoji} Element: ${race.element.charAt(0).toUpperCase() + race.element.slice(1)}
│ ⚔️ Ability: *${race.ability}*
│ 📝 ${race.description}
│ 🎁 Bonus: ${race.bonusText}
│
╰───────────────────────

🎁 *Starter Kit:*
💰 100 Money
⛏️ Wood Pickaxe
🎣 Wood Fishing Rod
🍞 5 Bread
🍎 3 Apple

_Ketik .profile untuk melihat profil kamu!_`.trim();

    await sock.sendMessage(
        remoteJid,
        { text: successMsg },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["rpg", "register", "daftar"],
    OnlyPremium: false,
    OnlyOwner: false,
};
