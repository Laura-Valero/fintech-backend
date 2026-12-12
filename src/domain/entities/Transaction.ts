import { Decimal } from 'decimal.js';
import { InvalidPropValueError } from '../exceptions/DomainError.js';

export interface TransactionProps {
    id?: string; //Opcional
    amount: Decimal;
    status: TransactionStatus;
    description?: string;
    createdAt: Date;
}

export type TransactionStatus = "Pending" | "Completed" | "Failed";

export abstract class Transaction { //Clase padre
    //Clase abstracta solo recibe los parámetros
    private readonly props: TransactionProps;
    //Readonly: Se asigna en el consultor y nunca mas se vuelva a modificar

    protected constructor(props: TransactionProps) {
        this.props = props;
    }

    public static validateAmount(amount: Decimal, errorMessage: string): void {
        if (amount.lte(0)) {
            throw new InvalidPropValueError(errorMessage);
        }
    }

    //Getters
    get id(): string | undefined { return this.props.id ?? ''; }
    get amount(): Decimal { return this.props.amount; }
    get status(): TransactionStatus { return this.props.status; }
    get description(): string { return this.props.description ?? ''; }
    get createdAt(): Date { return this.props.createdAt; }
}

export class Deposit extends Transaction {
    private readonly destinationAccountId: string;

    private constructor(props: TransactionProps, destinationAccountId: string) {
        super(props);
        this.destinationAccountId = destinationAccountId;
    }

    public static create(props: TransactionProps, destinationAccountId: string): Deposit {
        Transaction.validateAmount(props.amount, "El monto del depósito debe ser mayor que cero");
        return new Deposit(props, destinationAccountId);
    }

    //Getter
    get destinationAccount(): string { return this.destinationAccountId; }
}

export class Withdrawal extends Transaction {
    private readonly sourceAccountId: string;

    private constructor(props: TransactionProps, sourceAccountId: string) {
        super(props);
        this.sourceAccountId = sourceAccountId;
    }

    public static create(props: TransactionProps, sourceAccountId: string): Withdrawal {
        Transaction.validateAmount(props.amount, "El monto del retiro debe ser mayor que cero.");
        return new Withdrawal(props, sourceAccountId);
    }

    //Getter
    get sourceAccount(): string { return this.sourceAccountId; }
}

export class Transfer extends Transaction {
    private readonly sourceAccountId: string;
    private readonly destinationAccountId: string;

    private constructor(props: TransactionProps, sourceAccountId: string, destinationAccountId: string) {
        super(props);
        this.sourceAccountId = sourceAccountId;
        this.destinationAccountId = destinationAccountId;
    }

    public static create(props: TransactionProps, sourceAccountId: string, destinationAccountId: string): Transfer {
        if (sourceAccountId === destinationAccountId) {
            throw new InvalidPropValueError("La cuenta de origen y destino no puede ser la misma");
        }

        Transaction.validateAmount(props.amount, "El monto de la transferencia debe ser mayor a cero");

        return new Transfer(props, sourceAccountId, destinationAccountId);
    } //Validar la cantidad y que la cuenta de origen y destino sean las mismas

    //Getters
    get sourceAccount(): string { return this.sourceAccountId; }
    get destinationAccount(): string { return this.destinationAccountId; }
}