# Changelog

## [0.12.2](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.12.1...react-sdk-v0.12.2) (2026-12-29)


### Bug Fixes

* **react:** leer el catálogo de billeteras versionado con fallback al anterior ([#157](https://github.com/fluxisus/fluxis-sdk/issues/157)) ([7b5abe5](https://github.com/fluxisus/fluxis-sdk/commit/7b5abe5ee47359da87adcc7b82095aad204280d2))

## [0.12.1](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.12.0...react-sdk-v0.12.1) (2026-12-29)


### Bug Fixes

* **react:** show transfer deeplink apps as a tile in the mobile wallet grid ([#150](https://github.com/fluxisus/fluxis-sdk/issues/150)) ([c1a88ff](https://github.com/fluxisus/fluxis-sdk/commit/c1a88ff610451ba87b54d7d13c840d3a108d480e))

## [0.12.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.11.0...react-sdk-v0.12.0) (2026-12-29)


### Features

* **react:** support transfer deeplink apps such as Lemon on mobile ([#115](https://github.com/fluxisus/fluxis-sdk/issues/115)) ([efa78fc](https://github.com/fluxisus/fluxis-sdk/commit/efa78fc58b4202404addd5ed4931c5d4cda127b0))

## [0.11.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.10.0...react-sdk-v0.11.0) (2026-12-11)


### Features

* **react:** show an underpaid screen in hosted checkout ([c54242b](https://github.com/fluxisus/fluxis-sdk/commit/c54242b7beb7bf50ac8a61908f1852eb42d51d8a))
* **react:** show an underpaid screen in hosted checkout ([da38fe6](https://github.com/fluxisus/fluxis-sdk/commit/da38fe61f00a8b5576b44a5d67b76d2e5c33ac27))
* **react:** show paid and unavailable screens for single-use payment links ([2e11b6a](https://github.com/fluxisus/fluxis-sdk/commit/2e11b6aea2ba9b30b2b5e98492b408583e1be572))
* **react:** show paid and unavailable screens for single-use payment links ([549c972](https://github.com/fluxisus/fluxis-sdk/commit/549c972f3e051995476f869a14a9ef5d3fa45bc1))


### Bug Fixes

* **checkout:** write the remaining checkout texts in voseo ([b2b7854](https://github.com/fluxisus/fluxis-sdk/commit/b2b7854435031173bf70ab69dc25f8efcc770344))
* **react:** encode parsed http(s) return URLs before navigation ([240e2ac](https://github.com/fluxisus/fluxis-sdk/commit/240e2ac6eee79414d0603d18a91e7b1447690b04))
* **react:** filter the return link on the underpaid screen and match core-api PL0007 and PL0008 ([44d2920](https://github.com/fluxisus/fluxis-sdk/commit/44d29209c3c9e4d738ae0378fecfabaffa0baf18))
* **react:** keep the payer's own screen on a paid link and encode the return URL once ([1ec3b1e](https://github.com/fluxisus/fluxis-sdk/commit/1ec3b1e7b7b0e0ecdaffd1b97606846ee0d56919))
* **react:** keep the payer's own screen on a paid link and encode the return URL once ([7a1b212](https://github.com/fluxisus/fluxis-sdk/commit/7a1b212ee68262358c121e8f8787434e21d614b0))
* **react:** only follow http(s) merchant return URLs ([83b5921](https://github.com/fluxisus/fluxis-sdk/commit/83b5921fabdbdae9d5b15bf2743f9938f00d6b80))
* **react:** show the token of the transfer and let the host lock it ([72037fb](https://github.com/fluxisus/fluxis-sdk/commit/72037fbd4297be41125627afec5285c6476bd5c5))
* **react:** show the token of the transfer and let the host lock it ([18957ca](https://github.com/fluxisus/fluxis-sdk/commit/18957ca616e0b2a6c01ac6be0784ba42ed2c6a64))

## [0.10.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.9.1...react-sdk-v0.10.0) (2026-12-09)


### Features

* **react:** apply the theme to status colors and corners of the checkout widget ([10d8d9b](https://github.com/fluxisus/fluxis-sdk/commit/10d8d9b819d7806fce54519b5132453db6e23c11))
* **react:** apply the theme to status colors and corners of the checkout widget ([#117](https://github.com/fluxisus/fluxis-sdk/issues/117)) ([5854793](https://github.com/fluxisus/fluxis-sdk/commit/5854793f8abb85922cc19e3744fe9eb3dcc98501))

## [0.9.1](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.9.0...react-sdk-v0.9.1) (2026-09-08)


### Bug Fixes

* **react:** re-select asset when manual_transfer ([1f847eb](https://github.com/fluxisus/fluxis-sdk/commit/1f847eb4ff315c65033056018d219255314ce7aa))
* **react:** re-select asset when manual_transfer diverges from auto-s… ([0099795](https://github.com/fluxisus/fluxis-sdk/commit/0099795f74833b4ee206bd4e07f8be84059d95e2))
* **react:** re-select asset when manual_transfer diverges from auto-selected balance ([d2b61f2](https://github.com/fluxisus/fluxis-sdk/commit/d2b61f22d97514b7fcea28825e398529f2e54276))

## [0.9.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.8.1...react-sdk-v0.9.0) (2026-09-07)


### Features

* **checkout:** connect DeFi wallets via WalletConnect on mobile and desktop ([a9ec385](https://github.com/fluxisus/fluxis-sdk/commit/a9ec3853552450c78e630444be762f2ef37739b9))
* **checkout:** connect DeFi wallets via WalletConnect on mobile and desktop ([e08e3d8](https://github.com/fluxisus/fluxis-sdk/commit/e08e3d89b191f9cdc83296253471dbc57f2686cd))
* **checkout:** connect DeFi wallets via WalletConnect on mobile/desktop ([ba8e372](https://github.com/fluxisus/fluxis-sdk/commit/ba8e3722d306434d109fce7b5f05b8348e7df272))

## [0.8.1](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.8.0...react-sdk-v0.8.1) (2026-09-03)


### Bug Fixes

* **react:** normalize unique asset id in selection ([3d3e0b5](https://github.com/fluxisus/fluxis-sdk/commit/3d3e0b55b2b661bd0792f0402d9edf3d87e53fc2))

## [0.8.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.7.0...react-sdk-v0.8.0) (2026-09-03)


### Features

* **react:** show crypto asset details and wallet payment tx status ([3177d74](https://github.com/fluxisus/fluxis-sdk/commit/3177d74f157b3931802d7e9b3f2b0898b504b71c))
* **react:** show crypto asset details and wallet payment tx status ([29663a3](https://github.com/fluxisus/fluxis-sdk/commit/29663a3c66f8e14af36831ada8e0f36402242426))

## [0.7.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.6.0...react-sdk-v0.7.0) (2026-09-01)


### ⚠ BREAKING CHANGES

* **checkout:** add wallet connection to HostedCheckoutWidget

### Features

* **checkout:** add wallet connection to HostedCheckoutWidget ([7285b84](https://github.com/fluxisus/fluxis-sdk/commit/7285b84324a9c08c58d44dd2ec5c2afb00dd5480))

## [0.6.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.5.1...react-sdk-v0.6.0) (2026-08-24)


### Features

* **react:** hosted checkout widget and unique-asset catalog ([86cef66](https://github.com/fluxisus/fluxis-sdk/commit/86cef66b54534b7e06722f5dacaf14d5e6387449))
* **react:** hosted checkout widget and unique-asset catalog ([#79](https://github.com/fluxisus/fluxis-sdk/issues/79)) ([bcbfc5d](https://github.com/fluxisus/fluxis-sdk/commit/bcbfc5d28a7b95f60beb9159021d41d1aa1519c3))


### Bug Fixes

* **react:** tune QR error correction for NASPIP scan density ([fb81c9f](https://github.com/fluxisus/fluxis-sdk/commit/fb81c9f945fe16a225102e53a120a5d1ae6f18d2))

## [0.5.1](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.5.0...react-sdk-v0.5.1) (2026-08-07)


### Bug Fixes

* **checkout:** expired screen fallback and polling recovery ([8701e7a](https://github.com/fluxisus/fluxis-sdk/commit/8701e7a70924b8784edbccf9eec1986578456439))
* **checkout:** fall back to ExpiredScreen when expiry outlasts polling ([55f797c](https://github.com/fluxisus/fluxis-sdk/commit/55f797c75530b1fc64f1f575bb73da4a8aa90402))
* **checkout:** fall back to ExpiredScreen when expiry outlasts polling ([43b5d2b](https://github.com/fluxisus/fluxis-sdk/commit/43b5d2b069c74a62faccb18e665fb636f71c4343))

## [0.5.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.4.0...react-sdk-v0.5.0) (2026-08-07)


### ⚠ BREAKING CHANGES

* **checkout:** CheckoutSession.return_url is now optional, matching what the backend actually sends. Consumers reading it as a required string will need to handle undefined.

### Features

* **checkout:** hold the completed screen when there is no merchant to return to ([#57](https://github.com/fluxisus/fluxis-sdk/issues/57)) ([78573df](https://github.com/fluxisus/fluxis-sdk/commit/78573dfc103111103d657611befc6dbf86fc9dd8))

## [0.4.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.3.0...react-sdk-v0.4.0) (2026-07-31)


### Features

* **checkout:** add wallet payment, with expired-retry and single-asset fixes ([e384bae](https://github.com/fluxisus/fluxis-sdk/commit/e384baef4e5dd64dd4549ea5894a579e7e805383))


### Bug Fixes

* **checkout:** repair expired retry, single-asset picker and wallet payment ([#48](https://github.com/fluxisus/fluxis-sdk/issues/48)) ([df4bb5a](https://github.com/fluxisus/fluxis-sdk/commit/df4bb5a096b9f8894730baa846843bb3b90bd745))

## [0.3.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.2.0...react-sdk-v0.3.0) (2026-07-28)


### ⚠ BREAKING CHANGES

* **release:** CheckoutSession.recipient_address is now optional. A session in the new selecting_asset status has no recipient address until the shopper picks an asset, so the previously required typing could not be honoured once that status existed. Consumers reading the field must narrow it before use.
* **checkout:** CheckoutSession.recipient_address is now optional. A session in the new selecting_asset status has no recipient address until the shopper picks an asset, so the previously required typing could not be honoured once that status existed. Consumers reading the field must narrow it before use.

### Features

* **checkout:** rework CheckoutWidget with QR-first asset selection ([#38](https://github.com/fluxisus/fluxis-sdk/issues/38)) ([a554361](https://github.com/fluxisus/fluxis-sdk/commit/a55436123900456a969b5b8c918caab6133d5e39))


### Continuous Integration

* **release:** target main so SDKs never publish from development ([#43](https://github.com/fluxisus/fluxis-sdk/issues/43)) ([2a6d6ca](https://github.com/fluxisus/fluxis-sdk/commit/2a6d6cabe0b0806e6aa0791ea6ef9f7cece40685))

## [0.2.0](https://github.com/fluxisus/fluxis-sdk/compare/react-sdk-v0.1.0...react-sdk-v0.2.0) (2026-07-01)


### Features

* **react:** checkout UI components + automated npm publish ([#21](https://github.com/fluxisus/fluxis-sdk/issues/21)) ([750121a](https://github.com/fluxisus/fluxis-sdk/commit/750121a04cb067b7d80ff194268b7f3cb832ec6e))
