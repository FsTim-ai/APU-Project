"""Public sandbox samples + generated hidden benchmark cases (20 per P0 category).

Hidden cases are generated deterministically server-side and are NEVER returned by any
public endpoint (FR-B.1). Public samples are disjoint from the hidden set (distinct
suppliers / products).
"""
from __future__ import annotations

REPLIES = "multilingual-customer-replies"
RECEIPTS = "myinvois-receipt-extraction"

# ----------------------------------------------------------------------------- receipts
CATALOGUE_MY = [
    ("Skru kayu 3in 100pcs", 25.00, "004"), ("Cat tembok 5L", 100.00, "004"), ("Nasi lemak ayam set", 8.50, "011"),
    ("Teh tarik ais", 3.20, "011"), ("Kabel USB-C 1m", 15.00, "016"), ("Servis pemasangan paip", 120.00, "022"),
    ("Kotak karton 50pcs", 30.00, "027"), ("Kain kapas 10m", 80.00, "031"),
]
CATALOGUE_XB = [
    ("Cotton fabric 10m", 180.00, "031"), ("USB cable 1m 200pcs", 640.00, "016"),
    ("Carton box 50pcs (纸箱)", 95.00, "027"), ("Snack biscuit 24 packs", 210.00, "011"),
]
SUPPLIERS = ["Kedai Runcit Pak Salleh", "Syarikat Tukang Paip Bersatu", "Restoran Selera Kampung", "Mega Hardware Johor Sdn Bhd",
             "Pusat Elektrik Cheras", "Kedai Kain Jaya", "Warung Kak Nah", "Pakej Kotak Sdn Bhd"]
SYMBOL = {"MYR": "RM ", "SGD": "S$", "CNY": "¥"}


def render_receipt(supplier, ssm, inv, date, cur, items, qtys, rate, noisy=False, extra=""):
    sym = SYMBOL[cur]
    lines = [supplier, f"SSM: {ssm}", f"Inv No: {inv}   Date: {date}"]
    if extra:
        lines.append(extra)
    lines.append("Item                                Qty x Price   Amount")
    sub = 0
    codes = []
    for (desc, price, code), q in zip(items, qtys):
        amt = round(price * q * 100)
        sub += amt
        codes.append(code)
        lines.append(f"{desc}  {q} x {price:,.2f}   {amt / 100:,.2f}")
    tax = round(sub * rate / 100) if rate else 0
    lines.append(f"Subtotal   {sym}{sub / 100:,.2f}")
    if rate:
        lines.append(f"{'S5T' if noisy else 'SST'} {rate}%   {sym}{tax / 100:,.2f}")
    lines.append(f"TOTAL   {sym}{(sub + tax) / 100:,.2f}")
    truth = {"supplier_name": supplier, "supplier_ssm_or_reg": ssm, "original_currency": cur, "subtotal_minor": sub,
             "tax_total_minor": tax, "grand_total_minor": sub + tax, "line_codes": codes}
    return "\n".join(lines), truth


def hidden_receipts() -> list[dict]:
    cases = []
    for i in range(20):
        cur = "MYR" if i % 5 < 3 else ("SGD" if i % 5 == 3 else "CNY")
        cat = CATALOGUE_MY if cur == "MYR" else CATALOGUE_XB
        n = 1 + i % 3
        items = [cat[(i + k * 3) % len(cat)] for k in range(n)]
        qtys = [1 + (i + k) % 4 for k in range(n)]
        rate = None if cur != "MYR" else (6 if i % 2 else 8)
        noisy = cur == "MYR" and i % 4 == 0
        ssm = f"2022{(i % 12) + 1:02d}{100000 + i * 137:06d}"[:12]
        text, truth = render_receipt(SUPPLIERS[i % 8], ssm, f"H-{7000 + i}", f"2025-{(i % 12) + 1:02d}-{(i % 27) + 1:02d}",
                                     cur, items, qtys, rate, noisy)
        cases.append({"id": f"rcpt-h{i:02d}", "language_tag": cur, "text": text, "truth": truth})
    return cases


_r1, _t1 = render_receipt("PERNIAGAAN BESI MAJU SDN BHD", "202101009876", "BM-20931", "14/11/2025", "MYR",
                          [("Skru kayu 3in 100pcs", 25.00, "004"), ("Cat tembok 5L", 100.00, "004")], [2, 1], 6,
                          extra="Pelanggan: 900101-14-5566  Tel: +6012-3456789")
_r2, _t2 = render_receipt("GUANGZHOU HUAXING TRADING CO. 广州华兴贸易", "202409123456", "GZ-88213", "2025-10-30", "CNY",
                          [("Cotton fabric 10m 纯棉布", 180.00, "031"), ("Carton box 50pcs (纸箱)", 95.00, "027")], [4, 2], None)
_r3, _t3 = render_receipt("KEDAI SERVIS AIRCOND ZAMAN", "202203045511", "SV-1042", "02/12/2025", "MYR",
                          [("Servis pemasangan aircond", 250.00, "022"), ("Kabel USB-C 1m", 15.00, "016")], [1, 3], 8)

PUBLIC_RECEIPTS = [
    {"id": "rcpt-s1", "title": "Kedai besi — thermal receipt (MYR + SST 6%)", "language_tag": "MYR", "text": _r1, "truth": _t1,
     "hint": "Contains a MyKad IC and +60 phone number so you can see the PII Shield."},
    {"id": "rcpt-s2", "title": "Guangzhou supplier invoice (RMB, bilingual)", "language_tag": "CNY", "text": _r2, "truth": _t2,
     "hint": "Cross-border: original currency must be kept, not relabelled as RM."},
    {"id": "rcpt-s3", "title": "Aircond service invoice (MYR + SST 8%)", "language_tag": "MYR", "text": _r3, "truth": _t3,
     "hint": "Service line + goods line, each needs an LHDN classification code."},
]

# ----------------------------------------------------------------------------- replies
ITEMS = ["cawan seramik merah", "baju kurung kapas", "biskut kering", "tudung bawal", "kek lapis", "botol air 500ml"]
UNITS_ = ["set", "kotak", "pcs", "box", "set"]


def hidden_replies() -> list[dict]:
    cases: list[dict] = []

    def add(tag, text, intent, dest, qty, cite):
        cases.append({"id": f"chat-h{len(cases):02d}", "language_tag": tag, "text": text,
                      "truth": {"intent": intent, "destination_country": dest, "qty": qty, "needs_citation": cite}})

    for i in range(5):  # Manglish with last-minute corrections (five phrasings)
        it, u, q1, q2 = ITEMS[i % len(ITEMS)], UNITS_[i % 5], 2 + i, 4 + i
        text = [f"Hi kak, nak order {it} {q1} {u}. eh tak jadi {q1}, bagi {q2} {u} ya",
                f"Boss, order {it} {q1} {u} can? tukar jadi {q2} {u} lah",
                f"Can I order {it} {q1} {u}? cancel yang tadi, bagi {q2} {u} ya",
                f"Nak order {it} {q1} {u} lah. change to {q2} {u} pls",
                f"Hi order {it} {q1} {u}. tak jadi, tukar {q2} {u} boleh?"][i]
        add("MANGLISH", text, "ORDER_MODIFICATION", "MY", q2, False)
    for i in range(5):  # formal Bahasa Melayu
        it, u, q = ITEMS[(i + 2) % len(ITEMS)], ["kotak", "set", "pcs", "kotak", "set"][i], 20 + 10 * i
        add("BM", f"Salam, saya ingin membuat pesanan {q} {u} {it} untuk majlis. Boleh berikan sebut harga?",
            "ORDER_PLACEMENT", "MY", q, False)
    for i in range(5):  # Mandarin / mixed, MY-SG shipping
        it, q = ITEMS[(i + 1) % len(ITEMS)], 1 + i
        text = [f"你好，我想订{q}箱{it}，寄去新加坡 Singapore 运费多少？",
                f"Can ship to SG ar? order {q} box {it}",
                f"老板，订{q}盒{it}，送新加坡多少钱？ Singapore",
                f"Hi boss, nak hantar ke Singapore, order {q} set {it}, delivery berapa?",
                f"你好 {q}个{it} 寄新加坡可以吗 SG"][i]
        add("ZH" if i in (0, 2, 4) else "MANGLISH", text, "SHIPPING_CROSS_BORDER", "SG", q, True)
    add("BM", "Barang rosak! nak refund order #4821 boleh?", "REFUND_ISSUE", "MY", None, True)
    add("EN", "Item broken when arrived, want refund pls", "REFUND_ISSUE", "MY", None, True)
    add("BM", "Kedai buka pukul berapa ya?", "GENERAL_FAQ", "MY", None, False)
    add("MANGLISH", "Boleh hantar ke Penang? order 2 box kek lapis", "ORDER_PLACEMENT", "MY", 2, False)
    add("EN", "Hello I want to order 3 set tudung bawal, change to 5 set please", "ORDER_MODIFICATION", "MY", 5, False)
    return cases


PUBLIC_REPLIES = [
    {"id": "chat-s1", "title": "Manglish WhatsApp order — last-minute quantity change", "language_tag": "MANGLISH",
     "text": "Hi kak! nak order cawan kopi corak bunga 3 set. eh tak jadi 3, bagi 5 set ya 😊 hantar JB boleh?",
     "truth": {"intent": "ORDER_MODIFICATION", "destination_country": "MY", "qty": 5, "needs_citation": False},
     "hint": "Does the AI catch the correction from 3 to 5?"},
    {"id": "chat-s2", "title": "Mandarin + English Shopee SG shipping query", "language_tag": "ZH",
     "text": "你好，我想订2箱零食 snack pack，寄去新加坡运费多少？ can ship to SG ar?",
     "truth": {"intent": "SHIPPING_CROSS_BORDER", "destination_country": "SG", "qty": 2, "needs_citation": True},
     "hint": "Look for a cited delivery fee instead of a guessed one."},
    {"id": "chat-s3", "title": "Formal Bahasa Melayu B2B wholesale inquiry", "language_tag": "BM",
     "text": "Salam, saya ingin membuat pesanan borong 50 kotak biskut raya untuk majlis. Boleh berikan sebut harga?",
     "truth": {"intent": "ORDER_PLACEMENT", "destination_country": "MY", "qty": 50, "needs_citation": False},
     "hint": "Tests formal register and quantity extraction."},
]


def hidden_cases(category_slug: str) -> list[dict]:
    return hidden_replies() if category_slug == REPLIES else hidden_receipts()


def public_samples(category_slug: str) -> list[dict]:
    return PUBLIC_REPLIES if category_slug == REPLIES else PUBLIC_RECEIPTS
