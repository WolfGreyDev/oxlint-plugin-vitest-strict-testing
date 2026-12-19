# Changelog

## [1.0.4](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/compare/v1.0.3...v1.0.4) (2026-12-19)


### Bug Fixes

* **no-internal-vi-mock:** prevent ESM cache poisoning across all mock methods and signatures ([4591b56](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/4591b56b6bb061802c81c16cb1640d8e16275880))

## [1.0.3](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/compare/v1.0.2...v1.0.3) (2026-12-17)


### Bug Fixes

* **utils:** normalize test file detection, string-safe comment stripping, and memoize glob regex ([69b05ae](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/69b05ae91bd3ae4b24797016a6d1111818c77bc9))

## [1.0.2](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/compare/v1.0.1...v1.0.2) (2026-12-17)


### Bug Fixes

* **config:** resolve global plugin settings across all rules ([8b8b909](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/8b8b9091809626e5b9a4e3499abc5ce15d61a22f))
* **no-internal-vi-mock:** support template literals in module specifiers ([bacdbf1](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/bacdbf16074ebcdfaa0a8113853d45eedfb5219f))
* **utils:** prevent directory substring collision in test path resolution ([b8dba16](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/b8dba16390d46f725ca92a9e80f8bfd9b24d5e82))

## [1.0.1](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/compare/v1.0.0...v1.0.1) (2026-12-17)


### Bug Fixes

* update repository URL casing to match GitHub provenance ([c268bfd](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/c268bfd21b89bada2ae233ed140b3775b6c71b6e))
* update repository URL casing to match GitHub provenance ([001dc5b](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/001dc5b51a757cf489e82f075c0a463a7d61d6a9))

## 1.0.0 (2026-12-16)


### Features

* register vitest strict testing rules in plugin entrypoint ([8d9a658](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/8d9a658ace0b26b816db4ae46fd0f255a8d4b898))
* **rules:** implement global-mock-cleanup rule and tests ([2604381](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/26043812e69220a5ef934bb8a241c31d5acbf14c))
* **rules:** implement no-empty-describe rule and tests ([5a42d66](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/5a42d6640e49954de6da4b94993c97bc18e2ca27))
* **rules:** implement no-internal-vi-mock rule and tests ([6de6207](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/6de6207f1496c85249ce4abc9073b9a9c1c6651a))
* **rules:** implement no-root-level-tests rule and tests ([3b3d7ce](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/3b3d7cee2969cbb421035e0460cdfd425262ad0e))
* **rules:** implement require-describe-per-function rule and tests ([d50d6cd](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/d50d6cdcba4fc0faac092169c3845ba31952a368))
* **rules:** implement require-function-for-describe rule and tests ([96492cc](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/96492cc62688f6a7777dfd622a453a8fbdedf7ee))
* **rules:** implement require-gelly-source-file rule and tests ([71a5300](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/71a5300f224c4230f3fdba637a3961ba3d5e885c))
* **rules:** implement require-root-describe-match-file rule and tests ([c34ab68](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/c34ab6896dab11f6efeadb2a5c03e78a5ebbbe02))
* **rules:** implement require-source-file rule and tests ([e55f98b](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/e55f98b5fa54b41caab0c9b2fcc9a9432d9454d3))
* **rules:** implement require-test-file rule and tests ([3e1b009](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/3e1b009aaaf7570afea0b670e23e1c6056146cf0))
* **utils:** implement ast guards, path resolvers, and config utilities ([5fbe701](https://github.com/WolfGreyDev/oxlint-plugin-vitest-strict-testing/commit/5fbe7014141a68a861e1757b535fa0567f136d88))
