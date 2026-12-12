//Implementación de account repository usando Prisma que implementa los métodos de la interfaz que fueron definidos en el dominio
//Repositorio: Para poder manipular las cuentas
import crypto from "node:crypto";
import { PrismaClient } from '../../generated/prisma/client.js';
import type { AccountRepository } from '../../domain/repositories/Repositories.js';
import { Account } from '../../domain/entities/Account.js';
import { AccountMapper } from '../mappers/AccountMapper.js';
import { Decimal } from 'decimal.js';
import { Deposit, Transaction, Transfer, Withdrawal } from '../../domain/entities/Transaction.js';
import { TransactionMapper } from '../mappers/TransactionMapper.js';

export class PrismaAccountRepository implements AccountRepository {

    constructor(private readonly prisma: PrismaClient) {} //Al usarse como un parámtro en el constructor, ese parámetro se convierte automáticamente en el atributo de esa clas
        //Atributo definido como parte de los parámetros del constructor, ya define un tipo de dato que tenga esta asgación como tal y lo asigna de forma automática

        async save(account: Account): Promise<Account> { //Como crear una cuenta
            //throw new Error("Method is not implemented");
            // Si account.id viene vacío o indefinido, generamos un UUID válido para que PostgreSQL no falle con ""
            const accountId = account.id && account.id.trim().length > 0
                ? account.id
                : crypto.randomUUID();

            const data = AccountMapper.toPersistence(account); //Definida como una variable de tipo prismaAccountCreateInput
            // Aseguramos que el id persistido coincida con el UUID válido generado o existente
            const createData = {
                ...data,
                id: accountId
            };

            //Paso los datos de Domain a datos de prisma para poder hablar con la base de datos
            const prismaAccount = await this.prisma.account.upsert({ //Hace un update o un insert dependiendo de una condicion
                where: { id: accountId }, //se puede sacar de los dats de dominio o de los ya convertidos
                update: { //Hagame un update si ya está registrado 
                    ...(data.balance !== undefined ? { balance: data.balance } : {}),
                    ...(data.status !== undefined ? { status: data.status } : {})
                }, //Si where está vacío, cree los datos
                create: createData
            });
    
            return AccountMapper.toDomain(prismaAccount);
        }

        async update(account: Account): Promise<void> { //Actualiza una cuenta existente en la base de datos
            if (!account.id || account.id.trim().length === 0) {
                throw new Error("El ID de la cuenta es obligatorio para actualizar");
            }

            const data = AccountMapper.toPersistence(account);
            await this.prisma.account.update({
                where: { id: account.id },
                data: {
                    ...(data.balance !== undefined ? { balance: data.balance } : {}),
                    ...(data.status !== undefined ? { status: data.status } : {})
                }
            });
        }

    async findById(id: string): Promise<Account | null> { //Como buscar una cuenta por ID
        //Async es que va a devolver una promesa (Algo en el futuro) y se van a tener funciones asincronas 
        //throw new Error("Method is not implemented");
        const prismaAccount = await this.prisma.account.findUnique({ //await se usa al tener async ya que pide esperar que una operacion externa en la base de datos termine y se pueda definir en una variable
            //Una cuenta que ya está en prisma es el resultado de llamar el find unique o buscar un solo elemento donde el ID sea = al ID de esa variable
            where: {id}
        });

        if(!prismaAccount)return null;

        return AccountMapper.toDomain(prismaAccount); //COnvertir un account de prisma a uno de dominio con el mapper
    }
    
    async findByAccountNumber(accountNumber: string): Promise<Account | null> { //Como buscar una cuenta por # cuenta, async ya que se vuelve un valor futuro
       // throw new Error ("Methos is not implemented");
       const prismaAccount = await this.prisma.account.findUnique({
            where: {accountNumber} //Elnombre de variable es el mismo nombre del campo a llamar
       });

       if(!prismaAccount) return null;

       return AccountMapper.toDomain(prismaAccount);
    }
    
    async findByUserId(userId: string): Promise<Account[]> { //Como buscar una cuenta por # usuario
        //throw new Error ("Method is not implemented");
        const prismaAccount = await this.prisma.account.findMany({ //Se necesita la lista o el conjunto de datos relacionados con el parámertro
        //Find first(): CUando la consuta puede devolver varios de la misma persona y solo se necesita un valor
            where: {userId}
        });
        
        return prismaAccount.map((acc) => AccountMapper.toDomain(acc));
        //prisma account devueve una lista de cuantas de prima que cumple con esta codición, devuelve datos de prisma
        //pero se necesita el account que está en entities por lo cual se debe convertir la lista de cuentas en datos de prisma a dominio con el mapeo
        //map() función aplica el toDomain a los elementos de Prisma y arroja datos de Domain. Convierte una función de un dato en otro, la función que convierte  
    }

    async executeTransaction(transaction: Transaction): Promise <Transaction> { //Método genérico que se puede usar para transferencias, depósitos y retiros
        //Recibe la transacción y la devuelve
        let result: Transaction; //Variable para devolver la transacción

        if(transaction instanceof Transfer){ //instanceof: Al tener una variable/objeto de una clase padre y quiero sabercual de las clases hijas es se utiliza un instanceof para saber si la transacci+on es de tipo depósito, retiro o transferencia
            const transferFields = transaction as unknown as {
                sourceAccountId?: string;
                destinationAccountId?: string;
            };
            const sourceAccountId = transferFields.sourceAccountId ?? '';
            const destinationAccountId = transferFields.destinationAccountId ?? '';

            result = await this.prisma.$transaction(async (tx) => {  //Se va a modificar múltiples objetos en la base de datos, se debe abrir una transaccion
            //tx: Elemento con el que se va a interactuar con la transacción, variable que indica el espacio donde se pueden manipular los datos mientras estamos en la transacción
                //1. Retirar de cuenta origen 
                await tx.account.update({ //Acá no esnecesaio mirar si está el mont suficiente ya que esto se hizo en el caso de uso
                    where: { id: sourceAccountId },
                    data: {balance: {decrement: transaction.amount as unknown as Decimal}} //retiro
                });

                //2. Depositar a cuenta de destino
                await tx.account.update({
                    where: {id: destinationAccountId},
                    data: {balance: {increment: transaction.amount as unknown as Decimal}}
                });

                //3. Guardar en la tabla de transacciones 
                const prismaTransaction = TransactionMapper.toPersistence(transaction); //Mappeo para pasarlo de objeto de dominio a la transacción de Prisma
                const saved = await tx.transaction.create({ //Tabla transaction
                    //Todas las operaciones con la BD Prisma eben ir con un await
                    //Devuelve e elemento con el Id guardado
                    data: prismaTransaction
                });

                return TransactionMapper.toDomain(saved);
            });
        } else if(transaction instanceof Deposit){
            result = await this.prisma.$transaction(async (tx) => {
                await tx.account.update({
                    where: {id: transaction.destinationAccount},
                    data: {balance: {increment: transaction.amount as unknown as Decimal}}
                });

                const prismaTransaction = TransactionMapper.toPersistence(transaction);
                const saved = await tx.transaction.create({
                    data: prismaTransaction
                });

                return TransactionMapper.toDomain(saved);
            });
        } else if(transaction instanceof Withdrawal){
            result = await this.prisma.$transaction(async (tx) => {
                await tx.account.update({
                    where: {id: transaction.sourceAccount},
                    data: {balance: {decrement: transaction.amount as unknown as Decimal}}
                });

                const prismaTransaction = TransactionMapper.toPersistence(transaction);
                const saved = await tx.transaction.create({
                    data: prismaTransaction
                });

                return TransactionMapper.toDomain(saved);
            });
        } else {
            throw new Error("Transación no válida");
        }

        return result;
    }
}