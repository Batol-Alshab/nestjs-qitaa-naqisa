import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateBusinesses1795962776136 implements MigrationInterface {
    name = 'CreateBusinesses1795962776136'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`businesses\` (\`id\` int NOT NULL AUTO_INCREMENT, \`business_name\` varchar(150) NOT NULL, \`address\` varchar(255) NOT NULL, \`description\` text NULL, \`status\` enum ('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING', \`rejection_reason\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`owner_user_id\` int NOT NULL, UNIQUE INDEX \`REL_19fedc48aa416c30f3fa1cfb11\` (\`owner_user_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`users\` CHANGE \`email\` \`email\` varchar(254) NULL`);
        await queryRunner.query(`ALTER TABLE \`businesses\` ADD CONSTRAINT \`FK_19fedc48aa416c30f3fa1cfb11e\` FOREIGN KEY (\`owner_user_id\`) REFERENCES \`users\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`businesses\` DROP FOREIGN KEY \`FK_19fedc48aa416c30f3fa1cfb11e\``);
        await queryRunner.query(`ALTER TABLE \`users\` CHANGE \`email\` \`email\` varchar(254) NULL DEFAULT 'NULL'`);
        await queryRunner.query(`DROP INDEX \`REL_19fedc48aa416c30f3fa1cfb11\` ON \`businesses\``);
        await queryRunner.query(`DROP TABLE \`businesses\``);
    }

}
