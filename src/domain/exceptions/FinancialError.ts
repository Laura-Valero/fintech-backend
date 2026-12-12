import { DomainError } from "./DomainError.js";
//Excepciones a realizar

export class InsufficientBalanceError extends DomainError {
    constructor(accountId: string){ //método constructor
        super(`Operación denegada: Saldo insuficiente en la cuenta con ID: ${accountId}`);//super es clase padre (constructor le envía un mns de cual error ocurrió)
        //backtick (tilde al reves sirve para hcer reemplazo de variables) 
    }
}
export class accountFrozenError extends DomainError{
    constructor(accountId: string){
        super(`Akerta de seguridad: La cuenta [${accountId}] se encuentra congelada`);
    }
}

export class InvalidAmountError extends DomainError{
    constructor(message: string){
        super(`validación monetaria fallida: ${message}`);
    }
}

export class AccountNotFoundError extends DomainError{
    constructor(accountId: string){
        super(`La cuenta con ID ${accountId} no fue encontrada`);
    }
}