import { test, expect, type Page } from '@playwright/test';

const head = '.hero-portrait-wrap';
async function visit(page: Page) {
  await page.goto('/');
  const face = page.locator(head);
  await expect(face).toHaveAttribute('data-expression', 'closed');
  await page.evaluate(() => document.fonts.ready);
  await page
    .locator('.hero-portrait-inner')
    .evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)));
  const box = (await face.boundingBox())!;
  return {
    expression: (s: string | RegExp) =>
      expect(face).toHaveAttribute('data-expression', s),
    point: (u: number, v: number): [number, number] => [
      box.x + box.width * u,
      box.y + box.height * v,
    ],
  };
}

test('头像：注视、五官、拖拽、回弹和联系按钮', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const { point, expression } = await visit(page);
  await expect(page.locator('#faceFallback')).toHaveCSS('visibility', 'hidden');
  await page.mouse.move(80, 380);
  await expression('left');
  await page.mouse.move(...point(0.39, 0.46));
  await expression('winkl');
  await page.mouse.move(...point(0.5, 0.54));
  await expression('cross');
  await page.mouse.move(...point(0.5, 0.65));
  await expression('kiss');
  await page.mouse.click(...point(0.35, 0.57));
  await expression('puff');
  await page.mouse.down();
  await page.mouse.move(...point(0.61, 0.6), { steps: 6 });
  await expression('ouch');
  await page.mouse.move(...point(1.02, 0.6), { steps: 4 });
  await expression('scared');
  await page.mouse.up();
  await expression('dizzy');
  await page.locator('header .contact-btn').hover();
  await expression('hearts');
  await page.mouse.move(1200, 710);
  await expression('grin');
  await page.mouse.click(...point(0.5, 0.54));
  await expression(/sneeze/);
  await page.mouse.move(...point(0.85, 0.4));
  await expression(/right|ene/);
  await page.evaluate(() => scrollTo({ top: 80, behavior: 'instant' }));
  await expression('down');
  expect(errors).toEqual([]);
});

test('手机触摸和发色循环', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const { point, expression } = await visit(page);
  for (const colour of ['pink', 'blue', 'blonde', 'rest']) {
    await page.touchscreen.tap(...point(0.5, 0.13));
    await expression(colour);
  }
  await page.touchscreen.tap(...point(0.5, 0.66));
  await expression('tongue');
  await page.close();
});

test('双端排版、滚动、项目内容与返回顶部', async ({ page }) => {
  const missing: string[] = [];
  page.on('response', (r) => {
    if (r.status() >= 400) missing.push(r.url());
  });
  await visit(page);
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width === 768 ? 970 : 840 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const portrait = (await page.locator(head).boundingBox())!;
    if (width === 1440 || width === 768)
      expect(Math.round(portrait.width)).toBe(width === 768 ? 600 : 655);
    expect(
      await page.locator('h1').evaluate((n) => n.scrollWidth <= n.clientWidth),
    ).toBe(true);
  }
  const track = page.locator('.track').first();
  const x = (await track.boundingBox())!.x;
  await page.getByRole('link', { name: '精选项目' }).click();
  await expect(page).toHaveURL(/#projects$/);
  await expect(page.locator('.card').first()).toBeInViewport();
  expect((await track.boundingBox())!.x).toBeGreaterThan(x);
  for (const name of ['AI 求职助手', '宠物店 AI 客服', 'AI 娱乐助手']) {
    const button = page.getByRole('button', { name: '查看项目：' + name });
    await button.evaluate((n) =>
      n.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await button.click();
    await expect(page.getByRole('dialog')).toContainText(name);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await page.getByText('回到顶部', { exact: false }).click();
  await expect(page.locator('nav')).toBeInViewport();
  expect(missing).toEqual([]);
});
test('WebGL 不可用时保留整张头像和点击反馈', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(get, {
      apply(target, self, args) {
        return args[0] === 'webgl' ? null : Reflect.apply(target, self, args);
      },
    });
  });
  const { point, expression } = await visit(page);
  await page.mouse.click(...point(0.5, 0.34));
  await expression('angry');
  await expect(page.locator('#faceFallback')).toHaveAttribute(
    'src',
    /angry.webp$/,
  );
});

test('待机动作可被指针打断，减少动态效果时不自动播放', async ({ page }) => {
  await page.clock.install();
  const { expression } = await visit(page);
  await page.clock.fastForward(46000);
  await expression(/yawn/);
  await page.mouse.move(70, 400);
  await expression('left');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.fastForward(48000);
  await expression('left');
});
