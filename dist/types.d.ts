interface AuthResult {
    userId: number | string;
}
interface IProtectedResources {
    graphqlName: string;
    strapiEntity: string;
    relationField: string;
    validate: (params: {
        next: () => Promise<unknown>;
        args: {
            filters: any;
        };
        auth: AuthResult;
        strapi: any;
        entityUid: string;
        relationField: string;
        context: {
            koaContext: {
                [key: string]: string;
            };
        };
        info: {
            fieldName: string;
        };
        parent: undefined | unknown;
    }) => Promise<{
        [key: string]: {
            middlewares: (next: () => Promise<unknown>, parent: undefined | unknown, args: {
                filters: any;
            }, context: {
                koaContext: {
                    [key: string]: string;
                };
            }, info: {
                fieldName: string;
            }) => Promise<{
                [key: string]: {
                    middlewares: [];
                };
            }>[];
        };
    }>;
}
export interface GuardConfig {
    protectedResources: IProtectedResources[];
    getUserData: (koaContext: {
        request: {
            get: (param: string) => string;
        };
    }) => Promise<AuthResult | null>;
}
export {};
