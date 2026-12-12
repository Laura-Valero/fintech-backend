import { accountFrozenError, AccountNotFoundError } from "../domain/exceptions/FinancialError.js";
import type { AccountRepository } from "../domain/repositories/Repositories.js";

export class FreezeAccountUseCase {
  constructor(private readonly accountRepository: AccountRepository) { }

  async execute(accountId: string): Promise<void> {
    const account = await this.accountRepository.findById(accountId);
    if (!account) {
      throw new AccountNotFoundError(accountId);
    }

    if (String(account.status).toUpperCase() === "FROZEN") {
      throw new accountFrozenError(accountId);
    }

    account.freeze();

    await this.accountRepository.save(account);
  }
}