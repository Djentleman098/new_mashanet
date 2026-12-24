# משאנט | קוד מקור לפיתוח ול־IIS

מפתחים את שני חלקי המערכת באותו מאגר. הקוד של React רץ בפיתוח דרך Vite ובשרת נבנה לקבצים סטטיים. אותם קובצי Python מפעילים את FastAPI ואת DuckDB בשתי הסביבות. דרך ההפעלה קובעת מאיפה מתקבלת הזהות ואיזה מסד נפתח.

**לפני העברה לשרת** קראו את [הוראות הפריסה](docs/IIS.md). יש למזג פעם אחת את ההרשאה שהתווספה ידנית בשרת ולשמור את שני קובצי המורשת אם הם קיימים שם.

## התחלה מהירה ב־Windows

חלצו את התיקייה `mashaanet` למחשב הפיתוח. פתחו בה שני חלונות PowerShell. אין צורך בהרשאות מנהל, ב־IIS, ב־Active Directory או בהרצת סקריפט PowerShell. נדרשים Python עם pip ו־Node.js עם npm. סביבת הבדיקה הייתה Python 3.12 ו־Node 24 ב־Windows. התקנה ראשונה דורשת גישה לחבילות או למטמון מוכנים.

**חלון ראשון, הבקאנד**. בפעם הראשונה בלבד הכינו סביבה וירטואלית. אם מותקנת גרסת Python אחרת שתואמת לחבילות, בחרו אותה בפקודת `py`.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r .\backend\requirements.txt
.\.venv\Scripts\python.exe .\dev.py --reload
```

**חלון שני, הפרונט**. התקינו לפי קובץ הנעילה והפעילו את Vite.

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

פתחו את [http://127.0.0.1:3000](http://127.0.0.1:3000). בצד העליון אמור להופיע **מנהלן פיתוח**. הכתובת `/api` מופנית אוטומטית ל־`127.0.0.1:8000`. השתמשו בכתובת המספרית. אין צורך להגדיר `VITE_API_BASE_URL` או להעתיק קובץ `.env`.

בפעמים הבאות מספיק להפעיל את הפקודה האחרונה בכל חלון, מתוך אותן תיקיות. שמירה של קובץ פרונט מעדכנת את הדפדפן ו־`--reload` טוען מחדש שינוי בקוד Python בבקאנד. עוצרים כל תהליך בחלון שלו עם `Ctrl+C`.

## בדיקת תפקידים ונתונים

ההרצה הראשונה יוצרת `.local/dev.duckdb` ו־`.local/files` עם נתוני דוגמה. יש 33 טבלאות, 12 שורות ניווט, עדכון אחד ומסמך לדוגמה עם קשרים לנושא ולתחום. את המסד והקבצים המקומיים משאירים מחוץ ל־Git. הפעלה נוספת שומרת על העריכות הקודמות. ליצירת הנתונים בלבד אפשר להריץ `.\.venv\Scripts\python.exe .\dev.py --init-only`.

כדי להחליף זהות עצרו את הבקאנד, בחרו אחת מהפקודות הבאות ורעננו את האתר. זהות הבדיקה קבועה לתהליך המקומי. ההרשאות עצמן מחושבות מאותן טבלאות `auth` ו־`role` ואותו מיפוי הרשאות שמשמשים את השרת.

| פקודה משורש המאגר | הרשאות בהקמה ראשונה |
| --- | --- |
| `.\.venv\Scripts\python.exe .\dev.py --user admin --reload` | מנהלן, כולל טבלאות הרשאות וטאבים |
| `.\.venv\Scripts\python.exe .\dev.py --user editor --reload` | עורך לפי מיפוי ענף תוב"ם |
| `.\.venv\Scripts\python.exe .\dev.py --user reader --reload` | קורא ללא תפקיד ניהולי |

המצב המקומי מיועד למחשב פיתוח אישי ולמידע מדומה. הוא מאזין רק בכתובת המקומית וחוסם הפעלה כאשר מזוהים משתני שרת או `runtime.py` בשורש. אם מוגדרים `DB_PATH` או `FILES_PATH` בחלון, עברו לסביבת פיתוח נקייה. אין להפנות אותם למסד השרת.

לבדיקה ידנית של מסד הפיתוח, עצרו קודם את הבקאנד והריצו לדוגמה את הפקודה הבאה.

```powershell
.\.venv\Scripts\python.exe .\backend\db_tool.py -q "SELECT tab_name, view_key, active FROM navigation_tabs ORDER BY order_"
```

הכלי עובד כברירת מחדל מול מסד הפיתוח הקיים. אפשר להעביר `-d` לקובץ קיים במפורש. שינוי הסכימה הוא פעולה נפרדת ומבוקרת. הקוד אינו מריץ קובצי שינויים על מסד קיים בעת העלייה.

## איפה ממשיכים לפתח

| מה משנים | הקבצים המרכזיים |
| --- | --- |
| ניתוב וטעינה של מסך לפי דרישה | `frontend/src/App.jsx` ו־`frontend/src/pages/` |
| ניהול טאבים, סדר ותתי תפריט | `frontend/src/api/navigationTabs.js`, `frontend/src/utils/navigation.js`, `frontend/src/pages/AdminPage.jsx` |
| טעינת הטבלה הפעילה, מיון וחיפוש | `frontend/src/api/useTablePage.js` ו־`backend/src/services/page_reads.py` |
| טעינת תמונות בגלילה והעתקת קישורים | `frontend/src/components/common/DeferredImage.jsx` ו־`frontend/src/utils/copyLink.js` |
| הרשאות, זהות ופרופיל משתמש | `backend/src/config.py`, `backend/src/services/auth.py`, `backend/src/services/iis_identity.py` |
| שמירת מסמך עם קשרים, מחיקה רכה וקבצים | `backend/src/services/crud.py` ו־`backend/src/services/crud_files.py` |
| יצירת מסד מקומי חדש | `dev.py`, `backend/init_db.py` ו־`db/schema.sql` |

במנהלן נטענות עד 25 רשומות לעמוד בטבלה הפעילה. ההגדרות הקטנות של סרגל הניווט משותפות לסרגל ולעורך הטאבים. הגלריה מציגה 24 רשומות בעמוד, והדפדפן מתחיל למשוך תמונה כשהיא מתקרבת לאזור הנראה. בפס התצוגה המקדימה יש עד שמונה רשומות. בעמוד יצירת הקשר נשמרו סידור הערוצים, הסתרה וקישורי חיוג ודוא״ל. בהעתקת קישור יש חלופה ידנית אם הדפדפן חוסם כתיבה ללוח.

## בדיקות לפני פרסום

משורש המאגר הריצו את הבדיקות הבאות. הן יוצרות מסדים זמניים עם נתונים מדומים. בדיקת IIS בודקת את קוד האפליקציה עם זהות מדומה, כולל דחיית בקשות, שמירת מסמך מקושר, ביטול שינוי שנכשל ומחיקה רכה. בדיקת הקריאה כוללת גם גלריה של אלף שורות.

```powershell
.\.venv\Scripts\python.exe -I -B .\tests\smoke_dev.py
.\.venv\Scripts\python.exe -I -B .\tests\smoke_iis.py
.\.venv\Scripts\python.exe -I -B .\tests\smoke_reads.py
npm --prefix .\frontend run lint
npm --prefix .\frontend run build
```

לבדיקת התוצר במחשב הפיתוח השאירו את הבקאנד פועל והפעילו `npm --prefix .\frontend run preview`. גלשו אל [http://127.0.0.1:4173](http://127.0.0.1:4173).

בדיקת הדפדפן האוטומטית היא אופציונלית. היא דורשת Chrome, תוצר בנייה ו־Playwright בתיקיית הבדיקות. היא מפעילה את הממשק הבנוי עם FastAPI ו־DuckDB זמניים, מדמה זהות ומבודדת את הבקשות מהאתר החי.

```powershell
npm install --prefix .\tests --no-save --package-lock=false playwright@1.62.1
node .\tests\smoke_ui.cjs .\.venv\Scripts\python.exe
```

## עבודה ב־Git

המאגר מתחיל עם גרסת בסיס אחת בענף `main`. אין בו היסטוריה של מאגר מרוחק או חיבור אוטומטי ל־GitHub. בדקו את `git status` אחרי החילוץ. לכל שינוי מומלץ ליצור ענף, למשל `git switch -c feature/navigation`. אחרי בדיקה שמרו את השינויים ב־commit. את קוד השרת הפעיל, הנתונים, הסודות ותוצרי הבנייה שמנהלים מחוץ למאגר אין להוסיף ל־Git.
