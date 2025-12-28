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
_Ketik .lb exp - Top exp_`.trim();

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
