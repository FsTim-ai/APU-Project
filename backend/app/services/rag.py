"""In-memory RAG corpus with deterministic citation IDs.

Production swap: replace `retrieve` with a pgvector cosine search over `rag_chunks`
(embedding vector(1536), HNSW) — chunk IDs stay identical so citations remain verifiable.

NOTE: the LHDN entries below are an ILLUSTRATIVE demo seed (see seed/lhdn_myinvois_codes.md).
Replace them with the official LHDN MyInvois classification & tax tables before any real use.
"""
from __future__ import annotations

CHUNKS: list[dict] = [
    # --- Official corpus (demo seed) ---------------------------------------------------
    {"id": "LHDN-CLASS-004", "corpus": "LHDN", "source": "LHDN MyInvois Classification Codes (demo seed)", "limited": True,
     "section": "Code 004 — General Merchandise / Hardware",
     "text": "Code 004: General merchandise, hardware, building supplies, tools, paint and fasteners.",
     "kw": ["skru", "screw", "cat ", "paint", "paku", "nail", "besi", "hardware", "tool", "simen", "cement", "wayar", "wire", "kayu", "plywood", "bolt", "nut", "hammer", "pipe", "paip"]},
    {"id": "LHDN-CLASS-011", "corpus": "LHDN", "source": "LHDN MyInvois Classification Codes (demo seed)", "limited": True,
     "section": "Code 011 — Food & Beverage Supplies",
     "text": "Code 011: Food, beverage and consumable supplies including snacks, drinks and ingredients.",
     "kw": ["nasi", "teh", "kopi", "coffee", "tea", "snack", "biskut", "biscuit", "mee", "ayam", "chicken", "makan", "beverage", "minuman", "sugar", "gula", "rice", "beras", "noodle", "juice"]},
    {"id": "LHDN-CLASS-016", "corpus": "LHDN", "source": "LHDN MyInvois Classification Codes (demo seed)", "limited": False,
     "section": "Code 016 — Electronics & Accessories",
     "text": "Code 016: Electronic goods, cables, chargers, batteries and accessories.",
     "kw": ["cable", "kabel", "charger", "usb", "battery", "bateri", "adapter", "led", "bulb", "mentol", "phone", "电", "充电"]},
    {"id": "LHDN-CLASS-022", "corpus": "LHDN", "source": "LHDN MyInvois Classification Codes (demo seed)", "limited": True,
     "section": "Code 022 — Services & Repairs",
     "text": "Code 022: Professional services, repairs, installation, maintenance and consultation.",
     "kw": ["servis", "service", "repair", "baiki", "install", "pasang", "consult", "labour", "upah", "maintenance", "安装", "维修"]},
    {"id": "LHDN-CLASS-027", "corpus": "LHDN", "source": "LHDN MyInvois Classification Codes (demo seed)", "limited": False,
     "section": "Code 027 — Packaging & Shipping Materials",
     "text": "Code 027: Packaging, cartons, tape, bubble wrap and shipping materials.",
     "kw": ["kotak", "carton", "tape", "bubble", "packaging", "pembungkus", "plastic bag", "plastik", "纸箱", "包装"]},
    {"id": "LHDN-CLASS-031", "corpus": "LHDN", "source": "LHDN MyInvois Classification Codes (demo seed)", "limited": False,
     "section": "Code 031 — Textiles & Apparel",
     "text": "Code 031: Textiles, fabric, garments and apparel.",
     "kw": ["baju", "shirt", "fabric", "kain", "cotton", "garment", "apparel", "tudung", "布", "衣"]},
    {"id": "LHDN-CLASS-045", "corpus": "LHDN", "source": "LHDN MyInvois Classification Codes (demo seed)", "limited": True,
     "section": "Code 045 — Others",
     "text": "Code 045: Others — use only when no more specific classification applies.", "kw": []},
    {"id": "LHDN-TAX-SST-6", "corpus": "LHDN", "source": "SST Tax Type Table (demo seed)", "limited": False,
     "section": "Tax Type — SST 6% (Service Tax)", "text": "Service Tax at 6% applies to prescribed taxable services.", "kw": []},
    {"id": "LHDN-TAX-SST-8", "corpus": "LHDN", "source": "SST Tax Type Table (demo seed)", "limited": False,
     "section": "Tax Type — SST 8% (Service Tax)", "text": "Service Tax at 8% applies to prescribed taxable services.", "kw": []},
    {"id": "LHDN-TAX-SST-10", "corpus": "LHDN", "source": "SST Tax Type Table (demo seed)", "limited": False,
     "section": "Tax Type — SST 10% (Sales Tax)", "text": "Sales Tax at 10% applies to prescribed taxable goods.", "kw": []},
    {"id": "LHDN-TAX-CROSSBORDER", "corpus": "LHDN", "source": "Cross-border Note (demo seed)", "limited": False,
     "section": "Foreign-currency invoices", "text": "Foreign-currency invoices must keep the original currency and be converted to MYR for MyInvois submission.", "kw": []},
    # --- Merchant knowledge base (demo seed) -------------------------------------------
    {"id": "MERCH-SG-DELIVERY", "corpus": "MERCHANT", "source": "Merchant Policy §2: SG Delivery", "limited": False,
     "section": "§2 Singapore delivery", "text": "Delivery to Singapore: RM 12 flat for orders under RM 150; free above RM 150. 3-5 working days via courier.", "kw": []},
    {"id": "MERCH-MY-DELIVERY", "corpus": "MERCHANT", "source": "Merchant Policy §1: MY Delivery", "limited": False,
     "section": "§1 Malaysia delivery", "text": "Delivery within Peninsular Malaysia: RM 8 flat; free above RM 100. 1-3 working days.", "kw": []},
    {"id": "MERCH-REFUND", "corpus": "MERCHANT", "source": "Merchant Policy §5: Refunds", "limited": False,
     "section": "§5 Refunds & damaged goods", "text": "Damaged goods: send a photo and order number within 7 days for a free replacement or full refund.", "kw": []},
]
_BY_ID = {c["id"]: c for c in CHUNKS}


def get_chunk(chunk_id: str) -> dict | None:
    return _BY_ID.get(chunk_id)


def chunk_exists(chunk_id: str) -> bool:
    return chunk_id in _BY_ID


def retrieve(query: str, corpus: str = "LHDN", k: int = 1, limited: bool = False) -> list[dict]:
    q = query.lower() + " "
    scored = []
    for c in CHUNKS:
        if c["corpus"] != corpus or (limited and not c["limited"]) or not c["kw"]:
            continue
        s = sum(1 for kw in c["kw"] if kw in q)
        if s:
            scored.append((s, c))
    scored.sort(key=lambda t: -t[0])
    return [c for _, c in scored[:k]]
