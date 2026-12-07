import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOrdersPaymentsSubscriptions1796013965194 implements MigrationInterface {
    name = 'CreateOrdersPaymentsSubscriptions1796013965194'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`order_items\` (\`id\` int NOT NULL AUTO_INCREMENT, \`item_name\` varchar(200) NOT NULL, \`unit_price\` decimal(12,2) NOT NULL, \`quantity\` int NOT NULL DEFAULT '1', \`discount_percentage\` decimal(5,2) NOT NULL DEFAULT '0.00', \`discount_amount\` decimal(12,2) NOT NULL DEFAULT '0.00', \`total_price\` decimal(12,2) NOT NULL, \`order_id\` int NOT NULL, \`product_id\` int NULL, \`custom_request_id\` int NULL, UNIQUE INDEX \`REL_382621343ec9db9fd24f10bf1a\` (\`custom_request_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`payment_transactions\` (\`id\` int NOT NULL AUTO_INCREMENT, \`provider_reference\` varchar(150) NULL, \`status\` enum ('INITIATED', 'PENDING', 'SUCCESS', 'FAILED', 'CANCELLED') NOT NULL DEFAULT 'INITIATED', \`failure_reason\` text NULL, \`completed_at\` datetime NULL, \`notes\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`payment_id\` int NOT NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`subscription_plans\` (\`id\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(100) NOT NULL, \`description\` text NULL, \`price\` decimal(12,2) NOT NULL, \`currency\` varchar(3) NOT NULL, \`duration_in_days\` int NOT NULL, \`discount_percentage\` decimal(5,2) NOT NULL, \`is_active\` tinyint NOT NULL DEFAULT 1, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_ae18a0f6e0143f06474aa8cef1\` (\`name\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`subscriptions\` (\`id\` int NOT NULL AUTO_INCREMENT, \`status\` enum ('PENDING', 'APPROVED', 'ACTIVE', 'REJECTED', 'EXPIRED', 'CANCELLED') NOT NULL DEFAULT 'PENDING', \`plan_price\` decimal(12,2) NOT NULL, \`currency\` varchar(3) NOT NULL, \`discount_percentage\` decimal(5,2) NOT NULL, \`duration_in_days\` int NOT NULL, \`starts_at\` datetime NULL, \`ends_at\` datetime NULL, \`rejection_reason\` text NULL, \`reviewed_at\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`business_id\` int NOT NULL, \`plan_id\` int NOT NULL, \`reviewed_by\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`payments\` (\`id\` int NOT NULL AUTO_INCREMENT, \`payment_method\` enum ('SHAM_CASH', 'CASH_ON_DELIVERY') NOT NULL, \`status\` enum ('PENDING', 'PROCESSING', 'PAID', 'FAILED', 'CANCELLED', 'REFUNDED') NOT NULL DEFAULT 'PENDING', \`amount\` decimal(12,2) NOT NULL, \`currency\` varchar(3) NOT NULL, \`provider_reference\` varchar(150) NULL, \`paid_at\` datetime NULL, \`notes\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`order_id\` int NULL, \`subscription_id\` int NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`orders\` (\`id\` int NOT NULL AUTO_INCREMENT, \`order_number\` varchar(30) NOT NULL, \`order_type\` enum ('READY_PRODUCTS', 'CUSTOM') NOT NULL, \`status\` enum ('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED') NOT NULL DEFAULT 'PENDING', \`subtotal\` decimal(12,2) NOT NULL, \`discount_amount\` decimal(12,2) NOT NULL DEFAULT '0.00', \`total_amount\` decimal(12,2) NOT NULL, \`currency\` varchar(3) NOT NULL, \`delivery_address\` text NULL, \`notes\` text NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`customer_id\` int NOT NULL, \`business_id\` int NULL, \`quotation_id\` int NULL, UNIQUE INDEX \`IDX_75eba1c6b1a66b09f2a97e6927\` (\`order_number\`), UNIQUE INDEX \`REL_52eb1e54753dda6b4b504c04fb\` (\`quotation_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`order_items\` ADD CONSTRAINT \`FK_145532db85752b29c57d2b7b1f1\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`order_items\` ADD CONSTRAINT \`FK_9263386c35b6b242540f9493b00\` FOREIGN KEY (\`product_id\`) REFERENCES \`products\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`order_items\` ADD CONSTRAINT \`FK_382621343ec9db9fd24f10bf1ab\` FOREIGN KEY (\`custom_request_id\`) REFERENCES \`custom_requests\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`payment_transactions\` ADD CONSTRAINT \`FK_1f4dd90aece142a3a591cf4334b\` FOREIGN KEY (\`payment_id\`) REFERENCES \`payments\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`subscriptions\` ADD CONSTRAINT \`FK_db2522bf11c462ea1cdfa676614\` FOREIGN KEY (\`business_id\`) REFERENCES \`businesses\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`subscriptions\` ADD CONSTRAINT \`FK_e45fca5d912c3a2fab512ac25dc\` FOREIGN KEY (\`plan_id\`) REFERENCES \`subscription_plans\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`subscriptions\` ADD CONSTRAINT \`FK_bc88751973824dae43fa9956829\` FOREIGN KEY (\`reviewed_by\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`payments\` ADD CONSTRAINT \`FK_b2f7b823a21562eeca20e72b006\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`payments\` ADD CONSTRAINT \`FK_75848dfef07fd19027e08ca81d2\` FOREIGN KEY (\`subscription_id\`) REFERENCES \`subscriptions\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`orders\` ADD CONSTRAINT \`FK_772d0ce0473ac2ccfa26060dbe9\` FOREIGN KEY (\`customer_id\`) REFERENCES \`users\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`orders\` ADD CONSTRAINT \`FK_0e78f67403faf37092dce90d73a\` FOREIGN KEY (\`business_id\`) REFERENCES \`businesses\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`orders\` ADD CONSTRAINT \`FK_52eb1e54753dda6b4b504c04fb1\` FOREIGN KEY (\`quotation_id\`) REFERENCES \`quotations\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`
  ALTER TABLE \`order_items\`
  ADD CONSTRAINT \`CHK_order_items_one_source\`
  CHECK (
    (\`product_id\` IS NOT NULL AND \`custom_request_id\` IS NULL)
    OR
    (\`product_id\` IS NULL AND \`custom_request_id\` IS NOT NULL)
  )
`);

await queryRunner.query(`
  ALTER TABLE \`payments\`
  ADD CONSTRAINT \`CHK_payments_one_target\`
  CHECK (
    (\`order_id\` IS NOT NULL AND \`subscription_id\` IS NULL)
    OR
    (\`order_id\` IS NULL AND \`subscription_id\` IS NOT NULL)
  )
`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`orders\` DROP FOREIGN KEY \`FK_52eb1e54753dda6b4b504c04fb1\``);
        await queryRunner.query(`ALTER TABLE \`orders\` DROP FOREIGN KEY \`FK_0e78f67403faf37092dce90d73a\``);
        await queryRunner.query(`ALTER TABLE \`orders\` DROP FOREIGN KEY \`FK_772d0ce0473ac2ccfa26060dbe9\``);
        await queryRunner.query(`ALTER TABLE \`payments\` DROP FOREIGN KEY \`FK_75848dfef07fd19027e08ca81d2\``);
        await queryRunner.query(`ALTER TABLE \`payments\` DROP FOREIGN KEY \`FK_b2f7b823a21562eeca20e72b006\``);
        await queryRunner.query(`ALTER TABLE \`subscriptions\` DROP FOREIGN KEY \`FK_bc88751973824dae43fa9956829\``);
        await queryRunner.query(`ALTER TABLE \`subscriptions\` DROP FOREIGN KEY \`FK_e45fca5d912c3a2fab512ac25dc\``);
        await queryRunner.query(`ALTER TABLE \`subscriptions\` DROP FOREIGN KEY \`FK_db2522bf11c462ea1cdfa676614\``);
        await queryRunner.query(`ALTER TABLE \`payment_transactions\` DROP FOREIGN KEY \`FK_1f4dd90aece142a3a591cf4334b\``);
        await queryRunner.query(`ALTER TABLE \`order_items\` DROP FOREIGN KEY \`FK_382621343ec9db9fd24f10bf1ab\``);
        await queryRunner.query(`ALTER TABLE \`order_items\` DROP FOREIGN KEY \`FK_9263386c35b6b242540f9493b00\``);
        await queryRunner.query(`ALTER TABLE \`order_items\` DROP FOREIGN KEY \`FK_145532db85752b29c57d2b7b1f1\``);
        await queryRunner.query(`DROP INDEX \`REL_52eb1e54753dda6b4b504c04fb\` ON \`orders\``);
        await queryRunner.query(`DROP INDEX \`IDX_75eba1c6b1a66b09f2a97e6927\` ON \`orders\``);
        await queryRunner.query(`DROP TABLE \`orders\``);
        await queryRunner.query(`DROP TABLE \`payments\``);
        await queryRunner.query(`DROP TABLE \`subscriptions\``);
        await queryRunner.query(`DROP INDEX \`IDX_ae18a0f6e0143f06474aa8cef1\` ON \`subscription_plans\``);
        await queryRunner.query(`DROP TABLE \`subscription_plans\``);
        await queryRunner.query(`DROP TABLE \`payment_transactions\``);
        await queryRunner.query(`DROP INDEX \`REL_382621343ec9db9fd24f10bf1a\` ON \`order_items\``);
        await queryRunner.query(`DROP TABLE \`order_items\``);
    }

}
