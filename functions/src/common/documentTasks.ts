import {
  onDocumentWritten,
  type Change,
  type DocumentSnapshot,
  type FirestoreEvent,
  type QueryDocumentSnapshot,
} from "firebase-functions/v2/firestore";

/* P is the name of the document's ID in the path, such as "orderId". */
export type Created<P extends string> = FirestoreEvent<QueryDocumentSnapshot | undefined, Record<P, string>>;
export type Updated<P extends string> = FirestoreEvent<Change<QueryDocumentSnapshot> | undefined, Record<P, string>>;
export type Written<P extends string> = FirestoreEvent<Change<DocumentSnapshot> | undefined, Record<P, string>>;

type Task<E> = (event: E) => Promise<unknown>;

interface DocumentTasks<P extends string> {
  /* Only for a new document. */
  created?: Task<Created<P>>[];
  /* Only when an existing document changes. */
  updated?: Task<Updated<P>>[];
  /* For a new, changed or deleted document. */
  written?: Task<Written<P>>[];
}

/**
 * Runs every task, even when another one fails, then reports the failures.
 */
export async function runAll(tasks: {name: string; run: () => Promise<unknown>}[]): Promise<void> {
  const results = await Promise.allSettled(tasks.map(async ({run}) => run()));
  const failed = tasks.filter(({name}, index) => {
    const result = results[index];
    if (result.status === "fulfilled") return false;
    console.error(`${name} failed.`, result.reason);
    return true;
  });
  if (failed.length > 0) throw new Error(`Failed: ${failed.map(({name}) => name).join(", ")}`);
}

export async function runDocumentTasks<P extends string>(event: Written<P>, tasks: DocumentTasks<P>): Promise<void> {
  const {created = [], updated = [], written = []} = tasks;
  const before = event.data?.before;
  const after = event.data?.after;
  const isNew = !before?.exists && after?.exists;
  const isUpdate = before?.exists && after?.exists;
  await runAll([
    ...(isNew ? created : []).map((task) => ({
      name: task.name, run: () => task({...event, data: after as QueryDocumentSnapshot}),
    })),
    ...(isUpdate ? updated : []).map((task) => ({
      name: task.name, run: () => task(event as Updated<P>),
    })),
    ...written.map((task) => ({name: task.name, run: () => task(event)})),
  ]);
}

/**
 * One function for everything that reacts to one kind of document. Tasks that
 * move money, need a secret or must be retried have their own function.
 */
export function documentTasks<P extends string>(document: string, tasks: DocumentTasks<P>) {
  return onDocumentWritten(
    {document, region: "us-central1", database: "default", timeoutSeconds: 120},
    (event) => runDocumentTasks(event as unknown as Written<P>, tasks),
  );
}
