from fastapi import APIRouter, Request
from src.config import TABLES
from src.services.auth import verify_permission, current_username
from src.db.database import get_db_connection

router = APIRouter(prefix='/api/search', tags=['Search'])

# Hebrew normalization patterns for fuzzy matching
HEBREW_FINALS = {
    '׊': 'כ',  # final kaf -> regular kaf
    'ם': 'מ',  # final mem -> regular mem
    'ן': 'נ',  # final nun -> regular nun
    'ף': 'פ',  # final pe -> regular pe
    'ץ': 'צ',  # final tzadi -> regular tzadi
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
    '<', '>', '|', '»', '«', '“', '”', '‘', '’'
])


def normalize_hebrew(text):
    """
    Normalize Hebrew text for fuzzy matching:
    - Remove diacritics (Nikud)
    - Convert final letters to regular forms
    - Remove punctuation
    - Convert to lowercase
    - Normalize spaces
    """
    if not text or not isinstance(text, str):
        return ''

    result = text.lower()

    # Remove diacritics
    for d in DIACRITICS:
        result = result.replace(d, '')

    # Convert final letters to regular forms
    for final, regular in HEBREW_FINALS.items():
        result = result.replace(final, regular)

    # Remove punctuation
    for p in PUNCTUATION:
        result = result.replace(p, ' ')

    # Replace multiple spaces with single space
    result = ' '.join(result.split())

    return result


def hebrew_similarity(s1, s2, normalize=True):
    """
    Calculate similarity between two Hebrew strings.
    Returns a score from 0 to 100.
    """
    if not s1 or not s2:
        return 0.0

    t1 = normalize_hebrew(s1) if normalize else s1.lower()
    t2 = normalize_hebrew(s2) if normalize else s2.lower()

    if not t1 or not t2:
        return 0.0

    # Exact match
    if t1 == t2:
        return 100.0

    # Substring match
    if t1 in t2 or t2 in t1:
        longer = max(len(t1), len(t2))
        shorter = min(len(t1), len(t2))
        return (shorter / longer) * 100

    # Simple character overlap
    common_chars = set(t1) & set(t2)
    all_chars = set(t1) | set(t2)

    if not all_chars:
        return 0.0

    return (len(common_chars) / len(all_chars)) * 100


def tokenize_hebrew(text):
    """
    Tokenize Hebrew text into meaningful tokens.
    Handles Hebrew prefixes and common word forms.
    """
    if not text:
        return []

    normalized = normalize_hebrew(text)
    if not normalized:
        return []

    # Split on spaces
    words = normalized.split()

    tokens = []
    for word in words:
        tokens.append(word)
        # Also add without common prefixes for better matching
        for prefix in ['ב', 'כ', 'ל', 'מ', 'ש', 'ה', 'ו', 'א', 'ת']:
            if word.startswith(prefix) and len(word) > len(prefix) + 1:
                tokens.append(word[len(prefix):])

    return tokens


def search_in_table(conn, table_name, search_term, username, max_results=50):
    """
    Search for a term in a database table.
    Returns matching records with relevance scores.
    """
    verify_permission(username, 'get', table_name)

    # Get column info
    cols = conn.execute(f"DESCRIBE \"{table_name}\"").fetchall()
    text_columns = [c[0] for c in cols if c[1].lower() in ('varchar', 'text', 'string')]

    if not text_columns:
        return []

    # Get search tokens
    tokens = tokenize_hebrew(search_term)
    if not tokens:
        return []

    # Build WHERE clause for text columns
    # Match if ALL tokens are found (in any order) in any text column
    where_clauses = []
    for token in tokens:
        token_escaped = token.replace("'", "''")
        col_conditions = " OR ".join([f"LOWER(COALESCE({col}, '')) LIKE '%{token_escaped}%'" for col in text_columns])
        where_clauses.append(f"({col_conditions})")

    full_where = " AND ".join(where_clauses)

    # Build the similarity condition for relevance calculation
    # This checks if all tokens appear anywhere in the record
    token_patterns = []
    for token in tokens:
        token_escaped = token.replace("'", "''")
        patterns = " OR ".join([f"COALESCE({col}, '') LIKE '%{token_escaped}%'" for col in text_columns])
        token_patterns.append(f"({patterns})")

    similarity_condition = " AND ".join(token_patterns)

    query = f"""
        SELECT *,
               (CASE
                   WHEN {similarity_condition}
                   THEN 100
                   ELSE 0
               END) as relevance
        FROM "{table_name}"
        WHERE deleted_at IS NULL
          AND {full_where}
        ORDER BY relevance DESC
        LIMIT ?
    """

    try:
        results = conn.execute(query, [max_results]).fetchall()
        columns = [c[0] for c in conn.execute(f"DESCRIBE \"{table_name}\"").fetchall()]
        return [dict(zip(columns, r)) for r in results]
    except Exception:
        # Fallback to simpler search if the complex query fails
        query = f"""
            SELECT * FROM "{table_name}"
            WHERE deleted_at IS NULL
            ORDER BY created_at DESC
            LIMIT ?
        """
        results = conn.execute(query, [max_results]).fetchall()
        columns = [c[0] for c in conn.execute(f"DESCRIBE \"{table_name}\"").fetchall()]
        return [dict(zip(columns, r)) for r in results]


def search_global(search_term, username, max_results=100):
    """
    Global search across all searchable tables.
    Returns organized results with source information.
    """
    results = {}
    search_tables = ['documents', 'references', 'assessments', 'reviews', 'system_versions',
                     'categories', 'subjects', 'domains', 'document_types', 'reference_types',
                     'units', 'links', 'updates', 'commander_message']

    with get_db_connection() as conn:
        for table in search_tables:
            if table not in TABLES:
                continue
            try:
                table_results = search_in_table(conn, table, search_term, username, max_results)
                if table_results:
                    results[table] = table_results
            except Exception:
                continue

    return results


def build_search_response(search_term, username, max_results=50):
    """
    Build a comprehensive search response with relevance ranking.
    """
    search_term = (search_term or '').strip()
    if not search_term:
        return []

    # Search across all tables
    table_results = search_global(search_term, username)

    # Build normalized search term
    norm_term = normalize_hebrew(search_term)
    norm_tokens = norm_term.split() if norm_term else []

    # Collect and rank all matches
    all_matches = []
    source_mapping = {
        'documents': ('תורה חילית', 'torah'),
        'references': ('אסמכתא', 'asmachta'),
        'assessments': ('ביקורת כשירות', 'tacharut'),
        'reviews': ('תחקיר מבצעי', 'tachkirim'),
        'system_versions': ('גרסת מערכת', 'maarachot'),
        'categories': ('קטגוריה', 'home'),
        'subjects': ('תחום', 'home'),
        'domains': ('עולם תוכן', 'home'),
        'units': ('יחידה', 'home'),
    }

    for table, records in table_results.items():
        entity_type, view = source_mapping.get(table, (table, 'home'))

        for record in records:
            # Calculate relevance score
            score = 0

            # Check title/name fields
            title_field = record.get('title') or record.get('name') or ''
            if title_field:
                score += hebrew_similarity(search_term, title_field) * 1.5

            # Check description/notes fields
            desc_field = record.get('description') or record.get('notes') or ''
            if desc_field:
                score += hebrew_similarity(search_term, desc_field)

            # Check technical fields
            tech_field = record.get('technical_title') or record.get('pkd') or record.get('ugd') or ''
            if tech_field:
                score += hebrew_similarity(search_term, tech_field)

            # Check if exact match in title
            if title_field and normalize_hebrew(title_field) == norm_term:
                score += 50

            # Check if all tokens found in any field
            if norm_tokens:
                all_text = ' '.join(str(v).lower() for v in record.values() if v)
                all_found = all(token in all_text for token in norm_tokens)
                if all_found:
                    score += 30

            # Build result object
            result = {
                'uuid': record.get('uuid'),
                'title': title_field or str(record.get('pkd', '')),
                'description': desc_field or record.get('unit') or '',
                'entity': entity_type,
                'badge': table.replace('_', ' ').title(),
                'view': view,
                'source_table': table,
                'score': score,
                'date': record.get('document_date') or record.get('created_at') or record.get('start_date'),
            }

            # Add relevance reasons
            reasons = []
            if title_field and hebrew_similarity(search_term, title_field) > 70:
                reasons.append('התאמת כותרת')
            if desc_field and hebrew_similarity(search_term, desc_field) > 60:
                reasons.append('התאם תיאור')
            if tech_field and hebrew_similarity(search_term, tech_field) > 70:
                reasons.append('מזהה טכני')
            if norm_tokens and all(token in str(record).lower() for token in norm_tokens):
                reasons.append('התאמת כל מילים')

            if reasons:
                result['reasons'] = list(set(reasons))

            if score > 0:
                all_matches.append(result)

    # Sort by score (descending) and take top results
    all_matches.sort(key=lambda x: x['score'], reverse=True)

    return all_matches[:max_results]


@router.get('/')
def global_search(request: Request, q: str = '', limit: int = 50):
    """
    Global search endpoint for the Mashanet application.
    Supports Hebrew fuzzy search with relevance ranking.

    Query parameters:
    - q: Search query (required)
    - limit: Maximum results to return (default: 50)

    Returns a list of search results with relevance scores.
    """
    username = current_username(request)
    verify_permission(username, 'get', 'search')

    results = build_search_response(q, username, limit)

    return {
        'query': q,
        'count': len(results),
        'limit': limit,
        'results': results,
        'dev_mode': False
    }
