/*
|--------------------------------------------------------------------------
| Store Option Group Service
|--------------------------------------------------------------------------
|
| Option groups are private store data. Every read and write goes through
| the getStoreOptionGroups and mutateStoreOptionGroup Functions.
|
*/

import {httpsCallable} from "@/lib/serverFunctions";
import {functions} from "@/lib/firebase";
import type {OptionGroup, OptionGroupDraft} from "@/types/optionGroup";

async function call<T>(name: string, data?: unknown): Promise<T> {
  return (await httpsCallable<unknown, T>(functions, name)(data)).data;
}

export const storeOptionGroupService = {
  async list(): Promise<OptionGroup[]> {
    return (await call<{groups: OptionGroup[]}>("getStoreOptionGroups")).groups;
  },

  async save(group: OptionGroupDraft): Promise<OptionGroup> {
    return (await call<{group: OptionGroup}>("mutateStoreOptionGroup", {action: "save", group})).group;
  },

  async setChoiceAvailable(groupId: string, choiceId: string, available: boolean): Promise<void> {
    await call("mutateStoreOptionGroup", {action: "set_choice_available", groupId, choiceId, available});
  },

  async remove(groupId: string): Promise<{itemsUpdated: number}> {
    return call<{itemsUpdated: number}>("mutateStoreOptionGroup", {action: "delete", groupId});
  },
};
