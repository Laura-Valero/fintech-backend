import { Account } from "../../domain/entities/Account.js";
import { AccountStatus } from "../../generated/prisma/client.js";
import type { Account as PrismaAccount, Prisma } from "../../generated/prisma/client.js"; //Importa el dato desde prima y lo renombra como PrismaAccount ya que se llaman igual

export class AccountMapper {
    public static toDomain(PrismaAccount: PrismaAccount): Account { //Método que se espera que retorne un dato que este dentro de los tipos de datos de Dominio
        //El único objeto que se debe crear en la clase account es ese
        //Después de los : va el tipo de dato que se espera que devuelva
        const mappedStatus =
            PrismaAccount.status === AccountStatus.ACTIVE
                ? "Active"
                : PrismaAccount.status === AccountStatus.FROZEN
                  ? "Frozen"
                  : PrismaAccount.status;

        return Account.create({ //Así e crean los objetos y se le manda un JSON
            id: PrismaAccount.id,
            accountNumber: PrismaAccount.accountNumber,
            balance: PrismaAccount.balance,
            userId: PrismaAccount.userId,
            status: mappedStatus as any,
            createdAt: PrismaAccount.createdAt, //Se convierten los datos provenientes de PrismaAccount Naranja en un nuevo tipo de dato de dominio
        });
    }

    public static toPersistence(domainAccount: Account): Prisma.AccountUncheckedCreateInput { //Llega un objeto de dominio y se pasa a un objeto de Prisma
        //AccountUncheckedCreateInput: Cuando se genera el modelo de forma automática, 
            //él va a tener un tipo account que es el tipo de dato del objeto que está guardado en la base de datos pero cuando se quiere manipular objetos en Prisma, se generan diversas clases adicionales para hacer geestión de ellos
            //Son como utilidades o clases utilidades que se pueden utilizar al manejar la base de datos
            //CreateInput es el que normalmente se usa para crear objetos a la base de datos, es un tipo de datos que basicamente tiene los mismos parámetros o tipos de datos pero es el que usa cuando se guarda la info

        //Se llama persistencia porque es convertirlo al tipo de datos que usamos en persistencia (Base de datos relacional Postgres)
        const rawStatus = String(domainAccount.status ?? "").toUpperCase();
        const statusValue: AccountStatus =
            rawStatus === "ACTIVE"
                ? AccountStatus.ACTIVE
                : rawStatus === "FROZEN"
                  ? AccountStatus.FROZEN
                  : ((domainAccount.status as unknown as AccountStatus) ?? AccountStatus.ACTIVE);

        return { //Return de un objeto
            ...(domainAccount.id ? { id: domainAccount.id } : {}),
            accountNumber: domainAccount.accountNumber,
            balance: domainAccount.balance,
            userId: domainAccount.userId,
            status: statusValue,
            ...(domainAccount.createdAt ? { createdAt: domainAccount.createdAt } : {}),
        };
    }
}