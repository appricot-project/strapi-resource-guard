export interface AuthResult {
  userId: number | string;
  findField: string;
}

export interface GuardConfig {
  protectedResources: string[];
  validate: (koaContext: StrapiKoaContext) => Promise<AuthResult | null>;
}

export interface StrapiKoaContext {
  request: {
    get: (text: string) => string;
  };
}
