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
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { client } from "./PrismaClient";
import { encryptPassword } from "./validations";

// ---- S3 settings -----------------------------------------------------------
// cspell:ignore animepicturestorage
const BUCKET = "animepicturestorage";
const MANIFEST_KEY = "ann/anime_manifest.json"; // written by animeToS3.py
const REGION = process.env.AWS_REGION ?? "us-east-1";
const BATCH = 500;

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
  // Children first, so foreign keys never block a delete.
  await client.anime.deleteMany();
  await client.user.deleteMany();
};

const seedUser = async () => {
  // Keep the real password out of the code: add SEED_USER_PASSWORD to .env
  const password = process.env.SEED_USER_PASSWORD;
  if (!password) throw new Error("Set SEED_USER_PASSWORD in your .env file.");

  await client.user.create({
    data: {
      userName: "robharmony",
      password: await encryptPassword(password),
    },
  });
};

const seedMediaTypes = async (records: ManifestRecord[]) => {
  const names = [...new Set(records.map((r) => r.type))].sort();
  const typeIds = new Map<string, number>();
  for (const name of names) {
    // Media types are represented by a numeric enum in the generated Prisma client.
    typeIds.set(name, names.indexOf(name) + 1);
  }
  console.log(`Types: ${names.join(", ")}`);
  return typeIds;
};

const seedAnime = async (
  records: ManifestRecord[],
  typeIds: Map<string, number>
) => {
  // Each anime is created together with its own picture in one nested write,
  // so a title can never end up with another title's image.
  const creates = records.map((r) =>
    client.anime.create({
      data: {
        annId: r.annId,
        title: r.title,
        mediaType: r.type,
        picture: {
          create: { imageKey: r.imageKey, sourceUrl: r.sourceUrl ?? null },
        },
      },
    })
  );

  for (let i = 0; i < creates.length; i += BATCH) {
    await client.$transaction(creates.slice(i, i + BATCH));
    console.log(`${Math.min(i + BATCH, creates.length)} / ${creates.length} anime`);
  }
};

const seedDB = async () => {
  await seedUser();
  const records = await loadManifest();
  console.log(`Found ${records.length} anime in s3://${BUCKET}/${MANIFEST_KEY}`);
  const typeIds = await seedMediaTypes(records);
  await seedAnime(records, typeIds);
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