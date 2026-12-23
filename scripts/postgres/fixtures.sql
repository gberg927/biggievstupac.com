INSERT INTO votes (id, voter_id, artist, created_at, country, region)
SELECT 'stats-' || n, 'stats-demo-' || n,
  (CASE WHEN n<=12 OR (n>20 AND n%3=0) THEN 'tupac' ELSE 'biggie' END)::artist,
  now() - (CASE WHEN n<=10 THEN n WHEN n<=40 THEN n*24 ELSE n*168 END) * interval '1 hour',
  CASE WHEN n<=40 THEN 'US' WHEN n<=49 THEN 'CA' WHEN n<=59 THEN 'FR' END,
  CASE WHEN n<=20 THEN 'CA' WHEN n<=40 THEN 'NY' END
FROM generate_series(1,65) AS n
ON CONFLICT (voter_id) DO NOTHING;
