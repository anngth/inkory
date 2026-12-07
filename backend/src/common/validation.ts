import { Transform } from 'class-transformer';

/** 3–30 chars, letters, digits and underscore (safe in URLs and paths). */
export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;
export const USERNAME_MESSAGE =
  'username must be 3-30 characters: letters, numbers or underscore';

/** Usernames that would collide with fixed routes such as GET /users/profile. */
export const RESERVED_USERNAMES = ['profile', 'settings', 'admin', 'api'];

/** Trim + lowercase emails so lookups and uniqueness are case-insensitive. */
export const NormalizeEmail = () =>
  Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );

/** Only absolute https URLs for user-supplied image links. */
export const HTTPS_URL_OPTIONS = {
  protocols: ['https'],
  require_protocol: true,
};
