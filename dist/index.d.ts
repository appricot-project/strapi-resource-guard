import { GuardConfig } from "./types";
declare const graphqlResourceGuard: (strapi: {}, config: GuardConfig) => {
    resolversConfig: {
        [key: string]: {
            middlewares: any[];
        };
    };
};
export default graphqlResourceGuard;
