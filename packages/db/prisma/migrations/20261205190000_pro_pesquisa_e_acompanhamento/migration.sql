-- Fase 3: estudos passam a ligar ao usuário (antes, a Profile nunca usada pelo app);
-- as tabelas Study/StudyParticipant ainda não tinham dados em nenhuma instalação.

-- DropForeignKey
ALTER TABLE "Study" DROP CONSTRAINT "Study_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "StudyParticipant" DROP CONSTRAINT "StudyParticipant_profileId_fkey";

-- DropIndex
DROP INDEX "StudyParticipant_studyId_profileId_key";

-- AlterTable
ALTER TABLE "Study" ADD COLUMN     "description" TEXT,
ADD COLUMN     "inviteCode" TEXT NOT NULL,
ADD COLUMN     "termText" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "StudyParticipant" DROP COLUMN "profileId",
ADD COLUMN     "userId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "CareInvite" (
    "code" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CareInvite_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "CareLink" (
    "id" TEXT NOT NULL,
    "professionalId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),

    CONSTRAINT "CareLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Prescription" (
    "id" TEXT NOT NULL,
    "linkId" TEXT NOT NULL,
    "keyVersion" INTEGER NOT NULL DEFAULT 1,
    "iv" BYTEA NOT NULL,
    "authTag" BYTEA NOT NULL,
    "ciphertext" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "accepted" BOOLEAN,

    CONSTRAINT "Prescription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CareInvite_professionalId_idx" ON "CareInvite"("professionalId");

-- CreateIndex
CREATE INDEX "CareLink_patientId_idx" ON "CareLink"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "CareLink_professionalId_patientId_key" ON "CareLink"("professionalId", "patientId");

-- CreateIndex
CREATE INDEX "Prescription_linkId_decidedAt_idx" ON "Prescription"("linkId", "decidedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Study_inviteCode_key" ON "Study"("inviteCode");

-- CreateIndex
CREATE UNIQUE INDEX "StudyParticipant_studyId_userId_key" ON "StudyParticipant"("studyId", "userId");

-- AddForeignKey
ALTER TABLE "Study" ADD CONSTRAINT "Study_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyParticipant" ADD CONSTRAINT "StudyParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareInvite" ADD CONSTRAINT "CareInvite_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareLink" ADD CONSTRAINT "CareLink_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CareLink" ADD CONSTRAINT "CareLink_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "CareLink"("id") ON DELETE CASCADE ON UPDATE CASCADE;

