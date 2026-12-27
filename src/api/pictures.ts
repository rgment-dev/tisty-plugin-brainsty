import { call } from "../../sdk/bridge.ts";

const made = new Map<string, Promise<string>>();
const lacking = new Set<string>();
const here = new Set<string>();

export const lacksPicture = (reference: string): boolean => lacking.has(reference);

type Lane = <T>(ask: () => Promise<T>) => Promise<T>;

/** One at a time and the latest first, so what is asked for now never waits behind what was left. */
function lane(): Lane {
  const waiting: (() => void)[] = [];
  let isAsking = false;
  const askLatest = () => {
    if (isAsking) return;
    const ask = waiting.pop();
    if (!ask) return;
    isAsking = true;
    ask();
  };
  return (ask) =>
    new Promise((done, refuse) => {
      waiting.push(() => {
        ask()
          .then(done, refuse)
          .finally(() => {
            isAsking = false;
            askLatest();
          });
      });
      askLatest();
    });
}

const thumbnails = lane();
const picked = lane();

const askedBy = (turn: Lane, reference: string): Promise<string> => {
  const asked = turn(() => call("links.getPreview", { id: reference })).then((said) => {
    if (!said) throw new Error("no picture");
    return said.image;
  });
  asked.then(
    () => {
      here.add(reference);
      made.set(reference, asked);
      lacking.delete(reference);
    },
    () => {
      if (made.get(reference) !== asked) return;
      made.delete(reference);
      lacking.add(reference);
    },
  );
  made.set(reference, asked);
  return asked;
};

export const pictureOf = (reference: string): Promise<string> =>
  made.get(reference) ?? askedBy(thumbnails, reference);

/** The one the person just pressed goes ahead of the thumbnails: Tisty brings one from the cloud for each press, to the first that asks. */
export const pictureNow = (reference: string): Promise<string> =>
  (here.has(reference) && made.get(reference)) || askedBy(picked, reference);
