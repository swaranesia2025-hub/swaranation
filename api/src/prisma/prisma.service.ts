import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

// ---------------------------------------------------------------------------
// Serverless global singleton — survives warm re-invocations in same runtime.
// Stores both the Pool AND the PrismaClient to prevent re-instantiation.
// ---------------------------------------------------------------------------
const g = globalThis as unknown as {
  __prismaPgPool?: Pool;
  __prismaClient?: PrismaClient;
};

function getNumericEnv(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function isServerless(): boolean {
  return (
    process.env['VERCEL'] === '1' ||
    process.env['AWS_LAMBDA_FUNCTION_NAME'] !== undefined ||
    process.env['SERVERLESS'] === 'true'
  );
}

function resolvePoolMax(): number {
  // In serverless, keep max connections extremely low.
  // Supabase Transaction Mode pooler handles the real pooling.
  const defaultMax = isServerless() ? 1 : 5;
  return getNumericEnv('PRISMA_POOL_MAX', defaultMax);
}

function createPool(connectionString: string): Pool {
  return new Pool({
    connectionString,
    max: resolvePoolMax(),
    min: 0,
    idleTimeoutMillis: getNumericEnv('PRISMA_POOL_IDLE_TIMEOUT_MS', 10_000),
    connectionTimeoutMillis: getNumericEnv('PRISMA_POOL_CONNECT_TIMEOUT_MS', 5_000),
    // Let the pool close idle connections quickly in serverless.
    allowExitOnIdle: true,
  });
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private static readonly logger = new Logger(PrismaService.name);

  constructor() {
    const connectionString = process.env['DATABASE_URL'];
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not set');
    }

    // Reuse the pool across warm serverless invocations.
    if (!g.__prismaPgPool) {
      g.__prismaPgPool = createPool(connectionString);
      PrismaService.logger.log('Database pool created');
    }

    const adapter = new PrismaPg(g.__prismaPgPool);
    super({ adapter });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    PrismaService.logger.log('Prisma connected');
  }

  async onModuleDestroy(): Promise<void> {
    // In serverless, do NOT drain the pool — it must survive across warm
    // invocations. Only disconnect Prisma's internal bookkeeping.
    if (isServerless()) {
      return;
    }

    await this.$disconnect();
  }

  // -----------------------------------------------------------------------
  // Retry helper — wraps any Prisma call with exponential-backoff retries
  // for transient connection errors that can happen during cold starts or
  // when the DB pgBouncer restarts.
  // -----------------------------------------------------------------------
  async withRetry<T>(
    fn: () => Promise<T>,
    options: { maxAttempts?: number; baseDelayMs?: number } = {},
  ): Promise<T> {
    const maxAttempts = options.maxAttempts ?? 3;
    const baseDelayMs = options.baseDelayMs ?? 100;

    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (err) {
        lastError = err;

        if (!this.isRetryableError(err) || attempt === maxAttempts) {
          throw err;
        }

        const delay = baseDelayMs * 2 ** (attempt - 1);
        PrismaService.logger.warn(
          `DB transient error (attempt ${attempt}/${maxAttempts}), retrying in ${delay}ms`,
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    throw lastError;
  }

  private isRetryableError(err: unknown): boolean {
    if (!(err instanceof Error)) return false;

    const msg = err.message.toLowerCase();
    return (
      msg.includes('connection') ||
      msg.includes('timeout') ||
      msg.includes('econnreset') ||
      msg.includes('max clients reached') ||
      msg.includes('too many connections') ||
      msg.includes('pgbouncer') ||
      // Prisma P1xxx codes are connection-related
      /p10[0-9]{2}/i.test(msg)
    );
  }
}
