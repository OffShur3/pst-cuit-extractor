const { makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');
const { getLatestWaVersion, clearCachedWaVersion } = require('./wa_version');

const authDir = path.resolve(__dirname, '../../auth_info_baileys');
const dataDir = path.resolve(__dirname, '../../data');
const qrImagePath = path.join(dataDir, 'whatsapp_qr.png');

if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

let consecutiveErrors = 0;

async function iniciarSesion(forceRefreshVersion = false) {
    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const version = await getLatestWaVersion(forceRefreshVersion);

    const socketConfig = {
        auth: state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false
    };
    if (version) {
        socketConfig.version = version;
    }

    const sock = makeWASocket(socketConfig);

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect, qr } = update;

        // Generar imagen PNG del código QR
        if (qr) {
            consecutiveErrors = 0;
            try {
                await QRCode.toFile(qrImagePath, qr, {
                    width: 320,
                    margin: 1,
                    color: { dark: '#000000', light: '#FFFFFF' }
                });
                console.log("EVENT:QR_GENERATED");
            } catch (err) {
                console.error("Error al generar imagen QR:", err);
                console.log(`EVENT:ERROR:${err.message}`);
            }
        }

        if (connection === 'close') {
            const statusCode = (lastDisconnect?.error)?.output?.statusCode;
            const errMsg = lastDisconnect?.error?.message || `Desconectado (${statusCode || 'desconocido'})`;

            // Si la sesión expiró o fue deslogueada, borrar archivos y reiniciar inmediatamente
            if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
                console.log("EVENT:SESSION_EXPIRED");
                try {
                    fs.rmSync(authDir, { recursive: true, force: true });
                } catch (e) {}
                setTimeout(() => iniciarSesion(false), 500);
            } else if (statusCode === 405) {
                consecutiveErrors++;
                clearCachedWaVersion();
                if (consecutiveErrors <= 3) {
                    setTimeout(() => iniciarSesion(true), 1500);
                } else {
                    console.log(`EVENT:ERROR:WhatsApp rechazo la conexion (405): ${errMsg}`);
                    process.exit(1);
                }
            } else {
                consecutiveErrors++;
                if (consecutiveErrors <= 5) {
                    setTimeout(() => iniciarSesion(false), 1000);
                } else {
                    console.log(`EVENT:ERROR:${errMsg}`);
                    process.exit(1);
                }
            }
        } else if (connection === 'open') {
            consecutiveErrors = 0;
            const phone = sock.user ? sock.user.id.split(':')[0] : 'OK';
            console.log(`EVENT:CONNECTED:+${phone}`);
            // Limpiar la imagen del QR para que no quede residuo
            if (fs.existsSync(qrImagePath)) {
                try { fs.unlinkSync(qrImagePath); } catch (e) {}
            }
            setTimeout(() => process.exit(0), 1000);
        }
    });
}

iniciarSesion().catch((err) => {
    console.log(`EVENT:ERROR:${err.message}`);
    process.exit(1);
});
