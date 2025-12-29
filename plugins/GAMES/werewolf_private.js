import {
    playerOnGame,
    dataPlayer,
    getPlayerById2,
    killWerewolf,
    dreamySeer,
    sorcerer,
    protectGuardian,
} from "../../lib/werewolf.js";

// Simpan referensi game werewolf
const getWerewolfGames = (sock) => {
    sock.werewolf = sock.werewolf || {};
    return sock.werewolf;
};

async function handle(sock, messageInfo) {
    const { remoteJid, sender, isGroup, message, content, command } = messageInfo;

    // Hanya bisa digunakan di private chat
    if (isGroup) {
        return await sock.sendMessage(
            remoteJid,
            { text: "❌ Command ini hanya bisa digunakan di private chat!" },
            { quoted: message }
        );
    }

    const ww = getWerewolfGames(sock);
    const args = (content || "").toLowerCase().split(" ");
    const value = args[0] || "";
    const target = args[1];

    // Cek apakah player dalam game
    if (playerOnGame(sender, ww) === false) {
        return await sock.sendMessage(
            remoteJid,
            { text: "❌ Kamu tidak dalam sesi game" },
            { quoted: message }
        );
    }

    const playerData = dataPlayer(sender, ww);
    if (!playerData) {
        return await sock.sendMessage(
            remoteJid,
            { text: "❌ Data player tidak ditemukan" },
            { quoted: message }
        );
    }

    if (playerData.status === true) {
        return await sock.sendMessage(
            remoteJid,
            { text: "❌ Skill telah digunakan, skill hanya bisa digunakan sekali setiap malam" },
            { quoted: message }
        );
    }

    if (playerData.isdead === true) {
        return await sock.sendMessage(
            remoteJid,
            { text: "❌ Kamu sudah mati" },
            { quoted: message }
        );
    }

    if (!target || target.length < 1 || target.split("").length > 2) {
        return await sock.sendMessage(
            remoteJid,
            { text: `❌ Masukan nomor player\nContoh:\n.wwpc kill 1` },
            { quoted: message }
        );
    }

    if (isNaN(target)) {
        return await sock.sendMessage(
            remoteJid,
            { text: "❌ Gunakan hanya nomor" },
            { quoted: message }
        );
    }

    const byId = getPlayerById2(sender, parseInt(target), ww);
    if (!byId) {
        return await sock.sendMessage(
            remoteJid,
            { text: "❌ Player tidak terdaftar" },
            { quoted: message }
        );
    }

    if (byId.db.isdead === true) {
        return await sock.sendMessage(
            remoteJid,
            { text: "❌ Player sudah mati" },
            { quoted: message }
        );
    }

    if (byId.db.id === sender) {
        return await sock.sendMessage(
            remoteJid,
            { text: "❌ Tidak bisa menggunakan skill untuk diri sendiri" },
            { quoted: message }
        );
    }

    // KILL - Werewolf skill
    if (/^kill$/i.test(value)) {
        if (!/werewolf/i.test(playerData.role)) {
            return await sock.sendMessage(
                remoteJid,
                { text: "❌ Peran ini bukan untuk kamu (khusus Werewolf)" },
                { quoted: message }
            );
        }

        playerData.status = true;
        killWerewolf(sender, parseInt(target), ww);
        return await sock.sendMessage(
            remoteJid,
            { text: `🐺 Berhasil membunuh player ${target}` },
            { quoted: message }
        );

        // DREAMY - Seer skill
    } else if (/^dreamy$/i.test(value)) {
        if (!/seer/i.test(playerData.role)) {
            return await sock.sendMessage(
                remoteJid,
                { text: "❌ Peran ini bukan untuk kamu (khusus Seer)" },
                { quoted: message }
            );
        }

        const dreamy = dreamySeer(sender, parseInt(target), ww);
        playerData.status = true;
        return await sock.sendMessage(
            remoteJid,
            { text: `👳 Berhasil membuka identitas player ${target} adalah *${dreamy}*` },
            { quoted: message }
        );

        // DEFF - Guardian skill
    } else if (/^deff$/i.test(value)) {
        if (!/guardian/i.test(playerData.role)) {
            return await sock.sendMessage(
                remoteJid,
                { text: "❌ Peran ini bukan untuk kamu (khusus Guardian)" },
                { quoted: message }
            );
        }

        protectGuardian(sender, parseInt(target), ww);
        playerData.status = true;
        return await sock.sendMessage(
            remoteJid,
            { text: `👼 Berhasil melindungi player ${target}` },
            { quoted: message }
        );

        // SORCERER - Sorcerer skill
    } else if (/^sorcerer$/i.test(value)) {
        if (!/sorcerer/i.test(playerData.role)) {
            return await sock.sendMessage(
                remoteJid,
                { text: "❌ Peran ini bukan untuk kamu (khusus Sorcerer)" },
                { quoted: message }
            );
        }

        const sorker = sorcerer(sender, parseInt(target), ww);
        playerData.status = true;
        return await sock.sendMessage(
            remoteJid,
            { text: `🔮 Berhasil membuka identitas player ${target} adalah *${sorker}*` },
            { quoted: message }
        );

    } else {
        return await sock.sendMessage(
            remoteJid,
            {
                text: `*⌂ WEREWOLF PRIVATE COMMANDS*\n\n` +
                    `🐺 .wwpc kill [nomor] - Werewolf bunuh player\n` +
                    `👳 .wwpc dreamy [nomor] - Seer lihat role\n` +
                    `👼 .wwpc deff [nomor] - Guardian lindungi\n` +
                    `🔮 .wwpc sorcerer [nomor] - Sorcerer lihat role`
            },
            { quoted: message }
        );
    }
}

export default {
    handle,
    Commands: ["wwpc", "werewolfpc"],
    OnlyPremium: false,
    OnlyOwner: false,
    OnlyPrivate: true,
};