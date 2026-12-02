import assert from 'node:assert/strict';
import { describe, it, beforeEach } from 'node:test';
import equal from 'assert-dir-equal';
import Metalsmith from 'metalsmith';
import seo from '../src/index.js';

describe('metalsmith-seo', () => {
  // Set timeout for the entire test suite

  // These tests verify the comprehensive SEO plugin functionality
  beforeEach(() => {
    // Set test environment to suppress console logs
    process.env.NODE_ENV = 'test';
    // Reset cache before each test to ensure clean state
  });
  it('should generate sitemap.xml and optimize HTML for SEO', (_t, done) => {
    Metalsmith('test/fixtures/html')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/html/expected', 'test/fixtures/html/build');
        done();
      });
  });

  it('should prefer the hostname plugin option over site metadata url', async () => {
    const files = await Metalsmith('test/fixtures/hostname')
      .metadata({ site: { url: 'https://from-site-json.example' } })
      .use(seo({ hostname: 'https://from-options.example', auto: false }))
      .process();

    const sitemap = files['sitemap.xml'].contents.toString();
    assert.ok(sitemap.includes('<loc>https://from-options.example/'), 'plugin option should win');
    assert.ok(!sitemap.includes('from-site-json.example'), 'site metadata url should not be used');
  });

  it('should fall back to the site metadata url when no hostname option is given', async () => {
    const files = await Metalsmith('test/fixtures/hostname')
      .metadata({ site: { url: 'https://from-site-json.example' } })
      .use(seo({ auto: false }))
      .process();

    assert.ok(files['sitemap.xml'].contents.toString().includes('<loc>https://from-site-json.example/'));
  });

  it('should leave lastmod out of the sitemap when a frontmatter date string cannot be parsed', async () => {
    const files = {
      'good.html': { contents: Buffer.from('<html><head></head><body></body></html>'), lastmod: '2024-01-15' },
      'bad.html': { contents: Buffer.from('<html><head></head><body></body></html>'), lastmod: 'last tuesday-ish' }
    };
    const ms = Metalsmith('test/fixtures/hostname');
    await new Promise((resolve, reject) => {
      seo({ hostname: 'https://example.com', auto: false })(files, ms, (err) => (err ? reject(err) : resolve()));
    });

    const sitemap = files['sitemap.xml'].contents.toString();
    assert.ok(sitemap.includes('<lastmod>2024-01-15T00:00:00.000Z</lastmod>'), 'valid date should be emitted');
    assert.ok(!sitemap.includes('last tuesday-ish'), 'unparsable date should not reach the sitemap');
    assert.strictEqual(sitemap.match(/<lastmod>/g).length, 1);
  });

  it('should emit one article:tag per keyword and replace a tag the page already had', async () => {
    const files = {
      'post/index.html': {
        contents: Buffer.from(
          '<html><head><meta property="article:tag" content="stale"><meta name="description" content="old"></head><body><p>Text</p></body></html>'
        ),
        title: 'Post',
        date: new Date('2024-01-15'),
        tags: ['seo', 'marketing', 'metalsmith'],
        seo: { type: 'article', description: 'New description' }
      }
    };
    const ms = Metalsmith('test/fixtures/hostname');
    await new Promise((resolve, reject) => {
      seo({ hostname: 'https://example.com' })(files, ms, (err) => (err ? reject(err) : resolve()));
    });

    const html = files['post/index.html'].contents.toString();
    const ogTags = [...html.matchAll(/<meta property="article:tag" content="([^"]+)">/g)].map((match) => match[1]);
    assert.deepStrictEqual(ogTags, ['seo', 'marketing', 'metalsmith']);
    assert.strictEqual(html.match(/<meta name="description"/g).length, 1, 'single-valued tags stay single');
    assert.ok(html.includes('<meta name="description" content="New description">'));
  });

  it('should accept a string as the hostname', (_t, done) => {
    Metalsmith('test/fixtures/hostname')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/hostname/expected', 'test/fixtures/hostname/build');
        done();
      });
  });

  it('should accept defaults for changefreq and priority', (_t, done) => {
    Metalsmith('test/fixtures/defaults')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          changefreq: 'never',
          priority: 0.1,
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/defaults/expected', 'test/fixtures/defaults/build');
        done();
      });
  });

  it('should allow settings to be overridden from the frontmatter', (_t, done) => {
    Metalsmith('test/fixtures/frontmatter')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          changefreq: 'never',
          priority: 0.1,
          lastmod: new Date(),
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/frontmatter/expected', 'test/fixtures/frontmatter/build');
        done();
      });
  });

  it("should allow the sitemap's location to be changed", (_t, done) => {
    Metalsmith('test/fixtures/output')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          output: 'mapsite.xml',
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/output/expected', 'test/fixtures/output/build');
        done();
      });
  });

  it('should accept a pattern', (_t, done) => {
    Metalsmith('test/fixtures/pattern')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          pattern: ['**/*.html', '**/*.hbs'],
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/pattern/expected', 'test/fixtures/pattern/build');
        done();
      });
  });

  it('should allow a canonical url to be set', (_t, done) => {
    Metalsmith('test/fixtures/canonical')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/canonical/expected', 'test/fixtures/canonical/build');
        done();
      });
  });

  it('should allow lastmod to be set', (_t, done) => {
    Metalsmith('test/fixtures/lastmod')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          lastmod: new Date('1995-12-17T12:24:00'),
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/lastmod/expected', 'test/fixtures/lastmod/build');
        done();
      });
  });

  it('should allow a canonical url, lastmod and priority to be set from custom property', (_t, done) => {
    Metalsmith('test/fixtures/custom-frontmatter')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com',
          modifiedProperty: 'lastModified',
          urlProperty: 'seo.canonical',
          priorityProperty: 'order',
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/custom-frontmatter/expected', 'test/fixtures/custom-frontmatter/build');
        done();
      });
  });

  it('should be able to omit index.html', (_t, done) => {
    Metalsmith('test/fixtures/omitIndex')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          omitIndex: true,
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/omitIndex/expected', 'test/fixtures/omitIndex/build');
        done();
      });
  });

  it('should ignore files marked as private', (_t, done) => {
    Metalsmith('test/fixtures/private')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/private/expected', 'test/fixtures/private/build');
        done();
      });
  });

  it('should handle files with links', (_t, done) => {
    Metalsmith('test/fixtures/links')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          links: 'links',
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/links/expected', 'test/fixtures/links/build');
        done();
      });
  });

  it('should replace win32 backslash by slash', (_t, done) => {
    Metalsmith('test/fixtures/win32-backslash')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/',
          auto: false
        })
      )
      .build((err) => {
        if (err) {
          return done(err);
        }
        equal('test/fixtures/win32-backslash/expected', 'test/fixtures/win32-backslash/build');
        done();
      });
  });

  it('should enable auto mode by default and generate priority/changefreq/lastmod', (_t, done) => {
    Metalsmith('test/fixtures/hostname')
      .destination('build')
      .use(
        seo({
          hostname: 'http://www.website.com/'
          // No auto: false - testing default behavior
        })
      )
      .build((err, files) => {
        if (err) {
          return done(err);
        }

        // Verify sitemap.xml exists and contains auto-generated content
        const sitemapExists = files['sitemap.xml'] !== undefined;
        if (!sitemapExists) {
          return done(new Error('sitemap.xml was not generated'));
        }

        const sitemapContent = files['sitemap.xml'].contents.toString();

        // Check that auto-generated elements are present
        const hasPriority = sitemapContent.includes('<priority>');
        const hasChangefreq = sitemapContent.includes('<changefreq>');

        if (!hasPriority) {
          return done(new Error('Auto-generated priority missing from sitemap'));
        }
        if (!hasChangefreq) {
          return done(new Error('Auto-generated changefreq missing from sitemap'));
        }
        // lastmod is optional and depends on file modification dates

        done();
      });
  });
});
