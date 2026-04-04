export const SENSITIVE_FIELD_PATTERNS: ReadonlyArray<RegExp> = [
  /password/i,
  /passphrase/i,
  /token/i,
  /authorization/i,
  /cookie/i,
  /secret/i,
  /credential/i,
  /api[-_]?key/i,
  /session/i,
];

export const REDACTED_VALUE = '[REDACTED]';

export const DEFAULT_MAX_SANITIZE_DEPTH = 5;
export const DEFAULT_MAX_OBJECT_KEYS = 50;
export const DEFAULT_MAX_ARRAY_ITEMS = 50;
export const DEFAULT_MAX_STRING_LENGTH = 1000;
