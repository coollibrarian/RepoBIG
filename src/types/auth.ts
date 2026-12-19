export type UserRole = 'super_admin' | 'admin' | 'user';

export type UserGender = '' | 'Laki-laki' | 'Perempuan';
export type CitizenshipStatus = '' | 'WNI' | 'WNA';
export type EducationLevel =
  | ''
  | 'SMA/SMK'
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4/S1'
  | 'S2'
  | 'S3'
  | 'Lainnya';

export interface UserSocialLinks {
  linkedin: string;
  instagram: string;
  facebook: string;
  twitterX: string;
  website: string;
}

export interface UserBiodata {
  fullName: string;
  nickname: string;
  nipUnit: string;
  unitKerja: string;
  jabatan: string;
  phone: string;
  gender: UserGender;
  birthDate: string;
  citizenship: CitizenshipStatus;
  educationLevel: EducationLevel;
  educationMajor: string;
  educationInstitution: string;
  graduationYear: string;
  address: string;
  province: string;
  city: string;
  district: string;
  subdistrict: string;
  socialLinks: UserSocialLinks;
}

export interface UserProfile extends UserBiodata {
  id: string;
  email: string;
  role: UserRole;
  activeSessionToken: string | null;
  lastActiveAt: string;
  createdAt: string;
  updatedAt: string;
}

export type ResetRequestStatus = 'pending' | 'locked_24h' | 'resolved';

export interface PasswordResetRequest {
  id: string;
  email: string;
  userId: string | null;
  attemptCount: number;
  status: ResetRequestStatus;
  note: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export type SecurityLogoutReason = 'inactivity_14d' | 'double_login' | 'revoked_by_super_admin' | null;

export type AuthStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated'
  | 'offline_readonly';

export interface SignUpInput extends UserBiodata {
  email: string;
  password: string;
}

export interface SignInInput {
  email: string;
  password: string;
}
