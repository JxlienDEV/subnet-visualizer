import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as subnet from '../src/subnet.js';

test('parseIp and formatIp are the reverse of each other', () => {
  for (const ip of ['0.0.0.0', '10.0.0.1', '192.168.178.42', '255.255.255.255']) {
    assert.equal(subnet.formatIp(subnet.parseIp(ip)), ip);
  }
});

test('parseIp rejects invalid addresses', () => {
  for (const ip of ['', '1.2.3', '1.2.3.4.5', '256.0.0.1', '1.2.3.x', '01.2.3.4', '1..2.3', '-1.2.3.4']) {
    assert.throws(() => subnet.parseIp(ip), /Invalid IPv4 address/, ip);
  }
});

test('toBits always returns 32 digits', () => {
  assert.equal(subnet.toBits(subnet.parseIp('192.168.0.1')), '11000000101010000000000000000001');
  assert.equal(subnet.toBits(0), '0'.repeat(32));
});

test('prefixToMask covers the edge cases', () => {
  const masks = { 0: '0.0.0.0', 8: '255.0.0.0', 26: '255.255.255.192', 32: '255.255.255.255' };
  for (const [prefix, mask] of Object.entries(masks)) {
    assert.equal(subnet.formatIp(subnet.prefixToMask(Number(prefix))), mask);
  }
});

test('prefixToMask rejects invalid prefixes', () => {
  for (const prefix of [-1, 33, 24.5, NaN]) {
    assert.throws(() => subnet.prefixToMask(prefix), /Invalid prefix/);
  }
});

test('network and broadcast address mark the ends of the subnet', () => {
  const ip = subnet.parseIp('192.168.178.42');
  assert.equal(subnet.formatIp(subnet.networkAddress(ip, 24)), '192.168.178.0');
  assert.equal(subnet.formatIp(subnet.broadcastAddress(ip, 24)), '192.168.178.255');
  assert.equal(subnet.formatIp(subnet.networkAddress(ip, 27)), '192.168.178.32');
  assert.equal(subnet.formatIp(subnet.broadcastAddress(ip, 27)), '192.168.178.63');
  assert.equal(subnet.formatIp(subnet.networkAddress(ip, 0)), '0.0.0.0');
  assert.equal(subnet.formatIp(subnet.broadcastAddress(ip, 0)), '255.255.255.255');
});

test('countAddresses doubles with every host bit', () => {
  assert.equal(subnet.countAddresses(32), 1);
  assert.equal(subnet.countAddresses(30), 4);
  assert.equal(subnet.countAddresses(24), 256);
  assert.equal(subnet.countAddresses(0), 4294967296);
});
