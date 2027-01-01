export interface ReceiptView {
  id: string;
  name: string;
  type: string;
}

export interface ReceiptInputProps {
  receipts: ReceiptView[];
  onChange: (receipts: ReceiptView[]) => void;
}

export interface ReceiptRouteContext {
  params: Promise<{ receiptId: string }>;
}
