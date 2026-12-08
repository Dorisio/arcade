export class DorisioClient {
  constructor(config: any) {
    this.config = config;
  }
  config: any;
  isSandboxMode() {
    return this.config?.mode === "sandbox";
  }
  getMode() {
    return this.config?.mode;
  }
  getConfig() {
    return this.config;
  }
}

export class DorisioError extends Error {
  code?: string;
  statusCode?: number;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

export const createClient = (config: any) => new DorisioClient(config);

export type Wallet = any;
export type CreatorBalance = any;
export type Transaction = any;

export default { DorisioClient, DorisioError, createClient };
