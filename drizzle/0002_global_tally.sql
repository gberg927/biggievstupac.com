CREATE TABLE `tally` (
	`artist` text PRIMARY KEY NOT NULL,
	`count` integer DEFAULT 0 NOT NULL
);
INSERT OR REPLACE INTO tally (artist, count)
SELECT 'tupac', count(*) FROM votes WHERE artist = 'tupac'
UNION ALL
SELECT 'biggie', count(*) FROM votes WHERE artist = 'biggie';

CREATE TRIGGER count_vote AFTER INSERT ON votes
BEGIN
  UPDATE tally SET count = count + 1 WHERE artist = NEW.artist;
END;
