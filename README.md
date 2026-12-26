# Brainsty

Your tasks and documents in [Tisty](https://www.tisty.app/), drawn as a living
network joined by the links between them.

- Move through it with the mouse, the arrows or the search, and open what you find.
- Filter it by kind, state, date or tag.
- Choose a point to see what it is, what points at it and what Tisty finds alike.

It is one of Tisty's official plugins, and comes with it, turned on.

## Your data

- It only reads your tasks and documents. It changes none of them.
- It remembers how you left the view: whether it turns, whether its lights and the
  agents' files show, and whether the legend is open.
- It never connects to the internet.

What you add or link while the network is open appears the next time you open it.

## Its libraries

- [Sigma](https://www.sigmajs.org) draws the network. The build changes its shaders in
  `src/ui/graph/globe-shader.ts`, so that the globe can turn.
- [Graphology](https://graphology.github.io), with ForceAtlas2, finds the place of each
  point.

All of them are MIT, and `package/NOTICES.txt` includes their notices.

## Develop

Requires [Node.js](https://nodejs.org) 22.18 or later, and Edge or Chrome for the
tests.

```sh
npm ci
npm run build    # builds the plugin in package/
npm run check    # runs the tests and every check of the directory
npm run test:window    # tests the window, with Vitest
npm run update   # brings the latest sdk/
```

Tisty reserves the id of this plugin, so **Install it from its folder** does not
accept it. To see it in the app,
[build Tisty with it](https://github.com/rgment-dev/Tisty/blob/main/CONTRIBUTING.md#the-official-plugins).

## The code

| Where | What it has |
| :-- | :-- |
| `manifest.json` | What the plugin adds and each permission, with its reason |
| `src/view.ts` | The page: reads the network and draws it |
| `src/core/layout.worker.ts` | The place of each point, worked out apart from the page |
| `guide*.md` | What an assistant reads about the plugin |
| `src/ui/` | What is drawn. It never calls Tisty. |
| `src/api/` | The calls to Tisty |
| `src/core/` | The plugin's own rules, with no screen and no Tisty |
| `src/words/`, `locales/` | The texts, in each language |
| `sdk/` | Comes from Tisty. Do not edit it. |

Before changing anything, read [AGENTS.md](AGENTS.md). To make your own plugin,
start with [Create your first plugin](https://plugins.tisty.app/first-plugin).

## Publish a version

It goes through the same review as any other plugin.

1. [Propose it](https://plugins.tisty.app/propose) the first time, or publish a
   [new version](https://plugins.tisty.app/versions). Its folder is
   `community-plugins/rgment-dev/brainsty/`.
2. Approve its signature in
   [tisty-plugins](https://github.com/rgment-dev/tisty-plugins/actions).
3. [Fix the version](https://github.com/rgment-dev/Tisty/blob/main/CONTRIBUTING.md#the-official-plugins)
   that the next Tisty includes.

## License

[MIT with the AI Reciprocity Terms 1.0](LICENSE). `sdk/` is the template's, and
stays under MIT alone.

Some of its pieces began in Tisty's own window, which is
AGPL-3.0-only; its author gives these copies under this license. The icons are
Lucide's and Feather's: [icons-notice.txt](icons-notice.txt).

The French words began in the translation of Tisty by
[sebasconvert-tech](https://github.com/sebasconvert-tech).

AI reciprocity (training, research, and study): see [ART.md](ART.md).
