const fs = require('fs');
const path = require('path');
const { viewportLabel, toFileName } = require('./screenshotHelper');

// redact phone numbers, emails, tokens
function redact(text) {
  return String(text)
    .replace(/(\+?92|0)3\d{2}[\s-]?\d{7}/g, '[phone]')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]')
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[token]')
    .replace(/\b[A-Fa-f0-9]{32,}\b/g, '[id]');
}

// console errors, page errors, failed requests, 4xx/5xx
class NetworkMonitor {
  constructor(page, testInfo, baseURL) {
    this.testInfo = testInfo;
    this.siteHost = new URL(baseURL).hostname.replace(/^www\./, '');
    this.currentStep = 'before the first step';
    this.entries = [];

    page.on('console', (message) => {
      if (message.type() === 'error') this.add({ type: 'console error', message: message.text(), url: message.location().url });
    });
    page.on('pageerror', (error) => this.add({ type: 'uncaught exception', message: error.message, url: page.url() }));
    page.on('response', (response) => {
      if (response.status() >= 400) this.add({ type: 'HTTP error', method: response.request().method(), status: response.status(), url: response.url() });
    });
    page.on('requestfailed', (request) => {
      const reason = request.failure()?.errorText || 'failed';
      // ERR_ABORTED = cancelled by navigation, ignore
      if (!reason.includes('ERR_ABORTED')) this.add({ type: 'failed request', method: request.method(), message: reason, url: request.url() });
    });
  }

  setStep(name) {
    this.currentStep = name;
  }

  add(entry) {
    let source = 'UNKNOWN SOURCE';
    try {
      const host = new URL(entry.url).hostname;
      source = host === this.siteHost || host.endsWith(`.${this.siteHost}`) ? 'SITE' : 'THIRD PARTY';
    } catch {
      // no url
    }
    this.entries.push({
      ...entry,
      source,
      step: this.currentStep,
      // drop query strings
      url: entry.url ? redact(entry.url.split(/[?#]/)[0]) : '',
      message: entry.message ? redact(entry.message) : '',
    });
  }

  // first-party failures only; third-party is just logged
  get siteFailures() {
    return this.entries.filter((entry) => entry.source === 'SITE' && ['HTTP error', 'failed request'].includes(entry.type));
  }

  async save() {
    const label = viewportLabel(this.testInfo);
    const lines = [
      'Console and network log',
      `Test:     ${this.testInfo.titlePath.slice(1).join(' > ')}`,
      `Viewport: ${label}`,
      `Result:   ${this.testInfo.status}`,
      `Entries:  ${this.entries.length} (${this.entries.filter((entry) => entry.source === 'SITE').length} from the site itself)`,
      '',
      ...this.entries.map((entry) =>
        [`[${entry.step}] ${entry.source} ${entry.type}`, [entry.method, entry.status, entry.url].filter(Boolean).join(' '), entry.message]
          .filter(Boolean)
          .join('\n    '),
      ),
    ];
    if (!this.entries.length) lines.push('No console errors or failed requests.');
    const filePath = path.join(this.testInfo.config.metadata.evidenceDir, 'logs', `${label}-${toFileName(this.testInfo.title)}.log`);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, `${lines.join('\n')}\n`);
    await this.testInfo.attach('console-and-network.log', { path: filePath, contentType: 'text/plain' });
  }
}

module.exports = { NetworkMonitor };
