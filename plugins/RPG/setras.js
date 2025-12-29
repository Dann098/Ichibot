/**
 * ╔══════════════════════════════════════════════╗
 * ║       🎭 SETRAS - OWNER ONLY COMMAND         ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .setras @user <race_id>         ║
 * ║ Only Owner : YES                             ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, checkRPGEnabled } from "../../lib/rpg/index.js";
import { RACES, getRace, RARITY_EMOJI, ELEMENT_EMOJI } from "../../lib/rpg/races.js";
import { findUser } from "../../lib/users.js";

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content, mentionedJid, isQuoted, quotedMessage } = messageInfo;

    // Cek apakah RPG aktif
    if (!await checkRPGEnabled(sock, messageInfo)) return;

    const args = content.trim().split(/\s+/);

    // Show help if no args
    if (!args[0]) {
        const raceList = Object.keys(RACES).join(", ");
        await sock.sendMessage(
            remoteJid,
            { text: `🎭 *SETRAS - Owner Command*\n\n*Format:*\n.setras @user <race_id>\n.setras @user list\n\n*Available Races:*\n${raceList}` },
            { quoted: message }
        );
        return;
    }

    // Get target user
    let targetJid = null;

    if (mentionedJid && mentionedJid.length > 0) {
        targetJid = mentionedJid[0];
    } else if (isQuoted && quotedMessage?.sender) {
        targetJid = quotedMessage.sender;
    }

    if (!targetJid) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Mention atau reply pesan user yang ingin diubah rasnya!" },
            { quoted: message }
        );
        return;
    }

    // Check if target has RPG account
    if (!rpgDB.hasUser(targetJid)) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Target belum terdaftar di RPG!" },
            { quoted: message }
        );
        return;
    }

    // Find race_id argument
    const raceArg = args.find(a => !a.includes("@"))?.toLowerCase();

    // Show available races
    if (raceArg === "list" || !raceArg) {
        let raceList = "🎭 *DAFTAR RAS*\n\n";

        for (const [id, race] of Object.entries(RACES)) {
            const emoji = RARITY_EMOJI[race.rarity] || "⚪";
            const elemEmoji = ELEMENT_EMOJI[race.element] || "⚪";
            raceList += `${emoji} \`${id}\` - ${race.name} ${elemEmoji}\n`;
        }

        raceList += `\n📝 Gunakan: .setras @user <race_id>`;

        await sock.sendMessage(remoteJid, { text: raceList }, { quoted: message });
        return;
    }

    // Get the race
    const race = getRace(raceArg);
    if (!race) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Ras \`${raceArg}\` tidak ditemukan!\n\nKetik *.setras list* untuk melihat daftar ras.` },
            { quoted: message }
        );
        return;
    }

    // Update user's race
    const user = rpgDB.getUser(targetJid);

    rpgDB.updateUser(targetJid, {
        race: {
            id: race.id,
            name: race.name,
            rarity: race.rarity,
            element: race.element,
            ability: race.ability,
            bonus: race.bonus,
            bonusText: race.bonusText,
        },
        // Reset skills when race changes
        skills: {
            active: [],
            learned: user.skills?.learned || [],
            passives: user.skills?.passives || [],
        }
    });

    await rpgDB.save();

    const rarityEmoji = RARITY_EMOJI[race.rarity] || "⚪";
    const elementEmoji = ELEMENT_EMOJI[race.element] || "⚪";

    const successMsg = `
✅ *RAS BERHASIL DIUBAH!*

👤 Player: *${user.name}*
🎭 Ras Baru: ${rarityEmoji} *${race.name}*
${elementEmoji} Element: ${race.element}
⚔️ Ability: ${race.ability}
🎁 Bonus: ${race.bonusText}

⚠️ Active skills telah direset!`.trim();

    await sock.sendMessage(remoteJid, { text: successMsg }, { quoted: message });
}

export default {
    handle,
    Commands: ["setras", "setrace"],
    OnlyPremium: false,
    OnlyOwner: true,
};
