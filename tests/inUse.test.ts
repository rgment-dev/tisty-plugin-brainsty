import { beforeEach, describe, expect, it, vi } from "vitest";

const call = vi.hoisted(() => vi.fn());
vi.mock("../sdk/bridge.ts", () => ({ call }));

import { lacksPicture, pictureNow, pictureOf as serve } from "../src/api/pictures.ts";
import { fileIn, pictureAsked, pictureSaid } from "./files.ts";

beforeEach(() => {
  call.mockReset();
});

describe("the pictures asked of Tisty", () => {
  it("asks for each picture once and hands the same one to everyone", async () => {
    call.mockImplementation(() => pictureSaid("data:one"));

    expect(await Promise.all([serve("one.png"), serve("one.png")])).toEqual([
      "data:one",
      "data:one",
    ]);
    expect(call.mock.calls).toEqual([pictureAsked("one.png")]);
  });

  it("asks for one at a time, and for the latest first as each one comes", async () => {
    const coming = new Map<string, (said: Promise<unknown>) => void>();
    call.mockImplementation(
      (_: string, args: unknown) => new Promise((done) => coming.set(fileIn(args), done)),
    );
    const shown = ["a.png", "b.png", "c.png", "d.png"].map(serve);
    expect([...coming.keys()]).toEqual(["a.png"]);

    for (const [at, id] of ["a", "d", "c", "b"].entries()) {
      await vi.waitFor(() => expect(coming.size).toBe(at + 1));
      expect([...coming.keys()].at(-1)).toBe(`${id}.png`);
      coming.get(`${id}.png`)?.(pictureSaid(`data:${id}`));
    }

    expect(await Promise.all(shown)).toEqual(["data:a", "data:b", "data:c", "data:d"]);
  });

  it("goes on with the next picture when one is refused", async () => {
    call.mockRejectedValueOnce(new Error("refused")).mockImplementation(() => pictureSaid("data:next"));

    const shown = await Promise.allSettled(["e.png", "f.png", "g.png"].map(serve));

    expect(shown.map((one) => one.status)).toEqual(["rejected", "fulfilled", "fulfilled"]);
  });

  it("asks again after a refusal, and forgets the lack once the picture comes", async () => {
    call.mockRejectedValueOnce(new Error("refused")).mockImplementation(() => pictureSaid("data:two"));

    await expect(serve("two.png")).rejects.toThrow("refused");

    expect(lacksPicture("two.png")).toBe(true);
    await expect(serve("two.png")).resolves.toBe("data:two");
    expect(lacksPicture("two.png")).toBe(false);
  });

  it("says which file got no picture, so its node keeps its icon", async () => {
    call.mockImplementationOnce(() => pictureSaid(null)).mockImplementation(() => pictureSaid("data:has"));

    await expect(serve("none.svg")).rejects.toThrow("no picture");
    await serve("has.svg");

    expect([lacksPicture("none.svg"), lacksPicture("has.svg")]).toEqual([true, false]);
  });

  it("refuses an answer that is no picture, and does not keep it", async () => {
    call.mockImplementationOnce(() => pictureSaid(null)).mockImplementation(() => pictureSaid("data:three"));

    await expect(serve("three.png")).rejects.toThrow("no picture");

    await expect(serve("three.png")).resolves.toBe("data:three");
  });
});

const holding = () => {
  const asks: { id: string; come(image?: string): void; refuse(): void }[] = [];
  call.mockImplementation(
    (_: string, args: unknown) =>
      new Promise((done, refuse) => {
        const id = fileIn(args);
        asks.push({
          id,
          come: (image = `data:${id}`) => done(pictureSaid(image)),
          refuse: () => refuse(new Error("refused")),
        });
      }),
  );
  const ids = () => asks.map((one) => one.id);
  const at = async (place: number) => {
    await vi.waitFor(() => expect(asks.length).toBeGreaterThan(place));
    return asks[place];
  };
  return { ids, at };
};

describe("the picture of the node just picked", () => {
  it("goes ahead of the thumbnail in flight and of those waiting", async () => {
    const held = holding();
    const shown = ["h.png", "i.png", "j.png"].map(serve);

    const picked = pictureNow("k.png");

    expect(held.ids()).toEqual(["h.png", "k.png"]);
    for (const place of [1, 0, 2, 3]) (await held.at(place)).come();
    await expect(picked).resolves.toBe("data:k.png");
    await Promise.all(shown);
    expect(held.ids()).toEqual(["h.png", "k.png", "j.png", "i.png"]);
  });

  it("is asked anew while a thumbnail of it is in flight or waiting", async () => {
    const held = holding();
    const shown = ["l.png", "m.png"].map(serve);

    const first = pictureNow("l.png");
    expect(held.ids()).toEqual(["l.png", "l.png"]);
    (await held.at(1)).come();
    await first;
    const second = pictureNow("m.png");

    await vi.waitFor(() => expect(held.ids()).toEqual(["l.png", "l.png", "m.png"]));
    for (const place of [0, 2, 3]) (await held.at(place)).come();
    await Promise.all([...shown, second]);
    expect(held.ids()).toEqual(["l.png", "l.png", "m.png", "m.png"]);
  });

  it("goes before those of nodes already left, asked for one at a time", async () => {
    const held = holding();
    const walked = ["t.png", "u.png", "v.png"].map(pictureNow);

    expect(held.ids()).toEqual(["t.png"]);
    for (const place of [0, 1, 2]) (await held.at(place)).come();
    await Promise.all(walked);
    expect(held.ids()).toEqual(["t.png", "v.png", "u.png"]);
  });

  it("is not asked again once here, whoever asked first", async () => {
    call.mockImplementation(() => pictureSaid("data:here"));
    await serve("n.png");
    await pictureNow("o.png");

    const again = [pictureNow("n.png"), pictureNow("o.png"), serve("o.png")];

    expect(await Promise.all(again)).toEqual(["data:here", "data:here", "data:here"]);
    expect(call.mock.calls.map(([, args]) => fileIn(args))).toEqual(["n.png", "o.png"]);
  });

  it("stays when the thumbnail asked before it fails afterwards", async () => {
    const held = holding();
    const older = serve("p.png");
    const picked = pictureNow("p.png");
    (await held.at(1)).come("data:came");
    await picked;

    (await held.at(0)).refuse();
    await expect(older).rejects.toThrow("refused");

    expect(lacksPicture("p.png")).toBe(false);
    await expect(pictureNow("p.png")).resolves.toBe("data:came");
    await expect(serve("p.png")).resolves.toBe("data:came");
    expect(held.ids()).toEqual(["p.png", "p.png"]);
  });

  it("is not forgotten when its thumbnail came and it fails afterwards", async () => {
    const held = holding();
    const shown = serve("s.png");
    const picked = pictureNow("s.png");
    (await held.at(0)).come();
    await shown;

    (await held.at(1)).refuse();
    await expect(picked).rejects.toThrow("refused");

    expect(lacksPicture("s.png")).toBe(false);
    await expect(pictureNow("s.png")).resolves.toBe("data:s.png");
    expect(held.ids()).toEqual(["s.png", "s.png"]);
  });

  it("ends the lack of a picture, so its thumbnail shows", async () => {
    call.mockRejectedValueOnce(new Error("refused")).mockImplementation(() => pictureSaid("data:late"));
    await expect(serve("q.png")).rejects.toThrow("refused");
    expect(lacksPicture("q.png")).toBe(true);

    await pictureNow("q.png");

    expect(lacksPicture("q.png")).toBe(false);
    await expect(serve("q.png")).resolves.toBe("data:late");
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("is marked lacking when refused, and asked again on a later pick", async () => {
    call.mockImplementationOnce(() => pictureSaid(null)).mockImplementation(() => pictureSaid("data:then"));

    await expect(pictureNow("r.png")).rejects.toThrow("no picture");

    expect(lacksPicture("r.png")).toBe(true);
    await expect(pictureNow("r.png")).resolves.toBe("data:then");
    expect(lacksPicture("r.png")).toBe(false);
  });
});
