# Пошаговая инструкция: Бэкенд, Telegram-бот, облачное хранилище и запуск KYSIL на Google Cloud VM рядом с USSF, AYMS и NMUnion

Эта инструкция написана простым языком — чтобы вы могли поднять полноценный бэкенд с живыми 4-уровневыми кабинетами, не разбираясь в тонкостях бэкенд-разработки и **не задев ваши уже работающие проекты (USSF, AYMS, NMUnion)**.

---

## Как всё устроено (простыми словами)

Ваш проект KYSIL запускается в виде **4 маленьких изолированных контейнеров Docker** (как «отдельная квартира» на вашей Google Cloud VM):

```text
Браузер пользователя ──► Общий Nginx / Caddy на GCP VM (порты 80/443)
                             ├── ussf...   ──► ваш проект USSF (не трогаем!)
                             ├── ayms...   ──► ваш проект AYMS (не трогаем!)
                             ├── nmunion.. ──► ваш проект NMUnion (не трогаем!)
                             └── kysil...  ──► 127.0.0.1:8090 (наш KYSIL)
                                                 ├── kysil-web (сайт + прокси /api)
                                                 ├── kysil-api (FastAPI: кабинеты, отчёты, Excel, QR)
                                                 ├── kysil-bot (Telegram-бот: заявки и дедлайны)
                                                 └── kysil-db  (PostgreSQL 16 — база данных)
                                                        │
                                                        ▼ (все PDF/фото уходят наружу!)
                                          Внешнее облачное хранилище (GCS или Cloudflare R2)
```

- **Порты 80 и 443 не затрагиваются:** KYSIL слушает только внутренний локальный порт `127.0.0.1:8090`, поэтому конфликта с USSF/AYMS/NMUnion быть не может.
- **Память (диск) VM не забивается:** все загруженные PDF-планы кафедр, фотоотчёты и документы отправляются напрямую во внешнее облачное хранилище (Google Cloud Storage или Cloudflare R2). На самой VM хранятся только лёгкие текстовые записи базы PostgreSQL (десятки мегабайт).

---

## Шаг 1. Регистрация Telegram-бота (3 минуты)

1. Откройте Telegram и найдите официального бота **[@BotFather](https://t.me/BotFather)** (с синей галочкой).
2. Нажмите **Start** и отправьте команду:
   ```text
   /newbot
   ```
3. Введите **отображаемое имя бота** (его будут видеть студенты), например:
   ```text
   СНТ ім. О.А. Киселя НМУ
   ```
4. Введите **уникальный username** (обязательно латиницей и должен заканчиваться на `bot`), например:
   ```text
   snt_kysil_nmu_bot
   ```
5. `@BotFather` пришлёт сообщение с **токеном** вида:
   ```text
   1234567890:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```
   **Сохраните этот токен** — это ваш `TELEGRAM_BOT_TOKEN` (никому не показывайте и не публикуйте в GitHub!).
6. Привяжите ваш будущий домен к боту (нужно для официальной кнопки входа «Увійти через Telegram»):
   - Отправьте `@BotFather` команду `/setdomain`
   - Выберите своего нового бота
   - Отправьте ваш домен без `https://`, например: `kysil.ваш-домен.org`
7. **Как узнать `TELEGRAM_ADMIN_CHAT_ID`** (куда бот будет присылать уведомления о новых заявках и отчётах):
   - Если хотите получать в личку: запустите бота после деплоя командой `/start` — он сам напишет вам ваш числовой ID!
   - Если хотите получать в общую группу Совета СНТ: добавьте бота в группу, напишите в группе любое сообщение и откройте в браузере `https://api.telegram.org/bot<ВАШ_ТОКЕН>/getUpdates` — найдите `"chat":{"id": -100...}` (число с минусом).

---

## Шаг 2. Настройка внешнего облачного хранилища (100% БЕСПЛАТНО и БЕЗ привязки карт!)

Наш бэкенд (`backend/app/storage.py`) использует стандартный протокол S3 — он работает с лучшими сервисами, которые **НЕ просят банковскую карту** (в отличие от Cloudflare R2 или AWS):

### Вариант А (ЛУЧШИЙ — 10 ГБ бесплатно навсегда, БЕЗ КАРТЫ): Backblaze B2
1. Откройте **[backblaze.com/sign-up/cloud-storage](https://www.backblaze.com/sign-up/cloud-storage)** и зарегистрируйтесь **только по email** (банковская карта не нужна вообще!).
   - *Лимиты бесплатного тарифа:* **10 ГБ** хранилища + до **30 ГБ/мес** бесплатного скачивания (для PDF-планов и документов СНТ этого хватит на годы!).
2. В левом меню нажмите **Buckets → Create a Bucket**:
   - **Bucket Unique Name:** например, `kysil-snt-nmu-files`
   - **Files in Bucket are:** `Private` (безопаснее — бэкенд сам выдаёт временные ссылки) или `Public`
   - Нажмите **Create a Bucket**.
   - **Скопируйте строку `Endpoint`** со страницы созданного бакета (например: `s3.eu-central-003.backblazeb2.com` или `s3.us-west-004.backblazeb2.com`).
3. В левом меню нажмите **Application Keys → Add a New Application Key**:
   - **Name of Key:** `kysil-backend`
   - **Allow access to Bucket(s):** выберите `kysil-snt-nmu-files`
   - **Type of Access:** `Read and Write`
   - Нажмите **Create New Key** и сразу сохраните:
     - `keyID` → это `S3_ACCESS_KEY_ID`
     - `applicationKey` → это `S3_SECRET_ACCESS_KEY` (показывается только 1 раз!)
4. В файле `.env` укажите:
   ```env
   S3_ENDPOINT_URL=https://s3.eu-central-003.backblazeb2.com
   S3_REGION=eu-central-003
   S3_BUCKET_NAME=kysil-snt-nmu-files
   S3_ACCESS_KEY_ID=ваш_keyID
   S3_SECRET_ACCESS_KEY=ваш_applicationKey
   ```
   *(Подставьте именно тот Endpoint и регион из середины Endpoint, которые показал Backblaze для вашего бакета!)*

### Вариант Б (Альтернатива — 1 ГБ бесплатно, БЕЗ КАРТЫ): Supabase Storage
1. Зайдите на **[supabase.com](https://supabase.com/)** (вход через GitHub, карта не требуется) → **New Project**.
2. В разделе **Storage → New Bucket** создайте `kysil-snt-files`.
3. В **Project Settings → Storage → S3 Access Keys** нажмите **New access key** и впишите выданные `Endpoint`, `Region`, `Access Key ID` и `Secret Access Key` в `.env`.

> *Примечание про Google Cloud Storage:* если у вас на Google Cloud уже есть активный проект с USSF/AYMS/NMUnion, там также можно создать бакет в регионе `us-central1` (5 ГБ Always Free), но если принципиально хочется **гарантированный ноль списаний и никаких привязанных карт** — выбирайте **Backblaze B2** (Вариант А).

---

## Шаг 3. Размещение KYSIL на Google Cloud VM рядом с USSF, AYMS и NMUnion

### 3.1. Проверяем, что порт 8090 свободен и хватает ресурсов
Подключитесь к вашей VM по SSH (через кнопку **SSH** в Google Cloud Console) и выполните:
```bash
sudo ss -tulpn | grep 8090 || echo "Порт 8090 свободен!"
free -h
```
- Если порт `8090` свободен — отлично! (Если вдруг занят, просто пропишите в `.env` любой другой свободный порт, например `KYSIL_PORT=8095`).
- Проверьте, что установлен Docker: `docker --version && docker compose version`.

### 3.2. Скачиваем проект в отдельную папку (рядом с USSF/AYMS/NMUnion)
```bash
sudo mkdir -p /opt/kysil
sudo chown $USER:$USER /opt/kysil
git clone https://github.com/brslvdrkchv/KYSIL.git /opt/kysil
cd /opt/kysil
```

### 3.3. Настраиваем секреты (`.env`)
```bash
cp .env.example .env
# Сгенерируйте случайный секрет для JWT и пароль БД:
openssl rand -hex 32
nano .env
```
Вставьте в `.env`:
- ваш домен (`PUBLIC_BASE_URL=https://kysil.ваш-домен.org`);
- сгенерированный `JWT_SECRET` и надёжный `POSTGRES_PASSWORD` (одинаковый в `POSTGRES_PASSWORD` и внутри `DATABASE_URL`);
- `TELEGRAM_BOT_TOKEN` из Шага 1;
- ключи бакета из Шага 2.

Сохраните файл (`Ctrl+O` → `Enter` → `Ctrl+X`).

### 3.4. Запускаем контейнеры KYSIL
```bash
docker compose up -d --build
```
Проверяем, что всё запустилось и отвечает локально (не мешая другим сайтам):
```bash
docker compose ps
curl http://127.0.0.1:8090/api/health
```
Вы должны увидеть:
```json
{"status":"ok","service":"SNT KYSIL API","cloud_storage_ready":true,"telegram_bot_ready":true}
```

### 3.5. Подключаем домен и HTTPS (рядом с USSF, AYMS и NMUnion)
1. У вашего регистратора домена (или в Cloudflare DNS) создайте **A-запись**:
   - Имя: `kysil` (получится `kysil.ваш-домен.org`) или корневой домен
   - Значение: **внешний IP-адрес вашей Google Cloud VM** (тот же, куда смотрят USSF/AYMS/NMUnion).
2. Узнайте, какой веб-сервер сейчас принимает трафик на вашей VM:
   ```bash
   sudo ss -tulpn | grep -E ':80 |:443 '
   ```

#### Если у вас на VM стоит **Nginx** (самый частый вариант):
```bash
sudo cp /opt/kysil/deploy/nginx-host-kysil.conf /etc/nginx/sites-available/kysil.conf
sudo nano /etc/nginx/sites-available/kysil.conf   # замените kysil.yourdomain.org на ваш реальный домен
sudo ln -s /etc/nginx/sites-available/kysil.conf /etc/nginx/sites-enabled/
sudo nginx -t                                      # убеждаемся, что синтаксис идеален и USSF/AYMS/NMUnion не задеты!
sudo systemctl reload nginx
sudo certbot --nginx -d kysil.ваш-домен.org        # бесплатный авто-SSL HTTPS
```

#### Если у вас на VM стоит **Caddy**:
Просто добавьте в конец вашего `/etc/caddy/Caddyfile` 3 строки из `deploy/Caddyfile.kysil`:
```caddy
kysil.ваш-домен.org {
    reverse_proxy 127.0.0.1:8090
}
```
И выполните `sudo systemctl reload caddy` — Caddy сам выпустит HTTPS-сертификат за 5 секунд!

---

## Шаг 4. Полезные команды обслуживания

- **Обновить сайт после новых коммитов на GitHub:**
  ```bash
  cd /opt/kysil && git pull && docker compose up -d --build
  ```
- **Посмотреть логи бэкенда или Telegram-бота:**
  ```bash
  cd /opt/kysil && docker compose logs -f api bot
  ```
- **Сделать резервную копию базы данных вручную:**
  ```bash
  docker exec kysil-db pg_dump -U kysil kysil > backup_$(date +%F).sql
  ```
