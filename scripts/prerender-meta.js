// Post-build: writes a per-route index.html with route-specific head tags and crawler-visible
// body copy, so crawlers that skip JavaScript see real content. React replaces the copy on mount.
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const buildDir = path.join(root, "build");
const origin = "https://worksidesoftware.com";

const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const seoSrc = read("src/components/Seo.jsx");
const pagesSrc = seoSrc.match(/const pages = (\{[\s\S]*?\n\});/)[1];
const projects = new Function(read("src/components/portfolioData.js").replace("export const projects =", "return"))();
const pages = new Function(`return ${pagesSrc}`)();

const routes = { ...pages };
projects.forEach((p) => {
  routes[`/work/${p.slug}`] = [
    p.caseStudy?.seoTitle || `${p.name} | Workside Software`,
    p.caseStudy?.seoDescription || `${p.description} Explore this Workside Software ${p.type.toLowerCase()}.`,
  ];
});

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
const caseStudyMarkup = (p) => {
  if (!p.caseStudy) return "";
  const section = (number, title, content) => `<section><span>${number}</span><h2>${title}</h2>${content}</section>`;
  return `<div class="static-case-study">${section("01", "The business problem", `<p>${esc(p.caseStudy.problem)}</p>`)}${section("02", "The solution", `<p>${esc(p.caseStudy.solution)}</p>`)}${section("03", "Key features", list(p.caseStudy.features || []))}${section("04", "Technical capabilities demonstrated", list(p.caseStudy.technical || []))}${section("05", "Project status", `<p>${esc(p.statusNote || p.type)}</p>`)}</div>`;
};

const services = [
  ["Custom Software Development", "Bespoke web applications and business software designed around your processes, with considered interfaces and dependable back-end systems.", ["Customer and operations portals", "Workflow and case management", "Integrations with your existing tools"]],
  ["iOS and Android Mobile Apps", "Mobile products for customers and teams, from early product definition through store release and ongoing updates.", ["Native and cross-platform apps", "Mobile-first product design", "App Store and Google Play delivery"]],
  ["AI and Business Automation", "Applied AI and automation for customer communications, internal workflows, and repetitive business tasks.", ["AI assistants and call handling", "Workflow automation", "Human review and escalation paths"]],
  ["Business Intelligence and Analytics", "Clearer views of the information your business already has, organized to support day-to-day decisions.", ["Operational dashboards", "Data pipelines and reporting", "Decision support tools"]],
  ["SaaS Product Development", "A practical path from product idea to a deployable software service, including the systems behind it.", ["Product discovery and architecture", "Account and subscription workflows", "Production deployment"]],
  ["SEO and Digital Growth", "A developing offering that connects a sound website foundation with search visibility and useful measurement.", ["Technical SEO foundations", "Content and page structure", "Analytics setup"]],
];

const nav = `<nav aria-label="Workside Software"><a href="/">Workside Software</a> <a href="/services">Services</a> <a href="/work">Work</a> <a href="/about">About</a> <a href="/contact">Contact</a></nav>`;
const footer = `<footer><p>Workside Software LLC</p><a href="/privacy">Privacy</a> <a href="/terms">Terms</a> <a href="/support">Support</a></footer>`;

// [text that must still exist in the matching component, body html]
const bodies = {
  "/": ["Software built around the way your business works.", `<h1>Software built around the way your business works.</h1><p>We develop custom web applications, mobile apps, AI-powered tools, and intelligent business platforms for companies ready to do more with technology.</p><p><a href="/contact">Discuss your project</a> <a href="/work">Explore our work</a></p><h2>What we build</h2>${list(["Web applications: purpose-built platforms that bring your workflows, data, and people together.", "Mobile apps: iOS and Android experiences designed for the way customers and teams actually work.", "AI and automation: practical AI tools and automations that reduce manual steps and improve response."])}<h2>Selected work</h2>${list(projects.map((p) => `${p.name}: ${p.description}`))}<p><a href="/services">See all services</a></p>`],
  "/services": ["Custom software", `<h1>Custom software development services</h1><p>Workside Software is a software development company based in Bakersfield, California. We design and build custom and bespoke software for businesses, from web and mobile applications to AI automation, SaaS products, analytics, and integrations.</p>${services.map(([t, d, items]) => `<section><h2>${esc(t)}</h2><p>${esc(d)}</p>${list(items)}</section>`).join("")}<section><h2>Capabilities shown in our portfolio</h2><p>These case studies describe software products Workside built at different stages. They demonstrate specific development capabilities and are not presented as commissioned client projects.</p><ul><li><a href="/work/merxus-ai">Merxus AI</a>: live AI communications product for inbound calls and configured follow-up.</li><li><a href="/work/radiusiq">RadiusIQ</a>: development-stage restaurant intelligence product for supported public-source monitoring.</li><li><a href="/work/sageset">SageSet</a>: published iPhone fitness app for editable workout planning and progress tracking.</li><li><a href="/work/route-logistics">Route Logistics</a>: production web dispatch and field-service software with owner, manager, and technician workflows.</li></ul></section><p>Planning a project? <a href="/articles/how-much-does-custom-software-development-cost-for-a-small-business">Read the custom software cost guide</a>. For practical AI use cases, see <a href="/articles/small-business-ai-operations-automation">our small-business AI automation guide</a>.</p><p><a href="/contact">Tell us what needs to work better</a></p>`],
  "/work": ["Software for the", `<h1>Our work: software products and client projects</h1><p>Products we are building, apps we have published, and software made with clients across different industries.</p>${projects.map((p) => `<section><h2><a href="/work/${p.slug}">${esc(p.name)}</a></h2><p>${esc(p.type)} · ${esc(p.category)}</p><p>${esc(p.description)}</p></section>`).join("")}`],
  "/about": ["Thoughtful software.", `<h1>About Workside Software</h1><p>We are a software development company building custom applications and products for businesses with problems worth solving.</p><h2>Practical engineering, from idea to production</h2><p>Our work spans web applications, mobile apps, AI-powered communications, analytics, and specialized business software. Some projects are our own products; others are developed with clients.</p><p>We take on the product details as well as the engineering: understanding the problem, shaping a useful experience, connecting the right systems, and preparing software for production.</p><p><a href="/work">Explore our work</a></p>`],
  "/contact": ["Tell us what", `<h1>Discuss your project</h1><p>Share a little about the challenge, the idea, or the process you would like to improve. Project types: custom web application, iOS or Android app, AI or business automation, business intelligence and analytics, SaaS product, SEO and digital growth.</p><p>Email: <a href="mailto:contact@worksidesoftware.com">contact@worksidesoftware.com</a></p>`],
};
const costArticleRoute = "/articles/how-much-does-custom-software-development-cost-for-a-small-business";
const costArticleSource = read("public/articles/how-much-does-custom-software-development-cost-for-a-small-business/index.html");
const costArticleBody = costArticleSource.match(/<main>([\s\S]*?)<\/main>/i)?.[1];
if (!costArticleBody) throw new Error("Custom software cost article is missing its static body");
bodies[costArticleRoute] = [null, `<article class="article-body">${costArticleBody}</article>`];
const aiOperationsRoute = "/articles/small-business-ai-operations-automation";
const aiOperationsSource = read("public/articles/small-business-ai-operations-automation/index.html");
const aiOperationsBody = aiOperationsSource.match(/<main>([\s\S]*?)<\/main>/i)?.[1];
if (!aiOperationsBody) throw new Error("AI operations article is missing its static body");
bodies[aiOperationsRoute] = [null, `<article class="article-body">${aiOperationsBody}</article>`];
projects.forEach((p) => {
  const visual = p.imageUrl ? `<figure><img src="${esc(p.imageUrl)}" alt="${esc(p.imageAlt || `${p.name} project image`)}" loading="lazy">${p.imageCaption ? `<figcaption>${esc(p.imageCaption)}</figcaption>` : ""}</figure>` : "";
  const publicLink = p.link ? `<p><a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${esc(p.linkLabel || "Visit project")}</a></p>` : "";
  bodies[`/work/${p.slug}`] = [null, `<article><h1>${esc(p.name)}</h1><p>${esc(p.type)} · ${esc(p.category)}</p><p>${esc(p.description)}</p><p>${esc(p.detail)}</p>${visual}${publicLink}${caseStudyMarkup(p)}<p><a href="/contact">Discuss Your Project</a> · <a href="/work">All work</a></p></article>`];
});
["/privacy", "/terms", "/support"].forEach((r) => {
  bodies[r] = [null, `<h1>${esc(routes[r][0].replace(/ \| Workside Software$/, ""))}</h1><p>${esc(routes[r][1])}</p>`];
});

// Fail the build if the static copy drifts from the components it mirrors.
const components = { "/": "WorksidePanel", "/services": "Services", "/work": "Portfolio", "/about": "About", "/contact": "ContactWorkside" };
Object.entries(components).forEach(([route, file]) => {
  const marker = bodies[route][0];
  if (!read(`src/components/${file}.jsx`).includes(marker)) throw new Error(`Static copy for ${route} is out of date with ${file}.jsx ("${marker}" not found)`);
});

const organization = { "@context": "https://schema.org", "@type": "Organization", "@id": `${origin}/#organization`, name: "Workside Software LLC", url: origin, email: "contact@worksidesoftware.com", address: { "@type": "PostalAddress", addressLocality: "Bakersfield", addressRegion: "CA", addressCountry: "US" } };
const serviceSchemas = services.map(([name]) => ({ "@context": "https://schema.org", "@type": "Service", name, provider: { "@id": `${origin}/#organization` }, areaServed: "United States" }));
const costArticleSchema = {
  "@context": "https://schema.org", "@type": "Article",
  headline: "How Much Does Custom Software Development Cost for a Small Business?",
  description: "Learn how custom or bespoke software development costs vary for small businesses, including websites, applications, integrations, mobile apps, maintenance and build-versus-buy choices.",
  mainEntityOfPage: `${origin}${costArticleRoute}`, datePublished: "2026-11-20", dateModified: "2026-12-02",
  author: { "@id": `${origin}/#organization` }, publisher: { "@id": `${origin}/#organization` },
};
const aiOperationsSchema = {
  "@context": "https://schema.org", "@type": "Article",
  headline: "How Small Businesses Can Use AI to Automate Everyday Operations",
  description: "Practical ways small businesses can use AI and automation for customer inquiries, monitoring, and repetitive operations, with human oversight.",
  mainEntityOfPage: `${origin}${aiOperationsRoute}`, datePublished: "2026-11-29", dateModified: "2026-11-29",
  author: { "@id": `${origin}/#organization` }, publisher: { "@id": `${origin}/#organization` },
};
const schemaFor = (route) => JSON.stringify([organization, ...(route === "/services" ? serviceSchemas : []), ...(route === costArticleRoute ? [costArticleSchema] : []), ...(route === aiOperationsRoute ? [aiOperationsSchema] : [])]).replace(/</g, "\\u003c");

const template = fs.readFileSync(path.join(buildDir, "index.html"), "utf8");
const staticRoutes = Object.keys(bodies);
const guard = `<script>(function(){var p=location.pathname.replace(/\\/+$/,"")||"/";var portfolio=p.indexOf("/work/")===0&&p.slice(6).indexOf("/")<0;if(!portfolio&&${JSON.stringify(staticRoutes)}.indexOf(p)<0){var r=document.getElementById("root");if(r)r.innerHTML=""}})()</script>`;

Object.entries(routes).forEach(([route, [title, description]]) => {
  const isPortfolioRoute = route.startsWith("/work/");
  const url = route === "/" ? `${origin}/` : `${origin}${route}${isPortfolioRoute ? "" : "/"}`;
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(description)}"`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(title)}"`)
    .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${esc(description)}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta name="twitter:title" content=")[^"]*"/, `$1${esc(title)}"`)
    .replace(/(<meta name="twitter:description" content=")[^"]*"/, `$1${esc(description)}"`)
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url}"`);
  if (bodies[route]) {
    html = html
      .replace("</head>", `<script type="application/ld+json" data-workside-schema="true">${schemaFor(route)}</script></head>`)
      .replace('<div id="root"></div>', `<div id="root"><div data-static-seo>${nav}<main>${bodies[route][1]}</main>${footer}</div></div>${guard}`);
  }
  const file = route === "/" ? path.join(buildDir, "index.html") : path.join(buildDir, route, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
});

console.log(`Prerendered ${Object.keys(routes).length} routes (${staticRoutes.length} with crawler-visible copy)`);
