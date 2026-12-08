import { vi } from "vitest";

export const useWallet = vi.fn(() => ({
  wallets: [],
  selectedWallet: null,
  loading: false,
  error: null,
  generateNonce: vi.fn(),
  getChallenge: vi.fn(),
  verifyWallet: vi.fn(),
  listWallets: vi.fn(),
  selectWallet: vi.fn(),
  unlinkWallet: vi.fn(),
  renameWallet: vi.fn(),
  getBalance: vi.fn(),
  reset: vi.fn(),
}));

export const useCreatorBalance = vi.fn(() => ({
  balance: undefined,
  loading: false,
  error: null,
  fetchBalance: vi.fn(),
  refetch: vi.fn(),
  reset: vi.fn(),
}));

export const useTransactionHistory = vi.fn(() => ({
  transactions: [],
  total: 0,
  page: 1,
  pageSize: 10,
  loading: false,
  error: null,
  fetchHistory: vi.fn(),
  goToPage: vi.fn(),
  nextPage: vi.fn(),
  prevPage: vi.fn(),
  setPageSize: vi.fn(),
  refetch: vi.fn(),
  reset: vi.fn(),
}));

export default {
  useWallet,
  useCreatorBalance,
  useTransactionHistory,
};
