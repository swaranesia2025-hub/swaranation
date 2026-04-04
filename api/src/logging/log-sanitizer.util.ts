import {
  DEFAULT_MAX_ARRAY_ITEMS,
  DEFAULT_MAX_OBJECT_KEYS,
  DEFAULT_MAX_SANITIZE_DEPTH,
  DEFAULT_MAX_STRING_LENGTH,
  REDACTED_VALUE,
  SENSITIVE_FIELD_PATTERNS,
} from './logging.constants';

export interface SanitizeOptions {
  maxDepth?: number;
  maxObjectKeys?: number;
  maxArrayItems?: number;
  maxStringLength?: number;
}

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_FIELD_PATTERNS.some((pattern) => pattern.test(key));
}

function truncateString(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength)}...[truncated]`;
}

export function sanitizeForLog(
  value: unknown,
  options: SanitizeOptions = {},
  currentDepth = 0,
): unknown {
  const maxDepth = options.maxDepth ?? DEFAULT_MAX_SANITIZE_DEPTH;
  const maxObjectKeys = options.maxObjectKeys ?? DEFAULT_MAX_OBJECT_KEYS;
  const maxArrayItems = options.maxArrayItems ?? DEFAULT_MAX_ARRAY_ITEMS;
  const maxStringLength = options.maxStringLength ?? DEFAULT_MAX_STRING_LENGTH;

  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    return truncateString(value, maxStringLength);
  }

  if (
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    typeof value === 'bigint'
  ) {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Buffer.isBuffer(value)) {
    return `[Buffer length=${value.length}]`;
  }

  if (currentDepth >= maxDepth) {
    return '[MaxDepthReached]';
  }

  if (Array.isArray(value)) {
    const sliced = value.slice(0, maxArrayItems);
    const sanitized = sliced.map((item) =>
      sanitizeForLog(item, options, currentDepth + 1),
    );

    if (value.length > maxArrayItems) {
      sanitized.push(`[${value.length - maxArrayItems} more items]`);
    }

    return sanitized;
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    const limitedEntries = entries.slice(0, maxObjectKeys);
    const result: Record<string, unknown> = {};

    for (const [key, nestedValue] of limitedEntries) {
      if (isSensitiveKey(key)) {
        result[key] = REDACTED_VALUE;
        continue;
      }

      result[key] = sanitizeForLog(nestedValue, options, currentDepth + 1);
    }

    if (entries.length > maxObjectKeys) {
      result.__truncatedKeys = `${entries.length - maxObjectKeys} keys omitted`;
    }

    return result;
  }

  return String(value);
}
