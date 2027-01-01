# Imageworks

A free online photo editor that works like Photoshop: https://imageworks.jakeralph.co.uk

It runs entirely in your browser, with no server and no account. Your work is saved on your own computer.

## Use it from your AI

The [MCP server](mcp/README.md) lets your own AI make pictures here and save them as PSD and PNG.

## Run it

```
npx wrangler dev
```

There is no build step. The site is the `public/` folder.

## Licences

Imageworks is MIT licensed. Bundled parts keep their own licences: see `public/fonts/NOTICE.txt`, `public/emoji/NOTICE.txt`, `public/overlays/NOTICE.txt`, `public/cut/NOTICE.txt` and the header of `public/psdlib.js`. Stock photos are from Poly Haven (CC0) and NASA (public domain).
