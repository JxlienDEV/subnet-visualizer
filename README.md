# Subnet Visualizer

[![Tests](https://github.com/JxlienDEV/subnet-visualizer/actions/workflows/test.yml/badge.svg)](https://github.com/JxlienDEV/subnet-visualizer/actions/workflows/test.yml)

See how an IPv4 subnet works, bit by bit.

**[Open the live demo](https://jxliendev.github.io/subnet-visualizer/)**

![The address 192.168.178.42/24 shown as 32 bits. The first 24 are filled and belong to the network, the last 8 are dashed and belong to the device.](docs/screenshot.png)

## Features

- Shows any IPv4 address as 32 bits, split into network and device part
- Flip single bits or move the network border and watch the result change
- Calculates subnet mask, network address, broadcast address and usable range
- Handles the special cases `/31` and `/32`
- Works on phones and with the keyboard
- Offers the same calculation as a small JSON API
- No dependencies

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer.

```
git clone https://github.com/JxlienDEV/subnet-visualizer.git
cd subnet-visualizer
npm start
```

Then open http://localhost:3000. Set the environment variable `PORT` to use a different port.

## API

The API is part of the local server. The live demo is a static page and does not include it.

```
GET /api/subnet?cidr=192.168.178.42/24
```

```json
{
  "address": "192.168.178.42",
  "prefix": 24,
  "mask": "255.255.255.0",
  "network": "192.168.178.0",
  "broadcast": "192.168.178.255",
  "firstHost": "192.168.178.1",
  "lastHost": "192.168.178.254",
  "usableHosts": 254,
  "bits": "11000000101010001011001000101010"
}
```

Invalid input returns status 400 with an `error` message.

## How it is built

| File | Job |
|---|---|
| `src/subnet.js` | The calculation, used by the page and the server |
| `src/app.js` | Connects the page with the calculation |
| `src/server.js` | Serves the page and the API |
| `tests/` | Tests for the calculation and the server |

An IPv4 address is one 32-bit number. A `/24` network keeps the first 24 bits fixed, which leaves 8 bits for devices. That gives 2^8 = 256 addresses. The first one names the network and the last one is the broadcast address, so 254 are left for devices.

## Tests

```
npm test
```

GitHub Actions runs the tests on every push and pull request.

## License

[MIT](LICENSE)
