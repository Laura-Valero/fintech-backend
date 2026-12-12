export interface TransferMoneyInputDTO {
    sourceAccountId: string; 
    destinationAccountId: string;
    amount: number;
}

export interface TransferMoneyOutputDTO{ //Info que devuelve del proceso de transaferir dinero
    transactionId: string;
    sourceAccountId: string;
    destinationAccountId: string;
    amount: number;
    executedAt: Date;
}