const SCRIPT_LIKE_TAGS = /<(script|style|iframe|object|embed|link|meta)[\s\S]*?>[\s\S]*?<\/\1>/gi;
const EVENT_HANDLER_ATTRS = /\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi;
const JAVASCRIPT_PROTOCOL = /(href|src)\s*=\s*("|')\s*javascript:[\s\S]*?\2/gi;
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;

export function sanitizePlainText(input: string, maxLength?: number): string {
  const normalized = input.replace(CONTROL_CHARS, '').trim();
  if (!maxLength || normalized.length <= maxLength) {
    return normalized;
  }

  return normalized.slice(0, maxLength);
}

export function sanitizeRichText(input: string): string {
  return input
    .replace(SCRIPT_LIKE_TAGS, '')
    .replace(EVENT_HANDLER_ATTRS, '')
    .replace(JAVASCRIPT_PROTOCOL, '$1="#"')
    .replace(CONTROL_CHARS, '')
    .trim();
}
