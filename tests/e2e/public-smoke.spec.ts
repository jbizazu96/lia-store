import {expect, test} from "@playwright/test";

test("public marketplace loads on a mobile viewport", async ({page}) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/LIA/i);
  await expect(page.locator("body")).toBeVisible();
});

test("anyone can open the stores from the website", async ({page}) => {
  await page.goto("/");
  await page.getByRole("link", {name: /start shopping/i}).click();
  await expect(page).toHaveURL(/\/\/customer\.localhost:\d+\/home$/, {timeout: 15_000});
});

test("an unauthenticated customer route does not expose order data", async ({page}) => {
  await page.goto("/orders");
  await expect(page).toHaveURL(/\/\/customer\.localhost:\d+\/login\?next=%2Forders$/, {timeout: 15_000});
  await expect(page.getByText(/order history|past orders/i)).not.toBeVisible();
});

test("an unauthenticated admin route does not expose the workspace", async ({page}) => {
  await page.goto("/admin/orders");
  await expect(page).toHaveURL(/\/\/admin\.localhost:\d+\/login$/, {timeout: 15_000});
  await expect(page.getByRole("heading", {name: "LIA Admin"})).toBeVisible();
  await expect(page.getByText(/platform overview/i)).not.toBeVisible();
});

test("an unauthenticated store route asks to sign in on the store site", async ({page}) => {
  await page.goto("/store/dashboard");
  await expect(page).toHaveURL(/\/\/store\.localhost:\d+\/login$/, {timeout: 15_000});
  await expect(page.getByRole("heading", {name: "LIA Store"})).toBeVisible();
});

test("an unauthenticated driver route asks to sign in on the driver site", async ({page}) => {
  await page.goto("/driver/dashboard");
  await expect(page).toHaveURL(/\/\/driver\.localhost:\d+\/login$/, {timeout: 15_000});
  await expect(page.getByRole("heading", {name: "LIA Driver"})).toBeVisible();
});
