/**
 * ╔══════════════════════════════════════════════╗
 * ║           ⚙️ RPG SETTINGS                    ║
 * ╠══════════════════════════════════════════════╣
 * ║ RPG feature toggle and settings              ║
 * ╚══════════════════════════════════════════════╝
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SETTINGS_FILE = path.join(__dirname, "../../database/rpg_settings.json");

// Default settings
const DEFAULT_SETTINGS = {
    enabled: true,              // RPG feature enabled/disabled
    maintenanceMode: false,     // Maintenance mode (shows message but disabled)
    maintenanceMessage: "⚙️ RPG sedang dalam maintenance. Mohon tunggu!",
    disabledGroups: [],         // List of group JIDs where RPG is disabled
    enabledGroups: [],          // If not empty, only these groups have RPG enabled
    maxLevel: 100,              // Maximum player level
    expMultiplier: 1.0,         // Global EXP multiplier
    dropMultiplier: 1.0,        // Global drop rate multiplier
};

let settings = { ...DEFAULT_SETTINGS };

/**
 * Load settings from file
 */
function loadSettings() {
    try {
        if (fs.existsSync(SETTINGS_FILE)) {
            const data = fs.readFileSync(SETTINGS_FILE, "utf-8");
            settings = { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
        } else {
            saveSettings();
        }
    } catch (error) {
        console.error("[RPG Settings] Error loading settings:", error);
        settings = { ...DEFAULT_SETTINGS };
    }
    return settings;
}

/**
 * Check RPG enabled and send message if disabled
 * Use this in RPG plugins at the start of handle function
 * @param {Object} sock - Socket
 * @param {Object} messageInfo - Message info with remoteJid and message
 * @returns {boolean} - true if RPG is enabled, false if disabled
 */
async function checkRPGEnabled(sock, messageInfo) {
    const { remoteJid, message } = messageInfo;

    // Check global enabled
    if (!settings.enabled) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ *RPG sedang dinonaktifkan!*\n\nHubungi owner untuk info lebih lanjut." },
            { quoted: message }
        );
        return false;
    }

    // Check maintenance mode
    if (settings.maintenanceMode) {
        await sock.sendMessage(
            remoteJid,
            { text: settings.maintenanceMessage },
            { quoted: message }
        );
        return false;
    }

    // Check if group is disabled
    if (remoteJid.endsWith("@g.us")) {
        if (settings.disabledGroups.includes(remoteJid)) {
            await sock.sendMessage(
                remoteJid,
                { text: "❌ *RPG dinonaktifkan di grup ini!*" },
                { quoted: message }
            );
            return false;
        }

        // If enabledGroups is set, only allow those groups
        if (settings.enabledGroups.length > 0 && !settings.enabledGroups.includes(remoteJid)) {
            await sock.sendMessage(
                remoteJid,
                { text: "❌ *RPG tidak aktif di grup ini!*" },
                { quoted: message }
            );
            return false;
        }
    }

    return true;
}

/**
 * Save settings to file
 */
function saveSettings() {
    try {
        const dir = path.dirname(SETTINGS_FILE);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));
    } catch (error) {
        console.error("[RPG Settings] Error saving settings:", error);
    }
}

/**
 * Check if RPG is enabled globally
 */
function isRPGEnabled() {
    return settings.enabled && !settings.maintenanceMode;
}

/**
 * Check if RPG is enabled for a specific group
 * @param {string} groupJid - Group JID
 */
function isRPGEnabledForGroup(groupJid) {
    if (!settings.enabled) return false;
    if (settings.maintenanceMode) return false;

    // If enabledGroups is set, only allow those groups
    if (settings.enabledGroups.length > 0) {
        return settings.enabledGroups.includes(groupJid);
    }

    // Check disabled groups
    if (settings.disabledGroups.includes(groupJid)) {
        return false;
    }

    return true;
}

/**
 * Toggle RPG enabled/disabled
 */
function toggleRPG() {
    settings.enabled = !settings.enabled;
    saveSettings();
    return settings.enabled;
}

/**
 * Set RPG enabled/disabled
 */
function setRPGEnabled(enabled) {
    settings.enabled = enabled;
    saveSettings();
    return settings.enabled;
}

/**
 * Toggle maintenance mode
 */
function toggleMaintenance() {
    settings.maintenanceMode = !settings.maintenanceMode;
    saveSettings();
    return settings.maintenanceMode;
}

/**
 * Get maintenance message
 */
function getMaintenanceMessage() {
    return settings.maintenanceMessage;
}

/**
 * Set maintenance message
 */
function setMaintenanceMessage(message) {
    settings.maintenanceMessage = message;
    saveSettings();
}

/**
 * Disable RPG for a group
 */
function disableForGroup(groupJid) {
    if (!settings.disabledGroups.includes(groupJid)) {
        settings.disabledGroups.push(groupJid);
        saveSettings();
    }
}

/**
 * Enable RPG for a group
 */
function enableForGroup(groupJid) {
    const index = settings.disabledGroups.indexOf(groupJid);
    if (index > -1) {
        settings.disabledGroups.splice(index, 1);
        saveSettings();
    }
}

/**
 * Get current settings
 */
function getSettings() {
    return { ...settings };
}

/**
 * Update settings
 */
function updateSettings(newSettings) {
    settings = { ...settings, ...newSettings };
    saveSettings();
    return settings;
}

// Load settings on module import
loadSettings();

export {
    loadSettings,
    saveSettings,
    checkRPGEnabled,
    isRPGEnabled,
    isRPGEnabledForGroup,
    toggleRPG,
    setRPGEnabled,
    toggleMaintenance,
    getMaintenanceMessage,
    setMaintenanceMessage,
    disableForGroup,
    enableForGroup,
    getSettings,
    updateSettings,
};

export default {
    isRPGEnabled,
    isRPGEnabledForGroup,
    toggleRPG,
    setRPGEnabled,
    toggleMaintenance,
    getMaintenanceMessage,
    getSettings,
};
