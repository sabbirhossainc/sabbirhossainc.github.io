# Changelog

## [2.1.0](https://github.com/sabbirhossainc/sabbirhossainc.github.io/compare/v2.0.0...v2.1.0) (2026-12-28)


### Features

* **admin:** adopt the console look and serve the admin at its host's root ([#39](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/39)) ([154bdf5](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/154bdf50284b842de65757941b37e669eef05781))
* **admin:** allow an email address in the résumé PDF ([#13](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/13)) ([2a8b933](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/2a8b9331e8801b73a953561b979271981ba88b20))
* **admin:** dashboard loading skeleton, card image upload, résumé phone, View site link ([#17](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/17)) ([418305c](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/418305c79ed610319bf4b1224aa1f186e3090eec))
* **admin:** split the admin into its own app ([#29](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/29)) ([14ccad4](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/14ccad41bc9e3faa3d87d8231c8874ea04e3d110))
* favicons, profile photo and a hero band layout ([#23](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/23)) ([8e90bb4](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/8e90bb4df2a9ff1945c734672b1ae1f3cf1fcd80))
* **social:** add Instagram as a social link platform ([#33](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/33)) ([c7ec114](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/c7ec114a1c4308d72bed0f784d21645a7d50c6a2))
* **theme:** adopt the brand theme, typography and gradient CTAs ([#34](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/34)) ([7642c0b](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/7642c0bf8edf847fd14ce27513dbe62e89ab8394))
* **theme:** light-mode glass cards and Contact nav highlight ([#20](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/20)) ([f62b259](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/f62b2591e40a530e8503978beb06f50f895e5d4a))
* **theme:** replace the header logo with the Sh monogram ([#36](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/36)) ([25f70a0](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/25f70a0b3e7f352bdd27bf3e1d6d74ec6f691473))
* update Bengali font to Anek Bangla and enhance site backdrop with grid mask ([#37](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/37)) ([e32d69e](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/e32d69e8d0ccc2a058cf244cbc796ea53491efb5))
* update workflows to weekly schedules and adjust documentation accordingly ([#46](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/46)) ([0e8cb4e](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/0e8cb4e54c6b9dcce478b3a9a56030bcaf9765f7))


### Bug Fixes

* **admin:** explain refused uploads in a toast instead of a server error ([#19](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/19)) ([2cafe17](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/2cafe1724bb9c61db037ac5c3c2877c8d3724d22))
* **ci:** deploy the admin with its own Vercel token and scope ([#31](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/31)) ([fade0da](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/fade0da4b111d8bd27212867fd453841d64dde19))
* **ci:** fail the deploy when vercel deploy fails, upload as one archive ([#18](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/18)) ([feec4af](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/feec4af8984b070310a24f9e8ec56699ada0f90c))
* **ci:** install a pinned age 1.4 so backups can encrypt to post-quantum keys ([#21](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/21)) ([f3c344c](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/f3c344ce1013d8c4c30125772a92face3b763d13))
* **theme:** give featured project cards room in the home column ([#15](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/15)) ([4d01d8f](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/4d01d8f9e42eaf4f89c921883276c123e6966a47))

## [2.0.0](https://github.com/sabbirhossainc/sabbirhossainc.github.io/compare/v1.0.0...v2.0.0) (2026-12-10)


### Features

* **admin:** GitHub import and sync, deploy status, own-events analytics and Umami ([19586d8](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/19586d83bd676bcbe089a5c56af97dca286b858f))
* **admin:** owner-only admin core with GitHub sign-in, generic CRUD and résumé upload ([d82ec76](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/d82ec762722d1319e0707097713f56fbbee50d2c))
* **admin:** required second factor with TOTP, passkeys, backup codes and re-verification ([59d7674](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/59d76749c85ddd8a439b602d819e92ccb7bd8617))
* **admin:** serve the admin from its own host ([#2](https://github.com/sabbirhossainc/sabbirhossainc.github.io/issues/2)) ([bf577ca](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/bf577ca72c0b4329687b4bb24ed3ff1d79635654))
* **ci:** workflows for checks, previews, deploy, backups and schedules ([1de5c80](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/1de5c809db726cfcb2afb0d05e1558d647f8a469))
* **db:** Drizzle schema, first migration and idempotent CV seed ([522a6aa](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/522a6aa9d742741b6d5497c924b12302fd9dd0f1))
* **i18n:** Bangla at /bn ([ec07667](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/ec076677525f820d86239130af1c52b6e3559d64))
* **quality:** a11y checks, sitemap and robots, security headers, Lighthouse CI and restore drill ([a56c026](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/a56c026ab7a78a857c77d9a6e9aed1c487c5d35e))
* **sdk:** portfolio SDK core, contracts 1.0.0, Drizzle adapters, boundaries ([e9517f8](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/e9517f855f0728b59d4bbed10a9fa14bb17f8a1a))
* **web:** design system tokens, fonts, theme and flag-aware site shell ([65abc2b](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/65abc2ba8319c9774763675ec3bc53316e525286))
* **web:** growth pages behind flags, coming-soon template and home blocks ([751f500](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/751f50023fb5ed2edb8824e872fd24dc5edd0e4b))
* **web:** launch pages, default theme package, loaders and theme registry ([ea89714](https://github.com/sabbirhossainc/sabbirhossainc.github.io/commit/ea8971480e48bb30e3841c2267d6dd3b7d71dd59))
