import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796371638587 implements MigrationInterface {
    name = 'InitialSchema1796371638587'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "accounts" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "email" character varying(254), "username" character varying(32), "password_hash" character varying(255) NOT NULL, "full_name" character varying(100), "phone" character varying(10), "zalo_phone" character varying(10), "purpose" character varying(20), "role" character varying(10) NOT NULL DEFAULT 'USER', "status" character varying(10) NOT NULL DEFAULT 'ACTIVE', "is_email_verified" boolean, "lock_reason" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(), CONSTRAINT "UQ_477e3187cedfb5a3ac121e899c9" UNIQUE ("username"), CONSTRAINT "UQ_41704a57004fc60242d7996bd85" UNIQUE ("phone"), CONSTRAINT "chk_accounts_role_fields" CHECK ((
    "role" = 'USER'
    AND "email" IS NOT NULL
    AND "username" IS NULL
    AND "full_name" IS NOT NULL
    AND "phone" IS NOT NULL
    AND "purpose" IS NOT NULL
    AND "is_email_verified" IS NOT NULL
  ) OR (
    "role" = 'ADMIN'
    AND "username" IS NOT NULL
    AND "email" IS NULL
    AND "full_name" IS NULL
    AND "phone" IS NULL
    AND "zalo_phone" IS NULL
    AND "purpose" IS NULL
    AND "is_email_verified" IS NULL
    AND "status" = 'ACTIVE'
    AND "lock_reason" IS NULL
  )), CONSTRAINT "chk_accounts_lock_reason" CHECK ("status" <> 'LOCKED' OR
   ("lock_reason" IS NOT NULL AND
    btrim("lock_reason") <> '')), CONSTRAINT "chk_accounts_zalo_phone" CHECK ("zalo_phone" IS NULL OR "zalo_phone" ~ '^0[0-9]{9}$'), CONSTRAINT "chk_accounts_phone" CHECK ("phone" IS NULL OR "phone" ~ '^0[0-9]{9}$'), CONSTRAINT "chk_accounts_purpose" CHECK ("purpose" IN ('FIND_RENTAL', 'RENT_OUT', 'BOTH')), CONSTRAINT "chk_accounts_status" CHECK ("status" IN ('ACTIVE', 'LOCKED')), CONSTRAINT "chk_accounts_role" CHECK ("role" IN ('USER', 'ADMIN')), CONSTRAINT "PK_5a7a02c20412299d198e097a8fe" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_accounts_single_admin" ON "accounts" ("role") WHERE "role" = 'ADMIN'`);
        await queryRunner.query(`CREATE TABLE "auth_sessions" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "account_id" bigint NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(), CONSTRAINT "chk_auth_sessions_revoked_at" CHECK ("revoked_at" IS NULL OR
   "revoked_at" >= "created_at"), CONSTRAINT "chk_auth_sessions_expires_at" CHECK ("expires_at" > "created_at"), CONSTRAINT "PK_641507381f32580e8479efc36cd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_auth_sessions_account_id" ON "auth_sessions" ("account_id") `);
        await queryRunner.query(`CREATE TABLE "rental_types" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "name" character varying(100) NOT NULL, CONSTRAINT "UQ_4e6c817bfccc4611bc24cf760bd" UNIQUE ("name"), CONSTRAINT "PK_9f1941cf88f557c7914cb6e6970" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "amenities" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "name" character varying(100) NOT NULL, CONSTRAINT "UQ_8c5f9c7ff7e2174b53d4be10247" UNIQUE ("name"), CONSTRAINT "PK_c0777308847b3556086f2fb233e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "provinces" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "code" character varying(10) NOT NULL, "name" character varying(150) NOT NULL, CONSTRAINT "UQ_f4b684af62d5cb3aa174f6b9b8a" UNIQUE ("code"), CONSTRAINT "PK_2e4260eedbcad036ec53222e0c7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "wards" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "province_id" bigint NOT NULL, "code" character varying(10) NOT NULL, "name" character varying(150) NOT NULL, CONSTRAINT "UQ_24f16d2207b1dcb6ce07d81d20f" UNIQUE ("code"), CONSTRAINT "PK_f67afa72e02ac056570c0dde279" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_wards_province_id" ON "wards" ("province_id") `);
        await queryRunner.query(`CREATE TABLE "posts" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "owner_id" bigint NOT NULL, "rental_type_id" bigint NOT NULL, "ward_id" bigint NOT NULL, "title" character varying(150) NOT NULL, "description" text NOT NULL, "address_detail" character varying(255) NOT NULL, "area" numeric(7,2) NOT NULL, "rent_price" bigint NOT NULL, "deposit" bigint, "electricity_price" numeric, "water_price" numeric, "other_costs" character varying(500), "contact_name" character varying(100), "contact_phone" character varying(10) NOT NULL, "zalo_phone" character varying(10), "moderation_status" character varying(15) NOT NULL DEFAULT 'PENDING', "visibility_status" character varying(10) NOT NULL DEFAULT 'PUBLIC', "restriction_status" character varying(15) NOT NULL DEFAULT 'UNRESTRICTED', "rental_status" character varying(10) NOT NULL DEFAULT 'AVAILABLE', "is_deleted" boolean NOT NULL DEFAULT false, "content_version" bigint NOT NULL DEFAULT '1', "restriction_version" bigint NOT NULL DEFAULT '0', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(), "deleted_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "chk_posts_soft_delete" CHECK ((
    "is_deleted" = FALSE AND "deleted_at" IS NULL
  ) OR (
    "is_deleted" = TRUE AND "deleted_at" IS NOT NULL
  )), CONSTRAINT "chk_posts_restriction_version" CHECK ("restriction_version" >= 0), CONSTRAINT "chk_posts_content_version" CHECK ("content_version" >= 1), CONSTRAINT "chk_posts_rental_status" CHECK ("rental_status" IN ('AVAILABLE', 'RENTED')), CONSTRAINT "chk_posts_restriction_status" CHECK ("restriction_status" IN ('UNRESTRICTED', 'RESTRICTED')), CONSTRAINT "chk_posts_visibility_status" CHECK ("visibility_status" IN ('PUBLIC', 'HIDDEN')), CONSTRAINT "chk_posts_moderation_status" CHECK ("moderation_status" IN ('PENDING', 'APPROVED', 'REJECTED')), CONSTRAINT "chk_posts_zalo_phone" CHECK ("zalo_phone" IS NULL OR
   "zalo_phone" ~ '^0[0-9]{9}$'), CONSTRAINT "chk_posts_contact_phone" CHECK ("contact_phone" ~ '^0[0-9]{9}$'), CONSTRAINT "chk_posts_water_price" CHECK ("water_price" IS NULL OR
   ("water_price" >= 0 AND
    "water_price" < 'Infinity'::numeric)), CONSTRAINT "chk_posts_electricity_price" CHECK ("electricity_price" IS NULL OR
   ("electricity_price" >= 0 AND
    "electricity_price" < 'Infinity'::numeric)), CONSTRAINT "chk_posts_deposit" CHECK ("deposit" IS NULL OR
   "deposit" BETWEEN 0 AND 1000000000), CONSTRAINT "chk_posts_rent_price" CHECK ("rent_price" BETWEEN 1 AND 1000000000), CONSTRAINT "chk_posts_area" CHECK ("area" BETWEEN 1 AND 10000), CONSTRAINT "chk_posts_address_detail" CHECK (char_length(btrim("address_detail")) BETWEEN 1 AND 255), CONSTRAINT "chk_posts_description" CHECK (char_length(btrim("description")) BETWEEN 30 AND 5000), CONSTRAINT "chk_posts_title" CHECK (char_length(btrim("title")) BETWEEN 10 AND 150), CONSTRAINT "PK_2829ac61eff60fcec60d7274b9e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_posts_created_at" ON "posts" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_posts_ward_id" ON "posts" ("ward_id") `);
        await queryRunner.query(`CREATE INDEX "idx_posts_rental_type_id" ON "posts" ("rental_type_id") `);
        await queryRunner.query(`CREATE INDEX "idx_posts_owner_id" ON "posts" ("owner_id") `);
        await queryRunner.query(`CREATE TABLE "post_images" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "post_id" bigint NOT NULL, "file_path" character varying(500) NOT NULL, "is_cover" boolean NOT NULL DEFAULT false, "display_order" integer NOT NULL, CONSTRAINT "UQ_477b5f7d1fc12049ef488d59a02" UNIQUE ("file_path"), CONSTRAINT "uq_post_images_display_order" UNIQUE ("post_id", "display_order"), CONSTRAINT "chk_post_images_display_order" CHECK ("display_order" BETWEEN 1 AND 10), CONSTRAINT "PK_32fe67d8cdea0e7536320d7c454" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_post_images_cover" ON "post_images" ("post_id") WHERE "is_cover" = TRUE`);
        await queryRunner.query(`CREATE INDEX "idx_post_images_post_id" ON "post_images" ("post_id") `);
        await queryRunner.query(`CREATE TABLE "post_amenities" ("post_id" bigint NOT NULL, "amenity_id" bigint NOT NULL, CONSTRAINT "PK_c8e9e0ad0d6830985ee69afd0e6" PRIMARY KEY ("post_id", "amenity_id"))`);
        await queryRunner.query(`CREATE INDEX "idx_post_amenities_amenity_id" ON "post_amenities" ("amenity_id") `);
        await queryRunner.query(`CREATE TABLE "moderation_submissions" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "post_id" bigint NOT NULL, "submission_type" character varying(25) NOT NULL, "submitted_content_version" bigint NOT NULL, "submitted_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(), "reviewed_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "uq_moderation_submissions_post_id_id" UNIQUE ("post_id", "id"), CONSTRAINT "chk_moderation_submissions_reviewed_at" CHECK ("reviewed_at" IS NULL OR
   "reviewed_at" >= "submitted_at"), CONSTRAINT "chk_moderation_submissions_version" CHECK ("submitted_content_version" >= 1), CONSTRAINT "chk_moderation_submissions_type" CHECK ("submission_type" IN (
    'NEW',
    'EDITED',
    'REJECTED_REVIEW',
    'RESTRICTED_REVIEW'
  )), CONSTRAINT "PK_7a4d258937811ca0038f488690a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_moderation_submissions_pending" ON "moderation_submissions" ("post_id") WHERE "reviewed_at" IS NULL`);
        await queryRunner.query(`CREATE INDEX "idx_moderation_submissions_post_id" ON "moderation_submissions" ("post_id") `);
        await queryRunner.query(`CREATE TABLE "moderation_histories" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "post_id" bigint NOT NULL, "submission_id" bigint, "actor_id" bigint NOT NULL, "action" character varying(15) NOT NULL, "previous_state" jsonb, "new_state" jsonb NOT NULL, "reason" text, "note" character varying(1000), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(), CONSTRAINT "uq_moderation_histories_post_id_id" UNIQUE ("post_id", "id"), CONSTRAINT "chk_moderation_histories_note" CHECK ("action" = 'APPROVE' OR "note" IS NULL), CONSTRAINT "chk_moderation_histories_reason" CHECK ((
    "action" IN ('REJECT', 'RESTRICT')
    AND "reason" IS NOT NULL
    AND char_length(btrim("reason")) BETWEEN 1 AND 1000
  ) OR (
    "action" NOT IN ('REJECT', 'RESTRICT')
    AND "reason" IS NULL
  )), CONSTRAINT "chk_moderation_histories_state_type" CHECK ((
    "previous_state" IS NULL OR
    jsonb_typeof("previous_state") = 'object'
  ) AND jsonb_typeof("new_state") = 'object'), CONSTRAINT "chk_moderation_histories_previous_state" CHECK ((
    "action" = 'SUBMIT'
    AND "previous_state" IS NULL
  ) OR (
    "action" <> 'SUBMIT'
    AND "previous_state" IS NOT NULL
  )), CONSTRAINT "chk_moderation_histories_submission" CHECK ((
    "action" = 'RESTRICT'
    AND "submission_id" IS NULL
  ) OR (
    "action" IN (
      'SUBMIT',
      'RESUBMIT',
      'APPROVE',
      'REJECT'
    )
    AND "submission_id" IS NOT NULL
  )), CONSTRAINT "chk_moderation_histories_action" CHECK ("action" IN (
    'SUBMIT',
    'RESUBMIT',
    'APPROVE',
    'REJECT',
    'RESTRICT'
  )), CONSTRAINT "PK_43945ed399357db25c63b0eed73" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_moderation_histories_actor_id" ON "moderation_histories" ("actor_id") `);
        await queryRunner.query(`CREATE INDEX "idx_moderation_histories_submission_id" ON "moderation_histories" ("submission_id") `);
        await queryRunner.query(`CREATE INDEX "idx_moderation_histories_post_created" ON "moderation_histories" ("post_id", "created_at") `);
        await queryRunner.query(`CREATE TABLE "post_restrictions" ("id" bigint GENERATED ALWAYS AS IDENTITY NOT NULL, "post_id" bigint NOT NULL, "history_id" bigint NOT NULL, "report_id" bigint, "source" character varying(10) NOT NULL, "reason" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(), "resolved_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "UQ_e41a76765e1015f8123c93bf431" UNIQUE ("history_id"), CONSTRAINT "UQ_00093556000bf187ec3d97a40aa" UNIQUE ("report_id"), CONSTRAINT "chk_post_restrictions_resolved_at" CHECK ("resolved_at" IS NULL OR
   "resolved_at" >= "created_at"), CONSTRAINT "chk_post_restrictions_reason" CHECK (char_length(btrim("reason")) BETWEEN 1 AND 1000), CONSTRAINT "chk_post_restrictions_source" CHECK ("source" = 'DIRECT' AND "report_id" IS NULL), CONSTRAINT "PK_900874e48180cf321968408b3ae" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_post_restrictions_active" ON "post_restrictions" ("post_id") WHERE "resolved_at" IS NULL`);
        await queryRunner.query(`CREATE INDEX "idx_post_restrictions_post_id" ON "post_restrictions" ("post_id") `);
        await queryRunner.query(`DROP INDEX "public"."idx_moderation_histories_post_created"`);
        await queryRunner.query(`CREATE INDEX "idx_moderation_histories_post_created" ON "moderation_histories" ("post_id", "created_at") `);
        await queryRunner.query(`ALTER TABLE "auth_sessions" ADD CONSTRAINT "FK_e2f49e419f7c78c8ac041f6fd27" FOREIGN KEY ("account_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wards" ADD CONSTRAINT "FK_d5d88a978693bfe04cc6d55871d" FOREIGN KEY ("province_id") REFERENCES "provinces"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "posts" ADD CONSTRAINT "FK_b1af88132324949129771c184af" FOREIGN KEY ("owner_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "posts" ADD CONSTRAINT "FK_681de3a4b04c3d03ce94d9b3d7f" FOREIGN KEY ("rental_type_id") REFERENCES "rental_types"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "posts" ADD CONSTRAINT "FK_c87d7c14e8ae0f7116afa8671da" FOREIGN KEY ("ward_id") REFERENCES "wards"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "post_images" ADD CONSTRAINT "FK_cbea080987be6204e913a691aea" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "post_amenities" ADD CONSTRAINT "FK_bd3a084ff6ef2018bfa575cfb12" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "post_amenities" ADD CONSTRAINT "FK_ea8719882e71ad84d49a7509fd2" FOREIGN KEY ("amenity_id") REFERENCES "amenities"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "moderation_submissions" ADD CONSTRAINT "FK_e9c37801616697cd77d0aa6681a" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "moderation_histories" ADD CONSTRAINT "FK_e8c9b6eb757ac2b63583dce1768" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "moderation_histories" ADD CONSTRAINT "FK_bc0dc764f377f46cd424f725847" FOREIGN KEY ("post_id", "submission_id") REFERENCES "moderation_submissions"("post_id","id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "moderation_histories" ADD CONSTRAINT "FK_b4bd9baff829f41e6bd8995f79c" FOREIGN KEY ("actor_id") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "post_restrictions" ADD CONSTRAINT "FK_d192a82f3dfa77d913eb562ac7b" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "post_restrictions" ADD CONSTRAINT "FK_a1497d607ede309a54ef061a9a3" FOREIGN KEY ("post_id", "history_id") REFERENCES "moderation_histories"("post_id","id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "post_restrictions" DROP CONSTRAINT "FK_a1497d607ede309a54ef061a9a3"`);
        await queryRunner.query(`ALTER TABLE "post_restrictions" DROP CONSTRAINT "FK_d192a82f3dfa77d913eb562ac7b"`);
        await queryRunner.query(`ALTER TABLE "moderation_histories" DROP CONSTRAINT "FK_b4bd9baff829f41e6bd8995f79c"`);
        await queryRunner.query(`ALTER TABLE "moderation_histories" DROP CONSTRAINT "FK_bc0dc764f377f46cd424f725847"`);
        await queryRunner.query(`ALTER TABLE "moderation_histories" DROP CONSTRAINT "FK_e8c9b6eb757ac2b63583dce1768"`);
        await queryRunner.query(`ALTER TABLE "moderation_submissions" DROP CONSTRAINT "FK_e9c37801616697cd77d0aa6681a"`);
        await queryRunner.query(`ALTER TABLE "post_amenities" DROP CONSTRAINT "FK_ea8719882e71ad84d49a7509fd2"`);
        await queryRunner.query(`ALTER TABLE "post_amenities" DROP CONSTRAINT "FK_bd3a084ff6ef2018bfa575cfb12"`);
        await queryRunner.query(`ALTER TABLE "post_images" DROP CONSTRAINT "FK_cbea080987be6204e913a691aea"`);
        await queryRunner.query(`ALTER TABLE "posts" DROP CONSTRAINT "FK_c87d7c14e8ae0f7116afa8671da"`);
        await queryRunner.query(`ALTER TABLE "posts" DROP CONSTRAINT "FK_681de3a4b04c3d03ce94d9b3d7f"`);
        await queryRunner.query(`ALTER TABLE "posts" DROP CONSTRAINT "FK_b1af88132324949129771c184af"`);
        await queryRunner.query(`ALTER TABLE "wards" DROP CONSTRAINT "FK_d5d88a978693bfe04cc6d55871d"`);
        await queryRunner.query(`ALTER TABLE "auth_sessions" DROP CONSTRAINT "FK_e2f49e419f7c78c8ac041f6fd27"`);
        await queryRunner.query(`DROP INDEX "public"."idx_moderation_histories_post_created"`);
        await queryRunner.query(`CREATE INDEX "idx_moderation_histories_post_created" ON "moderation_histories" ("post_id", "created_at") `);
        await queryRunner.query(`DROP INDEX "public"."idx_post_restrictions_post_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_post_restrictions_active"`);
        await queryRunner.query(`DROP TABLE "post_restrictions"`);
        await queryRunner.query(`DROP INDEX "public"."idx_moderation_histories_post_created"`);
        await queryRunner.query(`DROP INDEX "public"."idx_moderation_histories_submission_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_moderation_histories_actor_id"`);
        await queryRunner.query(`DROP TABLE "moderation_histories"`);
        await queryRunner.query(`DROP INDEX "public"."idx_moderation_submissions_post_id"`);
        await queryRunner.query(`DROP INDEX "public"."uq_moderation_submissions_pending"`);
        await queryRunner.query(`DROP TABLE "moderation_submissions"`);
        await queryRunner.query(`DROP INDEX "public"."idx_post_amenities_amenity_id"`);
        await queryRunner.query(`DROP TABLE "post_amenities"`);
        await queryRunner.query(`DROP INDEX "public"."idx_post_images_post_id"`);
        await queryRunner.query(`DROP INDEX "public"."uq_post_images_cover"`);
        await queryRunner.query(`DROP TABLE "post_images"`);
        await queryRunner.query(`DROP INDEX "public"."idx_posts_owner_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_posts_rental_type_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_posts_ward_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_posts_created_at"`);
        await queryRunner.query(`DROP TABLE "posts"`);
        await queryRunner.query(`DROP INDEX "public"."idx_wards_province_id"`);
        await queryRunner.query(`DROP TABLE "wards"`);
        await queryRunner.query(`DROP TABLE "provinces"`);
        await queryRunner.query(`DROP TABLE "amenities"`);
        await queryRunner.query(`DROP TABLE "rental_types"`);
        await queryRunner.query(`DROP INDEX "public"."idx_auth_sessions_account_id"`);
        await queryRunner.query(`DROP TABLE "auth_sessions"`);
        await queryRunner.query(`DROP INDEX "public"."uq_accounts_single_admin"`);
        await queryRunner.query(`DROP TABLE "accounts"`);
    }

}
