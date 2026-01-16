# GraphQL Resource Guard for Strapi

**GraphQL Resource Guard** — is a lightweight extension for Strapi designed to automatically protect GraphQL resources. It restricts data access at the database level, ensuring that users can only view and request content that belongs to them (Resource-Level Authorization).

## Compatibility

This plugin is fully compatible with:

- **Strapi v5.x** (Current Stable)
- **Strapi v4.x** (Legacy Support)

## Key Features

**Automatic Collection Filtering:** When requesting a list (e.g., `posts`), the plugin automatically injects an ownership filter into the query arguments.
**Single Entry Protection:** When requesting a specific entry by `id`, the plugin verifies the relationship between the entry and the user.
**External Validation:** Flexible authorization logic via the `validate` function (supports external APIs, custom headers, etc.).
**Caching Support:** Built-in integration with caching mechanisms (e.g., `node-cache`) to optimize requests to external identity providers.

## How It Works

The plugin intercepts GraphQL resolvers for the specified entities and wraps them in a `customMiddleware`:

1. **Identity `Validation`:** It calls the `validate` function to extract the `userId` and the ownership field name (`findField`) from the request context.
2. **Plural Queries (Find):** If no `id` is present, it injects a filter: `{ [findField]: { id: { $eq: userId } } }`.
3. **Single Queries (FindOne):** If a specific `id` is requested, the plugin performs a post-execution check via `strapi.entityService`. If the record doesn't belong to the user, it throws a "Forbidden" error.

## Installation

To use the caching feature as shown in the example, install `node-cache`:

```bash
npm install node-cache
```

## Configuration

1. **Plugin Export**
   The plugin exports a function that accepts strapi and a config object.

2. **Configuration Parameters**

   | Property             | Type            | Description                                                                         |
   | :------------------- | :-------------- | :---------------------------------------------------------------------------------- |
   | `protectedResources` | `Array<string>` | List of API entity names (e.g., `post`, `article`) to protect.                      |
   | `validate`           | `Function`      | Async function receiving koaContext. Must return `{ userId, findField }` or `null`. |

## Usage Example

File: src/index.js

```javascript
"use strict";

const graphqlResourceGuard = require("graphql-resource-guard");
const NodeCache = require("node-cache");

// Initialize cache (TTL 10 minutes)
const authCache = new NodeCache({ stdTTL: 600, checkperiod: 120 });

const config = {
  // Entities that will be filtered by owner
  protectedResources: ["post", "article"],

  validate: async (koaContext) => {
    const token = koaContext.request.get("abp-authorization");
    if (!token) return null;

    // Check cache first
    let cachedData = authCache.get(token);
    if (cachedData) return cachedData;

    try {
      // Fetch user data from an external Identity Provider
      const response = await fetch("https://identity-api.example.com/user", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) return null;
      const data = await response.json();

      const result = {
        userId: data.id, // The User's ID inside Strapi
        findField: "author", // The relation field name in your Content-Type
      };

      authCache.set(token, result);
      return result;
    } catch (e) {
      console.error("Validation Error:", e);
      return null;
    }
  },
};

module.exports = {
  register({ strapi }) {
    const extensionService = strapi.service("plugin::graphql.extension");
    // v4
    extensionService.use(graphqlResourceGuard.default(strapi, config));
    // for v5  extensionService.use(graphqlResourceGuard(strapi, config));
  },
  bootstrap() {},
};
```

## Error Handling

**`Unauthorized`:** Thrown if the `validate` function returns `null` (token is invalid or missing).
**`You do not have permission to view this entity`:** Thrown if a user attempts to access a record that does not belong to them via a direct ID query.
