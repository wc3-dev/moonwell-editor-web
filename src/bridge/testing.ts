/** Cores for the page's tests, in place of the real one at the other end of the connection. */
import { isDeepStrictEqual } from "node:util";
import type { ErrorCode } from "@wc3-dev/moonwell-editor-bridge";
import sample from "@wc3-dev/moonwell-editor-bridge/samples/edit-a-unit.json";
import type { Connection } from "./connection.ts";

type Told = { event: string; payload: unknown };
type Asked = { command: string; args: unknown };
type Reply = { ok: boolean; result?: unknown; error?: { code: string; message: string } };

/** What a core does with a message: what it tells first, and its reply. */
type Answer = Reply & { told?: Told[] };

/** A core that answers what the test says. */
export class FakeCore implements Connection {
  readonly files = "http://core";
  /** The messages the page sent. */
  readonly asked: Asked[] = [];
  /** Those the test has no answer for. */
  readonly unanswered: Asked[] = [];
  readonly #answer: (asked: Asked) => Answer | undefined;
  #receive: (text: string) => void = () => {};
  /** Breaks the connection. */
  lose = () => {};

  constructor(answer: (asked: Asked) => Answer | undefined) {
    this.#answer = answer;
  }

  /** The names of the messages the page sent. */
  get names(): string[] {
    return this.asked.map((each) => each.command);
  }

  listen(receive: (text: string) => void, lost: () => void): void {
    this.#receive = receive;
    this.lose = lost;
  }

  send(text: string): void {
    const { id, command, args } = JSON.parse(text);
    const asked = { command, args };
    this.asked.push(asked);
    const answer = this.#answer(asked);
    if (!answer) this.unanswered.push(asked);
    const { told = [], ...reply } = answer ?? refused("failed", `Nothing answers ${text}`);
    setTimeout(() => {
      this.tell(...told);
      this.#receive(JSON.stringify({ id, ...reply }));
    });
  }

  /** Tells the page something on the core's own. */
  tell(...told: Told[]): void {
    for (const each of told) this.#receive(JSON.stringify(each));
  }
}

/** The reply of a message that worked. */
export function answered(result: unknown = null, ...told: Told[]): Answer {
  return { ok: true, result, told };
}

/** The reply of a message the core refused. */
export function refused(code: ErrorCode, message = `Refused: ${code}`): Answer {
  return { ok: false, error: { code, message } };
}

/**
 * A core that answers as the real one did in a recorded conversation (the bridge package's `samples/`), so a test sees what
 * the core sends and not what its writer believes it sends. In this one a map is opened, and a Footman's hit points are
 * set, undone, set again and saved. The page must do what changes something in the recording's order; what it only reads in
 * between it may ask in any order, as often as it likes.
 */
export function editAUnit(): FakeCore {
  const start: Told[] = [];
  const exchanges: (Asked & { answer: Answer })[] = [];
  let told = start;
  let asked: Asked | undefined;
  for (const line of sample as (Told | Asked | Reply)[]) {
    if ("event" in line) told.push(line);
    else if ("command" in line) {
      asked = line;
      told = [];
    } else if (asked) exchanges.push({ ...asked, answer: { ...line, told } });
  }

  const changes = (exchange: { answer: Answer }) => exchange.answer.told?.length !== 0;
  // The last exchange that changed something: the page is between it and the next one.
  let at = -1;
  const core = new FakeCore((wanted) => {
    const next = exchanges.findIndex((exchange, index) => index > at && changes(exchange));
    const found = exchanges.findIndex(
      ({ command, args }, index) => index > at && isDeepStrictEqual({ command, args }, wanted),
    );
    if (found < 0 || (next >= 0 && found > next)) return undefined;
    if (found === next) at = found;
    return exchanges[found]?.answer;
  });
  setTimeout(() => core.tell(...start));
  return core;
}
