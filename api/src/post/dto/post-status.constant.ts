export const POST_STATUSES = ['DRAFT', 'PUBLISHED'] as const;
export type PostStatusValue = (typeof POST_STATUSES)[number];
