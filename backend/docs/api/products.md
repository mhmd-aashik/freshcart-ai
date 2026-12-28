# Products API

Product catalogue endpoints for FreshCart AI. All routes use the global
`/api/v1` prefix and the standard error envelope:

```json
{
  "error": {
    "code": "PRODUCT_SLUG_CONFLICT",
    "message": "A product with this slug already exists",
    "requestId": "..."
  }
}
```

## Money and pricing units

All prices are stored and returned as integer **AED minor units (fils)**.
`1250` represents AED 12.50. No floating-point calculations are accepted.

Each variant supports:

- `regularPrice`: required positive integer;
- `salePrice`: optional nullable positive integer, strictly lower than
  `regularPrice`;
- `effectivePrice`: calculated by the backend as
  `salePrice ?? regularPrice`.

Products carry a server-controlled `currency` value of `AED`. Clients cannot
submit `currency`, `effectivePrice`, or discount percentages.

## Product statuses

- `draft`: administrative only; not publicly visible.
- `active`: published, subject to category availability and active variant
  requirements.
- `inactive`: hidden from public listings.

Soft-deleted products, variants, and their slugs/SKUs are never exposed.

## Variant quantity and units

`quantity` is an exact decimal **string** with up to three fractional digits
(stored as `numeric(12,3)`). Responses use three decimal places, for example
`"500.000"` or `"0.500"`. Supported units are `kg`, `g`, `litre`, `ml`,
`piece`, and `pack`. `piece` and `pack` quantities must be whole integers.

## Public endpoints

Public endpoints require no session and expose only:

- non-deleted products with status `active`;
- products assigned to an active, non-deleted category whose parent category
  (when present) is active and non-deleted;
- at least one active, non-deleted variant;
- only active, non-deleted variants in responses.

| Method | Path                          | Success                         |
| ------ | ----------------------------- | ------------------------------- |
| GET    | `/api/v1/products`            | `200` paginated public products |
| GET    | `/api/v1/products/:id`        | `200` public product            |
| GET    | `/api/v1/products/slug/:slug` | `200` public product            |

### Public product list query

| Query           | Rules                                                      |
| --------------- | ---------------------------------------------------------- |
| `page`          | integer ≥ 1, default 1                                     |
| `limit`         | integer 1–100, default 20                                  |
| `search`        | case-insensitive product name search, max 100              |
| `brand`         | case-insensitive exact brand match, max 120                |
| `categoryId`    | UUID; matches the category and its direct child categories |
| `minPrice`      | integer minor units ≥ 0, inclusive                         |
| `maxPrice`      | integer minor units ≥ 0, inclusive; must be ≥ `minPrice`   |
| `featured`      | boolean `true` / `false`                                   |
| `sortBy`        | `name`, `createdAt`, or `price`; default `createdAt`       |
| `sortDirection` | `asc` or `desc`; default `desc`                            |

Price filtering matches products with at least one active variant whose
`effectivePrice` is within the inclusive `[minPrice, maxPrice]` range. Sorting
by `price` uses the lowest active-variant `effectivePrice`; stable tie-breaker
is `id ASC`. Unknown query fields return `400 VALIDATION_ERROR`.

Public product response:

```json
{
  "id": "uuid",
  "categoryId": "uuid",
  "name": "Vine Tomatoes",
  "slug": "vine-tomatoes",
  "brand": "FreshFarm",
  "description": "Juicy vine-ripened tomatoes.",
  "isFeatured": true,
  "currency": "AED",
  "images": [
    {
      "id": "uuid",
      "url": "https://example.com/tomatoes.jpg",
      "altText": "Red tomatoes",
      "isPrimary": true,
      "sortOrder": 0
    }
  ],
  "variants": [
    {
      "id": "uuid",
      "name": "500 g pack",
      "sku": "VEG-TOMATO-500G",
      "unit": "g",
      "quantity": "500.000",
      "regularPrice": 750,
      "salePrice": 650,
      "effectivePrice": 650
    }
  ],
  "createdAt": "2026-12-28T00:00:00.000Z",
  "updatedAt": "2026-12-28T00:00:00.000Z"
}
```

## Administrative endpoints

All administrative endpoints require an authenticated session with the `admin`
role. Cookie auth is documented in Swagger as the `session` cookie scheme.

| Method | Path                                             | Success                        |
| ------ | ------------------------------------------------ | ------------------------------ |
| GET    | `/api/v1/admin/products`                         | `200` paginated admin products |
| GET    | `/api/v1/admin/products/:id`                     | `200` admin product            |
| POST   | `/api/v1/admin/products`                         | `201` admin product            |
| PATCH  | `/api/v1/admin/products/:id`                     | `200` admin product            |
| DELETE | `/api/v1/admin/products/:id`                     | `204` empty body               |
| POST   | `/api/v1/admin/products/:id/variants`            | `201` admin variant            |
| PATCH  | `/api/v1/admin/products/:id/variants/:variantId` | `200` admin variant            |
| DELETE | `/api/v1/admin/products/:id/variants/:variantId` | `204` empty body               |

Admin list accepts all public list query parameters plus an optional `status`
filter (`draft`, `active`, or `inactive`). Admin list/detail exclude
soft-deleted products and variants, include all statuses and inactive variants,
and do not apply public category availability filtering.

Admin product response includes `status`, full variant fields (`productId`,
`isActive`, timestamps), and the same image shape as public responses. Neither
response exposes `deletedAt`.

### Product creation

```json
{
  "categoryId": "uuid",
  "name": "Vine Tomatoes",
  "slug": "vine-tomatoes",
  "brand": "FreshFarm",
  "description": "Juicy vine-ripened tomatoes.",
  "status": "draft",
  "isFeatured": true,
  "images": [
    {
      "url": "https://example.com/tomatoes.jpg",
      "altText": "Red tomatoes",
      "isPrimary": true,
      "sortOrder": 0
    }
  ]
}
```

- `categoryId` and `name` are required; `name` is trimmed and max 200.
- `slug` is optional (lowercase kebab-case, max 220) and generated from `name`
  when omitted.
- `brand` (max 120), `description` (max 5000), and image `altText` (max 255)
  accept `null` to clear.
- `status` defaults to `draft`. Setting `active` on create is rejected because
  a new product cannot yet have a variant: create the draft, add an active
  variant, then PATCH `status` to `active`.
- `images` is optional, max 10. Each image URL must be HTTP/HTTPS, max 2048.
  At most one image may have `isPrimary: true`.
- A product's category must exist and not be deleted. Publishing additionally
  requires the category and its parent category (when present) to be active.

### Product update and image management

All product create fields are optional on `PATCH`; at least one field must be
provided. Updating `name` does not change `slug` unless `slug` is supplied.

Image replacement semantics:

- Omit `images` to leave existing images unchanged.
- Supply `images` to **replace the entire image collection** atomically. Old
  image rows are deleted and the supplied rows inserted in one transaction.
- Supply `images: []` to remove all images.
- Partial per-image edit endpoints are not part of this contract; replacement
  changes image identifiers.
- At most 10 images and at most one primary image are enforced.

Setting `status: "active"` requires at least one active, non-deleted variant
and an active category with an available ancestor. Soft-deleted products cannot
be updated. `id`, `deletedAt`, `currency`, `effectivePrice`, nested variants,
and unknown fields are rejected.

### Product deletion

`DELETE /api/v1/admin/products/:id` performs soft deletion only. It marks the
product and all of its non-deleted variants as deleted in one transaction.
Image rows remain attached to the soft-deleted product. Product slugs remain
reserved by the unique constraint.

### Variant creation

```json
{
  "name": "500 g pack",
  "sku": "VEG-TOMATO-500G",
  "unit": "g",
  "quantity": "500.000",
  "regularPrice": 750,
  "salePrice": 650,
  "isActive": true
}
```

- `name` required, trimmed, max 120.
- `sku` required, uppercase pattern `^[A-Z0-9]+(?:-[A-Z0-9]+)*$`, max 64.
  Duplicate SKUs, including concurrent creates, are rejected with `409`.
  Soft-deleted SKUs remain reserved.
- `quantity` must be a positive decimal string with up to 3 fractional digits;
  integer required for `piece`/`pack`.
- `regularPrice` must be positive; `salePrice` when present must be positive and
  strictly less than `regularPrice`.
- Variant operations verify that the variant belongs to the specified product.
  A nonexistent, soft-deleted, or cross-product variant returns
  `404 PRODUCT_VARIANT_NOT_FOUND`.

Variant update accepts any subset of the creation fields, with at least one
field required. `salePrice: null` clears the sale price. Final regular/sale
prices are revalidated against stored values.

A product with status `active` must retain at least one active, non-deleted
variant. Deactivating or deleting its final active variant returns
`409 PRODUCT_ACTIVE_VARIANT_REQUIRED`; change the product to `draft`/`inactive`
first.

## Error codes

| Status | Code                              | Meaning                                                                          |
| ------ | --------------------------------- | -------------------------------------------------------------------------------- |
| 400    | `VALIDATION_ERROR`                | Invalid DTO/query/param or unknown field                                         |
| 400    | `PRODUCT_INVALID_CATEGORY`        | Category missing or soft-deleted                                                 |
| 400    | `PRODUCT_CATEGORY_UNAVAILABLE`    | Publishing under inactive/deleted category or ancestor                           |
| 400    | `PRODUCT_INVALID_SLUG`            | Name/slug cannot produce a valid slug                                            |
| 400    | `PRODUCT_UPDATE_EMPTY`            | Product PATCH has no updatable fields                                            |
| 400    | `PRODUCT_VARIANT_UPDATE_EMPTY`    | Variant PATCH has no updatable fields                                            |
| 400    | `PRODUCT_INVALID_PRICE`           | Sale price invalid for regular price                                             |
| 400    | `PRODUCT_INVALID_QUANTITY`        | Invalid quantity/unit combination                                                |
| 400    | `PRODUCT_INVALID_IMAGES`          | Invalid image set such as multiple primaries                                     |
| 401    | `UNAUTHORIZED`                    | Missing/invalid session                                                          |
| 403    | `FORBIDDEN`                       | Non-admin session                                                                |
| 404    | `PRODUCT_NOT_FOUND`               | Product missing, soft-deleted, or not publicly visible                           |
| 404    | `PRODUCT_VARIANT_NOT_FOUND`       | Variant missing, deleted, or not owned by product                                |
| 409    | `PRODUCT_SLUG_CONFLICT`           | Duplicate product slug                                                           |
| 409    | `PRODUCT_VARIANT_SKU_CONFLICT`    | Duplicate SKU                                                                    |
| 409    | `PRODUCT_ACTIVE_VARIANT_REQUIRED` | Active product lacks an active variant or final active variant removal attempted |
| 409    | `PRODUCT_IMAGE_PRIMARY_CONFLICT`  | Concurrent primary-image uniqueness conflict                                     |

## Business rules

- Products reference existing non-deleted categories; deletion is soft only.
- Publishing requires an active category (and active parent) plus at least one
  active non-deleted variant.
- Public visibility excludes draft, inactive, deleted, unavailable-category,
  and variant-less products, and excludes inactive/deleted variants.
- Product and variant identifiers are path-only and cannot be reassigned.
- Image URLs are validated syntactically (HTTP/HTTPS) and never fetched by the
  backend.
- No inventory, cart, checkout, payment, upload, or AI functionality is part of
  this API.
