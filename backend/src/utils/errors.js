export class AppError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function isConnectionError(errOrMessage) {
  const msg =
    typeof errOrMessage === 'string'
      ? errOrMessage
      : String(errOrMessage?.message ?? errOrMessage ?? '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('fetch failed') ||
    lower.includes('network') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('etimedout') ||
    lower.includes('timeout') ||
    lower.includes('abort')
  );
}

export function mapAuthError(message = '') {
  const lower = String(message).toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek kotak masuk atau folder spam.';
  }
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return 'Email sudah dipakai. Silakan masuk.';
  }
  if (lower.includes('password should be at least')) {
    return 'Kata sandi minimal 8 karakter';
  }
  if (lower.includes('different from the old password') || lower.includes('same_password')) {
    return 'Kata sandi baru harus berbeda dari kata sandi sebelumnya.';
  }
  if (
    lower.includes('rate limit') ||
    lower.includes('security purposes') ||
    lower.includes('seconds')
  ) {
    return 'Terlalu sering meminta kode. Tunggu beberapa detik lalu coba lagi.';
  }
  if (lower.includes('expired')) {
    return 'Kode OTP sudah kedaluwarsa. Tekan "Kirim ulang kode" untuk meminta kode baru.';
  }
  if (lower.includes('otp') || lower.includes('token') || lower.includes('invalid')) {
    return 'Kode OTP salah atau sudah tidak berlaku. Periksa 6 digit kode di emailmu.';
  }
  if (isConnectionError(lower)) {
    return 'Gagal terhubung ke server database. Periksa koneksi internetmu.';
  }
  return message || 'Terjadi kesalahan pada server.';
}
