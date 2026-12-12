//archivo de inicialización de la app 

import 'dotenv/config'; //Preprocesar o dejar disponible todo lo del archivo env para poder tomarlas dentro del código fuente
import crypto from "node:crypto"; //Módulo nativo de Node.js para generar salt, derivar hashes seguros y firmar/verificar tokens
import express, { type Application } from "express";
import cors from 'cors';
import { AuthController } from "./controllers/AuthController.js";
import { AccountController } from "./controllers/AccountController.js";
import { TransactionController } from "./controllers/TransactionController.js";
import { AuthMiddleware } from "./middlewares/AuthMiddleware.js";
import { errorHandler } from "./middlewares/ErrorHandler.js";
import { RegisterUserUseCase } from "../use-cases/RegisterUserUseCase.js";
import { LoginUseCase } from "../use-cases/LoginUseCase.js";
import { CreateAccountUseCase } from "../use-cases/CreateAccountUseCase.js";
import { GetUserAccountsUseCase } from "../use-cases/GetUserAccountsUseCase.js";
import { GetBalanceUseCase } from "../use-cases/GetBalanceUseCase.js";
import { FreezeAccountUseCase } from "../use-cases/FreezeAccountUseCase.js";
import { UnfreezeAccountUseCase } from "../use-cases/UnfreezeAccountUseCase.js";
import { TransferMoneyUseCase } from "../use-cases/TransferMoneyUseCase.js";
import { DepositUseCase } from "../use-cases/DepositUseCase.js";
import { WithdrawalUseCase } from "../use-cases/WithdrawalUseCase.js";
import { GetTransactionHistoryUseCase } from "../use-cases/GetTransactionHistoryUseCase.js";
import { PrismaUserRepository } from "../infrastructure/repositories/PrismaUserRepository.js";
import { PrismaAccountRepository } from "../infrastructure/repositories/PrismaAccountRepository.js";
import { PrismaTransactionRepository } from "../infrastructure/repositories/PrismaTransactionRepository.js";
import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import type { PasswordHasher } from "../domain/services/PasswordHasher.js";
import type { TokenService } from "../domain/services/TokenService.js";

//Implementación concreta de PasswordHasher para evitar el error de objeto vacío ({}) en tiempo de ejecución
class CryptoPasswordHasher implements PasswordHasher {
    //Genera un salt aleatorio y deriva el hash de la contraseña con scryptSync
    async hash(password: string): Promise<string> {
        const salt = crypto.randomBytes(16).toString("hex");
        const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
        return `${salt}:${derivedKey}`;
    }

    //Compara una contraseña en texto plano contra un hash almacenado de forma segura
    async compare(password: string, storedHash: string): Promise<boolean> {
        const parts = storedHash.split(":");
        if (parts.length !== 2) return false;

        const salt = parts[0];
        const keyHex = parts[1];
        if (!salt || !keyHex) return false;

        const keyBuffer = Buffer.from(keyHex, "hex");
        const derivedBuffer = crypto.scryptSync(password, salt, 64);

        if (keyBuffer.length !== derivedBuffer.length) return false;
        return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
    }
}

//Implementación concreta de TokenService para generar y verificar un JWT firmado con HMAC-SHA256
class CryptoTokenService implements TokenService {
    private readonly secret = process.env.JWT_SECRET || "fintech-core-dev-secret";

    //Genera un token firmado con header y payload en base64url
    generateToken(payload: { userId: string; email: string }): string {
        const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
        const body = Buffer.from(
            JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000) })
        ).toString("base64url");
        const signature = crypto
            .createHmac("sha256", this.secret)
            .update(`${header}.${body}`)
            .digest("base64url");

        return `${header}.${body}.${signature}`;
    }

    //Verifica la firma del token y devuelve su payload decodificado o lanza error si es inválido
    verifyToken(token: string): { userId: string; email: string } {
        const parts = token.split(".");
        if (parts.length !== 3) {
            throw new Error("Invalid token");
        }

        const header = parts[0];
        const body = parts[1];
        const signature = parts[2];
        if (!header || !body || !signature) {
            throw new Error("Invalid token");
        }

        const expectedSignature = crypto
            .createHmac("sha256", this.secret)
            .update(`${header}.${body}`)
            .digest("base64url");

        const sigBuf = Buffer.from(signature);
        const expBuf = Buffer.from(expectedSignature);
        if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
            throw new Error("Invalid token signature");
        }

        try {
            const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
                userId?: unknown;
                email?: unknown;
            };
            if (typeof parsed.userId === "string" && typeof parsed.email === "string") {
                return { userId: parsed.userId, email: parsed.email };
            }
            throw new Error("Invalid token payload");
        } catch {
            throw new Error("Invalid token");
        }
    }
}

export const createApp = (): Application => { //Función que no recibe parámetros pero devuelve un application de express
    //Crea todas las instancias y va a enviarla al crearlas por inyección de dependencias 
    const app = express();

    app.use(cors()); //reciba peticiones de servidores externs
    app.use(express.json()); //la forma en la que se publica el servicio es a partir de datos de json

    // Database: ClientePrima - Como se conecta la BD, debe instanciarse
    //Ya que el repositorio necesitaba acceso a la base de datos usando Prisma
    const prisma = new PrismaClient({
        adapter: new PrismaPg({
            connectionString: process.env.DATABASE_URL //Tomar la vairable DATABASE URL del archivo env (La conexión a la base de datos)
        }),
    });
    prisma.user.findUnique({
        where: { email: 'lauramariia08@gmail.com',
        }
    });
    console.log("Conexión a la base de datos existosa");

    //Repositorio: Lo necesita el caso de uso
    const userRepository = new PrismaUserRepository(prisma); //Es de implementación, no se puede crear la instancia de una interfaz no que se debe crear una implementación
    const accountRepository = new PrismaAccountRepository(prisma);
    const transactionRepository = new PrismaTransactionRepository(prisma);

    //Servicio de hashing de contraseñas requerido por RegisterUserUseCase y LoginUseCase
    //Se instancia la clase concreta para que existan los métodos .hash() y .compare()
    const passwordHasher: PasswordHasher = new CryptoPasswordHasher();

    //Servicio de generación y verificación de tokens requerido por LoginUseCase
    const tokenService: TokenService = new CryptoTokenService();

    //Middleware de autenticación para validar el Bearer Token en rutas protegidas
    const authMiddleware = new AuthMiddleware(tokenService);

    //Casos de uso: Los necesita el controlador
    const registerUserUseCase = new RegisterUserUseCase(userRepository, passwordHasher);
    const loginUseCase = new LoginUseCase(userRepository, tokenService, passwordHasher);

    //Casos de uso de cuentas
    const createAccountUseCase = new CreateAccountUseCase(accountRepository);
    const getUserAccountsUseCase = new GetUserAccountsUseCase(accountRepository);
    const getBalanceUseCase = new GetBalanceUseCase(accountRepository);
    const freezeAccountUseCase = new FreezeAccountUseCase(accountRepository);
    const unfreezeAccountUseCase = new UnfreezeAccountUseCase(accountRepository);

    //Casos de uso de transacciones
    const transferMoneyUseCase = new TransferMoneyUseCase(accountRepository);
    const depositUseCase = new DepositUseCase(accountRepository);
    const withdrawalUseCase = new WithdrawalUseCase(accountRepository);
    const getTransactionHistoryUseCase = new GetTransactionHistoryUseCase(transactionRepository);

    //controlador
    const authController = new AuthController(registerUserUseCase, loginUseCase); //Este etodo es el encrgdo de crear las dependencias y darsela a cada una de las clases que se necesita
    const accountController = new AccountController(
        createAccountUseCase,
        getUserAccountsUseCase,
        getBalanceUseCase,
        freezeAccountUseCase,
        unfreezeAccountUseCase
    );
    const transactionController = new TransactionController(
        transferMoneyUseCase,
        depositUseCase,
        withdrawalUseCase,
        getTransactionHistoryUseCase
    );

    //Rutas de la aplicación: Debería ser una petición de tipo post (path, handlers)
    app.post('/api/auth/register', authController.register); 
    //cuando haga un post a este endpoint, debe llamar la función register del controlador y el register usa el caso de uso, este usa el repositorio y este la BD
    app.post('/api/auth/login', authController.login); //No pueden haber dos post al mismo endpoint

    //Rutas protegidas de cuentas (resuelve el GET /api/accounts del panel principal)
    app.get('/api/accounts', authMiddleware.handle, accountController.getUserAccounts);
    app.post('/api/accounts', authMiddleware.handle, accountController.createAccount);
    app.get('/api/accounts/:accountId/balance', authMiddleware.handle, accountController.getBalance);
    app.patch('/api/accounts/:accountId/freeze', authMiddleware.handle, accountController.freezeAccount);
    app.patch('/api/accounts/:accountId/unfreeze', authMiddleware.handle, accountController.unfreezeAccount);

    //Rutas protegidas de transacciones
    app.post('/api/transactions/transfer', authMiddleware.handle, transactionController.transfer);
    app.post('/api/transactions/deposit', authMiddleware.handle, transactionController.deposit);
    app.post('/api/transactions/withdrawal', authMiddleware.handle, transactionController.withdrawal);
    app.get('/api/transactions/account/:accountId', authMiddleware.handle, transactionController.getHistory);

    //Middleware global de manejo de errores (siempre después de todas las rutas)
    app.use(errorHandler);

    return app;

    //No podemos hacer peticiones post por medio del navegador entonces toca usar un cliente de API rest (Ej: Postman, insomnia, usebruno)
};