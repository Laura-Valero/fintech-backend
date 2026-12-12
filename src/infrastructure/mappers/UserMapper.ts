import type { User as PrismaUser, Prisma } from '../../generated/prisma/client.js';
import { User } from '../../domain/entities/User.js';

export class UserMapper {
  //Convierte un registro de infraestructura a una entidad de dominio puro
  public static toDomain(prismaUser: PrismaUser): User {
    return User.create({
      id: prismaUser.id,
      email: prismaUser.email,
      passwordHash: prismaUser.passwordHash,
      fullname: prismaUser.fullName,
      createdAt: prismaUser.createdAt instanceof Date
        ? prismaUser.createdAt
        : new Date(prismaUser.createdAt)
    });
  }

  //Convierte una entidad de dominio a la estructura que pide Prisma
  public static toPersistence(user: User): Prisma.UserUncheckedCreateInput {
    return {
      ...(user.id ? { id: user.id } : {}),
      email: user.email,
      passwordHash: user.passwordHash,
      fullName: user.fullname,
      createdAt: user.createdAt
    };
  }
}