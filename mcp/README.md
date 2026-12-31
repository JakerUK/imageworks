# Imageworks MCP

Lets your own AI make thumbnails in Imageworks. Give it a reference, your pictures or just an idea, and get back an editable PSD and a PNG. Everything stays a separate layer: a dashboard or chart is built from its parts, so you can move the arrow, the text or the graph on its own.

It runs on your computer and drives the editor in a hidden Chrome or Edge window. Nothing is uploaded by Imageworks, and no AI is added to it. It does not generate pictures: it uses your files, the built-in stock photos, shapes, emoji and text. Your AI provider sees what you give it and the previews.

## Set up

You need [Node.js](https://nodejs.org) 18 or newer and Chrome or Edge.

```
git clone https://github.com/JakerUK/imageworks
cd imageworks/mcp
npm install
claude mcp add imageworks -- node "<full path>/imageworks/mcp/server.mjs"
```

Any other AI app that runs local MCP servers can use the same `node .../server.mjs` command.

Then ask, for example: "Make a YouTube thumbnail like reference.png using me.jpg, and save it to my Desktop."

The server can read the pictures and PSD files your AI points it at, and writes the PSD and PNG to the folder it is told to. It will not replace a file unless asked.

## Test

`npm test` builds a design, changes it, saves it, reopens it and cuts out a picture.
