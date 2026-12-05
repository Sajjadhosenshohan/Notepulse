import { UserRole } from "../app/modules/user/user.interface";

// Set by the auth middleware after the token is verified and the user is loaded from the database
declare global {
  namespace Express {
    interface Request {
      user: { id: string; role: UserRole };
    }
  }
}

export {};
