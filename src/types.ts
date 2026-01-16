export interface AuthResult {
  userId: number | string;
  findField: string;
}

export interface GuardConfig {
  protectedResources: string[];
  validate: (koaContext: any) => Promise<AuthResult | null>;
}
