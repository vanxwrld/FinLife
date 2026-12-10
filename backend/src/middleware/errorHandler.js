import { isConnectionError } from '../utils/errors.js';

export function errorHandler(err, _req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Terjadi kesalahan internal pada server.';

  if (isConnectionError(err)) {
    status = 503;
    message = 'Gagal terhubung ke server database. Coba beberapa saat lagi.';
  } else if (status >= 500) {
    console.error('[FinLife Backend Error]', err);
  }

  res.status(status).json({
    ok: false,
    error: message,
  });
}
