// ============================================================================
// Supabase Edge Function: admin-reset-password
// Deploy dengan: supabase functions deploy admin-reset-password
// Menyimpan SUPABASE_SERVICE_ROLE_KEY secara aman di sisi server (bukan di PC lokal).
// ============================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ResetPasswordBody {
  targetUserId?: string;
  newPassword?: string;
  requestId?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const authHeader = req.headers.get('Authorization') ?? '';

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Konfigurasi server Edge Function belum lengkap.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!authHeader.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Token otorisasi tidak ditemukan.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '').trim();
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1. Verifikasi identitas pemanggil dari JWT
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError || !userData.user) {
      return new Response(
        JSON.stringify({ error: 'Sesi pemanggil tidak valid.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Pastikan pemanggil benar-benar memiliki role 'super_admin'
    const { data: callerProfile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', userData.user.id)
      .single();

    if (profileError || callerProfile?.role !== 'super_admin') {
      return new Response(
        JSON.stringify({ error: 'Akses ditolak: hanya Super Admin yang boleh mereset kata sandi.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = (await req.json()) as ResetPasswordBody;
    const targetUserId = body.targetUserId?.trim() ?? '';
    const newPassword = body.newPassword ?? '';

    if (!targetUserId || newPassword.length < 6) {
      return new Response(
        JSON.stringify({ error: 'targetUserId dan newPassword (minimal 6 karakter) wajib diisi.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Perbarui kata sandi user target di Supabase Auth
    const { error: resetError } = await supabaseAdmin.auth.admin.updateUserById(targetUserId, {
      password: newPassword,
    });

    if (resetError) {
      return new Response(
        JSON.stringify({ error: resetError.message }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 4. Cabut sesi aktif user target agar wajib login ulang dengan password baru
    await supabaseAdmin
      .from('profiles')
      .update({ active_session_token: 'REVOKED_BY_SUPER_ADMIN' })
      .eq('id', targetUserId);

    // 5. Tandai permintaan reset sebagai 'resolved' bila berasal dari antrean
    if (body.requestId) {
      await supabaseAdmin
        .from('password_reset_requests')
        .update({
          status: 'resolved',
          resolved_by: userData.user.id,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', body.requestId);
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Kata sandi pengguna berhasil direset oleh Super Admin.' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Terjadi kesalahan server.';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
