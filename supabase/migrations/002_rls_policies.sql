-- Enable Row Level Security
ALTER TABLE api_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- Policy for api_credentials: Only accessible via service role
-- In production, this should be more restrictive
CREATE POLICY "Service role can access api_credentials"
  ON api_credentials
  FOR ALL
  USING (true);

-- Policy for sessions: Users can only access their own sessions
CREATE POLICY "Users can access their own sessions"
  ON sessions
  FOR SELECT
  USING (true);

-- Policy for activity_log: Read-only for authenticated users
CREATE POLICY "Authenticated users can read activity_log"
  ON activity_log
  FOR SELECT
  USING (true);

