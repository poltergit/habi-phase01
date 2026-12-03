import { expect, test } from "@playwright/test";

test("create a project, edit artwork, save it, and reopen it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Team Jersey");
  await page.getByRole("button", { name: "Create project" }).click();

  await expect(page).toHaveURL(/\/editor\//);
  await expect(page.getByRole("tab", { name: "Team Jersey" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Side panels" })).toBeVisible();

  await page.getByRole("button", { name: "Rectangle" }).click();
  await expect(page.getByText("1 object")).toBeVisible();
  await expect(page.getByLabel("Object name")).toHaveValue("Rectangle");
  await page.getByLabel("Object name").fill("Jersey Front");
  await expect(page.getByLabel("Object name")).toHaveValue("Jersey Front");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByLabel("Object name")).toHaveValue("Rectangle");
  await page.getByRole("button", { name: "Redo" }).click();
  await expect(page.getByLabel("Object name")).toHaveValue("Jersey Front");

  await page.getByRole("button", { name: "Add layer" }).click();
  await page.getByRole("button", { name: "Rename Layer 2" }).click();
  await page.getByLabel("Layer name", { exact: true }).fill("Artwork");
  await page.getByLabel("Layer name", { exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "Hide Artwork" })).toBeVisible();
  await page.getByRole("button", { name: "Hide Artwork" }).click();
  await expect(page.getByRole("button", { name: "Show Artwork" })).toBeVisible();
  await page.getByRole("button", { name: "Show Artwork" }).click();
  await page.getByRole("button", { name: "Lock Artwork" }).click();
  await expect(page.getByRole("button", { name: "Unlock Artwork" })).toBeVisible();
  await page.getByRole("button", { name: "Unlock Artwork" }).click();
  await page.getByRole("button", { name: "Delete Artwork" }).click();
  await expect(page.getByRole("button", { name: "Rename Artwork" })).toHaveCount(0);

  await page.getByRole("main").getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator('span[role="status"]')).toHaveText("Saved on this device");

  await page.keyboard.press("Alt+p");
  await expect(page.getByRole("complementary", { name: "Side panels" })).toBeHidden();
  await page.getByRole("button", { name: "Show side panels" }).click();
  await expect(page.getByRole("complementary", { name: "Side panels" })).toBeVisible();

  await page.getByRole("button", { name: "Close Team Jersey" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByText("Team Jersey")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Team Jersey")).toBeVisible();

  await page.getByRole("button", { name: /^Team Jersey/ }).click();
  await expect(page).toHaveURL(/\/editor\//);
  await expect(page.getByText("1 object")).toBeVisible();
});

test("shows validation errors instead of creating an invalid project", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("   ");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByText("Enter a name of 1 to 100 characters.")).toBeVisible();
});


test("duplicates a selected object into a second editable object", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Duplicate Study");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page).toHaveURL(/\/editor\//);
  await page.getByRole("button", { name: "Rectangle" }).click();
  await expect(page.getByText("1 object")).toBeVisible();
  await page.getByRole("button", { name: "Duplicate", exact: true }).last().click();
  await expect(page.getByText("2 objects")).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator('span[role="status"]')).toHaveText("Saved on this device");
});


test("applies starter style kits and saves a reusable custom kit", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Style Kit Study");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page).toHaveURL(/\/editor\//);

  const styleKits = page.getByRole("region", { name: "Style Kits" });
  await expect(styleKits.getByText("Esports Voltage")).toBeVisible();
  await page.getByRole("button", { name: "Rectangle" }).click();
  await expect(page.getByLabel("Fill color")).toHaveValue("#7f9cf5");

  await styleKits.getByRole("button", { name: "Apply", exact: true }).first().click();
  await expect(page.getByLabel("Fill color")).toHaveValue("#e8f1ff");

  await page.getByLabel("Style kit name").fill("My Custom Kit");
  await styleKits.getByRole("button", { name: "Save", exact: true }).click();
  await expect(styleKits.getByText("My Custom Kit")).toBeVisible();
  await expect(styleKits.getByRole("status")).toHaveText("Style kit saved on this device.");

  await page.reload();
  await expect(page.getByRole("region", { name: "Style Kits" }).getByText("My Custom Kit")).toBeVisible();
});


test("applies editable apparel typography and persists the styling", async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Typography Lab");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page).toHaveURL(/\/editor\//);
  await page.getByRole("main").getByRole("button", { name: "Text", exact: true }).click();
  await expect(page.getByLabel("Text content")).toBeVisible();
  await page.getByLabel("Text content").fill("42");
  await expect(page.getByLabel("Text content")).toHaveValue("42");
  await page.getByRole("button", { name: "Apply Player Number typography" }).click();
  await expect(page.getByLabel("Font weight")).toHaveValue("900");
  await expect(page.getByLabel("Text outline width")).toHaveValue("5");
  await page.getByLabel("Letter spacing").fill("-3");
  await page.getByLabel("Line height").fill("0.95");
  await page.getByRole("main").getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator('span[role="status"]')).toHaveText("Saved on this device");
 const savedDocument=await page.evaluate(async()=>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open("habi",3);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  const json=await new Promise<string>((resolve,reject)=>{const tx=db.transaction("projects","readonly");const request=tx.objectStore("projects").getAll();request.onsuccess=()=>{const record=request.result.find((item:{name:string;documentJson?:string})=>item.name==="Typography Lab");if(!record?.documentJson){reject(new Error("Saved project document was not found"));return;}resolve(record.documentJson);};request.onerror=()=>reject(request.error);});
  db.close();return JSON.parse(json) as {objects:Array<Record<string,unknown>>};
 });
 expect(savedDocument.objects[0]).toMatchObject({text:"42",fontWeight:900,stroke:"#17263d",strokeWidth:5,letterSpacing:-3,lineHeight:0.95});
});


test("generates and persists a seeded editable repeat pattern",async({page})=>{
 await page.goto("/");await page.getByRole("button",{name:"New project"}).click();await page.getByLabel("Name").fill("Pattern Lab");await page.getByRole("button",{name:"Create project"}).click();
 const lab=page.getByRole("region",{name:"Repeat Pattern Lab"});
 await lab.getByLabel("Pattern motif").selectOption("dots");await lab.getByLabel("Pattern seed").fill("TEAM-42");
 await lab.getByLabel("Pattern tile size").fill("600");await lab.getByLabel("Pattern spacing").fill("150");
 await lab.getByRole("button",{name:"Generate editable repeat"}).click();await expect(lab.getByRole("status")).toContainText("editable shapes generated");
 await expect(page.getByText(/\d+ objects/)).toBeVisible();
 await page.getByRole("main").getByRole("button",{name:"Save",exact:true}).click();await expect(page.locator('span[role="status"]')).toHaveText("Saved on this device");
 const saved=await page.evaluate(async()=>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open("habi",3);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  const json=await new Promise<string>((resolve,reject)=>{const tx=db.transaction("projects","readonly");const request=tx.objectStore("projects").getAll();request.onsuccess=()=>{const record=request.result.find((item:{name:string;documentJson?:string})=>item.name==="Pattern Lab");if(!record?.documentJson){reject(new Error("Saved project was not found"));return;}resolve(record.documentJson);};request.onerror=()=>reject(request.error);});
  db.close();return JSON.parse(json) as {patterns:Array<{config:{seed:string};objectIds:string[]}>;objects:Array<{id:string}>};
 });
 expect(saved.patterns).toHaveLength(1);expect(saved.patterns[0]?.config.seed).toBe("TEAM-42");
 expect(saved.patterns[0]?.objectIds.length).toBeGreaterThan(0);
 expect(saved.objects.filter(object=>saved.patterns[0]?.objectIds.includes(object.id))).toHaveLength(saved.patterns[0]!.objectIds.length);
});


test("assigns semantic garment roles and switches saved colorways", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Colorway Study");
  await page.getByRole("button", { name: "Create project" }).click();
  await page.getByRole("main").getByRole("button", { name: "Rectangle", exact: true }).click();
  await page.getByLabel("Garment color role").selectOption("body");
  await expect(page.getByLabel("Fill color")).toHaveValue("#111827");
  const studio = page.getByRole("region", { name: "Colorway Studio" });
  await studio.getByLabel("Active colorway").selectOption("colorway-away");
  await expect(page.getByLabel("Fill color")).toHaveValue("#f4f5f7");
  await studio.getByLabel("Custom colorway name").fill("Tournament Away");
  await studio.getByRole("button", { name: "Save copy" }).click();
  await expect(studio.getByRole("status")).toContainText("Saved Tournament Away");
  await page.getByRole("main").getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator('span[role="status"]')).toHaveText("Saved on this device");
  const saved = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("habi", 3); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    const json = await new Promise<string>((resolve, reject) => { const tx = db.transaction("projects", "readonly"); const request = tx.objectStore("projects").getAll(); request.onsuccess = () => { const record = request.result.find((item: { name: string; documentJson?: string }) => item.name === "Colorway Study"); if (!record?.documentJson) { reject(new Error("Saved document not found")); return; } resolve(record.documentJson); }; request.onerror = () => reject(request.error); });
    db.close(); return JSON.parse(json) as { activeColorwayId: string; colorways: Array<{ id: string; name: string }>; objects: Array<{ colorRole?: string; fill?: string }> };
  });
  expect(saved.colorways.some((item) => item.name === "Tournament Away")).toBe(true);
  expect(saved.objects[0]).toMatchObject({ colorRole: "body", fill: "#F4F5F7" });
});


test("generates editable player name and number artwork and persists its kit record", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Player Kit Study");
  await page.getByRole("button", { name: "Create project" }).click();
  const builder = page.getByRole("region", { name: "Player Kit Builder" });
  await builder.getByLabel("Player name").fill("QUINIT");
  await builder.getByLabel("Jersey number").fill("17");
  await builder.getByLabel("Number treatment").selectOption("varsity-outline");
  await builder.getByLabel("Player kit placement").selectOption("front-center");
  await builder.getByRole("button", { name: "Generate editable player kit" }).click();
  await expect(builder.getByRole("status")).toContainText("Generated editable kit for QUINIT · #17");
  await expect(page.getByText("2 objects")).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator('span[role="status"]')).toHaveText("Saved on this device");
  const saved = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("habi", 3); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    const json = await new Promise<string>((resolve, reject) => { const tx = db.transaction("projects", "readonly"); const request = tx.objectStore("projects").getAll(); request.onsuccess = () => { const record = request.result.find((item: { name: string; documentJson?: string }) => item.name === "Player Kit Study"); if (!record?.documentJson) { reject(new Error("Saved document not found")); return; } resolve(record.documentJson); }; request.onerror = () => reject(request.error); });
    db.close(); return JSON.parse(json) as { playerKits: Array<{ playerName: string; number: string; objectIds: string[] }>; objects: Array<{ id: string; type: string; text?: string; colorRole?: string }> };
  });
  expect(saved.playerKits).toHaveLength(1);
  expect(saved.playerKits[0]).toMatchObject({ playerName: "QUINIT", number: "17" });
  const generated = saved.objects.filter((object) => saved.playerKits[0]?.objectIds.includes(object.id));
  expect(generated).toHaveLength(2);
  expect(generated.map((object) => object.text)).toEqual(["QUINIT", "17"]);
  expect(generated.map((object) => object.colorRole)).toEqual(["lettering", "number"]);
});


test("creates measured garment panel records and persists their specifications", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Name").fill("Panel Navigator Study");
  await page.getByRole("button", { name: "Create project" }).click();
  const navigator = page.getByRole("region", { name: "Garment Panel Navigator" });
  await navigator.getByRole("button", { name: "Add blank shirt set" }).click();
  await expect(navigator.getByText("Six blank panel records added. No garment dimensions have been assumed.")).toBeVisible();
  await navigator.getByLabel("Panel width").fill("24");
  await navigator.getByLabel("Panel height").fill("28");
  await navigator.getByLabel("Seam allowance").fill("0.5");
  await navigator.getByLabel("Panel notes").fill("Measured flat from the approved paper pattern.");
  await expect(navigator.getByRole("status")).toContainText("User-entered dimensions");
  await page.getByRole("main").getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.locator('span[role="status"]')).toHaveText("Saved on this device");
  const saved = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("habi", 3);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const json = await new Promise<string>((resolve, reject) => {
      const tx = db.transaction("projects", "readonly");
      const request = tx.objectStore("projects").getAll();
      request.onsuccess = () => {
        const record = request.result.find((item: { name: string; documentJson?: string }) => item.name === "Panel Navigator Study");
        if (!record?.documentJson) { reject(new Error("Saved document not found")); return; }
        resolve(record.documentJson);
      };
      request.onerror = () => reject(request.error);
    });
    db.close();
    return JSON.parse(json) as { panels: Array<{ id: string; name: string; width: number | null; height: number | null; seamAllowance: number; notes: string }>; activePanelId: string | null };
  });
  expect(saved.panels).toHaveLength(6);
  expect(saved.panels[0]).toMatchObject({ name: "Front Body", width: 24, height: 28, seamAllowance: 0.5, notes: "Measured flat from the approved paper pattern." });
  expect(saved.activePanelId).toBe(saved.panels[0]?.id);
});


test("provides a clear and keyboard-accessible starting point", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Habi" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What would you like to do?" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Prepare an image/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "New project" })).toBeVisible();

  await page.getByRole("link", { name: /Prepare an image/ }).click();
  await expect(page).toHaveURL(/image-lab/);
  await expect(page.getByRole("heading", { name: "Prepare your artwork" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Image preparation steps" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Image preview" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Choose an image" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Choose the part you need" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Save your result" })).toBeVisible();
});

test("Image Lab layout fits common phone and desktop widths", async ({ page }) => {
  await page.goto("/image-lab");
  for (const width of [390, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("heading", { name: "Prepare your artwork" })).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  }
});


test("provides a clear and keyboard-accessible starting point", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Habi" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What would you like to do?" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Prepare an image/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "New project" })).toBeVisible();

  await page.getByRole("link", { name: /Prepare an image/ }).click();
  await expect(page).toHaveURL(/image-lab/);
  await expect(page.getByRole("heading", { name: "Prepare your artwork" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Image preparation steps" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Image preview" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Choose an image" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Choose the part you need" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Save your result" })).toBeVisible();
});

test("Image Lab layout fits common phone and desktop widths", async ({ page }) => {
  await page.goto("/image-lab");
  for (const width of [390, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("heading", { name: "Prepare your artwork" })).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
  }
});
