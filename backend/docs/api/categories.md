# Categories API

Category management endpoints for FreshCart AI. All routes use the global
`/api/v1` prefix. Errors use the standard NestJS error envelope:

```json
{
  "error": {
    "code": "CATEGORY_SLUG_CONFLICT",
    "message": "A category with this slug already exists",
    "requestId": "..."
  }
}
```

## Category response

```json
{
  "id": "uuid",
  "name": "Vegetables",
  "slug": "vegetables",
  "description": "Fresh seasonal vegetables",
  "imageUrl": "https://example.com/vegetables.jpg",
  "parentId": null,
  "isActive": true,
  "sortOrder": 1,
  "createdAt": "2026-12-28T00:00:00.000Z",
  "updatedAt": "2026-12-28T00:00:00.000Z"
}
```

`description`, `imageUrl`, and `parentId` may be `null`. Soft-deleted categories
are never returned and `deletedAt` is never exposed.

## Pagination and sorting

List endpoints support:

| Query           | Default     | Rules                                                |
| --------------- | ----------- | ---------------------------------------------------- |
| `page`          | `1`         | Integer ≥ 1                                          |
| `limit`         | `20`        | Integer 1–100                                        |
| `search`        | —           | Case-insensitive category name search, max 100 chars |
| `parentId`      | —           | Valid UUID                                           |
| `sortBy`        | `sortOrder` | `sortOrder`, `name`, or `createdAt`                  |
| `sortDirection` | `asc`       | `asc` or `desc`                                      |

Unknown query parameters and invalid values return `400 VALIDATION_ERROR`.
Responses use:

```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

## Public endpoints

These routes are explicitly public (no session cookie required).

| Method | Path                            | Description                                                           |
| ------ | ------------------------------- | --------------------------------------------------------------------- |
| `GET`  | `/api/v1/categories`            | List active, non-deleted categories with active/non-deleted ancestors |
| `GET`  | `/api/v1/categories/:id`        | Get a publicly visible category by UUID                               |
| `GET`  | `/api/v1/categories/slug/:slug` | Get a publicly visible category by slug                               |

Public visibility requires the category and, when present, its parent to be
active and non-deleted. Inactive or soft-deleted categories return `404
CATEGORY_NOT_FOUND`.

## Admin endpoints

All admin routes require an authenticated session with the `admin` role. The
session cookie is documented in Swagger as the `session` cookie security scheme.

| Method   | Path                           | Success         | Description                                         |
| -------- | ------------------------------ | --------------- | --------------------------------------------------- |
| `GET`    | `/api/v1/admin/categories`     | `200` paginated | List all non-deleted categories (active + inactive) |
| `POST`   | `/api/v1/admin/categories`     | `201` Category  | Create a category                                   |
| `PATCH`  | `/api/v1/admin/categories/:id` | `200` Category  | Update a category                                   |
| `DELETE` | `/api/v1/admin/categories/:id` | `204`           | Soft-delete a category                              |

The admin list excludes soft-deleted rows and supports the same search,
pagination, parent filter, and sorting parameters as the public list.

### Create body

```json
{
  "name": "Vegetables",
  "slug": "vegetables",
  "description": "Optional description",
  "imageUrl": "https://example.com/image.jpg",
  "parentId": "optional-uuid",
  "isActive": true,
  "sortOrder": 1
}
```

`name` is required. `slug` is optional and generated from the name when omitted.
Slugs are lowercase kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`). `description`
(max 1000), `imageUrl` (HTTP/HTTPS, max 2048), `parentId` (UUID), `isActive`
(boolean), and `sortOrder` (integer ≥ 0) are optional.

### Update body

All create fields are optional. `description`, `imageUrl`, and `parentId` accept
`null` to clear the value. At least one field must be provided. Updating a name
does not change the slug unless `slug` is explicitly supplied.

### Admin errors

| Status | Code                           | Meaning                                           |
| ------ | ------------------------------ | ------------------------------------------------- |
| `400`  | `VALIDATION_ERROR`             | Invalid DTO/query/param, unknown fields           |
| `400`  | `CATEGORY_INVALID_PARENT`      | Parent missing, deleted, inactive                 |
| `400`  | `CATEGORY_INVALID_HIERARCHY`   | Self-parent, circular, or depth > 2               |
| `400`  | `CATEGORY_INVALID_SLUG`        | Name/slug cannot produce a valid slug             |
| `400`  | `CATEGORY_UPDATE_EMPTY`        | PATCH body has no updates                         |
| `401`  | `UNAUTHORIZED`                 | Missing/invalid session                           |
| `403`  | `FORBIDDEN`                    | Customer/non-admin session                        |
| `404`  | `CATEGORY_NOT_FOUND`           | Missing or soft-deleted category                  |
| `409`  | `CATEGORY_SLUG_CONFLICT`       | Duplicate slug (including concurrent writes)      |
| `409`  | `CATEGORY_HAS_ACTIVE_CHILDREN` | Delete/deactivate blocked by active subcategories |

## Business rules

- Hierarchy depth is limited to two levels (root → child).
- Parent must exist, be active, and not be soft-deleted.
- Self-parenting and circular relationships are rejected.
- Categories with non-deleted children cannot be moved under another category.
- Deleting or deactivating a category with active children returns `409`.
- Deletion is soft delete only (`deletedAt`); no cascade is performed.
- Soft-deleted categories cannot be read publicly, updated, deleted again, or
  used as parents.
- Image URLs are validated syntactically only and are never fetched by the
  backend.
- Slugs of soft-deleted categories remain reserved by the unique constraint and
  cannot be reused until the database row is removed by an explicit operator
  action.
