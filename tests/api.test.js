const test = require("node:test");
const assert = require("node:assert/strict");
const { buildOpenApiSpec } = require("../docs/openapi");

test("OpenAPI spec includes all 5 CRUDS feature paths and BearerAuth", () => {
  const spec = buildOpenApiSpec("http://localhost:3000");
  assert.equal(spec.openapi, "3.0.3");
  assert.ok(spec.components.securitySchemes.bearerAuth);
  assert.ok(spec.paths["/api/auth/register"]);
  assert.ok(spec.paths["/api/auth/login"]);
  assert.ok(spec.paths["/api/auth/refresh"]);
  assert.ok(spec.paths["/api/users"]);
  assert.ok(spec.paths["/api/categories"]);
  assert.ok(spec.paths["/api/movies"]);
  assert.ok(spec.paths["/api/schedule"]);
  assert.ok(spec.paths["/api/bookings"]);
});
