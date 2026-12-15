CREATE TABLE "aircraft" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tail_number" text NOT NULL,
	"type" text NOT NULL,
	"make" text NOT NULL,
	"model" text NOT NULL,
	"year" integer NOT NULL,
	"lifecycle" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "aircraft_tail_number_uppercase" CHECK ("aircraft"."tail_number" = upper("aircraft"."tail_number")),
	CONSTRAINT "aircraft_type_valid" CHECK ("aircraft"."type" IN ('helicopter', 'jet', 'turboprop')),
	CONSTRAINT "aircraft_lifecycle_valid" CHECK ("aircraft"."lifecycle" IN ('active', 'retired')),
	CONSTRAINT "aircraft_year_valid" CHECK ("aircraft"."year" > 1900 AND "aircraft"."year" <= EXTRACT(YEAR FROM CURRENT_DATE)::integer),
	CONSTRAINT "aircraft_text_not_blank" CHECK (length(trim("aircraft"."make")) > 0 AND length(trim("aircraft"."model")) > 0)
);
--> statement-breakpoint
ALTER TABLE "aircraft" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "aircraft_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"aircraft_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "aircraft_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "issue_assignments" (
	"issue_id" uuid NOT NULL,
	"mechanic_id" uuid NOT NULL,
	"assigned_by" uuid NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "issue_assignments_issue_id_mechanic_id_pk" PRIMARY KEY("issue_id","mechanic_id")
);
--> statement-breakpoint
ALTER TABLE "issue_assignments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "issue_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"issue_id" uuid NOT NULL,
	"actor_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "issue_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "issues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"aircraft_id" uuid NOT NULL,
	"reporter_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"component" text,
	"severity" text NOT NULL,
	"status" text DEFAULT 'reported' NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"schedule_start" timestamp with time zone,
	"schedule_end" timestamp with time zone,
	"cancellation_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "issues_text_not_blank" CHECK (length(trim("issues"."title")) > 0 AND length(trim("issues"."description")) > 0),
	CONSTRAINT "issues_severity_valid" CHECK ("issues"."severity" IN ('low', 'medium', 'high')),
	CONSTRAINT "issues_status_valid" CHECK ("issues"."status" IN ('reported', 'scheduled', 'in_progress', 'resolved', 'cancelled')),
	CONSTRAINT "issues_schedule_pair" CHECK (("issues"."schedule_start" IS NULL AND "issues"."schedule_end" IS NULL) OR ("issues"."schedule_start" IS NOT NULL AND "issues"."schedule_end" IS NOT NULL AND "issues"."schedule_end" > "issues"."schedule_start")),
	CONSTRAINT "issues_status_schedule" CHECK (("issues"."status" = 'reported' AND "issues"."schedule_start" IS NULL) OR ("issues"."status" IN ('scheduled', 'in_progress', 'resolved') AND "issues"."schedule_start" IS NOT NULL) OR "issues"."status" = 'cancelled'),
	CONSTRAINT "issues_cancellation_reason" CHECK (("issues"."status" = 'cancelled' AND "issues"."cancellation_reason" IS NOT NULL AND length(trim("issues"."cancellation_reason")) > 0) OR ("issues"."status" <> 'cancelled' AND "issues"."cancellation_reason" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "issues" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "people" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "people_name_not_blank" CHECK (length(trim("people"."name")) > 0),
	CONSTRAINT "people_role_valid" CHECK ("people"."role" IN ('pilot', 'mechanic', 'service_manager'))
);
--> statement-breakpoint
ALTER TABLE "people" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "replaced_parts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_record_id" uuid NOT NULL,
	"part_name" text NOT NULL,
	"part_number" text NOT NULL,
	"old_serial_number" text NOT NULL,
	"new_serial_number" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "replaced_parts_fields_not_blank" CHECK (length(trim("replaced_parts"."part_name")) > 0 AND length(trim("replaced_parts"."part_number")) > 0 AND length(trim("replaced_parts"."old_serial_number")) > 0 AND length(trim("replaced_parts"."new_serial_number")) > 0)
);
--> statement-breakpoint
ALTER TABLE "replaced_parts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "service_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"issue_id" uuid NOT NULL,
	"cycle_number" integer NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"work_summary" text DEFAULT '' NOT NULL,
	"started_by" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_by" uuid,
	"finalized_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_records_cycle_positive" CHECK ("service_records"."cycle_number" > 0),
	CONSTRAINT "service_records_status_valid" CHECK ("service_records"."status" IN ('draft', 'final')),
	CONSTRAINT "service_records_final_complete" CHECK (("service_records"."status" = 'draft' AND "service_records"."completed_by" IS NULL AND "service_records"."finalized_at" IS NULL) OR ("service_records"."status" = 'final' AND "service_records"."completed_by" IS NOT NULL AND "service_records"."finalized_at" IS NOT NULL AND length(trim("service_records"."work_summary")) > 0))
);
--> statement-breakpoint
ALTER TABLE "service_records" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "aircraft_events" ADD CONSTRAINT "aircraft_events_aircraft_id_aircraft_id_fk" FOREIGN KEY ("aircraft_id") REFERENCES "public"."aircraft"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "aircraft_events" ADD CONSTRAINT "aircraft_events_actor_id_people_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."people"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_assignments" ADD CONSTRAINT "issue_assignments_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_assignments" ADD CONSTRAINT "issue_assignments_mechanic_id_people_id_fk" FOREIGN KEY ("mechanic_id") REFERENCES "public"."people"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_assignments" ADD CONSTRAINT "issue_assignments_assigned_by_people_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "public"."people"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_events" ADD CONSTRAINT "issue_events_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_events" ADD CONSTRAINT "issue_events_actor_id_people_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."people"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_aircraft_id_aircraft_id_fk" FOREIGN KEY ("aircraft_id") REFERENCES "public"."aircraft"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_reporter_id_people_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."people"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "replaced_parts" ADD CONSTRAINT "replaced_parts_service_record_id_service_records_id_fk" FOREIGN KEY ("service_record_id") REFERENCES "public"."service_records"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT "service_records_issue_id_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."issues"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT "service_records_started_by_people_id_fk" FOREIGN KEY ("started_by") REFERENCES "public"."people"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_records" ADD CONSTRAINT "service_records_completed_by_people_id_fk" FOREIGN KEY ("completed_by") REFERENCES "public"."people"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "aircraft_tail_number_key" ON "aircraft" USING btree ("tail_number");--> statement-breakpoint
CREATE INDEX "aircraft_lifecycle_type_idx" ON "aircraft" USING btree ("lifecycle","type");--> statement-breakpoint
CREATE INDEX "aircraft_events_aircraft_created_idx" ON "aircraft_events" USING btree ("aircraft_id","created_at");--> statement-breakpoint
CREATE INDEX "issue_assignments_mechanic_idx" ON "issue_assignments" USING btree ("mechanic_id");--> statement-breakpoint
CREATE INDEX "issue_events_issue_created_idx" ON "issue_events" USING btree ("issue_id","created_at");--> statement-breakpoint
CREATE INDEX "issues_aircraft_created_idx" ON "issues" USING btree ("aircraft_id","created_at");--> statement-breakpoint
CREATE INDEX "issues_status_severity_observed_idx" ON "issues" USING btree ("status","severity","observed_at");--> statement-breakpoint
CREATE INDEX "issues_schedule_start_idx" ON "issues" USING btree ("schedule_start");--> statement-breakpoint
CREATE INDEX "people_role_active_idx" ON "people" USING btree ("role","active");--> statement-breakpoint
CREATE INDEX "replaced_parts_record_created_idx" ON "replaced_parts" USING btree ("service_record_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "service_records_issue_cycle_key" ON "service_records" USING btree ("issue_id","cycle_number");--> statement-breakpoint
CREATE UNIQUE INDEX "service_records_one_draft_key" ON "service_records" USING btree ("issue_id") WHERE "service_records"."status" = 'draft';--> statement-breakpoint
CREATE INDEX "service_records_issue_started_idx" ON "service_records" USING btree ("issue_id","started_at");--> statement-breakpoint
CREATE POLICY "crud-app_readonly-app_pilot-app_mechanic-app_service_manager-policy-select" ON "aircraft" AS PERMISSIVE FOR SELECT TO "app_mechanic", "app_pilot", "app_readonly", "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "aircraft_insert" ON "aircraft" AS PERMISSIVE FOR INSERT TO "app_service_manager" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "aircraft_update" ON "aircraft" AS PERMISSIVE FOR UPDATE TO "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "crud-app_readonly-app_pilot-app_mechanic-app_service_manager-policy-select" ON "aircraft_events" AS PERMISSIVE FOR SELECT TO "app_mechanic", "app_pilot", "app_readonly", "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "aircraft_events_insert" ON "aircraft_events" AS PERMISSIVE FOR INSERT TO "app_mechanic", "app_pilot", "app_service_manager" WITH CHECK ("aircraft_events"."actor_id" = NULLIF(current_setting('app.actor_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "crud-app_readonly-app_pilot-app_mechanic-app_service_manager-policy-select" ON "issue_assignments" AS PERMISSIVE FOR SELECT TO "app_mechanic", "app_pilot", "app_readonly", "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "crud-app_service_manager-policy-insert" ON "issue_assignments" AS PERMISSIVE FOR INSERT TO "app_service_manager" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "crud-app_service_manager-policy-update" ON "issue_assignments" AS PERMISSIVE FOR UPDATE TO "app_service_manager" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "crud-app_service_manager-policy-delete" ON "issue_assignments" AS PERMISSIVE FOR DELETE TO "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "crud-app_readonly-app_pilot-app_mechanic-app_service_manager-policy-select" ON "issue_events" AS PERMISSIVE FOR SELECT TO "app_mechanic", "app_pilot", "app_readonly", "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "issue_events_insert" ON "issue_events" AS PERMISSIVE FOR INSERT TO "app_mechanic", "app_pilot", "app_service_manager" WITH CHECK ("issue_events"."actor_id" = NULLIF(current_setting('app.actor_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "crud-app_readonly-app_pilot-app_mechanic-app_service_manager-policy-select" ON "issues" AS PERMISSIVE FOR SELECT TO "app_mechanic", "app_pilot", "app_readonly", "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "issues_insert" ON "issues" AS PERMISSIVE FOR INSERT TO "app_mechanic", "app_pilot", "app_service_manager" WITH CHECK ("issues"."reporter_id" = NULLIF(current_setting('app.actor_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "issues_manager_update" ON "issues" AS PERMISSIVE FOR UPDATE TO "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "issues_mechanic_update" ON "issues" AS PERMISSIVE FOR UPDATE TO "app_mechanic" USING ("issues"."status" = 'in_progress' OR ("issues"."status" IN ('reported', 'scheduled') AND EXISTS (SELECT 1 FROM issue_assignments assignment WHERE assignment.issue_id = "issues"."id" AND assignment.mechanic_id = NULLIF(current_setting('app.actor_id', true), '')::uuid)));--> statement-breakpoint
CREATE POLICY "crud-app_readonly-app_pilot-app_mechanic-app_service_manager-policy-select" ON "people" AS PERMISSIVE FOR SELECT TO "app_mechanic", "app_pilot", "app_readonly", "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "people_insert" ON "people" AS PERMISSIVE FOR INSERT TO "app_service_manager" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "people_update" ON "people" AS PERMISSIVE FOR UPDATE TO "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "crud-app_readonly-app_pilot-app_mechanic-app_service_manager-policy-select" ON "replaced_parts" AS PERMISSIVE FOR SELECT TO "app_mechanic", "app_pilot", "app_readonly", "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "crud-app_service_manager-policy-insert" ON "replaced_parts" AS PERMISSIVE FOR INSERT TO "app_service_manager" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "crud-app_service_manager-policy-update" ON "replaced_parts" AS PERMISSIVE FOR UPDATE TO "app_service_manager" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "crud-app_service_manager-policy-delete" ON "replaced_parts" AS PERMISSIVE FOR DELETE TO "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "crud-app_mechanic-policy-insert" ON "replaced_parts" AS PERMISSIVE FOR INSERT TO "app_mechanic" WITH CHECK (EXISTS (SELECT 1 FROM service_records record JOIN issues issue ON issue.id = record.issue_id JOIN issue_assignments assignment ON assignment.issue_id = issue.id WHERE record.id = "replaced_parts"."service_record_id" AND record.status = 'draft' AND issue.status = 'in_progress' AND assignment.mechanic_id = NULLIF(current_setting('app.actor_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "crud-app_mechanic-policy-update" ON "replaced_parts" AS PERMISSIVE FOR UPDATE TO "app_mechanic" USING (EXISTS (SELECT 1 FROM service_records record JOIN issues issue ON issue.id = record.issue_id JOIN issue_assignments assignment ON assignment.issue_id = issue.id WHERE record.id = "replaced_parts"."service_record_id" AND record.status = 'draft' AND issue.status = 'in_progress' AND assignment.mechanic_id = NULLIF(current_setting('app.actor_id', true), '')::uuid)) WITH CHECK (EXISTS (SELECT 1 FROM service_records record JOIN issues issue ON issue.id = record.issue_id JOIN issue_assignments assignment ON assignment.issue_id = issue.id WHERE record.id = "replaced_parts"."service_record_id" AND record.status = 'draft' AND issue.status = 'in_progress' AND assignment.mechanic_id = NULLIF(current_setting('app.actor_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "crud-app_mechanic-policy-delete" ON "replaced_parts" AS PERMISSIVE FOR DELETE TO "app_mechanic" USING (EXISTS (SELECT 1 FROM service_records record JOIN issues issue ON issue.id = record.issue_id JOIN issue_assignments assignment ON assignment.issue_id = issue.id WHERE record.id = "replaced_parts"."service_record_id" AND record.status = 'draft' AND issue.status = 'in_progress' AND assignment.mechanic_id = NULLIF(current_setting('app.actor_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "crud-app_readonly-app_pilot-app_mechanic-app_service_manager-policy-select" ON "service_records" AS PERMISSIVE FOR SELECT TO "app_mechanic", "app_pilot", "app_readonly", "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "service_records_insert" ON "service_records" AS PERMISSIVE FOR INSERT TO "app_mechanic", "app_service_manager" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "crud-app_service_manager-policy-insert" ON "service_records" AS PERMISSIVE FOR INSERT TO "app_service_manager" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "crud-app_service_manager-policy-update" ON "service_records" AS PERMISSIVE FOR UPDATE TO "app_service_manager" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "crud-app_service_manager-policy-delete" ON "service_records" AS PERMISSIVE FOR DELETE TO "app_service_manager" USING (true);--> statement-breakpoint
CREATE POLICY "service_records_mechanic_update" ON "service_records" AS PERMISSIVE FOR UPDATE TO "app_mechanic" USING ("service_records"."status" = 'draft' AND EXISTS (SELECT 1 FROM issues issue WHERE issue.id = "service_records"."issue_id" AND issue.status = 'in_progress')) WITH CHECK ("service_records"."status" = 'final' OR EXISTS (SELECT 1 FROM issue_assignments assignment WHERE assignment.issue_id = "service_records"."issue_id" AND assignment.mechanic_id = NULLIF(current_setting('app.actor_id', true), '')::uuid));