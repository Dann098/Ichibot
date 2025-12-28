/**
 * ╔══════════════════════════════════════════════╗
 * ║           ⚙️ RPG TOGGLE (OWNER ONLY)         ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command: .rpgtoggle, .rpgon, .rpgoff         ║
 * ║ Toggle RPG feature on/off                    ║
 * ╚══════════════════════════════════════════════╝
 */

import {
    isRPGEnabled,
    toggleRPG,
    setRPGEnabled,
    toggleMaintenance,
    getMaintenanceMessage,
    setMaintenanceMessage,
    disableForGroup,
    enableForGroup,
    getSettings,
    updateSettings,
} from "../../lib/rpg/settings.js";

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content, command } = messageInfo;

    const args = content.trim().split(/\s+/);
    const subCommand = args[0]?.toLowerCase();

    // Handle specific commands
    if (command === "rpgon") {
        setRPGEnabled(true);
        await sock.sendMessage(
            remoteJid,
            { text: "✅ *RPG Feature ENABLED!*\n\nSemua command RPG sekarang aktif." },
            { quoted: message }
        );
        return;
    }

    if (command === "rpgoff") {
        setRPGEnabled(false);
        await sock.sendMessage(
            remoteJid,
            { text: "❌ *RPG Feature DISABLED!*\n\nSemua command RPG sekarang nonaktif." },
            { quoted: message }
        );
        return;
    }

    // Main toggle command
    if (!subCommand || subCommand === "status") {
        const settings = getSettings();
        const statusText = `
⚙️ *RPG SETTINGS*

📊 *Status:* ${settings.enabled ? "✅ Enabled" : "❌ Disabled"}
🔧 *Maintenance:* ${settings.maintenanceMode ? "🚧 Active" : "✅ Normal"}
📈 *EXP Multiplier:* ${settings.expMultiplier}x
🎁 *Drop Multiplier:* ${settings.dropMultiplier}x
🚫 *Disabled Groups:* ${settings.disabledGroups.length}

*Commands:*
• .rpgon - Aktifkan RPG
• .rpgoff - Nonaktifkan RPG
• .rpgtoggle maint - Toggle maintenance
• .rpgtoggle group on/off - Enable/Disable di grup ini
• .rpgtoggle exp <multiplier> - Set EXP multiplier
• .rpgtoggle drop <multiplier> - Set drop multiplier
        `.trim();

        await sock.sendMessage(remoteJid, { text: statusText }, { quoted: message });
        return;
    }

    // Toggle maintenance mode
    if (subCommand === "maint" || subCommand === "maintenance") {
        const isMaint = toggleMaintenance();
        await sock.sendMessage(
            remoteJid,
            { text: `🔧 *Maintenance Mode:* ${isMaint ? "🚧 ACTIVE" : "✅ NORMAL"}\n\n${isMaint ? getMaintenanceMessage() : "RPG berjalan normal."}` },
            { quoted: message }
        );
        return;
    }

    // Set maintenance message
    if (subCommand === "maintmsg" || subCommand === "maintmessage") {
        const newMessage = args.slice(1).join(" ");
        if (!newMessage) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Format: *.rpgtoggle maintmsg <pesan>*\n\nPesan saat ini: ${getMaintenanceMessage()}` },
                { quoted: message }
            );
            return;
        }
        setMaintenanceMessage(newMessage);
        await sock.sendMessage(
            remoteJid,
            { text: `✅ Maintenance message updated!\n\nPesan baru: ${newMessage}` },
            { quoted: message }
        );
        return;
    }

    // Toggle for this group
    if (subCommand === "group") {
        const action = args[1]?.toLowerCase();
        const isGroup = remoteJid.endsWith("@g.us");

        if (!isGroup) {
            await sock.sendMessage(
                remoteJid,
                { text: "❌ Command ini hanya bisa digunakan di grup!" },
                { quoted: message }
            );
            return;
        }

        if (action === "on" || action === "enable") {
            enableForGroup(remoteJid);
            await sock.sendMessage(
                remoteJid,
                { text: "✅ RPG *ENABLED* untuk grup ini!" },
                { quoted: message }
            );
        } else if (action === "off" || action === "disable") {
            disableForGroup(remoteJid);
            await sock.sendMessage(
                remoteJid,
                { text: "❌ RPG *DISABLED* untuk grup ini!" },
                { quoted: message }
            );
        } else {
            await sock.sendMessage(
                remoteJid,
                { text: "❌ Format: *.rpgtoggle group on/off*" },
                { quoted: message }
            );
        }
        return;
    }

    // Set EXP multiplier
    if (subCommand === "exp" || subCommand === "expmulti") {
        const multiplier = parseFloat(args[1]);
        if (isNaN(multiplier) || multiplier < 0.1 || multiplier > 10) {
            await sock.sendMessage(
                remoteJid,
                { text: "❌ Format: *.rpgtoggle exp <0.1-10>*\n\nContoh: .rpgtoggle exp 2 (2x EXP)" },
                { quoted: message }
            );
            return;
        }
        updateSettings({ expMultiplier: multiplier });
        await sock.sendMessage(
            remoteJid,
            { text: `✅ EXP Multiplier set to *${multiplier}x*!` },
            { quoted: message }
        );
        return;
    }

    // Set drop multiplier
    if (subCommand === "drop" || subCommand === "dropmulti") {
        const multiplier = parseFloat(args[1]);
        if (isNaN(multiplier) || multiplier < 0.1 || multiplier > 10) {
            await sock.sendMessage(
                remoteJid,
                { text: "❌ Format: *.rpgtoggle drop <0.1-10>*\n\nContoh: .rpgtoggle drop 2 (2x drop rate)" },
                { quoted: message }
            );
            return;
        }
        updateSettings({ dropMultiplier: multiplier });
        await sock.sendMessage(
            remoteJid,
            { text: `✅ Drop Multiplier set to *${multiplier}x*!` },
            { quoted: message }
        );
        return;
    }

    // Unknown subcommand
    await sock.sendMessage(
        remoteJid,
        { text: "❌ Subcommand tidak dikenal!\n\nKetik *.rpgtoggle* untuk melihat menu." },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["rpgtoggle", "rpgon", "rpgoff", "rpgsetting", "rpgconfig"],
    OnlyPremium: false,
    OnlyOwner: true, // OWNER ONLY
};
