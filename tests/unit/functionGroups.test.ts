import {readdirSync, readFileSync} from "node:fs";
import {join} from "node:path";
import {describe, expect, it} from "vitest";
import {groupCallables} from "../../functions/src/callable/groupCallables";
import {FUNCTION_GROUPS, functionCall} from "../../shared/config/functionGroups";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

type Group = ReturnType<typeof groupCallables>;
type Request = Parameters<Group["run"]>[0];
const request = (data: unknown) => ({data, auth: {uid: "one"}}) as unknown as Request;
const callable = (run: (request: Request) => unknown, endpoint: object = {}) => ({run: async (input: Request) => run(input), __endpoint: endpoint}) as unknown as Group;

function serverGroups(): Record<string, string[]> {
  const source = readdirSync("functions/src/callable/groups").map((file) => read(`functions/src/callable/groups/${file}`)).join("\n");
  return Object.fromEntries([...source.matchAll(/export const (\w+) = groupCallables\(\{([^}]*)\}\)/g)]
    .map(([, name, members]) => [name, members.split(/[,\s]+/).filter(Boolean)]));
}

/* What functions/src/index.ts publishes: groups, and single functions with their file. */
function published() {
  const [groups, single] = read("functions/src/index.ts").split("const GROUPS = [")[1].split("const FUNCTIONS");
  const names = (text: string) => [...text.matchAll(/"(\w+)"/g)].map(([, name]) => name);
  return {
    groups: names(groups),
    single: [...single.matchAll(/"(\.\/[^"]+)": \[([^\]]+)\]/g)].flatMap(([, file, list]) => names(list).map((name) => ({name, file}))),
  };
}

describe("function groups", () => {
  it("lists the same groups for the website, the app and the server", () => {
    expect(serverGroups()).toEqual(FUNCTION_GROUPS);
  });

  it("puts each callable in one group only", () => {
    const names = Object.values(FUNCTION_GROUPS).flat();
    expect(new Set(names).size).toBe(names.length);
  });

  it("publishes every group, and no grouped callable by itself", () => {
    const {groups, single} = published();
    expect(groups.toSorted()).toEqual(Object.keys(FUNCTION_GROUPS).toSorted());
    expect(Object.values(FUNCTION_GROUPS).flat().filter((name) => single.some((entry) => entry.name === name))).toEqual([]);
  });

  /* Functions load only when Firebase asks for them, so TypeScript doesn't check these names. */
  it("finds every published function in the file the list names", () => {
    const {groups, single} = published();
    const all = [...groups.map((name) => ({name, file: `./callable/groups/${name}`})), ...single];
    expect(new Set(all.map(({name}) => name)).size).toBe(all.length);
    expect(all.filter(({name, file}) => !new RegExp(`export const ${name}\\b`).test(read(`functions/src/${file}.ts`)))).toEqual([]);
  });

  it("sends a grouped callable to its group, and others as they are", () => {
    expect(functionCall("getAdminOrders", {page: 2})).toEqual({name: "adminOrders", data: {action: "getAdminOrders", input: {page: 2}}});
    expect(functionCall("getAdminOrders", undefined)).toEqual({name: "adminOrders", data: {action: "getAdminOrders", input: null}});
    expect(functionCall("prepareCheckoutPayment", {a: 1})).toEqual({name: "prepareCheckoutPayment", data: {a: 1}});
  });

  it("runs the chosen callable with the caller's sign-in and its own input", async () => {
    const group = groupCallables({
      echo: callable(({auth, data}) => ({uid: auth?.uid, data})),
      refuse: callable(() => { throw Object.assign(new Error("No."), {code: "permission-denied"}); }),
    });
    await expect(group.run(request({action: "echo", input: {a: 1}}))).resolves.toEqual({uid: "one", data: {a: 1}});
    await expect(group.run(request({action: "refuse"}))).rejects.toMatchObject({code: "permission-denied"});
  });

  it.each([null, {}, {action: "other"}, {action: "toString"}, {action: "__proto__"}])("refuses an unknown action: %j", async (data) => {
    const group = groupCallables({echo: callable(() => true)});
    await expect(group.run(request(data))).rejects.toMatchObject({code: "invalid-argument"});
  });

  it("asks for the secrets, memory and time its callables need", () => {
    const endpoint = groupCallables({
      small: callable(() => true),
      large: callable(() => true, {availableMemoryMb: 1024, timeoutSeconds: 540, secretEnvironmentVariables: [{key: "GROUP_TEST_SECRET"}]}),
    }).__endpoint;
    expect(endpoint).toMatchObject({availableMemoryMb: 1024, timeoutSeconds: 540, secretEnvironmentVariables: [{key: "GROUP_TEST_SECRET"}]});
  });
});

/* A misspelled name would only fail when somebody presses the button. */
it("only asks for callables that the server has", () => {
  const files = ["src", "mobile/src"].flatMap((root) => readdirSync(root, {recursive: true, encoding: "utf8"})
    .filter((file) => /\.tsx?$/.test(file)).map((file) => join(root, file)));
  const index = read("functions/src/index.ts");
  const known = (name: string) => functionCall(name, null).name !== name || new RegExp(`\\b${name}\\b`).test(index);
  const asked = files.flatMap((file) => [...read(file).matchAll(/(?:httpsCallable|callFunction|\bcall)(?:<[^;"]*?>)?\(\s*(?:functions,\s*)?"(\w+)"/g)].map(([, name]) => name));
  expect(asked.length).toBeGreaterThan(150);
  expect([...new Set(asked)].filter((name) => !known(name))).toEqual([]);
});
