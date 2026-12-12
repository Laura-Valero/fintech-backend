import { Decimal } from "decimal.js";
import { accountFrozenError, InsufficientBalanceError, InvalidAmountError} from "../exceptions/FinancialError.js";
import { InvalidPropValueError } from "../exceptions/DomainError.js";

export type AccountStatus = "Active" | "Frozen";

export interface AccountProps{
id?: string;
accountNumber: string; //Datos sin ? son obligatorios para crear el objeto
balance: Decimal;
userId: string;
status: AccountStatus;
createdAt?: Date; //? es para indicar que una variable es de tipo opcional para crear el objeto en TS
}

export class Account{
    private readonly props: AccountProps; //Variable de tipo props de manera privada

    private constructor(props: AccountProps){ //Constructor privado
        this.props = props;
    }

    //Factory method
    public static create(props:AccountProps): Account { 
        //Le doy un parámetro, valida y devuelve los datos que le he agregados
        if(props.balance.isNegative()){
            throw new InvalidPropValueError(`Una cuenta no puede iniciar con saldo negativo`);
        }
        if (props.createdAt === undefined){
            props.createdAt = new Date();
        }
        return new Account(props);
    }

    //Getters
    public get id(): string | undefined { return this.props.id; } //Dos opciones de datos ya que es opcional
    public get accountNumber(): string { return this.props.accountNumber; }
    public get balance(): Decimal { return this.props.balance; } //Decimal es una clase (decimal.js)
    public get userId(): string { return this.props.userId; }
    public get status(): AccountStatus { return this.props.status; }
    public get createdAt(): Date | undefined { return this.props.createdAt; }

    //Comportamientos de dominio
    public deposit(amount: Decimal): void {
        if(amount.lte(0)){
            throw new InvalidAmountError("El monto del depósito debe ser estrictamente mayor a cero");
        }
        if(this.props.status === "Frozen"){
            throw new accountFrozenError(this.id!);
        }

        this.props.balance = this.props.balance.plus(amount); //Plus en lugar de más ya que Plus es por lo que tenemos objetos acá 
            //Plus es para sumar dos objetos más no dos clases
            //Plus: Sumar
    }
    
    public withdraw(amount: Decimal): void{
        if(amount.lte(0)){ //Si el valor del retiro no sea menor o igual a cero
            throw new InvalidAmountError("El monto del retiro debe ser estrictamente mayor a cero");
        }
        if(this.props.status === "Frozen"){
            throw new accountFrozenError(this.id!);
        }
        if(this.props.balance.lessThan(amount)){ //La cuenta tiene menos dinero de lo que están solicitando
            throw new InsufficientBalanceError(this.id!);
        }
        this.props.balance = this.props.balance.minus(amount); //Si lo anterior no pasa --> Nuevo balance = balance - cantidad a retirar
    }
    
    //Método para congelar una cuenta
    public freeze(): void { //Validaciones aumentan la carga transaccional, la latencia del sistema ya que gasta tiempo del procesador y al sumar el tiempo, aumenta el tiempo de espera
        if (this.props.status === "Frozen"){
            throw new InvalidPropValueError("La cuenta ya se encuentra congelada");
        }
        this.props.status = "Frozen";
    }

    public unfreeze(): void {
        if(this.props.status === "Active"){
            throw new InvalidPropValueError("La cuenta se encuentra activa")
        }
        this.props.status = "Active";
        //Implementación / Código optimista: Cuando se llame a la función, para poder activarla es porque ya se validó que se encuentre en el estado adecuado en otro lado
        //Pesimista: Verifica él mismo los estados
        //Se debe balancear el optimismo y el pesimismo para manejar el tiempo de respuesta
    }
}