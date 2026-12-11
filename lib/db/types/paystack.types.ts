export interface PaystackBaseResponse {
  status: boolean;
  message: string;
}

export interface InitializeTransactionResponse extends PaystackBaseResponse {
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface VerifyTransactionResponse extends PaystackBaseResponse {
  data: {
    id: number;
    status: string;
    reference: string;
    amount: number;
    paid_at: string;
    channel: string;
    authorization: {
      authorization_code: string;
      account_name?: string;
      account_number?: string;
      bank?: string;
    };
  };
}

export interface PaystackRefundResponse extends PaystackBaseResponse {
  data: {
    id: number;
    refund_code: string;
    status: string;
  };
}

export interface PaystackWebhookPayload {
  event: string;
  data: {
    id: number;
    reference: string;
    status: string;
    amount: number;
    paid_at?: string;
    channel?: string;
    authorization?: {
      authorization_code: string;
      account_name?: string;
      account_number?: string;
      bank?: string;
    };
  };
}
