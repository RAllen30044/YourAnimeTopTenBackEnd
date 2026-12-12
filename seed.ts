// import { Anime } from "@prisma/client";
// import { client } from "./PrismaClient";
// import { DOMParser } from "xmldom";
// import { encryptPassword } from "./validations";

// const clearDb = async () => {
//   await client.anime.deleteMany();
//   await client.user.deleteMany();
// };

// const seedDB = async () => {
//   const separations = async () => {
//     const rob = await client.user.create({
//       data: {
//         userName: `robharmony`,
//         password: await encryptPassword(`Inhumane#001`),
//       },
//     });
//     rob;
//     const figures: string[] = "01234356789ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

//     for (let char of figures) {
//       let anime = await fetch(
//         `https://cdn.animenewsnetwork.com/encyclopedia/api.xml?anime=~${char}`
//       );
//       let response = await anime.text();
//       //
//       let parser = new DOMParser();
//       let data = parser.parseFromString(response, "text/xml");
//       if (
//         !data ||
//         !data.getElementsByTagName ||
//         typeof data.getElementsByTagName !== "function"
//       ) {
//         console.error(
//           "Failed to parse XML data or getElementsByTagName method is not available."
//         );
//         return;
//       }

//       const animeElements = data.getElementsByTagName("anime");
//       if (!animeElements || animeElements.length === 0) {
//         console.error("No anime elements found in the XML data.");
//         return;
//       }

//       for (let i = 0; i < animeElements.length; i++) {
//         let iterator = animeElements[i];

//         // Extract and process data from each anime element here
//         const title: string | null = iterator.getAttribute("name");
//         const mediaType: string | null = iterator.getAttribute("type");
//         const infoElement = iterator.getElementsByTagName("info")[0];
//         const pictureUrl: string | null = infoElement
//           ? infoElement.getAttribute("src")
//           : null;

//         if (title && mediaType && pictureUrl) {
//           const anime: Anime = await client.anime.create({
//             data: {
//               title: title,
//               mediaType: mediaType,
//               pictureUrl: pictureUrl,
//             },
//           });

//           anime;
//         } else {
//           console.error("Incomplete data for anime element:", iterator);
//         }
//       }
//     }
//   };

//   await separations();
// };
// Promise.resolve()
//   .then(() => console.log("Clearing Anime from database"))
//   .then(clearDb)
//   .then(() => console.log("Goku is powering up"))
//   .then(seedDB)
//   .then(() => console.log("Anime loaded"))
//   .catch(console.error);
import "dotenv/config";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Prisma } from "@prisma/client";
import { client } from "./PrismaClient";

// ---- S3 settings -----------------------------------------------------------
// cspell:ignore animepicturestorage
const BUCKET = "animepicturestorage";
const MANIFEST_KEY = "ann/anime_manifest.json"; // written by animeToS3.py
const REGION = process.env.AWS_REGION ?? "us-east-2";
const LOG_EVERY = 500; // progress message every N anime
const TX_TIMEOUT = 10 * 60 * 1000; // allow up to 10 minutes for the whole load

const s3 = new S3Client({ region: REGION });

// Each manifest record already pairs one title with its type and its picture.
type ManifestRecord = {
  annId: number;
  title: string;      // full title
  type: string;       // "TV" | "movie" | "OAV"
  imageKey: string;   // S3 key of THIS title's picture
  sourceUrl?: string;
};

const loadManifest = async (): Promise<ManifestRecord[]> => {
  const res = await s3.send(
    new GetObjectCommand({ Bucket: BUCKET, Key: MANIFEST_KEY })
  );
  const records: ManifestRecord[] = JSON.parse(
    await res.Body!.transformToString("utf-8")
  );
  // Skip anything incomplete so every row has a title, a type and a picture.
  return records.filter((r) => r.annId && r.title && r.type && r.imageKey);
};

const clearDb = async () => {
  // Pictures are removed with their anime (onDelete: Cascade).
  await client.anime.deleteMany();
  await client.mediaType.deleteMany();
};

// Creates one MediaType row per type name ("OAV", "TV", "movie").
// upsert = safe even if a type row is already there.
const seedMediaTypes = async (
  tx: Prisma.TransactionClient,
  records: ManifestRecord[]
) => {
  const names = [...new Set(records.map((r) => r.type))].sort();
  for (const name of names) {
    await tx.mediaType.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  console.log(`Types: ${names.join(", ")}`);
};

// Each anime is created together with its own picture in one nested write,
// so a title can never end up with another title's image.
const seedAnime = async (
  tx: Prisma.TransactionClient,
  records: ManifestRecord[]
) => {
  let count = 0;
  for (const r of records) {
    await tx.anime.create({
      data: {
        annId: r.annId,
        title: r.title,
        mediaType: { connect: { name: r.type } }, // linked by the type's unique name
        picture: {
          create: { imageKey: r.imageKey, sourceUrl: r.sourceUrl ?? null },
        },
      },
    });
    if (++count % LOG_EVERY === 0) {
      console.log(`${count} / ${records.length} anime`);
    }
  }
  console.log(`${count} / ${records.length} anime`);
};

const seedDB = async () => {
  const records = await loadManifest();
  console.log(`Found ${records.length} anime in s3://${BUCKET}/${MANIFEST_KEY}`);

  // Types and anime are written in ONE transaction on ONE connection, so the
  // anime can always see the types. If anything fails, nothing is half-loaded.
  await client.$transaction(
    async (tx) => {
      await seedMediaTypes(tx, records);
      await seedAnime(tx, records);
    },
    { timeout: TX_TIMEOUT, maxWait: 60 * 1000 }
  );
};

Promise.resolve()
  .then(() => console.log("Clearing Anime from database"))
  .then(clearDb)
  .then(() => console.log("Goku is powering up"))
  .then(seedDB)
  .then(() => console.log("Anime loaded"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => client.$disconnect());