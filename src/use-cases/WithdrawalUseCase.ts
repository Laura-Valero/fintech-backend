import type { AccountRepository } from "../domain/repositories/Repositories.js";
import { InvalidAmountError, accountFrozenError, AccountNotFoundError, InsufficientBalanceError } from "../domain/exceptions/FinancialError.js";
import type { WithdrawalInputDTO, WithdrawalOutputDTO } from "./dto/WithdrawalDTOs.js";
import { Decimal } from "decimal.js";
import { Withdrawal } from "../domain/entities/Transaction.js";

export class WithdrawalUseCase {
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(input: WithdrawalInputDTO): Promise<WithdrawalOutputDTO> {
    const { accountId, amount } = input;

    if (amount <= 0) {
      throw new InvalidAmountError("El monto a retirar debe ser un valor positivo.");
    }

    const withdrawalAmount = new Decimal(amount);

    const account = await this.accountRepository.findById(accountId);
    if (!account) {
      throw new AccountNotFoundError(accountId);
    }

    if (String(account.status).toUpperCase() === "FROZEN") {
      throw new accountFrozenError(accountId);
    }

    if (account.balance.lessThan(withdrawalAmount)) {
      throw new InsufficientBalanceError(account.id!);
    }

    account.withdraw(withdrawalAmount);

    //const updatedAccount = await this.accountRepository.save(account);
    const transactionEntity = Withdrawal.create(
      {
        amount: withdrawalAmount,
        status: "Pending",
        createdAt: new Date(),
        description: `Retiro de ${withdrawalAmount.toNumber()} desde la cuenta ${account.id!}`
      },
      account.id!
    );

    const savedTransaction = await this.accountRepository.executeTransaction(transactionEntity);

    return {
      accountId: account.id!,
      newBalance: account.balance.toNumber(),
      withdrawnAt: new Date(),
    };
  }
}