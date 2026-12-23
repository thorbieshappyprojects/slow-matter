import { loadContent, translate } from '@slow-matter/content';
import { expect, it } from 'vitest';
import { LEGAL_NAV, SITE } from './copy';
import { imprint, privacy, termsOfService } from './legal';

const owner = {
  name: 'Owner & Co',
  address: ['<Private address>'],
  email: 'privacy@example.org',
};

it('uses the same HTTPS policy URL in Settings and the website footer', () => {
  const { settings } = loadContent();
  expect(settings.privacyPolicyUrl).toBe('https://playslowmatter.com/privacy');
  expect(LEGAL_NAV.some(({ href }) => SITE.url + href === settings.privacyPolicyUrl)).toBe(true);
});

it('links to removal instructions and an escaped contact and names the actual score controls', () => {
  const html = privacy(owner);
  const { locale } = loadContent();
  expect(html).toContain('<h1>Slow Matter Privacy Policy</h1>');
  for (const id of ['remove', 'contact']) {
    expect(html).toContain(`href="#${id}"`);
    expect(html).toContain(`id="${id}"`);
  }
  for (const key of ['scores.publish.on', 'scores.publish.off', 'scores.publish.now']) {
    expect(html).toContain(translate(locale, key));
  }
  expect(html).toContain('href="mailto:privacy@example.org"');
  expect(html).toContain('Owner &amp; Co');
  expect(html).toContain('&lt;Private address&gt;');
  expect(html).not.toMatch(/<(script|iframe|form)\b/i);
});

it('protects every public mail link from the Cloudflare rewrite that needs JavaScript', () => {
  for (const html of [privacy(owner), imprint(owner), termsOfService(owner)]) {
    const links = html.match(/<a href="mailto:[^"]+">[^<]+<\/a>/g) ?? [];
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(html).toContain(`<!--email_off-->${link}<!--/email_off-->`);
  }
});

it('links the Settings and website terms to a single public address', () => {
  const { settings, locale } = loadContent();
  expect(settings.termsOfServiceUrl).toBe('https://playslowmatter.com/terms');
  const label = translate(locale, 'settings.termsOfService');
  expect(LEGAL_NAV).toContainEqual({ href: '/terms', label });
});

it('keeps store pricing separate from game payments and gives players working support links', () => {
  const html = termsOfService(owner);
  expect(html).toContain('<h1>Slow Matter Terms of Service</h1>');
  expect(html).not.toMatch(/€|\$0\.99|99 cents|<(script|iframe|form)\b/i);
  expect(html).toContain('href="/privacy#remove"');
  expect(privacy(owner)).toContain('id="remove"');
  expect(html).toContain('href="mailto:privacy@example.org"');
  expect(html).toContain('Owner &amp; Co');
  expect(html).toContain('&lt;Private address&gt;');
  for (const id of ['purchases', 'scores', 'contact']) {
    expect(html).toContain(`href="#${id}"`);
    expect(html).toContain(`id="${id}"`);
  }
  const { locale } = loadContent();
  for (const key of ['scores.publish.on', 'scores.publish.off']) {
    expect(html).toContain(translate(locale, key));
  }
});
