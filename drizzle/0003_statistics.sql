CREATE TABLE `geography` (
	`location` text PRIMARY KEY NOT NULL,
	`tupac` integer NOT NULL,
	`biggie` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `history` (
	`hour` integer PRIMARY KEY NOT NULL,
	`first_vote` integer NOT NULL,
	`tupac` integer NOT NULL,
	`biggie` integer NOT NULL
);
INSERT OR REPLACE INTO geography
SELECT location, sum(artist='tupac'), sum(artist='biggie') FROM (
  SELECT coalesce(country, '?') AS location, artist FROM votes
  UNION ALL
  SELECT 'US-' || region, artist FROM votes WHERE country='US' AND region IS NOT NULL
) GROUP BY location;

INSERT OR REPLACE INTO history
SELECT created_at/3600, min(created_at), sum(artist='tupac'), sum(artist='biggie')
FROM votes GROUP BY created_at/3600;

CREATE TRIGGER update_stats AFTER INSERT ON votes
BEGIN
  INSERT INTO geography VALUES (coalesce(NEW.country,'?'), NEW.artist='tupac', NEW.artist='biggie')
  ON CONFLICT(location) DO UPDATE SET tupac=tupac+excluded.tupac, biggie=biggie+excluded.biggie;
  INSERT INTO geography SELECT 'US-'||NEW.region, NEW.artist='tupac', NEW.artist='biggie'
  WHERE NEW.country='US' AND NEW.region IS NOT NULL
  ON CONFLICT(location) DO UPDATE SET tupac=tupac+excluded.tupac, biggie=biggie+excluded.biggie;
  INSERT INTO history VALUES (NEW.created_at/3600,NEW.created_at,NEW.artist='tupac',NEW.artist='biggie')
  ON CONFLICT(hour) DO UPDATE SET first_vote=min(first_vote,excluded.first_vote),
    tupac=tupac+excluded.tupac, biggie=biggie+excluded.biggie;
END;
