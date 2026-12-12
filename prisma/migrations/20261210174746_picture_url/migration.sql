/*
  Warnings:

  - You are about to drop the `User` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the column `mediaType` on the `Anime` table. All the data in the column will be lost.
  - You are about to drop the column `pictureUrl` on the `Anime` table. All the data in the column will be lost.
  - Added the required column `annId` to the `Anime` table without a default value. This is not possible if the table is not empty.
  - Added the required column `mediaTypeId` to the `Anime` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Anime` table without a default value. This is not possible if the table is not empty.
  - Made the column `title` on table `Anime` required. This step will fail if there are existing NULL values in that column.

*/
-- DropIndex
DROP INDEX "User_id_key";

-- DropTable
PRAGMA foreign_keys=off;
DROP TABLE "User";
PRAGMA foreign_keys=on;

-- CreateTable
CREATE TABLE "MediaType" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Picture" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "imageKey" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "url" TEXT,
    "animeId" INTEGER NOT NULL,
    CONSTRAINT "Picture_animeId_fkey" FOREIGN KEY ("animeId") REFERENCES "Anime" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Anime" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "annId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "mediaTypeId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Anime_mediaTypeId_fkey" FOREIGN KEY ("mediaTypeId") REFERENCES "MediaType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Anime" ("id", "title") SELECT "id", "title" FROM "Anime";
DROP TABLE "Anime";
ALTER TABLE "new_Anime" RENAME TO "Anime";
CREATE UNIQUE INDEX "Anime_annId_key" ON "Anime"("annId");
CREATE INDEX "Anime_title_idx" ON "Anime"("title");
CREATE INDEX "Anime_mediaTypeId_idx" ON "Anime"("mediaTypeId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "MediaType_name_key" ON "MediaType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Picture_imageKey_key" ON "Picture"("imageKey");

-- CreateIndex
CREATE UNIQUE INDEX "Picture_animeId_key" ON "Picture"("animeId");
