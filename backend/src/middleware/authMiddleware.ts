import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extend the Request interface to include the user property
export interface AuthRequest extends Request {
  user?: {
    userId: string;
    role: string;
  };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (token == null) {
     res.status(401).json({ error: 'Null token' });
     return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('JWT_SECRET is not defined');
    res.sendStatus(500);
    return;
  }

  jwt.verify(token, secret, (err: any, user: any) => {
    if (err) {
       res.status(403).json({ error: 'Invalid token' });
       return;
    }
    
    req.user = user as { userId: string; role: string };
    next();
  });
};
