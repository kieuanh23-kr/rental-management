import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUniqueAccountEmail1796396041457 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        CREATE UNIQUE INDEX "uq_accounts_email_ci"
        ON "public"."accounts" (LOWER("email"))
        WHERE "email" IS NOT NULL
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        DROP INDEX "public"."uq_accounts_email_ci"
    `);
    }

}
