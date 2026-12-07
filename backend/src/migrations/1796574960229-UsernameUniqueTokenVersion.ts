import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * 2026-12-06 security audit:
 * - users.username must be unique (prevents impersonation). De-duplicate
 *   existing usernames before running (see docs/deployment.md).
 * - users.tokenVersion enables server-side JWT revocation on logout.
 */
export class UsernameUniqueTokenVersion1796574960229 implements MigrationInterface {
  name = 'UsernameUniqueTokenVersion1796574960229';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "tokenVersion" integer NOT NULL DEFAULT '0'`);
    await queryRunner.query(
      `ALTER TABLE "users" ADD CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "tokenVersion"`);
  }
}
