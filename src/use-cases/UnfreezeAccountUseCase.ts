import { InvalidPropValueError } from "../domain/exceptions/DomainError.js";
import { AccountNotFoundError } from "../domain/exceptions/FinancialError.js";
import type { AccountRepository } from "../domain/repositories/Repositories.js";

export class UnfreezeAccountUseCase {
  constructor(private readonly accountRepository: AccountRepository) { }

  async execute(accountId: string): Promise<void> {
    const account = await this.accountRepository.findById(accountId);
    if (!account) {
      throw new AccountNotFoundError(accountId);
    }

    if (String(account.status).toUpperCase() === "ACTIVE") {
      throw new InvalidPropValueError("La cuenta ya se encuentra activa.");
    }

    account.unfreeze();

    await this.accountRepository.save(account);
  }
}