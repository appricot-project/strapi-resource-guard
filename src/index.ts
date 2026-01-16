"use strict";

import { GuardConfig, AuthResult } from "./types";

const graphqlResourceGuard = (strapi: any, config: GuardConfig) => ({
  resolversConfig: config.protectedResources.reduce(
    (acc: any, entity: string) => {
      const pluralKey = `Query.${entity}s`;
      const singleKey = `Query.${entity}`;

      const customMiddleware = async (
        next: (...args: any) => Promise<any>,
        parent: unknown,
        args: { filters: any; id: string | number },
        context: any,
        info: { fieldName: string }
      ) => {
        const authResult: AuthResult | null = await config.validate(
          context.koaContext
        );

        if (!authResult || !authResult.userId) {
          throw new Error("Unauthorized");
        }

        const { userId, findField } = authResult;

        const isV5 = !!strapi.documents;
        const ifField = isV5 ? "documentId" : "id";

        if (!args.id) {
          args.filters = {
            ...args.filters,
            [findField]: { [ifField]: { $eq: userId } },
          };

          return await next(parent, args, context, info);
        }

        const result = await next(parent, args, context, info);

        if (!result || !result.value) return null;

        const entityUid = `api::${entity}.${entity}`;
        const hasAccess = await strapi.entityService.findMany(entityUid, {
          filters: {
            id: args.id,
            [findField]: { [ifField]: { $eq: userId } },
          },
        });

        if (!hasAccess || hasAccess.length === 0) {
          throw new Error("You do not have permission to view this entity");
        }

        return result;
      };

      acc[pluralKey] = { middlewares: [customMiddleware] };
      acc[singleKey] = { middlewares: [customMiddleware] };

      return acc;
    },
    {}
  ),
});

export default graphqlResourceGuard;
