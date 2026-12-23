CREATE TYPE "public"."artist" AS ENUM('tupac', 'biggie');--> statement-breakpoint
CREATE TABLE "geography" (
	"location" text PRIMARY KEY NOT NULL,
	"tupac" bigint DEFAULT 0 NOT NULL,
	"biggie" bigint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "history" (
	"hour" bigint PRIMARY KEY NOT NULL,
	"first_vote" bigint NOT NULL,
	"tupac" bigint DEFAULT 0 NOT NULL,
	"biggie" bigint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tally" (
	"artist" "artist" PRIMARY KEY NOT NULL,
	"count" bigint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "votes" (
	"id" text PRIMARY KEY NOT NULL,
	"voter_id" text NOT NULL,
	"artist" "artist" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"country" text,
	"region" text,
	"device" text,
	"referral" text,
	CONSTRAINT "votes_voter_id_unique" UNIQUE("voter_id")
);
--> statement-breakpoint
CREATE INDEX "votes_created_at" ON "votes" USING btree ("created_at");
--> statement-breakpoint
INSERT INTO tally (artist) VALUES ('tupac'), ('biggie');
--> statement-breakpoint
CREATE FUNCTION count_vote() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  t integer := (NEW.artist = 'tupac')::integer;
  b integer := (NEW.artist = 'biggie')::integer;
  seconds bigint := floor(extract(epoch FROM NEW.created_at));
BEGIN
  INSERT INTO tally (artist, count) VALUES (NEW.artist, 1)
  ON CONFLICT (artist) DO UPDATE SET count = tally.count + 1;

  INSERT INTO geography (location, tupac, biggie)
  SELECT coalesce(NEW.country, '?'), t, b
  UNION ALL
  SELECT 'US-' || NEW.region, t, b WHERE NEW.country = 'US' AND NEW.region IS NOT NULL
  ON CONFLICT (location) DO UPDATE SET
    tupac = geography.tupac + excluded.tupac, biggie = geography.biggie + excluded.biggie;

  INSERT INTO history (hour, first_vote, tupac, biggie)
  VALUES (floor(seconds / 3600.0), seconds, t, b)
  ON CONFLICT (hour) DO UPDATE SET
    first_vote = least(history.first_vote, excluded.first_vote),
    tupac = history.tupac + excluded.tupac, biggie = history.biggie + excluded.biggie;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER vote_inserted AFTER INSERT ON votes
FOR EACH ROW EXECUTE FUNCTION count_vote();
