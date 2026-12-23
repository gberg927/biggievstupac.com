CREATE TABLE "engagement" (
	"minute" timestamp with time zone NOT NULL,
	"event" text NOT NULL,
	"hits" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "engagement_minute_event_pk" PRIMARY KEY("minute","event")
);
