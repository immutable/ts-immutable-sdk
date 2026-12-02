# Checkout

## Table of Contents

- [Checkout SDK Quick Start Guide](#checkout-sdk-quick-start-guide)
- [Widgets](#widgets)
  - [Widgets Development Locally](#widgets-development-locally)
- [Project structure](#project-structure)

### Checkout SDK Quick Start Guide

All commands below need to be run in the context of the `checkout-sdk` package in the `./sdk` folder unless specified otherwise. Read more about context [here](../../README.md#context).

Running in `dev` mode using the `immutable-devnet` network:

```bash
pnpm start:dev
```

Running in `sandbox`/`production` mode using the `immutable-testnet`/`mainnet` network based on the environment value set for the `SANDBOX_CONFIGURATION` config object in the `./sdk/src/sdk.ts` file (note the preferred way to run this command is to run `pnpm dev` in the root of the repo to run all packages in watch mode together):

```bash
pnpm start
```

Building to the `./sdk/dist` directory for `dev` environment:

```bash
pnpm build:dev
```

Building to the `./sdk/dist` directory for `sandbox`/`production` environment:

```bash
pnpm build
```

Generate Typescript API documentation (viewable in the newly generated docs folder at [./sdk/docs/README.md](./sdk/docs/README.md)):

```bash
pnpm docs
```

### Widgets

The widgets (`@imtbl/checkout-widgets`) live in [immutable/play](https://github.com/immutable/play/tree/main/packages/checkout-widgets) and release from there. `checkout.widgets()` loads the newest widgets release in the SDK's major version from jsDelivr, so the widgets must keep working with any checkout instance of that major: SDK changes the widgets depend on ship here first. The sample app uses the published widgets package.

### Project structure

```
─ checkout
      │
      ├── sdk - Checkout SDK
      │
      │
      ├── sample-app - Sample app for Checkout SDK methods and Commerce Widgets
      │
      └── README.md
```

[Read more about the Checkout SDK here](../../README.md#checkout)
