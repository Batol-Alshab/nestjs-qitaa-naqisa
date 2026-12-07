import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateManufacturingTables1795966478321 implements MigrationInterface {
    name = 'CreateManufacturingTables1795966478321'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`request_attachments\` (\`id\` int NOT NULL AUTO_INCREMENT, \`file_url\` varchar(500) NOT NULL, \`file_type\` enum ('CUSTOMER_UPLOAD', 'FINAL_DESIGN') NOT NULL DEFAULT 'CUSTOMER_UPLOAD', \`description\` varchar(255) NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`request_id\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`request_measurements\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(100) NOT NULL, \`value\` decimal(10,2) NOT NULL, \`unit\` varchar(30) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`request_id\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`request_status_history\` (\`id\` int NOT NULL AUTO_INCREMENT, \`old_status\` enum ('PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT', 'CONFIRMED', 'BEING_EXECUTED', 'READY', 'DELIVERED', 'REJECTED', 'CANCELLED') NULL, \`new_status\` enum ('PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT', 'CONFIRMED', 'BEING_EXECUTED', 'READY', 'DELIVERED', 'REJECTED', 'CANCELLED') NOT NULL, \`note\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`request_id\` int NOT NULL, \`changed_by\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`custom_requests\` (\`id\` int NOT NULL AUTO_INCREMENT, \`title\` varchar(150) NOT NULL, \`description\` text NOT NULL, \`status\` enum ('PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT', 'CONFIRMED', 'BEING_EXECUTED', 'READY', 'DELIVERED', 'REJECTED', 'CANCELLED') NOT NULL DEFAULT 'PENDING', \`admin_notes\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`customer_id\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`request_attachments\` ADD CONSTRAINT \`FK_8cde69b56c722cafc14d99f95f3\` FOREIGN KEY (\`request_id\`) REFERENCES \`custom_requests\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`request_measurements\` ADD CONSTRAINT \`FK_74243a1fa45917572489bd58494\` FOREIGN KEY (\`request_id\`) REFERENCES \`custom_requests\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`request_status_history\` ADD CONSTRAINT \`FK_b20108dc65faaad4d2138da6028\` FOREIGN KEY (\`request_id\`) REFERENCES \`custom_requests\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`request_status_history\` ADD CONSTRAINT \`FK_3920524144f7b85e065ee438375\` FOREIGN KEY (\`changed_by\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`custom_requests\` ADD CONSTRAINT \`FK_93a7a06fce1df89addb4a11ecb9\` FOREIGN KEY (\`customer_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`custom_requests\` DROP FOREIGN KEY \`FK_93a7a06fce1df89addb4a11ecb9\``);
        await queryRunner.query(`ALTER TABLE \`request_status_history\` DROP FOREIGN KEY \`FK_3920524144f7b85e065ee438375\``);
        await queryRunner.query(`ALTER TABLE \`request_status_history\` DROP FOREIGN KEY \`FK_b20108dc65faaad4d2138da6028\``);
        await queryRunner.query(`ALTER TABLE \`request_measurements\` DROP FOREIGN KEY \`FK_74243a1fa45917572489bd58494\``);
        await queryRunner.query(`ALTER TABLE \`request_attachments\` DROP FOREIGN KEY \`FK_8cde69b56c722cafc14d99f95f3\``);
        await queryRunner.query(`DROP TABLE \`custom_requests\``);
        await queryRunner.query(`DROP TABLE \`request_status_history\``);
        await queryRunner.query(`DROP TABLE \`request_measurements\``);
        await queryRunner.query(`DROP TABLE \`request_attachments\``);
    }

}
