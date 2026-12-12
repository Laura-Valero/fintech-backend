import jwt from 'jsonwebtoken';
import type { TokenService, TokenPayload } from '../../domain/services/TokenService.js';

export class JwtTokenService implements TokenService {
  private readonly secretKey: string;
  private readonly expiresIn: jwt.SignOptions['expiresIn'];

  constructor() {
    this.secretKey = process.env.JWT_SECRET || 'default_secret';
    this.expiresIn = (process.env.JWT_EXPIRES_IN || '1h') as jwt.SignOptions['expiresIn'];
  }

  generateToken(payload: TokenPayload): string {
    const options: jwt.SignOptions = {
      algorithm: 'HS256',
      ...(this.expiresIn !== undefined ? { expiresIn: this.expiresIn } : {}),
    };

    return jwt.sign(payload, this.secretKey, options);
  }

  verifyToken(token: string): TokenPayload {
    try {
      const decoded = jwt.verify(token, this.secretKey) as jwt.JwtPayload & TokenPayload;
      return {
        userId: decoded.userId,
        email: decoded.email,
      };
    } catch (error) {
      throw new Error('Token de autenticación inválido o expirado.');
    }
  }
}