# How the page works

Svelte 5 and TypeScript, built with Vite. The classes in the markup are UnoCSS's, with the theme's colours by name
(`uno.config.ts`).

## Modules

Each folder in `src/` is a module. What another module may use of it is what its `index.ts` exports.

| Module     | What it is                                                        | May also use                    |
| ---------- | ----------------------------------------------------------------- | ------------------------------- |
| `controls` | Dialogs, the page's texts, and how a subject plugs into the shell | The bridge's types              |
| `bridge`   | The connection to the core, and a function for each message       | Controls                        |
| `lists`    | Every object's name, icon and folder, by kind                     | Controls, bridge                |
| `fields`   | What a field is, and the box that edits it                        | Controls, bridge, lists         |
| `objects`  | The object page: the tree, and one object's fields                | Controls, bridge, lists, fields |
| `shell`    | The header, the status bar, the keys, and opening and saving      | Controls, bridge                |

`src/modules.test.ts` has the same list, and fails on any other import. `src/editor.ts` is the one file that uses everything:
it lists the subjects. `src/main.ts` picks the connection and starts it.

## Subjects and the shell

The shell knows no subject. A subject is a function that takes the `Shell` and gives a `Subject`: its page and its commands
(`controls/subject.ts`). `editor.ts` calls each one.

A command has an id, which is its name in the user's `hotkeys.json`, a name, its keys, and what it does. The command of the
page that shows comes before one of the shell with the same key.

## The bridge

`part("objects").tree({ kind: "unit" })` sends `objects.tree` and gives the core's answer. A refused message throws a
`Refusal`, whose `code` says why and whose message can be shown. A page module sends only its own subject's messages.

The types come from the core's bridge package, which `package.json` links to in the repository beside this one, so a new
message is there as soon as the core has written it. Only the `bridge` module imports the package.

- **No queue.** The core runs what touches the map in the order it was sent.
- **The core says what changed.** After an edit, an undo or a redo it tells `map.changed`, with a version for each subject's
  part of the map. `FromMap` keeps the core's answers and asks again when the version is another one, so an edit does not have
  to say what is to be read again.
- **The core decides.** The page never works out from a text on screen what something is, and does not check first whether an
  edit is allowed: it sends it, and shows the refusal.

The connection is handed to the page: WebView2 in the app, a WebSocket to the core's development host in a browser
(`VITE_CORE=localhost:6000` for another address than `localhost:5174`).

## What is typed

A box registers itself while it holds something typed that is not sent (`typing`). A save, and opening another map, call
`sendTyped` first, so nothing typed is lost.

## Texts

Every text the page writes is in `controls/strings.json`, by a key named for where it shows. A test fails on a key that is
missing, not used, or filled with other values than its text has.

Comments that name a person and a date, such as "(mdlsvensson, 2026-10-29)", are decisions: ask before going against one.

## Tests

They run without a core. `bridge/testing.ts` has two stand-ins:

- `editAUnit()` answers from a conversation the real core was recorded in (the bridge package's `samples/`).
  `src/editor.test.ts` walks through the whole page with it.
- `FakeCore` answers what the test says.

A test of anything that shows needs `// @vitest-environment jsdom` as its first line.
