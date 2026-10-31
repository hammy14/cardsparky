/**
 * SEO & Content Marketing Service
 * Task 1319: SEO optimization, meta tags, structured data
 */

class SEOService {
  constructor() {
    this.metaTags = new Map();
    this.structuredData = [];
    this.sitemapEntries = [];
  }

  /**
   * Generate meta tags for a page
   */
  generateMetaTags(pageData) {
    const {
      title,
      description,
      keywords,
      canonical,
      ogImage,
      ogType = 'website',
      twitterCard = 'summary_large_image',
      author,
      robots = 'index, follow'
    } = pageData;

    const metaTags = {
      title: title || 'CardSparky - Trading Card Marketplace',
      description: description || 'Buy and sell trading cards with AI-powered pricing and valuation',
      keywords: keywords || 'trading cards, card valuation, marketplace',
      canonical: canonical || window.location.href,
      ogImage: ogImage || '/images/og-image.png',
      ogType,
      twitterCard,
      author: author || 'CardSparky',
      robots
    };

    this.metaTags.set(pageData.path || 'default', metaTags);
    this._applyMetaTags(metaTags);
    return metaTags;
  }

  /**
   * Apply meta tags to document head
   */
  _applyMetaTags(metaTags) {
    // Title
    document.title = metaTags.title;

    // Meta tags
    const metaTagsToApply = [
      { name: 'description', content: metaTags.description },
      { name: 'keywords', content: metaTags.keywords },
      { name: 'author', content: metaTags.author },
      { name: 'robots', content: metaTags.robots },
      { property: 'og:title', content: metaTags.title },
      { property: 'og:description', content: metaTags.description },
      { property: 'og:image', content: metaTags.ogImage },
      { property: 'og:type', content: metaTags.ogType },
      { property: 'twitter:card', content: metaTags.twitterCard },
      { property: 'twitter:title', content: metaTags.title },
      { property: 'twitter:description', content: metaTags.description },
      { property: 'twitter:image', content: metaTags.ogImage }
    ];

    metaTagsToApply.forEach(tag => {
      let element = document.querySelector(`meta[${tag.name ? 'name' : 'property'}="${tag.name || tag.property}"]`);
      if (!element) {
        element = document.createElement('meta');
        if (tag.name) element.setAttribute('name', tag.name);
        if (tag.property) element.setAttribute('property', tag.property);
        document.head.appendChild(element);
      }
      element.setAttribute('content', tag.content);
    });

    // Canonical link
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = metaTags.canonical;
  }

  /**
   * Generate structured data (JSON-LD)
   */
  generateStructuredData(type, data) {
    const structuredDataTypes = {
      product: this._generateProductSchema,
      organization: this._generateOrganizationSchema,
      breadcrumb: this._generateBreadcrumbSchema,
      faq: this._generateFAQSchema,
      review: this._generateReviewSchema
    };

    const generator = structuredDataTypes[type];
    if (!generator) {
      throw new Error(`Unknown structured data type: ${type}`);
    }

    const schema = generator.call(this, data);
    this.structuredData.push(schema);
    this._applyStructuredData(schema);
    return schema;
  }

  /**
   * Generate product schema
   */
  _generateProductSchema(data) {
    return {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      name: data.name,
      description: data.description,
      image: data.image,
      brand: {
        '@type': 'Brand',
        name: 'CardSparky'
      },
      offers: {
        '@type': 'Offer',
        url: data.url,
        priceCurrency: data.currency || 'USD',
        price: data.price,
        availability: data.availability || 'https://schema.org/InStock',
        seller: {
          '@type': 'Organization',
          name: data.seller || 'CardSparky'
        }
      },
      aggregateRating: data.rating ? {
        '@type': 'AggregateRating',
        ratingValue: data.rating.value,
        reviewCount: data.rating.count
      } : undefined
    };
  }

  /**
   * Generate organization schema
   */
  _generateOrganizationSchema(data) {
    return {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: data.name || 'CardSparky',
      url: data.url || 'https://cardsparky.com',
      logo: data.logo || '/images/logo.png',
      description: data.description || 'Trading card marketplace with AI-powered pricing',
      sameAs: data.socialProfiles || [],
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'Customer Service',
        email: data.email || 'support@cardsparky.com'
      }
    };
  }

  /**
   * Generate breadcrumb schema
   */
  _generateBreadcrumbSchema(data) {
    const itemListElement = data.breadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.url
    }));

    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement
    };
  }

  /**
   * Generate FAQ schema
   */
  _generateFAQSchema(data) {
    const mainEntity = data.faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer
      }
    }));

    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity
    };
  }

  /**
   * Generate review schema
   */
  _generateReviewSchema(data) {
    return {
      '@context': 'https://schema.org/',
      '@type': 'Review',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: data.rating,
        bestRating: '5',
        worstRating: '1'
      },
      author: {
        '@type': 'Person',
        name: data.author
      },
      reviewBody: data.reviewText,
      datePublished: data.datePublished || new Date().toISOString()
    };
  }

  /**
   * Apply structured data to document
   */
  _applyStructuredData(schema) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);
  }

  /**
   * Generate sitemap entry
   */
  addSitemapEntry(url, options = {}) {
    const entry = {
      loc: url,
      lastmod: options.lastmod || new Date().toISOString().split('T')[0],
      changefreq: options.changefreq || 'weekly',
      priority: options.priority || 0.8
    };

    this.sitemapEntries.push(entry);
    return entry;
  }

  /**
   * Generate sitemap XML
   */
  generateSitemap() {
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

    this.sitemapEntries.forEach(entry => {
      xml += '  <url>\n';
      xml += `    <loc>${entry.loc}</loc>\n`;
      xml += `    <lastmod>${entry.lastmod}</lastmod>\n`;
      xml += `    <changefreq>${entry.changefreq}</changefreq>\n`;
      xml += `    <priority>${entry.priority}</priority>\n`;
      xml += '  </url>\n';
    });

    xml += '</urlset>';
    return xml;
  }

  /**
   * Generate robots.txt content
   */
  generateRobotsTxt() {
    return `User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Disallow: /private/

Sitemap: https://cardsparky.com/sitemap.xml

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /`;
  }

  /**
   * Optimize page for SEO
   */
  optimizePage(pageConfig) {
    // Generate meta tags
    this.generateMetaTags(pageConfig.meta);

    // Generate structured data
    if (pageConfig.structuredData) {
      pageConfig.structuredData.forEach(data => {
        this.generateStructuredData(data.type, data.content);
      });
    }

    // Add sitemap entry
    if (pageConfig.sitemapEntry) {
      this.addSitemapEntry(pageConfig.sitemapEntry.url, pageConfig.sitemapEntry.options);
    }

    return {
      metaTags: this.metaTags.get(pageConfig.meta.path || 'default'),
      structuredData: this.structuredData,
      sitemapEntries: this.sitemapEntries
    };
  }

  /**
   * Get SEO score for a page
   */
  getSEOScore(pageData) {
    let score = 0;
    const checks = [];

    // Check meta tags
    if (pageData.title && pageData.title.length > 30 && pageData.title.length < 60) {
      score += 15;
      checks.push({ check: 'Title length', passed: true });
    } else {
      checks.push({ check: 'Title length', passed: false });
    }

    if (pageData.description && pageData.description.length > 120 && pageData.description.length < 160) {
      score += 15;
      checks.push({ check: 'Meta description length', passed: true });
    } else {
      checks.push({ check: 'Meta description length', passed: false });
    }

    if (pageData.keywords && pageData.keywords.split(',').length >= 3) {
      score += 10;
      checks.push({ check: 'Keywords count', passed: true });
    } else {
      checks.push({ check: 'Keywords count', passed: false });
    }

    if (pageData.canonical) {
      score += 10;
      checks.push({ check: 'Canonical URL', passed: true });
    } else {
      checks.push({ check: 'Canonical URL', passed: false });
    }

    if (pageData.ogImage) {
      score += 10;
      checks.push({ check: 'OG Image', passed: true });
    } else {
      checks.push({ check: 'OG Image', passed: false });
    }

    if (pageData.structuredData) {
      score += 20;
      checks.push({ check: 'Structured data', passed: true });
    } else {
      checks.push({ check: 'Structured data', passed: false });
    }

    if (pageData.headings && pageData.headings.h1 > 0) {
      score += 10;
      checks.push({ check: 'H1 tags', passed: true });
    } else {
      checks.push({ check: 'H1 tags', passed: false });
    }

    if (pageData.internalLinks && pageData.internalLinks > 0) {
      score += 10;
      checks.push({ check: 'Internal links', passed: true });
    } else {
      checks.push({ check: 'Internal links', passed: false });
    }

    return {
      score: Math.min(score, 100),
      checks,
      recommendations: this._generateSEORecommendations(checks)
    };
  }

  /**
   * Generate SEO recommendations
   */
  _generateSEORecommendations(checks) {
    const recommendations = [];

    checks.forEach(check => {
      if (!check.passed) {
        const tips = {
          'Title length': 'Keep title between 30-60 characters for optimal display in search results',
          'Meta description length': 'Keep description between 120-160 characters',
          'Keywords count': 'Include at least 3 relevant keywords',
          'Canonical URL': 'Add canonical URL to prevent duplicate content issues',
          'OG Image': 'Add Open Graph image for better social media sharing',
          'Structured data': 'Add JSON-LD structured data for rich snippets',
          'H1 tags': 'Include exactly one H1 tag per page',
          'Internal links': 'Add internal links to improve site structure and SEO'
        };

        recommendations.push({
          issue: check.check,
          tip: tips[check.check] || 'Improve this SEO element'
        });
      }
    });

    return recommendations;
  }

  /**
   * Clear all SEO data
   */
  clear() {
    this.metaTags.clear();
    this.structuredData = [];
    this.sitemapEntries = [];
  }
}

export default new SEOService();
