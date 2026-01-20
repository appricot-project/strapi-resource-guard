"use strict";

import { GuardConfig } from "./types";

const graphqlResourceGuard = (strapi: {}, config: GuardConfig) => ({
  resolversConfig: config.protectedResources.reduce(
    (acc: { [key: string]: { middlewares: any[] } }, entity) => {
      const middleware = async (
        next: () => Promise<unknown>,
        parent: undefined | unknown,
        args: { filters: any },
        context: {
          koaContext: {
            get: (param: string) => string;
          } & { [key: string]: string };
        },
        info: { fieldName: string },
      ) => {
        const auth = await config.getUserData(context.koaContext as any);
        if (!auth?.userId) throw new Error("Unauthorized");

        return await entity.validate({
          next,
          args,
          auth,
          strapi,
          entityUid: entity.strapiEntity,
          relationField: entity.relationField,
          context,
          info,
          parent,
        });
      };

      acc[`Query.${entity.graphqlName}s`] = { middlewares: [middleware] };
      acc[`Query.${entity.graphqlName}`] = { middlewares: [middleware] };

      return acc;
    },
    {},
  ),
});

export default graphqlResourceGuard;
