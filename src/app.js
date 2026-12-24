// Connects the page with the calculation in subnet.js.

import { countAddresses, describeSubnet, formatIp, parseIp } from './subnet.js';

const EXAMPLES = [
  { name: 'Home network', cidr: '192.168.178.42/24' },
  { name: 'Large company', cidr: '10.20.30.40/8' },
  { name: 'Two routers', cidr: '10.0.0.1/31' },
];

const element = (id) => document.getElementById(id);
const bitButtons = [];
const octetValues = [];

// The only state of the page. Everything visible is calculated from it.
let subnet = describeSubnet(EXAMPLES[0].cidr);

function update(cidr, { keepInput = false } = {}) {
  try {
    subnet = describeSubnet(cidr);
  } catch {
    element('cidr').setAttribute('aria-invalid', 'true');
    element('error').textContent = 'Enter four numbers from 0 to 255 and a prefix from 0 to 32, like 192.168.0.1/24.';
    return;
  }
  element('cidr').removeAttribute('aria-invalid');
  element('error').textContent = '';
  // Do not change the text while somebody is typing in it.
  if (!keepInput) element('cidr').value = `${subnet.address}/${subnet.prefix}`;
  render();
}

function flipBit(index) {
  // Bit 0 is on the far left, so it is worth 2 to the power of 31.
  const value = 2 ** (31 - index);
  const ip = parseIp(subnet.address);
  const flipped = subnet.bits[index] === '1' ? ip - value : ip + value;
  update(`${formatIp(flipped)}/${subnet.prefix}`);
}

/** Creates the 32 boxes once. render() only changes what they show. */
function buildBits() {
  for (let octet = 0; octet < 4; octet++) {
    const box = document.createElement('div');
    box.className = 'octet';
    const value = document.createElement('strong');
    const bits = document.createElement('div');
    bits.className = 'bits';

    for (let bit = 0; bit < 8; bit++) {
      const index = octet * 8 + bit;
      const button = document.createElement('button');
      button.type = 'button';
      button.addEventListener('click', () => flipBit(index));
      bitButtons.push(button);
      bits.append(button);
    }
    for (let bit = 7; bit >= 0; bit--) {
      const place = document.createElement('span');
      place.className = 'place';
      place.textContent = 2 ** bit;
      bits.append(place);
    }

    octetValues.push(value);
    box.append(value, bits);
    element('octets').append(box);
  }
}

function buildExamples() {
  for (const { name, cidr } of EXAMPLES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.addEventListener('click', () => update(cidr));
    element('examples').append(button);
  }
}

function summarize(prefix, usableHosts) {
  const format = (number) => number.toLocaleString('en-US');
  if (prefix === 32) return 'No free bits, so this is exactly one device.';
  if (prefix === 31) return '1 free bit gives 2 addresses. Devices can use both.';
  return `${32 - prefix} free bits give ${format(countAddresses(prefix))} addresses. `
    + `Devices can use ${format(usableHosts)} of them.`;
}

function render() {
  const { address, prefix, bits } = subnet;
  element('prefix').value = prefix;
  element('prefix-value').textContent = prefix;

  address.split('.').forEach((number, octet) => { octetValues[octet].textContent = number; });
  bitButtons.forEach((button, index) => {
    const part = index < prefix ? 'network' : 'host';
    button.className = `bit ${part}`;
    button.textContent = bits[index];
    button.setAttribute('aria-label', `Bit ${index + 1}, ${part === 'network' ? 'network' : 'device'}, value ${bits[index]}`);
  });

  element('summary').textContent = summarize(prefix, subnet.usableHosts);

  const facts = {
    'Subnet mask': subnet.mask,
    'Network address': subnet.network,
    'First device': subnet.firstHost,
    'Last device': subnet.lastHost,
    // Subnets with one or two addresses have no room for a broadcast address.
    'Broadcast address': prefix >= 31 ? 'Not used' : subnet.broadcast,
  };
  element('facts').replaceChildren(...Object.entries(facts).map(([name, value]) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');
    term.textContent = name;
    detail.textContent = value;
    row.append(term, detail);
    return row;
  }));
}

buildBits();
buildExamples();
element('cidr').addEventListener('input', (event) => update(event.target.value, { keepInput: true }));
element('prefix').addEventListener('input', (event) => update(`${subnet.address}/${event.target.value}`));
update(EXAMPLES[0].cidr);
