import { test, expect } from "@playwright/test";
test("duas fornadas, retomada offline, ajustes, comparação e restauração", async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const tap = async (name: string) => button(name).click({ timeout: 4500 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await tap("Planejar fornada");
  await page.getByText("Napolitana", { exact: true }).click();
  await page.getByLabel("Pizzas", { exact: true }).fill("1");
  await tap("Salvar fornada");
  await tap("Iniciar modo bancada");
  await tap("Iniciar timer");
  await expect(button("Pausar")).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await tap("Pausar");
  await expect(button("Continuar")).toBeVisible();
  await context.setOffline(false);
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 9; j++) await tap("Próximo");
    await tap("Finalizar fornada");
    if (!i) {
      await page.locator("input[type=file]").setInputFiles("public/0.webp");
      await expect(page.getByAltText("Resultado da fornada")).toBeVisible();
      await tap("Base pálida");
      await tap("Usar sugestão");
    }
    await tap("Salvar resultado");
    if (!i) {
      await tap("Repetir com ajustes");
      await expect(page.getByText(/Ajuste da fornada/)).toBeVisible();
      await page.locator("summary").filter({ hasText: "Fórmula" }).click();
      await page.getByLabel("Hidratação (%)", { exact: true }).fill("67");
      await tap("Salvar fornada");
      await tap("Iniciar modo bancada");
    }
  }
  await tap("Fornadas");
  await tap("Comparar fornadas");
  await expect(
    page.locator(".compare.accent").filter({ hasText: "Hidratação" }),
  ).toContainText("67%");
  await tap("Configurações");
  await page.evaluate(() => {
    const original = URL.createObjectURL;
    URL.createObjectURL = (blob) => {
      const url = original(blob);
      document.body.dataset.exportUrl = url;
      return url;
    };
  });
  const waiting = page.waitForEvent("download");
  await tap("Exportar backup");
  const backup = await waiting;
  expect(backup.suggestedFilename()).toBe("mao-na-massa.json");
  const json = await page.evaluate(() =>
    fetch(document.body.dataset.exportUrl!).then((r) => r.text()),
  );
  expect(JSON.parse(json).batches[1].photo).toMatch(/^data:image/);
  await page.locator("input[type=file]").setInputFiles("public/192.png");
  await expect(page.locator(".error")).toContainText("inválido");
  page.once("dialog", (d) => d.accept());
  await page.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(json),
  });
  await expect(page.locator(".batch")).toHaveCount(2);
  expect(errors).toEqual([]);
});
test("fórmula própria, cálculo por insumo e demonstração 3D", async ({
  page,
}) => {
  await page.goto("/#receitas");
  await page.getByText("Nova receita", { exact: true }).click();
  await page.getByLabel("Nome da receita").fill("Domingo");
  await page.getByLabel("Método").selectOption("Biga");
  await page.getByText("Salvar receita").click();
  await page.getByText("Planejar fornada").click();
  await page.getByLabel("Calcular por").selectOption("Farinha");
  await expect(page.getByText(/1.000 g de farinha no total/)).toBeVisible();
  await page.getByText("Técnicas", { exact: true }).click();
  await page.getByRole("heading", { name: "Ponto de véu" }).click();
  await page.getByText("Ver em 3D").click();
  await expect(page.locator("canvas")).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator("canvas")
        .evaluate((c) => (c as HTMLCanvasElement).toDataURL().length),
    )
    .toBeGreaterThan(5000);
});
