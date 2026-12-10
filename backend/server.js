import 'dotenv/config';
import app from './src/app.js';

const PORT = Number(process.env.PORT) || 3000;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[FinLife Backend] Server Supabase API aktif di port ${PORT}`);
});

function shutdown(signal) {
  console.log(`\n[FinLife Backend] Menerima ${signal}, menutup server...`);
  server.close(() => {
    console.log('[FinLife Backend] Server ditutup.');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
