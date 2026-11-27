const { expect, test } = require("@playwright/test");
const publishedItems = require("../data/items.json");

const severeConsoleTypes = new Set(["error"]);

function collectBrowserErrors(page) {
  const errors = [];

  page.on("pageerror", (error) => {
    errors.push(`pageerror: ${error.message}`);
  });

  page.on("console", (message) => {
    if (severeConsoleTypes.has(message.type())) {
      if (message.text() === "Failed to load resource: net::ERR_CONNECTION_REFUSED") {
        return;
      }
      errors.push(`console ${message.type()}: ${message.text()}`);
    }
  });

  return errors;
}

const itemTitle = "浮世絵 三枚続　相撲場面（額装）";
const newItems = [
  {
    title: "歌川広重 六十余州名所図会 対馬 海岸夕晴",
    path: "/items/ukiyoe-002/",
    canonical: "https://togitsugisha.com/items/ukiyoe-002/",
    image: "/assets/images/items/ukiyoe-002-main.webp",
    ogImage: "https://togitsugisha.com/assets/images/items/ukiyoe-002-main.webp",
  },
  {
    title: "歌川広重 六十余州名所図会 安房 小湊内浦",
    path: "/items/ukiyoe-003/",
    canonical: "https://togitsugisha.com/items/ukiyoe-003/",
    image: "/assets/images/items/ukiyoe-003-main.webp",
    ogImage: "https://togitsugisha.com/assets/images/items/ukiyoe-003-main.webp",
  },
];


const addedItems = [
  { title: "歌川広重 名所江戸百景 霞かせき", path: "/items/ukiyoe-004/", canonical: "https://togitsugisha.com/items/ukiyoe-004/", image: "/assets/images/items/ukiyoe-004-main.webp", ogImage: "https://togitsugisha.com/assets/images/items/ukiyoe-004-main.webp" },
  { title: "歌川広重 六十余州名所図会 美濃 養老ノ瀧", path: "/items/ukiyoe-005/", canonical: "https://togitsugisha.com/items/ukiyoe-005/", image: "/assets/images/items/ukiyoe-005-main.webp", ogImage: "https://togitsugisha.com/assets/images/items/ukiyoe-005-main.webp" },
];
const allNewItems = [...newItems, ...addedItems];

const listedItemPaths = publishedItems.map((item) => `/items/${item.id}/`);
const homeItemPaths = listedItemPaths.slice(-5).reverse();
const unpublishedTerms = ["時計", "腕時計", "置時計", "掛時計", "陶磁器", "家具", "その他古物", "古布", "Coming Soon", "仮価格", "仮在庫", "dummy"];
const homeDescription = "時継舎では、現在ご紹介している浮世絵や古物を、背景や来歴とともに丁寧にご紹介します。";
const aboutDescription = "時継舎は、現在ご紹介している古物や作品の背景を大切にし、一点ごとの物語を丁寧にお伝えしています。";


const detailMetadataItems = [
  {
    title: itemTitle,
    path: "/items/ukiyoe-001/",
    canonical: "https://togitsugisha.com/items/ukiyoe-001/",
    ogImage: "https://togitsugisha.com/assets/images/items/ukiyoe-001-main.webp",
  },
  ...newItems,
  ...addedItems,
];

async function itemEntryCountAfterFrames(page, selector) {
  return page.evaluate(async (entrySelector) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return document.querySelectorAll(entrySelector).length;
  }, selector);
}

test("main pages expose a single Open Graph image", async ({ page }) => {
  const mainPages = [
    {
      path: "/",
      canonical: "https://togitsugisha.com/",
    },
    {
      path: "/items/",
      canonical: "https://togitsugisha.com/items/",
    },
  ];

  for (const pageInfo of mainPages) {
    await page.goto(pageInfo.path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", pageInfo.canonical);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://togitsugisha.com/assets/images/items/ukiyoe-002-main.webp");
    await expect(page.locator('script[src="https://www.googletagmanager.com/gtag/js?id=G-M1T6XY1PRM"]')).toHaveCount(1);
    if (pageInfo.path === "/") {
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", homeDescription);
      await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", homeDescription);
    }
  }
});

test("about page copy and metadata match current listings", async ({ page }) => {
  await page.goto("/about/");

  await expect(page.getByRole("heading", { name: "時継舎について" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://togitsugisha.com/about/");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", aboutDescription);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", aboutDescription);
  await expect(page.locator('script[src="https://www.googletagmanager.com/gtag/js?id=G-M1T6XY1PRM"]')).toHaveCount(1);
  await expect(page.getByText("現在ご紹介している古物や作品を中心に")).toBeVisible();
  await expect(page.getByText("現在掲載している品の一覧")).toBeVisible();
  for (const term of unpublishedTerms) {
    await expect(page.locator("body")).not.toContainText(term);
  }
});

test("item detail pages retain canonical and OGP metadata", async ({ page }) => {
  for (const item of detailMetadataItems) {
    await page.goto(item.path);
    await expect(page.getByRole("heading", { name: item.title })).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", item.canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", item.canonical);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", `${item.title} | 時継舎`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", item.ogImage);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  }
});

test("initial HTML exposes item links before JavaScript renders", async ({ request }) => {
  const [homeResponse, itemsResponse] = await Promise.all([
    request.get("/"),
    request.get("/items/"),
  ]);

  expect(homeResponse.status()).toBe(200);
  expect(itemsResponse.status()).toBe(200);

  const homeHtml = await homeResponse.text();
  const itemsHtml = await itemsResponse.text();

  for (const path of homeItemPaths) {
    expect(homeHtml).toContain(`href=".${path}"`);
  }
  for (const path of listedItemPaths) {
    expect(itemsHtml).toContain(`href=".${path.replace("/items", "")}"`);
  }

  for (const term of unpublishedTerms) {
    expect(homeHtml).not.toContain(term);
    expect(itemsHtml).not.toContain(term);
  }
});

test("home item and news sections render after successful JavaScript data loads", async ({ page }) => {
  const errors = collectBrowserErrors(page);
  const itemsResponse = page.waitForResponse((response) =>
    response.url().endsWith("/data/items.json") && response.ok()
  );
  const newsResponse = page.waitForResponse((response) =>
    response.url().endsWith("/data/news.json") && response.ok()
  );

  await page.goto("/");
  await Promise.all([itemsResponse, newsResponse]);

  await expect(page.locator("#item-grid")).toHaveAttribute("data-items-render-state", "loaded");
  await expect(page.locator("#news-list")).toHaveAttribute("data-news-render-state", "loaded");
  await expect(page.locator(".items-panel .items-entry")).toHaveCount(Math.min(5, publishedItems.length));
  await expect(page.locator(".news-list__item")).toHaveCount(3);
  await expect(page.getByText("歌川広重が日本各地の名所を描いた")).toBeVisible();
  for (const item of publishedItems.slice(-5).reverse().map((entry) => entry.name)) {
    await expect(page.locator(".items-panel .items-entry", { hasText: item })).toHaveCount(1);
  }
  expect(errors).toEqual([]);
});

test("items list does not duplicate product cards after JavaScript renders", async ({ page }) => {
  const errors = collectBrowserErrors(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  const itemsResponse = page.waitForResponse((response) =>
    response.url().endsWith("/data/items.json") && response.ok()
  );
  await page.goto("/items/");
  await itemsResponse;

  await expect(page.locator("#items-status")).toHaveAttribute("data-items-render-state", "loaded");
  await expect(page.locator(".items-entry")).toHaveCount(publishedItems.length);
  await expect.poll(() => itemEntryCountAfterFrames(page, ".items-entry")).toBe(publishedItems.length);
  await expect(page.locator(".category-card")).toHaveCount(0);
  await expect(page.locator(".items-group")).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "時継舎で現在ご紹介している品々" })).toBeVisible();
  await expect(page.getByText(`掲載中の品は${publishedItems.length}点です`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "掲載中の品" })).toBeVisible();
  for (const item of [itemTitle, ...newItems.map((entry) => entry.title)]) {
    await expect(page.locator(".items-entry", { hasText: item })).toHaveCount(1);
  }
  for (const term of unpublishedTerms) {
    await expect(page.getByText(term, { exact: false })).toHaveCount(0);
  }

  expect(errors).toEqual([]);
});

test("items list keeps static product cards when the items JSON fetch fails", async ({ page }) => {
  const failedItemsResponse = page.waitForResponse((response) =>
    response.url().endsWith("/items/does-not-exist.json") && response.status() === 404
  );
  await page.goto("/items/?itemsDataPath=does-not-exist.json");
  await failedItemsResponse;

  await expect(page.locator(".items-entry")).toHaveCount(publishedItems.length);
  await expect(page.locator(".category-card")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "時継舎で現在ご紹介している品々" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "掲載中の品" })).toBeVisible();
  await expect(page.getByText(`掲載中の品は${publishedItems.length}点です`)).toBeVisible();
  for (const item of [itemTitle, ...newItems.map((entry) => entry.title)]) {
    await expect(page.locator(".items-entry", { hasText: item })).toHaveCount(1);
  }
});

test("home keeps static product cards when the items JSON fetch fails", async ({ page }) => {
  await page.route("**/data/items.json", (route) => route.abort("failed"));
  const failedItemsRequest = page.waitForEvent("requestfailed", (request) =>
    request.url().endsWith("/data/items.json")
  );

  await page.goto("/");
  await failedItemsRequest;

  await expect(page.locator("#item-grid")).toHaveAttribute("data-items-render-state", "fallback");
  await expect(page.locator(".items-panel .items-entry")).toHaveCount(Math.min(5, publishedItems.length));
  await expect.poll(() => itemEntryCountAfterFrames(page, ".items-panel .items-entry")).toBe(Math.min(5, publishedItems.length));
  await expect(page.getByRole("heading", { name: "新着の品" })).toBeVisible();
  for (const item of publishedItems.slice(-5).reverse().map((entry) => entry.name)) {
    await expect(page.locator(".items-panel .items-entry", { hasText: item })).toHaveCount(1);
  }
});

test("home keeps products and falls back only news when the news JSON fetch fails", async ({ page }) => {
  await page.route("**/data/news.json", (route) => route.abort("failed"));
  const itemsResponse = page.waitForResponse((response) =>
    response.url().endsWith("/data/items.json") && response.ok()
  );
  const failedNewsRequest = page.waitForEvent("requestfailed", (request) =>
    request.url().endsWith("/data/news.json")
  );

  await page.goto("/");
  await Promise.all([itemsResponse, failedNewsRequest]);

  await expect(page.locator("#item-grid")).toHaveAttribute("data-items-render-state", "loaded");
  await expect(page.locator("#news-list")).toHaveAttribute("data-news-render-state", "fallback");
  await expect(page.locator(".items-panel .items-entry")).toHaveCount(Math.min(5, publishedItems.length));
  await expect(page.locator(".news-list__item")).toHaveCount(1);
  await expect(page.locator(".news-list__item--waiting")).toHaveCount(1);
  await expect(page.getByText("ただいまホームページを準備しています。")).toBeVisible();
});

test("items list shows the product card and links to its detail page", async ({ page }) => {
  const errors = collectBrowserErrors(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/items/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(overflow).toBe(false);

  const card = page.locator(".items-entry", { hasText: itemTitle });
  await expect(card).toBeVisible();
  await expect(card.locator("img")).toBeVisible();
  await expect(card.getByText("江戸時代の浮世絵とみられる三枚続")).toBeVisible();

  await card.getByRole("link", { name: /詳しく見る/ }).click();

  await expect(page).toHaveURL(/\/items\/ukiyoe-001\/$/);
  await expect(page.getByRole("heading", { name: itemTitle })).toBeVisible();
  await expect(page.getByRole("heading", { name: "作品概要" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "状態" })).toBeVisible();
  await expect(page.getByRole("link", { name: /お問い合わせへ/ })).toBeVisible();

  await page.screenshot({ path: "test-results/items-detail-desktop.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("item detail page holds up at 390px", async ({ page }) => {
  const errors = collectBrowserErrors(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/items/ukiyoe-001/");

  await expect(page.getByRole("heading", { name: itemTitle })).toBeVisible();

  const image = page.locator(".item-detail__figure img");
  await expect(image).toBeVisible();
  const box = await image.boundingBox();
  expect(box).not.toBeNull();
  // Image must not overflow the 390px viewport.
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390 + 1);

  await expect(page.getByText("御殿と庭園を背景に")).toBeVisible();
  await expect(page.getByRole("link", { name: /お問い合わせへ/ })).toBeVisible();

  await page.screenshot({ path: "test-results/items-detail-mobile.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("new ukiyoe items appear in list and expose detail metadata", async ({ page, request }) => {
  const errors = collectBrowserErrors(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/items/");

  for (const item of newItems) {
    const card = page.locator(".items-entry", { hasText: item.title });
    await expect(card).toBeVisible();
    await expect(card.locator("img")).toBeVisible();

    const imageResponse = await request.get(item.image);
    expect(imageResponse.status()).toBe(200);

    await card.getByRole("link", { name: /詳しく見る/ }).click();
    await expect(page).toHaveURL(new RegExp(`${item.path}$`));
    await expect(page.getByRole("heading", { name: item.title })).toBeVisible();
    await expect(page.getByText("真作・初摺・江戸期オリジナル・後摺・復刻版等の別については、現在断定していません。")).toBeVisible();
    await expect(page.getByRole("link", { name: /お問い合わせへ/ })).toBeVisible();
    if (item.path.endsWith("ukiyoe-002/")) {
      await expect(page.getByRole("link", { name: "歌川広重 六十余州名所図会 安房 小湊内浦" })).toHaveAttribute("href", "../ukiyoe-003/");
    }
    if (item.path.endsWith("ukiyoe-003/")) {
      await expect(page.getByRole("link", { name: "歌川広重 六十余州名所図会 対馬 海岸夕晴" })).toHaveAttribute("href", "../ukiyoe-002/");
    }
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", item.canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", item.canonical);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", `${item.title} | 時継舎`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", item.ogImage);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

    const detailImageResponse = await request.get(item.image);
    expect(detailImageResponse.status()).toBe(200);

    await page.goto("/items/");
  }

  await page.screenshot({ path: "test-results/items-new-list-desktop.png", fullPage: true });
  expect(errors).toEqual([]);
});

for (const item of allNewItems) {
  test(`${item.title} detail page holds up at 390px`, async ({ page, request }) => {
    const errors = collectBrowserErrors(page);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(item.path);

    await expect(page.getByRole("heading", { name: item.title })).toBeVisible();
    if (item.path.endsWith("ukiyoe-004/")) {
      await expect(page.locator(".subhero__lead")).toContainText("「名所江戸百景」の一図として");
    } else if (item.path.endsWith("ukiyoe-005/")) {
      await expect(page.locator(".subhero__lead")).toContainText("「六十余州名所図会」の一図として");
    } else {
      await expect(page.locator(".subhero__lead")).toContainText("「六十余州名所図会」シリーズの一図です。");
    }

    const image = page.locator(".item-detail__figure img");
    await expect(image).toBeVisible();
    const box = await image.boundingBox();
    expect(box).not.toBeNull();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390 + 1);

    const imageResponse = await request.get(item.image);
    expect(imageResponse.status()).toBe(200);

    await page.screenshot({ path: `test-results/${item.path.split("/").filter(Boolean).pop()}-mobile.png`, fullPage: true });
    expect(errors).toEqual([]);
  });
}
