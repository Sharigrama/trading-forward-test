# בדיקה קדימה – אסטרטגיות מסחר

דאשבורד של בדיקה קדימה (Forward test) של 23 אסטרטגיות מסחר בחשבון **דמו (PAPER)** של Alpaca.
אין כאן כסף אמיתי ואין המלצה לפעול.

- `data/` – הנתונים, מתעדכנים אוטומטית אחרי כל יום מסחר (נדחפים מהמחשב שמריץ את הבדיקה).
- `web/` – האתר (React, Vite, TypeScript, Tailwind, shadcn/ui, Recharts).
- `config.json` – הגדרות תצוגה (`status_badges`: תגי מצב לאסטרטגיות, כבוי כברירת מחדל).
- `.github/workflows/deploy.yml` – בונה את האתר ומפרסם ל-GitHub Pages בכל push.
