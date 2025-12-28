/**
 * ╔══════════════════════════════════════════════╗
 * ║           🎮 RPG TOOLS PLUGIN                ║
 * ╠══════════════════════════════════════════════╣
 * ║ Bot Name   : Ichibot                         ║
 * ║ Command    : .tools                          ║
 * ╚══════════════════════════════════════════════╝
 */

import { isRegistered, getTools } from "../../lib/rpg/index.js";

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender } = messageInfo;

    // Cek apakah user sudah terdaftar
    if (!isRegistered(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    const response = getTools(sender);

    await sock.sendMessage(
        remoteJid,
        { text: response },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["tools"],
    OnlyPremium: false,
    OnlyOwner: false,
};
