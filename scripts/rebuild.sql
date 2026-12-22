INSERT OR REPLACE INTO tally (artist, count)
SELECT 'tupac', count(*) FROM votes WHERE artist = 'tupac'
UNION ALL
SELECT 'biggie', count(*) FROM votes WHERE artist = 'biggie';
