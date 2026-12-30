# Synopsis

Realtime Speech-to-Text using Assembly AI and Google translations.

> [!CAUTION]
> Not production ready, it's a simple Proof of Concept.

> [!NOTE]
> You need to use Google Chrome to get translations through `window.Translator`.

## Install

```console
yarn install
```

Copy the config file and set your Assembly AI API key:

```console
cp SAMPLE.config.js config.js
```

## Local speech-to-text (TinyASR)

The `TinyASR (local)` option runs in the browser and needs no API key. The English
model (~35 MB) is downloaded from Hugging Face on first use, then cached.

If you already have a `config.js`, copy the `tinyasr` provider from `SAMPLE.config.js`.

The engine in `src/vendor/tinyasr` comes from [dkaraush/tinyasr](https://github.com/dkaraush/tinyasr)
(commit `c2e03f2`, Apache 2.0). Update it together with the model URLs.

## Run in dev mode

```console
yarn dev
```

# Author

@odelbos
