import { createEphemeralSupabaseClient, supabase } from '@/lib/supabaseClient';
import { EMPTY_SOCIAL_LINKS } from '@/utils/socialLinks';
import type {
  CitizenshipStatus,
  EducationLevel,
  PasswordResetRequest,
  ResetRequestStatus,
  SignInInput,
  SignUpInput,
  UserBiodata,
  UserGender,
  UserProfile,
  UserRole,
  UserSocialLinks,
} from '@/types/auth';

interface ResetRequestRow {
  id: string;
  email: string;
  user_id: string | null;
  attempt_count: number;
  status: ResetRequestStatus;
  note: string;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
}

interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  nip_unit: string;
  role: UserRole;
  active_session_token: string | null;
  last_active_at: string | null;
  biodata?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

const PROFILE_EXTENDED_COLUMNS =
  'id, email, full_name, nip_unit, role, active_session_token, last_active_at, biodata, created_at, updated_at';
const PROFILE_SELECT_COLUMNS =
  'id, email, full_name, nip_unit, role, active_session_token, last_active_at, created_at, updated_at';
const PROFILE_CORE_COLUMNS = 'id, email, full_name, nip_unit, role, created_at, updated_at';

export interface AuthActionResult<T = null> {
  success: boolean;
  data: T | null;
  message: string;
  needsEmailConfirmation?: boolean;
}

function parseGender(value: unknown): UserGender {
  if (value === 'Laki-laki' || value === 'Perempuan') {
    return value;
  }
  return '';
}

function parseCitizenship(value: unknown): CitizenshipStatus {
  if (value === 'WNI' || value === 'WNA') {
    return value;
  }
  return '';
}

const VALID_EDUCATION_LEVELS: EducationLevel[] = [
  'SMA/SMK',
  'D1',
  'D2',
  'D3',
  'D4/S1',
  'S2',
  'S3',
  'Lainnya',
];

function parseEducationLevel(value: unknown): EducationLevel {
  if (typeof value === 'string' && VALID_EDUCATION_LEVELS.includes(value as EducationLevel)) {
    return value as EducationLevel;
  }
  return '';
}

function parseSocialLinks(raw: unknown): UserSocialLinks {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...EMPTY_SOCIAL_LINKS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    linkedin: typeof obj.linkedin === 'string' ? obj.linkedin : '',
    instagram: typeof obj.instagram === 'string' ? obj.instagram : '',
    facebook: typeof obj.facebook === 'string' ? obj.facebook : '',
    twitterX: typeof obj.twitterX === 'string' ? obj.twitterX : '',
    website: typeof obj.website === 'string' ? obj.website : '',
  };
}

function buildBiodataPayload(biodata: UserBiodata): Record<string, unknown> {
  const cleanFullName = biodata.fullName.trim();
  const cleanNipUnit = biodata.nipUnit.trim();
  const cleanUnitKerja = biodata.unitKerja.trim();

  return {
    full_name: cleanFullName,
    nickname: biodata.nickname.trim(),
    nip_unit: cleanNipUnit,
    unit_kerja: cleanUnitKerja,
    jabatan: biodata.jabatan.trim(),
    phone: biodata.phone.trim(),
    gender: biodata.gender,
    birth_date: biodata.birthDate.trim(),
    citizenship: biodata.citizenship,
    education_level: biodata.educationLevel,
    education_major: biodata.educationMajor.trim(),
    education_institution: biodata.educationInstitution.trim(),
    graduation_year: biodata.graduationYear.trim(),
    address: biodata.address.trim(),
    province: biodata.province.trim(),
    city: biodata.city.trim(),
    district: biodata.district.trim(),
    subdistrict: biodata.subdistrict.trim(),
    social_links: {
      linkedin: biodata.socialLinks.linkedin.trim(),
      instagram: biodata.socialLinks.instagram.trim(),
      facebook: biodata.socialLinks.facebook.trim(),
      twitterX: biodata.socialLinks.twitterX.trim(),
      website: biodata.socialLinks.website.trim(),
    },
  };
}

function extractMetadataBiodata(
  metadata: Record<string, unknown> | null | undefined
): Partial<UserBiodata> {
  if (!metadata || typeof metadata !== 'object') {
    return {};
  }
  return {
    fullName: typeof metadata.full_name === 'string' ? metadata.full_name : undefined,
    nickname: typeof metadata.nickname === 'string' ? metadata.nickname : '',
    nipUnit: typeof metadata.nip_unit === 'string' ? metadata.nip_unit : undefined,
    unitKerja: typeof metadata.unit_kerja === 'string' ? metadata.unit_kerja : '',
    jabatan: typeof metadata.jabatan === 'string' ? metadata.jabatan : '',
    phone: typeof metadata.phone === 'string' ? metadata.phone : '',
    gender: parseGender(metadata.gender),
    birthDate: typeof metadata.birth_date === 'string' ? metadata.birth_date : '',
    citizenship: parseCitizenship(metadata.citizenship),
    educationLevel: parseEducationLevel(metadata.education_level),
    educationMajor: typeof metadata.education_major === 'string' ? metadata.education_major : '',
    educationInstitution:
      typeof metadata.education_institution === 'string' ? metadata.education_institution : '',
    graduationYear: typeof metadata.graduation_year === 'string' ? metadata.graduation_year : '',
    address: typeof metadata.address === 'string' ? metadata.address : '',
    province: typeof metadata.province === 'string' ? metadata.province : '',
    city: typeof metadata.city === 'string' ? metadata.city : '',
    district: typeof metadata.district === 'string' ? metadata.district : '',
    subdistrict: typeof metadata.subdistrict === 'string' ? metadata.subdistrict : '',
    socialLinks: parseSocialLinks(metadata.social_links),
  };
}

function parseRole(rawRole: unknown): UserRole {
  const normalized = String(rawRole ?? '').trim().toLowerCase();
  if (normalized === 'super_admin') {
    return 'super_admin';
  }
  if (normalized === 'admin') {
    return 'admin';
  }
  return 'user';
}

function mapResetRequestRow(row: ResetRequestRow): PasswordResetRequest {
  return {
    id: row.id,
    email: row.email,
    userId: row.user_id,
    attemptCount: row.attempt_count,
    status: row.status,
    note: row.note,
    resolvedBy: row.resolved_by,
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
  };
}

function mapProfileRow(
  row: Partial<ProfileRow> & { id: string; email: string },
  userMetadata?: Record<string, unknown>,
  appMetadata?: Record<string, unknown>
): UserProfile {
  const rowMeta = extractMetadataBiodata(row.biodata);
  const authMeta = extractMetadataBiodata(userMetadata);

  const pickString = (a?: string, b?: string): string => (a && a.trim() ? a : (b ?? ''));

  const roleCandidates: UserRole[] = [
    parseRole(row.role),
    parseRole(appMetadata?.role),
    parseRole(userMetadata?.role),
  ];
  const resolvedRole: UserRole = roleCandidates.includes('super_admin')
    ? 'super_admin'
    : roleCandidates.includes('admin')
      ? 'admin'
      : 'user';
  const nowIso = new Date().toISOString();

  const mergedSocial: UserSocialLinks = {
    linkedin: pickString(authMeta.socialLinks?.linkedin, rowMeta.socialLinks?.linkedin),
    instagram: pickString(authMeta.socialLinks?.instagram, rowMeta.socialLinks?.instagram),
    facebook: pickString(authMeta.socialLinks?.facebook, rowMeta.socialLinks?.facebook),
    twitterX: pickString(authMeta.socialLinks?.twitterX, rowMeta.socialLinks?.twitterX),
    website: pickString(authMeta.socialLinks?.website, rowMeta.socialLinks?.website),
  };

  const unitKerja = pickString(authMeta.unitKerja, rowMeta.unitKerja);
  const rawNip = row.nip_unit || authMeta.nipUnit || rowMeta.nipUnit || '';
  const cleanedNip =
    unitKerja && rawNip.endsWith(` — ${unitKerja}`)
      ? rawNip.slice(0, -(unitKerja.length + 3)).trim()
      : rawNip.trim();

  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name || authMeta.fullName || rowMeta.fullName || '',
    nickname: pickString(authMeta.nickname, rowMeta.nickname),
    nipUnit: cleanedNip,
    unitKerja,
    jabatan: pickString(authMeta.jabatan, rowMeta.jabatan),
    phone: pickString(authMeta.phone, rowMeta.phone),
    gender: authMeta.gender || rowMeta.gender || '',
    birthDate: pickString(authMeta.birthDate, rowMeta.birthDate),
    citizenship: authMeta.citizenship || rowMeta.citizenship || '',
    educationLevel: authMeta.educationLevel || rowMeta.educationLevel || '',
    educationMajor: pickString(authMeta.educationMajor, rowMeta.educationMajor),
    educationInstitution: pickString(authMeta.educationInstitution, rowMeta.educationInstitution),
    graduationYear: pickString(authMeta.graduationYear, rowMeta.graduationYear),
    address: pickString(authMeta.address, rowMeta.address),
    province: pickString(authMeta.province, rowMeta.province),
    city: pickString(authMeta.city, rowMeta.city),
    district: pickString(authMeta.district, rowMeta.district),
    subdistrict: pickString(authMeta.subdistrict, rowMeta.subdistrict),
    socialLinks: mergedSocial,
    role: resolvedRole,
    activeSessionToken: row.active_session_token ?? null,
    lastActiveAt: row.last_active_at ?? row.updated_at ?? nowIso,
    createdAt: row.created_at ?? nowIso,
    updatedAt: row.updated_at ?? nowIso,
  };
}

/**
 * Translates common Supabase auth errors into clear Indonesian messages.
 */
function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Silakan periksa kotak masuk email Anda.';
  }
  if (lower.includes('user already registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk dengan akun Anda.';
  }
  if (lower.includes('password should be at least')) {
    return 'Kata sandi minimal 6 karakter.';
  }
  if (
    lower.includes('token has expired') ||
    lower.includes('otp_expired') ||
    lower.includes('invalid_otp') ||
    lower.includes('invalid otp')
  ) {
    return 'Kode OTP salah atau sudah kedaluwarsa. Periksa kembali kode pada email Anda.';
  }
  if (lower.includes('rate limit') || lower.includes('security purposes')) {
    return 'Permintaan terlalu sering dari server email. Tunggu beberapa saat sebelum mencoba lagi.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Tidak dapat terhubung ke server Supabase. Periksa koneksi internet Anda.';
  }
  return message;
}

/**
 * Fetches a user profile from the Supabase `profiles` table merged with auth user_metadata biodata.
 * Falls back gracefully if optional columns or the profile row are missing.
 */
export async function fetchUserProfile(
  userId: string,
  knownMetadata?: Record<string, unknown>,
  knownEmail?: string,
  knownAppMetadata?: Record<string, unknown>
): Promise<AuthActionResult<UserProfile>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }

  try {
    let resolvedMetadata = knownMetadata;
    let resolvedAppMetadata = knownAppMetadata;
    let resolvedEmail = knownEmail ?? '';

    if (!resolvedMetadata || !resolvedEmail) {
      const { data: authData } = await supabase.auth.getUser();
      if (authData.user && authData.user.id === userId) {
        resolvedMetadata =
          resolvedMetadata ??
          (authData.user.user_metadata as Record<string, unknown> | undefined);
        resolvedAppMetadata =
          resolvedAppMetadata ??
          (authData.user.app_metadata as Record<string, unknown> | undefined);
        resolvedEmail = resolvedEmail || authData.user.email || '';
      }
    }

    const columnAttempts = [
      PROFILE_EXTENDED_COLUMNS,
      PROFILE_SELECT_COLUMNS,
      PROFILE_CORE_COLUMNS,
    ];

    let lastError: string | null = null;
    for (const columns of columnAttempts) {
      const { data, error } = await supabase
        .from('profiles')
        .select(columns)
        .eq('id', userId)
        .maybeSingle<ProfileRow>();

      if (!error && data) {
        return {
          success: true,
          data: mapProfileRow(data, resolvedMetadata, resolvedAppMetadata),
          message: 'Profil berhasil dimuat.',
        };
      }
      if (!error && !data) {
        lastError = null;
        break;
      }
      lastError = error?.message ?? null;
    }

    if (resolvedEmail) {
      const fallbackRole: UserRole =
        parseRole(resolvedAppMetadata?.role) === 'admin' ||
        parseRole(resolvedMetadata?.role) === 'admin'
          ? 'admin'
          : 'user';

      const { data: upserted } = await supabase
        .from('profiles')
        .upsert(
          {
            id: userId,
            email: resolvedEmail,
            full_name:
              typeof resolvedMetadata?.full_name === 'string' ? resolvedMetadata.full_name : '',
            nip_unit:
              typeof resolvedMetadata?.nip_unit === 'string' ? resolvedMetadata.nip_unit : '',
            role: fallbackRole,
          },
          { onConflict: 'id' }
        )
        .select(PROFILE_CORE_COLUMNS)
        .maybeSingle<ProfileRow>();

      if (upserted) {
        return {
          success: true,
          data: mapProfileRow(upserted, resolvedMetadata, resolvedAppMetadata),
          message: 'Profil berhasil dimuat.',
        };
      }

      return {
        success: true,
        data: mapProfileRow(
          {
            id: userId,
            email: resolvedEmail,
            role: fallbackRole,
          },
          resolvedMetadata,
          resolvedAppMetadata
        ),
        message: 'Profil dimuat dari sesi autentikasi.',
      };
    }

    return {
      success: false,
      data: null,
      message: lastError ? formatAuthError(lastError) : 'Profil pengguna tidak ditemukan.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? formatAuthError(error.message)
          : 'Gagal memuat profil pengguna.',
    };
  }
}

/**
 * Signs in a user using email and password via Supabase Auth.
 */
export async function signInWithEmail(
  input: SignInInput
): Promise<AuthActionResult<UserProfile>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum diatur (.env).',
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: input.email.trim(),
      password: input.password,
    });

    if (error || !data.user) {
      return {
        success: false,
        data: null,
        message: error ? formatAuthError(error.message) : 'Gagal masuk ke sistem.',
      };
    }

    const metadata = data.user.user_metadata as Record<string, unknown> | undefined;
    const appMetadata = data.user.app_metadata as Record<string, unknown> | undefined;
    const profileResult = await fetchUserProfile(
      data.user.id,
      metadata,
      data.user.email ?? input.email.trim(),
      appMetadata
    );
    if (!profileResult.success || !profileResult.data) {
      return {
        success: false,
        data: null,
        message: profileResult.message,
      };
    }

    return {
      success: true,
      data: profileResult.data,
      message: 'Berhasil masuk.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error ? formatAuthError(error.message) : 'Gagal menghubungi Supabase.',
    };
  }
}

/**
 * Registers a new user account via Supabase Auth with full personal biodata in user_metadata.
 * Default role is enforced as 'user' by DB trigger.
 */
export async function signUpWithEmail(
  input: SignUpInput
): Promise<AuthActionResult<UserProfile>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum diatur (.env).',
    };
  }

  try {
    const metadataPayload = buildBiodataPayload(input);

    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: metadataPayload,
      },
    });

    if (error || !data.user) {
      return {
        success: false,
        data: null,
        message: error ? formatAuthError(error.message) : 'Pendaftaran gagal.',
      };
    }

    if (!data.session) {
      return {
        success: true,
        data: null,
        needsEmailConfirmation: true,
        message:
          'Pendaftaran dan biodata berhasil disimpan! Silakan konfirmasi email Anda terlebih dahulu sebelum masuk.',
      };
    }

    const profileResult = await fetchUserProfile(
      data.user.id,
      metadataPayload,
      data.user.email ?? input.email.trim()
    );
    return {
      success: true,
      data: profileResult.data,
      message: 'Pendaftaran berhasil dan biodata profil telah tersimpan.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error ? formatAuthError(error.message) : 'Gagal menghubungi Supabase.',
    };
  }
}

/**
 * Updates the current user's personal biodata in both Supabase Auth metadata and `public.profiles`.
 */
export async function updateOwnBiodata(
  userId: string,
  biodata: UserBiodata
): Promise<AuthActionResult<UserProfile>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }

  try {
    const metadataPayload = buildBiodataPayload(biodata);
    const cleanFullName = biodata.fullName.trim();
    const cleanNipUnit = biodata.nipUnit.trim();

    const { error: authError } = await supabase.auth.updateUser({
      data: metadataPayload,
    });

    if (authError) {
      return {
        success: false,
        data: null,
        message: formatAuthError(authError.message),
      };
    }

    // Attempt updating extended `biodata` JSONB column first; fall back cleanly if not migrated.
    const extendedUpdate = await supabase
      .from('profiles')
      .update({
        full_name: cleanFullName,
        nip_unit: cleanNipUnit,
        biodata: metadataPayload,
      })
      .eq('id', userId)
      .select(PROFILE_EXTENDED_COLUMNS)
      .maybeSingle<ProfileRow>();

    if (!extendedUpdate.error && extendedUpdate.data) {
      return {
        success: true,
        data: mapProfileRow(extendedUpdate.data, metadataPayload),
        message: 'Biodata pribadi berhasil diperbarui.',
      };
    }

    const coreUpdate = await supabase
      .from('profiles')
      .update({
        full_name: cleanFullName,
        nip_unit: cleanNipUnit,
      })
      .eq('id', userId)
      .select(PROFILE_CORE_COLUMNS)
      .maybeSingle<ProfileRow>();

    if (!coreUpdate.error && coreUpdate.data) {
      return {
        success: true,
        data: mapProfileRow(coreUpdate.data, metadataPayload),
        message: 'Biodata pribadi berhasil diperbarui.',
      };
    }

    return {
      success: false,
      data: null,
      message: coreUpdate.error
        ? formatAuthError(coreUpdate.error.message)
        : 'Gagal menyimpan biodata ke profil.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error ? formatAuthError(error.message) : 'Gagal memperbarui biodata.',
    };
  }
}

/**
 * Creates a new user account with only Email (ID) and Password using an ephemeral client
 * so the Admin's active session is never overwritten. The user can fill their personal
 * profile manually after signing in.
 */
export async function adminCreateUserAccount(
  email: string,
  password: string
): Promise<AuthActionResult<{ email: string; needsEmailConfirmation: boolean }>> {
  const ephemeralClient = createEphemeralSupabaseClient();
  if (!ephemeralClient) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum diatur (.env).',
    };
  }

  const normalizedEmail = email.trim();
  if (!normalizedEmail) {
    return {
      success: false,
      data: null,
      message: 'Email / ID pengguna wajib diisi.',
    };
  }
  if (password.length < 6) {
    return {
      success: false,
      data: null,
      message: 'Kata sandi minimal 6 karakter.',
    };
  }

  try {
    const { data, error } = await ephemeralClient.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          full_name: '',
          nip_unit: '',
        },
      },
    });

    if (error || !data.user) {
      return {
        success: false,
        data: null,
        message: error ? formatAuthError(error.message) : 'Gagal membuat akun pengguna baru.',
      };
    }

    if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        success: false,
        data: null,
        message: 'Email ini sudah terdaftar. Gunakan alamat email lain.',
      };
    }

    const needsConfirmation = !data.session;
    return {
      success: true,
      data: {
        email: data.user.email ?? normalizedEmail,
        needsEmailConfirmation: needsConfirmation,
      },
      needsEmailConfirmation: needsConfirmation,
      message: needsConfirmation
        ? `Akun ${normalizedEmail} berhasil dibuat. Pengguna perlu mengonfirmasi email sebelum masuk dan melengkapi profilnya.`
        : `Akun ${normalizedEmail} berhasil dibuat. Pengguna dapat langsung masuk dan mengisi biodata profil secara mandiri.`,
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error ? formatAuthError(error.message) : 'Gagal membuat akun pengguna.',
    };
  }
}

/**
 * Signs out the current user from Supabase Auth.
 */
export async function signOutFromSupabase(): Promise<void> {
  if (!supabase) {
    return;
  }
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore network errors on sign out; local session state will still be cleared.
  }
}

/**
 * Lists all user profiles for the Admin User Management view.
 * Tries extended biodata columns first and falls back cleanly for older schemas.
 */
export async function listAllProfiles(): Promise<AuthActionResult<UserProfile[]>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }

  try {
    const columnAttempts = [
      PROFILE_EXTENDED_COLUMNS,
      PROFILE_SELECT_COLUMNS,
      PROFILE_CORE_COLUMNS,
    ];

    let lastErrorMessage = 'Gagal memuat daftar pengguna.';
    const {
      data: { user: activeUser },
    } = await supabase.auth.getUser();
    const activeUserMeta =
      activeUser?.user_metadata && typeof activeUser.user_metadata === 'object'
        ? (activeUser.user_metadata as Record<string, unknown>)
        : undefined;

    const MAX_PROFILES_LIMIT = 10_000;
    const BATCH_SIZE = 1_000;

    for (const columns of columnAttempts) {
      const collected: ProfileRow[] = [];
      let hadError = false;

      for (let from = 0; from < MAX_PROFILES_LIMIT; from += BATCH_SIZE) {
        const { data, error } = await supabase
          .from('profiles')
          .select(columns)
          .order('created_at', { ascending: false })
          .range(from, from + BATCH_SIZE - 1)
          .returns<ProfileRow[]>();

        if (error) {
          lastErrorMessage = error.message;
          hadError = true;
          break;
        }

        const batch = data ?? [];
        collected.push(...batch);
        if (batch.length < BATCH_SIZE) {
          break;
        }
      }

      if (!hadError) {
        return {
          success: true,
          data: collected.map((row) =>
            mapProfileRow(
              row,
              activeUser && row.id === activeUser.id ? activeUserMeta : undefined
            )
          ),
          message: 'Daftar pengguna berhasil dimuat.',
        };
      }
    }

    return {
      success: false,
      data: null,
      message: formatAuthError(lastErrorMessage),
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? formatAuthError(error.message)
          : 'Gagal memuat daftar pengguna.',
    };
  }
}

/**
 * Updates a user's role ('admin' | 'user') from the Admin User Management view.
 */
export async function updateUserRole(
  userId: string,
  role: UserRole
): Promise<AuthActionResult<UserProfile>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', userId)
      .select(PROFILE_CORE_COLUMNS)
      .single<ProfileRow>();

    if (error || !data) {
      return {
        success: false,
        data: null,
        message: error ? formatAuthError(error.message) : 'Gagal memperbarui peran pengguna.',
      };
    }

    return {
      success: true,
      data: mapProfileRow(data),
      message: `Peran pengguna berhasil diubah menjadi ${
        role === 'super_admin' ? 'Super Admin' : role === 'admin' ? 'Admin' : 'User'
      }.`,
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? formatAuthError(error.message)
          : 'Gagal memperbarui peran pengguna.',
    };
  }
}

/**
 * Registers the current device's active session token and updates last_active_at in Supabase.
 * Returns true if the remote token was persisted successfully.
 */
export async function registerDeviceSession(
  userId: string,
  sessionToken: string
): Promise<boolean> {
  if (!supabase) {
    return false;
  }
  try {
    const { error } = await supabase
      .from('profiles')
      .update({
        active_session_token: sessionToken,
        last_active_at: new Date().toISOString(),
      })
      .eq('id', userId);
    return !error;
  } catch {
    return false;
  }
}

/**
 * Updates last_active_at timestamp in Supabase for 14-day inactivity tracking.
 */
export async function touchUserActivity(userId: string): Promise<void> {
  if (!supabase) {
    return;
  }
  try {
    await supabase
      .from('profiles')
      .update({ last_active_at: new Date().toISOString() })
      .eq('id', userId);
  } catch {
    // Ignore transient network failures.
  }
}

/**
 * Sends a password reset email via Supabase Auth.
 */
export async function requestPasswordReset(email: string): Promise<AuthActionResult<null>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('password_reset_requests') || error.code === 'PGRST205') {
        return {
          success: false,
          data: null,
          message:
            'Tabel password_reset_requests belum tersedia di Supabase. Jalankan seluruh isi supabase/schema.sql di SQL Editor Supabase.',
        };
      }
      return {
        success: false,
        data: null,
        message: formatAuthError(error.message),
      };
    }
    return {
      success: true,
      data: null,
      message: 'Kode OTP dan tautan reset kata sandi telah dikirim ke email Anda.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? formatAuthError(error.message)
          : 'Gagal mengirim permintaan reset kata sandi.',
    };
  }
}

/**
 * Verifies the email recovery OTP code via Supabase Auth so the user can set a new password.
 */
export async function verifyPasswordResetOtp(
  email: string,
  token: string
): Promise<AuthActionResult<{ email: string }>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }
  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: 'recovery',
    });

    if (error || !data.user) {
      return {
        success: false,
        data: null,
        message: error
          ? formatAuthError(error.message)
          : 'Kode OTP tidak valid atau sudah kedaluwarsa.',
      };
    }

    return {
      success: true,
      data: { email: data.user.email ?? email.trim() },
      message: 'Kode OTP terverifikasi. Silakan buat kata sandi baru Anda.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? formatAuthError(error.message)
          : 'Gagal memverifikasi kode OTP.',
    };
  }
}

/**
 * Updates the currently authenticated user's password directly in Supabase Auth.
 */
export async function updateUserPassword(newPassword: string): Promise<AuthActionResult<null>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }
  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('password_reset_requests') || error.code === 'PGRST205') {
        return {
          success: false,
          data: null,
          message:
            'Tabel password_reset_requests belum tersedia di Supabase. Jalankan seluruh isi supabase/schema.sql di SQL Editor Supabase.',
        };
      }
      return {
        success: false,
        data: null,
        message: formatAuthError(error.message),
      };
    }
    return {
      success: true,
      data: null,
      message: 'Kata sandi akun berhasil diperbarui.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error ? formatAuthError(error.message) : 'Gagal memperbarui kata sandi.',
    };
  }
}

/**
 * Forces a target user's active device session to be revoked by Super Admin.
 */
export async function forceRevokeUserSession(userId: string): Promise<AuthActionResult<null>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }
  try {
    const { error } = await supabase
      .from('profiles')
      .update({ active_session_token: 'REVOKED_BY_SUPER_ADMIN' })
      .eq('id', userId);
    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('password_reset_requests') || error.code === 'PGRST205') {
        return {
          success: false,
          data: null,
          message:
            'Tabel password_reset_requests belum tersedia di Supabase. Jalankan seluruh isi supabase/schema.sql di SQL Editor Supabase.',
        };
      }
      return {
        success: false,
        data: null,
        message: formatAuthError(error.message),
      };
    }
    return {
      success: true,
      data: null,
      message: 'Sesi aktif pengguna berhasil dicabut. Pengguna akan dikeluarkan otomatis.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message: error instanceof Error ? formatAuthError(error.message) : 'Gagal mencabut sesi.',
    };
  }
}

/**
 * Invokes the secure Supabase Edge Function `admin-reset-password` (Super Admin only).
 */
export async function adminResetUserPassword(
  targetUserId: string,
  newPassword: string,
  requestId?: string
): Promise<AuthActionResult<null>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }
  try {
    const { data, error } = await supabase.functions.invoke<{
      success?: boolean;
      message?: string;
      error?: string;
    }>('admin-reset-password', {
      body: { targetUserId, newPassword, requestId },
    });

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('password_reset_requests') || error.code === 'PGRST205') {
        return {
          success: false,
          data: null,
          message:
            'Tabel password_reset_requests belum tersedia di Supabase. Jalankan seluruh isi supabase/schema.sql di SQL Editor Supabase.',
        };
      }
      return {
        success: false,
        data: null,
        message: formatAuthError(error.message),
      };
    }
    if (data?.error) {
      return {
        success: false,
        data: null,
        message: data.error,
      };
    }
    return {
      success: true,
      data: null,
      message: data?.message ?? 'Kata sandi pengguna berhasil direset oleh Super Admin.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? formatAuthError(error.message)
          : 'Gagal memanggil Edge Function admin-reset-password.',
    };
  }
}

/**
 * Records a password reset attempt/lockout event in `password_reset_requests`.
 */
export async function recordPasswordResetRequest(
  email: string,
  attemptCount: number,
  status: ResetRequestStatus,
  note: string = ''
): Promise<void> {
  if (!supabase) {
    return;
  }
  try {
    await supabase.from('password_reset_requests').insert({
      email: email.trim().toLowerCase(),
      attempt_count: attemptCount,
      status,
      note,
    });
  } catch {
    // Non-blocking log; local lockout state still enforces rate limits.
  }
}

/**
 * Lists password reset requests for the Super Admin queue.
 */
export async function listPasswordResetRequests(): Promise<
  AuthActionResult<PasswordResetRequest[]>
> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }
  try {
    const { data, error } = await supabase
      .from('password_reset_requests')
      .select('id, email, user_id, attempt_count, status, note, resolved_by, resolved_at, created_at')
      .order('created_at', { ascending: false })
      .returns<ResetRequestRow[]>();

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('password_reset_requests') || error.code === 'PGRST205') {
        return {
          success: false,
          data: null,
          message:
            'Tabel password_reset_requests belum tersedia di Supabase. Jalankan seluruh isi supabase/schema.sql di SQL Editor Supabase.',
        };
      }
      return {
        success: false,
        data: null,
        message: formatAuthError(error.message),
      };
    }

    return {
      success: true,
      data: (data ?? []).map(mapResetRequestRow),
      message: 'Antrean permintaan reset berhasil dimuat.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? formatAuthError(error.message)
          : 'Gagal memuat antrean permintaan reset.',
    };
  }
}

/**
 * Marks a password reset request as resolved by the active Super Admin.
 */
export async function resolvePasswordResetRequest(
  requestId: string,
  resolvedByUserId: string
): Promise<AuthActionResult<null>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }
  try {
    const { error } = await supabase
      .from('password_reset_requests')
      .update({
        status: 'resolved',
        resolved_by: resolvedByUserId,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', requestId);

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes('password_reset_requests') || error.code === 'PGRST205') {
        return {
          success: false,
          data: null,
          message:
            'Tabel password_reset_requests belum tersedia di Supabase. Jalankan seluruh isi supabase/schema.sql di SQL Editor Supabase.',
        };
      }
      return {
        success: false,
        data: null,
        message: formatAuthError(error.message),
      };
    }

    return {
      success: true,
      data: null,
      message: 'Permintaan reset ditandai selesai.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? formatAuthError(error.message)
          : 'Gagal memperbarui status permintaan reset.',
    };
  }
}

/**
 * Deletes an Admin or User account permanently via Supabase Edge Function `admin-delete-user`.
 * Only callable by Super Admin.
 */
export async function adminDeleteUserAccount(
  targetUserId: string
): Promise<AuthActionResult<null>> {
  if (!supabase) {
    return {
      success: false,
      data: null,
      message: 'Konfigurasi Supabase belum tersedia.',
    };
  }
  try {
    const { data, error } = await supabase.functions.invoke<{
      success?: boolean;
      message?: string;
      error?: string;
    }>('admin-delete-user', {
      body: { targetUserId },
    });

    if (error) {
      return {
        success: false,
        data: null,
        message: formatAuthError(error.message),
      };
    }
    if (data?.error) {
      return {
        success: false,
        data: null,
        message: data.error,
      };
    }
    return {
      success: true,
      data: null,
      message: data?.message ?? 'Akun pengguna berhasil dihapus secara permanen.',
    };
  } catch (error) {
    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? formatAuthError(error.message)
          : 'Gagal memanggil Edge Function admin-delete-user.',
    };
  }
}
