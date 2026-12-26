-- Только для ручного подтверждения одной проверенной заявки в PostgreSQL.
-- $1 = номер, который владелец видит на своём телефоне. Онлайн-API этого запроса нет.
WITH selected AS MATERIALIZED (
  SELECT account_id, candidate, pg_advisory_xact_lock(43218,hashtext(account_id))
  FROM happy_farm_recovery
  WHERE ticket = $1 AND restored_at IS NULL
    AND submitted_at >= now() - interval '24 hours'
    AND account_id ~ '^tg-[0-9]+$'
    AND (candidate->>'revision')::bigint = source_revision + 1
    AND candidate #>> '{state,starPlots}' = '0'
    AND candidate->>'isBot' = 'false'
  FOR UPDATE
), restored AS (
  INSERT INTO happy_farm_accounts (account_id,profile)
  SELECT account_id,candidate FROM selected
  ON CONFLICT (account_id) DO NOTHING
  RETURNING account_id
)
UPDATE happy_farm_recovery r SET restored_at=now()
FROM restored WHERE restored.account_id=r.account_id
RETURNING r.source_revision, r.candidate->>'revision' AS restored_revision,
  r.candidate #>> '{state,level}' AS level, r.candidate #>> '{state,coins}' AS coins;
