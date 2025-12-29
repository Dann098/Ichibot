import fs from "fs";
import {
  emoji_role,
  sesi,
  playerOnGame,
  playerOnRoom,
  playerExit,
  dataPlayer,
  dataPlayerById,
  getPlayerById,
  getPlayerById2,
  killWerewolf,
  killww,
  dreamySeer,
  sorcerer,
  protectGuardian,
  roleShuffle,
  roleChanger,
  roleAmount,
  roleGenerator,
  addTimer,
  startGame,
  playerHidup,
  playerMati,
  vote,
  voteResult,
  clearAllVote,
  getWinner,
  win,
  pagi,
  malam,
  skill,
  voteStart,
  voteDone,
  voting,
  run,
  run_vote,
  run_malam,
  run_pagi,
} from "../../lib/werewolf.js";
import { sendMessageWithMention } from "../../lib/utils.js";

const delay = (time) => new Promise((res) => setTimeout(res, time));

// Simpan game state di RAM
const werewolfGames = {};

async function handle(sock, messageInfo) {
  const { remoteJid, sender, isGroup, message, content, senderType } = messageInfo;

  // Hanya bisa dimainkan di grup
  if (!isGroup) {
    return await sock.sendMessage(
      remoteJid,
      { text: "❌ Game Werewolf hanya bisa dimainkan di grup!" },
      { quoted: message }
    );
  }

  const chat = remoteJid;
  sock.werewolf = sock.werewolf || werewolfGames;
  const ww = sock.werewolf;
  const value = (content || "").toLowerCase().split(" ")[0];
  const target = (content || "").split(" ")[1];

  // Helper functions
  const getName = (id) => id.split("@")[0];
  const tagUser = async (id) => `@${id.split("@")[0]}`;

  const adReply = async (chatId, text, title, desc, image, url, msg) => {
    try {
      await sock.sendMessage(
        chatId,
        {
          image: image,
          caption: text,
          mentions: ww[chat]?.player?.map((p) => p.id) || [],
        },
        { quoted: msg }
      );
    } catch (e) {
      await sock.sendMessage(chatId, { text: text }, { quoted: msg });
    }
  };

  // Inject functions ke sock untuk kompatibilitas dengan lib
  sock.tagUser = tagUser;
  sock.getName = getName;
  sock.adReply = adReply;
  sock.reply = async (id, text, quoted, opts) => {
    await sock.sendMessage(id, { text, ...opts }, { quoted });
  };

  // [ Membuat Room ]
  if (value === "create") {
    if (chat in ww) {
      return await sock.sendMessage(remoteJid, { text: "❌ Group masih dalam sesi permainan" }, { quoted: message });
    }
    if (playerOnGame(sender, ww) === true) {
      return await sock.sendMessage(remoteJid, { text: "❌ Kamu masih dalam sesi game" }, { quoted: message });
    }
    ww[chat] = {
      room: chat,
      owner: sender,
      status: false,
      iswin: null,
      cooldown: null,
      day: 0,
      time: "malem",
      player: [],
      dead: [],
      voting: false,
      seer: false,
      guardian: [],
    };
    return await sock.sendMessage(remoteJid, { text: "✅ Room berhasil dibuat!\n\nKetik *.ww join* untuk bergabung" }, { quoted: message });

    // [ Join sesi permainan ]
  } else if (value === "join") {
    if (!ww[chat]) {
      return await sock.sendMessage(remoteJid, { text: "❌ Belum ada sesi permainan" }, { quoted: message });
    }
    if (ww[chat].status === true) {
      return await sock.sendMessage(remoteJid, { text: "❌ Sesi permainan sudah dimulai" }, { quoted: message });
    }
    if (ww[chat].player.length >= 15) {
      return await sock.sendMessage(remoteJid, { text: "❌ Maaf jumlah player telah penuh (max 15)" }, { quoted: message });
    }
    if (playerOnRoom(sender, chat, ww) === true) {
      return await sock.sendMessage(remoteJid, { text: "❌ Kamu sudah join dalam room ini" }, { quoted: message });
    }
    if (playerOnGame(sender, ww) === true) {
      return await sock.sendMessage(remoteJid, { text: "❌ Kamu masih dalam sesi game lain" }, { quoted: message });
    }

    const playerData = {
      id: sender,
      number: ww[chat].player.length + 1,
      sesi: chat,
      status: false,
      role: false,
      effect: [],
      vote: 0,
      isdead: false,
      isvote: false,
    };
    ww[chat].player.push(playerData);

    let text = `\n*⌂ W E R E W O L F - P L A Y E R*\n\n`;
    const playerMentions = [];
    for (let i = 0; i < ww[chat].player.length; i++) {
      text += `${ww[chat].player[i].number}) @${ww[chat].player[i].id.split("@")[0]}\n`;
      playerMentions.push(ww[chat].player[i].id);
    }
    text += "\nJumlah player minimal adalah 5 dan maximal 15";
    text += "\n\n_Silahkan Chat Bot terlebih dahulu sebelum memainkan game ini untuk menghindari spam!_";

    try {
      const imageBuffer = fs.readFileSync("./media/malam.jpg");
      return await sock.sendMessage(
        remoteJid,
        { image: imageBuffer, caption: text.trim(), mentions: playerMentions },
        { quoted: message }
      );
    } catch (e) {
      return await sock.sendMessage(remoteJid, { text: text.trim(), mentions: playerMentions }, { quoted: message });
    }

    // [ Game Start ]
  } else if (value === "start") {
    if (!ww[chat]) {
      return await sock.sendMessage(remoteJid, { text: "❌ Belum ada sesi permainan" }, { quoted: message });
    }
    if (ww[chat].player.length === 0) {
      return await sock.sendMessage(remoteJid, { text: "❌ Room belum memiliki player" }, { quoted: message });
    }
    if (ww[chat].player.length < 5) {
      return await sock.sendMessage(remoteJid, { text: "❌ Maaf jumlah player belum memenuhi syarat (min 5)" }, { quoted: message });
    }
    if (playerOnRoom(sender, chat, ww) === false) {
      return await sock.sendMessage(remoteJid, { text: "❌ Kamu belum join dalam room ini" }, { quoted: message });
    }
    if (ww[chat].cooldown > 0) {
      if (ww[chat].time === "voting") {
        clearAllVote(chat, ww);
        addTimer(chat, ww);
        return await run_vote(sock, chat, ww);
      } else if (ww[chat].time === "malem") {
        clearAllVote(chat, ww);
        addTimer(chat, ww);
        return await run_malam(sock, chat, ww);
      } else if (ww[chat].time === "pagi") {
        clearAllVote(chat, ww);
        addTimer(chat, ww);
        return await run_pagi(sock, chat, ww);
      }
    }
    if (ww[chat].status === true) {
      return await sock.sendMessage(remoteJid, { text: "❌ Sesi permainan telah dimulai" }, { quoted: message });
    }
    if (ww[chat].owner !== sender) {
      return await sock.sendMessage(
        remoteJid,
        { text: `❌ Hanya @${ww[chat].owner.split("@")[0]} yang dapat memulai permainan`, mentions: [ww[chat].owner] },
        { quoted: message }
      );
    }

    let list1 = "";
    let list2 = "";
    const playerMentions = [];

    roleGenerator(chat, ww);
    addTimer(chat, ww);
    startGame(chat, ww);

    for (let i = 0; i < ww[chat].player.length; i++) {
      list1 += `(${ww[chat].player[i].number}) @${ww[chat].player[i].id.split("@")[0]}\n`;
      playerMentions.push(ww[chat].player[i].id);
    }
    for (let i = 0; i < ww[chat].player.length; i++) {
      const isEvil = ww[chat].player[i].role === "werewolf" || ww[chat].player[i].role === "sorcerer";
      list2 += `(${ww[chat].player[i].number}) @${ww[chat].player[i].id.split("@")[0]} ${isEvil ? `[${ww[chat].player[i].role}]` : ""}\n`;
    }

    const startText = "*⌂ W E R E W O L F - G A M E*\n\nGame telah dimulai, para player akan memerankan perannya masing masing, silahkan cek chat pribadi untuk melihat role kalian. Berhati-hatilah para warga, mungkin malam ini adalah malam terakhir untukmu";

    try {
      const imageBuffer = fs.readFileSync("./media/malam.jpg");
      await sock.sendMessage(remoteJid, { image: imageBuffer, caption: startText, mentions: playerMentions }, { quoted: message });
    } catch (e) {
      await sock.sendMessage(remoteJid, { text: startText, mentions: playerMentions }, { quoted: message });
    }

    // Kirim role ke setiap player via DM
    for (let i = 0; i < ww[chat].player.length; i++) {
      const player = ww[chat].player[i];
      if (player.isdead) continue;

      let roleText = "";
      if (player.role === "werewolf") {
        roleText = `Hai ${getName(player.id)}, Kamu telah dipilih untuk memerankan *Werewolf* ${emoji_role("werewolf")} pada permainan kali ini, silahkan pilih salah satu player yang ingin kamu makan pada malam hari ini\n*LIST PLAYER*:\n${list2}\n\nKetik *.wwpc kill nomor* untuk membunuh player`;
      } else if (player.role === "warga") {
        roleText = `*⌂ W E R E W O L F - G A M E*\n\nHai ${getName(player.id)} Peran kamu adalah *Warga Desa* ${emoji_role("warga")}, tetap waspada, mungkin *Werewolf* akan memakanmu malam ini, silakan masuk ke rumah masing masing.\n*LIST PLAYER*:\n${list1}`;
      } else if (player.role === "seer") {
        roleText = `Hai ${getName(player.id)} Kamu telah terpilih untuk menjadi *Penerawang* ${emoji_role("seer")}. Dengan sihir yang kamu punya, kamu bisa mengetahui peran pemain pilihanmu.\n*LIST PLAYER*:\n${list1}\n\nKetik *.wwpc dreamy nomor* untuk melihat role player`;
      } else if (player.role === "guardian") {
        roleText = `Hai ${getName(player.id)} Kamu terpilih untuk memerankan *Malaikat Pelindung* ${emoji_role("guardian")}, dengan kekuatan yang kamu miliki, kamu bisa melindungi para warga, silahkan pilih salah 1 player yang ingin kamu lindungi\n*LIST PLAYER*:\n${list1}\n\nKetik *.wwpc deff nomor* untuk melindungi player`;
      } else if (player.role === "sorcerer") {
        roleText = `Hai ${getName(player.id)} Kamu terpilih sebagai Penyihir ${emoji_role("sorcerer")}, dengan kekuasaan yang kamu punya, kamu bisa membuka identitas para player, silakan pilih 1 orang yang ingin kamu buka identitasnya\n*LIST PLAYER*:\n${list2}\n\nKetik *.wwpc sorcerer nomor* untuk melihat role player`;
      }

      try {
        await sock.sendMessage(player.id, { text: roleText, mentions: playerMentions });
      } catch (e) {
        console.log(`Failed to send role to ${player.id}:`, e.message);
      }
      await delay(1500);
    }

    await run(sock, chat, ww);

    // [ Voting ]
  } else if (value === "vote") {
    if (!ww[chat]) {
      return await sock.sendMessage(remoteJid, { text: "❌ Belum ada sesi permainan" }, { quoted: message });
    }
    if (ww[chat].status === false) {
      return await sock.sendMessage(remoteJid, { text: "❌ Sesi permainan belum dimulai" }, { quoted: message });
    }
    if (ww[chat].time !== "voting") {
      return await sock.sendMessage(remoteJid, { text: "❌ Sesi voting belum dimulai" }, { quoted: message });
    }
    if (playerOnRoom(sender, chat, ww) === false) {
      return await sock.sendMessage(remoteJid, { text: "❌ Kamu bukan player" }, { quoted: message });
    }
    if (dataPlayer(sender, ww).isdead === true) {
      return await sock.sendMessage(remoteJid, { text: "❌ Kamu sudah mati" }, { quoted: message });
    }
    if (!target || target.length < 1 || target.split("").length > 2) {
      return await sock.sendMessage(remoteJid, { text: "❌ Masukan nomor player" }, { quoted: message });
    }
    if (isNaN(target)) {
      return await sock.sendMessage(remoteJid, { text: "❌ Gunakan hanya nomor" }, { quoted: message });
    }
    if (dataPlayer(sender, ww).isvote === true) {
      return await sock.sendMessage(remoteJid, { text: "❌ Kamu sudah melakukan voting" }, { quoted: message });
    }
    const byId = getPlayerById2(sender, parseInt(target), ww);
    if (!byId || byId.db.isdead === true) {
      return await sock.sendMessage(remoteJid, { text: "❌ Player sudah mati" }, { quoted: message });
    }
    if (ww[chat].player.length < parseInt(target)) {
      return await sock.sendMessage(remoteJid, { text: "❌ Invalid" }, { quoted: message });
    }
    if (getPlayerById(chat, sender, parseInt(target), ww) === false) {
      return await sock.sendMessage(remoteJid, { text: "❌ Player tidak terdaftar!" }, { quoted: message });
    }
    vote(chat, parseInt(target), sender, ww);
    return await sock.sendMessage(remoteJid, { text: "✅ Vote berhasil!" }, { quoted: message });

    // [ Exit ]
  } else if (value === "exit") {
    if (!ww[chat]) {
      return await sock.sendMessage(remoteJid, { text: "❌ Tidak ada sesi permainan" }, { quoted: message });
    }
    if (playerOnRoom(sender, chat, ww) === false) {
      return await sock.sendMessage(remoteJid, { text: "❌ Kamu tidak dalam sesi permainan" }, { quoted: message });
    }
    if (ww[chat].status === true) {
      return await sock.sendMessage(remoteJid, { text: "❌ Permainan sudah dimulai, kamu tidak bisa keluar" }, { quoted: message });
    }
    playerExit(chat, sender, ww);
    return await sock.sendMessage(
      remoteJid,
      { text: `✅ @${sender.split("@")[0]} keluar dari permainan`, mentions: [sender] },
      { quoted: message }
    );

    // [ Delete Room ]
  } else if (value === "delete") {
    if (!ww[chat]) {
      return await sock.sendMessage(remoteJid, { text: "❌ Tidak ada sesi permainan" }, { quoted: message });
    }
    if (ww[chat].owner !== sender) {
      return await sock.sendMessage(
        remoteJid,
        { text: `❌ Hanya @${ww[chat].owner.split("@")[0]} yang dapat menghapus sesi permainan ini`, mentions: [ww[chat].owner] },
        { quoted: message }
      );
    }
    delete ww[chat];
    return await sock.sendMessage(remoteJid, { text: "✅ Sesi permainan berhasil dihapus" }, { quoted: message });

    // [ List Players ]
  } else if (value === "player") {
    if (!ww[chat]) {
      return await sock.sendMessage(remoteJid, { text: "❌ Tidak ada sesi permainan" }, { quoted: message });
    }
    if (playerOnRoom(sender, chat, ww) === false) {
      return await sock.sendMessage(remoteJid, { text: "❌ Kamu tidak dalam sesi permainan" }, { quoted: message });
    }
    if (ww[chat].player.length === 0) {
      return await sock.sendMessage(remoteJid, { text: "❌ Sesi permainan belum memiliki player" }, { quoted: message });
    }

    let text = "\n*⌂ W E R E W O L F - G A M E*\n\nLIST PLAYER:\n";
    const playerMentions = [];
    for (let i = 0; i < ww[chat].player.length; i++) {
      const p = ww[chat].player[i];
      text += `(${p.number}) @${p.id.split("@")[0]} ${p.isdead === true ? `☠️ ${p.role}` : ""}\n`;
      playerMentions.push(p.id);
    }

    try {
      const imageBuffer = fs.readFileSync("./media/malam.jpg");
      return await sock.sendMessage(remoteJid, { image: imageBuffer, caption: text, mentions: playerMentions }, { quoted: message });
    } catch (e) {
      return await sock.sendMessage(remoteJid, { text: text, mentions: playerMentions }, { quoted: message });
    }

    // [ Help/Info ]
  } else {
    let text = `\n*⌂ W E R E W O L F - G A M E*\n\nPermainan Sosial Yang Berlangsung Dalam Beberapa Putaran/ronde. Para Pemain Dituntut Untuk Mencari Seorang Penjahat Yang Ada Dipermainan. Para Pemain Diberi Waktu, Peran, Serta Kemampuannya Masing-masing Untuk Bermain Permainan Ini\n\n*⌂ C O M M A N D*\n`;
    text += ` • ww create\n`;
    text += ` • ww join\n`;
    text += ` • ww start\n`;
    text += ` • ww vote [nomor]\n`;
    text += ` • ww exit\n`;
    text += ` • ww delete\n`;
    text += ` • ww player\n`;
    text += `\nPermainan ini dapat dimainkan oleh 5 sampai 15 orang.`;

    try {
      const imageBuffer = fs.readFileSync("./media/malam.jpg");
      return await sock.sendMessage(remoteJid, { image: imageBuffer, caption: text }, { quoted: message });
    } catch (e) {
      return await sock.sendMessage(remoteJid, { text: text }, { quoted: message });
    }
  }
}

export default {
  handle,
  Commands: ["ww", "werewolf"],
  OnlyPremium: false,
  OnlyOwner: false,
  OnlyGroup: true,
};
