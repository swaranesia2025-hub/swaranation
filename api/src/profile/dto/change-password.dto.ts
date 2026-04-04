import { IsString, MaxLength, MinLength, Matches } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @MinLength(1, { message: 'Password lama wajib diisi' })
  oldPassword!: string;

  @IsString()
  @MinLength(8, { message: 'Password baru minimal 8 karakter' })
  @MaxLength(100, { message: 'Password baru maksimal 100 karakter' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'Password baru harus mengandung huruf besar, huruf kecil, dan angka',
  })
  newPassword!: string;

  @IsString()
  @MinLength(1, { message: 'Konfirmasi password baru wajib diisi' })
  confirmNewPassword!: string;
}