export class ProfileResponseDto {
  declare id: string;
  declare email: string;
  declare username: string;
  declare role: string;
  declare bio: string | null;
  declare avatarUrl: string | null;
  declare favoriteTopic: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

export class PublicProfileResponseDto {
  declare username: string;
  declare role: string;
  declare bio: string | null;
  declare avatarUrl: string | null;
  declare favoriteTopic: string | null;
  declare createdAt: Date;
}
