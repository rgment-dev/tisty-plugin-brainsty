import { call, Refused } from "../../sdk/bridge.ts";
import type { Card, FileFacts, Named, Network } from "../core/network.ts";

export const networkNear = (near?: string): Promise<Network | null> =>
  call("links.getNetwork", near === undefined ? {} : { near });

// Tisty asks the person for what a page calls without its permission, so what they took is not called.
export const groupsNow = async (permissions: readonly string[]): Promise<readonly Named[]> => {
  const folders = permissions.includes("docs.read") ? await call("docs.listFolders", {}) : null;
  const lists = permissions.includes("tasks.read") ? await call("tasks.listLists", {}) : null;
  return [...(folders?.items ?? []), ...(lists?.items ?? [])];
};

export const cardOf = (id: string): Promise<Card | null> => call("links.getCard", { id });

export const fileOf = (id: string): Promise<FileFacts | null> =>
  call("links.getFile", { id }).catch((error: unknown) => {
    // One that is not there, or that the plugin may not see: there is nothing to tell of it.
    if (error instanceof Refused && error.why === "missing") return null;
    throw error;
  });
