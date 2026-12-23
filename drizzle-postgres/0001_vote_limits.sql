CREATE TABLE "vote_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"window" timestamp with time zone NOT NULL,
	"attempts" bigint DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX "vote_limits_window" ON "vote_limits" USING btree ("window");