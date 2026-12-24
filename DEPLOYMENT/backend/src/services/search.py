from fastapi import APIRouter, Request
from pathlib import Path
import os

try:
    from rapidfuzz import fuzz
    HAS_RAPIDFUZZ = True
except ImportError:
    HAS_RAPIDFUZZ = False

from src.config import TABLES, ROOT, FILES_PATH
from src.services.auth import verify_permission, current_username
from src.db.database import get_db_connection

router = APIRouter(prefix='/api', tags=['Search'])

# Hebrew normalization mappings (all 5 sofiot letters correctly mapped)
HEBREW_FINALS = {
    'ך': 'כ',
    'ם': 'מ',
    'ן': 'נ',
    'ף': 'פ',
    'ץ': 'צ',
}

DIACRITICS = set([
    '֑', '֒', '֓', '֔', '֕', '֖', '֗',
    '֘', '֙', '֚', '֛', '֜', '֝', '֞',
    '֟', '֠', '֡', '֢', '֣', '֤', '֥',
    '֦', '֧', '֨', '֩', '֪', '֫', '֬',
    '֭', '֮', '֯', 'ְ', 'ֱ', 'ֲ', 'ֳ',
    'ִ', 'ֵ', 'ֶ', 'ַ', 'ָ', 'ֹ', 'ֺ',
    'ֻ', 'ּ', 'ֽ', 'ֿ', '׀', 'ׁ', 'ׂ',
    '׃', 'ׄ', 'ׅ', '׆'
])

PUNCTUATION = set([
    '.', ',', ';', ':', '!', '?', '"', "'", '(', ')', '[', ']', '{', '}',
    '-', '–', '—', '/', '\\', '*', '&', '^', '%', '$', '#', '@',
    '<', '>', '|', '»', '«', '“', '”', '‘', '’', '״', '׳'
])

HEBREW_PREFIXES = ('וה', 'וב', 'וכ', 'ול', 'ומ', 'וש', 'ב', 'כ', 'ל', 'מ', 'ש', 'ה', 'ו')


def normalize_hebrew(text):
    """
    Normalize Hebrew text for robust search matching:
    - Lowercase
    - Remove diacritics (Nikud)
    - Convert final letters to standard forms (ך->כ, ם->מ, ן->נ, ף->פ, ץ->צ)
    - Strip punctuation
    - Collapse multiple spaces
    """
    if not text or not isinstance(text, str):
        return ''

    result = text.lower()

    for d in DIACRITICS:
        result = result.replace(d, '')

    for final, regular in HEBREW_FINALS.items():
        result = result.replace(final, regular)

    for p in PUNCTUATION:
        result = result.replace(p, ' ')

    return ' '.join(result.split())


def strip_hebrew_prefix(token: str) -> str:
    """Strip common Hebrew prefixes for root matching."""
    for p in HEBREW_PREFIXES:
        if token.startswith(p) and len(token) > len(p) + 1:
            return token[len(p):]
    return token


def token_matches_target(token: str, target_normalized: str) -> bool:
    """Check if search token matches within normalized target text."""
    if not token or not target_normalized:
        return False

    # Direct substring match
    if token in target_normalized:
        return True

    # Token with stripped Hebrew prefix
    root_token = strip_hebrew_prefix(token)
    if len(root_token) >= 2 and root_token in target_normalized:
        return True

    # Fuzzy matching via rapidfuzz if available
    if HAS_RAPIDFUZZ and len(token) >= 3:
        if fuzz.partial_ratio(token, target_normalized) >= 82:
            return True
        if len(root_token) >= 3 and fuzz.partial_ratio(root_token, target_normalized) >= 82:
            return True

    return False


def get_searchable_file_text(file_path_str: str) -> str:
    """Extract text from text-based uploaded files if available."""
    if not file_path_str or not isinstance(file_path_str, str):
        return ''

    lower_path = file_path_str.lower()
    text_extensions = ('.txt', '.md', '.json', '.csv', '.log', '.xml', '.html')
    if not any(lower_path.endswith(ext) for ext in text_extensions):
        return ''

    folder = Path(FILES_PATH).resolve()
    candidate = (folder / Path(file_path_str).name).resolve()
    if candidate.parent != folder:
        return ''
    candidates = [candidate]

    for p in candidates:
        if p.is_file():
            try:
                # Read at most 64KB
                with open(p, 'r', encoding='utf-8', errors='ignore') as f:
                    return f.read(65536)
            except Exception:
                continue
    return ''


def search_documents_table(conn, query_words, norm_query, max_results=40):
    """Deep search across documents table including connected domains, subjects and types."""
    sql = """
    select
        d.uuid, d.title, d.description, d.technical_title, d.file_path, d.document_date,
        dt.title as doc_type,
        string_agg(distinct dom.title, ' ') as domains_agg,
        string_agg(distinct sub.title, ' ') as subjects_agg
    from documents d
    left join document_types dt on d.document_type_uuid = dt.uuid and dt.deleted_at is null
    left join document_domain dd on d.uuid = dd.document_uuid and dd.deleted_at is null
    left join domains dom on dd.domain_uuid = dom.uuid and dom.deleted_at is null
    left join document_subject ds on d.uuid = ds.document_uuid and ds.deleted_at is null
    left join subjects sub on ds.subject_uuid = sub.uuid and sub.deleted_at is null
    where d.deleted_at is null and d.active = true
    group by d.uuid, d.title, d.description, d.technical_title, d.file_path, d.document_date, dt.title
    """
    rows = conn.execute(sql).fetchall()
    results = []

    for r in rows:
        uuid, title, desc, tech_title, file_path, doc_date, doc_type, doms_text, subs_text = r
        title_str = str(title or '')
        desc_str = str(desc or '')
        tech_str = str(tech_title or '')
        doc_type_str = str(doc_type or '')
        doms_str = str(doms_text or '')
        subs_str = str(subs_text or '')

        file_content = get_searchable_file_text(file_path)

        norm_title = normalize_hebrew(title_str)
        norm_desc = normalize_hebrew(desc_str)
        norm_combined = f"{norm_title} {norm_desc} {normalize_hebrew(tech_str)} {normalize_hebrew(doc_type_str)} {normalize_hebrew(doms_str)} {normalize_hebrew(subs_str)} {normalize_hebrew(file_content)}"

        # Every query word must match somewhere in the document record
        if not all(token_matches_target(w, norm_combined) for w in query_words):
            continue

        score = 0
        reasons = []

        if norm_query == norm_title:
            score += 120
            reasons.append('התאמה מלאה בכותרת')
        elif norm_query in norm_title:
            score += 85
            reasons.append('נמצא בכותרת המסמך')
        elif any(token_matches_target(w, norm_title) for w in query_words):
            score += 60
            reasons.append('מילות מפתח בכותרת')

        if norm_query in norm_desc or any(token_matches_target(w, norm_desc) for w in query_words):
            score += 35
            reasons.append('נמצא בתיאור המסמך')

        if norm_query in normalize_hebrew(doms_str) or norm_query in normalize_hebrew(subs_str):
            score += 30
            reasons.append('עולם תוכן / תחום')

        if file_content and norm_query in normalize_hebrew(file_content):
            score += 25
            reasons.append('נמצא בתוכן הקובץ')

        # Determine section and target view
        section_key = 'torah'
        if tech_str.startswith('sec:'):
            sec, _, _ = tech_str[4:].partition('|')
            section_key = sec
        elif tech_str in ('torah', 'hadracha', 'segal', 'tachkirim'):
            section_key = tech_str

        view_map = {
            'torah': ('תורה חילית', 'torah'),
            'hadracha': ('מארז הדרכה', 'hatmaa'),
            'segal': ('פקודת סגל', 'segal'),
            'tachkirim': ('תחקיר ולמידה', 'tachkirim'),
        }
        entity_name, target_view = view_map.get(section_key, ('מסמך', 'torah'))

        results.append({
            'uuid': str(uuid),
            'title': title_str,
            'description': desc_str or (f"{doc_type_str} · {doms_str}" if doc_type_str else doms_str),
            'entity': entity_name,
            'badge': doc_type_str or entity_name,
            'view': target_view,
            'source_table': 'documents',
            'score': score,
            'date': str(doc_date) if doc_date else None,
            'reasons': reasons,
        })

    return results


def search_references_table(conn, query_words, norm_query):
    """Search references (system incidents & announcements)."""
    sql = """
    select
        r.uuid, r.title, r.description, r.start_date,
        rt.title as ref_type,
        string_agg(distinct dom.title, ' ') as domains_agg,
        string_agg(distinct sub.title, ' ') as subjects_agg
    from "references" r
    left join reference_types rt on r.reference_type_uuid = rt.uuid and rt.deleted_at is null
    left join reference_domain rd on r.uuid = rd.reference_uuid and rd.deleted_at is null
    left join domains dom on rd.domain_uuid = dom.uuid and dom.deleted_at is null
    left join reference_subject rs on r.uuid = rs.reference_uuid and rs.deleted_at is null
    left join subjects sub on rs.subject_uuid = sub.uuid and sub.deleted_at is null
    where r.deleted_at is null
    group by r.uuid, r.title, r.description, r.start_date, rt.title
    """
    rows = conn.execute(sql).fetchall()
    results = []

    for r in rows:
        uuid, title, desc, start_date, ref_type, doms_text, subs_text = r
        title_str = str(title or '')
        desc_str = str(desc or '')
        ref_type_str = str(ref_type or '')
        doms_str = str(doms_text or '')
        subs_str = str(subs_text or '')

        norm_title = normalize_hebrew(title_str)
        norm_desc = normalize_hebrew(desc_str)
        norm_combined = f"{norm_title} {norm_desc} {normalize_hebrew(ref_type_str)} {normalize_hebrew(doms_str)} {normalize_hebrew(subs_str)}"

        if not all(token_matches_target(w, norm_combined) for w in query_words):
            continue

        score = 0
        reasons = []
        if norm_query in norm_title:
            score += 80
            reasons.append('התאמה בכותרת האסמכתא')
        elif any(token_matches_target(w, norm_title) for w in query_words):
            score += 55
            reasons.append('מילת מפתח באסמכתא')

        if norm_query in norm_desc:
            score += 35
            reasons.append('נמצא בתיאור התקלה')

        results.append({
            'uuid': str(uuid),
            'title': title_str,
            'description': desc_str or ref_type_str,
            'entity': 'אסמכתא ומערכות',
            'badge': ref_type_str or 'תקלה/השבתה',
            'view': 'maarachot',
            'source_table': 'references',
            'score': score,
            'date': str(start_date) if start_date else None,
            'reasons': reasons,
        })
    return results


def search_system_versions_table(conn, query_words, norm_query):
    """Search system versions."""
    sql = "select uuid, title, description, version_date from system_versions where deleted_at is null"
    rows = conn.execute(sql).fetchall()
    results = []

    for r in rows:
        uuid, title, desc, v_date = r
        title_str = str(title or '')
        desc_str = str(desc or '')
        norm_combined = f"{normalize_hebrew(title_str)} {normalize_hebrew(desc_str)}"

        if not all(token_matches_target(w, norm_combined) for w in query_words):
            continue

        score = 60 if norm_query in normalize_hebrew(title_str) else 35
        results.append({
            'uuid': str(uuid),
            'title': title_str,
            'description': desc_str,
            'entity': 'גרסת מערכת',
            'badge': 'גרסאות',
            'view': 'maarachot',
            'source_table': 'system_versions',
            'score': score,
            'date': str(v_date) if v_date else None,
            'reasons': ['גרסת מערכת'],
        })
    return results


def search_commander_message_table(conn, query_words, norm_query):
    """Search commander messages."""
    sql = "select uuid, title, author, description, quote, badge, letter_date from commander_message where deleted_at is null"
    rows = conn.execute(sql).fetchall()
    results = []

    for r in rows:
        uuid, title, author, desc, quote, badge, l_date = r
        title_str = str(title or '')
        author_str = str(author or '')
        desc_str = str(desc or '')
        quote_str = str(quote or '')
        norm_combined = f"{normalize_hebrew(title_str)} {normalize_hebrew(author_str)} {normalize_hebrew(desc_str)} {normalize_hebrew(quote_str)}"

        if not all(token_matches_target(w, norm_combined) for w in query_words):
            continue

        score = 85 if norm_query in normalize_hebrew(title_str) else 45
        results.append({
            'uuid': str(uuid),
            'title': title_str,
            'description': quote_str or desc_str[:120],
            'entity': 'דבר המפקד',
            'badge': str(badge or 'איגרת'),
            'view': 'koad',
            'source_table': 'commander_message',
            'score': score,
            'date': str(l_date) if l_date else None,
            'reasons': ['איגרת מפקד'],
        })
    return results


def search_moreshet_table(conn, query_words, norm_query):
    """Search heritage articles."""
    if 'moreshet_articles' not in TABLES:
        return []
    sql = "select uuid, title, kicker, deck, description, full_content, period_label, date from moreshet_articles where deleted_at is null"
    rows = conn.execute(sql).fetchall()
    results = []

    for r in rows:
        uuid, title, kicker, deck, desc, full_c, period_l, date_val = r
        title_str = str(title or '')
        deck_str = str(deck or '')
        desc_str = str(desc or '')
        full_str = str(full_c or '')
        norm_combined = f"{normalize_hebrew(title_str)} {normalize_hebrew(str(kicker or ''))} {normalize_hebrew(deck_str)} {normalize_hebrew(desc_str)} {normalize_hebrew(full_str)}"

        if not all(token_matches_target(w, norm_combined) for w in query_words):
            continue

        score = 80 if norm_query in normalize_hebrew(title_str) else 40
        results.append({
            'uuid': str(uuid),
            'title': title_str,
            'description': deck_str or desc_str,
            'entity': 'מורשת החיל',
            'badge': str(period_l or 'מורשת'),
            'view': 'moreshet',
            'source_table': 'moreshet_articles',
            'score': score,
            'date': str(date_val or ''),
            'reasons': ['מאמר מורשת'],
        })
    return results


def search_gallery_table(conn, query_words, norm_query):
    """Search gallery images and subjects."""
    if 'gallery_images' not in TABLES:
        return []
    sql = """
    select gi.uuid, gi.title, gi.description, gi.file_path, gs.title as subject_title
    from gallery_images gi
    left join gallery_subjects gs on gi.gallery_subject_uuid = gs.uuid and gs.deleted_at is null
    where gi.deleted_at is null
    """
    rows = conn.execute(sql).fetchall()
    results = []

    for r in rows:
        uuid, title, desc, file_path, sub_title = r
        title_str = str(title or '')
        desc_str = str(desc or '')
        sub_str = str(sub_title or '')
        norm_combined = f"{normalize_hebrew(title_str)} {normalize_hebrew(desc_str)} {normalize_hebrew(sub_str)}"

        if not all(token_matches_target(w, norm_combined) for w in query_words):
            continue

        score = 70 if norm_query in normalize_hebrew(title_str) else 35
        results.append({
            'uuid': str(uuid),
            'title': title_str or f"תמונה בגלריה ({sub_str})",
            'description': desc_str or sub_str,
            'entity': 'גלריה',
            'badge': sub_str or 'גלריה',
            'view': 'gallery',
            'source_table': 'gallery_images',
            'score': score,
            'date': None,
            'reasons': ['תמונת גלריה'],
        })
    return results


def search_contact_table(conn, query_words, norm_query):
    """Search contact directory entries."""
    if 'contact' not in TABLES:
        return []
    sql = "select uuid, title, description, phone_number, email, category, matkal_ext from contact where deleted_at is null"
    rows = conn.execute(sql).fetchall()
    results = []

    for r in rows:
        uuid, title, desc, phone, email, cat, matkal = r
        title_str = str(title or '')
        desc_str = str(desc or '')
        phone_str = str(phone or '')
        email_str = str(email or '')
        norm_combined = f"{normalize_hebrew(title_str)} {normalize_hebrew(desc_str)} {phone_str} {email_str} {str(matkal or '')}"

        if not all(token_matches_target(w, norm_combined) for w in query_words):
            continue

        score = 75 if norm_query in normalize_hebrew(title_str) else 40
        results.append({
            'uuid': str(uuid),
            'title': title_str,
            'description': f"{phone_str} · {desc_str}" if phone_str else desc_str,
            'entity': 'ספר טלפונים',
            'badge': str(cat or 'מוקד שירות'),
            'view': 'contact',
            'source_table': 'contact',
            'score': score,
            'date': None,
            'reasons': ['איש קשר / מוקד'],
        })
    return results


def search_links_table(conn, query_words, norm_query):
    """Search platform links."""
    sql = "select uuid, title, description, link from links where deleted_at is null and active = true"
    rows = conn.execute(sql).fetchall()
    results = []

    for r in rows:
        uuid, title, desc, link = r
        title_str = str(title or '')
        desc_str = str(desc or '')
        norm_combined = f"{normalize_hebrew(title_str)} {normalize_hebrew(desc_str)}"

        if not all(token_matches_target(w, norm_combined) for w in query_words):
            continue

        score = 70 if norm_query in normalize_hebrew(title_str) else 30
        results.append({
            'uuid': str(uuid),
            'title': title_str,
            'description': desc_str or str(link or ''),
            'entity': 'פלטפורמה חילית',
            'badge': 'מערכת',
            'view': 'home',
            'source_table': 'links',
            'score': score,
            'date': None,
            'reasons': ['פלטפורמה מקושרת'],
        })
    return results


def build_search_response(search_term: str, username: str, max_results: int = 50):
    """
    Execute universal cross-table search across all system tables.
    Returns ranked and categorized matches.
    """
    clean_term = (search_term or '').strip()
    if not clean_term:
        return []

    norm_query = normalize_hebrew(clean_term)
    query_words = [w for w in norm_query.split() if w]
    if not query_words:
        return []

    all_results = []
    with get_db_connection() as conn:
        all_results.extend(search_documents_table(conn, query_words, norm_query, max_results))
        all_results.extend(search_references_table(conn, query_words, norm_query))
        all_results.extend(search_system_versions_table(conn, query_words, norm_query))
        all_results.extend(search_commander_message_table(conn, query_words, norm_query))
        all_results.extend(search_moreshet_table(conn, query_words, norm_query))
        all_results.extend(search_gallery_table(conn, query_words, norm_query))
        all_results.extend(search_contact_table(conn, query_words, norm_query))
        all_results.extend(search_links_table(conn, query_words, norm_query))

    # Sort strictly by relevance score descending
    all_results.sort(key=lambda x: x.get('score', 0), reverse=True)
    return all_results[:max_results]


@router.get('/search')
def global_search(request: Request, q: str = '', limit: int = 50):
    """
    Universal search endpoint.
    Returns both dictionary and list access to guarantee client compatibility.
    """
    username = current_username(request)
    verify_permission(username, 'get', 'search')
    results = build_search_response(q, username, limit)

    return {
        'query': q,
        'count': len(results),
        'limit': limit,
        'results': results,
        'items': results,  # Alias
    }
