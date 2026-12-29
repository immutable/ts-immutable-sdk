# About

The Checkout SDK folder provides both functions and user interfaces for interacting with various wallets and L2 networks. It provides all the tools to enable transaction ready gamers including on ramping, dex swaps, bridging and more.

[Read more about the Checkout SDK in our docs here](https://docs.immutable.com/products/zkevm/checkout/).

# Table of Contents

- [Usage](#usage)
- [Installation](#installation)
  - [Individual Package Installation](#individual-package-installation)
  - [SDK Installation](#sdk-installation)
    - [Conditional Exports](#conditional-exports)
    - [Direct Imports](#direct-imports)

# Usage

See the [Checkout docs](https://docs.immutable.com/docs/products/checkout/overview) for usage guidance.

# Installation

## Individual Package Installation

To install this package, run the following command:

```sh
npm add @imtbl/checkout-sdk
# or
pnpm add @imtbl/checkout-sdk
# or
yarn add @imtbl/checkout-sdk
```

## SDK Installation

This package is also included within the [`@imtbl/sdk` NPM package](https://www.npmjs.com/package/@imtbl/sdk) and can be re-exported directly from there.

### Conditional Exports

If your environment supports conditional exports, you can import the contents of this package directly from the `@imtbl/sdk` package using the `@imtbl/sdk/checkout` import path like so:

```ts
import { Checkout } from '@imtbl/sdk/checkout';
```

This is the recommended way of consuming this package, as it allows for better tree-shaking and smaller bundle sizes.

### Direct Imports

If your environment does not support conditional exports, you will need to import the contents of this package directly from the `@imtbl/sdk` package like so:

```ts
import { checkout } from '@imtbl/sdk';

const { Checkout } = checkout;
```

However this method will result in a larger bundle size as the entire `@imtbl/checkout-sdk` package will be included in your bundle.

## Optional ETH top-up for external wallets

When an external wallet holds the ERC20 needed for a deposit but lacks ETH for Ethereum fees,
Smart Checkout can return two links to review a bridge from Base on Bitpont. Enable this only
if you want to display the third-party option. It requires production, available bridge and swap
options, and no existing funding route. Passport providers do not support this bridge.
The wallet must have a reported ETH balance below the fee estimate. A reported zero
qualifies. If the balance batch omits ETH, checkout leaves the links hidden.

```ts
import { RoutingOutcomeType } from '@imtbl/sdk/checkout';

const result = await checkout.smartCheckout({
  provider,
  itemRequirements,
  routingOptions: { bridgeGasHelp: 'bitpont' },
});
const outcome = !result.sufficient ? result.router?.routingOutcome : undefined;
if (outcome?.type === RoutingOutcomeType.NO_ROUTES_FOUND && outcome.bridgeGasHelp) {
  const { fromBaseETH, fromBaseUSDC } = outcome.bridgeGasHelp;
  // Present these as separate, user-selected external links in your checkout.
  showExternalLink('Review Base ETH to Ethereum ETH on Bitpont', fromBaseETH);
  showExternalLink('Review Base USDC to Ethereum ETH on Bitpont', fromBaseUSDC);
}
```

`showExternalLink` is your UI's link renderer. Tell users to check fees and the receiving network,
and to receive ETH in their own Ethereum wallet. Bitpont can charge fees. Opening a link does
not complete the deposit or purchase. Check balances again with a fresh `smartCheckout` call
before continuing. With `onComplete`, read the outcome from the callback result.
