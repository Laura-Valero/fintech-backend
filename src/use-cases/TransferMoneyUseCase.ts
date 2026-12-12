import type { AccountRepository } from "../domain/repositories/Repositories.js";
import { InvalidPropValueError } from "../domain/exceptions/DomainError.js";
import {
  AccountNotFoundError,
  accountFrozenError,
  InsufficientBalanceError,
  InvalidAmountError,
} from "../domain/exceptions/FinancialError.js";
import type { TransferMoneyInputDTO, TransferMoneyOutputDTO } from "./dto/TransferDTOs.js";
import { Decimal } from "decimal.js";
import { Transfer } from "../domain/entities/Transaction.js";

// Expresión regular estándar para validar si un identificador tiene formato UUID (v1–v5)
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export class TransferMoneyUseCase {
  // Se inyecta el repositorio de cuentas para consultar cuentas y ejecutar la transacción en BD
  constructor(private readonly accountRepository: AccountRepository) {}

  // Resuelve una cuenta tanto si recibe su UUID interno (id) como su número de cuenta (accountNumber)
  private async resolveAccount(identifier: string) {
    // Eliminamos espacios en blanco accidentales al inicio o final
    const trimmed = identifier.trim();

    // Si el texto tiene formato UUID, consultamos directamente por id
    if (UUID_REGEX.test(trimmed)) {
      return this.accountRepository.findById(trimmed);
    }

    // Si no es UUID, verificamos si el repositorio expone findByAccountNumber para buscar por número de cuenta
    const repoWithAccountNumber = this.accountRepository as AccountRepository & {
      findByAccountNumber?: (
        accountNumber: string
      ) => Promise<Awaited<ReturnType<AccountRepository["findById"]>>>;
    };

    if (typeof repoWithAccountNumber.findByAccountNumber === "function") {
      return repoWithAccountNumber.findByAccountNumber(trimmed);
    }

    // Fallback en caso de que el repositorio no tenga findByAccountNumber implementado
    return this.accountRepository.findById(trimmed);
  }

  async execute(input: TransferMoneyInputDTO): Promise<TransferMoneyOutputDTO> {
    // 1. Validar que el monto a transferir sea estrictamente mayor que cero
    if (input.amount <= 0) {
      throw new InvalidAmountError("El monto de la operación debe ser mayor que cero");
    }

    // Convertimos el monto a Decimal para mantener precisión financiera en cálculos y persistencia
    const transferAmount = new Decimal(input.amount);

    // 2. Consultar y validar la cuenta de origen (puede llegar como UUID o número de cuenta)
    const sourceAccount = await this.resolveAccount(input.sourceAccountId);
    if (!sourceAccount) {
      throw new AccountNotFoundError(input.sourceAccountId);
    }

    // Normalizamos el identificador de destino ingresado por el usuario
    const destinationCandidate = input.destinationAccountId.trim();

    // Evitar que se intente transferir hacia la misma cuenta de origen
    if (
      sourceAccount.id === destinationCandidate ||
      sourceAccount.accountNumber === destinationCandidate
    ) {
      throw new InvalidPropValueError("La cuenta origen y destino no pueden ser iguales");
    }

    // Validar que la cuenta de origen no se encuentre congelada
    if (String(sourceAccount.status).toUpperCase() === "FROZEN") {
      throw new accountFrozenError(sourceAccount.id ?? input.sourceAccountId);
    }

    // Validar que la cuenta de origen tenga saldo suficiente para cubrir el monto
    if (sourceAccount.balance.lessThan(input.amount)) {
      throw new InsufficientBalanceError("La cuenta no tiene saldo suficiente");
    }

    // 3. Consultar y validar la cuenta de destino (aceptando tanto UUID como número de cuenta)
    const destinationAccount = await this.resolveAccount(destinationCandidate);
    if (!destinationAccount) {
      throw new AccountNotFoundError(destinationCandidate);
    }

    // Segunda validación por si se resolvió mediante accountNumber y coincide con el id de origen
    if (
      sourceAccount.id &&
      destinationAccount.id &&
      sourceAccount.id === destinationAccount.id
    ) {
      throw new InvalidPropValueError("La cuenta origen y destino no pueden ser iguales");
    }

    // Obtenemos los IDs reales de ambas cuentas en base de datos
    const resolvedSourceId = sourceAccount.id ?? input.sourceAccountId;
    const resolvedDestinationId = destinationAccount.id ?? destinationCandidate;

    // 4. Aplicar las operaciones de débito y crédito sobre las entidades de dominio
    sourceAccount.withdraw(transferAmount);
    destinationAccount.deposit(transferAmount);

    // 5. Crear la entidad de dominio Transfer con la descripción generada y los IDs reales
    const transactionEntity = Transfer.create(
      {
        amount: transferAmount,
        status: "Pending",
        createdAt: new Date(),
        description: `Transferencia de ${input.amount} desde la cuenta${sourceAccount.accountNumber ?? resolvedSourceId} a la cuenta ${destinationAccount.accountNumber ?? resolvedDestinationId}`,
      },
      resolvedSourceId,
      resolvedDestinationId
    );

    // 6. Delegar la persistencia y ejecución atómica de la transacción al repositorio
    const savedTransaction = await this.accountRepository.executeTransaction(transactionEntity);

    // 7. Retornar el DTO de salida con los datos confirmados de la transferencia
    return {
      transactionId: savedTransaction.id!,
      sourceAccountId: resolvedSourceId,
      destinationAccountId: resolvedDestinationId,
      amount: savedTransaction.amount.toNumber(),
      executedAt: savedTransaction.createdAt,
    };
  }
}