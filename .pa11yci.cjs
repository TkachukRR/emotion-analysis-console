// pa11y-ci configuration: WCAG 2.2 AA with axe-core and HTML_CodeSniffer,
// against the page served locally. CHROME_PATH lets CI reuse the
// browser preinstalled on the runner.
const base = process.env.PA11Y_BASE_URL ?? 'http://localhost:8080';

module.exports = {
  defaults: {
    standard: 'WCAG2AA',
    runners: ['axe', 'htmlcs'],
    timeout: 30000,
    // axe "incomplete" results (it could not compute the colors, e.g. text
    // over photos) are reported as warnings; confirmed violations stay errors.
    levelCapWhenNeedsReview: 'warning',
    chromeLaunchConfig: {
      ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
      // Reduced motion keeps the sample session still, so every run audits the
      // same page; it is also the version those visitors get.
      args: ['--no-sandbox', '--force-prefers-reduced-motion'],
    },
  },
  // Headless Chrome has no camera or microphone, so after the click the page
  // shows its "unavailable" messages; they are part of the audit.
  urls: [
    `${base}/`,
    {
      url: `${base}/?state=no-devices`,
      actions: [
        'click element #mediaOn',
        'wait for element #videoStatus:not(:empty) to be visible',
        'wait for element #audioStatus:not(:empty) to be visible',
      ],
    },
    {
      url: `${base}/?state=playing`,
      actions: [
        'click element #sessionPlay',
        'wait for element .phrase to be visible',
      ],
    },
  ],
};
