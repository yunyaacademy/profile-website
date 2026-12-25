import { expect, test } from '@playwright/test';
import type { HomeData } from '../app/home';

const api = 'http://127.0.0.1:38135/api';

test('本地首页读取 PostgreSQL，项目弹窗与单项目接口一致', async ({ page, request }) => {
  const calls: string[] = [];
  page.on('request', (r) => {
    if (r.url().startsWith(api)) calls.push(r.url());
  });
  const loaded = page.waitForResponse(`${api}/home`);
  await page.goto('/');
  const response = await loaded;
  expect(response.status()).toBe(200);
  const data: HomeData = await response.json();
  await expect(page.locator('main')).toHaveAttribute('data-source', 'api');
  await expect(page.locator('h1')).toHaveText(data.profile.headline);
  await expect(page.locator('.hero-bottom p')).toHaveText(data.profile.intro_lines.join(''));
  await expect(page.locator('.story p')).toHaveText(data.profile.story);
  await expect(page.locator('.email')).toHaveAttribute('href', 'mailto:' + data.profile.email);
  await expect(page.locator('#skills h3')).toHaveText(data.skills.map((s) => s.name));
  await expect(page.locator('#skills li p')).toHaveText(data.skills.map((s) => s.description));
  for (const [row, track] of data.gallery.entries()) {
    const images = page.locator('.track').nth(row).locator('img');
    const paths = await images.evaluateAll((items) =>
      items.slice(2, -1).map((item) => [
        item.getAttribute('data-still'),
        item.getAttribute('data-motion'),
      ]),
    );
    expect(paths).toEqual(track.map((item) => [item.image_url, item.motion_url]));
  }
  const cards = page.locator('.card');
  await expect(cards).toHaveCount(data.projects.length);
  for (const [i, project] of data.projects.entries()) {
    const response = await request.get(`${api}/projects/${project.slug}`);
    expect(response.ok()).toBeTruthy();
    expect(await response.json()).toEqual(project);
    const card = cards.nth(i);
    await expect(card.locator('.grid b')).toHaveText(project.metric);
    await expect(card.locator('.grid p')).toContainText(project.caption);
    const images = await card.locator('img').evaluateAll((items) =>
      items.map((item) => item.getAttribute('src')),
    );
    expect(images).toEqual(project.images);
    const button = card.getByRole('button', { name: '查看项目：' + project.name });
    await button.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await button.click();
    await expect(page.getByRole('dialog').locator('p')).toHaveText(project.details);
    await page.getByRole('button', { name: '关闭' }).click();
  }
  expect(calls).toEqual([`${api}/home`]);
});

test('接口故障与无效响应保留静态内容，重试后更新数据和弹窗', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let attempt = 0;
  await page.route(`${api}/home`, async (route) => {
    const response = await route.fetch();
    attempt++;
    if (attempt === 1) return route.fulfill({ response, status: 503 });
    if (attempt === 2) return route.fulfill({ response, json: { profile: null } });
    const data: HomeData = await response.json();
    data.profile.email = 'retry@example.com';
    data.profile.story = ['重试后的介绍'];
    data.projects.reverse();
    data.projects[0].details = ['更新后的项目说明'];
    data.skills[0].name = '用户访谈';
    data.gallery[0] = [data.gallery[0][0]];
    await route.fulfill({ response, json: data });
  });
  await page.goto('/');
  const retry = page.getByRole('button', { name: '重试' });
  await expect(retry).toBeVisible();
  await expect(page.locator('.email')).toHaveText('xujiahe@example.com');
  await expect(page.locator('.card')).toHaveCount(3);
  await retry.click();
  await expect.poll(() => attempt).toBe(2);
  await expect(retry).toBeVisible();
  await retry.click();
  await expect(page.locator('.email')).toHaveAttribute('href', 'mailto:retry@example.com');
  await expect(retry).toHaveCount(0);
  await expect(page.locator('.story p')).toHaveText(['重试后的介绍']);
  await expect(page.locator('#skills h3').first()).toHaveText('用户访谈');
  await expect(page.locator('.track').first().locator('img')).toHaveCount(4);
  await page.locator('.card').first().getByRole('button').click();
  await expect(page.getByRole('dialog')).toContainText('更新后的项目说明');
});
