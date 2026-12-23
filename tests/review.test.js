const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const utilsSource = fs.readFileSync('Project/js/utils.js', 'utf8');
const context = {
  window: {},
  document: { getElementById: () => null },
  console
};
vm.createContext(context);
vm.runInContext(utilsSource, context);

assert.equal(context.window.validatePrefix('/24'), true);
assert.equal(context.window.validatePrefix('24.5'), false);
assert.equal(context.window.validatePrefix('24abc'), false);
assert.equal(context.window.validatePrefix('33'), false);
assert.equal(context.window.prefixFromMask('255.255.255.0'), 24);
assert.equal(context.window.prefixFromMask('255.0.255.0'), null);

const html = fs.readFileSync('index.html', 'utf8');
assert.equal((html.match(/id="nspeed-/g) || []).length, 0);
assert.ok(html.includes('id="dns-speed-slow"'));
assert.ok(html.includes('id="nat-speed-slow"'));
assert.ok(html.includes('data-page="qos"'));
assert.ok(html.includes('mailto:chaithu1253@gmail.com'));
assert.ok(!html.includes('/cdn-cgi/l/email-protection'));
assert.ok(html.includes('rel="manifest"'));
assert.ok(html.includes("navigator.serviceWorker.register('./sw.js')"));

for (const file of fs.readdirSync('Project/js').filter(f => f.endsWith('.js'))) {
  const source = fs.readFileSync(`Project/js/${file}`, 'utf8');
  try {
    new vm.Script(source, { filename: file });
  } catch (error) {
    throw new Error(`JavaScript syntax failed in ${file}: ${error.message}`);
  }
}

const dns = fs.readFileSync('Project/js/dns.js', 'utf8');
const nat = fs.readFileSync('Project/js/nat.js', 'utf8');
assert.ok(dns.includes('dnsStopAnimations'));
assert.ok(nat.includes('natStopAnimations'));

assert.ok(fs.existsSync('icons/subnetlab-icon.svg'));

const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
assert.equal(manifest.start_url, './');
assert.equal(manifest.display, 'standalone');
assert.ok(manifest.icons.some(icon => icon.src === 'icons/subnetlab-icon.svg'));

const swSource = fs.readFileSync('sw.js', 'utf8');
new vm.Script(swSource, { filename: 'sw.js' });

const readme = fs.readFileSync('README.md', 'utf8');
for (const section of ['Run locally', 'Test', 'PWA installation', 'Keyboard and accessibility', 'Contributing']) {
  assert.ok(readme.includes(`## ${section}`), `README is missing section: ${section}`);
}

console.log('Review tests passed');
