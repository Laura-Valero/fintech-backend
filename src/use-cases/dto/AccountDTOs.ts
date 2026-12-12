import type { Decimal } from "decimal.js";

export interface GetBalanceInputDTO{
    accountId: string, //Tipo de dato que se espera al recibir los datos de la cuenta. 
}
//Con los DTOs, si hay cambios y hay una nueva característica, solo se modificia el DTO y no la estructura del método

export interface AccountOutputDTO {
    id?: string;
    accountNumber: string; 
    balance: Decimal;
    userId: string;
    status: string;
    createdAt?: Date; //? es para indicar que una variable es de tipo opcional para crear el objeto en TS
}
//Mismas propiedades de account pero los campos no son opcionales ya que el ID y el balance deben existir. CreateAT si queda oopcional en este casp

//La idea de tener un DTO separado del objeto que está en entities, es que en domain pueden haber datos que no se publican al caso de uso o al mundo
//DTO manejan solo la info que se interesa en compartir
// devolver la info de la cuenta que está en la BD 

export interface CreateAccountInputDTO{
    //Input y Output puede llamarse request y response
    userId: string;
    initiateBalancce?: Decimal;
}

export interface GetUserAccountsInputDTO {
    userId: string;
  }