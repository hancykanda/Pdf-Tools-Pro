-- Add header-boundary override analytics to HeaderExtraction.
ALTER TABLE `HeaderExtraction`
  ADD COLUMN `detectMethod` VARCHAR(191),
  ADD COLUMN `manualOverride` BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN `autoDetectedFraction` DOUBLE,
  ADD COLUMN `finalFraction` DOUBLE;
