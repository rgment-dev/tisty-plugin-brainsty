import type { FileFacts } from "tisty-api";
import { type Answers, refuses } from "../sdk/simulated.mjs";

// How the view asks Tisty for a file and its picture is told here, and in no other test.
const FACTS = "links.getFile";
const PICTURE = "links.getPreview";

const REFUSALS = ["denied", "missing", "failed"] as const;
type Refusal = (typeof REFUSALS)[number];

const isRefusal = (said: unknown): said is Refusal => REFUSALS.some((one) => one === said);

export const isFacts = (method: string): boolean => method === FACTS;
export const isPicture = (method: string): boolean => method === PICTURE;

/** The file a call is about. */
export const fileIn = (args: unknown): string => (args as { id: string }).id;

export const pictureAsked = (id: string) => [PICTURE, { id }] as const;

/** What Tisty answers with the facts of a file, or when it tells nothing of it. */
export const factsSaid = async (facts: FileFacts | null): Promise<unknown> => facts;

/** What Tisty answers with a picture, or for a file that has none. */
export const pictureSaid = async (image: string | null): Promise<unknown> =>
  image === null ? null : { image };

type Told<T> = (id: string) => T | Refusal | Promise<T | Refusal>;

/** What the simulated Tisty answers of each file: what it tells, or the name of its refusal. */
export function filesTold(how: {
  facts?: Told<FileFacts>;
  /** The picture as a data: address, or null for a file with none. */
  picture?: Told<string | null>;
}): Answers {
  const { facts, picture } = how;
  return {
    ...(facts && {
      [FACTS]: async ({ id }: { id: string }) => {
        const said = await facts(id);
        return isRefusal(said) ? refuses(said)() : said;
      },
    }),
    ...(picture && {
      [PICTURE]: async ({ id }: { id: string }) => {
        const image = await picture(id);
        if (isRefusal(image)) return refuses(image)();
        return image === null ? null : { image };
      },
    }),
  };
}

interface Heard {
  readonly method: string;
  readonly args?: unknown;
}

const askedOf = (is: (method: string) => boolean) => (calls: readonly Heard[]) =>
  calls.filter((one) => is(one.method)).map((one) => fileIn(one.args));

/** The files whose size and day were asked for, in order. */
export const factsIn = askedOf(isFacts);
/** The files whose picture was asked for, in order. */
export const picturesIn = askedOf(isPicture);
