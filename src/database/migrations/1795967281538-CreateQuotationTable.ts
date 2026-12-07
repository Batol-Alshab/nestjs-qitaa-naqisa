
import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateQuotationTable1795967281538
  implements MigrationInterface
{
  name = 'CreateQuotationTable1795967281538';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`quotations\` (
        \`id\` int NOT NULL AUTO_INCREMENT,
        \`version\` int NOT NULL,
        \`price\` decimal(12,2) NOT NULL,
        \`material\` varchar(100) NOT NULL,
        \`estimated_duration\` int NOT NULL,
        \`duration_unit\` enum ('HOURS', 'DAYS') NOT NULL DEFAULT 'DAYS',
        \`description\` text NULL,
        \`status\` enum ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
        \`valid_until\` datetime NULL,
        \`responded_at\` datetime NULL,
        \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`request_id\` int NOT NULL,
        \`created_by\` int NOT NULL,
        UNIQUE INDEX \`IDX_843b1f18c7ced30cb8309ee51e\` (\`request_id\`, \`version\`),
        PRIMARY KEY (\`id\`)
      ) ENGINE=InnoDB
    `);

    await queryRunner.query(`
      ALTER TABLE \`quotations\`
      ADD CONSTRAINT \`FK_3539926d4326673d2ab7d980dd7\`
      FOREIGN KEY (\`request_id\`)
      REFERENCES \`custom_requests\`(\`id\`)
      ON DELETE RESTRICT ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      ALTER TABLE \`quotations\`
      ADD CONSTRAINT \`FK_25dcb703da984fa66bde99af598\`
      FOREIGN KEY (\`created_by\`)
      REFERENCES \`users\`(\`id\`)
      ON DELETE RESTRICT ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`quotations\`
      DROP FOREIGN KEY \`FK_25dcb703da984fa66bde99af598\`
    `);

    await queryRunner.query(`
      ALTER TABLE \`quotations\`
      DROP FOREIGN KEY \`FK_3539926d4326673d2ab7d980dd7\`
    `);

    await queryRunner.query(`
      DROP INDEX \`IDX_843b1f18c7ced30cb8309ee51e\`
      ON \`quotations\`
    `);

    await queryRunner.query(`DROP TABLE \`quotations\``);
  }
}
