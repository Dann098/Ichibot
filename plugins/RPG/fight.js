/**
 * ╔══════════════════════════════════════════════╗
 * ║           ⚔️ RPG FIGHT (PvP) PLUGIN          ║
 * ╠══════════════════════════════════════════════╣
 * ║ Command    : .fight @user [taruhan]          ║
 * ║ Cooldown   : 10 menit                        ║
 * ║ Features   : Challenge, Skills, Equipment    ║
 * ╚══════════════════════════════════════════════╝
 */

import { rpgDB, formatNumber, formatDuration, checkRPGEnabled } from "../../lib/rpg/index.js";
import { getElementMultiplier, ELEMENTS } from "../../lib/rpg/combat.js";
import { findUser } from "../../lib/users.js";
import { calculateEquipmentStats, getEquipment } from "../../lib/rpg/equipment.js";
import { calculatePassiveEffects, getSkill, getUnlockedActives } from "../../lib/rpg/skills.js";

const COOLDOWN = 10 * 60 * 1000; // 10 menit
const MIN_LEVEL = 5;
const CHALLENGE_TIMEOUT = 60 * 1000; // 60 detik

// Store pending challenges - key: remoteJid, value: challenge data
const pendingChallenges = new Map();

// Store skill usage in battle
const battleState = new Map();

/**
 * Cek apakah sender adalah target dari challenge
 */
function isSenderTheTarget(sender, challenge) {
    if (challenge.target === sender) return true;

    const senderUser = findUser(sender);
    if (senderUser) {
        const [, userData] = senderUser;
        if (userData.aliases?.includes(challenge.target)) return true;
    }

    const targetUser = findUser(challenge.target);
    if (targetUser) {
        const [, userData] = targetUser;
        if (userData.aliases?.includes(sender)) return true;
    }

    return false;
}

async function handle(sock, messageInfo) {
    const { remoteJid, message, sender, content, mentionedJid, isQuoted, quotedMessage, command } = messageInfo;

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

    // Cek level minimum
    if (user.level < MIN_LEVEL) {
        await sock.sendMessage(
            remoteJid,
            { text: `⚠️ Level minimum untuk PvP: *Level ${MIN_LEVEL}*\n\nLevel kamu: ${user.level}` },
            { quoted: message }
        );
        return;
    }

    // Cek HP cukup
    if (user.health < 30) {
        await sock.sendMessage(
            remoteJid,
            { text: `❤️ HP kamu terlalu rendah (${user.health}/${user.maxHealth})!\n\nGunakan *.heal* terlebih dahulu.` },
            { quoted: message }
        );
        return;
    }

    // ═══════════════════════════════════════════════════
    // USE SKILL COMMAND
    // ═══════════════════════════════════════════════════
    if (args[0]?.toLowerCase() === "skill" || args[0]?.toLowerCase() === "use") {
        await handleSkillUse(sock, remoteJid, message, sender, user, args.slice(1));
        return;
    }

    // ═══════════════════════════════════════════════════
    // ACCEPT CHALLENGE
    // ═══════════════════════════════════════════════════
    if (args[0]?.toLowerCase() === "accept" || args[0]?.toLowerCase() === "terima") {
        const challenge = pendingChallenges.get(remoteJid);

        if (!challenge || !isSenderTheTarget(sender, challenge)) {
            await sock.sendMessage(
                remoteJid,
                { text: "❌ Tidak ada tantangan untukmu saat ini." },
                { quoted: message }
            );
            return;
        }

        if (Date.now() > challenge.expiry) {
            pendingChallenges.delete(remoteJid);
            await sock.sendMessage(
                remoteJid,
                { text: "⏰ Tantangan sudah kadaluarsa!" },
                { quoted: message }
            );
            return;
        }

        pendingChallenges.delete(remoteJid);
        await executeFight(sock, remoteJid, message, challenge.challenger, sender, challenge.bet);
        return;
    }

    // ═══════════════════════════════════════════════════
    // DECLINE CHALLENGE
    // ═══════════════════════════════════════════════════
    if (args[0]?.toLowerCase() === "decline" || args[0]?.toLowerCase() === "tolak") {
        const challenge = pendingChallenges.get(remoteJid);

        if (!challenge || !isSenderTheTarget(sender, challenge)) {
            await sock.sendMessage(
                remoteJid,
                { text: "❌ Tidak ada tantangan untukmu saat ini." },
                { quoted: message }
            );
            return;
        }

        pendingChallenges.delete(remoteJid);
        await sock.sendMessage(
            remoteJid,
            { text: `❌ @${sender.split("@")[0]} menolak tantangan!`, mentions: [sender] },
            { quoted: message }
        );
        return;
    }

    // ═══════════════════════════════════════════════════
    // CREATE CHALLENGE
    // ═══════════════════════════════════════════════════

    // Cek cooldown
    const now = Date.now();
    const lastFight = user.cooldowns?.duel || 0;
    if (now < lastFight) {
        const remaining = lastFight - now;
        await sock.sendMessage(
            remoteJid,
            { text: `⏰ Kamu masih kelelahan dari duel sebelumnya!\n\nTunggu *${formatDuration(remaining)}* lagi.` },
            { quoted: message }
        );
        return;
    }

    // Get target
    let targetJid = null;
    let betAmount = 0;

    if (mentionedJid && mentionedJid.length > 0) {
        targetJid = mentionedJid[0];
        const betArg = args.find(a => !a.includes("@") && !isNaN(parseInt(a)));
        if (betArg) betAmount = parseInt(betArg);
    } else if (isQuoted && quotedMessage?.sender) {
        targetJid = quotedMessage.sender;
        if (args[0] && !isNaN(parseInt(args[0]))) {
            betAmount = parseInt(args[0]);
        }
    }

    if (!targetJid) {
        await sock.sendMessage(
            remoteJid,
            {
                text: `⚔️ *PVP FIGHT*\n\nCara pakai:\n• .fight @user - tantang duel\n• .fight @user 1000 - duel dengan taruhan\n• .fight accept - terima tantangan\n• .fight decline - tolak tantangan\n• .fight skill <id> - gunakan skill saat duel\n\n📊 Level minimum: ${MIN_LEVEL}\n⏰ Cooldown: 10 menit`
            },
            { quoted: message }
        );
        return;
    }

    // Can't fight yourself
    if (targetJid === sender) {
        await sock.sendMessage(
            remoteJid,
            { text: "❌ Kamu tidak bisa menantang dirimu sendiri!" },
            { quoted: message }
        );
        return;
    }

    // Check if target is registered
    console.log(`[Fight Debug] Looking up target: ${targetJid}`);
    const targetFound = rpgDB.hasUser(targetJid);
    console.log(`[Fight Debug] Target found: ${targetFound}`);

    if (!targetFound) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Target belum terdaftar di RPG!\n\n_Debug: JID = ${targetJid}_` },
            { quoted: message }
        );
        return;
    }

    const target = rpgDB.getUser(targetJid);

    // Check target level
    if (target.level < MIN_LEVEL) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Target harus minimal Level ${MIN_LEVEL}!\n\nLevel target: ${target.level}` },
            { quoted: message }
        );
        return;
    }

    // Check bet amount
    if (betAmount > 0) {
        if (user.money < betAmount) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Money kamu tidak cukup untuk taruhan!\n\n💰 Money: ${formatNumber(user.money)}\n💸 Taruhan: ${formatNumber(betAmount)}` },
                { quoted: message }
            );
            return;
        }
        if (target.money < betAmount) {
            await sock.sendMessage(
                remoteJid,
                { text: `❌ Target tidak punya cukup money untuk taruhan!` },
                { quoted: message }
            );
            return;
        }
    }

    // Cek apakah sudah ada challenge aktif
    if (pendingChallenges.has(remoteJid)) {
        const existing = pendingChallenges.get(remoteJid);
        if (Date.now() < existing.expiry) {
            await sock.sendMessage(
                remoteJid,
                { text: "⚠️ Sudah ada tantangan aktif di grup ini!\n\nTunggu tantangan sebelumnya selesai atau kadaluarsa." },
                { quoted: message }
            );
            return;
        }
    }

    // Create challenge
    pendingChallenges.set(remoteJid, {
        challenger: sender,
        target: targetJid,
        bet: betAmount,
        expiry: Date.now() + CHALLENGE_TIMEOUT,
    });

    // Get equipment info
    const userEquip = calculateEquipmentStats(user.equipped || {});
    const targetEquip = calculateEquipmentStats(target.equipped || {});

    const userEmoji = ELEMENTS[user.race?.element]?.emoji || "⚪";
    const targetEmoji = ELEMENTS[target.race?.element]?.emoji || "⚪";

    // Get active skills
    const userSkills = user.skills?.active || [];
    const targetSkills = target.skills?.active || [];

    let challengeMsg = `
╭───「 ⚔️ *PVP CHALLENGE* 」───
│
│ ${userEmoji} *${user.name}* (Lv.${user.level})
│ ⚔️ DMG: ${(user.strength || 10) + userEquip.damage} | 🛡️ DEF: ${(user.defense || 5) + userEquip.defense}
│ ⚡ Skills: ${userSkills.length}/3
│ menantang
│ ${targetEmoji} *${target.name}* (Lv.${target.level})
│ ⚔️ DMG: ${(target.strength || 10) + targetEquip.damage} | 🛡️ DEF: ${(target.defense || 5) + targetEquip.defense}
│ ⚡ Skills: ${targetSkills.length}/3`;

    if (betAmount > 0) {
        challengeMsg += `\n│\n│ 💰 Taruhan: ${formatNumber(betAmount)}`;
    }

    challengeMsg += `
│
│ ⏰ Timeout: 60 detik
│
│ @${targetJid.split("@")[0]}, ketik:
│ • *.fight accept* untuk menerima
│ • *.fight decline* untuk menolak
│
╰───────────────────`;

    await sock.sendMessage(
        remoteJid,
        { text: challengeMsg, mentions: [targetJid] },
        { quoted: message }
    );

    setTimeout(() => {
        if (pendingChallenges.has(remoteJid)) {
            const challenge = pendingChallenges.get(remoteJid);
            if (challenge.target === targetJid && challenge.challenger === sender) {
                pendingChallenges.delete(remoteJid);
            }
        }
    }, CHALLENGE_TIMEOUT);
}

/**
 * Handle skill use during battle
 */
async function handleSkillUse(sock, remoteJid, message, sender, user, args) {
    const skillId = args[0]?.toLowerCase();

    if (!skillId) {
        // Show available skills
        const equippedSkills = user.skills?.active || [];
        const raceActives = getUnlockedActives(user.race?.id || "human", user.level);

        let text = `⚡ *SKILLS TERSEDIA*\n\n`;
        text += `*Equipped Active Skills:*\n`;

        for (let i = 0; i < equippedSkills.length; i++) {
            const skill = getSkill(equippedSkills[i]);
            text += `${i + 1}. \`${equippedSkills[i]}\` - ${skill?.name || "?"}\n`;
            text += `   📝 ${skill?.description || "-"}\n`;
            text += `   ⏰ CD: ${skill?.cooldown || 0} turns | 🔮 Mana: ${skill?.mana || 0}\n`;
        }

        if (equippedSkills.length === 0) {
            text += `_Tidak ada skill equipped_\n`;
            text += `\nEquip skill di *.skills* lalu *.setskill <id>*\n`;
        }

        text += `\n📝 Gunakan: *.fight skill <skill_id>*`;

        await sock.sendMessage(remoteJid, { text }, { quoted: message });
        return;
    }

    // Check if skill is equipped
    const equippedSkills = user.skills?.active || [];
    if (!equippedSkills.includes(skillId)) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Skill \`${skillId}\` tidak di-equip!\n\nEquip dulu di *.setskill ${skillId}*` },
            { quoted: message }
        );
        return;
    }

    const skill = getSkill(skillId);
    if (!skill) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Skill \`${skillId}\` tidak ditemukan!` },
            { quoted: message }
        );
        return;
    }

    // Check mana
    const manaCost = skill.mana || 0;
    if ((user.mana || 50) < manaCost) {
        await sock.sendMessage(
            remoteJid,
            { text: `❌ Mana tidak cukup!\n\n🔮 Mana: ${user.mana || 50}/${user.maxMana || 50}\n💫 Butuh: ${manaCost}` },
            { quoted: message }
        );
        return;
    }

    // Use skill
    rpgDB.decrementField(sender, "mana", manaCost);

    // Apply skill effect
    let effectText = "";
    const effect = skill.effect || {};

    if (effect.heal) {
        const healAmount = effect.heal;
        rpgDB.incrementField(sender, "health", healAmount);
        effectText = `❤️ +${healAmount} HP`;
    } else if (effect.healPercent) {
        const healAmount = Math.floor(user.maxHealth * effect.healPercent);
        rpgDB.incrementField(sender, "health", healAmount);
        effectText = `❤️ +${healAmount} HP (${Math.round(effect.healPercent * 100)}%)`;
    } else if (effect.damageBonus) {
        effectText = `⚔️ +${Math.round(effect.damageBonus * 100)}% damage next attack`;
    } else if (effect.defenseBonus) {
        effectText = `🛡️ +${Math.round(effect.defenseBonus * 100)}% defense`;
    } else if (effect.guaranteedCrit) {
        effectText = `💥 Next attack is guaranteed crit!`;
    } else {
        effectText = skill.description || "Skill activated!";
    }

    await rpgDB.save();

    await sock.sendMessage(
        remoteJid,
        { text: `⚡ *${skill.name}* diaktifkan!\n\n${effectText}\n\n🔮 Mana: -${manaCost}` },
        { quoted: message }
    );
}

/**
 * Execute the actual fight with skills and equipment
 */
async function executeFight(sock, remoteJid, message, challengerJid, targetJid, betAmount) {
    const challenger = rpgDB.getUser(challengerJid);
    const target = rpgDB.getUser(targetJid);

    // Set cooldown for both
    rpgDB.setCooldown(challengerJid, "duel", COOLDOWN);
    rpgDB.setCooldown(targetJid, "duel", COOLDOWN);

    const challengerElement = challenger.race?.element || "neutral";
    const targetElement = target.race?.element || "neutral";
    const challengerEmoji = ELEMENTS[challengerElement]?.emoji || "⚪";
    const targetEmoji = ELEMENTS[targetElement]?.emoji || "⚪";

    // Get equipment stats
    const challengerEquip = calculateEquipmentStats(challenger.equipped || {});
    const targetEquip = calculateEquipmentStats(target.equipped || {});

    // Get passive effects
    const challengerPassives = calculatePassiveEffects(challenger.race?.id, challenger.level, challenger.skills?.passives || []);
    const targetPassives = calculatePassiveEffects(target.race?.id, target.level, target.skills?.passives || []);

    // Calculate total speed (base + equipment + passives)
    const challengerSpeed = (challenger.speed || 10) + (challengerEquip.speed || 0) + Math.floor((challengerPassives.speedBonus || 0) * 10);
    const targetSpeed = (target.speed || 10) + (targetEquip.speed || 0) + Math.floor((targetPassives.speedBonus || 0) * 10);

    // Determine who attacks first based on speed
    const challengerFirst = challengerSpeed >= targetSpeed;

    // Show stats with speed
    battleLog.push(`⚔️ *DUEL DIMULAI!*\n`);
    battleLog.push(`${challengerEmoji} *${challenger.name}*`);
    battleLog.push(`❤️ ${challengerHP} | ⚔️ ${(challenger.strength || 10) + challengerEquip.damage} | 🛡️ ${(challenger.defense || 5) + challengerEquip.defense} | 💨 ${challengerSpeed}`);
    battleLog.push(`vs`);
    battleLog.push(`${targetEmoji} *${target.name}*`);
    battleLog.push(`❤️ ${targetHP} | ⚔️ ${(target.strength || 10) + targetEquip.damage} | 🛡️ ${(target.defense || 5) + targetEquip.defense} | 💨 ${targetSpeed}`);
    battleLog.push(``);

    // Show who attacks first
    if (challengerFirst) {
        battleLog.push(`💨 ${challenger.name} lebih cepat! Menyerang duluan.`);
    } else {
        battleLog.push(`💨 ${target.name} lebih cepat! Menyerang duluan.`);
    }

    // Element matchup
    const challengerMultiplier = getElementMultiplier(challengerElement, targetElement);
    const targetMultiplier = getElementMultiplier(targetElement, challengerElement);

    if (challengerMultiplier > 1) {
        battleLog.push(`${challengerEmoji} memiliki keunggulan element! (+${Math.round((challengerMultiplier - 1) * 100)}%)`);
    }
    if (targetMultiplier > 1) {
        battleLog.push(`${targetEmoji} memiliki keunggulan element! (+${Math.round((targetMultiplier - 1) * 100)}%)`);
    }

    let turn = 0;
    const maxTurns = 15;

    // Active Skills setup
    const challengerSkills = (challenger.skills?.active || []).map(id => getSkill(id)).filter(s => s);
    const targetSkills = (target.skills?.active || []).map(id => getSkill(id)).filter(s => s);
    const skillCooldownsCost = {
        challenger: { cds: {}, mana: challenger.mana ?? challenger.maxMana ?? 50 },
        target: { cds: {}, mana: target.mana ?? target.maxMana ?? 50 }
    };

    // Helper function for one player's attack
    const executeAttack = (attacker, defender, attackerJid, defenderHP, attackerEmoji, defenderEmoji, attackerEquip, defenderEquip, attackerPassives, defenderPassives, attackerSkills, attackerMultiplier, attackerKey) => {
        let skill = null;
        let effect = {};

        // Find available skill
        for (const s of attackerSkills) {
            if (!skillCooldownsCost[attackerKey].cds[s.id] && skillCooldownsCost[attackerKey].mana >= (s.mana || 0)) {
                skill = s;
                break;
            }
        }

        if (skill) {
            skillCooldownsCost[attackerKey].mana -= (skill.mana || 0);
            skillCooldownsCost[attackerKey].cds[skill.id] = (skill.cooldown || 3);
            effect = skill.effect || {};
        }

        // Calculate damage
        const dmgResult = calculatePvPDamageEnhanced(
            attacker, defender, attackerMultiplier,
            attackerEquip, defenderEquip,
            attackerPassives, defenderPassives,
            effect
        );

        let newDefenderHP = defenderHP;
        let newAttackerHP = attackerKey === 'challenger' ? challengerHP : targetHP;
        let stunTarget = false;
        let blockNextHit = false;

        // Handle Heal Skill
        if (effect.heal) {
            const healAmount = effect.heal;
            newAttackerHP = Math.min(attacker.maxHealth || 100, newAttackerHP + healAmount);
            battleLog.push(`${attackerEmoji} ⚡${skill.name}: ✨ +${healAmount} HP`);
        } else if (effect.teamHeal) {
            const healAmount = Math.floor((attacker.maxHealth || 100) * effect.teamHeal);
            newAttackerHP = Math.min(attacker.maxHealth || 100, newAttackerHP + healAmount);
            battleLog.push(`${attackerEmoji} ⚡${skill.name}: ✨ +${healAmount} HP`);
        } else {
            newDefenderHP -= dmgResult.damage;

            let atkLog = `${attackerEmoji} `;
            if (skill) atkLog += `⚡${skill.name}: `;
            if (dmgResult.isCrit) atkLog += `💥CRIT! `;
            atkLog += `→ -${dmgResult.damage}`;
            if (dmgResult.lifeSteal > 0) {
                atkLog += ` (♻️+${dmgResult.lifeSteal})`;
                newAttackerHP = Math.min(attacker.maxHealth || 100, newAttackerHP + dmgResult.lifeSteal);
            }
            battleLog.push(atkLog);
        }

        if (effect.stun) stunTarget = true;
        if (effect.blockHit) blockNextHit = true;

        return { newDefenderHP, newAttackerHP, stunTarget, blockNextHit };
    };

    let challengerStunned = false;
    let targetStunned = false;

    while (challengerHP > 0 && targetHP > 0 && turn < maxTurns) {
        turn++;
        battleLog.push(`\n*Turn ${turn}*`);

        // Decrease Cooldowns
        for (const id in skillCooldownsCost.challenger.cds) if (skillCooldownsCost.challenger.cds[id] > 0) skillCooldownsCost.challenger.cds[id]--;
        for (const id in skillCooldownsCost.target.cds) if (skillCooldownsCost.target.cds[id] > 0) skillCooldownsCost.target.cds[id]--;

        if (challengerFirst) {
            // Challenger attacks first
            if (!challengerStunned) {
                const result = executeAttack(challenger, target, challengerJid, targetHP, challengerEmoji, targetEmoji, challengerEquip, targetEquip, challengerPassives, targetPassives, challengerSkills, challengerMultiplier, 'challenger');
                targetHP = result.newDefenderHP;
                challengerHP = result.newAttackerHP;
                targetStunned = result.stunTarget;
            } else {
                battleLog.push(`😵 ${challenger.name} masih STUNNED!`);
                challengerStunned = false;
            }

            if (targetHP <= 0) break;

            // Target attacks second
            if (!targetStunned) {
                const result = executeAttack(target, challenger, targetJid, challengerHP, targetEmoji, challengerEmoji, targetEquip, challengerEquip, targetPassives, challengerPassives, targetSkills, targetMultiplier, 'target');
                challengerHP = result.newDefenderHP;
                targetHP = result.newAttackerHP;
                challengerStunned = result.stunTarget;
            } else {
                battleLog.push(`😵 ${target.name} masih STUNNED!`);
                targetStunned = false;
            }
        } else {
            // Target attacks first
            if (!targetStunned) {
                const result = executeAttack(target, challenger, targetJid, challengerHP, targetEmoji, challengerEmoji, targetEquip, challengerEquip, targetPassives, challengerPassives, targetSkills, targetMultiplier, 'target');
                challengerHP = result.newDefenderHP;
                targetHP = result.newAttackerHP;
                challengerStunned = result.stunTarget;
            } else {
                battleLog.push(`😵 ${target.name} masih STUNNED!`);
                targetStunned = false;
            }

            if (challengerHP <= 0) break;

            // Challenger attacks second
            if (!challengerStunned) {
                const result = executeAttack(challenger, target, challengerJid, targetHP, challengerEmoji, targetEmoji, challengerEquip, targetEquip, challengerPassives, targetPassives, challengerSkills, challengerMultiplier, 'challenger');
                targetHP = result.newDefenderHP;
                challengerHP = result.newAttackerHP;
                targetStunned = result.stunTarget;
            } else {
                battleLog.push(`😵 ${challenger.name} masih STUNNED!`);
                challengerStunned = false;
            }
        }
    }

    // Determine winner
    const challengerWon = targetHP <= 0 || (challengerHP > targetHP);
    const winnerJid = challengerWon ? challengerJid : targetJid;
    const loserJid = challengerWon ? targetJid : challengerJid;
    const winner = challengerWon ? challenger : target;
    const loser = challengerWon ? target : challenger;

    battleLog.push(`\n${"─".repeat(20)}`);
    battleLog.push(`\n🏆 *${winner.name} MENANG!*`);
    battleLog.push(`\n${challengerEmoji} ${challenger.name}: ${Math.max(0, challengerHP)} HP`);
    battleLog.push(`${targetEmoji} ${target.name}: ${Math.max(0, targetHP)} HP`);

    // Apply results
    rpgDB.incrementField(winnerJid, "stats.duelsWon", 1);
    rpgDB.incrementField(loserJid, "stats.duelsLost", 1);
    rpgDB.incrementField(winnerJid, "stats.totalDuels", 1);
    rpgDB.incrementField(loserJid, "stats.totalDuels", 1);

    // Update HP
    rpgDB.setField(challengerJid, "health", Math.max(1, Math.floor(challengerHP)));
    rpgDB.setField(targetJid, "health", Math.max(1, Math.floor(targetHP)));

    // Handle bet
    if (betAmount > 0) {
        rpgDB.incrementField(winnerJid, "money", betAmount);
        rpgDB.decrementField(loserJid, "money", betAmount);
        battleLog.push(`\n💰 ${winner.name} mendapatkan ${formatNumber(betAmount)} money!`);
    }

    // EXP rewards
    const expReward = Math.floor(50 + loser.level * 5);
    rpgDB.addExp(winnerJid, expReward);
    battleLog.push(`📈 +${expReward} EXP untuk pemenang!`);

    // ═══════════════════════════════════════════════════
    // MMR CALCULATION
    // ═══════════════════════════════════════════════════
    const winnerMMR = winner.mmr || 1000;
    const loserMMR = loser.mmr || 1000;

    // ELO-style MMR calculation
    const expectedScoreWinner = 1 / (1 + Math.pow(10, (loserMMR - winnerMMR) / 400));
    const expectedScoreLoser = 1 / (1 + Math.pow(10, (winnerMMR - loserMMR) / 400));

    // K-factor (higher for newer players)
    const kFactorWinner = winnerMMR < 1500 ? 40 : (winnerMMR < 2500 ? 30 : 20);
    const kFactorLoser = loserMMR < 1500 ? 40 : (loserMMR < 2500 ? 30 : 20);

    // Level difference bonus/penalty
    const levelDiff = (loser.level || 1) - (winner.level || 1);
    const levelBonus = Math.max(-10, Math.min(10, levelDiff)); // -10 to +10 bonus

    // Calculate MMR changes
    let mmrGain = Math.round(kFactorWinner * (1 - expectedScoreWinner) + levelBonus);
    let mmrLoss = Math.round(kFactorLoser * expectedScoreLoser);

    // Ensure minimum gains/losses
    mmrGain = Math.max(5, mmrGain);
    mmrLoss = Math.min(mmrLoss, loserMMR - 1); // Can't go below 1 MMR
    mmrLoss = Math.max(5, mmrLoss);

    const newWinnerMMR = winnerMMR + mmrGain;
    const newLoserMMR = Math.max(1, loserMMR - mmrLoss);

    // Get rank names
    const getRankName = (mmr) => {
        if (mmr >= 4000) return "👑 Challenger";
        if (mmr >= 3500) return "🔴 Grandmaster";
        if (mmr >= 3000) return "🟣 Master";
        if (mmr >= 2500) return "💎 Diamond";
        if (mmr >= 2000) return "🔵 Platinum";
        if (mmr >= 1500) return "🟡 Gold";
        if (mmr >= 1000) return "⚪ Silver";
        if (mmr >= 500) return "🟤 Bronze";
        return "🪨 Iron";
    };

    // Check for rank up/down
    const winnerOldRank = getRankName(winnerMMR);
    const winnerNewRank = getRankName(newWinnerMMR);
    const loserOldRank = getRankName(loserMMR);
    const loserNewRank = getRankName(newLoserMMR);

    // Apply MMR
    rpgDB.setField(winnerJid, "mmr", newWinnerMMR);
    rpgDB.setField(loserJid, "mmr", newLoserMMR);

    battleLog.push(`\n📊 *MMR Changes:*`);
    battleLog.push(`${winner.name}: ${winnerMMR} → ${newWinnerMMR} (+${mmrGain})`);
    battleLog.push(`${loser.name}: ${loserMMR} → ${newLoserMMR} (-${mmrLoss})`);

    // Rank up notification
    if (winnerOldRank !== winnerNewRank) {
        battleLog.push(`\n🎉 *${winner.name} RANK UP!*\n${winnerOldRank} → ${winnerNewRank}`);
    }
    if (loserOldRank !== loserNewRank) {
        battleLog.push(`\n📉 *${loser.name} RANK DOWN!*\n${loserOldRank} → ${loserNewRank}`);
    }

    await rpgDB.save();

    // Send battle log
    await sock.sendMessage(remoteJid, { text: battleLog.join("\n") }, { quoted: message });
}

/**
 * Calculate PvP damage with equipment and skills
 */
function calculatePvPDamageEnhanced(attacker, defender, elementMultiplier, attackerEquip, defenderEquip, attackerPassives, defenderPassives, skillEffect = {}) {
    // Base damage from strength + equipment
    let baseDamage = (attacker.strength || 10) + attackerEquip.damage;

    // Level bonus
    baseDamage += Math.floor((attacker.level || 1) * 0.5);

    // Passive damage bonus
    if (attackerPassives.damageBonus) {
        baseDamage *= (1 + attackerPassives.damageBonus);
    }
    if (attackerPassives.allStats) {
        baseDamage *= (1 + attackerPassives.allStats);
    }

    // Skill damage bonus
    if (skillEffect.damageBonus) baseDamage *= (1 + skillEffect.damageBonus);
    if (skillEffect.damageMultiplier) baseDamage *= skillEffect.damageMultiplier;

    // Specific elements
    const playerElement = attacker.race?.element || "neutral";
    if (skillEffect[`${playerElement}Damage`]) {
        baseDamage *= (1 + skillEffect[`${playerElement}Damage`]);
    }

    // Crit calculation
    let critChance = 0.15 + (attackerEquip.critChance || 0) + (attackerPassives.critChance || 0);
    if (skillEffect.critBonus) critChance += skillEffect.critBonus;
    if (skillEffect.guaranteedCrit) critChance = 1.0;

    const isCrit = Math.random() < critChance;
    if (isCrit) {
        let critMultiplier = 1.5 + (attackerPassives.critDamage || 0);
        baseDamage *= critMultiplier;
    }

    // Defense calculation
    let defense = (defender.defense || 5) + defenderEquip.defense;
    if (defenderPassives.defenseBonus) {
        defense *= (1 + defenderPassives.defenseBonus);
    }

    // Skill Ignore Defense
    if (skillEffect.ignoreDefense) {
        defense *= (1 - skillEffect.ignoreDefense);
    }

    // Variance
    const variance = 0.85 + Math.random() * 0.3;

    // Final damage
    let finalDamage = Math.max(1, Math.floor((baseDamage * elementMultiplier * variance) - (defense * 0.3)));

    // Skill Multi-hit
    if (skillEffect.multiHit) {
        finalDamage *= skillEffect.multiHit;
    }

    // Life steal from passives + active
    let lifeStealPercent = attackerPassives.lifeSteal || 0;
    if (skillEffect.lifeStealAttack) lifeStealPercent += skillEffect.lifeStealAttack;

    let lifeSteal = 0;
    if (lifeStealPercent > 0) {
        lifeSteal = Math.floor(finalDamage * lifeStealPercent);
    }

    return { damage: finalDamage, isCrit, lifeSteal, skillUsed: null };
}

export default {
    handle,
    Commands: ["fight", "duel", "pvp"],
    OnlyPremium: false,
    OnlyOwner: false,
};
