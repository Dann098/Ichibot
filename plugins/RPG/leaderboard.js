/**
 * ╔══════════════════════════════════════════════╗
 * ║           🏆 RPG LEADERBOARD PLUGIN          ║
 * ╠══════════════════════════════════════════════╣
 * ║ Bot Name   : Ichibot                         ║
 * ║ Command    : .leaderboard, .lb, .top         ║
 * ╚══════════════════════════════════════════════╝
 */

import { isRegistered, rpgDB, formatNumber } from "../../lib/rpg/index.js";

// Medal emoji untuk top 3
const MEDALS = ["🥇", "🥈", "🥉"];

// MMR Rank tiers
const MMR_RANKS = [
    { name: "Iron", emoji: "🪨", min: 0, max: 499 },
    { name: "Bronze", emoji: "🟤", min: 500, max: 999 },
    { name: "Silver", emoji: "⚪", min: 1000, max: 1499 },
    { name: "Gold", emoji: "🟡", min: 1500, max: 1999 },
    { name: "Platinum", emoji: "🔵", min: 2000, max: 2499 },
    { name: "Diamond", emoji: "💎", min: 2500, max: 2999 },
    { name: "Master", emoji: "🟣", min: 3000, max: 3499 },
    { name: "Grandmaster", emoji: "🔴", min: 3500, max: 3999 },
    { name: "Challenger", emoji: "👑", min: 4000, max: Infinity },
];

function getRank(mmr) {
    for (const rank of MMR_RANKS) {
        if (mmr >= rank.min && mmr <= rank.max) {
            return rank;
        }
    }
    return MMR_RANKS[0];
}

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content } = messageInfo;

    // Cek registrasi
    if (!isRegistered(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    // Parse type dari argument
    const arg = content.trim().toLowerCase();
    let type = "wealth"; // default
    let title = "💰 TERKAYA";

    if (arg === "level" || arg === "lvl") {
        type = "level";
        title = "⭐ LEVEL TERTINGGI";
    } else if (arg === "exp" || arg === "xp") {
        type = "exp";
        title = "📈 EXP TERTINGGI";
    } else if (arg === "mmr" || arg === "rank" || arg === "pvp") {
        type = "mmr";
        title = "⚔️ MMR RANKING";
    }

    // Get all users
    const allUsers = rpgDB.getAllUsers().filter(u => u.registered);

    if (allUsers.length === 0) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Belum ada pemain yang terdaftar!" },
            { quoted: message }
        );
        return;
    }

    // Sort based on type
    let sortedUsers;
    if (type === "wealth") {
        sortedUsers = allUsers.sort((a, b) => (b.money + b.bank) - (a.money + a.bank));
    } else if (type === "level") {
        sortedUsers = allUsers.sort((a, b) => {
            if (b.level !== a.level) return b.level - a.level;
            return b.exp - a.exp; // Jika level sama, bandingkan exp
        });
    } else if (type === "mmr") {
        sortedUsers = allUsers.sort((a, b) => (b.mmr || 1000) - (a.mmr || 1000));
    } else {
        sortedUsers = allUsers.sort((a, b) => b.exp - a.exp);
    }

    // Take top 10
    const top10 = sortedUsers.slice(0, 10);

    // Find current user position
    const currentUserRank = sortedUsers.findIndex(u => u.id === sender) + 1;
    const currentUser = rpgDB.getUser(sender);

    // Format leaderboard
    let leaderboardText = top10.map((user, index) => {
        const rank = index + 1;
        const medal = MEDALS[index] || `${rank}.`;
        const isCurrentUser = user.id === sender;
        const highlight = isCurrentUser ? " 👈" : "";

        let value;
        if (type === "wealth") {
            value = formatNumber(user.money + user.bank);
        } else if (type === "level") {
            value = `Lv.${user.level} (${formatNumber(user.exp)} XP)`;
        } else if (type === "mmr") {
            const mmr = user.mmr || 1000;
            const rank = getRank(mmr);
            const wins = user.stats?.duelsWon || 0;
            const losses = user.stats?.duelsLost || 0;
            value = `${rank.emoji} ${rank.name} - ${mmr} MMR (${wins}W/${losses}L)`;
        } else {
            value = formatNumber(user.exp);
        }

        return `│ ${medal} *${user.name}*${highlight}\n│    └ ${value}`;
    }).join("\n│\n");

    // Current user position (jika tidak di top 10)
    let yourPosition = "";
    if (currentUserRank > 10) {
        let yourValue;
        if (type === "wealth") {
            yourValue = formatNumber(currentUser.money + currentUser.bank);
        } else if (type === "level") {
            yourValue = `Lv.${currentUser.level} (${formatNumber(currentUser.exp)} XP)`;
        } else {
            yourValue = formatNumber(currentUser.exp);
        }
        yourPosition = `\n│\n│ ─────────────────\n│ 📍 *Posisi Kamu:* #${currentUserRank}\n│    ${currentUser.name}: ${yourValue}`;
    }

    const response = `
╭───「 🏆 *LEADERBOARD* 」───
│
│ 📊 *${title}*
│ Total Players: ${allUsers.length}
│
${leaderboardText}${yourPosition}
│
╰───────────────────

_Ketik .lb level - Top level_
_Ketik .lb exp - Top exp_
_Ketik .lb mmr - Top MMR/PvP_`.trim();

    await sock.sendMessage(
        remoteJid,
        { text: response },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["leaderboard", "lb"],
    OnlyPremium: false,
    OnlyOwner: false,
};
