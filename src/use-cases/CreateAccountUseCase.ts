import { Decimal } from "decimal.js";
import type { AccountRepository } from "../domain/repositories/Repositories.js";
import { Account } from "../domain/entities/Account.js";
import type { CreateAccountInputDTO, AccountOutputDTO } from "./dto/AccountDTOs.js";
import { InvalidAmountError } from "../domain/exceptions/FinancialError.js";
import { AccountStatus } from "../generated/prisma/enums.js";

export class CreateAccountUseCase{
    constructor(private readonly accountRepository: AccountRepository){} 
    //Por inyeción de dependencias voy a pedir que inyecte el repositorio 

    async execute(input: CreateAccountInputDTO): Promise<AccountOutputDTO> {
        const initialAmount = input.initiateBalancce?.toNumber() ?? 0;
    
        if (initialAmount < 0) {
          throw new InvalidAmountError("El monto de la operación debe ser un valor estricto mayor a cero.");
        }

        const accountNumber = `ACC-${Math.floor(1000000000 + Math.random() * 9000000000)}`; //Rango

        const account = Account.create({
            accountNumber,
            balance: new Decimal(initialAmount), //Ya que este es un number pero está esperando un decimal 
            userId: input.userId,
            status: "Active",
            createdAt: new Date()
        });

        const savedAccount = await this.accountRepository.save(account); //Para guardar la cuenta

        return  {
            ...(savedAccount.id !== undefined ? { id: savedAccount.id } : {}),
            accountNumber: savedAccount.accountNumber,
            balance: savedAccount.balance,
            status: savedAccount.status, 
            userId: savedAccount.userId,
            ...(savedAccount.createdAt !== undefined ? { createdAt: savedAccount.createdAt } : {})
        };
    }
}