-- AlterTable
ALTER TABLE `SiteSetting` ADD COLUMN `notifyBookings` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `notifyEmail` VARCHAR(191) NULL;
