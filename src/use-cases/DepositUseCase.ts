import type { AccountRepository } from "../domain/repositories/Repositories.js";
import { InvalidAmountError, AccountNotFoundError, accountFrozenError } from "../domain/exceptions/FinancialError.js";
import type { DepositInputDTO, DepositOutputDTO } from "./dto/DepositDTOs.js";
import { Decimal } from "decimal.js";
import { Deposit } from "../domain/entities/Transaction.js";

export class DepositUseCase {
  constructor(private readonly accountRepository: AccountRepository) { }

  async execute(input: DepositInputDTO): Promise<DepositOutputDTO> {
    const { accountId, amount } = input;

    if (amount <= 0) {
      throw new InvalidAmountError("El monto a depositar debe ser un valor positivo.");
    }

    const depositAmount = new Decimal(amount);

    const account = await this.accountRepository.findById(accountId);
    if (!account) {
      throw new AccountNotFoundError(accountId);
    }

    if (String(account.status).toUpperCase() === "FROZEN") {
      throw new accountFrozenError(accountId);
    }

    account.deposit(depositAmount);

    //const updatedAccount = await this.accountRepository.save(account);
    const transactionEntity = Deposit.create(
      {
        amount: depositAmount,
        status: "Pending",
        createdAt: new Date(),
        description: `Depósito de ${depositAmount.toNumber()} en la cuenta ${account.id!}`
      },
      account.id!
    );

    const savedTransaction = await this.accountRepository.executeTransaction(transactionEntity);

    return {
      accountId: savedTransaction.id!,
      newBalance: account.balance.toNumber(),
      depositedAt: new Date(),
    };
  }
}