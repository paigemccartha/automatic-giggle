function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  host: process.env.HOST ?? "0.0.0.0",
  databaseUrl: requireEnv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/picture_frame"),
  jwtSecret: requireEnv("JWT_SECRET", "dev-secret-change-me"),
  adminJwtSecret: requireEnv("ADMIN_JWT_SECRET", "dev-admin-secret-change-me"),
  pairingCodeTtlSeconds: 10 * 60,
  artSources: {
    smithsonianApiKey: process.env.SMITHSONIAN_API_KEY,
    rijksmuseumApiKey: process.env.RIJKSMUSEUM_API_KEY,
    unsplashAccessKey: process.env.UNSPLASH_ACCESS_KEY,
  },
};
