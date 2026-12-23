# SubnetLab Pro

SubnetLab Pro is a browser-based networking toolkit for IPv4/IPv6 subnetting, routing protocols, protocol simulations, and network engineering utilities.

It runs as a static application and can be installed as a Progressive Web App (PWA) for offline use.

## Features

- IPv4 calculator, subnet mask tools, VLSM planner, overlap checker, and route summarization
- IPv6 suite and conversion utilities
- ARP, ICMP, DHCP, DHCP Relay, NAT/PAT, DNS, TLS, TCP, MTU, and ACL simulators
- BGP, OSPF, EIGRP, MPLS, VLAN, STP/RSTP, QoS, and other networking labs
- Topology Builder for creating visual network diagrams with drag-and-drop routers, switches, PCs, servers, and Internet devices
- Global search with `Cmd/Ctrl+K` and `/` shortcuts
- Password, MAC, port, VPN key, unit conversion, and BGP ASN utilities
- Offline PWA support with installable application metadata
- Browser history support for navigation between tools
- Dark and light themes

## Topology Builder

The Topology Builder is a visual network-design and documentation tool.

It supports:

- Drag-and-drop routers, switches, PCs, servers, and Internet/cloud devices
- Device names and IP-address labels
- Point-to-point links between devices
- Selecting and deleting devices
- Saving and loading the topology in browser local storage
- Importing and exporting topology JSON files
- Clearing or rebuilding a topology canvas

The Topology Builder is **diagram-focused**. It does not currently:

- Generate router or switch CLI configurations
- Configure interfaces or routing protocols
- Assign VLANs or run spanning-tree calculations
- Simulate packet forwarding or test connectivity
- Replace Packet Tracer, GNS3, EVE-NG, or physical laboratory equipment

Use the builder to plan and document a network, then implement the design in a network simulator or real device configuration environment.

## Requirements

A modern browser is recommended:

- Chrome or Edge 110+
- Firefox 110+
- Safari 16+

For local testing:

- Python 3 for the local HTTP server
- Node.js only for running the automated review test

## Run locally

Python 3:

```bash
cd SubnetPro
python3 -m http.server 4173
```

Open `http://localhost:4173`.

You may also open `index.html` directly, but an HTTP server is required for reliable service-worker behavior and PWA installation.

## Test

```bash
node tests/review.test.js
```

The test suite validates:

- Strict IPv4 prefix and subnet-mask input
- Duplicate HTML control IDs
- DNS/NAT speed controls
- QoS navigation
- Direct email links
- PWA manifest and service-worker assets
- JavaScript syntax across project modules
- Global Search markup and keyboard shortcuts
- Topology Builder navigation, module, styles, and local/JSON actions
- OSPF comparator module mappings
- Lazy page-loader integration

## PWA installation

SubnetLab Pro can be installed where supported:

1. Open the deployed application in a modern browser.
2. Use the browser **Install App** or **Add to Home Screen** option.
3. Open it once while connected to the internet.
4. The service worker caches the static application assets for offline use.

For local PWA testing, use `http://localhost:4173` or HTTPS. A service worker will not register on an insecure non-localhost origin.

## Keyboard and accessibility

- Use `Tab` to move through controls.
- Use `Enter` or `Space` to activate navigation and buttons.
- Use `Escape` to exit full-screen mode.
- The mobile menu reports its expanded state with ARIA attributes.
- Reduced-motion preferences should be respected for animations on supported browsers.

## GitHub Pages deployment

The repository includes `.github/workflows/static.yml` for GitHub Pages deployment.

Deployment occurs automatically when changes are pushed to `main`.

## Project structure

```text
index.html                 Main application shell
Project/css/               Application styles
Project/js/                Feature modules and application logic
Project/pages/             Standalone HTML protocol pages
icons/                     PWA icons
manifest.webmanifest       PWA install metadata
sw.js                      Offline service worker
Project/js/global-search.js Global search module
Project/js/page-loader.js  Lazy page loader and navigation
Project/js/topology-builder.js Visual topology builder
tests/review.test.js       Automated review checks
.github/workflows/         GitHub Pages deployment workflow
```

## Contributing

1. Create a feature branch.
2. Make focused changes.
3. Run `node tests/review.test.js`.
4. Test changed pages in a browser and inspect the Developer Tools console.
5. Commit and open a pull request.

Please preserve existing HTML, CSS, and JavaScript conventions and avoid adding dependencies unless they provide a clear benefit.

## Security and privacy

- Networking calculations run locally in the browser.
- Do not enter real passwords or sensitive credentials into simulator inputs.
- Features that use third-party APIs may send lookup data to those providers.
- The password breach lookup uses Have I Been Pwned range requests and is not a password-authentication service.

## Live project

- Repository: https://github.com/chaithu-lets-code/SubnetPro
- GitHub Pages: configure in repository Settings → Pages

## Author

Chaithanya Kumar Katari
