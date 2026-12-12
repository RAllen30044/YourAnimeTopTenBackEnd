-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Picture" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "imageKey" TEXT,
    "sourceUrl" TEXT,
    "url" TEXT,
    "animeId" INTEGER NOT NULL,
    CONSTRAINT "Picture_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "Anime" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Picture" ("animeId", "id", "imageKey", "sourceUrl", "url") SELECT "animeId", "id", "imageKey", "sourceUrl", "url" FROM "Picture";
DROP TABLE "Picture";
ALTER TABLE "new_Picture" RENAME TO "Picture";
CREATE UNIQUE INDEX "Picture_imageKey_key" ON "Picture"("imageKey");
CREATE UNIQUE INDEX "Picture_animeId_key" ON "Picture"("animeId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
