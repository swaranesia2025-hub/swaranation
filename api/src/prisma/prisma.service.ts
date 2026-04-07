import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const globalForPrisma = globalThis as unknown as {
  prismaPgPool?: Pool;
};

const getNumericEnv = (key: string, fallback: number) => {
  const raw = process.env[key];
  if (!raw) {
    return fallback;
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
};

const resolvePoolMax = () => {
  const defaultMax = process.env['NODE_ENV'] === 'production' ? 1 : 5;
  return getNumericEnv('PRISMA_POOL_MAX', defaultMax);
};

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    const connectionString = process.env['DATABASE_URL'];
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not set');
    }
    
    // In serverless, keep pool size small to prevent "max clients reached".
    // Reuse a single pool per runtime instance.
    const pool =
      globalForPrisma.prismaPgPool ??
      new Pool({
        connectionString,
        max: resolvePoolMax(),
        idleTimeoutMillis: getNumericEnv('PRISMA_POOL_IDLE_TIMEOUT_MS', 10000),
        connectionTimeoutMillis: getNumericEnv('PRISMA_POOL_CONNECT_TIMEOUT_MS', 5000),
        allowExitOnIdle: true,
      });

    if (!globalForPrisma.prismaPgPool) {
      globalForPrisma.prismaPgPool = pool;
    }

    const adapter = new PrismaPg(pool);
    
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
