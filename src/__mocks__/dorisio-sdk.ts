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
  requestId?: string;
  constructor(
    message: string,
    statusCode?: number,
    code?: string,
    requestId?: string,
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.requestId = requestId;
  }
}

export const createClient = (config: any) => new DorisioClient(config);

export type Wallet = any;
export type CreatorBalance = any;
export type Transaction = any;

export default { DorisioClient, DorisioError, createClient };
