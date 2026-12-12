import { Transaction } from "../../domain/entities/Transaction.js";
import { PrismaClient } from "../../generated/prisma/client.js";
import type { TransactionRepository } from "../../domain/repositories/Repositories.js";
import { TransactionMapper } from "../mappers/TransactionMapper.js";

//Dominio es el que tiene el control de todo el clean architecture
export class PrismaTransactionRepository implements TransactionRepository {
    //Bombillo azul --> Implement interface 'TransactionRepository' 

    constructor(private readonly prisma: PrismaClient){}
    
    async findById(id: string): Promise<Transaction | null> {
        //throw new Error("Method not implemented");
        const prismaTransaction = await this.prisma.transaction.findUnique({ //Ya que es por ID 
            where: {id}
        });

        if(!prismaTransaction) return null;

        return TransactionMapper.toDomain(prismaTransaction);
    }

    async findByAccountId(accountId: string): Promise<Transaction[]>{
        //throw new Error("Method not implemented");
        const prismaTransaction = await this.prisma.transaction.findMany({
            where: {
                OR: [ //Hace parte de la sintaxis 
                {destinationAccountId: accountId},
                {sourceAccountId: accountId}
            ]

            }
        });

        return prismaTransaction.map((tx) => TransactionMapper.toDomain(tx));
    }

    async save(transaction: Transaction): Promise<Transaction>{
        //throw new Error("Method not implemented");
        const data = TransactionMapper.toPersistence(transaction);

        //Las transactiones no se modifican

        const prismaTransaction = await this.prisma.transaction.create({data});

        return TransactionMapper.toDomain(prismaTransaction);
    }
}