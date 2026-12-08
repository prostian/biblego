import { expect, test } from "@playwright/test";

test("lädt nur von der eigenen Domain und setzt keine Cookies", async ({
  page,
  context,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));

  await page.goto("/");
  await page.waitForLoadState("networkidle");

  const ownOrigin = new URL(page.url()).origin;
  expect(requests.filter((url) => new URL(url).origin !== ownOrigin)).toEqual(
    [],
  );
  expect(await context.cookies()).toEqual([]);
});
