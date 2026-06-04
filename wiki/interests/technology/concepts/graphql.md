---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 1
tags: [API, query-language, Meta, Facebook, REST-alternative]
---

# GraphQL

**Type:** API query language — type-safe, flexible alternative to REST

## What It Is

GraphQL is a query language and runtime for APIs developed by Meta (Facebook). Instead of REST's multiple endpoints returning fixed data structures, GraphQL exposes a single endpoint where clients request exactly the data they need.

**REST Example:**
```
GET /api/users/123
GET /api/users/123/posts
GET /api/users/123/posts/456/comments
```
Multiple requests; may over-fetch or under-fetch data.

**GraphQL Example:**
```graphql
{
  user(id: 123) {
    name
    email
    posts(limit: 10) {
      title
      comments(limit: 5) {
        text
        author { name }
      }
    }
  }
}
```
Single request; fetch exactly what you need; nested data structure matches query shape.

## History

**Development (2012):** Facebook started GraphQL development to solve data-fetching inefficiencies across their native mobile apps, web, and desktop applications. Serving billions of users with diverse device capabilities, Facebook needed an API powerful enough to express complex data needs yet simple enough for developers to use.

**Open Source (2015):** Facebook released GraphQL as open source with a draft specification. The community embraced it; major companies adopted GraphQL.

**Industry Adoption (2024-2025):** GraphQL is now the standard for modern APIs. GitHub, Stripe, Shopify, and major tech companies expose GraphQL APIs. Internally, Meta continues advancing GraphQL—Mobile GraphQL (2025) handles data fetching for Facebook and Instagram apps.

## Key Features

**Strongly Typed Schema:** Every API has a type schema defining what data exists and how it's related. Clients and servers agree on the contract.

**Single Endpoint:** All queries go to one endpoint; the request specifies what data is needed.

**Introspection:** Ask the API what queries are possible; enables IDE autocomplete and API documentation.

**Subscriptions:** Beyond queries (read) and mutations (write), GraphQL supports subscriptions for real-time data streams.

## Why It Matters

For Conjee building frontends, GraphQL enables:
- Fetching only needed data (faster, lower bandwidth)
- Strongly typed queries (IDE helps prevent bugs)
- Simple data relationships without multiple round-trips
- Self-documenting APIs (schema is the documentation)

## Relation to REST

REST isn't dead; both coexist. REST is simpler for simple CRUD operations. GraphQL shines for complex, interconnected data. Many companies expose both REST and GraphQL endpoints.

## Related pages

- [wiki/interests/technology/concepts/nodejs.md](nodejs.md) — Node servers often implement GraphQL
- [wiki/interests/technology/concepts/react.md](react.md) — React frontends use Apollo Client to query GraphQL
- [wiki/interests/technology/concepts/typescript.md](typescript.md) — GraphQL + TypeScript enables end-to-end type safety

## Sources

- [GraphQL Official](https://graphql.org/)
- [GraphQL at Meta — Engineering Blog](https://engineering.fb.com/2015/09/14/core-infra/graphql-a-data-query-language/)
