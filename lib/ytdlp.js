import Innertube from "youtubei.js";
import yts from "yt-search";

/**
 * YouTube downloader using youtubei.js
 * Pure JavaScript - no Python or external tools needed!
 */

let innertube = null;

async function getInnertube() {
    if (!innertube) {
        // Create with visitor data to bypass login requirement
        innertube = await Innertube.create({
            generate_session_locally: true,
            retrieve_player: true
        });
    }
    return innertube;
}

/**
 * Get audio stream info from YouTube
 * @param {string} videoUrl - YouTube video URL
 * @returns {Promise<{url: string, title: string, info: object}>}
 */
export async function getAudioInfo(videoUrl) {
    try {
        console.log("[YouTubei] Getting audio info for:", videoUrl);

        const yt = await getInnertube();

        // Extract video ID from URL
        const videoId = videoUrl.match(/(?:v=|youtu\.be\/)([^&?]+)/)?.[1];
        if (!videoId) {
            throw new Error("Invalid YouTube URL");
        }

        const info = await yt.getBasicInfo(videoId, 'IOS');  // Use iOS client to bypass some restrictions

        // Get audio format
        const format = info.chooseFormat({ type: 'audio', quality: 'best' });

        if (!format) {
            throw new Error("No audio format available");
        }

        return {
            success: true,
            url: format.decipher(yt.session.player),
            title: info.basic_info.title,
            author: info.basic_info.author,
            duration: info.basic_info.duration,
            thumbnail: info.basic_info.thumbnail?.[0]?.url
        };
    } catch (error) {
        console.error("[YouTubei] Error:", error.message);
        throw error;
    }
}

/**
 * Download audio as stream using different client
 * @param {string} videoUrl - YouTube video URL
 */
export async function downloadAudioStream(videoUrl) {
    try {
        console.log("[YouTubei] Downloading audio stream for:", videoUrl);

        const yt = await getInnertube();

        const videoId = videoUrl.match(/(?:v=|youtu\.be\/)([^&?]+)/)?.[1];
        if (!videoId) {
            throw new Error("Invalid YouTube URL");
        }

        // Try with different clients
        const clients = ['IOS', 'ANDROID', 'WEB'];
        let lastError;

        for (const client of clients) {
            try {
                console.log(`[YouTubei] Trying client: ${client}`);

                const info = await yt.getBasicInfo(videoId, client);

                const stream = await info.download({
                    type: 'audio',
                    quality: 'best',
                    format: 'mp4'
                });

                // Collect chunks into buffer
                const chunks = [];
                for await (const chunk of stream) {
                    chunks.push(chunk);
                }

                console.log(`[YouTubei] Success with client: ${client}`);
                return Buffer.concat(chunks);
            } catch (e) {
                console.log(`[YouTubei] Client ${client} failed:`, e.message);
                lastError = e;
                continue;
            }
        }

        throw lastError;
    } catch (error) {
        console.error("[YouTubei] Download error:", error.message);
        throw error;
    }
}

/**
 * Search YouTube and get video info
 * @param {string} query - Search query
 * @returns {Promise<object>}
 */
export async function searchVideo(query) {
    const search = await yts(query);
    const video = search.videos[0];
    if (!video) {
        throw new Error("Video not found");
    }
    return {
        title: video.title,
        author: video.author?.name || "Unknown",
        duration: video.timestamp,
        views: video.views,
        thumbnail: video.thumbnail,
        url: video.url
    };
}

export default { getAudioInfo, downloadAudioStream, searchVideo };
