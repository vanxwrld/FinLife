import { createUserSupabaseClient, supabaseAnon } from '../config/supabase.js';
import { isConnectionError } from '../utils/errors.js';

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        ok: false,
        error: 'Sesi tidak ditemukan. Silakan masuk kembali.',
      });
    }

    const accessToken = authHeader.slice(7).trim();
    if (!accessToken) {
      return res.status(401).json({
        ok: false,
        error: 'Token tidak valid. Silakan masuk kembali.',
      });
    }

    const { data, error } = await supabaseAnon.auth.getUser(accessToken);
    if (error) {
      if (isConnectionError(error.message)) {
        return res.status(503).json({
          ok: false,
          error: 'Layanan autentikasi sedang tidak dapat dijangkau. Coba lagi.',
        });
      }
      return res.status(401).json({
        ok: false,
        error: 'Sesi telah kedaluwarsa. Silakan masuk kembali.',
      });
    }

    if (!data?.user) {
      return res.status(401).json({
        ok: false,
        error: 'Sesi telah kedaluwarsa. Silakan masuk kembali.',
      });
    }

    req.user = data.user;
    req.accessToken = accessToken;
    req.supabase = createUserSupabaseClient(accessToken);
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function requireGroupAdmin(req, res, next) {
  try {
    const groupId = String(req.params?.groupId ?? req.body?.groupId ?? '').trim();
    if (!groupId) {
      return res.status(400).json({
        ok: false,
        error: 'ID grup wajib diisi.',
      });
    }

    const { data, error } = await req.supabase
      .from('group_members')
      .select('role')
      .eq('group_id', groupId)
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) {
      if (isConnectionError(error.message)) {
        return res.status(503).json({
          ok: false,
          error: 'Gagal terhubung ke server database.',
        });
      }
      return res.status(500).json({ ok: false, error: error.message });
    }

    if (!data) {
      return res.status(403).json({
        ok: false,
        error: 'Kamu bukan anggota grup ini.',
      });
    }

    if (data.role !== 'admin') {
      return res.status(403).json({
        ok: false,
        error: 'Hanya admin grup yang memiliki izin untuk melakukan aksi ini.',
      });
    }

    req.groupRole = data.role;
    return next();
  } catch (err) {
    return next(err);
  }
}
