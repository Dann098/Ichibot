/*
⚠️ PERINGATAN:
Script ini **TIDAK BOLEH DIPERJUALBELIKAN** dalam bentuk apa pun!

╔══════════════════════════════════════════════╗
║                🛠️ INFORMASI SCRIPT           ║
╠══════════════════════════════════════════════╣
║ 📦 Version   : 1.0.0                         ║
║ 👨‍💻 Developer  : Ichi                         ║
║ 🌐 Base       : Autoresbot (Open Source)     ║
║ 💻 Bot Name   : Ichibot                      ║
╚══════════════════════════════════════════════╝

📌 Script ini menggunakan base Autoresbot yang Open Source
Dimodifikasi oleh Ichi untuk Ichibot
*/

import os from "os";
import chalk from "chalk";
import figlet from "figlet";
import axios from "axios";
import config from "../config.js";
import { success, danger } from "../lib/utils.js";
import { connectToWhatsApp } from "../lib/connection.js";

const TERMINAL_WIDTH = process.stdout.columns || 45; // Default ke 45 jika tidak tersedia
const ALIGNMENT_PADDING = 5;

const horizontalLine = (length = TERMINAL_WIDTH, char = "=") =>
  char.repeat(length);

let cachedIP = null;

const getPublicIP = async () => {
  if (cachedIP) {
    return cachedIP;
  }

  const ipServices = [
    "https://api.ipify.org?format=json",
    "https://ipv4.icanhazip.com",
    "https://ifconfig.me/ip",
  ];

  for (const url of ipServices) {
    try {
      const response = await axios.get(url);

      let ip;
      if (
        response.data &&
        typeof response.data === "object" &&
        response.data.ip
      ) {
        ip = response.data.ip;
      } else if (typeof response.data === "string") {
        ip = response.data.trim();
      }

      if (ip) {
        cachedIP = ip;
        return cachedIP;
      }
    } catch (error) {
      // Lanjut ke URL berikutnya jika gagal
      continue;
    }
  }

  throw new Error("Tidak dapat mengambil IP publik dari semua layanan");
};

const getServerSpecs = async () => ({
  hostname: os.hostname(),
  platform: os.platform(),
  arch: os.arch(),
  totalMemory: `${(os.totalmem() / 1024 ** 3).toFixed(2)} GB`,
  freeMemory: `${(os.freemem() / 1024 ** 3).toFixed(2)} GB`,
  uptime: `${(os.uptime() / 3600).toFixed(2)} hours`,
  publicIp: await getPublicIP(),
  mode: config.mode,
});

const getStatusApikey = async () => {
  // API Key check disabled - tidak menggunakan API autoresbot
  return chalk.yellow("Tidak Aktif (Mandiri)");
};

async function showServerInfo(e = {}) {
  const { title: t = "ICHIBOT", borderChar: o = "=", color: i = "cyan" } = e,
    n = {
      horizontalLayout: TERMINAL_WIDTH > 40 ? "default" : "fitted",
      width: Math.min(TERMINAL_WIDTH - 4, 40),
    },
    a = await getServerSpecs(),
    s = await getStatusApikey();
  // Removed API key 403 check - bot berjalan mandiri tanpa autoresbot
  const r = [
    "◧ Hostname",
    "◧ Platform",
    "◧ Architecture",
    "◧ Total Memory",
    "◧ Free Memory",
    "◧ Uptime",
    "◧ Public IP",
    "◧ Mode",
  ],
    l = Object.values(a),
    c = Math.max(...r.map((e) => e.length)),
    u = r
      .map((e, t) => `${chalk.green(e.padEnd(c + ALIGNMENT_PADDING))}: ${l[t]}`)
      .join("\n");
  return console.log(
    `\n${chalk[i](horizontalLine(TERMINAL_WIDTH, o))}\n${chalk[i](
      figlet.textSync(t, n)
    )}\n${chalk[i](horizontalLine(TERMINAL_WIDTH, o))}\n\n${chalk.yellow.bold(
      "◧ Info Script :"
    )}\n${chalk.green("Version Sc:")} Ichibot ${global.version}\n${chalk.green(
      "API Key :"
    )} ${s}\n${chalk.yellow.bold("------------------")}\n${chalk.yellow.bold(
      "◧ Server Specifications :"
    )}\n${u}\n\n${chalk[i](horizontalLine(TERMINAL_WIDTH, o))}\n${chalk[i].bold(
      " ◧ Thank you for using this script! ◧ "
    )}\n${chalk[i](horizontalLine(TERMINAL_WIDTH, o))}\n`
  );
}

async function start_app() {
  await showServerInfo();

  connectToWhatsApp();
}
export { showServerInfo, start_app, getServerSpecs };
