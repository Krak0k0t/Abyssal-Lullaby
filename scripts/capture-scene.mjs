import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';

const PORT = 5173;
const URL = `http://localhost:${PORT}/?autostart=1`; // опциональный query-параметр для пропуска меню
const OUT_DIR = '.openhands/screenshots';

fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Запускаем Vite dev-сервер
const server = spawn('npm', ['run', 'dev', '--', '--port', String(PORT)], {
  stdio: 'pipe',
  shell: true,
});

// Ждем готовности порта
await new Promise((resolve) => setTimeout(resolve, 3000));

let browser;
try {
  // 2. Запускаем Chromium с флагами поддержки WebGL в headless-среде
  browser = await chromium.launch({
    headless: true,
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
  });

  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });

  // Ловим ошибки консоли и WebGL, чтобы агент сразу их видел
  page.on('pageerror', (err) => console.error('[PAGE ERROR]:', err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('[CONSOLE ERROR]:', msg.text());
  });

  await page.goto(URL, { waitUntil: 'networkidle' });

  // Если меню не пропущено через ?autostart=1, кликаем первую кнопку старта (если есть)
  const startBtn = page.locator('button').first();
  if (await startBtn.isVisible().catch(() => false)) {
    await startBtn.click().catch(() => {});
  }

  // Ждем 2 секунды, чтобы прогрузились процедурные текстуры и шейдеры
  await page.waitForTimeout(2000);

  // Снимок 1: Общий план сцены
  await page.screenshot({ path: `${OUT_DIR}/shot_1_main.png` });

  // Снимок 2: Поворот OrbitControls мышью для проверки объекта сбоку
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.move(840, 340, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT_DIR}/shot_2_angle.png` });

  // Снимок 3: Приближение (зум колесиком) для проверки деталей и материалов
  await page.mouse.wheel(0, -400);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT_DIR}/shot_3_closeup.png` });

  console.log(`Screenshots saved to ${OUT_DIR}`);
} finally {
  if (browser) await browser.close();
  server.kill();
  process.exit(0);
}
