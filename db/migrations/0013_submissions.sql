-- 0013: Persist public corrections/submissions.
--
-- Until now the contact form claimed to record submissions but persisted nothing.
-- Every row starts as 'pending' and is only ever published after review, which is
-- the workflow described in docs/SECURITY-ADMIN.md.
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  page TEXT NOT NULL,
  message TEXT NOT NULL,
  source_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  ip_hash TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  reviewer_id TEXT,
  review_notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status, created_at);
CREATE INDEX IF NOT EXISTS idx_submissions_ip ON submissions(ip_hash, created_at);
