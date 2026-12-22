WITH RECURSIVE samples(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM samples WHERE n<65)
INSERT OR IGNORE INTO votes (id,voter_id,artist,created_at,country,region)
SELECT 'stats-'||n,'stats-demo-'||n,
  CASE WHEN n<=12 OR (n>20 AND n%3=0) THEN 'tupac' ELSE 'biggie' END,
  unixepoch() - CASE WHEN n<=10 THEN n*3600 WHEN n<=40 THEN n*86400 ELSE n*604800 END,
  CASE WHEN n<=40 THEN 'US' WHEN n<=49 THEN 'CA' WHEN n<=59 THEN 'FR' ELSE NULL END,
  CASE WHEN n<=20 THEN 'CA' WHEN n<=40 THEN 'NY' ELSE NULL END
FROM samples;
