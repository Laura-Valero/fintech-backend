import type { Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from '../middlewares/AuthMiddleware.js';
import { TransferMoneyUseCase } from '../../use-cases/TransferMoneyUseCase.js';
import { DepositUseCase } from '../../use-cases/DepositUseCase.js';
import { WithdrawalUseCase } from '../../use-cases/WithdrawalUseCase.js';
import { GetTransactionHistoryUseCase } from '../../use-cases/GetTransactionHistoryUseCase.js';

export class TransactionController {
  constructor(
    private readonly transferMoneyUseCase: TransferMoneyUseCase,
    private readonly depositUseCase: DepositUseCase,
    private readonly withdrawalUseCase: WithdrawalUseCase,
    private readonly getTransactionHistoryUseCase: GetTransactionHistoryUseCase
  ) {}

  transfer = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.transferMoneyUseCase.execute(req.body);

      res.status(201).json({
        status: 'success',
        message: 'Transferencia ejecutada de forma satisfactoria',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  deposit = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.depositUseCase.execute(req.body);

      res.status(201).json({
        status: 'success',
        message: 'Depósito ejecutado de forma satisfactoria',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  withdrawal = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.withdrawalUseCase.execute(req.body);

      res.status(201).json({
        status: 'success',
        message: 'Retiro ejecutado de forma satisfactoria',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

  getHistory = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const rawAccountId = req.params.accountId;
      const accountId = Array.isArray(rawAccountId) ? rawAccountId[0] : rawAccountId;

      if (!accountId) {
        res.status(400).json({ status: 'fail', code: 'INVALID_ACCOUNT_ID', message: 'El ID de la cuenta es requerido.' });
        return;
      }

      const history = await this.getTransactionHistoryUseCase.execute({ accountId });

      res.status(200).json({
        status: 'success',
        data: history,
      });
    } catch (error) {
      next(error);
    }
  };
}