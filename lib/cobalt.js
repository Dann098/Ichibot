import axios from "axios";
import yts from "yt-search";

/**
 * Cobalt API - Free YouTube Audio Downloader
 * API Instances from: https://instances.cobalt.best/
 * Docs: https://github.com/imputnet/cobalt/blob/main/docs/api.md
 * Updated: December 2025
 */

// Working Cobalt instances from instances.cobalt.best (sorted by score)
const COBALT_INSTANCES = [
    "https://cobalt-backend.canine.tools",  // 84%
    "https://kityune.imput.net",            // 76%
    "https://blossom.imput.net",            // 76%
    "https://capi.3kh0.net",                // 76%
    "https://nachos.imput.net",             // 72%
    "https://sunny.imput.net",              // 72%
    "https://cobalt-api.meowing.de"         // 48%
];

/**
 * Download audio dari YouTube menggunakan Cobalt API
 * @param {string} url - YouTube URL
 * @returns {Promise<object>} - { success, url, filename }
 */
async function downloadFromCobalt(url) {
    let lastError = null;

    for (const instance of COBALT_INSTANCES) {
        try {
            console.log(`[Cobalt] Trying instance: ${instance}`);

            const response = await axios.post(
                instance,
                {
                    url: url,
                    downloadMode: "audio",
                    audioFormat: "mp3",
                    audioBitrate: "128"
                },
                {
                    headers: {
                        "Accept": "application/json",
                        "Content-Type": "application/json",
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
                    },
                    timeout: 30000
                }
            );

            const data = response.data;
            console.log("[Cobalt] Response status:", data.status);

            if (data.status === "tunnel" || data.status === "redirect") {
                return {
                    success: true,
                    url: data.url,
                    filename: data.filename || "audio.mp3"
                };
            } else if (data.status === "picker" && data.picker && data.picker.length > 0) {
                // Ambil audio dari picker
                const audioItem = data.picker.find(p => p.type === "audio") || data.picker[0];
                return {
                    success: true,
                    url: audioItem.url,
                    filename: data.filename || "audio.mp3"
                };
            } else if (data.status === "error") {
                console.log(`[Cobalt] Error from ${instance}:`, data.error);
                throw new Error(data.error?.code || "Unknown error");
            }
        } catch (error) {
            const errMsg = error.response?.data?.error?.code || error.message;
            console.log(`[Cobalt] Instance ${instance} failed:`, errMsg);
            lastError = error;
            continue;
        }
    }

    return {
        success: false,
        error: lastError?.response?.data?.error?.code || lastError?.message || "All Cobalt instances failed"
    };
}

/**
 * Search YouTube dan download audio
 * @param {string} query - Search query atau YouTube URL
 */
async function play(query) {
    try {
        if (!query) {
            return { success: false, message: "Query is required" };
        }

        let videoUrl = query;
        let videoInfo = null;

        // Cek apakah input adalah URL
        const isUrl = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/i.test(query);

        if (!isUrl) {
            // Search dulu kalau bukan URL
            console.log("[Cobalt] Searching for:", query);
            const search = await yts(query);
            const video = search.videos[0];
            if (!video) {
                return { success: false, message: "Video not found" };
            }
            videoUrl = video.url;
            videoInfo = {
                title: video.title,
                author: video.author?.name || "Unknown",
                duration: video.timestamp,
                views: video.views,
                thumbnail: video.thumbnail
            };
            console.log("[Cobalt] Found video:", video.title);
        } else {
            // Kalau URL, coba get info
            try {
                const videoId = videoUrl.match(/(?:v=|youtu\.be\/)([^&?]+)/)?.[1];
                if (videoId) {
                    const search = await yts({ videoId });
                    if (search) {
                        videoInfo = {
                            title: search.title,
                            author: search.author?.name || "Unknown",
                            duration: search.timestamp,
                            views: search.views,
                            thumbnail: search.thumbnail
                        };
                    }
                }
            } catch (e) {
                console.log("[Cobalt] Could not fetch video info:", e.message);
            }
        }

        // Download dari Cobalt
        const result = await downloadFromCobalt(videoUrl);

        if (!result.success) {
            return { success: false, message: result.error };
        }

        return {
            success: true,
            metadata: videoInfo || {
                title: result.filename?.replace(/\.[^/.]+$/, "") || "Unknown",
                author: "Unknown",
                duration: "N/A",
                views: "N/A",
                thumbnail: null
            },
            download: {
                url: result.url,
                filename: result.filename
            }
        };

    } catch (error) {
        console.error("[Cobalt] Error:", error);
        return {
            success: false,
            message: error.message
        };
    }
}

export const CobaltAPI = { play, downloadFromCobalt };
export default CobaltAPI;
