import type { TransactionRepository } from "../domain/repositories/Repositories.js";
import type { GetTransactionHistoryInputDTO, GetTransactionHistoryOutputDTO } from "./dto/TransactionHistoryDTOs.js";
import { Deposit, Withdrawal, Transaction, Transfer } from "../domain/entities/Transaction.js";

export class GetTransactionHistoryUseCase {
  constructor(private readonly transactionRepository: TransactionRepository) { }

  async execute(input: GetTransactionHistoryInputDTO): Promise<GetTransactionHistoryOutputDTO> {
    const transactions = await this.transactionRepository.findByAccountId(input.accountId);

    return {
      accountId: input.accountId,
      transactions: transactions.map((transaction: Transaction) => {
        const type = transaction instanceof Deposit
          ? 'DEPOSIT'
          : transaction instanceof Withdrawal
            ? 'WITHDRAWAL'
            : 'TRANSFER';

        const sourceAccountId = transaction instanceof Withdrawal || transaction instanceof Transfer
          ? transaction.sourceAccount
          : undefined;

        const destinationAccountId = transaction instanceof Deposit || transaction instanceof Transfer
          ? transaction.destinationAccount
          : undefined;

        return {
          id: transaction.id ?? "",
          type,
          amount: transaction.amount.toNumber(),
          status: transaction.status.toUpperCase() as "PENDING" | "COMPLETED" | "FAILED",
          description: transaction.description,
          createdAt: transaction.createdAt,
          ...(sourceAccountId !== undefined ? { sourceAccountId } : {}),
          ...(destinationAccountId !== undefined ? { destinationAccountId } : {})
        };
      }),
    };
  }
}