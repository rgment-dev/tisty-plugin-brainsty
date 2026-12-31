import { call, Refused } from "../../sdk/bridge.ts";
import type { Card, FileFacts, Named, Network } from "../core/network.ts";

export const networkNear = (near?: string): Promise<Network | null> =>
  call("links.getNetwork", near === undefined ? {} : { near });

const namedBy = async (method: "docs.listFolders" | "tasks.listLists"): Promise<readonly Named[]> => {
  try {
    return (await call(method, {})).items;
  } catch (error) {
    // Taken while the view is open, which the permissions told at the start do not say.
    if (error instanceof Refused && error.why === "denied") return [];
    throw error;
  }
};

// Tisty asks the person for what a page calls without its permission, so what they took is not called.
export const groupsNow = async (permissions: readonly string[]): Promise<readonly Named[]> => {
  const folders = permissions.includes("docs.read") ? await namedBy("docs.listFolders") : [];
  const lists = permissions.includes("tasks.read") ? await namedBy("tasks.listLists") : [];
  return [...folders, ...lists];
};

export const cardOf = (id: string): Promise<Card | null> => call("links.getCard", { id });

export const fileOf = (id: string): Promise<FileFacts | null> =>
  call("links.getFile", { id }).catch((error: unknown) => {
    // One that is not there, or that the plugin may not see: there is nothing to tell of it.
    if (error instanceof Refused && error.why === "missing") return null;
    throw error;
  });
