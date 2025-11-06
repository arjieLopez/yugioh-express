-- Migration: add username column if missing
ALTER TABLE users ADD COLUMN username VARCHAR(100) NULL;

-- (Optional) You can add a unique index on username if desired. Commented out to avoid conflicts in existing DBs.
-- CREATE UNIQUE INDEX ux_users_username ON users (username);
