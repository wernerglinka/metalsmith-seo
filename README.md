# metalsmith-seo

Inspired by metalsmith-sitemap, the plugin provides SEO optimization for Metalsmith with metadata generation, social media tags, and structured data including Open Graph tags, Twitter Cards, JSON-LD structured data, and sitemap generation.

[![npm version][npm-badge]][npm-url]
[![metalsmith: plugin][metalsmith-badge]][metalsmith-url]
[![license: MIT][license-badge]][license-url]
[![Test Coverage][coverage-badge]][coverage-url]
[![ESM][modules-badge]][npm-url]

> **Version 1.x** is ESM-only and requires Node.js 22+. The plugin API and output are unchanged from v0.8.x — only the packaging was modernized in 1.0.0. See the [migration guide](#migration-from-v0x-to-v10) below.

## Features

**Core SEO Optimization:**

- **HTML Head Optimization** - Meta tags, canonical URLs, robots directives
- **Open Graph Tags** - Social media sharing with Facebook, LinkedIn, etc.
- **Twitter Cards** - Rich Twitter previews with automatic card type detection
- **JSON-LD Structured Data** - One `@graph` per page holding WebSite, the page's own node (Article, Product, LocalBusiness or WebPage), BreadcrumbList and Organization
- **Sitemap Generation** - sitemap.xml with priority and changefreq calculated from the URL hierarchy, and lastmod taken from frontmatter
- **Robots.txt Management** - robots.txt generation and sitemap coordination
- **llms.txt Generation** - Opt-in markdown index (and optional plaintext dump) for large language model consumers, per the [llmstxt.org](https://llmstxt.org) proposal

**Automation:**

- **Content Analysis** - Auto-detects content type (article, product, page)
- **Metadata Derivation** - Single source feeds all formats (title → og:title, twitter:title, JSON-LD headline)
- **Fallback Chains** - Defaults from site.json, frontmatter, or content analysis
- **Site.json Integration** - Integration with existing Metalsmith site configuration

**Performance:**

- **Head-only Cheerio parsing** - Only the `<head>` section is fed to the HTML parser; the body (often the bulk of the document) is never parsed or serialized
- **Single-pass processing** - All meta tags, Open Graph, Twitter Cards, JSON-LD, and link tags are injected in one parse/serialize cycle per file
- **Batch processing** - Files are processed in configurable parallel batches

**Developer Experience:**

- **ESM-only** - Modern Node.js (>= 22) with native ESM
- **Minimal Configuration** - Works great with just a hostname
- **Comprehensive Testing** - High test coverage with real-world scenarios (see badge above)

## What this plugin won't do

Scope boundaries that come up often enough to be worth stating up front. Each is a deliberate design decision — see [docs/THEORY.md §5](docs/THEORY.md#5-deliberate-non-features) for the reasoning.

- **Score pages by content length.** Sitemap priority is derived from URL hierarchy, not word count. Long privacy policies don't outrank the homepage.
- **Ship any client-side JavaScript.** Output is static HTML. SEO that depends on runtime execution is invisible to crawlers that don't run JS.
- **Parse markdown.** HTML in, HTML out. Run `@metalsmith/markdown` (or similar) before this plugin.
- **Modify anything outside `<head>`.** No body-content rewriting, no mid-page schema injection, no image-tag manipulation.
- **Make network requests.** No og:image dimension fetching, no live sitemap validation. Builds are hermetic.

## Requirements

- Node.js >= 22
- Metalsmith >= 2.5.0
- ESM-only. CommonJS projects on Node 22.12 or newer can still load it, because Node can load ES modules from CommonJS there; the plugin is the `default` property of the loaded module.

## Installation

```bash
npm install metalsmith-seo
```

## Usage

### Quick Start

#### Minimal Setup

```javascript
import Metalsmith from 'metalsmith';
import seo from 'metalsmith-seo';

Metalsmith(import.meta.dirname)
  .use(
    seo({
      hostname: 'https://example.com',
    })
  )
  .build();
```

This simple configuration automatically generates:

- Complete HTML meta tags
- Open Graph tags for social sharing
- Twitter Card tags
- JSON-LD structured data
- sitemap.xml with calculated priority and changefreq values
- robots.txt (with sitemap reference)

#### With site.json Integration (Recommended)

Create `data/site.json`:

```json
{
  "name": "My Awesome Site",
  "title": "My Site - Welcome",
  "description": "The best site on the internet",
  "url": "https://example.com",
  "locale": "en_US",
  "twitter": "@mysite",
  "organization": {
    "name": "My Company",
    "logo": "https://example.com/logo.png"
  }
}
```

Then use the plugin:

```javascript
import Metalsmith from 'metalsmith';
import metadata from '@metalsmith/metadata';
import seo from 'metalsmith-seo';

Metalsmith(import.meta.dirname)
  .use(metadata({ site: 'data/site.json' }))
  .use(seo()) // Automatically uses site.json values!
  .build();
```

Or if your site metadata is nested differently:

```javascript
import Metalsmith from 'metalsmith';
import metadata from '@metalsmith/metadata';
import seo from 'metalsmith-seo';

// If metadata is at metadata().data.site instead of metadata().site
Metalsmith(import.meta.dirname)
  .use(
    metadata({
      data: {
        site: 'data/site.json',
      },
    })
  )
  .use(
    seo({
      metadataPath: 'data.site', // Tell plugin where to find site metadata
    })
  )
  .build();
```

### Frontmatter Integration

Add SEO data to any page. The plugin extracts metadata from multiple locations:

```yaml
---
title: 'My Blog Post'
date: 2024-01-15
seo:
  title: 'Advanced SEO Techniques - My Blog'
  description: 'Learn how to optimize your site for search engines'
  image: '/images/seo-guide.jpg'
  type: 'article'
---
```

#### Card Object Support

The plugin also extracts metadata from `card` objects (commonly used for blog post listings):

```yaml
---
layout: pages/sections.njk
draft: false

seo:
  title: 'Override Title for SEO' # Highest priority
  description: 'SEO-specific description'

card:
  title: 'Architecture Philosophy' # Used if not in seo object
  date: '2025-06-02'
  author:
    - Albert Einstein
    - Isaac Newton
  image: '/assets/images/sample9.jpg'
  excerpt: 'This starter embodies several key principles...'
---
```

**Metadata Extraction Priority:**

1. `seo` object (highest priority - explicit SEO overrides)
2. `card` object (for blog posts and content cards)
3. Root level properties
4. Configured defaults
5. Site-wide defaults (from site.json)
6. Auto-generated content

**Author Fallback Chain:**
When no author is specified in frontmatter, the plugin uses `siteOwner` from your site.json as a fallback, ensuring all content has proper attribution for SEO and social media.

**Result:** Comprehensive SEO markup automatically generated:

```html
<!-- Basic Meta -->
<title>Advanced SEO Techniques - My Blog</title>
<meta name="description" content="Learn how to optimize your site for search engines" />
<link rel="canonical" href="https://example.com/blog/advanced-seo" />

<!-- Open Graph -->
<meta property="og:title" content="Advanced SEO Techniques - My Blog" />
<meta property="og:type" content="article" />
<meta property="og:image" content="https://example.com/images/seo-guide.jpg" />

<!-- Twitter Cards -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="Advanced SEO Techniques - My Blog" />

<!-- JSON-LD Structured Data (abbreviated) -->
<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "name": "My Site", "url": "https://example.com" },
      {
        "@type": "Article",
        "headline": "Advanced SEO Techniques - My Blog",
        "url": "https://example.com/blog/advanced-seo",
        "image": { "@type": "ImageObject", "url": "https://example.com/images/seo-guide.jpg" },
        "datePublished": "2024-01-15T00:00:00.000Z",
        "author": { "@type": "Person", "name": "Site Author" }
      },
      { "@type": "BreadcrumbList", "itemListElement": ["..."] }
    ]
  }
</script>
```

The page above declares `type: 'article'` and has no author, so the author comes from `siteOwner`. The snippets in this README are shortened; the plugin also writes `robots`, `viewport`, `og:url`, `og:description`, image dimension and Twitter image tags.

### Site.json Configuration

The plugin integrates seamlessly with your existing `site.json` configuration:

#### Complete site.json Example

```json
{
  "name": "My Awesome Site",
  "title": "My Site - Home Page",
  "description": "The default description for all pages",
  "url": "https://example.com",
  "locale": "en_US",

  "defaultImage": "/images/default-og.jpg",
  "twitter": "@mysite",
  "facebookAppId": "123456789",
  "siteOwner": "Your Name",

  "organization": {
    "name": "My Company",
    "logo": "https://example.com/logo.png",
    "sameAs": [
      "https://twitter.com/mycompany",
      "https://facebook.com/mycompany",
      "https://linkedin.com/company/mycompany"
    ],
    "contactPoint": {
      "telephone": "+1-555-123-4567",
      "contactType": "customer service"
    }
  },

  "social": {
    "twitterCreator": "@author",
    "locale": "en_US"
  },

  "sitemap": {
    "omitIndex": true
  }
}
```

#### Site.json Property Mapping

| site.json Property | SEO Usage                | Example                     |
| ------------------ | ------------------------ | --------------------------- |
| `url`              | Hostname for all URLs    | `https://example.com`       |
| `name` / `title`   | Site name in Open Graph  | `og:site_name`              |
| `description`      | Default meta description | `<meta name="description">` |
| `defaultImage`     | Default social image     | `og:image`, `twitter:image` |
| `locale`           | Content language         | `og:locale`                 |
| `twitter`          | Twitter site handle      | `twitter:site`              |
| `facebookAppId`    | Facebook integration     | `fb:app_id`                 |
| `siteOwner`        | Default author fallback  | `<meta name="author">`      |
| `organization`     | Company info             | JSON-LD Organization schema |

#### Configuration Precedence

The plugin uses this priority order:

1. **Page frontmatter** - the `seo` object first, then `card`, then root-level properties
2. **Plugin options** - Override site defaults, including `hostname` over the site `url`
3. **site.json values** - Site-wide defaults
4. **Automatic fallbacks** - Auto-generated from content

The sitemap values `changefreq` and `priority` are the exception: while `sitemap.auto` is `true` (the default) they are calculated and neither options nor frontmatter change them. See [Manual Override Options](#manual-override-options).

### Plugin Options

#### Basic Configuration

```javascript
.use(seo({
  hostname: 'https://example.com',  // Required if not in site.json

  // Global defaults for all pages
  defaults: {
    title: 'My Site',
    description: 'Default page description',
    socialImage: '/images/default-og.jpg',
    siteOwner: 'Your Name',          // Author used when a page names none
    robots: 'index,follow'           // Robots directive used when a page sets none
  },

  // Social media configuration
  social: {
    siteName: 'My Site',
    twitterSite: '@mysite',
    twitterCreator: '@author',
    facebookAppId: '123456789',
    locale: 'en_US',
    viewport: 'width=device-width, initial-scale=1.0', // Default shown
    twitterDescriptionLength: 200,   // Default: 200 characters
    ogImageWidth: 1200,              // Default: 1200
    ogImageHeight: 630               // Default: 630
  },

  // JSON-LD structured data
  jsonLd: {
    organization: {
      name: 'My Company',
      logo: 'https://example.com/logo.png'
    }
  }
}))
```

#### Advanced Options

```javascript
.use(seo({
  hostname: 'https://example.com',

  // Customize where to find site metadata
  metadataPath: 'site',     // Default: 'site' (can be 'data.site' or any path)

  // Customize frontmatter property name
  seoProperty: 'seo',        // Default: 'seo'

  // Fallback property mappings (dotted paths like 'author.name' are supported)
  fallbacks: {
    title: 'title',            // Default: 'title'
    description: 'excerpt',    // Default: 'excerpt'
    image: 'featured_image',   // Default: 'featured_image'
    author: 'author',          // Default: 'author'
    publishDate: 'date',       // Default: 'date'
    modifiedDate: 'updated',   // Default: 'updated'
    keywords: 'tags'           // Default: 'tags'
  },

  // Sitemap configuration
  sitemap: {
    output: 'sitemap.xml',
    auto: false,             // Default: true (automatic calculation)
    changefreq: 'weekly',    // Only used when auto is false
    priority: 0.8,           // Only used when auto is false
    omitIndex: false
  },

  // Robots.txt configuration
  robots: {
    generateRobots: true,      // Generate robots.txt if none exists
    addSitemapReference: true, // Add sitemap reference to existing robots.txt
    disallowPaths: ['/admin/', '/private/'], // Paths to disallow
    userAgent: '*'             // User agent directive
  },

  // llms.txt configuration (opt-in)
  llms: {
    enabled: true,             // Opt in to llms.txt generation
    output: 'llms.txt',        // Index filename
    fullText: false,           // Also emit llms-full.txt (concatenated plaintext)
    fullTextOutput: 'llms-full.txt',
    title: 'My Site',          // Defaults to social.siteName
    description: 'Tagline.',   // Defaults to defaults.description
    details: undefined,        // Extra markdown block under the description
    pattern: '**/*.html',      // Which files to include
    privateProperty: 'private',// Frontmatter flag that excludes a file
    groups: {                  // Optional: named groups by glob pattern
      Writing: 'writing/**/*.html',
      Notes:   'studio-notes/**/*.html'
    },
    perLocale: false,          // Emit one file pair per locale
    locales: ['en', 'de'],     // Known locale path prefixes (fallback when
                               // frontmatter.locale isn't set by a plugin)
    defaultLocale: 'en',       // Locale written at the site root. Defaults to
                               // social.locale; '' keeps every locale prefixed
    sort: 'date-desc'          // 'date-desc' | 'date-asc' | 'alpha'
  },

  // Reading time calculation
  wordsPerMinute: 200,    // Default: 200 (reading speed for reading-time metadata)

  // Performance options
  batchSize: 10,          // Process files in batches
  enableSitemap: true,    // Generate sitemap.xml
  enableRobots: true,     // Generate/update robots.txt
  enableLlms: true        // Generate llms.txt (or set llms.enabled: true)
}))
```

### SEO Property Reference

#### Core SEO Properties (Frontmatter)

```yaml
seo:
  # Essential properties (covers 90% of SEO needs)
  title: 'Page-specific title'
  description: 'Page-specific description'
  image: '/images/page-image.jpg'

  # Content type (auto-detected if not specified)
  type: 'article' # article, product, page, local-business

  # URL and indexing
  canonicalURL: 'https://example.com/custom-url'
  robots: 'index,follow' # Default: "index,follow"
  noIndex: false # Exclude from search engines

  # Dates (auto-detected from frontmatter if available)
  publishDate: '2024-01-15'
  modifiedDate: '2024-01-20'

  # Author and content metadata
  author: 'John Doe'
  keywords: ['seo', 'metalsmith', 'optimization']
```

#### Content Type Detection

The plugin automatically detects content type:

- **Article**: Has `date` and `author` or `tags`
- **Product**: Has `price` or `sku` properties
- **Local Business**: Has `address` or `phone`
- **Page**: Default fallback

### Output Examples

#### Blog Article

**Input:**

```yaml
---
title: 'Ultimate SEO Guide'
date: 2024-01-15
author: 'Jane Smith'
tags: ['seo', 'marketing']
seo:
  description: 'Complete guide to SEO optimization'
  image: '/images/seo-guide.jpg'
---
```

**Generated SEO:**

```html
<title>Ultimate SEO Guide</title>
<meta name="description" content="Complete guide to SEO optimization" />
<meta name="keywords" content="seo, marketing" />
<meta name="author" content="Jane Smith" />
<meta property="og:type" content="article" />
<meta property="article:published_time" content="2024-01-15T00:00:00.000Z" />
<meta property="article:author" content="Jane Smith" />
<meta property="article:tag" content="seo" />
<meta property="article:tag" content="marketing" />
<meta property="article:reading_time" content="1" />

<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "name": "My Site", "url": "https://example.com" },
      {
        "@type": "Article",
        "headline": "Ultimate SEO Guide",
        "url": "https://example.com/blog/seo-guide",
        "description": "Complete guide to SEO optimization",
        "image": { "@type": "ImageObject", "url": "https://example.com/images/seo-guide.jpg" },
        "datePublished": "2024-01-15T00:00:00.000Z",
        "author": { "@type": "Person", "name": "Jane Smith" },
        "keywords": ["seo", "marketing"],
        "wordCount": 850,
        "timeRequired": "PT5M"
      },
      { "@type": "BreadcrumbList", "itemListElement": ["..."] }
    ]
  }
</script>
```

`article:reading_time` is the number of minutes, not a formatted string, so templates can localize it. When the site has an `organization`, the Article also gets a `publisher` and the graph an Organization node.

#### Product Page

**Input:**

```yaml
---
title: 'Amazing Widget'
price: '$99.99'
seo:
  description: 'The best widget money can buy'
  image: '/images/widget.jpg'
  type: 'product'
---
```

**Generated SEO:**

```html
<title>Amazing Widget</title>
<meta name="description" content="The best widget money can buy" />
<meta property="og:type" content="product" />

<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "name": "My Site", "url": "https://example.com" },
      {
        "@type": "Product",
        "name": "Amazing Widget",
        "description": "The best widget money can buy",
        "image": "https://example.com/images/widget.jpg"
      },
      { "@type": "BreadcrumbList", "itemListElement": ["..."] }
    ]
  }
</script>
```

A root-level `price` or `sku` is only used to detect the product type. The plugin does not parse price strings, so it writes no price meta tags and no `offers` node from them.

### Robots.txt Management

The plugin handles robots.txt files:

#### Automatic Generation

If no robots.txt exists, the plugin generates a basic one:

```txt
User-agent: *
Disallow:

Sitemap: https://example.com/sitemap.xml
```

#### Coordination with Existing Files

If robots.txt already exists, the plugin:

1. **Preserves existing content** - Never overwrites your custom directives
2. **Adds sitemap reference** - Automatically adds sitemap URL if missing
3. **Avoids duplicates** - Won't add multiple sitemap references

**Example - Before:**

```txt
User-agent: *
Disallow: /admin/
Disallow: /private/
```

**Example - After plugin processing:**

```txt
User-agent: *
Disallow: /admin/
Disallow: /private/

Sitemap: https://example.com/sitemap.xml
```

#### Custom Robots.txt Configuration

```javascript
.use(seo({
  hostname: 'https://example.com',
  robots: {
    generateRobots: true,      // Generate if missing (default: true)
    addSitemapReference: true, // Add sitemap to existing (default: true)
    disallowPaths: ['/admin/', '/api/'], // Paths to disallow
    userAgent: 'Googlebot'     // Specific user agent (default: '*')
  }
}))
```

**Generated output:**

```txt
User-agent: Googlebot
Disallow: /admin/
Disallow: /api/

Sitemap: https://example.com/sitemap.xml
```

#### Disabling Robots.txt Processing

```javascript
.use(seo({
  hostname: 'https://example.com',
  enableRobots: false  // Skip robots.txt processing entirely
}))
```

### llms.txt Generation

The plugin can emit [llms.txt](https://llmstxt.org) — a machine-readable index that
helps large language models discover and summarize your site — and an optional
`llms-full.txt` containing the concatenated plaintext of every included page.
Both files are **opt-in**: set `llms.enabled: true` (or `enableLlms: true`) to
turn them on.

#### Minimal usage

```javascript
.use(seo({
  hostname: 'https://example.com',
  llms: {
    enabled: true,
    title: 'My Site',
    description: 'Short tagline for LLM consumers.'
  }
}))
```

The output is spec-compliant markdown:

```txt
# My Site

> Short tagline for LLM consumers.

## writing

- [Post Title](https://example.com/writing/post.html): Page description.
- ...

## Pages

- [About](https://example.com/about.html): Page description.
```

When `title` or `description` are omitted, they default to the plugin's
resolved `social.siteName` and `defaults.description` (pulled from site
metadata).

#### Grouping

Pages are grouped in the output in this priority order:

1. `llms.groups` — an explicit map of `{ 'Group Name': 'glob/pattern' }`.
   The first pattern a file matches wins.
2. The first entry of `frontmatter.collection` (as set by
   `metalsmith-collections`).
3. The top-level directory of the file path. Files at the site root go into
   a group named `Pages`.

```javascript
llms: {
  enabled: true,
  groups: {
    Writing: 'writing/**/*.html',
    Art:     'art/**/*.html'
  }
}
```

#### Full-text dump

```javascript
llms: { enabled: true, fullText: true }
```

Emits `/llms-full.txt` alongside `/llms.txt`. Each page is rendered as a
`###` heading, its URL, and the plaintext body (HTML stripped). Good when
you want to hand an LLM the entire site in one file.

#### Multilingual sites

For sites built with `metalsmith-multilingual` (or any plugin that sets
`frontmatter.locale`), set `perLocale: true` to emit one file pair per
locale. The default locale is written at the site root and every other
locale under its own path:

```javascript
llms: { enabled: true, perLocale: true }
// → /llms.txt (default locale), /de_DE/llms.txt, ...
```

The default locale is `llms.defaultLocale`, which falls back to the
resolved `social.locale` (`en_US` unless configured). Short and full forms
match, so `en` and `en_US` are the same locale here. Set
`defaultLocale: ''` to keep every locale under its own prefix and write no
root file.

If no plugin sets `locale`, provide a `locales` array and the processor
will detect locale from the leading path segment:

```javascript
llms: { enabled: true, perLocale: true, locales: ['en', 'de'] }
// 'de/texte/post.html' → goes into the 'de' bucket
```

#### Excluding pages

Pages with a truthy `private` frontmatter value are excluded (the default;
override with `llms.privateProperty`). Use `llms.pattern` to restrict
which files are considered at all (default: `**/*.html`).

#### Disabling

The feature is off by default. To force-disable even when config is
present, set `enableLlms: false`.

### Sitemap Generation

#### Sitemap Configuration Options

All sitemap options are configured under the `sitemap` property:

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `output` | string | `'sitemap.xml'` | Filename for the generated sitemap |
| `pattern` | string | `'**/*.html'` | Glob pattern to match files for inclusion |
| `auto` | boolean | `true` | Calculate priority and changefreq. While this is `true`, the `changefreq` and `priority` options and the matching frontmatter values are ignored |
| `changefreq` | string | - | Default change frequency (`always`, `hourly`, `daily`, `weekly`, `monthly`, `yearly`, `never`). Requires `auto: false` |
| `priority` | number | - | Default priority (0.0 to 1.0). Requires `auto: false` |
| `lastmod` | Date\|string | - | Default last modified date for all files |
| `omitIndex` | boolean | `false` | Remove `/index.html` from URLs (e.g., `about/index.html` → `about/`) |
| `urlProperty` | string | `'canonical'` | Frontmatter property name to read canonical URL overrides |
| `modifiedProperty` | string | `'lastmod'` | Frontmatter property name to read last modified dates |
| `privateProperty` | string | `'private'` | Frontmatter property to exclude files (if `true`, file is excluded) |
| `priorityProperty` | string | `'priority'` | Frontmatter property name to read priority values. Requires `auto: false` |
| `links` | string | - | Property name for alternate language links (hreflang) |

**URL Transformation Examples:**

```javascript
// Example 1: Default behavior (no transformation)
// File: about/index.html → URL: https://example.com/about/index.html
.use(seo({ hostname: 'https://example.com' }))

// Example 2: Clean URLs with omitIndex (recommended for permalink-style URLs)
// File: about/index.html → URL: https://example.com/about/
.use(seo({
  hostname: 'https://example.com',
  sitemap: { omitIndex: true }
}))

// Example 3: Permalink-style URLs (for use with metalsmith-permalinks)
// File: blog/my-post/index.html → URL: https://example.com/blog/my-post/
.use(seo({
  hostname: 'https://example.com',
  sitemap: { omitIndex: true }
}))
```

**Excluding Files from Sitemap:**

```yaml
---
title: 'Draft Page'
private: true  # This page won't appear in sitemap
---
```

Or use a custom property name:

```javascript
.use(seo({
  hostname: 'https://example.com',
  sitemap: {
    privateProperty: 'draft'  // Exclude files with draft: true
  }
}))
```

#### Automatic Calculation (Default)

By default, the plugin calculates priority and changefreq for every sitemap entry. In this mode the `changefreq` and `priority` options and any frontmatter values for them are ignored:

```javascript
.use(seo('https://example.com'))  // Auto-calculation enabled by default
```

**What gets auto-calculated:**

- **Priority** (0.1-1.0) is derived from URL hierarchy only — content
  length and content type are deliberately not used:
  - `index.html` (the homepage) → `1.0`
  - Root-level pages → `0.8`
  - One level deep → `0.6`
  - Two levels deep → `0.4`
  - Deeper pages → `0.3`
  - Any non-root `index.html` (a section landing page) gets `+0.2`

- **Change Frequency** is derived from URL pattern plus the page's
  `lastmod`:
  - `index.html` (homepage) → `weekly`
  - Other `index.html` pages (section landings) → `monthly`
  - Pages modified in the last 30 days → `monthly`
  - Pages modified in the last 365 days → `yearly`
  - Default → `yearly`

- **Last Modified** uses the frontmatter `lastmod` property (or whichever
  property `modifiedProperty` is set to), then the global `lastmod`
  option as a fallback. It is never read from the file system. Dates are
  normalized to midnight UTC, and a string that does not parse as a date
  is left out, so that entry has no `<lastmod>`.

**Example auto-generated sitemap:**

```xml
<url>
  <loc>https://example.com/index.html</loc>
  <lastmod>2024-01-15T00:00:00.000Z</lastmod>
  <changefreq>weekly</changefreq>
  <priority>1.0</priority>
</url>
<url>
  <loc>https://example.com/blog/seo-guide/index.html</loc>
  <lastmod>2024-01-10T00:00:00.000Z</lastmod>
  <changefreq>monthly</changefreq>
  <priority>0.6</priority>
</url>
```

#### Manual Override Options

Disable auto-calculation for minimal sitemaps:

```javascript
.use(seo({
  hostname: 'https://example.com',
  sitemap: {
    auto: false  // Disable auto-calculation (minimal sitemap)
  }
}))
```

Set global defaults (auto-calculation disabled):

```javascript
.use(seo({
  hostname: 'https://example.com',
  sitemap: {
    auto: false,
    changefreq: 'weekly',
    priority: 0.8
  }
}))
```

Per-page values are root-level frontmatter properties, not part of the `seo` object. `priority` and `changefreq` are read only when `auto` is `false`; `lastmod` is read in both modes:

```yaml
---
title: 'Important Page'
priority: 1.0 # Used when sitemap.auto is false
changefreq: 'daily' # Used when sitemap.auto is false
lastmod: '2024-01-15' # Always used
---
```

The property names for priority and lastmod can be changed with `priorityProperty` and `modifiedProperty`.

#### What auto-calculation gives you

With `auto: true` there is nothing to configure or maintain: priorities follow the URL hierarchy and change frequencies follow the URL pattern and each page's `lastmod`, and both adjust as pages are added. The cost is that individual pages cannot be overridden. A site that needs per-page values has to set `auto: false` and supply all of them.

## Migration from v0.x to v1.0

Version 1.0.0 modernizes the toolchain. No plugin API or behavior changed — only the packaging.

### Breaking Changes

1. **ESM only.** The CommonJS build is gone. Use `import seo from 'metalsmith-seo'` from an ESM project. CommonJS projects on Node 22.12 or newer can still load it, because [Node can load ES modules from CommonJS](https://nodejs.org/api/modules.html#loading-ecmascript-modules-using-require) there; the plugin is the `default` property of the loaded module.
2. **Node.js 22+ required.** Earlier versions are unsupported.

No API changes. Plugin options, extraction logic, and generated output are identical to v0.8.x.

## Migration from metalsmith-sitemap

This plugin includes all metalsmith-sitemap functionality. Set `auto: false` to keep your own `changefreq` and `priority` values; with the default `auto: true` they are calculated and yours are ignored:

**Before:**

```javascript
.use(sitemap({
  hostname: 'https://example.com',
  changefreq: 'weekly',
  priority: 0.8
}))
```

**After:**

```javascript
.use(seo({
  hostname: 'https://example.com',
  sitemap: {
    auto: false,
    changefreq: 'weekly',
    priority: 0.8
  }
  // Now you also get SEO optimization!
}))
```

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Test Coverage

Tests run on Node's native test runner against `src/` with real Metalsmith instances. The coverage badge at the top is updated by CI on every push to `main`. Run `npm run coverage` for the current figures.

## Contributing

Contributions are welcome. Open an issue first for anything beyond a small fix, and run `npm run lint:check` and `npm test` before sending a pull request.

## Attribution

The sitemap functionality in this plugin was inspired by and adapted from:

- [metalsmith-sitemap](https://github.com/ExtraHop/metalsmith-sitemap) by ExtraHop (MIT License)

## Related

- [@metalsmith/metadata](https://github.com/metalsmith/metadata) - For loading site.json
- [metalsmith](https://github.com/metalsmith/metalsmith) - The static site generator

---

[npm-badge]: https://img.shields.io/npm/v/metalsmith-seo.svg
[npm-url]: https://www.npmjs.com/package/metalsmith-seo
[metalsmith-badge]: https://img.shields.io/badge/metalsmith-plugin-green.svg?longCache=true
[metalsmith-url]: https://metalsmith.io
[license-badge]: https://img.shields.io/github/license/wernerglinka/metalsmith-seo
[license-url]: LICENSE
[coverage-badge]: https://img.shields.io/badge/test%20coverage-96%25-brightgreen
[coverage-url]: #test-coverage
[modules-badge]: https://img.shields.io/badge/module-ESM-blue
