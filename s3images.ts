// Temporary signed links to pictures in the private S3 bucket.
// Updated for the Anime / MediaType / Picture schema.
//
// npm install @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const BUCKET = "animepicturestorage";
const REGION = process.env.AWS_REGION ?? "us-east-1";
const EXPIRES_IN = 60 * 60; // 1 hour

const s3 = new S3Client({ region: REGION });

export const signedImageUrl = (key: string) =>
  getSignedUrl(s3, new GetObjectCommand({ Bucket: BUCKET, Key: key }), {
    expiresIn: EXPIRES_IN,
  });

// Query anime with:  include: { mediaType: true, picture: true }
type AnimeWithRelations = {
  id: number;
  annId: number;
  title: string;
  mediaType: { name: string };
  picture: { imageKey: string } | null;
};

/** Flattens an anime into the shape a frontend usually wants:
 *  { id, annId, title, mediaType: "TV", pictureUrl: "<signed link>" } */
export const toAnimeDto = async (a: AnimeWithRelations) => ({
  id: a.id,
  annId: a.annId,
  title: a.title,
  mediaType: a.mediaType.name,
  pictureUrl: a.picture ? await signedImageUrl(a.picture.imageKey) : null,
});

export const toAnimeDtos = (list: AnimeWithRelations[]) =>
  Promise.all(list.map(toAnimeDto));