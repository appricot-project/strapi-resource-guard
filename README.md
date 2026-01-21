# GraphQL Resource Guard for Strapi

**GraphQL Resource Guard** — This is an extension for Strapi, designed for granular protection of GraphQL resources at the database level. It automatically filters lists and checks access rights to specific entries, ensuring that users only see their own content.

## Main features

**Versatility (v4 & v5):** Automatic detection of the Strapi version for working with `id` or `documentId`.
**Custom Validation Logic:** Each entity can have its own access verification logic through the `validate` function.
**Identity Agnostic:** Allows you to extract user data from any sources (JWT, external APIs, sessions) via `getUserData`.
**Deep filtering:** Supports complex relationships (nested relationships) when verifying ownership of a resource.

## Installation

Since the package isn't published in the npm registry, it should be installed directly from GitHub.
For proper operation (with TypeScript support and compiled code), use the `main-dist` branch:

```bash
npm install https://github.com/appricot-project/strapi-resource-guard#main-dist
```

in `package.json`

```JSON
"dependencies": {
  "graphql-resource-guard": "https://github.com/appricot-project/strapi-resource-guard#main-dist",
}
```

## Configuration

The plugin uses the following types for configuration:

```typescript
interface AuthResult {
  userId: number | string; // The user's ID in the Strapi system
}

interface IProtectedResource {
  graphqlName: string; // The type name in GraphQL (for example, 'post')
  strapiEntity: string; // The UID of the entity in Strapi (for example, 'api::blog.post')
  relationField: string; // The field of communication with the owner
  validate: (params: ValidationParams) => Promise<any>;
}

interface GuardConfig {
  protectedResources: IProtectedResource[];
  getUserData: (koaContext: any) => Promise<AuthResult | null>;
}
```

## Implementation example

## Step 1: Defining the validation logic

Create a configuration file (for example, src/config/resource-guard.js ). The filtering logic is completely controlled by you inside validate.

```javascript
const myCache = new NodeCache({ stdTTL: 600 });

const bookingValidate = async ({
  args,
  auth,
  next,
  entityUid,
  parent,
  context,
  info,
  strapi,
}) => {
  const isV5 = !!strapi.documents;
  const idField = isV5 ? "documentId" : "id";

  // 1. Processing multiple requests (Find/List)
  if (!args.id) {
    args.filters = {
      ...args.filters,
      // // Example of nested filtering: communication via guests -> client
      guests: { client: { [idField]: { $eq: auth.userId } } },
    };
    return await next(parent, args, context, info);
  }

  // 2.Single request processing (findOne)
  const result = await next(parent, args, context, info);
  if (!result) return null;

  const checkId = isV5 ? args.id?.documentId || args.id : args.id;

  const hasAccess = await strapi.entityService.findMany(entityUid, {
    filters: {
      [idField]: checkId,
      guests: { client: { [idField]: { $eq: auth.userId } } },
    },
  });

  if (!hasAccess || hasAccess.length === 0) {
    throw new Error("You do not have permission to view this entity");
  }

  return result;
};
```

## Step 2: Initialize in the `register`

Connect the extension in the file `src/index.js`:

```javascript
const graphqlResourceGuard = require("strapi-resource-guard");

module.exports = {
  register({ strapi }) {
    const config = {
      protectedResources: [
        {
          graphqlName: "hotelBooking",
          strapiEntity: "api::hotel-booking.hotel-booking",
          relationField: "guests",
          validate: (params) => bookingValidate({ ...params, strapi }),
        },
      ],
      getUserData: async (koaContext) => {
        const token = koaContext.request.get("abp-authorization");
        if (!token) return null;

        // The logic of getting the userId (cache, JWT, or API)
        let cachedData = myCache.get(token);
        if (cachedData) return cachedData;

        const decoded = jwt.decode(token);
        const result = { userId: decoded.sub };

        myCache.set(token, result);
        return result;
      },
    };

    const extensionService = strapi.service("plugin::graphql.extension");
    extensionService.use(graphqlResourceGuard(strapi, config));
  },
};
```

## How it works (Internal Logic)

1. **Interception**: The plugin automatically generates keys for GraphQL resolvers: `Query.entity` and `Query.entities`.
2. **Middleware**: For each request, there is a layer that:
   1. Calls `getUserData` for authentication.
   2. Checks for the presence of the `userId`.
   3. Passes control to your `validate` function.
3. **Versioning**: Thanks to `strapi.documents` verification, the same validation code can work correctly with `documentId` (v5) and regular `id` (v4).

## Error handling

**Unauthorized**: It is thrown if `getUserData` returned `null` or the `userId` was not found.
**Forbidden**: It is thrown by your `validate` function if the record ownership check failed.
