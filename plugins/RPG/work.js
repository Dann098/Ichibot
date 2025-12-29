/**
 * ╔══════════════════════════════════════════════╗
 * ║           💼 WORK COMMAND                    ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .work                           ║
 * ║ Bonus      : Peasant race +workMoney         ║
 * ║ Cooldown   : 5 menit                         ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, formatDuration, checkRPGEnabled } from "../../lib/rpg/index.js";
import { calculatePassiveEffects } from "../../lib/rpg/skills.js";

const COOLDOWN = 5 * 60 * 1000; // 5 menit

// Jobs with different pay rates
const JOBS = [
    { name: "Membersihkan Jalan", emoji: "🧹", basePay: [20, 50], exp: 5 },
    { name: "Mengantar Paket", emoji: "📦", basePay: [30, 70], exp: 8 },
    { name: "Menjaga Toko", emoji: "🏪", basePay: [40, 90], exp: 10 },
    { name: "Membangun Rumah", emoji: "🏗️", basePay: [50, 120], exp: 15 },
    { name: "Membantu Petani", emoji: "🌾", basePay: [35, 80], exp: 12 },
    { name: "Mengawal Pedagang", emoji: "⚔️", basePay: [60, 150], exp: 20 },
    { name: "Memburu Hewan Liar", emoji: "🏹", basePay: [70, 180], exp: 25 },
    { name: "Menempa Pedang", emoji: "🔨", basePay: [80, 200], exp: 30 },
];

// Tips messages
const TIPS = [
    "Bekerja dengan giat membawa rezeki!",
    "Hasil kerja kerasmu hari ini.",
    "Majikanmu sangat puas!",
    "Kamu mendapat bonus dari bos!",
    "Pekerjaan selesai dengan baik!",
];

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender } = messageInfo;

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

    // Check cooldown
    const lastWork = user.cooldowns?.work || 0;
    const now = Date.now();
    if (now < lastWork) {
        const remaining = lastWork - now;
        await sock.sendMessage(
            remoteJid,
            { text: `⏳ Kamu masih lelah bekerja!\n\nCooldown: ${formatDuration(remaining)}` },
            { quoted: message }
        );
        return;
    }

    // Check energy
    const energyCost = 10;
    if ((user.energy || 0) < energyCost) {
        await sock.sendMessage(
            remoteJid,
            { text: `⚡ Energy tidak cukup!\n\nDibutuhkan: ${energyCost}\nKamu: ${user.energy || 0}` },
            { quoted: message }
        );
        return;
    }

    // Calculate work bonus from race/passives
    const passives = calculatePassiveEffects(user.race?.id, user.level, user.skills?.passives || []);
    let workBonus = 1 + (passives.workMoney || 0);

    // Apply race bonus (Peasant)
    if (user.race?.bonus?.workMoneyMultiplier) {
        workBonus += user.race.bonus.workMoneyMultiplier - 1;
    }

    // Level bonus
    const levelBonus = 1 + (user.level - 1) * 0.02; // +2% per level

    // Pick random job
    const job = JOBS[Math.floor(Math.random() * JOBS.length)];
    const tip = TIPS[Math.floor(Math.random() * TIPS.length)];

    // Calculate pay
    const basePay = Math.floor(Math.random() * (job.basePay[1] - job.basePay[0] + 1)) + job.basePay[0];
    const totalPay = Math.floor(basePay * workBonus * levelBonus);

    // Apply rewards
    rpgDB.decrementField(sender, "energy", energyCost);
    rpgDB.setCooldown(sender, "work", COOLDOWN);
    rpgDB.incrementField(sender, "money", totalPay);
    rpgDB.addExp(sender, job.exp);
    rpgDB.incrementField(sender, "stats.totalEarned", totalPay);

    await rpgDB.save();

    const bonusText = workBonus > 1 ? `\n💪 Work Bonus: +${Math.round((workBonus - 1) * 100)}%` : "";

    const resultText = `
💼 *WORK RESULT*

${job.emoji} *${job.name}*
_${tip}_

💰 Gaji: +${formatNumber(totalPay)}
📈 EXP: +${job.exp}
⚡ Energy: -${energyCost}${bonusText}
    `.trim();

    await sock.sendMessage(remoteJid, { text: resultText }, { quoted: message });
}

export default {
    handle,
    Commands: ["work", "kerja", "bekerja"],
    OnlyPremium: false,
    OnlyOwner: false,
};
