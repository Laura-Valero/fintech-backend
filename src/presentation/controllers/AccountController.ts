import type { Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from '../middlewares/AuthMiddleware.js';
import { GetUserAccountsUseCase } from '../../use-cases/GetUserAccountsUseCase.js';
import { CreateAccountUseCase } from '../../use-cases/CreateAccountUseCase.js';
import { GetBalanceUseCase } from '../../use-cases/GetBalanceUseCase.js';
import { FreezeAccountUseCase } from '../../use-cases/FreezeAccountUseCase.js';
import { UnfreezeAccountUseCase } from '../../use-cases/UnfreezeAccountUseCase.js';

export class AccountController {
  constructor(
    private readonly createAccountUseCase: CreateAccountUseCase,
    private readonly getUserAccountsUseCase: GetUserAccountsUseCase,
    private readonly getBalanceUseCase: GetBalanceUseCase,
    private readonly freezeAccountUseCase: FreezeAccountUseCase,
    private readonly unfreezeAccountUseCase: UnfreezeAccountUseCase
  ) {}

  createAccount = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user!.userId;
      const newAccount = await this.createAccountUseCase.execute({ userId });

      res.status(201).json({
        status: 'success',
        data: newAccount,
      });
    } catch (error) {
      next(error);
    }
  };

  getUserAccounts = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Extrae el ID del usuario directamente desde la sesión autenticada en el token
      const userId = req.user!.userId;
      const accounts = await this.getUserAccountsUseCase.execute({ userId });

      res.status(200).json({
        status: 'success',
        data: accounts,
      });
    } catch (error) {
      next(error);
    }
  };

  getBalance = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawAccountId = req.params.accountId;
      const accountId = Array.isArray(rawAccountId) ? rawAccountId[0] : rawAccountId;

      if (!accountId) {
        res.status(400).json({ status: 'fail', code: 'INVALID_ACCOUNT_ID', message: 'El ID de la cuenta es requerido.' });
        return;
      }

      const balance = await this.getBalanceUseCase.execute({ accountId });

      res.status(200).json({
        status: 'success',
        data: balance,
      });
    } catch (error) {
      next(error);
    }
  };

  freezeAccount = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawAccountId = req.params.accountId;
      const accountId = Array.isArray(rawAccountId) ? rawAccountId[0] : rawAccountId;

      if (!accountId) {
        res.status(400).json({ status: 'fail', code: 'INVALID_ACCOUNT_ID', message: 'El ID de la cuenta es requerido.' });
        return;
      }

      await this.freezeAccountUseCase.execute(accountId);

      res.status(200).json({
        status: 'success',
        message: 'Cuenta congelada correctamente',
      });
    } catch (error) {
      next(error);
    }
  };

  unfreezeAccount = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawAccountId = req.params.accountId;
      const accountId = Array.isArray(rawAccountId) ? rawAccountId[0] : rawAccountId;

      if (!accountId) {
        res.status(400).json({ status: 'fail', code: 'INVALID_ACCOUNT_ID', message: 'El ID de la cuenta es requerido.' });
        return;
      }

      await this.unfreezeAccountUseCase.execute(accountId);

      res.status(200).json({
        status: 'success',
        message: 'Cuenta descongelada correctamente',
      });
    } catch (error) {
      next(error);
    }
  };
}