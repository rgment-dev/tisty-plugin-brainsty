import { call, Refused } from "../../sdk/bridge.ts";
import type { Card, FileFacts, Named, Network } from "../core/network.ts";

export const networkNear = (near?: string): Promise<Network | null> =>
  call("links.getNetwork", near === undefined ? {} : { near });

// Without the permission of one of them, those of the other are still read.
const unlessDenied = (error: unknown): { readonly items: readonly Named[] } => {
  if (error instanceof Refused && error.why === "denied") return { items: [] };
  throw error;
};

export const groupsNow = async (): Promise<readonly Named[]> => {
  const folders = await call("docs.listFolders", {}).catch(unlessDenied);
  const lists = await call("tasks.listLists", {}).catch(unlessDenied);
  return [...folders.items, ...lists.items];
};

export const cardOf = (id: string): Promise<Card | null> => call("links.getCard", { id });

export const fileOf = (id: string): Promise<FileFacts | null> =>
  call("links.getFile", { id }).catch((error: unknown) => {
    // One that is not there, or that the plugin may not see: there is nothing to tell of it.
    if (error instanceof Refused && error.why === "missing") return null;
    throw error;
  });
