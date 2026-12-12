import { User } from "../../domain/entities/User.js";
import type { UserRepository } from "../../domain/repositories/Repositories.js";
import { PrismaClient } from "../../generated/prisma/client.js";
import { UserMapper } from "../mappers/UserMapper.js";

// Implementación concreta del repositorio de usuarios usando Prisma ORM
export class PrismaUserRepository implements UserRepository {

  // Inyección de dependencias: recibe la instancia de PrismaClient para interactuar con la base de datos
  constructor(private readonly prisma: PrismaClient) { }

  // Busca un usuario por su ID único y lo transforma de modelo de infraestructura a entidad de dominio
  async findById(id: string): Promise<User | null> {
    const prismaUser = await this.prisma.user.findUnique({
      where: { id }
    });

    if (!prismaUser) return null;

    return UserMapper.toDomain(prismaUser);
  }

  // Busca un usuario por su correo electrónico y lo mapea a entidad de dominio puro
  async findByEmail(email: string): Promise<User | null> {
    console.log(`Email: "${email}"`, email);
    console.log(`Prisma: "${this.prisma}"`)
    const prismaUser = await this.prisma.user.findUnique({
      where: { email: email }
    });

    if (!prismaUser) return null;

    return UserMapper.toDomain(prismaUser);
  }

  // Guarda o actualiza (upsert) el usuario en PostgreSQL buscando por correo único
  async save(user: User): Promise<User> {
    const saved = await this.prisma.user.upsert({
      where: { email: user.email },
      update: {
        email: user.email,
        passwordHash: user.passwordHash,
        fullName: user.fullname
      },
      create: {
        fullName: user.fullname,
        email: user.email,
        passwordHash: user.passwordHash,
        createdAt: user.createdAt
      },
    });

    return UserMapper.toDomain(saved);
  }
}