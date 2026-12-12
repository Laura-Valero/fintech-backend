import { Account } from "../entities/Account.js";
import { Transaction } from "../entities/Transaction.js";
import { User } from "../entities/User.js";

//Esta es la cpa de dominio, solo se puede recibir datos simples y devolver datos completos

export interface UserRepository {
    //Methods
  save(user: User): Promise<User>; //Guardar un usuario
  findById(id: string): Promise<User | null>; //Buscar por id
  findByEmail(email: string): Promise<User | null>; //Buscar por correo
}

export interface AccountRepository { //Función que si se le da el ID da la cuenta o la muestra vacía
  findById(id: string): Promise<Account | null>; //Puede buscar una cuenta y devolverla o dar un valor nulo - null/undefined se pueden usar
  findByAccountNumber(accountNumber: string): Promise<Account | null>; //Buscar por # cuenta
  findByUserId(userId: string): Promise<Account[]>; //Buscar las cuentas que tiene un usuario - Lista/Array de cuentas
  save(account: Account): Promise<Account>; //Crear una cuenta nueva
  update(account: Account): Promise<void>;
  executeTransaction(transaction: Transaction): Promise<Transaction>; //Recibir los datos de la transacción y devolver la transacción ya guardada
}

export interface TransactionRepository {
  findById(id: string): Promise<Transaction | null>;
  findByAccountId(accountId: string): Promise<Transaction[]>;
  save(transaction: Transaction): Promise<Transaction>; //Array de cuentas
}