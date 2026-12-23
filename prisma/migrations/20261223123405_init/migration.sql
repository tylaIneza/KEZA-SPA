-- CreateTable
CREATE TABLE `AdminUser` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `passwordHash` VARCHAR(100) NOT NULL,
    `role` ENUM('OWNER', 'ADMIN', 'STAFF') NOT NULL DEFAULT 'ADMIN',
    `active` BOOLEAN NOT NULL DEFAULT true,
    `failedLogins` INTEGER NOT NULL DEFAULT 0,
    `lockedUntil` DATETIME(3) NULL,
    `lastLoginAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AdminUser_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AdminSession` (
    `id` VARCHAR(64) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastUsedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `ipHash` VARCHAR(64) NULL,
    `userAgent` VARCHAR(255) NULL,

    INDEX `AdminSession_userId_idx`(`userId`),
    INDEX `AdminSession_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SiteSetting` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `businessName` VARCHAR(120) NOT NULL DEFAULT 'KEZA SPA',
    `businessCategory` VARCHAR(120) NOT NULL DEFAULT 'Massage & Wellness',
    `taglineEn` VARCHAR(200) NOT NULL DEFAULT 'Relax Your Body, Refresh Your Mind.',
    `taglineRw` VARCHAR(200) NOT NULL DEFAULT 'Ruhura Umubiri, Uruhure Ubwenge.',
    `taglineFr` VARCHAR(200) NOT NULL DEFAULT 'Détendez votre corps, ressourcez votre esprit.',
    `logoUrl` VARCHAR(255) NULL,
    `whatsappNumber` VARCHAR(20) NOT NULL DEFAULT '250781292120',
    `phoneNumber` VARCHAR(20) NOT NULL DEFAULT '250781292120',
    `email` VARCHAR(191) NULL,
    `addressEn` VARCHAR(255) NOT NULL DEFAULT 'Kicukiro, near the Chinese restaurant, Kigali, Rwanda',
    `addressRw` VARCHAR(255) NOT NULL DEFAULT 'Kicukiro, hafi ya resitora y''Abashinwa, Kigali, Rwanda',
    `addressFr` VARCHAR(255) NOT NULL DEFAULT 'Kicukiro, près du restaurant chinois, Kigali, Rwanda',
    `mapQuery` VARCHAR(255) NOT NULL DEFAULT 'Kicukiro, Kigali, Rwanda',
    `mapLink` VARCHAR(500) NULL,
    `latitude` DECIMAL(9, 6) NULL,
    `longitude` DECIMAL(9, 6) NULL,
    `currency` VARCHAR(8) NOT NULL DEFAULT 'RWF',
    `facebookUrl` VARCHAR(255) NULL,
    `instagramUrl` VARCHAR(255) NULL,
    `tiktokUrl` VARCHAR(255) NULL,
    `xUrl` VARCHAR(255) NULL,
    `slotIntervalMinutes` INTEGER NOT NULL DEFAULT 30,
    `defaultDurationMinutes` INTEGER NOT NULL DEFAULT 60,
    `spaCapacity` INTEGER NOT NULL DEFAULT 1,
    `homeCapacity` INTEGER NOT NULL DEFAULT 1,
    `minNoticeMinutes` INTEGER NOT NULL DEFAULT 60,
    `maxDaysAhead` INTEGER NOT NULL DEFAULT 60,
    `autoConfirm` BOOLEAN NOT NULL DEFAULT false,
    `homeServiceEnabled` BOOLEAN NOT NULL DEFAULT true,
    `homeServiceNoteEn` TEXT NULL,
    `homeServiceNoteRw` TEXT NULL,
    `homeServiceNoteFr` TEXT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OpeningHour` (
    `dayOfWeek` INTEGER NOT NULL,
    `openTime` VARCHAR(5) NOT NULL DEFAULT '09:00',
    `closeTime` VARCHAR(5) NOT NULL DEFAULT '24:00',
    `closed` BOOLEAN NOT NULL DEFAULT false,

    PRIMARY KEY (`dayOfWeek`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BlockedDate` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `date` VARCHAR(10) NOT NULL,
    `reason` VARCHAR(200) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `BlockedDate_date_key`(`date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TransportFee` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `district` VARCHAR(60) NOT NULL,
    `feeRwf` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `TransportFee_district_key`(`district`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ServiceCategory` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(60) NOT NULL,
    `nameEn` VARCHAR(120) NOT NULL,
    `nameRw` VARCHAR(120) NOT NULL,
    `nameFr` VARCHAR(120) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ServiceCategory_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Service` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(80) NOT NULL,
    `categoryId` INTEGER NOT NULL,
    `menuNumber` INTEGER NULL,
    `nameEn` VARCHAR(120) NOT NULL,
    `nameRw` VARCHAR(120) NOT NULL,
    `nameFr` VARCHAR(120) NOT NULL,
    `descriptionEn` TEXT NOT NULL,
    `descriptionRw` TEXT NOT NULL,
    `descriptionFr` TEXT NOT NULL,
    `priceRwf` INTEGER NOT NULL,
    `durationMinutes` INTEGER NULL,
    `imageUrl` VARCHAR(255) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `homeServiceAvailable` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Service_slug_key`(`slug`),
    INDEX `Service_categoryId_active_sortOrder_idx`(`categoryId`, `active`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Customer` (
    `id` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(120) NOT NULL,
    `phone` VARCHAR(20) NOT NULL,
    `email` VARCHAR(191) NULL,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Customer_phone_key`(`phone`),
    INDEX `Customer_fullName_idx`(`fullName`),
    INDEX `Customer_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Booking` (
    `id` VARCHAR(191) NOT NULL,
    `reference` VARCHAR(16) NOT NULL,
    `customerId` VARCHAR(191) NOT NULL,
    `serviceId` INTEGER NOT NULL,
    `serviceName` VARCHAR(120) NOT NULL,
    `servicePriceRwf` INTEGER NOT NULL,
    `transportFeeRwf` INTEGER NOT NULL DEFAULT 0,
    `totalPriceRwf` INTEGER NOT NULL,
    `durationMinutes` INTEGER NOT NULL,
    `startAt` DATETIME(3) NOT NULL,
    `endAt` DATETIME(3) NOT NULL,
    `status` ENUM('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED') NOT NULL DEFAULT 'PENDING',
    `locationType` ENUM('SPA', 'HOME', 'HOTEL') NOT NULL DEFAULT 'SPA',
    `district` VARCHAR(60) NULL,
    `sector` VARCHAR(80) NULL,
    `address` VARCHAR(500) NULL,
    `placeName` VARCHAR(160) NULL,
    `latitude` DECIMAL(9, 6) NULL,
    `longitude` DECIMAL(9, 6) NULL,
    `customerNotes` TEXT NULL,
    `adminNotes` TEXT NULL,
    `language` VARCHAR(5) NOT NULL DEFAULT 'en',
    `source` VARCHAR(20) NOT NULL DEFAULT 'WEB',
    `visitorId` VARCHAR(40) NULL,
    `paidAmountRwf` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Booking_reference_key`(`reference`),
    INDEX `Booking_startAt_idx`(`startAt`),
    INDEX `Booking_status_startAt_idx`(`status`, `startAt`),
    INDEX `Booking_serviceId_idx`(`serviceId`),
    INDEX `Booking_customerId_idx`(`customerId`),
    INDEX `Booking_locationType_startAt_idx`(`locationType`, `startAt`),
    INDEX `Booking_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BookingEvent` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `bookingId` VARCHAR(191) NOT NULL,
    `adminId` VARCHAR(191) NULL,
    `fromStatus` ENUM('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED') NULL,
    `toStatus` ENUM('PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED') NULL,
    `note` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `BookingEvent_bookingId_idx`(`bookingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `GalleryImage` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `url` VARCHAR(255) NOT NULL,
    `width` INTEGER NULL,
    `height` INTEGER NULL,
    `captionEn` VARCHAR(255) NULL,
    `captionRw` VARCHAR(255) NULL,
    `captionFr` VARCHAR(255) NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `GalleryImage_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Testimonial` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `text` TEXT NOT NULL,
    `rating` INTEGER NOT NULL DEFAULT 5,
    `language` VARCHAR(5) NOT NULL DEFAULT 'en',
    `published` BOOLEAN NOT NULL DEFAULT false,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ContentBlock` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `key` VARCHAR(120) NOT NULL,
    `locale` VARCHAR(5) NOT NULL,
    `value` TEXT NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `ContentBlock_key_locale_key`(`key`, `locale`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ContactMessage` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(120) NOT NULL,
    `phone` VARCHAR(20) NULL,
    `email` VARCHAR(191) NULL,
    `message` TEXT NOT NULL,
    `language` VARCHAR(5) NOT NULL DEFAULT 'en',
    `status` ENUM('NEW', 'READ', 'ARCHIVED') NOT NULL DEFAULT 'NEW',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ContactMessage_status_createdAt_idx`(`status`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VisitorSession` (
    `id` VARCHAR(40) NOT NULL,
    `visitorId` VARCHAR(40) NOT NULL,
    `startedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `kigaliDate` VARCHAR(10) NOT NULL,
    `landingPath` VARCHAR(255) NOT NULL,
    `referrerHost` VARCHAR(191) NULL,
    `source` VARCHAR(20) NOT NULL,
    `device` VARCHAR(10) NOT NULL,
    `language` VARCHAR(5) NULL,
    `pageViews` INTEGER NOT NULL DEFAULT 0,

    INDEX `VisitorSession_kigaliDate_idx`(`kigaliDate`),
    INDEX `VisitorSession_visitorId_idx`(`visitorId`),
    INDEX `VisitorSession_startedAt_idx`(`startedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VisitorEvent` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `sessionId` VARCHAR(40) NOT NULL,
    `visitorId` VARCHAR(40) NOT NULL,
    `type` VARCHAR(20) NOT NULL DEFAULT 'PAGEVIEW',
    `path` VARCHAR(255) NOT NULL,
    `occurredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `kigaliDate` VARCHAR(10) NOT NULL,
    `kigaliHour` INTEGER NOT NULL,

    INDEX `VisitorEvent_kigaliDate_type_idx`(`kigaliDate`, `type`),
    INDEX `VisitorEvent_occurredAt_idx`(`occurredAt`),
    INDEX `VisitorEvent_path_idx`(`path`),
    INDEX `VisitorEvent_visitorId_idx`(`visitorId`),
    INDEX `VisitorEvent_sessionId_idx`(`sessionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `AdminSession` ADD CONSTRAINT `AdminSession_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `AdminUser`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Service` ADD CONSTRAINT `Service_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `ServiceCategory`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Booking` ADD CONSTRAINT `Booking_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Booking` ADD CONSTRAINT `Booking_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `Service`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookingEvent` ADD CONSTRAINT `BookingEvent_bookingId_fkey` FOREIGN KEY (`bookingId`) REFERENCES `Booking`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BookingEvent` ADD CONSTRAINT `BookingEvent_adminId_fkey` FOREIGN KEY (`adminId`) REFERENCES `AdminUser`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VisitorEvent` ADD CONSTRAINT `VisitorEvent_sessionId_fkey` FOREIGN KEY (`sessionId`) REFERENCES `VisitorSession`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
