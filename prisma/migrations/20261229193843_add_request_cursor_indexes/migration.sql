-- DropIndex
DROP INDEX "QuoteRequest_category_idx";

-- DropIndex
DROP INDEX "QuoteRequest_createdAt_idx";

-- CreateIndex
CREATE INDEX "quote_provider_idx" ON "Quote"("providerId");

-- CreateIndex
CREATE INDEX "quote_request_created_id_idx" ON "QuoteRequest"("createdAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "quote_request_category_created_id_idx" ON "QuoteRequest"("category", "createdAt" DESC, "id" DESC);
