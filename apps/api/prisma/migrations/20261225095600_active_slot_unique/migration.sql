-- A provider can hold only one active booking per start time.
-- Cancelled and no-show rows drop out of the index, so the slot opens again.
CREATE UNIQUE INDEX "Appointment_active_slot_key"
  ON "Appointment" ("providerId", "startsAt")
  WHERE "status" = 'BOOKED';
