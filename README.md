# Brainsty

Tisty's official plugin that draws the network: your tasks and documents as a
living graph, joined by the links between them. It ships with the installer,
turned on; turn it off and Tisty goes on without the view.

- Walk the network with the arrows, the mouse or the search, and open what you
  find.
- Filter it by kind, state, date or tag.
- Pick a node to read its card: what it is, what points at it and what Tisty
  thinks is alike.

It only reads. What it keeps is four choices of yours: whether the graph turns,
whether its travellers and the agents' files show, and whether the legend is open.
The search and the filters start anew each time.
What you add or link while it is open shows the next time you open it; the names
and colours of your folders and lists change at once. It never reaches the internet.

## What is where

Read `manifest.json` first: what the plugin is, what it adds to Tisty and each
permission it asks for, with its reason.

```text
manifest.json     what it is, what it adds and what it asks for
CHANGELOG.md      what changes in each version, for whoever uses it
guide.md          what an assistant reads of it, and guide.en.md and guide.fr.md
locales/          what Tisty says of it without opening it, by language
src/
  view.ts         the page: reads the network and gives the view all it may do
  view.css        how it looks, over what sdk/look.css gives
  ui/             the panels: draw what they are given, and never call Tisty
  ui/graph/       the graph itself, on canvases: sigma, and what is drawn over it
  api/            the calls to Tisty, by name
  core/           its own rules, with no screen: what is hidden, found, alike, and
                  where each node goes, which a worker works out
  words/          what its pages say, by language
tests/            unit, integration and e2e run in Node; those beside them, with
                  Vitest
sdk/              how it talks to Tisty and looks like it: do not edit it
package/          what the build leaves, out of git
```

There is no `src/index.ts`: nothing of it runs behind the window.

## How it acts

1. Tisty opens `view.html` and keeps it covered until the page asks for the
   network. `src/view.ts` asks for it and for what you left chosen.
2. `src/ui/network.ts` draws the panels and holds what you do on them: what is
   picked, searched and filtered. `src/core/seeing.ts` works out what is seen with
   that. Each change draws the panels again and tells the graph only what is other
   now, so the cursor stays where you write.
3. `src/ui/graph/graph.ts` builds the canvas while a worker, `src/core/layout.worker.ts`,
   finds the place of each node. It moves them as the worker tells.

The page is always in one of four states: reading, with nothing to draw, with the
network, or saying why it could not be read, with a button to try again.

## What comes from Tisty

Tisty still has a brain of its own, and this plugin was made from it. Until that
one goes, these are twins of its
[`app/src/ui/brainsty`](https://github.com/rgment-dev/Tisty/tree/main/app/src/ui/brainsty), and a fix in
one is due in the other: `src/ui/graph/`, and in `src/core/` the layout, the shape, the filters, the
guesses and the zoom. The drawing of the wait is the one Tisty shows over the
page, and nothing holds them equal: look at both when one changes.

## Its libraries

[Sigma](https://www.sigmajs.org) draws thousands of nodes on WebGL without holding
the page, and [graphology](https://graphology.github.io) with ForceAtlas2 lays
them out: both would take long to make again, and worse. The build changes the
shaders of sigma so the globe turns, in `src/ui/graph/globe-shader.ts`. All are
MIT, and `package/NOTICES.txt` carries their notices. The panels use none.

## Work on it

You need [Node](https://nodejs.org) 22.18 or later, and Edge or Chrome. You do not need
Tisty's code.

```sh
npm ci
npm run build    # leaves the plugin in package/, which is not kept in git
npm run check    # everything a plugin has to pass, with its tests
npm run test:window    # those beside them, with Vitest
```

Tisty does not install this one from its folder: its id is kept for the one Tisty signs.
To see it in the app, take a clone of [Tisty](https://github.com/rgment-dev/Tisty), leave
`package/` there as `core-plugins/brainsty/package`, take `brainsty` out of
`app/src-tauri/officials.json`, and build it with `TISTY_FLAGS=plugins`.

What comes from Tisty is `sdk/`, and nobody edits it here. `npm run update` brings the
last one Tisty published, with its types, its rules and the languages it speaks: run
`npm run check` after it, which says what this plugin still lacks.

The rules for whoever changes it, people and coding agents alike, are in
[AGENTS.md](AGENTS.md).

## Make a new version

A version is published once: to change anything, make another.

1. **Raise the number,** in a branch, with what changes. The first line writes it in
   `package.json` and its lock; write the same one in `version`, in `manifest.json`, and
   say what changes in `CHANGELOG.md`, under `## 1.2.3`: each new permission, each new
   site it talks to and all that it does in another way.

   ```sh
   npm version 1.2.3 --no-git-tag-version
   npm run check
   ```

2. **Bring it to `main`** with a pull request, and wait for *Check* to end well on `main`
   itself. It runs the tests, and nobody runs them again after it.
3. **Tag that same commit,** once every check it has is green:

   ```sh
   git switch main
   git pull
   git tag v1.2.3
   git push origin v1.2.3
   ```

4. **Propose it in Tisty,** with a pull request that changes two files of
   `community-plugins/rgment-dev/brainsty/`: `manifest.json`, byte for byte the one of
   that tag, and `source.json`, with the commit, the number of this repository and the
   number of its account. These say the three, in that order:

   ```sh
   git rev-parse "v1.2.3^{commit}"
   gh api repos/rgment-dev/tisty-plugin-brainsty --jq '.id, .owner.id'
   ```

   [Its guide](https://github.com/rgment-dev/Tisty/blob/main/community-plugins/README.md)
   says how to write that pull request, with images or a video of the plugin. Nothing is
   skipped for being Tisty's own: a first version waits for the label `plugin: run`, and
   every one passes the same checks.
5. **Approve the signature** in
   [tisty-plugins](https://github.com/rgment-dev/tisty-plugins/actions), once it has
   built and checked it. It makes the only `.zip` there is.
6. **Take it into the installer** of the next Tisty: `app/src-tauri/officials.json` names
   the version it carries, with the SHA-256 of that `.zip`.

## License

[MIT with the AI Reciprocity Terms 1.0](LICENSE). `sdk/` is the template's, and
stays under MIT alone.

Some of its pieces began in Tisty's own window, which is
AGPL-3.0-only; its author gives these copies under this license. The icons are
Lucide's and Feather's: [icons-notice.txt](icons-notice.txt).

The French words began in the translation of Tisty by
[sebasconvert-tech](https://github.com/sebasconvert-tech).

AI reciprocity (training, research, and study): see [ART.md](ART.md).
