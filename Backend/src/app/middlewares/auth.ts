import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import config from "../../config";
import ApiError from "../../errors/ApiErrors";
import { jwtHelpers } from "../../shared/jwtHelpers";
import { User } from "../modules/user/user.model";
import { UserRole } from "../modules/user/user.interface";

// Checks "Authorization: Bearer <token>", then loads the user from the database.
// The role comes from the database, not the token, so a demoted or deleted user loses access
// immediately instead of when the token expires. The lookup is by _id, so it is a cheap index hit.
const auth = (...roles: UserRole[]) => {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const [scheme, token] = (req.headers.authorization || "").split(" ");
      if (scheme !== "Bearer" || !token) {
        throw new ApiError(httpStatus.UNAUTHORIZED, "You are not authorized!");
      }

      let payload;
      try {
        payload = jwtHelpers.verifyToken(token, config.jwt.secret);
      } catch {
        throw new ApiError(httpStatus.UNAUTHORIZED, "Token is invalid or expired! Please login again.");
      }

      const user = await User.findById(payload.id).select("role").lean();
      if (!user) {
        throw new ApiError(httpStatus.UNAUTHORIZED, "Account no longer exists");
      }

      if (roles.length && !roles.includes(user.role)) {
        throw new ApiError(httpStatus.FORBIDDEN, "Forbidden! You are not authorized");
      }

      req.user = { id: String(user._id), role: user.role };
      next();
    } catch (err) {
      next(err);
    }
  };
};

export default auth;
