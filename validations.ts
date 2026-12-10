// import bcrypt from "bcrypt";
// import z from "zod";
// import jwt from "jsonwebtoken";
// import { NextFunction, Request, Response } from "express";
// import { PrismaClient } from "@prisma/client";
// import dotenv from "dotenv";
// dotenv.config();
// type User = {
//   userName: string;
// };

// declare global {
//   // eslint-disable-next-line @typescript-eslint/no-namespace
//   namespace Express {
//     export interface Request {
//       user?: User;
//     }
//   }
// }
// const prisma = new PrismaClient() as PrismaClient & {
//   user: {
//     findFirst: (args: {
//       where: { userName: string };
//     }) => Promise<User | null>;
//   };
// };

// const getJwtSecret = (): string => {
//   const secret = process.env.JWT_SECRET_KEY;
//   if (!secret) {
//     throw new Error("JWT secret key is not defined.");
//   }
//   return secret;
// };

// const saltRounds = 11;

// export const encryptPassword = (password: string) =>
//   bcrypt.hash(password, saltRounds);

// export const createUnsecuredInformation = (user: User) => ({
//   username: user.userName,
// });

// export const generateToken = (user: User) =>
//   jwt.sign(createUnsecuredInformation(user), getJwtSecret());

// const jwtInfoSchema = z.object({
//   userName: z.string(),
//   iat: z.number(),
// });

// export const getDataFromAuthToken = (token?: string) => {
//   if (!token) return null;
//   try {
//     return jwtInfoSchema.parse(jwt.verify(token, getJwtSecret()));
//   } catch (e) {
//     console.error(e);
//     return null;
//   }
// };
// export const authMiddleware = async (
//   req: Request,
//   res: Response,
//   next: NextFunction
// ) => {
//   //Jwt Handler
//   const [, token] = req.headers.authorization?.split?.(" ") || [];
//   const myJwtData = getDataFromAuthToken(token);

//   if (!myJwtData) {
//     return res.status(401).json({ message: "Invalid token" });
//   }

//   const userFromJwt = await prisma.user.findFirst({
//     where: {
//       userName: myJwtData.userName,
//     },
//   });
//   if (!userFromJwt) {
//     return res.status(401).json({ message: "User not found" });
//   }

//   req.user = userFromJwt;
//   next();

//   //Jwt Handler End
// };
import "dotenv/config";
import bcrypt from "bcrypt";
import z from "zod";
import jwt from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";
import { client } from "./PrismaClient"; // the one shared Prisma client

type User = {
  userName: string;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    export interface Request {
      user?: User;
    }
  }
}

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET_KEY;
  if (!secret) {
    throw new Error("JWT secret key is not defined.");
  }
  return secret;
};

const saltRounds = 11;
const TOKEN_LIFETIME = "7d"; // users log in again after a week

export const encryptPassword = (password: string) =>
  bcrypt.hash(password, saltRounds);

// What the frontend receives about the logged-in user.
export const createUnsecuredInformation = (user: User) => ({
  username: user.userName,
});

// The token carries `userName`, the same name jwtInfoSchema reads below.
export const generateToken = (user: User) =>
  jwt.sign({ userName: user.userName }, getJwtSecret(), {
    expiresIn: TOKEN_LIFETIME,
  });

const jwtInfoSchema = z.object({
  userName: z.string(),
  iat: z.number(),
  exp: z.number().optional(),
});

export const getDataFromAuthToken = (token?: string) => {
  if (!token) return null;
  try {
    return jwtInfoSchema.parse(jwt.verify(token, getJwtSecret()));
  } catch {
    return null; // expired, tampered with, or not a token at all
  }
};

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  const myJwtData =
    scheme === "Bearer" ? getDataFromAuthToken(token) : null;

  if (!myJwtData) {
    return res.status(401).json({ message: "Invalid token" });
  }

  try {
    // Only the username is loaded, so the password hash never sits on req.user.
    const prismaWithUser = client as typeof client & {
      user: {
        findFirst: (args: {
          where: { userName: string };
          select: { userName: true };
        }) => Promise<{ userName: string } | null>;
      };
    };
    const userFromJwt = await prismaWithUser.user.findFirst({
      where: { userName: myJwtData.userName },
      select: { userName: true },
    });
    if (!userFromJwt) {
      return res.status(401).json({ message: "User not found" });
    }

    req.user = userFromJwt;
    next();
  } catch (error) {
    next(error);
  }
};