export class SocialLinksDto {
  declare twitter?: string;
  declare instagram?: string;
  declare linkedin?: string;
  declare github?: string;
  declare website?: string;
}

export class ProfileResponseDto {
  declare id: string;
  declare email: string;
  declare username: string;
  declare fullName: string | null;
  declare role: string;
  declare bio: string | null;
  declare avatarUrl: string | null;
  declare socialLinks: SocialLinksDto | null;
  declare favoriteTopic: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

export class PublicProfileResponseDto {
  declare username: string;
  declare fullName: string | null;
  declare role: string;
  declare bio: string | null;
  declare avatarUrl: string | null;
  declare socialLinks: SocialLinksDto | null;
  declare favoriteTopic: string | null;
  declare createdAt: Date;
}
