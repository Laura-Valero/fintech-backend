import {Transaction, Deposit, Withdrawal, Transfer, type TransactionStatus as DomainTransactionStatus} from "../../domain/entities/Transaction.js";
import {TransactionStatus, TransactionType, type Transaction as PrismaTransaction, type Prisma} from "../../generated/prisma/client.js"; //Importar Prisma para que reconozca este tipo de dato

export class TransactionMapper {

    public static toDomain(PrismaTransaction: PrismaTransaction): Transaction{
        //Transaction, withdraw or transfer los tipos de datos que se pueden devolver de la clase Transaction 
        //Para saber cual de estos tengo que crear un objeto dependiendo del tipo de transaccion, se hce un switch
        const status: DomainTransactionStatus =
            PrismaTransaction.status === TransactionStatus.PENDING
                ? "Pending"
                : PrismaTransaction.status === TransactionStatus.COMPLETED
                  ? "Completed"
                  : "Failed";

        const props = { //const se usa cuando se usa un valor y no cambia en el tiempo, puede que el objeto cambie por dentro pero la variable solo va a tener ese objeto, no se le puede cambiar el valor
            id: PrismaTransaction.id,
            amount: PrismaTransaction.amount,
            description: PrismaTransaction.description ?? '', //Ya que este se instauró como opcional. En caso de que llegue vacío, utilice una cadena vacía (Valor por defecto como cadena vacía con "" o '')
            createdAt: PrismaTransaction.createdAt,
            status,
        };

        switch(PrismaTransaction.type) { //Dependiendo del tipo de transaccion la base de datos
            //Objetos de tipo transaction type --> Se debe importar el tipo de dato arriba
            case TransactionType.DEPOSIT:
                if(!PrismaTransaction.destinationAccountId) { //Para garantizar que llegue el destination account y sino arroje el error
                    throw new Error ("Inconsistencia en la base de datos: Depósito necesita un destinationAccountId");
                }
                return Deposit.create(props, PrismaTransaction.destinationAccountId);
            
            case TransactionType.WITHDRAWAL:
                if(!PrismaTransaction.sourceAccountId){
                    throw new Error("Inconsistencia en la base de datos: Retiro necesita sourceAccountId?");
                }
                return Withdrawal.create(props, PrismaTransaction.sourceAccountId);

            case TransactionType.TRANSFER:
                if(!PrismaTransaction.sourceAccountId || !PrismaTransaction.destinationAccountId){
                    throw new Error("Inconsistencia en la basde de datos: Transaferencia necesita sourceAccountId y destinationAccountId");
                }

                return Transfer.create(
                    props,
                    PrismaTransaction.sourceAccountId,
                    PrismaTransaction.destinationAccountId,
                );
            
            default://En caso de que no sea ninguno de ellos -Swith siempre debe llevarlo
                throw new Error(`Tipo de transacción desconocido o corrupto en DB: ${PrismaTransaction.type}`);
        }
    }
    public static toPersistence(Transaction: Transaction): Prisma.TransactionUncheckedCreateInput {
        let type: TransactionType; //Let deja que se inicialice con un valor y puede ambiar a lo largo del tiempo
        let sourceAccountId: string | null = null;
        let destinationAccountId: string | null = null;

        if(Transaction instanceof Deposit){ //Los atributos definidos en la clase depósito se vuelve disponible dentro del ciclo if
            //instanceof es un comparador que indica que el objeto que acaba de llegar es de tipo depósito, retiro o transferencia
                //Hace que el objeto de tipo transaction se cnierta en un objeto específico al trabajar con la clase específica
            type = TransactionType.DEPOSIT; //Tipo de dato que se necesita que tenga
            destinationAccountId = Transaction.destinationAccount; //Al ser un d´posito see llenan los cmapos del destination account
        } else if(Transaction instanceof Withdrawal){ //Transaction se convierte en el tipo de dato withdrawal cn el tipo de dato sourceAccountId
            type = TransactionType.WITHDRAWAL;
            sourceAccountId = Transaction.sourceAccount;
        }else if(Transaction instanceof Transfer){
            type = TransactionType.TRANSFER;
            // En Transfer las propiedades sourceAccountId/destinationAccountId son privadas sin getters;
            // si necesitas leerlas en toPersistence, agrega getters en Transfer (ej. get sourceAccount() / get destinationAccount()).
            const transferFields = Transaction as unknown as {
                sourceAccountId?: string;
                destinationAccountId?: string;
            };
            sourceAccountId = transferFields.sourceAccountId ?? null;
            destinationAccountId = transferFields.destinationAccountId ?? null;
        }else{
            throw new Error("Instancia de transacción inválida");  
        }

        const status: TransactionStatus =
            Transaction.status === "Pending"
                ? TransactionStatus.PENDING
                : Transaction.status === "Completed"
                  ? TransactionStatus.COMPLETED
                  : TransactionStatus.FAILED;

        return {
            ...(Transaction.id ? { id: Transaction.id } : {}),
            amount: Transaction.amount,
            description: Transaction.description,
            type, //Nombre del atributo igual al nombre de la variable 
            status,
            createdAt: Transaction.createdAt,
            sourceAccountId,
            destinationAccountId,
        }
    }
}