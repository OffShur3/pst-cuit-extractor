const { fetchLatestWaWebVersion, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const fs = require('fs');
const path = require('path');

const cachePath = path.resolve(__dirname, '../../data/wa_web_version.json');
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

function clearCachedWaVersion() {
    try {
        if (fs.existsSync(cachePath)) {
            fs.unlinkSync(cachePath);
        }
    } catch (_) {}
}

async function getLatestWaVersion(forceRefresh = false) {
    if (!forceRefresh && fs.existsSync(cachePath)) {
        try {
            const cached = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
            if (
                Array.isArray(cached.version) &&
                cached.version.length === 3 &&
                typeof cached.updatedAt === 'number' &&
                (Date.now() - cached.updatedAt) < CACHE_TTL_MS
            ) {
                return cached.version;
            }
        } catch (_) {}
    }

    let version = null;
    try {
        const waRes = await fetchLatestWaWebVersion({});
        if (waRes && Array.isArray(waRes.version) && waRes.isLatest) {
            version = waRes.version;
        }
    } catch (_) {}

    if (!version) {
        try {
            const baileysRes = await fetchLatestBaileysVersion({});
            if (baileysRes && Array.isArray(baileysRes.version)) {
                version = baileysRes.version;
            }
        } catch (_) {}
    }

    if (version) {
        try {
            fs.mkdirSync(path.dirname(cachePath), { recursive: true });
            fs.writeFileSync(cachePath, JSON.stringify({ version, updatedAt: Date.now() }), 'utf-8');
        } catch (_) {}
    }

    return version;
}

module.exports = { getLatestWaVersion, clearCachedWaVersion };
