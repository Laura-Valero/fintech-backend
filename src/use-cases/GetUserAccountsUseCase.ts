import type { AccountRepository } from "../domain/repositories/Repositories.js";
import type { AccountOutputDTO, GetUserAccountsInputDTO } from "./dto/AccountDTOs.js";

export class GetUserAccountsUseCase {

  constructor(private readonly accountRepository: AccountRepository) { }

  async execute(input: GetUserAccountsInputDTO): Promise<AccountOutputDTO[]> {
    const accounts = await this.accountRepository.findByUserId(input.userId);

    return accounts.map((account) => ({
      ...(account.id !== undefined ? { id: account.id } : {}),
      accountNumber: account.accountNumber,
      balance: account.balance,
      status: account.status,
      userId: account.userId,
      ...(account.createdAt !== undefined ? { createdAt: account.createdAt } : {}),
    }));
  }
}