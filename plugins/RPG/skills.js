/**
 * ╔══════════════════════════════════════════════╗
 * ║           ⚡ SKILLS COMMAND                  ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command: .skills, .skill, .setskill          ║
 * ║ View and equip active skills                 ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, checkRPGEnabled } from "../../lib/rpg/index.js";
import {
    getUnlockedPassives,
    getUnlockedActives,
    getSkill,
    formatSkillInfo,
    SHOP_ACTIVE_SKILLS,
    SHOP_PASSIVE_SKILLS,
} from "../../lib/rpg/skills.js";

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content, command } = messageInfo;

    // Cek apakah RPG aktif
    if (!await checkRPGEnabled(sock, messageInfo)) return;

    // Cek registrasi
    if (!rpgDB.hasUser(sender)) {
        await sock.sendMessage(
            remoteJid,
            { text: "⚠️ Kamu belum terdaftar! Ketik *.rpg <nama>* untuk mendaftar." },
            { quoted: message }
        );
        return;
    }

    const user = rpgDB.getUser(sender);
    const args = content.trim().split(/\s+/);

    // Handle setskill command
    if (command === "setskill" || args[0]?.toLowerCase() === "set") {
        const skillId = args[1]?.toLowerCase() || args[0]?.toLowerCase();
        await handleSetSkill(sock, remoteJid, message, sender, user, skillId);
        return;
    }

    // Handle unsetskill
    if (args[0]?.toLowerCase() === "unset" || args[0]?.toLowerCase() === "remove") {
        const slot = parseInt(args[1]) || 1;
        await handleUnsetSkill(sock, remoteJid, message, sender, user, slot);
        return;
    }

    // Show skills overview
    await showSkills(sock, remoteJid, message, user);
}

async function showSkills(sock, remoteJid, message, user) {
    const raceId = user.race?.id || "human";
    const level = user.level || 1;

    // Get unlocked skills
    const passives = getUnlockedPassives(raceId, level);
    const actives = getUnlockedActives(raceId, level);
    const equippedActives = user.skills?.active || [];
    const learnedSkills = user.skills?.learned || [];
    const purchasedPassives = user.skills?.passives || [];

    let text = `⚡ *SKILLS - ${user.name}*\n\n`;
    text += `🎭 Race: ${user.race?.name || "Unknown"}\n`;
    text += `📊 Level: ${level}\n\n`;

    // Show passive skills (auto-active)
    text += `*🔮 PASSIVE SKILLS (Auto-aktif):*\n`;
    if (passives.length > 0) {
        for (const skill of passives) {
            text += `• ${skill.name} - ${skill.description}\n`;
        }
    } else {
        text += `_Belum ada passive skill_\n`;
    }

    // Show purchased passives
    if (purchasedPassives.length > 0) {
        text += `\n*📚 PURCHASED PASSIVES:*\n`;
        for (const skillId of purchasedPassives) {
            const skill = SHOP_PASSIVE_SKILLS[skillId];
            if (skill) {
                text += `• ${skill.name} - ${skill.description}\n`;
            }
        }
    }

    // Show equipped active skills
    text += `\n*⚡ ACTIVE SKILLS (Equipped):*\n`;
    for (let i = 0; i < 3; i++) {
        const skillId = equippedActives[i];
        if (skillId) {
            const skill = getSkill(skillId);
            text += `${i + 1}. ${skill?.name || skillId} - ${skill?.description || "???"}\n`;
        } else {
            text += `${i + 1}. _Kosong_\n`;
        }
    }

    // Show available active skills
    text += `\n*📖 AVAILABLE ACTIVE SKILLS:*\n`;
    let hasAvailable = false;

    // Race actives
    for (const skill of actives) {
        if (!equippedActives.includes(skill.id)) {
            hasAvailable = true;
            text += `• \`${skill.id}\` - ${skill.name} (Lv.${skill.level})\n`;
        }
    }

    // Learned shop skills
    for (const skillId of learnedSkills) {
        const skill = SHOP_ACTIVE_SKILLS[skillId];
        if (skill && !equippedActives.includes(skillId)) {
            hasAvailable = true;
            text += `• \`${skillId}\` - ${skill.name}\n`;
        }
    }

    if (!hasAvailable) {
        text += `_Semua skill sudah di-equip atau belum unlock_\n`;
    }

    text += `\n📝 Equip skill: *.setskill <skill_id>*`;
    text += `\n📝 Unequip: *.skill unset <slot 1-3>*`;
    text += `\n📝 Beli skill: *.store skills*`;

    await sock.sendMessage(remoteJid, { text }, { quoted: message });
}

async function handleSetSkill(sock, remoteJid, message, sender, user, skillId) {
    if (!skillId) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Format: *.setskill <skill_id>*\n\nLihat skill tersedia di *.skills*" },
            { quoted: message }
        );
        return;
    }

    const raceId = user.race?.id || "human";
    const level = user.level || 1;

    // Check if skill is available
    const raceActives = getUnlockedActives(raceId, level);
    const learnedSkills = user.skills?.learned || [];

    const isRaceSkill = raceActives.some(s => s.id === skillId);
    const isLearnedSkill = learnedSkills.includes(skillId) && SHOP_ACTIVE_SKILLS[skillId];

    if (!isRaceSkill && !isLearnedSkill) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Skill \`${skillId}\` tidak tersedia!\n\nMungkin belum unlock atau belum dibeli.` },
            { quoted: message }
        );
        return;
    }

    // Check if already equipped
    const equippedActives = user.skills?.active || [];
    if (equippedActives.includes(skillId)) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Skill \`${skillId}\` sudah di-equip!` },
            { quoted: message }
        );
        return;
    }

    // Check if slots full
    if (equippedActives.length >= 3) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Slot skill penuh! (Max 3)\n\nUnequip dulu dengan *.skill unset <slot>*` },
            { quoted: message }
        );
        return;
    }

    // Equip skill
    equippedActives.push(skillId);
    rpgDB.setField(sender, "skills.active", equippedActives);
    await rpgDB.save();

    const skill = getSkill(skillId);
    await sock.sendMessage(
        remoteJid,
        { text: `✅ Berhasil memasang skill *${skill?.name || skillId}*!\n\nSlot ${equippedActives.length}/3` },
        { quoted: message }
    );
}

async function handleUnsetSkill(sock, remoteJid, message, sender, user, slot) {
    const equippedActives = user.skills?.active || [];

    if (slot < 1 || slot > 3) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Slot harus 1, 2, atau 3!" },
            { quoted: message }
        );
        return;
    }

    if (!equippedActives[slot - 1]) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Slot ${slot} sudah kosong!` },
            { quoted: message }
        );
        return;
    }

    const removedSkill = equippedActives[slot - 1];
    equippedActives.splice(slot - 1, 1);
    rpgDB.setField(sender, "skills.active", equippedActives);
    await rpgDB.save();

    const skill = getSkill(removedSkill);
    await sock.sendMessage(
        remoteJid,
        { text: `✅ Berhasil melepas skill *${skill?.name || removedSkill}* dari slot ${slot}!` },
        { quoted: message }
    );
}

export default {
    handle,
    Commands: ["skills", "skill", "setskill"],
    OnlyPremium: false,
    OnlyOwner: false,
};
