export interface TransferDetails {
  accountName: string;
  accountNumber: string;
  bankName: string;
  currency: string;
  instructions: string[];
}

export const transferDetails: TransferDetails = {
  accountName: "De Crab Hotel & Suites",
  accountNumber: "0010890746",
  bankName: "Union Bank",
  currency: "NGN",
  instructions: [
    "Transfer the exact amount shown on your reservation",
    "Use your reservation ID as the transfer narration/description",
    "After making the transfer, click 'Confirm Transfer Made' below",
    "Your reservation will be confirmed within 24 hours of payment verification",
  ],
};
