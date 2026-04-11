'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Container from '@/components/ui/Container';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { footerLinkGroups, socialLinks } from '@/data/site-config';
import { profileApi, type SocialLinks, usersApi, User } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';

const usernameRegex = /^[a-zA-Z0-9_]+$/;

function matchesAllowedDomain(hostname: string, allowedDomain: string) {
  const normalizedHost = hostname.toLowerCase().replace(/^www\./, '');
  const normalizedAllowed = allowedDomain.toLowerCase().replace(/^www\./, '');

  return (
    normalizedHost === normalizedAllowed ||
    normalizedHost.endsWith(`.${normalizedAllowed}`)
  );
}

function isValidSocialUrl(value: string, allowedDomains?: string[]) {
  const trimmed = value.trim();
  if (!trimmed) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();

    if (protocol !== 'http:' && protocol !== 'https:') {
      return false;
    }

    if (!allowedDomains || allowedDomains.length === 0) {
      return true;
    }

    return allowedDomains.some((domain) =>
      matchesAllowedDomain(parsed.hostname, domain),
    );
  } catch {
    return false;
  }
}

const socialUrlSchema = z
  .string()
  .trim()
  .max(255, 'URL maksimal 255 karakter');

const twitterUrlSchema = socialUrlSchema.refine(
  (value) => isValidSocialUrl(value, ['x.com', 'twitter.com']),
  {
    message: 'Gunakan URL Twitter/X valid (contoh: https://x.com/username)',
  },
);

const instagramUrlSchema = socialUrlSchema.refine(
  (value) => isValidSocialUrl(value, ['instagram.com']),
  {
    message: 'Gunakan URL Instagram valid (contoh: https://instagram.com/username)',
  },
);

const linkedinUrlSchema = socialUrlSchema.refine(
  (value) => isValidSocialUrl(value, ['linkedin.com']),
  {
    message: 'Gunakan URL LinkedIn valid (contoh: https://linkedin.com/in/username)',
  },
);

const githubUrlSchema = socialUrlSchema.refine(
  (value) => isValidSocialUrl(value, ['github.com']),
  {
    message: 'Gunakan URL GitHub valid (contoh: https://github.com/username)',
  },
);

const websiteUrlSchema = socialUrlSchema.refine(
  (value) => isValidSocialUrl(value),
  {
    message: 'Gunakan URL website valid (http/https)',
  },
);

const editProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, 'Nama lengkap minimal 3 karakter')
    .max(120, 'Nama lengkap maksimal 120 karakter'),
  username: z
    .string()
    .trim()
    .min(3, 'Nama minimal 3 karakter')
    .max(30, 'Nama maksimal 30 karakter')
    .regex(usernameRegex, 'Nama hanya boleh mengandung huruf, angka, dan underscore'),
  bio: z.string().max(160, 'Bio maksimal 160 karakter'),
  twitter: twitterUrlSchema,
  instagram: instagramUrlSchema,
  linkedin: linkedinUrlSchema,
  github: githubUrlSchema,
  website: websiteUrlSchema,
});

const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, 'Password lama wajib diisi'),
    newPassword: z
      .string()
      .min(8, 'Password baru minimal 8 karakter')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password baru wajib mengandung huruf besar, kecil, dan angka'),
    confirmNewPassword: z.string().min(1, 'Konfirmasi password wajib diisi'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'Konfirmasi password tidak sama',
  });

type EditProfileValues = z.infer<typeof editProfileSchema>;
type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

type FormFeedback = {
  type: 'success' | 'error';
  message: string;
};

function buildAuthorSocialLinks(values: EditProfileValues): SocialLinks | null {
  const normalizedEntries = Object.entries({
    twitter: values.twitter,
    instagram: values.instagram,
    linkedin: values.linkedin,
    github: values.github,
    website: values.website,
  })
    .map(([key, value]) => [key, value.trim()] as const)
    .filter(([, value]) => value.length > 0);

  if (normalizedEntries.length === 0) {
    return null;
  }

  return Object.fromEntries(normalizedEntries) as SocialLinks;
}

function getSafeErrorMessage(error: unknown) {
  const axiosError = error as AxiosError<{
    message?: string | string[] | { message?: string | string[] };
  }>;

  const raw = axiosError.response?.data?.message;

  if (typeof raw === 'string') {
    return raw;
  }

  if (Array.isArray(raw) && typeof raw[0] === 'string') {
    return raw[0];
  }

  if (raw && typeof raw === 'object') {
    const nested = (raw as { message?: string | string[] }).message;

    if (typeof nested === 'string') {
      return nested;
    }

    if (Array.isArray(nested) && typeof nested[0] === 'string') {
      return nested[0];
    }
  }

  return 'Terjadi kesalahan. Silakan coba lagi.';
}

export default function ProfilePageClient() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    isLoading: isAuthLoading,
    isAuthenticated,
    user: authUser,
    openAuthModal,
    setUser,
  } = useAuthStore();

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [profileFeedback, setProfileFeedback] = useState<FormFeedback | null>(null);
  const [passwordFeedback, setPasswordFeedback] = useState<FormFeedback | null>(null);

  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    reset: resetEdit,
    formState: { errors: editErrors },
  } = useForm<EditProfileValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      fullName: '',
      username: '',
      bio: '',
      twitter: '',
      instagram: '',
      linkedin: '',
      github: '',
      website: '',
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    reset: resetPassword,
    formState: { errors: passwordErrors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      oldPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  const profileQuery = useQuery({
    queryKey: ['profile', 'me'],
    queryFn: async () => {
      const response = await profileApi.getMyProfile();
      return response.data;
    },
    enabled: isAuthenticated,
  });

  const profile = profileQuery.data ?? authUser;

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      openAuthModal('login');
      router.replace('/');
    }
  }, [isAuthLoading, isAuthenticated, openAuthModal, router]);

  useEffect(() => {
    if (profileQuery.data) {
      setUser(profileQuery.data);
      resetEdit({
        fullName: profileQuery.data.fullName ?? '',
        username: profileQuery.data.username,
        bio: profileQuery.data.bio ?? '',
        twitter: profileQuery.data.socialLinks?.twitter ?? '',
        instagram: profileQuery.data.socialLinks?.instagram ?? '',
        linkedin: profileQuery.data.socialLinks?.linkedin ?? '',
        github: profileQuery.data.socialLinks?.github ?? '',
        website: profileQuery.data.socialLinks?.website ?? '',
      });
    }
  }, [profileQuery.data, resetEdit, setUser]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  const updateProfileMutation = useMutation({
    mutationFn: async (values: EditProfileValues) => {
      if (avatarFile) {
        await profileApi.uploadAvatar(avatarFile);
      }

      const isAuthor = String(profile?.role ?? authUser?.role ?? '').toUpperCase() === 'AUTHOR';

      const response = isAuthor
        ? await usersApi.updateMyAuthorProfile({
            fullName: values.fullName.trim(),
            bio: values.bio.trim(),
            socialLinks: buildAuthorSocialLinks(values) ?? {},
          })
        : await profileApi.updateMyProfile({
            fullName: values.fullName.trim(),
            username: values.username.trim(),
            bio: values.bio.trim(),
          });

      return response.data;
    },
    onSuccess: (updatedProfile: User) => {
      setUser(updatedProfile);
      queryClient.setQueryData(['profile', 'me'], updatedProfile);
      resetEdit({
        fullName: updatedProfile.fullName ?? '',
        username: updatedProfile.username,
        bio: updatedProfile.bio ?? '',
        twitter: updatedProfile.socialLinks?.twitter ?? '',
        instagram: updatedProfile.socialLinks?.instagram ?? '',
        linkedin: updatedProfile.socialLinks?.linkedin ?? '',
        github: updatedProfile.socialLinks?.github ?? '',
        website: updatedProfile.socialLinks?.website ?? '',
      });

      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }

      setAvatarFile(null);
      setAvatarPreviewUrl(null);
      setProfileFeedback({
        type: 'success',
        message: 'Profil berhasil diperbarui.',
      });
    },
    onError: (error) => {
      setProfileFeedback({
        type: 'error',
        message: getSafeErrorMessage(error),
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (values: ChangePasswordValues) => {
      const response = await profileApi.changeMyPassword(values);
      return response.data;
    },
    onSuccess: (result) => {
      resetPassword();
      setPasswordFeedback({
        type: 'success',
        message: result.message ?? 'Password berhasil diperbarui.',
      });
    },
    onError: (error) => {
      setPasswordFeedback({
        type: 'error',
        message: getSafeErrorMessage(error),
      });
    },
  });

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setProfileFeedback({
        type: 'error',
        message: 'File harus berupa gambar.',
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileFeedback({
        type: 'error',
        message: 'Ukuran gambar maksimal 5MB.',
      });
      return;
    }

    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }

    const preview = URL.createObjectURL(file);
    setAvatarFile(file);
    setAvatarPreviewUrl(preview);
    setProfileFeedback(null);
  };

  const avatarUrl = avatarPreviewUrl ?? profile?.avatarUrl ?? null;
  const fullName = profile?.fullName?.trim() ?? '';
  const displayName = fullName || profile?.username || 'Pengguna';
  const initials = displayName.slice(0, 1).toUpperCase();
  const isAuthorProfile = String(profile?.role ?? '').toUpperCase() === 'AUTHOR';
  const socialEntries = [
    { label: 'Twitter / X', href: profile?.socialLinks?.twitter },
    { label: 'Instagram', href: profile?.socialLinks?.instagram },
    { label: 'LinkedIn', href: profile?.socialLinks?.linkedin },
    { label: 'GitHub', href: profile?.socialLinks?.github },
    { label: 'Website', href: profile?.socialLinks?.website },
  ].filter((entry) => Boolean(entry.href));

  const memberSince = profile?.createdAt
    ? new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      }).format(new Date(profile.createdAt))
    : '-';

  const isLoadingState = isAuthLoading || (isAuthenticated && profileQuery.isPending && !profile);

  if (isLoadingState) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <Navbar />
        <main className="py-8 sm:py-10">
          <Container>
            <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
              <Card className="h-[280px] animate-pulse border border-slate-200 bg-slate-100 text-slate-700 ring-slate-200 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-300" />
              <Card className="h-[520px] animate-pulse border border-slate-200 bg-slate-100 text-slate-700 ring-slate-200 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-300" />
            </div>
          </Container>
        </main>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (!profile && profileQuery.isError) {
    return (
      <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
        <Navbar />
        <main className="py-14">
          <Container>
            <Card className="mx-auto max-w-xl border border-slate-200 bg-white text-center text-slate-900 shadow-sm ring-slate-200 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-100">
              <CardHeader>
                <CardTitle className="text-slate-900 dark:text-white">Gagal memuat profil</CardTitle>
                <CardDescription className="text-slate-600 dark:text-neutral-400">
                  Tidak dapat mengambil data profil Anda. Silakan coba lagi.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => profileQuery.refetch()} className="bg-[#0644C0] text-white hover:bg-[#08399f]">
                  Coba lagi
                </Button>
              </CardContent>
            </Card>
          </Container>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-800 dark:bg-neutral-950 dark:text-neutral-200">
      <Navbar />

      <main className="py-8 sm:py-10">
        <Container>
          <div className="mb-10 flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white md:text-4xl">Profile Saya</h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-neutral-400 md:text-base">
                Kelola informasi akun, foto profil, dan preferensi Anda.
              </p>
            </div>
            {profile?.role === 'AUTHOR' && (
              <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                Staff Author
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[280px_1fr]">
            {/* Left Sidebar Profile Information */}
            <div className="flex flex-col gap-6">
              <Card className="overflow-hidden border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-neutral-900">
                <CardHeader className="items-center text-center pb-4 pt-8">
                  <div className="group relative mb-4 flex size-[104px] items-center justify-center overflow-hidden rounded-full ring-4 ring-slate-50 dark:ring-white/10">
                    {avatarUrl ? (
                      <Image
                        src={avatarUrl}
                        alt={displayName}
                        fill
                        sizes="104px"
                        className="bg-slate-100 object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-tr from-slate-200 to-slate-100">
                        <span className="text-4xl font-semibold text-slate-500">{initials}</span>
                      </div>
                    )}
                  </div>
                  <CardTitle className="text-xl font-bold text-slate-900 dark:text-white">{displayName}</CardTitle>
                  <p className="text-sm font-medium text-slate-500 dark:text-neutral-400">@{profile?.username}</p>
                  <CardDescription className="text-slate-500 dark:text-neutral-400">{profile?.email}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 pt-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-500 dark:text-neutral-400">Bergabung</span>
                    <span className="font-semibold text-slate-700 dark:text-neutral-200">{memberSince}</span>
                  </div>
                  <div className="h-px bg-slate-100 dark:bg-white/10" />
                  <div>
                    <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-neutral-500">Bio</h3>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-neutral-300">
                      {profile?.bio?.trim() ? profile.bio : <span className="italic text-slate-400 dark:text-neutral-500">Bio masih kosong.</span>}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Side Content Tabs */}
            <div className="flex-1">
              <Tabs defaultValue="profile-info" className="w-full">
                <div className="mb-6 overflow-x-auto pb-2">
                  <TabsList className="inline-flex h-10 w-max items-center justify-center rounded-md bg-slate-100 p-1 text-slate-500 dark:bg-neutral-900 dark:text-neutral-400">
                    <TabsTrigger 
                      value="profile-info" 
                      className="inline-flex px-4 py-1.5 text-sm font-medium transition-all data-[active]:bg-white data-[active]:text-slate-900 data-[active]:shadow-sm dark:data-[active]:bg-neutral-800 dark:data-[active]:text-white"
                    >
                      Informasi Profil
                    </TabsTrigger>
                    <TabsTrigger 
                      value="edit-profile" 
                      className="inline-flex px-4 py-1.5 text-sm font-medium transition-all data-[active]:bg-white data-[active]:text-slate-900 data-[active]:shadow-sm dark:data-[active]:bg-neutral-800 dark:data-[active]:text-white"
                    >
                      Ubah Profil
                    </TabsTrigger>
                    <TabsTrigger 
                      value="change-password" 
                      className="inline-flex px-4 py-1.5 text-sm font-medium transition-all data-[active]:bg-white data-[active]:text-slate-900 data-[active]:shadow-sm dark:data-[active]:bg-neutral-800 dark:data-[active]:text-white"
                    >
                      Keamanan
                    </TabsTrigger>
                  </TabsList>
                </div>

                  <TabsContent value="profile-info" className="mt-0">
                    <Card className="border-0 shadow-none ring-1 ring-slate-100 sm:border sm:shadow-sm dark:border-white/10 dark:bg-neutral-900 dark:ring-white/10">
                      <CardHeader className="border-b border-slate-100 pb-4 dark:border-white/10">
                        <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white">Informasi Dasar</CardTitle>
                        <CardDescription>Informasi publik yang dilihat oleh orang lain.</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6 pt-6">
                        <div className="grid gap-2">
                          <p className="text-sm font-medium text-slate-500 dark:text-neutral-400">Nama Lengkap</p>
                          <p className="text-base font-medium text-slate-900 dark:text-neutral-100">
                            {fullName || <span className="italic text-slate-400 dark:text-neutral-500">Belum diisi</span>}
                          </p>
                        </div>
                        <div className="grid gap-2">
                          <p className="text-sm font-medium text-slate-500 dark:text-neutral-400">Nama Pengguna</p>
                          <p className="text-base font-medium text-slate-900 dark:text-neutral-100">{profile?.username}</p>
                        </div>
                        <div className="grid gap-2">
                          <p className="text-sm font-medium text-slate-500 dark:text-neutral-400">Email Utama</p>
                          <p className="text-base text-slate-900 dark:text-neutral-100">{profile?.email}</p>
                        </div>
                        <div className="grid gap-2">
                          <p className="text-sm font-medium text-slate-500 dark:text-neutral-400">Biografi</p>
                          <p className="text-base leading-relaxed text-slate-700 dark:text-neutral-300">
                            {profile?.bio?.trim() ? profile.bio : <span className="italic text-slate-400 dark:text-neutral-500">Anda belum menulis apa pun tentang diri Anda.</span>}
                          </p>
                        </div>
                        {isAuthorProfile ? (
                          <div className="grid gap-2">
                            <p className="text-sm font-medium text-slate-500 dark:text-neutral-400">Social Media</p>
                            {socialEntries.length > 0 ? (
                              <div className="flex flex-col gap-2">
                                {socialEntries.map((entry) => (
                                  <a
                                    key={entry.label}
                                    href={entry.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm font-medium text-[#0644C0] hover:underline dark:text-[#7aa7ff]"
                                  >
                                    {entry.label}
                                  </a>
                                ))}
                              </div>
                            ) : (
                              <p className="text-base leading-relaxed text-slate-700 dark:text-neutral-300">
                                <span className="italic text-slate-400 dark:text-neutral-500">Belum ada social media yang ditambahkan.</span>
                              </p>
                            )}
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="edit-profile" className="mt-0">
                    <Card className="border-0 shadow-none ring-1 ring-slate-100 sm:border sm:shadow-sm dark:border-white/10 dark:bg-neutral-900 dark:ring-white/10">
                      <CardHeader className="border-b border-slate-100 pb-4 dark:border-white/10">
                        <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white">Ubah Profil</CardTitle>
                        <CardDescription>Perbarui nama, foto, atau bio akun Anda.</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6">
                        <form
                          className="space-y-6"
                          onSubmit={handleSubmitEdit((values) => {
                            setProfileFeedback(null);
                            updateProfileMutation.mutate(values);
                          })}
                        >
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700" htmlFor="avatarFile">
                              Foto Profil Baru
                            </label>
                            <Input
                              id="avatarFile"
                              type="file"
                              accept="image/*"
                              onChange={handleAvatarChange}
                              className="w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200"
                            />
                            <p className="text-[11px] text-slate-500">Gambar rasio 1:1 direkomendasikan, format JPG/PNG, maks. 5MB.</p>
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700" htmlFor="fullName">
                              Nama Lengkap
                            </label>
                            <Input
                              id="fullName"
                              type="text"
                              {...registerEdit('fullName')}
                              className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20"
                            />
                            {editErrors.fullName && <p className="text-xs text-red-600">{editErrors.fullName.message}</p>}
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700" htmlFor="username">
                              Username
                            </label>
                            <Input
                              id="username"
                              type="text"
                              {...registerEdit('username')}
                              disabled={isAuthorProfile}
                              className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20"
                            />
                            {isAuthorProfile ? (
                              <p className="text-[11px] text-slate-500">
                                Username dikelola sistem. Author hanya dapat memperbarui nama, bio, avatar, dan social media.
                              </p>
                            ) : null}
                            {editErrors.username && !isAuthorProfile ? <p className="text-xs text-red-600">{editErrors.username.message}</p> : null}
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700" htmlFor="bio">
                              Bio
                            </label>
                            <Textarea
                              id="bio"
                              rows={4}
                              maxLength={160}
                              {...registerEdit('bio')}
                              className="resize-none text-slate-900 focus-visible:ring-[#0644C0]/20"
                              placeholder="Ceritakan sedikit tentang Anda..."
                            />
                            {editErrors.bio && <p className="text-xs text-red-600">{editErrors.bio.message}</p>}
                          </div>

                          {isAuthorProfile ? (
                            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/10 dark:bg-neutral-950/60">
                              <div>
                                <p className="text-sm font-semibold text-slate-700">Social Media Author</p>
                                <p className="text-[11px] text-slate-500">
                                  Isi dengan URL lengkap (contoh: https://x.com/username).
                                </p>
                              </div>

                              <div className="grid gap-3 md:grid-cols-2">
                                <div className="space-y-2">
                                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="twitter">
                                    Twitter / X
                                  </label>
                                  <Input id="twitter" type="url" {...registerEdit('twitter')} className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20" />
                                  {editErrors.twitter ? <p className="text-xs text-red-600">{editErrors.twitter.message}</p> : null}
                                </div>

                                <div className="space-y-2">
                                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="instagram">
                                    Instagram
                                  </label>
                                  <Input id="instagram" type="url" {...registerEdit('instagram')} className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20" />
                                  {editErrors.instagram ? <p className="text-xs text-red-600">{editErrors.instagram.message}</p> : null}
                                </div>

                                <div className="space-y-2">
                                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="linkedin">
                                    LinkedIn
                                  </label>
                                  <Input id="linkedin" type="url" {...registerEdit('linkedin')} className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20" />
                                  {editErrors.linkedin ? <p className="text-xs text-red-600">{editErrors.linkedin.message}</p> : null}
                                </div>

                                <div className="space-y-2">
                                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="github">
                                    GitHub
                                  </label>
                                  <Input id="github" type="url" {...registerEdit('github')} className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20" />
                                  {editErrors.github ? <p className="text-xs text-red-600">{editErrors.github.message}</p> : null}
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                  <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="website">
                                    Website
                                  </label>
                                  <Input id="website" type="url" {...registerEdit('website')} className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20" />
                                  {editErrors.website ? <p className="text-xs text-red-600">{editErrors.website.message}</p> : null}
                                </div>
                              </div>
                            </div>
                          ) : null}

                          {profileFeedback && (
                            <div className={`rounded-xl px-4 py-3 text-sm font-medium ${profileFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                              {profileFeedback.message}
                            </div>
                          )}

                          <Button type="submit" disabled={updateProfileMutation.isPending} className="bg-[#0644C0] px-6 font-semibold hover:bg-[#0a3ca2]">
                            {updateProfileMutation.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="change-password" className="mt-0">
                    <Card className="border-0 shadow-none ring-1 ring-slate-100 sm:border sm:shadow-sm dark:border-white/10 dark:bg-neutral-900 dark:ring-white/10">
                      <CardHeader className="border-b border-slate-100 pb-4 dark:border-white/10">
                        <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white">Ubah Keamanan</CardTitle>
                        <CardDescription>Jaga keamanan akun dengan kata sandi yang kuat.</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-6">
                        <form
                          className="space-y-6 max-w-sm"
                          onSubmit={handleSubmitPassword((values) => {
                            setPasswordFeedback(null);
                            changePasswordMutation.mutate(values);
                          })}
                        >
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700" htmlFor="oldPassword">Password Lama</label>
                            <Input id="oldPassword" type="password" {...registerPassword('oldPassword')} className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20" />
                            {passwordErrors.oldPassword && <p className="text-xs text-red-600">{passwordErrors.oldPassword.message}</p>}
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700" htmlFor="newPassword">Password Baru</label>
                            <Input id="newPassword" type="password" {...registerPassword('newPassword')} className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20" />
                            {passwordErrors.newPassword && <p className="text-xs text-red-600">{passwordErrors.newPassword.message}</p>}
                          </div>

                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-700" htmlFor="confirmNewPassword">Konfirmasi Password Baru</label>
                            <Input id="confirmNewPassword" type="password" {...registerPassword('confirmNewPassword')} className="h-10 text-slate-900 focus-visible:ring-[#0644C0]/20" />
                            {passwordErrors.confirmNewPassword && <p className="text-xs text-red-600">{passwordErrors.confirmNewPassword.message}</p>}
                          </div>

                          {passwordFeedback && (
                            <div className={`rounded-xl px-4 py-3 text-sm font-medium ${passwordFeedback.type === 'success' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
                              {passwordFeedback.message}
                            </div>
                          )}

                          <Button type="submit" disabled={changePasswordMutation.isPending} className="bg-slate-900 px-6 font-semibold hover:bg-slate-800 text-white w-full sm:w-auto">
                            {changePasswordMutation.isPending ? 'Memproses...' : 'Ubah Password'}
                          </Button>
                        </form>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
        </Container>
      </main>

      <SiteFooter groups={footerLinkGroups} socialLinks={socialLinks} />
    </div>
  );
}
