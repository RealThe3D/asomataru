CREATE TABLE "guilds" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text,
	CONSTRAINT "guilds_id_unique" UNIQUE("id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"affection" integer,
	"coins" integer DEFAULT 0 NOT NULL,
	"temperatureUnit" text DEFAULT 'celsius' NOT NULL,
	CONSTRAINT "users_id_unique" UNIQUE("id")
);
