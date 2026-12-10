import { createAuthClient, createUserSupabaseClient, supabaseAnon } from '../config/supabase.js';
import { asyncHandler, mapAuthError } from '../utils/errors.js';
import { ensureUserProfile } from '../utils/mappers.js';

function formatSession(session) {
  if (!session) return null;
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: session.expires_at ?? null,
  };
}

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  if (!email || !password) {
    return res.status(400).json({
      ok: false,
      error: 'Masukkan email dan kata sandi.',
    });
  }

  const { data, error } = await supabaseAnon.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data?.session || !data?.user) {
    return res.status(401).json({
      ok: false,
      error: mapAuthError(error?.message || 'Invalid login credentials'),
    });
  }

  const userClient = createUserSupabaseClient(data.session.access_token);
  const profile = await ensureUserProfile(userClient, data.user);

  return res.json({
    ok: true,
    session: formatSession(data.session),
    user: {
      id: data.user.id,
      email: data.user.email ?? '',
    },
    profile,
  });
});

export const signup = asyncHandler(async (req, res) => {
  const cleanName = String(req.body?.name ?? '').trim();
  const cleanUser = String(req.body?.username ?? '').trim().toLowerCase();
  const cleanEmail = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

  if (!cleanName) {
    return res.status(400).json({ ok: false, error: 'Masukkan nama lengkap.' });
  }
  if (!/^[a-z0-9_.]{3,24}$/.test(cleanUser)) {
    return res.status(400).json({
      ok: false,
      error: 'Gunakan 3–24 huruf, angka, titik, atau garis bawah untuk username.',
    });
  }

  const problems = [
    !validEmail && 'Format email tidak valid',
    password.length < 8 && 'Kata sandi minimal 8 karakter',
  ].filter(Boolean);

  if (problems.length) {
    return res.status(400).json({ ok: false, error: problems.join(' · ') });
  }

  const { data: available, error: checkErr } = await supabaseAnon.rpc(
    'is_username_available',
    { p_username: cleanUser }
  );

  if (!checkErr && available === false) {
    return res.status(409).json({
      ok: false,
      error: 'Username sudah dipakai. Username harus unik.',
    });
  }

  const { data, error } = await supabaseAnon.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        name: cleanName,
        username: cleanUser,
      },
    },
  });

  if (error) {
    return res.status(400).json({
      ok: false,
      error: mapAuthError(error.message),
    });
  }

  let profile = null;
  if (data.session?.access_token && data.user) {
    const userClient = createUserSupabaseClient(data.session.access_token);
    profile = await ensureUserProfile(userClient, data.user);
  }

  return res.status(201).json({
    ok: true,
    needsConfirmation: !data.session,
    session: formatSession(data.session),
    user: data.user
      ? {
          id: data.user.id,
          email: data.user.email ?? '',
        }
      : null,
    profile,
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = String(req.body?.refreshToken ?? '').trim();
  if (!refreshToken) {
    return res.status(400).json({ ok: false, error: 'Refresh token wajib diisi.' });
  }

  const { data, error } = await supabaseAnon.auth.refreshSession({
    refresh_token: refreshToken,
  });

  if (error || !data?.session || !data?.user) {
    return res.status(401).json({
      ok: false,
      error: mapAuthError(error?.message || 'Sesi kedaluwarsa.'),
    });
  }

  const userClient = createUserSupabaseClient(data.session.access_token);
  const profile = await ensureUserProfile(userClient, data.user);

  return res.json({
    ok: true,
    session: formatSession(data.session),
    user: {
      id: data.user.id,
      email: data.user.email ?? '',
    },
    profile,
  });
});

export const logout = asyncHandler(async (_req, res) => {
  return res.json({ ok: true });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const cleanEmail = String(req.body?.email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ ok: false, error: 'Format email tidak valid' });
  }

  const { error } = await supabaseAnon.auth.resetPasswordForEmail(cleanEmail);
  if (error) {
    return res.status(400).json({
      ok: false,
      error: mapAuthError(error.message),
    });
  }

  return res.json({ ok: true });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const cleanEmail = String(req.body?.email ?? '').trim().toLowerCase();
  const cleanOtp = String(req.body?.otp ?? '')
    .replace(/[^\d]/g, '')
    .trim();
  const password = String(req.body?.password ?? '');
  const confirm = String(req.body?.confirm ?? '');

  if (cleanOtp.length !== 6) {
    return res.status(400).json({
      ok: false,
      error: 'Masukkan 6 digit kode OTP dari email.',
    });
  }
  if (password.length < 8) {
    return res.status(400).json({
      ok: false,
      error: 'Kata sandi minimal 8 karakter',
    });
  }
  if (password !== confirm) {
    return res.status(400).json({
      ok: false,
      error: 'Kata sandi tidak sama.',
    });
  }
  if (!cleanEmail) {
    return res.status(400).json({
      ok: false,
      error: 'Email reset tidak ditemukan. Ulangi dari layar Lupa Kata Sandi.',
    });
  }

  const authClient = createAuthClient();
  const { error: otpError } = await authClient.auth.verifyOtp({
    email: cleanEmail,
    token: cleanOtp,
    type: 'recovery',
  });

  if (otpError) {
    return res.status(400).json({
      ok: false,
      error: mapAuthError(otpError.message),
    });
  }

  const { error: updateErr } = await authClient.auth.updateUser({
    password,
  });

  if (updateErr) {
    return res.status(400).json({
      ok: false,
      error: mapAuthError(updateErr.message),
    });
  }

  await authClient.auth.signOut();
  return res.json({ ok: true });
});

export const me = asyncHandler(async (req, res) => {
  const profile = await ensureUserProfile(req.supabase, req.user);
  return res.json({
    ok: true,
    user: {
      id: req.user.id,
      email: req.user.email ?? '',
    },
    profile,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const cleanName = String(req.body?.name ?? '').trim();
  const cleanUsername = String(req.body?.username ?? '').trim().toLowerCase();

  if (!cleanName) {
    return res.status(400).json({ ok: false, error: 'Nama lengkap wajib diisi.' });
  }
  if (!/^[a-z0-9_.]{3,24}$/.test(cleanUsername)) {
    return res.status(400).json({
      ok: false,
      error: 'Gunakan 3–24 huruf, angka, titik, atau garis bawah untuk username.',
    });
  }

  const currentProfile = await ensureUserProfile(req.supabase, req.user);
  if (cleanUsername !== currentProfile.username.toLowerCase()) {
    const { data: available, error: checkErr } = await supabaseAnon.rpc(
      'is_username_available',
      { p_username: cleanUsername }
    );
    if (!checkErr && available === false) {
      return res.status(409).json({
        ok: false,
        error: 'Username sudah dipakai. Username harus unik.',
      });
    }
  }

  const { data, error } = await req.supabase
    .from('profiles')
    .update({
      name: cleanName,
      username: cleanUsername,
    })
    .eq('id', req.user.id)
    .select('id, email, name, username')
    .single();

  if (error || !data) {
    return res.status(400).json({
      ok: false,
      error: error ? mapAuthError(error.message) : 'Gagal memperbarui profil.',
    });
  }

  return res.json({ ok: true, profile: data });
});

export const changePassword = asyncHandler(async (req, res) => {
  const currentPassword = String(req.body?.currentPassword ?? '');
  const newPassword = String(req.body?.newPassword ?? '');
  const confirmPassword = String(req.body?.confirmPassword ?? '');

  if (!currentPassword) {
    return res.status(400).json({
      ok: false,
      error: 'Masukkan kata sandi saat ini.',
    });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({
      ok: false,
      error: 'Kata sandi baru minimal 8 karakter.',
    });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      ok: false,
      error: 'Konfirmasi kata sandi tidak sama.',
    });
  }

  const email = req.user.email;
  if (!email) {
    return res.status(400).json({
      ok: false,
      error: 'Email akun tidak ditemukan.',
    });
  }

  const authClient = createAuthClient();
  const { error: verifyErr } = await authClient.auth.signInWithPassword({
    email,
    password: currentPassword,
  });

  if (verifyErr) {
    return res.status(401).json({
      ok: false,
      error: 'Kata sandi saat ini salah.',
    });
  }

  const { error: updateErr } = await authClient.auth.updateUser({
    password: newPassword,
  });

  if (updateErr) {
    return res.status(400).json({
      ok: false,
      error: mapAuthError(updateErr.message),
    });
  }

  await authClient.auth.signOut();
  return res.json({ ok: true });
});
