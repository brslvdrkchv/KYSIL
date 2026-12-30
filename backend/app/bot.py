"""Official Telegram Bot for SNT im. O.A. Kysil (aiogram 3).
Handles /start onboarding, certificate verification (/verify CODE), and deadline reminders.
"""

import asyncio
import logging
import sys

from aiogram import Bot, Dispatcher, types
from aiogram.filters import Command, CommandObject
import httpx

from .config import settings

logging.basicConfig(level=logging.INFO)
dp = Dispatcher()


@dp.message(Command("start"))
async def cmd_start(message: types.Message):
    user = message.from_user
    await message.answer(
        f"Вітаємо, <b>{user.first_name}</b>! 👋\n\n"
        "Це офіційний бот <b>СНТ імені О.А. Киселя НМУ імені О.О. Богомольця</b>.\n\n"
        f"Ваш Telegram ID для прив’язки кабінету: <code>{user.id}</code>\n\n"
        "Доступні команди:\n"
        "• /cabinet — відкрити Особистий кабінет (4 рівні)\n"
        "• /deadline — перевірити дедлайн щомісячного звіту СНГ (до 5 числа)\n"
        "• /verify <code>SNT-2026-XXXXXX</code> — перевірити дійсність сертифіката СНТ",
        parse_mode="HTML",
    )


@dp.message(Command("cabinet"))
async def cmd_cabinet(message: types.Message):
    url = f"{settings.public_base_url.rstrip('/')}/cabinet.html"
    await message.answer(
        f"🔐 Особистий кабінет активіста, старости СНГ, куратора та Ради СНТ:\n{url}"
    )


@dp.message(Command("deadline"))
async def cmd_deadline(message: types.Message):
    await message.answer(
        "📅 <b>Нагадування про дедлайни СНТ:</b>\n"
        "• Щомісячний звіт старости СНГ — <b>до 5 числа</b> кожного місяця.\n"
        "• План роботи гуртка на навчальний рік — <b>до 5 жовтня</b>.\n\n"
        f"Подати звіт за 2 хвилини: {settings.public_base_url.rstrip('/')}/cabinet.html?role=elder",
        parse_mode="HTML",
    )


@dp.message(Command("verify"))
async def cmd_verify(message: types.Message, command: CommandObject):
    code = (command.args or "").strip().upper()
    if not code:
        await message.answer("Вкажіть код сертифіката, наприклад:\n<code>/verify SNT-2026-A1B2C3</code>", parse_mode="HTML")
        return
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            res = await client.get(f"http://api:8000/api/verify/{code}")
        if res.status_code == 200:
            d = res.json()
            await message.answer(
                f"✅ <b>Сертифікат ДІЙСНИЙ</b>\n"
                f"Код: <code>{d['cert_code']}</code>\n"
                f"Власник: <b>{d['holder_name']}</b>\n"
                f"Подія/Статус: {d['event_or_status']}\n"
                f"Дизайн / подія: {d.get('template_label') or 'Стандартний СНТ'}",
                parse_mode="HTML",
            )
        else:
            await message.answer(f"❌ Сертифікат <code>{code}</code> не знайдено у реєстрі СНТ.", parse_mode="HTML")
    except Exception:
        await message.answer("⚠️ Сервіс верифікації тимчасово недоступний. Спробуйте трохи пізніше.")


async def main():
    if not settings.telegram_bot_token:
        logging.warning("TELEGRAM_BOT_TOKEN is empty — bot container idling. Set token in .env and restart.")
        while True:
            await asyncio.sleep(3600)

    bot = Bot(token=settings.telegram_bot_token)
    await dp.start_polling(bot)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        sys.exit(0)
