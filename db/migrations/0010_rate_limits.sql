-- 0010: Fixed-window rate limiting for public and authentication endpoints.
-- Backs src/lib/rate-limit.ts. Apply this migration before deploying the code
-- that calls it, otherwise the limiters fail open (requests are allowed).
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, window_start)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window_start);
