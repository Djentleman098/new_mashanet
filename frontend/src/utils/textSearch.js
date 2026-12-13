/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * מודול עזר לחיפוש גמיש (Fuzzy Search) והתאמת טקסטים בעברית ובאנגלית:
 * - מתעלם מסימני פיסוק: גרשיים ("), גרש ('), מרכאות עבריות (״, ׳), מקפים (-), קווים נטויים (/), סוגריים וכו'
 * - מתעלם מאותיות סופיות בעברית (ם->מ, ן->נ, ץ->צ, ף->פ, ך->כ) להתאמה מקסימלית
 * - תומך בהתאמת מילים חלקיות ותחיליות (למשל: "קליט" תואם ל"קליטות ושיבוצים")
 * - תומך באותיות יחס ושימוש בעברית (מש"ה וכ"לב: ה, ב, ל, מ, ש, ו, כ)
 * - מאפשר חיפוש מרובה מילים בכל סדר
 */

/**
 * מנרמל מחרוזת עברית להשוואה אחידה
 * @param {string} str - המחרוזת לנרמול
 * @param {boolean} normalizeSofiot - האם להמיר אותיות סופיות לאותיות רגילות
 * @returns {string} מחרוזת מנורמלת
 */
export function normalizeHebrewText(str, normalizeSofiot = true) {
  if (!str || typeof str !== 'string') return '';
  let res = str.toLowerCase();

  // הסרת כל סימני הפיסוק, מרכאות עבריות ודפוס, גרשים, מקפים, סוגריים, קו נטוי
  res = res.replace(/["'״׳`\-–—/\\()[\]{}.,:;!?'"״]/g, ' ');

  if (normalizeSofiot) {
    // נרמול אותיות סופיות לאותיות רגילות לצורך השוואה אחידה
    res = res
      .replace(/ך/g, 'כ')
      .replace(/ם/g, 'מ')
      .replace(/ן/g, 'נ')
      .replace(/ף/g, 'פ')
      .replace(/ץ/g, 'צ');
  }

  // איחוד רווחים מרובים והסרת רווחי קצה
  return res.replace(/\s+/g, ' ').trim();
}

/**
 * חישוב מרחק לוינשטיין עבור מילים קצרות לאיתור שגיאות הקלדה בודדות
 */
function levenshteinDistance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const matrix = Array.from({ length: a.length + 1 }, () => []);
  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

/**
 * בודק האם טוקן חיפוש יחיד מתאים למילה או לחלק במחרוזת היעד
 */
function tokenMatchesWord(token, targetWord) {
  if (!token || !targetWord) return false;

  // 1. התאמת תת-מחרוזת ישירה או התחלת מילה
  if (targetWord.includes(token)) return true;
  if (token.includes(targetWord) && targetWord.length >= 3) return true;

  // 2. תחיליות עבריות במילת היעד (למשל יעד: "בדוח", טוקן: "דוח")
  if (targetWord.length > token.length) {
    const strippedTarget = targetWord.replace(/^[ובכלמהש]+/, '');
    if (strippedTarget && (strippedTarget.includes(token) || token.includes(strippedTarget))) {
      return true;
    }
  }

  // 3. תחיליות עבריות בטוקן החיפוש עצמו (למשל טוקן: "לדוח", יעד: "דוח")
  if (token.length > 3) {
    const strippedToken = token.replace(/^[ובכלמהש]+/, '');
    if (strippedToken.length >= 2 && targetWord.includes(strippedToken)) {
      return true;
    }
  }

  // 4. סבילות לשגיאת הקלדה של אות אחת במילים באורך 4 אותיות ומעלה
  if (token.length >= 4 && targetWord.length >= 4) {
    const dist = levenshteinDistance(token, targetWord);
    if (dist <= 1) return true;
  }

  return false;
}

/**
 * בודק האם שאילתת החיפוש מתאימה למחרוזות יעד כלשהן
 * @param {string} query - מחרוזת החיפוש של המשתמש
 * @param {...(string|string[])} targets - מחרוזות או מערכים לבדיקה
 * @returns {boolean} true אם נמצאה התאמה לכל חלקי החיפוש
 */
export function fuzzyMatch(query, ...targets) {
  if (!query || !query.trim()) return true;

  const normQuery = normalizeHebrewText(query, true);
  if (!normQuery) return true;

  const queryTokens = normQuery.split(' ').filter(Boolean);
  if (queryTokens.length === 0) return true;

  // איחוד כל שדות היעד לטקסט מנורמל אחד
  const flatTarget = targets
    .filter(Boolean)
    .map((t) => (Array.isArray(t) ? t.join(' ') : String(t)))
    .join(' ');

  const normTarget = normalizeHebrewText(flatTarget, true);
  if (!normTarget) return false;

  // בדיקה מהירה: האם מחרוזת החיפוש השלמה מוכלת במלואה ברצף ביעד
  if (normTarget.includes(normQuery)) return true;

  const targetWords = normTarget.split(' ').filter(Boolean);

  // כל מילת חיפוש חייבת להימצא ביעד (כתת-מחרוזת או כהתאמה מקורבת)
  return queryTokens.every((token) => {
    if (normTarget.includes(token)) return true;
    return targetWords.some((word) => tokenMatchesWord(token, word));
  });
}
