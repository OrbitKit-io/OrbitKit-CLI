# OrbitKit CLI

[![npm version](https://img.shields.io/npm/v/@orbitkit-io/cli?color=blue)](https://www.npmjs.com/package/@orbitkit-io/cli)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache_2.0-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D22-brightgreen)](https://nodejs.org)

Command-line interface for [OrbitKit](https://orbitkit.io) — App Store and Google Play compliance hosting for app developers. Manage your apps, privacy policies, support pages, app site association files, and deployments from the terminal or CI/CD pipelines.

## Installation

```bash
npm install -g @orbitkit-io/cli
```

Requires Node.js 22 or later. The installed command is `orbitkit`.

## Quick Start

```bash
# Set your API key (create one at https://orbitkit.io/account/ → API Keys)
export ORBITKIT_API_KEY=ok_...

# Verify your key works
orbitkit whoami

# Set a default app ID (optional)
export ORBITKIT_APP_ID=your-app-id

# Deploy your site
orbitkit deploy
```

## Commands

### Account

| Command | Description |
|---------|-------------|
| `orbitkit whoami` | Display authenticated user info: subscription status, tier, published sites |
| `orbitkit status` | Subscription status, tier and site limit, app and published site counts |

### App Management

| Command | Description |
|---------|-------------|
| `orbitkit apps list` | List all apps and whether each is published |
| `orbitkit apps create <name>` | Create a new app |
| `orbitkit apps delete <appId>` | Delete an app (a published one frees its slot; the subscription doesn't change) |
| `orbitkit overview [appId]` | Publish status, capability status, what blocks publishing, live URLs |
| `orbitkit profile get [appId]` | Print the app profile (app info and privacy answers) |
| `orbitkit profile set [appId] <file>` | Update the app profile from JSON (only the fields in the file) |

The profile's `stores` (`["apple"]`, `["google"]` or both; absent means App Store only) decides which store pages, files and checklists the app gets. Apps on Google Play carry `androidPackage`, `playUrl` and `androidCertFingerprints`; their privacy answers add `google` on each data type, `googleOnly` types and `dataSafety`. A `privacy` object that leaves out a store's answers (`linked`, `google`, `googleOnly`, `dataSafety`) keeps the stored ones.

### Deploy

| Command | Description |
|---------|-------------|
| `orbitkit deploy [appId]` | Deploy site to production |
| `orbitkit unpublish [appId]` | Take the site offline (frees its slot; the subscription doesn't change) |
| `orbitkit preview [appId] [--out dir]` | Render the site without publishing |
| `orbitkit deploy-history [appId]` | Show deploy history |
| `orbitkit deploy-history [appId] --entry <id> [--out dir]` | One deploy's pages as published |

An app that isn't published yet, including one taken offline, needs a free slot under your tier's limit of published sites. Without one, `deploy` fails with `SITE_LIMIT_REACHED` and names the next step: a tier with room (`orbitkit plan change <tier>`) or a site to take offline.

`unpublish` takes the site offline right away, with no confirmation prompt: its pages switch to the placeholder page and its content is kept. Its AASA file and other well-known files stop being served too; caches can keep serving them for up to an hour, and Apple's CDN refreshes AASA files on its own schedule (see [Universal Links](https://orbitkit.io/docs/universal-links/)). Any later deploy of the app (CLI, dashboard, API, MCP or the GitHub Action) publishes it again when a slot is free. Your subscription doesn't change; run `orbitkit cancel` to end it.

### Privacy Policy

| Command | Description |
|---------|-------------|
| `orbitkit policy get [appId]` | Print current policy data |
| `orbitkit policy set [appId] <file>` | Upload policy from JSON file |
| `orbitkit policy versions [appId]` | Policy snapshots taken on each deploy |
| `orbitkit policy version [appId] <versionId> [--out dir]` | One snapshot's answers, or its published pages |

### Site Configuration

| Command | Description |
|---------|-------------|
| `orbitkit site get [appId]` | Print site config |
| `orbitkit site update [appId]` | Update name, description, slug, or `--search-indexing <true\|false>` |
| `orbitkit site icon [appId] [file]` | Upload app icon |
| `orbitkit site custom-html set [appId]` | Set custom homepage HTML (`--file` or `--html`) |
| `orbitkit site custom-html get [appId]` | Print saved custom homepage HTML |
| `orbitkit site custom-html clear [appId]` | Revert to the default hero |
| `orbitkit site domain set [appId] <domain>` | Configure custom domain |
| `orbitkit site domain status [appId]` | Check DNS/SSL status |
| `orbitkit site domain remove [appId]` | Remove custom domain |
| `orbitkit site app-ads set [appId] <file>` | Set app-ads.txt (needs a custom domain; served at `https://<domain>/app-ads.txt`) |
| `orbitkit site app-ads get [appId]` | Print the saved app-ads.txt |
| `orbitkit site app-ads clear [appId]` | Remove app-ads.txt |

`--search-indexing` controls whether search engines may index the hosted pages (default `true`); TestFlight beta pages are always excluded. A deploy is required for the change to take effect.

### Privacy Manifest

| Command | Description |
|---------|-------------|
| `orbitkit privacy-manifest get [appId]` | Print the `PrivacyInfo.xcprivacy` config |
| `orbitkit privacy-manifest set [appId] <file>` | Upload manifest config from JSON |
| `orbitkit privacy-manifest apis [appId] <file>` | Save only the Required Reason APIs |
| `orbitkit privacy-manifest sync [appId]` | Derive the manifest from the privacy answers (read-only) |
| `orbitkit privacy-manifest download [appId] [-o path]` | Download the generated `PrivacyInfo.xcprivacy` |
| `orbitkit privacy-manifest reference` | Apple Required Reason API reference data |

### Support Page

| Command | Description |
|---------|-------------|
| `orbitkit support get [appId]` | Print support page config |
| `orbitkit support set [appId] <file>` | Upload from JSON file |

### Data Deletion Page

| Command | Description |
|---------|-------------|
| `orbitkit deletion get [appId]` | Print deletion page config |
| `orbitkit deletion set [appId] <file>` | Upload from JSON file |

### AASA (Apple App Site Association)

| Command | Description |
|---------|-------------|
| `orbitkit aasa get [appId]` | Print AASA config |
| `orbitkit aasa set [appId] <file>` | Upload AASA from JSON file |

### Android Digital Asset Links (App Links, passkeys)

Published at `/.well-known/assetlinks.json` only while Google Play is one of the app's stores. Set `androidPackage` and `androidCertFingerprints` with `orbitkit profile set` first.

| Command | Description |
|---------|-------------|
| `orbitkit assetlinks get [appId]` | Print the assetlinks.json configuration |
| `orbitkit assetlinks set [appId] <file>` | Upload from JSON file (`appLinks`, `passkeys`, `extraApps`) |
| `orbitkit assetlinks preview [appId]` | Print the file the next deploy publishes |

### Smart App Banner

| Command | Description |
|---------|-------------|
| `orbitkit banner get [appId]` | Print banner config |
| `orbitkit banner set [appId] <file>` | Upload from JSON file |

### Well-Known Files

| Command | Description |
|---------|-------------|
| `orbitkit well-known upload [appId] <file>` | Upload well-known file (Sign in with Apple, Apple Pay, Wallet) |
| `orbitkit well-known remove [appId] <fileName>` | Remove an uploaded well-known file |

### Beta Page (TestFlight / Google Play testing)

App Store-only apps get the page at `/testflight`; apps on Google Play get it at `/beta` (with `playOptInUrl`, `https://play.google.com/apps/testing/<androidPackage>`, and an optional `playGroupUrl`).

| Command | Description |
|---------|-------------|
| `orbitkit testflight get [appId]` | Print beta page config |
| `orbitkit testflight set [appId] <file>` | Upload from JSON file |

### Terms of Use Page

Published at `/terms`. `source` is `apple-standard` (states that Apple's Standard EULA applies; App Store apps only) or `custom` (your own terms in `customText`, plain text, up to 50,000 characters). `subscriptionSection: true` adds links to Apple's and Google Play's help for cancelling a subscription.

| Command | Description |
|---------|-------------|
| `orbitkit terms get [appId]` | Print the Terms of Use page config |
| `orbitkit terms set [appId] <file>` | Upload from JSON file, e.g. `{"enabled": true, "source": "apple-standard", "subscriptionSection": true}` |

### Billing

| Command | Description |
|---------|-------------|
| `orbitkit subscribe --tier <tier> [--plan yearly\|monthly]` | Subscribe the account: prints a Stripe Checkout link |
| `orbitkit plan preview [tier] [period]` | What a change of tier or billing period would invoice today |
| `orbitkit plan change [tier] [period] [--take-offline <appId...>]` | Change the tier, the billing period or both |
| `orbitkit cancel` | Cancel at the end of the billing period |
| `orbitkit reactivate` | Undo a pending cancellation |
| `orbitkit invoices` | List recent invoices |

One subscription covers the whole account. `--tier` is `indie` (up to 5 published sites), `studio` (up to 10 published sites) or `agency` (up to 100 published sites); `--plan` is `monthly` or `yearly` (the default; 2 months free). Prices are on the [pricing page](https://orbitkit.io/pricing/). After paying, run `orbitkit deploy` for each app to publish.

`plan preview` and `plan change` take a tier, a billing period or both (`orbitkit plan change studio`, `orbitkit plan change yearly`, `orbitkit plan change studio yearly`); what you leave out stays as it is. To move to a tier that allows fewer sites than are published, run `orbitkit apps list` to see which apps are published, then pass the ones to take offline to `plan change` with `--take-offline`. Their pages switch to the placeholder page as soon as the change is applied. Their AASA files and other well-known files stop being served too; caches can keep serving them for up to an hour, and Apple's CDN refreshes AASA files on its own schedule (see [Universal Links](https://orbitkit.io/docs/universal-links/)).

API keys and payment methods are managed in the browser at https://orbitkit.io/account/.

## Global Options

| Option | Description |
|--------|-------------|
| `--json` | Output as JSON (for scripting and piping to `jq`) |
| `--debug` | Enable debug output (HTTP requests, response codes) |
| `-V, --version` | Print version |
| `-h, --help` | Display help |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `ORBITKIT_API_KEY` | Yes | API key (`ok_...`) from your [account page](https://orbitkit.io/account/) |
| `ORBITKIT_APP_ID` | No | Default app ID when `[appId]` is omitted |
| `ORBITKIT_API_ENDPOINT` | No | API base URL (default: `https://api.orbitkit.io`) |
| `NO_COLOR` | No | Disable colored output ([no-color.org](https://no-color.org/)) |

## CI/CD Usage

### GitHub Actions

Use the [OrbitKit Deploy](https://github.com/OrbitKit-io/OrbitKit-Deploy) action for simple deploys, or the CLI for more complex workflows:

```yaml
env:
  ORBITKIT_API_KEY: ${{ secrets.ORBITKIT_API_KEY }}
  ORBITKIT_APP_ID: ${{ vars.ORBITKIT_APP_ID }}

steps:
  - run: npx @orbitkit-io/cli policy set privacy-policy.json
  - run: npx @orbitkit-io/cli deploy
```

### Xcode Build Phase

The included `scripts/validate-aasa.sh` validates your AASA configuration against your app's entitlements at build time. Add it as a Run Script build phase in Xcode. See the [AASA documentation](https://orbitkit.io/api#aasa) for setup details.

## Security

- **No stored credentials** — authentication is via the `ORBITKIT_API_KEY` environment variable only. No credentials are written to disk.
- **Key masking** — the API key is never printed in full (displayed as `ok_BRTRKF...XXHCG`).
- **Secret scanning** — the `ok_` prefix enables [GitHub secret scanning](https://docs.github.com/en/code-security/secret-scanning) auto-detection.

## Documentation

- [OrbitKit Dashboard](https://orbitkit.io/dashboard/) — manage your apps; API keys are on the [account page](https://orbitkit.io/account/)
- [API Documentation](https://orbitkit.io/api) — full REST API reference
- [Privacy Policy Guide](https://orbitkit.io/api#privacy-policy) — policy schema and field definitions
- [AASA Guide](https://orbitkit.io/api#aasa) — Universal Links, App Clips, Web Credentials setup
- [Custom Domains](https://orbitkit.io/api#custom-domains) — DNS configuration and SSL provisioning
- [GitHub Action](https://github.com/OrbitKit-io/OrbitKit-Deploy) — deploy from GitHub Actions

## Man Page

A comprehensive man page is included. After installation:

```bash
man orbitkit
```

## License

[Apache License 2.0](LICENSE) © OrbitKit, Inc.
