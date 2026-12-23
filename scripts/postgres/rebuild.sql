-- Run in one READ COMMITTED transaction. Block inserts before taking the snapshot.
LOCK TABLE votes IN SHARE ROW EXCLUSIVE MODE;
DELETE FROM tally;
DELETE FROM geography;
DELETE FROM history;

INSERT INTO tally (artist, count)
SELECT a, count(v.id) FROM unnest(enum_range(NULL::artist)) AS a
LEFT JOIN votes v ON v.artist = a GROUP BY a;

INSERT INTO geography (location, tupac, biggie)
SELECT location, count(*) FILTER (WHERE artist='tupac'), count(*) FILTER (WHERE artist='biggie')
FROM (
  SELECT coalesce(country, '?') AS location, artist FROM votes
  UNION ALL
  SELECT 'US-' || region, artist FROM votes WHERE country='US' AND region IS NOT NULL
) AS locations GROUP BY location;

INSERT INTO history (hour, first_vote, tupac, biggie)
SELECT floor(extract(epoch FROM created_at) / 3600), floor(min(extract(epoch FROM created_at))),
  count(*) FILTER (WHERE artist='tupac'), count(*) FILTER (WHERE artist='biggie')
FROM votes GROUP BY 1;
