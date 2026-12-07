-- CreateTable
CREATE TABLE "interview_invitations" (
    "id" BIGSERIAL NOT NULL,
    "application_id" BIGINT NOT NULL,
    "interview_date" TIMESTAMP(6) NOT NULL,
    "interview_time" VARCHAR(30) NOT NULL,
    "interview_mode" VARCHAR(20) NOT NULL,
    "meeting_link" TEXT,
    "venue" TEXT,
    "email_status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    "sent_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "interview_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "interview_invitations_application_id_idx" ON "interview_invitations"("application_id");

-- AddForeignKey
ALTER TABLE "interview_invitations" ADD CONSTRAINT "interview_invitations_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
