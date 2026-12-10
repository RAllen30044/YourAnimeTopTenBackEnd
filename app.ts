// import express, { NextFunction, Request, Response } from "express";
// import nodemailer from "nodemailer";
// import cors from "cors";
// import { Router } from "express";
// import { client } from "./PrismaClient"; // Ensure this is correctly configured
// import z from "zod";
// import helmet from 'helmet'
// import bcrypt from "bcrypt";
// import { validateRequest } from "zod-express-middleware";
// import { createUnsecuredInformation, generateToken } from "./validations"; // Ensure these functions are correctly defined

// const app = express();
// app.use(express.json());
// app.use(helmet({
//   crossOriginResourcePolicy: { policy: "same-site" },
//   contentSecurityPolicy: {
//     directives: { "img-src": ["'self'", "data:", "https:"] },
//   },
// }));

// app.use(cors());

// const animeController = Router();
// const authController = Router();
// app.use("/anime", animeController);
// app.use("/auth", authController);



// app.get("/", (_req, res) => {
//   res.send("<h1>Anime Top Ten</h1>");
// });

// const transporter = nodemailer.createTransport({
//   service: "outlook",
//   auth: {
//     user: process.env.EMAIL,
//     pass: process.env.PASS,
//   },
// });

// app.post(
//   "/sendEmail",
//   validateRequest({
//     body: z.object({
//       title1: z.string(),
//       mediaType1: z.string(),
//       title2: z.string(),
//       mediaType2: z.string(),
//       title3: z.string(),
//       mediaType3: z.string(),
//       title4: z.string(),
//       mediaType4: z.string(),
//       title5: z.string(),
//       mediaType5: z.string(),
//       title6: z.string(),
//       mediaType6: z.string(),
//     }),
//   }),
//   (req: Request, res: Response) => {
//     const {
//       title1,
//       mediaType1,
//       title2,
//       mediaType2,
//       title3,
//       mediaType3,
//       title4,
//       mediaType4,
//       title5,
//       mediaType5,
//       title6,
//       mediaType6,
//     } = req.body;

//     const mailOptions = {
//       from: process.env.EMAIL,
//       to: process.env.EMAIL,
//       subject: "ANIME ENTRY REQUEST",
//       html: `<div><ol>
//       <li><h2>Title: ${title1}</h2>
//       <h2>Media Type: ${mediaType1}</h2>
//       </li> 
//       <li><h2>Title: ${title2}</h2>
//       <h2>Media Type: ${mediaType2}</h2>
//       </li> 
//       <li><h2>Title: ${title3}</h2>
//       <h2>Media Type: ${mediaType3}</h2>
//       </li> 
//       <li><h2>Title: ${title4}</h2>
//       <h2>Media Type: ${mediaType4}</h2>
//       </li> 
//       <li><h2>Title: ${title5}</h2>
//       <h2>Media Type: ${mediaType5}</h2>
//       </li> 
//       <li><h2>Title: ${title6}</h2>
//       <h2>Media Type: ${mediaType6}</h2>
//       </li> 
  
//       </ol>
      
//       </div>`,
//       //       text:`<h2>Title: ${title1}
//       // Media Type: ${mediaType1}

//       // Title: ${title2}
//       // Media Type: ${mediaType2}

//       // Title: ${title3}
//       // Media Type: ${mediaType3}

//       // Title: ${title4}
//       // Media Type: ${mediaType4}

//       // Title: ${title5}
//       // Media Type: ${mediaType5},

//       // Title: ${title6}
//       // Media Type: ${mediaType6}</h2>`,
//     };
//     if (!mailOptions) {
//       return res.status(400).json({ message: "Invalid email" });
//     }
//     transporter.sendMail(mailOptions, (error, info) => {
//       if (error) {
//         console.log(error);
//         res.status(500).send("Error sending email");
//       } else {
//         console.log("Email sent: " + info.response);
//         res.send("Email sent successfully");
//       }
//     });
//   }
// );

// authController.post(
//   "/login",
//   validateRequest({
//     body: z.object({
//       userName: z.string(),
//       password: z.string(),
//     }),
//   }),
//   async (req: Request, res: Response) => {
//     const { userName, password } = req.body;
//     try {
//       const user = await client.user.findFirst({
//         where: {
//           userName: userName,
//         },
//       });
//       if (!user) {
//         return res.status(404).send({ message: "User Not found" });
//       }
//       const isPasswordCorrect = await bcrypt.compare(password, user.password);
//       if (!isPasswordCorrect) {
//         return res.status(401).json({ message: "Invalid Credentials" });
//       }

//       const userInformation = createUnsecuredInformation(user);
//       const token = generateToken(user);

//       return res.status(200).json({ token, userInformation });
//     } catch (error) {
//       console.error(error);
//       res.status(500).json("Internal Server Error");
//     }
//   }
// );

// animeController.get("/:id", async (req: Request, res: Response) => {
//   const { id } = req.params;
//   try {
//     const anime = await client.anime.findMany({
//       orderBy: {
//         title: "asc",
//       },
//       where: {
//         title: {
//           startsWith: id,
//         },
//       },
//     });
//     res.status(200).json(anime);
//   } catch (error) {
//     console.error(error);
//     res.status(500).json("Internal Server Error");
//   }
// });

// animeController.get("/", async (_req: Request, res: Response) => {
//   try {
//     const anime = await client.anime.findMany({
//       orderBy: {
//         title: "asc",
//       },
//     });
//     res.status(200).json(anime);
//   } catch (error) {
//     console.error(error);
//     res.status(500).json("Internal Server Error");
//   }
// });

// animeController.post(
//   "/",
//   validateRequest({
//     body: z.object({
//       title: z.string(),
//       mediaType: z.string(),
//       pictureUrl: z.string(),
//     }),
//   }),
//   async (req: Request, res: Response) => {
//     const { title, mediaType, pictureUrl } = req.body;
//     try {
//       const anime = await client.anime.create({
//         data: {
//           title: title,
//           mediaType: mediaType,
//           pictureUrl: pictureUrl,
//         },
//       });
//       res.status(201).json(anime);
//     } catch (err) {
//       console.error(err);
//       res.status(500).json("Internal Server Error");
//     }
//   }
// );

// app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
//   console.error(err.stack);
//   res.status(500).send("Something broke!");
// });

// const PORT = process.env.PORT || 3000;

// app.listen(PORT, () => {
//   console.log(`
//   🚀 Server ready at: http://localhost:${PORT}
//   `);
// });
import "dotenv/config"; // must be first: Prisma 7 no longer loads .env for you
import express, { NextFunction, Request, Response, Router } from "express";
import nodemailer from "nodemailer";
import cors from "cors";
import helmet from "helmet";
import bcrypt from "bcrypt";
import z from "zod";
import { validateRequest } from "zod-express-middleware";
import { client } from "./PrismaClient";
import {
  authMiddleware,
  createUnsecuredInformation,
  generateToken,
} from "./validations";
import { toAnimeDtos, toAnimeDto } from "./s3images";

const app = express();
app.use(express.json());
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "same-site" },
    contentSecurityPolicy: {
      directives: { "img-src": ["'self'", "data:", "https:"] },
    },
  })
);
app.use(cors());

const animeController = Router();
const authController = Router();
app.use("/anime", animeController);
app.use("/auth", authController);

app.get("/", (_req, res) => {
  res.send("<h1>Anime Top Ten</h1>");
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Anime rows always come back with their type and picture attached.
const withRelations = { mediaType: true, picture: true } as const;

// Escapes text before it goes into email HTML, so nobody can inject markup.
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!)
  );

// ---------------------------------------------------------------------------
// Email: anime entry requests
// ---------------------------------------------------------------------------

const transporter = nodemailer.createTransport({
  service: "outlook",
  auth: {
    user: process.env.EMAIL,
    pass: process.env.PASS,
  },
});

const entry = { title: z.string().min(1), mediaType: z.string().min(1) };

app.post(
  "/sendEmail",
  validateRequest({
    body: z.object({
      title1: entry.title, mediaType1: entry.mediaType,
      title2: entry.title, mediaType2: entry.mediaType,
      title3: entry.title, mediaType3: entry.mediaType,
      title4: entry.title, mediaType4: entry.mediaType,
      title5: entry.title, mediaType5: entry.mediaType,
      title6: entry.title, mediaType6: entry.mediaType,
    }),
  }),
  (req: Request, res: Response) => {
    const items = [1, 2, 3, 4, 5, 6]
      .map(
        (n) => `<li>
          <h2>Title: ${esc(req.body[`title${n}`])}</h2>
          <h2>Media Type: ${esc(req.body[`mediaType${n}`])}</h2>
        </li>`
      )
      .join("");

    const mailOptions = {
      from: process.env.EMAIL,
      to: process.env.EMAIL,
      subject: "ANIME ENTRY REQUEST",
      html: `<div><ol>${items}</ol></div>`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.error(error);
        res.status(500).send("Error sending email");
      } else {
        console.log("Email sent: " + info.response);
        res.send("Email sent successfully");
      }
    });
  }
);

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

authController.post(
  "/login",
  validateRequest({
    body: z.object({
      userName: z.string(),
      password: z.string(),
    }),
  }),
  async (req: Request, res: Response) => {
    const { userName, password } = req.body;
    try {
      const prismaWithUser = client as typeof client & {
        user: {
          findFirst: (args: {
            where: { userName: string };
          }) => Promise<{ userName: string; password: string } | null>;
        };
      };
      const user = await prismaWithUser.user.findFirst({ where: { userName } });

      // Same answer for a wrong username or a wrong password, so the
      // response never reveals which usernames exist.
      const isPasswordCorrect =
        !!user && (await bcrypt.compare(password, user.password));
      if (!user || !isPasswordCorrect) {
        return res.status(401).json({ message: "Invalid Credentials" });
      }

      const userInformation = createUnsecuredInformation(user);
      const token = generateToken(user);
      return res.status(200).json({ token, userInformation });
    } catch (error) {
      console.error(error);
      res.status(500).json("Internal Server Error");
    }
  }
);

// ---------------------------------------------------------------------------
// Anime
// Every response is { id, annId, title, mediaType, pictureUrl }, the same
// flat shape the frontend already uses.
// ---------------------------------------------------------------------------

// Titles starting with the given text, e.g. GET /anime/Cow
animeController.get("/:id", async (req: Request, res: Response) => {
  try {
    const anime = await client.anime.findMany({
      where: { title: { startsWith: req.params.id } },
      orderBy: { title: "asc" },
      include: withRelations,
    });
    res.status(200).json(
      await toAnimeDtos(
        anime.map((item) => ({
          ...item,
          picture: item.picture?.imageKey
            ? { imageKey: item.picture.imageKey }
            : null,
        }))
      )
    );
  } catch (error) {
    console.error(error);
    res.status(500).json("Internal Server Error");
  }
});

// All anime
animeController.get("/", async (_req: Request, res: Response) => {
  try {
    const anime = await client.anime.findMany({
      orderBy: { title: "asc" },
      include: withRelations,
    });
    res.status(200).json(
      await toAnimeDtos(
        anime.map((item) => ({
          ...item,
          picture: item.picture?.imageKey
            ? { imageKey: item.picture.imageKey }
            : null,
        }))
      )
    );
  } catch (error) {
    console.error(error);
    res.status(500).json("Internal Server Error");
  }
});

// Add an anime (logged-in users only)
animeController.post(
  "/",
  authMiddleware,
  validateRequest({
    body: z.object({
      annId: z.number().int(),
      title: z.string().min(1),
      mediaType: z.enum(["TV", "movie", "OAV"]),
      pictureUrl: z.string().url(),
    }),
  }),
  async (req: Request, res: Response) => {
    const { annId, title, mediaType, pictureUrl } = req.body;
    try {
      const anime = await client.anime.create({
        data: {
          annId,
          title,
          mediaType: {
            connectOrCreate: {
              where: { name: mediaType },
              create: { name: mediaType },
            },
          },
          picture: { create: { url: pictureUrl } },
        },
        include: withRelations,
      });
      res.status(201).json(
        await toAnimeDto({
          ...anime,
          picture: anime.picture?.imageKey
            ? { imageKey: anime.picture.imageKey }
            : null,
        })
      );
    } catch (err) {
      console.error(err);
      res.status(500).json("Internal Server Error");
    }
  }
);

// ---------------------------------------------------------------------------

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.stack);
  res.status(500).send("Something broke!");
});

// const PORT = process.env.PORT || 3000;

// // app.listen(PORT, () => {
// //   console.log(`
// //   🚀 Server ready at: http://localhost:${PORT}
// //   `);
// // });