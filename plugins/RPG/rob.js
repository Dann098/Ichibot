/**
 * ╔══════════════════════════════════════════════╗
 * ║           🦹 ROB COMMAND                     ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .rob @user                      ║
 * ║ Bonus      : Dark Elf race +robSuccess       ║
 * ║ Cooldown   : 10 menit                        ║
 * ║ Risk       : Gagal = Kehilangan uang         ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, formatDuration, checkRPGEnabled } from "../../lib/rpg/index.js";
import { calculatePassiveEffects } from "../../lib/rpg/skills.js";
import { findUser } from "../../lib/users.js";

const COOLDOWN = 10 * 60 * 1000; // 10 menit
const BASE_SUCCESS_RATE = 40; // 40% base success
const MIN_STEAL_PERCENT = 5; // Min 5% of target money
const MAX_STEAL_PERCENT = 15; // Max 15% of target money
const FAIL_PENALTY_PERCENT = 10; // Lose 10% of own money on fail

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, mentionedJid, isQuoted, quotedMessage } = messageInfo;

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

    // Get target
    let targetJid = null;
    if (mentionedJid && mentionedJid.length > 0) {
        targetJid = mentionedJid[0];
    } else if (isQuoted && quotedMessage?.sender) {
        targetJid = quotedMessage.sender;
    }

    if (!targetJid) {
        await sock.sendMessage(
            remoteJid,
            { text: "🦹 *ROB*\n\nFormat: *.rob @target*\n\n⚠️ Peringatan: Jika gagal, kamu kehilangan 10% uangmu!" },
            { quoted: message }
        );
        return;
    }

    // Can't rob self
    if (targetJid === sender) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Tidak bisa merampok diri sendiri!" },
            { quoted: message }
        );
        return;
    }

    // Check target exists
    if (!rpgDB.hasUser(targetJid)) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Target tidak terdaftar di RPG!" },
            { quoted: message }
        );
        return;
    }

    const target = rpgDB.getUser(targetJid);

    // Check cooldown
    const lastRob = user.cooldowns?.rob || 0;
    const now = Date.now();
    if (now < lastRob) {
        const remaining = lastRob - now;
        await sock.sendMessage(
            remoteJid,
            { text: `⏳ Kamu masih diawasi polisi!\n\nCooldown: ${formatDuration(remaining)}` },
            { quoted: message }
        );
        return;
    }

    // Check if target has money
    if ((target.money || 0) < 100) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Target terlalu miskin untuk dirampok!" },
            { quoted: message }
        );
        return;
    }

    // Check if user has money (for penalty)
    if ((user.money || 0) < 50) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Kamu butuh minimal 50 gold untuk mencoba merampok!" },
            { quoted: message }
        );
        return;
    }

    // Calculate success rate with bonuses
    const passives = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);
    let successBonus = passives.robSuccess || 0;

    // Apply race bonus (Dark Elf)
    if (user.race?.bonus?.robSuccessMultiplier) {
        successBonus += user.race.bonus.robSuccessMultiplier - 1;
    }

    const successRate = Math.min(85, BASE_SUCCESS_RATE + (successBonus * 100)); // Max 85%
    const roll = Math.random() * 100;
    const success = roll < successRate;

    // Set cooldown
    rpgDB.setCooldown(sender, "rob", COOLDOWN);

    if (success) {
        // Calculate stolen amount
        const stealPercent = MIN_STEAL_PERCENT + Math.random() * (MAX_STEAL_PERCENT - MIN_STEAL_PERCENT);
        const stolenAmount = Math.floor((target.money || 0) * (stealPercent / 100));

        rpgDB.incrementField(sender, "money", stolenAmount);
        rpgDB.decrementField(targetJid, "money", stolenAmount);
        rpgDB.incrementField(sender, "stats.totalEarned", stolenAmount);

        await rpgDB.save();

        const bonusText = successBonus > 0 ? `\n🎯 Rob Bonus: +${Math.round(successBonus * 100)}%` : "";

        await sock.sendMessage(
            remoteJid,
            {
                text: `🦹 *PERAMPOKAN BERHASIL!*\n\n💰 Kamu mencuri *${formatNumber(stolenAmount)}* dari *${target.name}*!${bonusText}\n\n_Jangan tertangkap!_`
            },
            { quoted: message }
        );
    } else {
        // Failed - lose money
        const penalty = Math.floor((user.money || 0) * (FAIL_PENALTY_PERCENT / 100));

        rpgDB.decrementField(sender, "money", penalty);
        rpgDB.incrementField(sender, "stats.totalSpent", penalty);

        await rpgDB.save();

        const failMessages = [
            `Kamu tertangkap dan membayar denda *${formatNumber(penalty)}*!`,
            `*${target.name}* memukulmu dan kamu kehilangan *${formatNumber(penalty)}*!`,
            `Polisi datang! Kamu membayar suap *${formatNumber(penalty)}* untuk kabur!`,
            `Alarm berbunyi! Kamu menjatuhkan *${formatNumber(penalty)}* saat melarikan diri!`,
        ];

        await sock.sendMessage(
            remoteJid,
            {
                text: `🚨 *PERAMPOKAN GAGAL!*\n\n${failMessages[Math.floor(Math.random() * failMessages.length)]}\n\n_Lebih hati-hati lain kali..._`
            },
            { quoted: message }
        );
    }
}

export default {
    handle,
    Commands: ["rob", "rampok", "steal"],
    OnlyPremium: false,
    OnlyOwner: false,
};
