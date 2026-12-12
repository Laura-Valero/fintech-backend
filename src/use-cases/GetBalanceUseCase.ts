//Acciones u operaciones sobre el sistema que deben venir con un verbo inicial y luego lo que se quiere hacer

import type { AccountRepository } from "../domain/repositories/Repositories.js";
import { AccountNotFoundError } from "../domain/exceptions/FinancialError.js";
import type { GetBalanceInputDTO, AccountOutputDTO } from "./dto/AccountDTOs.js";

export class GetBalanceUseCase {
  constructor(private readonly accountRepository: AccountRepository) { } //Necesito un repositorio para obtener info de la cuenta
  //En el constructor por un inyección de dependencias me reciba un account repository
  //Inyección de dependencias: Dentro de las clases creadas, no se deberían tener dependencias fijas a la aplicación
  //en lugar de crear una instancia de ese repositorio, se cree en el ambiente algo que sea el encargado de generar la clase y entrgarla 
  // Evitando así que se mañana se cambia la implementación (Ej: Ya no Prisma), no se deba modificar el código de cada uno de los casos de uso 
    //Inyeccion de dependencias: Todo lo que se necesita de afuera se pida en el constructor y que cuando se esté creando un objeto de este tipo, deba entregar la implementación que se tiene disponible para eso
    //En lugar de crear objetos de forma fija (POO clásica), se puede pedir una instacioa de la variable ya deba existir una variable de este tipo

    //Cuando se inicializa el caso de uso, se envía una implementacion de account repository (dependencia de afuera, no está en esta clase)
  
  //DTO: Clase o tipo de dato que ayuda a recibir o devolver múltiples informaciones
 async execute(input: GetBalanceInputDTO): Promise<AccountOutputDTO> { //Importar el DTO (input) y promise - output (Salida)
    //Execute: Llegar a la base de datos, consultar la cuenta y obtener us datos para retornar su base / saldo
    //Dice que se necesita un objeto / variable que cumpla con este tipo de interface para poder llamar la función findById
    const account = await this.accountRepository.findById(input.accountId);

    if (!account) { //Si no hay account, lance una excepción. Excepciones deben ser de 
      throw new AccountNotFoundError(input.accountId);
    }

    //En caso de que no haya error, debe devolver un valor
    //Retorna un objeto de tipo DTO
    return {
      ...(account.id !== undefined ? { id: account.id } : {}),
      accountNumber: account.accountNumber,
      balance: account.balance,
      status: account.status,
      userId: account.userId,
      ...(account.createdAt !== undefined ? { createdAt: account.createdAt } : {}),
    };
  }
}