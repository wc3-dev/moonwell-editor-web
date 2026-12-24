# How the page works

Svelte 5 and TypeScript, built with Vite. The classes in the markup are UnoCSS's, with the theme's colours by name
(`uno.config.ts`).

## Modules

Each folder in `src/` is a module. What another module may use of it is what its `index.ts` exports.

| Module         | What it is                                                                  | May also use                                                       |
| -------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `controls`     | Dialogs, menus, boxes, the page's texts, how a subject plugs into the shell | The bridge's types                                                 |
| `bridge`       | The connection to the core, and a function for each message                 | Controls                                                           |
| `settings`     | The user's settings, hotkeys and themes, as the files in `.moonwell` say    | Controls, bridge                                                   |
| `lists`        | Every object's name, icon and folder, by kind, and a panel to pick one      | Controls, bridge, settings                                         |
| `mapView`      | Draws the map and what stands on it                                         | Bridge                                                             |
| `modelPreview` | One of the game's models, turning                                           | Controls, bridge, settings, map view                               |
| `fields`       | An object's fields: what each is, and the boxes that edit them              | Controls, bridge, settings, lists, model preview                   |
| `tooltips`     | An object's tooltip as the game shows it, and the editor of its texts       | Controls, bridge, settings, lists, fields                          |
| `objects`      | The object page: the tree, one object, and what is done with whole ones     | Controls, bridge, settings, lists, fields, model preview, tooltips |
| `terrain`      | The terrain page: the map in its view, and the tools that change it         | Controls, bridge, settings, lists, map view                        |
| `shell`        | Everything around the pages (below)                                         | Controls, bridge, settings                                         |

`src/modules.test.ts` has the same list, and fails on any other import. `src/editor.ts` is the one file that uses everything:
it lists the subjects. `src/main.ts` picks the connection and starts it.

## Subjects and the shell

The shell is everything around the pages: the title bar with back and forward, the header and its menu, the status bar, the
start page, the command palette, the settings, and opening, saving and closing. It knows no subject. A subject is a function
that takes the `Shell` and gives a `Subject`: its page, with what it has in the header, its commands, and what of it is
changed and not saved (`controls/subject.ts`). `editor.ts` calls each one.

- **A command** has an id, a name, its keys, and what it does. Once a subject has it, it is in the palette and in the list of
  hotkeys, and its key works while the subject's page shows. The id is its name in the user's `hotkeys.json`, so it never
  changes, and it has to be in that file's schema. Commands are listed in the order they have there, and the first of two that
  have the same key runs. Subjects may share one, such as `copy`: then it has the same name in each, and the one whose page
  shows runs.
- **What a subject has to say of the map**, such as how many custom objects it has, is a row in the settings' map tab (`facts`).
- **What one subject needs of another** it asks the shell for. `Shell.pick` has the user point at something on the map, and
  `Shell.showObject` goes to an object. A subject that can do it says so in its `Subject`; the types stand with the controls, so
  neither imports the other.
- **A place** is something the user looks at, such as an object. The subject hands it to `Shell.visit`, and back and forward go
  there again. What is to be as the user left it, such as how far it was scrolled, the place keeps itself (`leave`).
- **The window** has no title bar of its own: the page draws it, and works the window through the core (`shell/frame.svelte.ts`).
  When the user closes it, the page has to answer at once, and says when it may close. In a browser there is no window.

## Settings

The user's files are in `.moonwell` in their home. The core reads them, writes them and says when one has changed on disk; what
they mean is written here only. [settings.md](settings.md) and [themes.md](themes.md) describe them for the people who edit them.
**They are public:** a key is added, never renamed or removed.

- **People edit them too.** A change made on the page is edited into the file's latest text (`EditedFile`), so comments and
  order stay. A file with a mistake is never written to, and what was read last counts until it is mended.
- **A setting is a property of `settings`.** To add one, give it its key, its default and a check in `settings.svelte.ts`, and
  add it to `schemas/settings.schema.json` and to settings.md. Only what differs from the default is in the file.
- **A theme needs four colours.** `themes/fill.ts` works out the others. `themes/page.ts` puts them on the page as the CSS
  variables that the classes' colours are made of.
- **What the editor remembers by itself** is in `state.json` (`remember`), and never in the user's files.

Nothing flashes at the start. The page mounts nothing before it has the settings, and the theme is among them. The window shows
the background of the last theme (`shell/appearance.ts` keeps it) until the page says that it has painted (`Frame.appear`).

## The bridge

`part("objects").tree({ kind: "unit" })` sends `objects.tree` and gives the core's answer. A refused message throws a
`Refusal`, whose `code` says why and whose message can be shown. A page module sends only its own subject's messages.

The types come from the core's bridge package, which `package.json` links to in the repository beside this one, so a new
message is there as soon as the core has written it. Only the `bridge` module imports the package.

- **No queue.** The core runs what touches the map in the order it was sent.
- **The core says what changed.** After an edit, an undo or a redo it tells `map.changed`, with a version for each subject's
  part of the map. `FromMap` keeps the core's answers and asks again when the version is another one, so an edit does not have
  to say what is to be read again. What is the same in the new answer stays the same object (`keepSame`), so an edit draws
  anew only what it changed. What takes long to make, such as a model, follows a `$derived` of the values it is made from.
- **The core decides.** The page never works out from a text on screen what something is, and does not check first whether an
  edit is allowed: it sends it, and shows the refusal.

The connection is handed to the page: WebView2 in the app, a WebSocket to the core's development host in a browser
(`VITE_CORE=localhost:6000` for another address than `localhost:5174`).

## The map view

`MapView` (`mapView/mapView.ts`) draws the map with WebGL2 on a canvas of its own. It knows no page and no Svelte.

- **It has the only copy of the scene.** A page hands it what the core said, the whole map (`show`) or what an edit changed
  (`change`), and what the user wants to see (`layers`, `choose`, `outline`). It asks the view what is under the mouse (`under`).
- **An edit writes only what it changed.** What the ground is drawn by is on the card as textures, and an edit writes some of
  their rows (`gl/land.ts`). So are the copies of the models (`gl/batches.ts`, `gl/copies.ts`), and the light of the cliffs
  (`gl/seams.ts`). So nothing blinks, and a step of the brush takes some 20 ms on a map with 45,000 things (measured 2026-12-24).
- **The renderer can be made again at any time.** The graphics card may take the canvas's context away. `GlHost` then makes a
  new `MapRenderer` from the view's `Shown`, so everything it draws has to be in there.
- **It lives as long as the page does.** `attach` puts its canvas in an element, and it draws only while it is in one. What it
  has loaded stays, so coming back from another page shows the map at once.

`gl/renderer.ts` says what is drawn in which order; each layer has a file with its shaders. All of it goes into
`gl/target.ts`, which has four samples a pixel and shows on the canvas when the frame is done. Classic (`sd`) blends the
textures' colours as they are. Reforged and Definitive Edition light and blend in linear colour (`gl/canvas.ts`), and there
each solid surface gives the way it faces beside its colour, for the dark where surfaces meet. How the game draws was measured
in its own pictures: the comments say in which version, and which numbers are read from its files.

What a model shows is worked out in `mapView/model/`, from its file alone and without WebGL: which animation it plays, where
its bones are in each frame, how its layers look and what its emitters give off (`mapModel`). `gl/models.ts` draws the copies
of it, with `modelStore.ts` for what is on the card, `modelPass.ts` for the geosets, `castPass.ts` for their shadows and
`particles.ts` for the particles. Nothing is kept of a particle between frames: the clock says where each one is.

`ModelView` (`mapView/modelView.ts`) shows one model by itself on a small canvas, for the pages that let the user pick or look at
one. It draws with the same `ModelLayer`, so a model looks as it does on the map. A page may have only so many WebGL contexts:
`attach` gives a function that hands the context back, and it is to be called when the preview goes.

The effects of Reforged and Definitive Edition (fires, runes, glows) are files of another program, PopcornFX, whose format
is closed. `model/effectParts.ts` describes those most used anew, as particles fitted to pictures of Definitive Edition, by the
names of their files, and `model/effects.ts` puts them into the models. An effect without a description is not drawn. A model
that would show nothing without one is drawn as Classic has it, much fainter.

What is solid is drawn before what blends. Among what blends the order counts, and is the game's (`gl/turns.ts`).

A texture unit belongs to one thing, so a pass does not undo another's:

| Units  | What is read there                                                             |
| ------ | ------------------------------------------------------------------------------ |
| 0 to 6 | The layer's own. Each binds the first; what loads between frames is made there |
| 7      | The sun's shadow map                                                           |
| 8      | The pathing                                                                    |
| 9      | The cliffs' joined normals                                                     |
| 10     | The dark outside the playable area, and Classic's baked shadows                |
| 11, 12 | The sky's two cube maps                                                        |
| 13     | The table of how much a surface mirrors                                        |
| 14, 15 | A model's copies, and the list of those a view sees                            |

WebGL refuses to draw into a texture that a program in use could read, so passes read the target's copies.

A whole map in Definitive Edition is ten million triangles a frame. What makes that slow is seldom the graphics card, but what
it is told:

- **Write to it rarely, and much at once.** Each write costs the browser some 40 microseconds, however little it writes, and has
  it look again at every draw that reads the buffer. What a model's copies are is written once. Which of them a view sees goes
  in one write (`gl/copies.ts`), and only once the view has moved (`gl/sight.ts`).
- **Set few uniforms a draw.** What a layer is goes in one (`gl/posed.ts`).
- **Draw nothing twice.** Only the shadows need another view, and their shaders work out nothing but how far away things are.
- **`flat` between the shaders** is as fast as the rest only because of `takeFirstCorner` (`gl/host.ts`).

## The terrain page

`TerrainEditor` (`terrain/terrain.svelte.ts`) is the page without its markup. It is put together from parts that each do one
thing (`Kit` is what they share):

- **`DrawnMap` keeps the view in step with the core.** It asks for the whole map once, and after an edit, an undo or a redo for
  what has changed since. It asks for one thing at a time, so edits that come faster than they are drawn are drawn together.
  `caughtUp` ends once the last one shows.
- **What the user works with** knows nothing of the mouse: the tools and how each is set (`Tools`), what is chosen (`Chosen`),
  what is being pasted (`Clip`), and what the map has to offer them (`Offers`).
- **A hand is what the left button does** (`hands/`): it paints, chooses and drags, places, draws regions, pastes. `Mouse` hands
  each press to the one in use, and what that gives back follows the mouse until the button is up. A new tool that drags is a
  new hand.
- **What is done with what is chosen** (`ThingActions`, `MarkActions`) is the same for a key, a button and the menu.
- **The panels beside the map** (`docks/`) show how the tools in hand are set, and **the dialogs** (`dialogs/`) are for what
  changes the whole map and for the properties of things. Both are made of the rows in `parts/`.
- **A dialog keeps what the user changed and nothing else**, and shows the map's own values for the rest. It sends all of it in
  one message, so it is one undo, and stays open with what is wrong when the core refuses it.

## What is typed

A box keeps what is typed into it in a `Draft` until it is sent, and registers itself for as long (`typing`). A save, and opening
another map, call `sendTyped` first, so nothing typed is lost.

## Texts

Every text the page writes is in `controls/strings.json`, by a key named for where it shows. A test fails on a key that is
missing, not used, or filled with other values than its text has. The names of what the page is made with are in
`shell/About.svelte`: add a new package there, with its licence.

Comments that name a person and a date, such as "(mdlsvensson, 2026-10-29)", are decisions: ask before going against one.

## Tests

They run without a core. `bridge/testing.ts` has two stand-ins:

- `editAUnit()` answers from a conversation the real core was recorded in (the bridge package's `samples/`), as do the others
  beside it. `src/editor.test.ts` walks through the whole page with it.
- `FakeCore` answers what the test says.

`shell/testing.ts` starts the whole shell on a `FakeCore`, with the files of a `.moonwell` folder that the test writes
(`showWindow`). `terrain/desk.svelte.testing.ts` opens the terrain page on a small flat map, with a mouse whose place on the page
is its place on the map (`openTerrain`).

A test of anything that shows needs `// @vitest-environment jsdom` as its first line.
