const test = require("node:test");
const assert = require("node:assert/strict");
const { __test } = require("../../netlify/functions/portfolio-sitemap");

test("sitemap includes the published software cost guide", () => {
  assert.ok(__test.staticRoutes.includes("/articles/how-much-does-custom-software-development-cost-for-a-small-business"));
  assert.ok(__test.staticRoutes.includes("/articles/small-business-ai-operations-automation"));
});

test("static sitemap URLs match Netlify's slash-ending route canonicals", () => {
  assert.equal(__test.staticUrl("/"), "https://worksidesoftware.com/");
  assert.equal(__test.staticUrl("/services"), "https://worksidesoftware.com/services/");
  assert.equal(__test.staticUrl("/articles/how-much-does-custom-software-development-cost-for-a-small-business"), "https://worksidesoftware.com/articles/how-much-does-custom-software-development-cost-for-a-small-business/");
  assert.equal(__test.staticUrl("/articles/small-business-ai-operations-automation"), "https://worksidesoftware.com/articles/small-business-ai-operations-automation/");
});

test("sitemap keeps public defaults, excludes unpublished and non-indexable overrides, and adds published projects", () => {
  const docs = [
    { data: () => ({ slug: "sageset", status: "draft" }) },
    { data: () => ({ slug: "route-logistics", status: "published", indexable: false }) },
    { data: () => ({ slug: "new-published-project", status: "published" }) },
    { data: () => ({ slug: "new-draft-project", status: "draft" }) },
  ];
  const slugs = __test.indexableSlugs(docs);
  assert.ok(slugs.has("anyryde"));
  assert.ok(slugs.has("merxus-ai"));
  assert.ok(!slugs.has("sageset"));
  assert.ok(!slugs.has("route-logistics"));
  assert.ok(slugs.has("new-published-project"));
  assert.ok(!slugs.has("new-draft-project"));
});
