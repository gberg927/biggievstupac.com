INSERT OR REPLACE INTO geography
SELECT location, sum(artist='tupac'), sum(artist='biggie') FROM (
  SELECT coalesce(country, '?') AS location, artist FROM votes
  UNION ALL
  SELECT 'US-' || region, artist FROM votes WHERE country='US' AND region IS NOT NULL
) GROUP BY location;

INSERT OR REPLACE INTO history
SELECT created_at/3600, min(created_at), sum(artist='tupac'), sum(artist='biggie')
FROM votes GROUP BY created_at/3600;
